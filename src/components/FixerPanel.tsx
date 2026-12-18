import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Download,
  Loader2,
  Sparkles,
} from 'lucide-react';
import type { DocRuleSpec } from '../data/presets';
import { useLanguage } from '../i18n/LanguageContext';
import {
  fixDocumentImage,
  type FixOptions,
  type FixedOutput,
} from '../lib/imageFixer';
import type { DetectionResult, DocKind, LoadedFileInfo } from '../types/document';

interface FixerPanelProps {
  imageEl: HTMLImageElement;
  loadedFile: LoadedFileInfo;
  activeKind: DocKind;
  presetId: string;
  activeRule: DocRuleSpec;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatKB(bytes: number): string {
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function FixerPanel({
  imageEl,
  loadedFile,
  activeKind,
  presetId,
  activeRule,
  detection,
}: FixerPanelProps & { detection: DetectionResult | null }) {
  const { t } = useLanguage();
  const [options, setOptions] = useState<FixOptions>({
    trimBlackBars: true,
    smartCrop: true,
    balanceLighting: true,
    cleanWhiteBg: false,
    addNameDate: false,
    candidateName: '',
    photoDate: getTodayIso(),
  });
  const [output, setOutput] = useState<FixedOutput | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloaded, setDownloaded] = useState(false);

  // Re-render real output automatically whenever source image, rule, type, or toggle changes.
  useEffect(() => {
    let cancelled = false;
    setIsProcessing(true);
    setError(null);
    setDownloaded(false);

    const timer = window.setTimeout(async () => {
      try {
        const result = await fixDocumentImage(
          imageEl,
          activeKind,
          activeRule,
          detection,
          options
        );
        if (cancelled) {
          URL.revokeObjectURL(result.url);
          return;
        }
        setOutput((prev) => {
          if (prev?.url) URL.revokeObjectURL(prev.url);
          return result;
        });
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : t.fixer.errorGeneric);
        }
      } finally {
        if (!cancelled) setIsProcessing(false);
      }
    }, 120);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [imageEl, activeKind, activeRule, detection, options, t.fixer.errorGeneric]);

  useEffect(() => {
    return () => {
      if (output?.url) URL.revokeObjectURL(output.url);
    };
  }, [output]);

  const handleDownload = () => {
    if (!output) return;
    const ext = output.format === 'PNG' ? 'png' : 'jpg';
    const kb = Math.round(output.sizeBytes / 1024);
    const filename = `docready_${presetId}_${activeKind}_${kb}kb.${ext}`;

    const link = document.createElement('a');
    link.href = output.url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setDownloaded(true);
  };

