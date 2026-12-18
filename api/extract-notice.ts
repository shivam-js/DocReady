import { GoogleGenAI } from '@google/genai';

type DocKind = 'photo' | 'signature' | 'thumb';

interface VercelRequest {
  method?: string;
  body?: unknown;
}

interface VercelResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

interface RawRule {
  widthPx?: number | null;
  heightPx?: number | null;
  physicalLabel?: string | null;
  minKB?: number | null;
  maxKB?: number | null;
  format?: 'JPG' | 'PNG' | null;
  background?: string | null;
  note?: string;
  verbatimQuote?: string;
  pageHint?: string | null;
  needsName?: boolean | null;
  needsDate?: boolean | null;
}

const MODEL = 'gemini-3.5-flash-lite';
// Stay comfortably under Vercel's 4.5 MB serverless request body limit.
const MAX_PDF_BASE64_LEN = 4_200_000;
const MAX_TEXT_LEN = 30_000;

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    examName: {
      type: 'string',
      description: 'Short name of the exam, vacancy, or authority mentioned in the notice.',
    },
    summaryNote: {
      type: 'string',
      description: 'One brief plain-English note about key photo/signature warnings.',
    },
    photo: {
      type: 'object',
      nullable: true,
      properties: {
        widthPx: { type: 'integer', nullable: true },
        heightPx: { type: 'integer', nullable: true },
        physicalLabel: { type: 'string', nullable: true },
        minKB: { type: 'number', nullable: true },
        maxKB: { type: 'number', nullable: true },
        format: { type: 'string', enum: ['JPG', 'PNG'], nullable: true },
        background: { type: 'string', nullable: true },
        note: { type: 'string' },
        verbatimQuote: {
          type: 'string',
          description: 'Exact word-for-word sentence from the notice proving these numbers.',
        },
        pageHint: { type: 'string', nullable: true },
        needsName: { type: 'boolean', nullable: true },
        needsDate: { type: 'boolean', nullable: true },
      },
      required: ['note', 'verbatimQuote'],
    },
    signature: {
      type: 'object',
      nullable: true,
      properties: {
        widthPx: { type: 'integer', nullable: true },
        heightPx: { type: 'integer', nullable: true },
        physicalLabel: { type: 'string', nullable: true },
        minKB: { type: 'number', nullable: true },
        maxKB: { type: 'number', nullable: true },
        format: { type: 'string', enum: ['JPG', 'PNG'], nullable: true },
        background: { type: 'string', nullable: true },
        note: { type: 'string' },
        verbatimQuote: {
          type: 'string',
          description: 'Exact word-for-word sentence from the notice proving these numbers.',
        },
        pageHint: { type: 'string', nullable: true },
      },
      required: ['note', 'verbatimQuote'],
    },
    thumb: {
      type: 'object',
      nullable: true,
      properties: {
        widthPx: { type: 'integer', nullable: true },
        heightPx: { type: 'integer', nullable: true },
        physicalLabel: { type: 'string', nullable: true },
        minKB: { type: 'number', nullable: true },
        maxKB: { type: 'number', nullable: true },
        format: { type: 'string', enum: ['JPG', 'PNG'], nullable: true },
        background: { type: 'string', nullable: true },
        note: { type: 'string' },
        verbatimQuote: {
          type: 'string',
          description: 'Exact word-for-word sentence from the notice proving these numbers.',
        },
        pageHint: { type: 'string', nullable: true },
      },
      required: ['note', 'verbatimQuote'],
    },
  },
  required: ['examName', 'summaryNote'],
};

const EXTRACTION_PROMPT = [
  'Read this official exam / job / visa notification carefully.',
  'Extract ONLY the upload requirements explicitly stated for:',
  '1. Photograph (photo)',
  '2. Signature (signature)',
  '3. Thumb impression / left thumb (thumb)',
  '',
  'Rules:',
  '- Do NOT guess or invent pixel dimensions or KB limits if not stated — use null for unstated values.',
  '- If dimensions are given in cm/mm (e.g., 3.5 cm x 4.5 cm), convert to pixels at ~100 px/cm ONLY inside widthPx/heightPx (e.g. 350x450) and keep the original measurement in physicalLabel.',
  '- Copy the exact verbatim sentence from the notice into verbatimQuote so the applicant can verify it.',
  '- Include page/section hint (e.g., "Page 4, Section 5.2") in pageHint when visible.',
  '- Set needsName=true if the notice asks for candidate name printed on the photo.',
  '- Set needsDate=true if the notice asks for date of photo printed on the photo.',
  '- Return null for any document type (photo, signature, thumb) not mentioned in the notice.',
].join('\n');

