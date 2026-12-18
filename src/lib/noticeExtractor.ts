import { GoogleGenAI } from '@google/genai';
import type { DocRuleSpec } from '../data/presets';
import type { DocKind } from '../types/document';

export interface ExtractedDocRule extends DocRuleSpec {
  verbatimQuote: string;
  pageHint?: string;
  needsName?: boolean;
  needsDate?: boolean;
}

export interface NoticeExtractionResult {
  examName: string;
  rules: Partial<Record<DocKind, ExtractedDocRule>>;
  summaryNote: string;
  modelUsed: string;
}

const STORAGE_KEY = 'docready-gemini-key';

export function getSavedGeminiKey(): string {
  const envKey = (import.meta.env.VITE_GEMINI_API_KEY as string | undefined)?.trim();
  if (envKey) return envKey;
  try {
    return localStorage.getItem(STORAGE_KEY)?.trim() ?? '';
  } catch {
    return '';
  }
}

export function hasEnvGeminiKey(): boolean {
  return Boolean((import.meta.env.VITE_GEMINI_API_KEY as string | undefined)?.trim());
}

export function saveUserGeminiKey(key: string): void {
  try {
    const clean = key.trim();
    if (clean) localStorage.setItem(STORAGE_KEY, clean);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore restricted storage errors.
  }
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read PDF file.'));
    reader.readAsDataURL(file);
  });
}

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

function normalizeRule(raw: RawRule | null | undefined, kind: DocKind): ExtractedDocRule | null {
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

export async function checkServerExtractorAvailable(): Promise<boolean> {
  try {
    const res = await fetch('/api/extract-notice', { method: 'GET' });
    if (!res.ok) return false;
    const data = (await res.json()) as { configured?: boolean };
    return data.configured === true;
  } catch {
    return false;
  }
}

export async function extractRulesFromNotice(params: {
  useServerEndpoint?: boolean;
  apiKey?: string;
  pdfFile?: File | null;
  noticeText?: string;
}): Promise<NoticeExtractionResult> {
  if (!params.pdfFile && !params.noticeText?.trim()) {
    throw new Error('Please upload a PDF notice or paste the notice text.');
  }

  // Option B (recommended on Vercel): call our own serverless endpoint so the key stays private.
  if (params.useServerEndpoint) {
    if (params.pdfFile && params.pdfFile.size > 3 * 1024 * 1024) {
      throw new Error(
        'PDF is over 3 MB. Copy and paste only the photo/signature section text below for instant reading.'
      );
    }

    const pdfBase64 = params.pdfFile ? await fileToBase64(params.pdfFile) : '';
    const res = await fetch('/api/extract-notice', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pdfBase64,
        noticeText: params.noticeText?.trim() ?? '',
      }),
    });

    const data = (await res.json().catch(() => ({}))) as NoticeExtractionResult & {
      error?: string;
    };

    if (!res.ok) {
      throw new Error(data.error || 'Could not read the notice on the server. Please try again.');
    }

    return data;
  }

  // Option A fallback (local dev or BYO key in browser).
  const cleanKey = params.apiKey?.trim() ?? '';
  if (!cleanKey) {
    throw new Error('Please enter your Gemini API key first.');
  }

  if (params.pdfFile && params.pdfFile.size > 18 * 1024 * 1024) {
    throw new Error('PDF is larger than 18 MB. Copy and paste only the photo/signature section instead.');
  }

  const ai = new GoogleGenAI({ apiKey: cleanKey });
  const model = 'gemini-3.5-flash-lite';

  const inputParts: Array<
    | { type: 'document'; mime_type: 'application/pdf'; data: string }
    | { type: 'text'; text: string }
  > = [];

  if (params.pdfFile) {
    const base64Pdf = await fileToBase64(params.pdfFile);
    inputParts.push({
      type: 'document',
      mime_type: 'application/pdf',
      data: base64Pdf,
    });
  }

  if (params.noticeText?.trim()) {
    inputParts.push({
      type: 'text',
      text: `OFFICIAL NOTICE TEXT:\n${params.noticeText.trim()}`,
    });
  }

  inputParts.push({
    type: 'text',
    text: EXTRACTION_PROMPT,
  });

  const interaction = await ai.interactions.create({
    model,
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
    throw new Error('The model returned an empty response. Please try again.');
  }

  let parsed: {
    examName?: string;
    summaryNote?: string;
    photo?: RawRule | null;
    signature?: RawRule | null;
    thumb?: RawRule | null;
  };

  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Could not parse the extracted rules JSON. Please try again.');
  }

  const rules: Partial<Record<DocKind, ExtractedDocRule>> = {};
  const photo = normalizeRule(parsed.photo, 'photo');
  const signature = normalizeRule(parsed.signature, 'signature');
  const thumb = normalizeRule(parsed.thumb, 'thumb');

  if (photo) rules.photo = photo;
  if (signature) rules.signature = signature;
  if (thumb) rules.thumb = thumb;

  return {
    examName: parsed.examName?.trim() || 'Uploaded Notice',
    summaryNote: parsed.summaryNote?.trim() || '',
    rules,
    modelUsed: model,
  };
}
