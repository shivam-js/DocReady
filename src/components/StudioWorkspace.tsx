import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Download,
  Eye,
  FileImage,
  Fingerprint,
  FolderPlus,
  Loader2,
  PenLine,
  Printer,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Trash2,
  X,
} from 'lucide-react';
import type { DocRuleSpec } from '../data/presets';
import { useLanguage } from '../i18n/LanguageContext';
import { translateDetailLine, type Translations } from '../i18n/translations';
import type { FormPackItem } from '../lib/formPack';
import {
  fixDocumentImage,
  type FixOptions,
  type FixedOutput,
  type InkColorMode,
} from '../lib/imageFixer';
import type { NoticeExtractionResult } from '../lib/noticeExtractor';
import { generatePrintableA4Sheet } from '../lib/printableSheet';
import { runQualityChecks, type QualityReport } from '../lib/qualityChecker';
import type { DetectionResult, DocKind, LoadedFileInfo } from '../types/document';
import { PresetSelector } from './PresetSelector';
import { QualityScorecard } from './QualityScorecard';

interface StudioWorkspaceProps {
  loadedFile: LoadedFileInfo;
  imageEl: HTMLImageElement;
  isDetecting: boolean;
  detection: DetectionResult | null;
  activeKind: DocKind;
  isManualOverride: boolean;
  selectedPresetId: string;
  presetName: string;
  customRule: DocRuleSpec;
  activeRule: DocRuleSpec | null;
  isInFormPack: boolean;
  onSelectKind: (kind: DocKind) => void;
  onSelectPreset: (id: string) => void;
  onUpdateCustomRule: (next: DocRuleSpec) => void;
  onApplyNoticeRules: (result: NoticeExtractionResult) => void;
  onAddToPack: (item: FormPackItem) => void;
  onReplaceFile: () => void;
  onClearFile: () => void;
}

type InspectorTab = 'rules' | 'adjust' | 'check';

const KIND_ICONS: Record<DocKind, typeof Camera> = {
  photo: Camera,
  signature: PenLine,
  thumb: Fingerprint,
  document: FileImage,
};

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

function localizeReason(detection: DetectionResult, t: Translations): string {
  if (detection.detectedKind === 'document') {
    return detection.face.looksLikeEmbeddedIdPhoto
      ? t.loaded.reasons.embeddedIdPhoto
      : t.loaded.reasons.documentFallback;
  }
  if (detection.face.count > 1) return t.loaded.reasons.multiFace(detection.face.count);
  if (detection.face.count === 1) {
    return t.loaded.reasons.singleFace(Math.round(detection.face.primaryScore * 100));
  }
  if (detection.detectedKind === 'thumb') {
    return detection.confidence === 'high'
      ? t.loaded.reasons.thumbHigh
      : t.loaded.reasons.thumbCheck;
  }
  if (detection.detectedKind === 'signature') {
    return detection.confidence === 'high'
      ? t.loaded.reasons.sigHigh
      : t.loaded.reasons.sigCheck;
  }
  return t.loaded.reasons.fallback;
}