function normalizeRule(raw: RawRule | null | undefined, kind: DocKind) {
  if (!raw || !raw.verbatimQuote?.trim()) return null;

  const defaults =
    kind === 'photo'
      ? { w: 350, h: 450, min: 20, max: 50, bg: 'Plain white' }
      : kind === 'signature'
        ? { w: 140, h: 60, min: 10, max: 20, bg: 'Plain white paper' }
        : { w: 240, h: 240, min: 10, max: 50, bg: 'Plain white paper' };

  const minKB = raw.minKB && raw.minKB > 0 ? Math.round(raw.minKB) : defaults.min;
  const maxKB =
    raw.maxKB && raw.maxKB >= minKB ? Math.round(raw.maxKB) : Math.max(minKB, defaults.max);

  return {
    widthPx: raw.widthPx && raw.widthPx >= 20 ? Math.round(raw.widthPx) : defaults.w,
    heightPx: raw.heightPx && raw.heightPx >= 20 ? Math.round(raw.heightPx) : defaults.h,
    physicalLabel: raw.physicalLabel ?? undefined,
    minKB,
    maxKB,
    format: raw.format === 'PNG' ? 'PNG' : 'JPG',
    background: raw.background ?? defaults.bg,
    note: raw.note?.trim() || 'Extracted from official notice.',
    verbatimQuote: raw.verbatimQuote.trim(),
    pageHint: raw.pageHint ?? undefined,
    needsName: Boolean(raw.needsName),
    needsDate: Boolean(raw.needsDate),
    supportsNameDate: kind === 'photo',
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');

  const apiKey = process.env.GEMINI_API_KEY?.trim() || '';

  // Health/availability probe (never exposes the key itself).
  if (req.method === 'GET') {
    res.status(200).json({ configured: Boolean(apiKey), model: MODEL });
    return;
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  if (!apiKey) {
    res.status(503).json({
      error: 'Server Gemini API key is not configured yet.',
    });
    return;
  }

  const body =
    typeof req.body === 'string'
      ? (() => {
          try {
            return JSON.parse(req.body) as Record<string, unknown>;
          } catch {
            return null;
          }
        })()
      : (req.body as Record<string, unknown> | undefined) ?? null;

  if (!body || typeof body !== 'object') {
    res.status(400).json({ error: 'Invalid request body.' });
    return;
  }

  const pdfBase64 = typeof body.pdfBase64 === 'string' ? body.pdfBase64.trim() : '';
  const noticeText = typeof body.noticeText === 'string' ? body.noticeText.trim() : '';

  if (!pdfBase64 && !noticeText) {
    res.status(400).json({ error: 'Provide a PDF notice or pasted notice text.' });
    return;
  }

  if (pdfBase64.length > MAX_PDF_BASE64_LEN) {
    res.status(413).json({
      error: 'PDF is too large for the serverless limit (~3 MB). Paste the photo/signature section text instead.',
    });
    return;
  }

  if (noticeText.length > MAX_TEXT_LEN) {
    res.status(413).json({
      error: 'Pasted text is too long. Copy only the photo, signature, and upload rules section.',
    });
    return;
  }

  const inputParts: Array<
    | { type: 'document'; mime_type: 'application/pdf'; data: string }
    | { type: 'text'; text: string }
  > = [];

  if (pdfBase64) {
    inputParts.push({
      type: 'document',
      mime_type: 'application/pdf',
      data: pdfBase64,
    });
  }

  if (noticeText) {
    inputParts.push({
      type: 'text',
      text: `OFFICIAL NOTICE TEXT:\n${noticeText}`,
    });
  }

  inputParts.push({ type: 'text', text: EXTRACTION_PROMPT });

  try {
    const ai = new GoogleGenAI({ apiKey });
    const interaction = await ai.interactions.create({
      model: MODEL,
      store: false,
      input: inputParts,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: RESPONSE_SCHEMA,
      },
    });

    const rawText = interaction.output_text;
    if (!rawText) {
      res.status(502).json({ error: 'Gemini returned an empty response. Please try again.' });
      return;
    }

    const parsed = JSON.parse(rawText) as {
      examName?: string;
      summaryNote?: string;
      photo?: RawRule | null;
      signature?: RawRule | null;
      thumb?: RawRule | null;
    };

    const rules: Partial<Record<DocKind, ReturnType<typeof normalizeRule>>> = {};
    const photo = normalizeRule(parsed.photo, 'photo');
    const signature = normalizeRule(parsed.signature, 'signature');
    const thumb = normalizeRule(parsed.thumb, 'thumb');

    if (photo) rules.photo = photo;
    if (signature) rules.signature = signature;
    if (thumb) rules.thumb = thumb;

    res.status(200).json({
      examName: parsed.examName?.trim() || 'Uploaded Notice',
      summaryNote: parsed.summaryNote?.trim() || '',
      rules,
      modelUsed: MODEL,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to extract rules from notice.';
    res.status(502).json({ error: message });
  }
}
