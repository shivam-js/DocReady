import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileText,
  KeyRound,
  Loader2,
  Quote,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  checkServerExtractorAvailable,
  extractRulesFromNotice,
  getSavedGeminiKey,
  hasEnvGeminiKey,
  saveUserGeminiKey,
  type ExtractedDocRule,
  type NoticeExtractionResult,
} from '../lib/noticeExtractor';
import type { DocKind } from '../types/document';

interface NoticeExtractorProps {
  activeKind: DocKind;
  onApplyRules: (result: NoticeExtractionResult) => void;
  onClose: () => void;
}

export function NoticeExtractor({
  activeKind,
  onApplyRules,
  onClose,
}: NoticeExtractorProps) {
  const { t } = useLanguage();
  const fileRef = useRef<HTMLInputElement>(null);

  const envKeyConfigured = hasEnvGeminiKey();
  const [serverReady, setServerReady] = useState<boolean | null>(null);
  const [apiKey, setApiKey] = useState<string>(() => getSavedGeminiKey());
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [noticeText, setNoticeText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<NoticeExtractionResult | null>(null);

  useEffect(() => {
    let active = true;
    checkServerExtractorAvailable().then((available) => {
      if (active) setServerReady(available);
    });
    return () => {
      active = false;
    };
  }, []);

  const handlePdfPick = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError(t.notice.pdfOnlyError);
      return;
    }
    setError(null);
    setPdfFile(file);
    event.target.value = '';
  };

  const handleExtract = async () => {
    setError(null);
    setResult(null);

    if (!serverReady && !envKeyConfigured && apiKey.trim()) {
      saveUserGeminiKey(apiKey.trim());
    }

    setIsLoading(true);
    try {
      const extracted = await extractRulesFromNotice({
        useServerEndpoint: Boolean(serverReady),
        apiKey,
        pdfFile,
        noticeText,
      });

      if (Object.keys(extracted.rules).length === 0) {
        setError(t.notice.noRulesFound);
      } else {
        setResult(extracted);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : t.notice.extractError;
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const foundKinds = result
    ? (['photo', 'signature', 'thumb'] as DocKind[]).filter((k) => Boolean(result.rules[k]))
    : [];

  return (
    <div className="space-y-3.5 rounded-xl border border-[var(--accent)]/35 bg-[var(--bg)]/85 p-3.5 sm:p-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink)]">
            <FileText className="h-4 w-4 text-[var(--accent)]" />
            {t.notice.title}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
            {t.notice.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.notice.closeLabel}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* If Vercel serverless endpoint is active, no key input is needed! */}
      {serverReady === true ? (
        <div className="flex items-center gap-2 rounded-lg border border-[var(--pass-border)] bg-[var(--pass-soft)] px-2.5 py-2 text-[11px] font-medium text-[var(--pass)]">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          <span>{t.notice.serverReadyBadge}</span>
        </div>
      ) : serverReady === false && !envKeyConfigured ? (
        <div className="space-y-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <label
              htmlFor="docready-gemini-key"
              className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--ink)]"
            >
              <KeyRound className="h-3.5 w-3.5 text-[var(--accent)]" />
              {t.notice.apiKeyLabel}
            </label>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--accent)] hover:underline"
            >
              {t.notice.getKeyLink}
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
          </div>
          <input
            id="docready-gemini-key"
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="AIza..."
            autoComplete="off"
            className="font-mono-spec h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
          <p className="text-[10px] text-[var(--ink-muted)]">{t.notice.apiKeyPrivacy}</p>
        </div>
      ) : null}

      {/* PDF picker + optional pasted text */}
      <div className="space-y-2.5">
        <input
          ref={fileRef}
          type="file"
          accept=".pdf,application/pdf"
          onChange={handlePdfPick}
          className="sr-only"
          aria-label={t.notice.uploadPdfBtn}
        />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--accent)] cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 text-[var(--accent)]" />
            {pdfFile ? t.notice.changePdfBtn : t.notice.uploadPdfBtn}
          </button>

          {pdfFile && (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--pass-border)] bg-[var(--pass-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--pass)]">
              <FileText className="h-3.5 w-3.5" />
              <span className="max-w-[180px] truncate">{pdfFile.name}</span>
              <button
                type="button"
                onClick={() => setPdfFile(null)}
                aria-label={t.notice.removePdf}
                className="ml-0.5 hover:opacity-75 cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
        </div>

        <textarea
          rows={3}
          value={noticeText}
          onChange={(e) => setNoticeText(e.target.value)}
          placeholder={t.notice.pastePlaceholder}
          className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
        />
      </div>

      {/* Extract button */}
      <button
        type="button"
        disabled={isLoading || (!pdfFile && !noticeText.trim())}
        onClick={handleExtract}
        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-xs font-bold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {t.notice.extractingBtn}
          </>
        ) : (
          <>
            <FileText className="h-4 w-4" />
            {t.notice.extractBtn}
          </>
        )}
      </button>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-[var(--fail-border)] bg-[var(--fail-soft)] p-2.5 text-[11px] text-[var(--fail)]"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Extracted results with exact verbatim quoted proof */}
      {result && foundKinds.length > 0 && (
        <div className="space-y-2.5 rounded-xl border border-[var(--pass-border)] bg-[var(--surface)] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-semibold tracking-[0.05em] uppercase text-[var(--pass)]">
                {t.notice.extractedBadge}
              </p>
              <p className="text-xs font-bold text-[var(--ink)]">{result.examName}</p>
            </div>
            <span className="font-mono-spec rounded-md bg-[var(--bg)] px-2 py-0.5 text-[10px] text-[var(--ink-muted)]">
              {result.modelUsed}
            </span>
          </div>

          {result.summaryNote && (
            <p className="text-[11px] text-[var(--ink-secondary)]">{result.summaryNote}</p>
          )}

          <div className="space-y-2">
            {foundKinds.map((kind) => {
              const rule = result.rules[kind] as ExtractedDocRule;
              const isCurrent = kind === activeKind;
              return (
                <div
                  key={kind}
                  className={[
                    'rounded-lg border p-2.5',
                    isCurrent
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]/40'
                      : 'border-[var(--border)] bg-[var(--surface-muted)]',
                  ].join(' ')}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-[11px] font-bold text-[var(--ink)]">
                      {t.loaded.kinds[kind].label}
                      {rule.pageHint ? ` · ${rule.pageHint}` : ''}
                    </span>
                    <span className="font-mono-spec text-[11px] font-semibold text-[var(--accent)]">
                      {rule.widthPx}×{rule.heightPx} px · {rule.minKB}–{rule.maxKB} KB · {rule.format}
                    </span>
                  </div>
                  <p className="mt-1 text-[10px] text-[var(--ink-secondary)]">{rule.note}</p>
                  <blockquote className="mt-1.5 flex items-start gap-1.5 rounded border-l-2 border-[var(--accent)] bg-[var(--bg)] px-2 py-1.5 text-[10px] italic text-[var(--ink-secondary)]">
                    <Quote className="mt-0.5 h-3 w-3 shrink-0 text-[var(--accent)]" />
                    <span>{rule.verbatimQuote}</span>
                  </blockquote>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onApplyRules(result)}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--pass)] px-4 text-xs font-bold text-white transition-opacity hover:opacity-95 cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4" />
            {t.notice.applyBtn}
          </button>
        </div>
      )}
    </div>
  );
}