export function StudioWorkspace({
  loadedFile,
  imageEl,
  isDetecting,
  detection,
  activeKind,
  isManualOverride,
  selectedPresetId,
  presetName,
  customRule,
  activeRule,
  isInFormPack,
  onSelectKind,
  onSelectPreset,
  onUpdateCustomRule,
  onApplyNoticeRules,
  onAddToPack,
  onReplaceFile,
  onClearFile,
}: StudioWorkspaceProps) {
  const { lang, t } = useLanguage();
  const [tab, setTab] = useState<InspectorTab>('rules');
  const [previewMode, setPreviewMode] = useState<'output' | 'original'>('output');
  const [showDetails, setShowDetails] = useState(false);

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
    keepOriginalPixels: true,
    boostTextClarity: false,
  });

  const [output, setOutput] = useState<FixedOutput | null>(null);
  const [report, setReport] = useState<QualityReport | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [downloaded, setDownloaded] = useState(false);

  // Live A4 sheet modal/drawer state
  const [showA4Preview, setShowA4Preview] = useState(false);
  const [a4Copies, setA4Copies] = useState<6 | 8 | 12>(8);
  const [a4PreviewUrl, setA4PreviewUrl] = useState<string | null>(null);
  const [isBuildingA4, setIsBuildingA4] = useState(false);

  const isPhoto = activeKind === 'photo';
  const isDocument = activeKind === 'document';

  // Keep dark card edges safe by defaulting border trim OFF in Document mode.
  useEffect(() => {
    if (isDocument) {
      setOptions((prev) => ({ ...prev, trimBlackBars: false }));
    }
  }, [isDocument]);

  // Run real on-device fixing & quality scorecard whenever inputs change.
  useEffect(() => {
    if (isDetecting || !activeRule) {
      setOutput(null);
      setReport(null);
      return;
    }

    let cancelled = false;
    setIsProcessing(true);
    setError(null);
    setDownloaded(false);

    const timer = window.setTimeout(async () => {
      try {
        const result = await fixDocumentImage(imageEl, activeKind, activeRule, detection, options);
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
    }, 110);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isDetecting, imageEl, activeKind, activeRule, detection, options, t.fixer.errorGeneric]);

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

  useEffect(() => {
    if (!showA4Preview || !output || !isPhoto) return;
    let cancelled = false;
    setIsBuildingA4(true);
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
      })
      .finally(() => {
        if (!cancelled) setIsBuildingA4(false);
      });
    return () => {
      cancelled = true;
    };
  }, [showA4Preview, output, a4Copies, isPhoto]);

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

  const handleDownload = () => {
    if (!output) return;
    const ext = output.format === 'PNG' ? 'png' : 'jpg';
    const kb = Math.round(output.sizeBytes / 1024);
    const filename = `docready_${selectedPresetId}_${activeKind}_${kb}kb.${ext}`;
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
    const filename = `docready_${selectedPresetId}_${activeKind}_${kb}kb.${ext}`;
    onAddToPack({
      kind: activeKind,
      blob: output.blob,
      url: URL.createObjectURL(output.blob),
      filename,
      width: output.width,
      height: output.height,
      sizeBytes: output.sizeBytes,
      presetName,
    });
  };

  const handleDownloadA4 = () => {
    if (!a4PreviewUrl) return;
    const link = document.createElement('a');
    link.href = a4PreviewUrl;
    link.download = `docready_a4_${a4Copies}photos_${selectedPresetId}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const allPassed = Boolean(report && report.failCount === 0 && report.warnCount === 0);
  const checkBadgeTone = allPassed
    ? 'bg-[var(--pass-soft)] text-[var(--pass)] border-[var(--pass-border)]'
    : report?.failCount
      ? 'bg-[var(--fail-soft)] text-[var(--fail)] border-[var(--fail-border)]'
      : 'bg-[var(--warn-soft)] text-[var(--warn)] border-[var(--warn-border)]';

  return (
    <div className="space-y-4 animate-rise">
      {/* ================= 1. SLEEK COMPACT TOP FILE BAR ================= */}
      <div className="card-studio rounded-2xl px-4 py-3 sm:px-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* File identity */}
          <div className="flex min-w-0 items-center gap-3">
            <img
              src={loadedFile.previewUrl}
              alt=""
              className="h-10 w-10 shrink-0 rounded-lg border border-[var(--border)] bg-[var(--bg)] object-cover"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-bold text-[var(--ink)]">
                  {loadedFile.name}
                </p>
                <span className="font-mono-spec hidden shrink-0 rounded bg-[var(--surface-muted)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--ink-secondary)] sm:inline">
                  {loadedFile.width}×{loadedFile.height} · {formatKB(loadedFile.sizeBytes)}
                </span>
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[var(--ink-muted)]">
                {isDetecting ? (
                  <span className="inline-flex items-center gap-1.5 text-[var(--accent)]">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    {t.loaded.checkingTitle}
                  </span>
                ) : detection ? (
                  <>
                    <span className="truncate">
                      {isManualOverride
                        ? t.loaded.selectedByYou
                        : `${t.loaded.detectedAuto}: ${t.loaded.kinds[detection.detectedKind].shortLabel} (${detection.confidenceScore}%)`}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowDetails((prev) => !prev)}
                      className="inline-flex items-center gap-0.5 font-medium text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      <span>{lang === 'hi' ? 'विवरण' : 'Details'}</span>
                      <ChevronDown
                        className={`h-3 w-3 transition-transform ${showDetails ? 'rotate-180' : ''}`}
                      />
                    </button>
                  </>
                ) : null}
              </div>
            </div>
          </div>

          {/* Right controls: Segmented Doc Type switcher + Replace/Remove */}
          <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-end">
            <div
              role="group"
              aria-label={t.loaded.typeLabel}
              className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-1"
            >
              {(['photo', 'signature', 'thumb', 'document'] as DocKind[]).map((kind) => {
                const Icon = KIND_ICONS[kind];
                const active = activeKind === kind;
                return (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => onSelectKind(kind)}
                    aria-pressed={active}
                    className={[
                      'inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
                      active
                        ? 'bg-[var(--surface)] text-[var(--accent)] shadow-xs ring-1 ring-[var(--border)]'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]',
                    ].join(' ')}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{t.loaded.kinds[kind].shortLabel}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onReplaceFile}
                title={t.loaded.replaceFile}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink)] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">{t.loaded.replaceFile}</span>
              </button>
              <button
                type="button"
                onClick={onClearFile}
                title={t.loaded.remove}
                aria-label={t.loaded.remove}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--fail-border)] hover:bg-[var(--fail-soft)] hover:text-[var(--fail)] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Collapsible detection reasoning (hidden by default for zero clutter!) */}
        {showDetails && detection && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5 text-[11px] text-[var(--ink-secondary)]">
            <p>{localizeReason(detection, t)}</p>
            <div className="flex flex-wrap gap-1.5">
              {detection.details.map((d) => (
                <span
                  key={d}
                  className="font-mono-spec rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] text-[var(--ink-muted)]"
                >
                  {translateDetailLine(d, lang)}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ================= 2. FOCUSED 2-COLUMN STUDIO GRID ================= */}
      <div className="grid items-start gap-5 lg:grid-cols-[1.06fr_0.94fr]">
        {/* LEFT: Sticky Live Preview Canvas + Primary Download */}
        <div className="lg:sticky lg:top-20 space-y-3">
          <div className="card-studio overflow-hidden rounded-2xl p-4 sm:p-5">
            {/* Preview mode toggle bar */}
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-0.5">
                <button
                  type="button"
                  onClick={() => setPreviewMode('output')}
                  className={[
                    'h-7 rounded-md px-3 text-xs font-semibold transition-all cursor-pointer',
                    previewMode === 'output'
                      ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)]',
                  ].join(' ')}
                >
                  {t.fixer.afterLabel}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('original')}
                  className={[
                    'h-7 rounded-md px-3 text-xs font-semibold transition-all cursor-pointer',
                    previewMode === 'original'
                      ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)]',
                  ].join(' ')}
                >
                  {t.fixer.beforeLabel}
                </button>
              </div>

              {output && !isProcessing && (
                <span
                  className={[
                    'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                    output.withinKbLimit
                      ? 'border-[var(--pass-border)] bg-[var(--pass-soft)] text-[var(--pass)]'
                      : 'border-[var(--warn-border)] bg-[var(--warn-soft)] text-[var(--warn)]',
                  ].join(' ')}
                >
                  {output.withinKbLimit ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <AlertCircle className="h-3.5 w-3.5" />
                  )}
                  {output.withinKbLimit ? t.fixer.readyBadge : t.fixer.checkLimitBadge}
                </span>
              )}
            </div>

            {/* Big crisp stage */}
            <div className="relative flex min-h-[290px] max-h-[400px] items-center justify-center overflow-hidden rounded-xl border border-[var(--border)] bg-[#eceae4] p-5 dark:bg-[#0d1219]">
              {isDetecting || isProcessing ? (
                <div className="flex flex-col items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
                  <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
                  {isDetecting ? t.loaded.checkingTitle : t.fixer.processing}
                </div>
              ) : previewMode === 'original' ? (
                <img
                  src={loadedFile.previewUrl}
                  alt={t.fixer.beforeLabel}
                  className="max-h-[340px] max-w-full rounded-[3px] border border-black/10 bg-white object-contain shadow-md"
                />
              ) : output ? (
                <>
                  <img
                    src={output.url}
                    alt={t.fixer.afterLabel}
                    className="max-h-[340px] max-w-full rounded-[3px] border border-black/10 bg-white object-contain shadow-md"
                  />
                  {output.withinKbLimit && (
                    <span
                      aria-hidden="true"
                      className="stamp-badge pointer-events-none absolute top-3.5 right-3.5 inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-extrabold uppercase"
                    >
                      <Check className="h-3 w-3 stroke-[3]" />
                      {t.preview.ready}
                    </span>
                  )}
                </>
              ) : (
                <p className="text-xs text-[var(--ink-muted)]">
                  {lang === 'hi'
                    ? 'दाईं ओर से कोई फॉर्म या कस्टम साइज़ चुनें।'
                    : 'Choose a preset or custom size on the right.'}
                </p>
              )}
            </div>

            {/* Clean minimal 3-metric bar (no noisy boxes!) */}
            {output && !isProcessing && (
              <div className="mt-4 grid grid-cols-3 divide-x divide-[var(--border)] rounded-xl bg-[var(--surface-muted)] py-2.5 text-center">
                <div className="px-2">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                    {t.fixer.outputSize}
                  </p>
                  <p
                    className={[
                      'font-mono-spec mt-0.5 text-sm font-bold',
                      output.withinKbLimit ? 'text-[var(--pass)]' : 'text-[var(--warn)]',
                    ].join(' ')}
                  >
                    {formatKB(output.sizeBytes)}
                  </p>
                </div>
                <div className="px-2">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                    {t.fixer.outputPixels}
                  </p>
                  <p className="font-mono-spec mt-0.5 text-sm font-bold text-[var(--ink)]">
                    {output.width}×{output.height}
                  </p>
                </div>
                <div className="px-2">
                  <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                    {t.fixer.qualityLabel}
                  </p>
                  <p className="font-mono-spec mt-0.5 text-sm font-bold text-[var(--ink)]">
                    {output.format === 'PNG' ? '100%' : `${Math.round(output.qualityUsed * 100)}%`}
                  </p>
                </div>
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-[var(--fail-border)] bg-[var(--fail-soft)] px-3 py-2 text-xs font-medium text-[var(--fail)]"
              >
                {error}
              </p>
            )}

            {/* Primary Download CTA */}
            <button
              type="button"
              disabled={!output || isProcessing}
              onClick={handleDownload}
              className={[
                'mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold shadow-sm transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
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

            {/* Clean secondary utility row */}
            <div className={`mt-2.5 grid gap-2 ${isPhoto ? 'grid-cols-2' : 'grid-cols-1'}`}>
              <button
                type="button"
                disabled={!output || isProcessing}
                onClick={handleAddPack}
                className={[
                  'inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50',
                  isInFormPack
                    ? 'border-[var(--pass-border)] bg-[var(--pass-soft)] text-[var(--pass)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]',
                ].join(' ')}
              >
                {isInFormPack ? (
                  <>
                    <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    {t.formPack.addedBtn}
                  </>
                ) : (
                  <>
                    <FolderPlus className="h-3.5 w-3.5" />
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
                    'inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50',
                    showA4Preview
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]',
                  ].join(' ')}
                >
                  <Eye className="h-3.5 w-3.5" />
                  {showA4Preview ? t.formPack.hideA4Preview : t.formPack.previewA4Btn}
                </button>
              )}
            </div>

            {/* Clean inline A4 Preview drawer */}
            {isPhoto && showA4Preview && (
              <div className="mt-3 space-y-2.5 border-t border-[var(--border)] pt-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-medium text-[var(--ink-muted)]">
                      {t.formPack.copiesLabel}
                    </span>
                    {([6, 8, 12] as const).map((count) => (
                      <button
                        key={count}
                        type="button"
                        onClick={() => setA4Copies(count)}
                        className={[
                          'font-mono-spec h-6 rounded-md px-2 text-[11px] font-semibold cursor-pointer',
                          a4Copies === count
                            ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                            : 'bg-[var(--surface-muted)] text-[var(--ink-secondary)] hover:text-[var(--ink)]',
                        ].join(' ')}
                      >
                        {count}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowA4Preview(false)}
                    className="text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                    aria-label={t.formPack.hideA4Preview}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex justify-center rounded-xl bg-[#e9e6de] p-3 dark:bg-[#0d1219]">
                  {isBuildingA4 || !a4PreviewUrl ? (
                    <Loader2 className="my-10 h-5 w-5 animate-spin text-[var(--accent)]" />
                  ) : (
                    <img
                      src={a4PreviewUrl}
                      alt={t.formPack.a4PreviewTitle}
                      className="max-h-56 w-auto rounded-[2px] border border-black/15 bg-white shadow-md"
                    />
                  )}
                </div>

                <button
                  type="button"
                  disabled={!a4PreviewUrl || isBuildingA4}
                  onClick={handleDownloadA4}
                  className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--ink)] text-xs font-bold text-[var(--bg)] hover:opacity-90 cursor-pointer disabled:opacity-50"
                >
                  <Printer className="h-3.5 w-3.5" />
                  {t.formPack.downloadA4Count(a4Copies)}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Clean 3-Tab Studio Inspector (ONE panel open at a time!) */}
        <div className="card-studio overflow-hidden rounded-2xl">
          {/* Crisp 3-Tab Navigation */}
          <div
            role="tablist"
            className="grid grid-cols-3 border-b border-[var(--border)] bg-[var(--surface-muted)]/70 p-1.5"
          >
            <TabButton
              active={tab === 'rules'}
              onClick={() => setTab('rules')}
              icon={<ShieldCheck className="h-3.5 w-3.5" />}
              label={lang === 'hi' ? 'नियम' : 'Rules'}
            />
            <TabButton
              active={tab === 'adjust'}
              onClick={() => setTab('adjust')}
              icon={<Sliders className="h-3.5 w-3.5" />}
              label={lang === 'hi' ? 'सेटिंग्स' : 'Adjust'}
            />
            <TabButton
              active={tab === 'check'}
              onClick={() => setTab('check')}
              icon={<CheckCircle2 className="h-3.5 w-3.5" />}
              label={lang === 'hi' ? 'जाँच' : 'Check'}
              badge={
                report ? (
                  <span
                    className={`font-mono-spec rounded-full border px-1.5 text-[10px] font-bold ${checkBadgeTone}`}
                  >
                    {report.passedCount}/{report.totalCount}
                  </span>
                ) : null
              }
            />
          </div>

          {/* Tab Body */}
          <div className="p-4 sm:p-5">
            {tab === 'rules' && (
              <PresetSelector
                embedded
                loadedFile={loadedFile}
                activeKind={activeKind}
                selectedPresetId={selectedPresetId}
                customRule={customRule}
                onSelectPreset={onSelectPreset}
                onUpdateCustomRule={onUpdateCustomRule}
                onApplyNoticeRules={onApplyNoticeRules}
              />
            )}

            {tab === 'adjust' && (
              <div className="space-y-5">
                {isPhoto && (
                  <>
                    <SettingGroup title={lang === 'hi' ? 'फ़्रेमिंग व रोशनी' : 'Framing & Lighting'}>
                      <SwitchRow
                        checked={options.trimBlackBars}
                        label={t.fixer.toggles.trimBlackBars}
                        desc={lang === 'hi' ? 'काले पैडिंग किनारे अपने-आप हटाएँ' : 'Automatically remove dark edge padding'}
                        onToggle={() => toggle('trimBlackBars')}
                      />
                      <SwitchRow
                        checked={options.smartCrop}
                        label={t.fixer.toggles.smartCrop}
                        desc={lang === 'hi' ? 'चेहरे व सिर के लिए सही जगह रखें' : 'Keep headroom & shoulders balanced'}
                        onToggle={() => toggle('smartCrop')}
                      />
                      <SwitchRow
                        checked={options.balanceLighting}
                        label={t.fixer.toggles.balanceLighting}
                        desc={lang === 'hi' ? 'कम रोशनी को हल्का साफ़ करें' : 'Gently lift dim indoor lighting'}
                        onToggle={() => toggle('balanceLighting')}
                      />
                      <SwitchRow
                        checked={options.cleanWhiteBg}
                        label={t.fixer.toggles.cleanWhiteBg}
                        desc={lang === 'hi' ? 'किसी भी बैकग्राउंड को सफ़ेद बनाएँ' : 'Clean any background to pure white'}
                        onToggle={() => toggle('cleanWhiteBg')}
                      />
                    </SettingGroup>

                    <SettingGroup title={lang === 'hi' ? 'नाम व तारीख़ पट्टी' : 'Photo Label Strip'}>
                      <SwitchRow
                        checked={options.addName}
                        label={t.fixer.toggles.addName}
                        desc={lang === 'hi' ? 'फ़ोटो के नीचे नाम लिखें' : 'Print candidate name neatly below photo'}
                        onToggle={() => toggle('addName')}
                      />
                      {options.addName && (
                        <input
                          type="text"
                          value={options.candidateName}
                          onChange={(e) =>
                            setOptions((prev) => ({ ...prev, candidateName: e.target.value }))
                          }
                          placeholder={t.fixer.namePlaceholder}
                          className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
                        />
                      )}

                      <SwitchRow
                        checked={options.addDate}
                        label={t.fixer.toggles.addDate}
                        desc={lang === 'hi' ? 'फ़ोटो की तारीख़ (DOP) जोड़ें' : 'Print date of photo (DOP) below'}
                        onToggle={() => toggle('addDate')}
                      />
                      {options.addDate && (
                        <input
                          type="date"
                          value={options.photoDate}
                          onChange={(e) =>
                            setOptions((prev) => ({ ...prev, photoDate: e.target.value }))
                          }
                          className="font-mono-spec h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-xs text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                        />
                      )}
                    </SettingGroup>
                  </>
                )}

                {isDocument && (
                  <SettingGroup title={lang === 'hi' ? 'डॉक्यूमेंट कम्प्रेशन' : 'Document Compression'}>
                    <SwitchRow
                      checked={options.keepOriginalPixels}
                      label={t.fixer.toggles.keepOriginalPixels}
                      desc={lang === 'hi' ? 'टेक्स्ट साफ़ रखने के लिए पूरा साइज़ रखें' : 'Prioritize full sharpness before scaling down'}
                      onToggle={() => toggle('keepOriginalPixels')}
                    />
                    <SwitchRow
                      checked={options.boostTextClarity}
                      label={t.fixer.toggles.boostTextClarity}
                      desc={lang === 'hi' ? 'हल्के स्कैन का कॉन्ट्रास्ट बढ़ाएँ' : 'Slightly sharpen faint text on scans'}
                      onToggle={() => toggle('boostTextClarity')}
                    />
                    <SwitchRow
                      checked={options.trimBlackBars}
                      label={t.fixer.toggles.trimBlackBars}
                      desc={lang === 'hi' ? 'केवल तब चालू करें जब काले किनारे हों' : 'Only enable if extra black bars exist'}
                      onToggle={() => toggle('trimBlackBars')}
                    />
                  </SettingGroup>
                )}

                {!isPhoto && !isDocument && (
                  <>
                    <SettingGroup title={lang === 'hi' ? 'कागज़ स्कैनर' : 'Paper Scanner'}>
                      <SwitchRow
                        checked={options.trimBlackBars}
                        label={t.fixer.toggles.trimBlackBars}
                        desc={lang === 'hi' ? 'काले बॉर्डर हटाएँ' : 'Trim dark border padding'}
                        onToggle={() => toggle('trimBlackBars')}
                      />
                      <SwitchRow
                        checked={options.erasePaperShadows}
                        label={t.fixer.toggles.erasePaperShadows}
                        desc={lang === 'hi' ? 'कागज़ की छाया हटाकर सफ़ेद बनाएँ' : 'Turn grey/yellow paper crisp white'}
                        onToggle={() => toggle('erasePaperShadows')}
                      />
                      <SwitchRow
                        checked={options.tightInkCrop}
                        label={t.fixer.toggles.tightInkCrop}
                        desc={lang === 'hi' ? 'खाली कागज़ काटकर स्याही पास लाएँ' : 'Crop empty margins around ink'}
                        onToggle={() => toggle('tightInkCrop')}
                      />
                    </SettingGroup>

                    <SettingGroup title={t.fixer.inkColorLabel}>
                      <div className="grid grid-cols-3 gap-2">
                        {(['original', 'black', 'blue'] as InkColorMode[]).map((mode) => {
                          const active = options.inkColor === mode;
                          const dot =
                            mode === 'black'
                              ? 'bg-neutral-900 dark:bg-neutral-100'
                              : mode === 'blue'
                                ? 'bg-[#1D4ED8]'
                                : 'bg-gradient-to-br from-neutral-700 to-blue-600';
                          return (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => setOptions((p) => ({ ...p, inkColor: mode }))}
                              className={[
                                'inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer',
                                active
                                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]',
                              ].join(' ')}
                            >
                              <span className={`h-2.5 w-2.5 rounded-full ${dot}`} />
                              {t.fixer.inkColors[mode]}
                            </button>
                          );
                        })}
                      </div>
                    </SettingGroup>
                  </>
                )}
              </div>
            )}

            {tab === 'check' && (
              <div>
                {report ? (
                  <QualityScorecard report={report} />
                ) : (
                  <div className="py-10 text-center text-xs text-[var(--ink-muted)]">
                    {t.fixer.processing}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
  badge,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  badge?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={[
        'inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap',
        active
          ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs ring-1 ring-[var(--border)]'
          : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]',
      ].join(' ')}
    >
      {icon}
      <span>{label}</span>
      {badge}
    </button>
  );
}

function SettingGroup({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2.5">
      <p className="text-[11px] font-semibold tracking-[0.06em] uppercase text-[var(--ink-muted)]">
        {title}
      </p>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function SwitchRow({
  checked,
  label,
  desc,
  onToggle,
}: {
  checked: boolean;
  label: string;
  desc: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/50 px-3.5 py-2.5 text-left transition-colors hover:border-[var(--border-strong)] cursor-pointer"
    >
      <div className="min-w-0">
        <p className="text-xs font-semibold text-[var(--ink)]">{label}</p>
        <p className="text-[11px] text-[var(--ink-muted)]">{desc}</p>
      </div>
      <span
        aria-hidden="true"
        className={[
          'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors',
          checked ? 'bg-[var(--accent)]' : 'bg-[var(--border-strong)]',
        ].join(' ')}
      >
        <span
          className={[
            'inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform',
            checked ? 'translate-x-4.5' : 'translate-x-1',
          ].join(' ')}
        />
      </span>
    </button>
  );
}