  const toggle = (key: keyof Pick<FixOptions, 'trimBlackBars' | 'smartCrop' | 'balanceLighting' | 'cleanWhiteBg' | 'addNameDate'>) => {
    setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const isPhoto = activeKind === 'photo';

  return (
    <section
      aria-label={t.fixer.heading}
      className="card-studio mt-5 overflow-hidden rounded-2xl animate-rise"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 sm:px-5">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.06em] uppercase text-[var(--accent)]">
            {t.fixer.stepLabel}
          </p>
          <h2 className="text-sm font-bold text-[var(--ink)] sm:text-base">
            {t.fixer.heading}
          </h2>
        </div>

        {output && !isProcessing && (
          <span
            className={[
              'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
              output.withinKbLimit
                ? 'border-[var(--pass-border)] bg-[var(--pass-soft)] text-[var(--pass)]'
                : 'border-[var(--warn-border)] bg-[var(--warn-soft)] text-[var(--warn)]',
            ].join(' ')}
          >
            {output.withinKbLimit ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                {t.fixer.readyBadge}
              </>
            ) : (
              <>
                <AlertCircle className="h-3.5 w-3.5" />
                {t.fixer.checkLimitBadge}
              </>
            )}
          </span>
        )}
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {/* Clean toggle controls */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap gap-2">
            <ToggleChip
              checked={options.trimBlackBars}
              label={t.fixer.toggles.trimBlackBars}
              onClick={() => toggle('trimBlackBars')}
            />
            {isPhoto && (
              <>
                <ToggleChip
                  checked={options.smartCrop}
                  label={t.fixer.toggles.smartCrop}
                  onClick={() => toggle('smartCrop')}
                />
                <ToggleChip
                  checked={options.balanceLighting}
                  label={t.fixer.toggles.balanceLighting}
                  onClick={() => toggle('balanceLighting')}
                />
                <ToggleChip
                  checked={options.cleanWhiteBg}
                  label={t.fixer.toggles.cleanWhiteBg}
                  onClick={() => toggle('cleanWhiteBg')}
                />
                <ToggleChip
                  checked={options.addNameDate}
                  label={t.fixer.toggles.addNameDate}
                  onClick={() => toggle('addNameDate')}
                />
              </>
            )}
          </div>

          {!isPhoto && (
            <p className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
              {t.fixer.signScannerComingNote}
            </p>
          )}

          {/* Optional Name + Date inputs */}
          {isPhoto && options.addNameDate && (
            <div className="grid gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)]/70 p-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-[11px] font-medium text-[var(--ink-secondary)]">
                {t.fixer.candidateName}
                <input
                  type="text"
                  value={options.candidateName}
                  onChange={(e) =>
                    setOptions((prev) => ({ ...prev, candidateName: e.target.value }))
                  }
                  placeholder={t.fixer.namePlaceholder}
                  className="h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1 text-[11px] font-medium text-[var(--ink-secondary)]">
                {t.fixer.photoDate}
                <input
                  type="date"
                  value={options.photoDate}
                  onChange={(e) =>
                    setOptions((prev) => ({ ...prev, photoDate: e.target.value }))
                  }
                  className="font-mono-spec h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                />
              </label>
            </div>
          )}
        </div>

        {/* Side-by-side real Before vs After preview */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/60 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10px] font-semibold tracking-[0.06em] uppercase text-[var(--ink-muted)]">
                {t.fixer.beforeLabel}
              </span>
              <span className="font-mono-spec text-[10px] text-[var(--ink-muted)]">
                {loadedFile.width}×{loadedFile.height} · {formatKB(loadedFile.sizeBytes)}
              </span>
            </div>
            <div className="flex h-52 items-center justify-center overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2">
              <img
                src={loadedFile.previewUrl}
                alt={t.fixer.beforeLabel}
                className="max-h-full max-w-full object-contain"
              />
            </div>
          </div>

          <div className="rounded-xl border border-[var(--pass-border)] bg-[var(--pass-soft)]/35 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10px] font-semibold tracking-[0.06em] uppercase text-[var(--pass)]">
                {t.fixer.afterLabel}
              </span>
              {output && (
                <span className="font-mono-spec text-[10px] font-semibold text-[var(--pass)]">
                  {output.width}×{output.height} · {formatKB(output.sizeBytes)}
                </span>
              )}
            </div>
            <div className="relative flex h-52 items-center justify-center overflow-hidden rounded-lg border border-[var(--pass-border)] bg-white p-2">
              {isProcessing ? (
                <div className="flex items-center gap-2 text-xs font-medium text-neutral-600">
                  <Loader2 className="h-4 w-4 animate-spin text-[#183A63]" />
                  {t.fixer.processing}
                </div>
              ) : output ? (
                <>
                  <img
                    src={output.url}
                    alt={t.fixer.afterLabel}
                    className="max-h-full max-w-full object-contain shadow-xs"
                  />
                  {output.withinKbLimit && (
                    <span
                      aria-hidden="true"
                      className="stamp-badge pointer-events-none absolute top-2.5 right-2.5 inline-flex items-center gap-0.5 rounded px-2 py-0.5 text-[9px] font-extrabold uppercase"
                    >
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                      {t.preview.ready}
                    </span>
                  )}
                </>
              ) : null}
            </div>
          </div>
        </div>

        {/* Output metrics + Applied fixes */}
        {output && !isProcessing && (
          <div className="space-y-2.5">
            <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-2.5">
                <dt className="text-[10px] text-[var(--ink-muted)]">{t.fixer.outputSize}</dt>
                <dd
                  className={[
                    'font-mono-spec mt-0.5 text-xs font-bold',
                    output.withinKbLimit ? 'text-[var(--pass)]' : 'text-[var(--warn)]',
                  ].join(' ')}
                >
                  {formatKB(output.sizeBytes)}
                </dd>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-2.5">
                <dt className="text-[10px] text-[var(--ink-muted)]">{t.fixer.outputPixels}</dt>
                <dd className="font-mono-spec mt-0.5 text-xs font-bold text-[var(--ink)]">
                  {output.width}×{output.height}
                </dd>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-2.5">
                <dt className="text-[10px] text-[var(--ink-muted)]">{t.fixer.outputFormat}</dt>
                <dd className="font-mono-spec mt-0.5 text-xs font-bold text-[var(--ink)]">
                  {output.format}
                </dd>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-2.5">
                <dt className="text-[10px] text-[var(--ink-muted)]">{t.fixer.qualityLabel}</dt>
                <dd className="font-mono-spec mt-0.5 text-xs font-bold text-[var(--ink)]">
                  {output.format === 'PNG' ? '100%' : `${Math.round(output.qualityUsed * 100)}%`}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
              <span>{t.fixer.appliedLabel}</span>
              {output.appliedFixes.map((fixKey) => (
                <span
                  key={fixKey}
                  className="rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ink-secondary)]"
                >
                  {t.fixer.appliedNames[fixKey as keyof typeof t.fixer.appliedNames] ?? fixKey}
                </span>
              ))}
              {output.usedMinSizePadding && (
                <span className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 text-[10px] font-medium text-[var(--ink-muted)]">
                  {t.fixer.minSizeNote}
                </span>
              )}
            </div>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-[var(--fail-border)] bg-[var(--fail-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--fail)]"
          >
            {error}
          </p>
        )}

        {/* Primary download button */}
        <button
          type="button"
          disabled={!output || isProcessing}
          onClick={handleDownload}
          className={[
            'inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold shadow-sm transition-all cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed',
            downloaded
              ? 'bg-[var(--pass)] text-white'
              : 'bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]',
          ].join(' ')}
        >
          {downloaded ? (
            <>
              <Check className="h-4 w-4 stroke-[2.8]" />
              {t.fixer.downloadedBtn}
            </>
          ) : (
            <>
              <Download className="h-4 w-4" />
              {output
                ? t.fixer.downloadBtn(formatKB(output.sizeBytes), output.format)
                : t.fixer.processing}
            </>
          )}
        </button>
      </div>
    </section>
  );
}

function ToggleChip({
  checked,
  label,
  onClick,
}: {
  checked: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={checked}
      className={[
        'inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-all cursor-pointer',
        checked
          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
          : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]',
      ].join(' ')}
    >
      <span
        className={[
          'flex h-3.5 w-3.5 items-center justify-center rounded-full transition-colors',
          checked
            ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
            : 'border border-[var(--border-strong)]',
        ].join(' ')}
      >
        {checked && <Check className="h-2.5 w-2.5 stroke-[3]" />}
      </span>
      {label}
    </button>
  );
}
