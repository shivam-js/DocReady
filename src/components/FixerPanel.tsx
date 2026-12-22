import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Download,
  Eye,
  FolderPlus,
  Loader2,
  Printer,
  X,
} from 'lucide-react';
import type { DocRuleSpec } from '../data/presets';
import { useLanguage } from '../i18n/LanguageContext';
import type { FormPackItem } from '../lib/formPack';
import {
  fixDocumentImage,
  type FixOptions,
  type FixedOutput,
  type InkColorMode,
} from '../lib/imageFixer';
import { generatePrintableA4Sheet } from '../lib/printableSheet';
import { runQualityChecks, type QualityReport } from '../lib/qualityChecker';
import { QualityScorecard } from './QualityScorecard';
import type { DetectionResult, DocKind, LoadedFileInfo } from '../types/document';

interface FixerPanelProps {
  imageEl: HTMLImageElement;
  loadedFile: LoadedFileInfo;
  activeKind: DocKind;
  presetId: string;
  presetName: string;
  activeRule: DocRuleSpec;
  detection: DetectionResult | null;
  isInFormPack: boolean;
  onAddToPack: (item: FormPackItem) => void;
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
  presetName,
  activeRule,
  detection,
  isInFormPack,
  onAddToPack,
}: FixerPanelProps) {
  const { t } = useLanguage();
  const [options, setOptions] = useState<FixOptions>({
    trimBlackBars: true,
    smartCrop: true,
    balanceLighting: true,
    cleanWhiteBg: false,
    addName: false,
    addDate: false,
    candidateName: '',
    photoDate: getTodayIso(),
    erasePaperShadows: true,
    tightInkCrop: true,
    inkColor: 'original',
    // Document / Compress-Only options
    keepOriginalPixels: true,
    boostTextClarity: false,
  });
  const [output, setOutput] = useState<FixedOutput | null>(null);

  // Default black-bar trimming OFF for full documents so dark ID card borders stay safe.
  useEffect(() => {
    if (activeKind === 'document') {
      setOptions((prev) => ({ ...prev, trimBlackBars: false }));
    }
  }, [activeKind]);
  const [report, setReport] = useState<QualityReport | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloaded, setDownloaded] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [showA4Preview, setShowA4Preview] = useState(false);
  const [a4Copies, setA4Copies] = useState<6 | 8 | 12>(8);
  const [a4PreviewUrl, setA4PreviewUrl] = useState<string | null>(null);
  const [a4PreviewBlob, setA4PreviewBlob] = useState<Blob | null>(null);
  const [isBuildingPreview, setIsBuildingPreview] = useState(false);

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

        const qc = await runQualityChecks(activeKind, activeRule, detection, result, imageEl);
        if (!cancelled) setReport(qc);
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

  useEffect(() => {
    return () => {
      if (a4PreviewUrl) URL.revokeObjectURL(a4PreviewUrl);
    };
  }, [a4PreviewUrl]);

  // Rebuild real A4 sheet preview whenever toggled on, copy count changes, or fixed photo updates.
  useEffect(() => {
    if (!showA4Preview || !output || activeKind !== 'photo') return;

    let cancelled = false;
    setIsBuildingPreview(true);

    generatePrintableA4Sheet(output.url, a4Copies)
      .then((sheet) => {
        if (cancelled) {
          URL.revokeObjectURL(sheet.url);
          return;
        }
        setA4PreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return sheet.url;
        });
        setA4PreviewBlob(sheet.blob);
      })
      .finally(() => {
        if (!cancelled) setIsBuildingPreview(false);
      });

    return () => {
      cancelled = true;
    };
  }, [showA4Preview, output, a4Copies, activeKind]);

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

  const handleAddPack = () => {
    if (!output) return;
    const ext = output.format === 'PNG' ? 'png' : 'jpg';
    const kb = Math.round(output.sizeBytes / 1024);
    const filename = `docready_${presetId}_${activeKind}_${kb}kb.${ext}`;
    const packUrl = URL.createObjectURL(output.blob);
    onAddToPack({
      kind: activeKind,
      blob: output.blob,
      url: packUrl,
      filename,
      width: output.width,
      height: output.height,
      sizeBytes: output.sizeBytes,
      presetName,
    });
  };

  const handlePrintA4 = async () => {
    if (!output) return;
    setIsPrinting(true);
    try {
      let urlToSave = a4PreviewUrl;
      let shouldRevoke = false;

      if (!urlToSave || !a4PreviewBlob) {
        const sheet = await generatePrintableA4Sheet(output.url, a4Copies);
        urlToSave = sheet.url;
        shouldRevoke = true;
      }

      const link = document.createElement('a');
      link.href = urlToSave;
      link.download = `docready_a4_${a4Copies}photos_${presetId}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      if (shouldRevoke) {
        window.setTimeout(() => URL.revokeObjectURL(urlToSave!), 3000);
      }
    } finally {
      setIsPrinting(false);
    }
  };

  const toggle = (
    key: keyof Pick<
      FixOptions,
      | 'trimBlackBars'
      | 'smartCrop'
      | 'balanceLighting'
      | 'cleanWhiteBg'
      | 'addName'
      | 'addDate'
      | 'erasePaperShadows'
      | 'tightInkCrop'
      | 'keepOriginalPixels'
      | 'boostTextClarity'
    >
  ) => {
    setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const setInkColor = (mode: InkColorMode) => {
    setOptions((prev) => ({ ...prev, inkColor: mode }));
  };

  const isPhoto = activeKind === 'photo';
  const isDocument = activeKind === 'document';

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
            {isPhoto
              ? t.fixer.heading
              : isDocument
                ? t.fixer.documentHeading
                : t.fixer.scannerHeading}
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
            {!isDocument && (
              <ToggleChip
                checked={options.trimBlackBars}
                label={t.fixer.toggles.trimBlackBars}
                onClick={() => toggle('trimBlackBars')}
              />
            )}
            {isPhoto ? (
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
                  checked={options.addName}
                  label={t.fixer.toggles.addName}
                  onClick={() => toggle('addName')}
                />
                <ToggleChip
                  checked={options.addDate}
                  label={t.fixer.toggles.addDate}
                  onClick={() => toggle('addDate')}
                />
              </>
            ) : isDocument ? (
              <>
                <ToggleChip
                  checked={options.keepOriginalPixels}
                  label={t.fixer.toggles.keepOriginalPixels}
                  onClick={() => toggle('keepOriginalPixels')}
                />
                <ToggleChip
                  checked={options.boostTextClarity}
                  label={t.fixer.toggles.boostTextClarity}
                  onClick={() => toggle('boostTextClarity')}
                />
                <ToggleChip
                  checked={options.trimBlackBars}
                  label={t.fixer.toggles.trimBlackBars}
                  onClick={() => toggle('trimBlackBars')}
                />
              </>
            ) : (
              <>
                <ToggleChip
                  checked={options.erasePaperShadows}
                  label={t.fixer.toggles.erasePaperShadows}
                  onClick={() => toggle('erasePaperShadows')}
                />
                <ToggleChip
                  checked={options.tightInkCrop}
                  label={t.fixer.toggles.tightInkCrop}
                  onClick={() => toggle('tightInkCrop')}
                />
              </>
            )}
          </div>

          {/* Ink color selector for Signature & Thumbprint scanner mode */}
          {!isPhoto && !isDocument && (
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className="text-[11px] font-medium text-[var(--ink-muted)]">
                {t.fixer.inkColorLabel}
              </span>
              {(['original', 'black', 'blue'] as InkColorMode[]).map((mode) => {
                const active = options.inkColor === mode;
                const dotColor =
                  mode === 'black'
                    ? 'bg-neutral-900 dark:bg-neutral-100'
                    : mode === 'blue'
                      ? 'bg-[#1D4ED8]'
                      : 'bg-gradient-to-br from-neutral-700 to-blue-600';
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setInkColor(mode)}
                    aria-pressed={active}
                    className={[
                      'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-all cursor-pointer',
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]',
                    ].join(' ')}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-2.5 w-2.5 rounded-full border border-white/40 ${dotColor}`}
                    />
                    {t.fixer.inkColors[mode]}
                  </button>
                );
              })}
            </div>
          )}

          {/* Separate Name and/or Date inputs */}
          {isPhoto && (options.addName || options.addDate) && (
            <div
              className={[
                'grid gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)]/70 p-3',
                options.addName && options.addDate ? 'sm:grid-cols-2' : 'sm:grid-cols-1',
              ].join(' ')}
            >
              {options.addName && (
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
              )}

              {options.addDate && (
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
              )}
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
            <div className="relative flex h-52 items-center justify-center overflow-hidden rounded-lg border border-[var(--pass-border)] bg-[#eceae4] dark:bg-[#1f2630] p-3">
              {isProcessing ? (
                <div className="flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
                  {t.fixer.processing}
                </div>
              ) : output ? (
                <>
                  <img
                    src={output.url}
                    alt={t.fixer.afterLabel}
                    className="max-h-full max-w-full rounded-[2px] border border-black/10 bg-white object-contain shadow-sm"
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

            {report && <QualityScorecard report={report} />}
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

        {/* Feature #8 secondary actions: Form Pack ZIP + A4 Printable Sheet */}
        <div
          className={[
            'grid gap-2',
            isPhoto ? 'sm:grid-cols-2' : 'grid-cols-1',
          ].join(' ')}
        >
          <button
            type="button"
            disabled={!output || isProcessing}
            onClick={handleAddPack}
            className={[
              'inline-flex h-10 items-center justify-center gap-2 rounded-xl border px-4 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50',
              isInFormPack
                ? 'border-[var(--pass-border)] bg-[var(--pass-soft)] text-[var(--pass)]'
                : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)]',
            ].join(' ')}
          >
            {isInFormPack ? (
              <>
                <Check className="h-3.5 w-3.5 stroke-[2.6]" />
                {t.formPack.addedBtn}
              </>
            ) : (
              <>
                <FolderPlus className="h-3.5 w-3.5 text-[var(--accent)]" />
                {t.formPack.addBtn}
              </>
            )}
          </button>

          {isPhoto && (
            <button
              type="button"
              disabled={!output || isProcessing}
              onClick={() => setShowA4Preview((prev) => !prev)}
              aria-pressed={showA4Preview}
              className={[
                'inline-flex h-10 items-center justify-center gap-2 rounded-xl border px-4 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50',
                showA4Preview
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)]',
              ].join(' ')}
            >
              <Eye className="h-3.5 w-3.5" />
              {showA4Preview ? t.formPack.hideA4Preview : t.formPack.previewA4Btn}
            </button>
          )}
        </div>

        {/* Live A4 Printable Sheet Preview Drawer */}
        {isPhoto && showA4Preview && (
          <div className="space-y-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)]/85 p-3.5 animate-rise">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[var(--ink)]">
                  {t.formPack.a4PreviewTitle}
                </p>
                <p className="text-[11px] text-[var(--ink-secondary)]">
                  {t.formPack.a4PreviewSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowA4Preview(false)}
                aria-label={t.formPack.hideA4Preview}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-[var(--ink-muted)]">
                {t.formPack.copiesLabel}
              </span>
              {([6, 8, 12] as const).map((count) => {
                const active = a4Copies === count;
                return (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setA4Copies(count)}
                    className={[
                      'font-mono-spec h-7 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors cursor-pointer',
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]',
                    ].join(' ')}
                  >
                    {count}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-center rounded-xl border border-[var(--border)] bg-[#e9e6de] dark:bg-[#1f2630] p-3">
              {isBuildingPreview || !a4PreviewUrl ? (
                <div className="flex items-center gap-2 py-12 text-xs font-medium text-[var(--ink-secondary)]">
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
                  {t.formPack.buildingA4}
                </div>
              ) : (
                <img
                  src={a4PreviewUrl}
                  alt={t.formPack.a4PreviewTitle}
                  className="max-h-72 w-auto rounded-[2px] border border-black/15 bg-white shadow-md"
                />
              )}
            </div>

            <button
              type="button"
              disabled={isBuildingPreview || isPrinting || !a4PreviewUrl}
              onClick={handlePrintA4}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-xs font-bold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] cursor-pointer disabled:opacity-50"
            >
              {isPrinting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {t.formPack.buildingA4}
                </>
              ) : (
                <>
                  <Printer className="h-3.5 w-3.5" />
                  {t.formPack.downloadA4Count(a4Copies)}
                </>
              )}
            </button>
          </div>
        )}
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
