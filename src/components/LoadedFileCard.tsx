import { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  FileImage,
  Fingerprint,
  Loader2,
  PenLine,
  RotateCcw,
  ScanFace,
  Trash2,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { translateDetailLine, type Translations } from '../i18n/translations';
import type {
  DetectionResult,
  DocKind,
  LoadedFileInfo,
} from '../types/document';

interface LoadedFileCardProps {
  loadedFile: LoadedFileInfo;
  isDetecting: boolean;
  detection: DetectionResult | null;
  selectedKind: DocKind | null;
  isManualOverride: boolean;
  onSelectKind: (kind: DocKind) => void;
  onReplace: () => void;
  onClear: () => void;
}

const KIND_ICONS: Record<DocKind, typeof Camera> = {
  photo: Camera,
  signature: PenLine,
  thumb: Fingerprint,
  document: FileImage,
};

function formatKB(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function formatRatio(width: number, height: number): string {
  if (!width || !height) return '—';
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const d = gcd(width, height);
  const w = width / d;
  const h = height / d;
  if (w <= 20 && h <= 20) return `${w}:${h}`;
  return `${(width / height).toFixed(2)}:1`;
}

function shortType(mime: string): string {
  if (mime === 'image/jpeg') return 'JPG';
  if (mime === 'image/png') return 'PNG';
  if (mime === 'image/webp') return 'WEBP';
  return 'IMG';
}

function localizeReason(detection: DetectionResult, t: Translations): string {
  if (detection.detectedKind === 'document') {
    return detection.face.looksLikeEmbeddedIdPhoto
      ? t.loaded.reasons.embeddedIdPhoto
      : t.loaded.reasons.documentFallback;
  }
  if (detection.face.count > 1) {
    return t.loaded.reasons.multiFace(detection.face.count);
  }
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

export function LoadedFileCard({
  loadedFile,
  isDetecting,
  detection,
  selectedKind,
  isManualOverride,
  onSelectKind,
  onReplace,
  onClear,
}: LoadedFileCardProps) {
  const { lang, t } = useLanguage();
  const [showOverlay, setShowOverlay] = useState(true);
  const [showDetails, setShowDetails] = useState(false);

  const activeKind: DocKind = selectedKind ?? detection?.detectedKind ?? 'photo';
  const activeMeta = t.loaded.kinds[activeKind];
  const ActiveIcon = KIND_ICONS[activeKind];
  const hasFaceBoxes = (detection?.face.boxes.length ?? 0) > 0 && activeKind === 'photo';

  const confidenceStyle =
    detection?.confidence === 'high'
      ? 'border-[var(--pass-border)] bg-[var(--pass-soft)] text-[var(--pass)]'
      : detection?.confidence === 'medium'
        ? 'border-[var(--warn-border)] bg-[var(--warn-soft)] text-[var(--warn)]'
        : 'border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink-secondary)]';

  const confidenceLabel =
    detection?.confidence === 'high'
      ? t.loaded.highMatch(detection.confidenceScore)
      : detection?.confidence === 'medium'
        ? t.loaded.checkOnce(detection.confidenceScore)
        : t.loaded.pickManually;

  return (
    <div className="card-studio overflow-hidden rounded-2xl">
      {/* Top filename bar */}
      <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--pass)]" />
          <span className="truncate text-sm font-semibold text-[var(--ink)]">
            {loadedFile.name}
          </span>
        </div>
        <span className="font-mono-spec ml-3 shrink-0 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
          {shortType(loadedFile.mimeType)}
        </span>
      </div>

      {/* Main body */}
      <div className="grid gap-5 p-4 sm:grid-cols-[164px_1fr] sm:p-5">
        <div className="flex flex-col gap-2">
          <div className="relative flex w-full items-center justify-center overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)]">
            <div className="relative w-full">
              <img
                src={loadedFile.previewUrl}
                alt="Your loaded file preview"
                className="block max-h-64 w-full object-contain"
              />

              {!isDetecting && hasFaceBoxes && showOverlay && detection && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="relative h-full w-full">
                    <FaceOverlayBoxes
                      imgWidth={loadedFile.width}
                      imgHeight={loadedFile.height}
                      detection={detection}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {!isDetecting && hasFaceBoxes && (
            <button
              type="button"
              onClick={() => setShowOverlay((prev) => !prev)}
              className="inline-flex h-7 items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 text-[11px] font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)] cursor-pointer"
            >
              {showOverlay ? (
                <>
                  <EyeOff className="h-3 w-3" />
                  {t.loaded.hideFaceBox}
                </>
              ) : (
                <>
                  <Eye className="h-3 w-3" />
                  {t.loaded.showFaceBox}
                </>
              )}
            </button>
          )}
        </div>

        {/* Details & detection column */}
        <div className="flex min-w-0 flex-col justify-between gap-4">
          <div className="space-y-3.5">
            <dl className="grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-2.5">
                <dt className="text-[11px] text-[var(--ink-muted)]">{t.loaded.size}</dt>
                <dd className="font-mono-spec mt-0.5 text-sm font-semibold text-[var(--ink)]">
                  {formatKB(loadedFile.sizeBytes)}
                </dd>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-2.5">
                <dt className="text-[11px] text-[var(--ink-muted)]">{t.loaded.pixels}</dt>
                <dd className="font-mono-spec mt-0.5 text-sm font-semibold text-[var(--ink)]">
                  {loadedFile.width}×{loadedFile.height}
                </dd>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-2.5">
                <dt className="text-[11px] text-[var(--ink-muted)]">{t.loaded.ratio}</dt>
                <dd className="font-mono-spec mt-0.5 text-sm font-semibold text-[var(--ink)]">
                  {formatRatio(loadedFile.width, loadedFile.height)}
                </dd>
              </div>
            </dl>

            {isDetecting ? (
              <div className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)]/80 px-3.5 py-3">
                <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--accent)]" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--ink)]">
                    {t.loaded.checkingTitle}
                  </p>
                  <p className="text-xs text-[var(--ink-muted)]">
                    {t.loaded.checkingSubtitle}
                  </p>
                </div>
              </div>
            ) : detection ? (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/70 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--accent)]">
                      <ActiveIcon className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-[11px] font-semibold tracking-[0.04em] uppercase text-[var(--ink-muted)]">
                        {isManualOverride ? t.loaded.selectedByYou : t.loaded.detectedAuto}
                      </p>
                      <p className="text-sm font-bold text-[var(--ink)]">
                        {activeMeta.label}
                      </p>
                    </div>
                  </div>

                  {!isManualOverride ? (
                    <span
                      className={[
                        'font-mono-spec rounded-full border px-2.5 py-0.5 text-[10px] font-semibold',
                        confidenceStyle,
                      ].join(' ')}
                    >
                      {confidenceLabel}
                    </span>
                  ) : (
                    <span className="rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--ink-secondary)]">
                      {t.loaded.manualOverride}
                    </span>
                  )}
                </div>

                <p className="mt-2.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {isManualOverride ? activeMeta.nextHint : localizeReason(detection, t)}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[11px] font-medium text-[var(--ink-muted)]">
                    {t.loaded.typeLabel}
                  </span>
                  {(['photo', 'signature', 'thumb', 'document'] as DocKind[]).map((kind) => {
                    const meta = t.loaded.kinds[kind];
                    const ChipIcon = KIND_ICONS[kind];
                    const active = activeKind === kind;
                    return (
                      <button
                        key={kind}
                        type="button"
                        onClick={() => onSelectKind(kind)}
                        aria-pressed={active}
                        className={[
                          'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-all cursor-pointer',
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] shadow-xs'
                            : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]',
                        ].join(' ')}
                      >
                        <ChipIcon className="h-3.5 w-3.5" />
                        {meta.shortLabel}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setShowDetails((prev) => !prev)}
                  className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink)] cursor-pointer"
                >
                  <ScanFace className="h-3.5 w-3.5" />
                  {t.loaded.whatWeChecked(detection.processingMs)}
                  <ChevronDown
                    className={[
                      'h-3 w-3 transition-transform',
                      showDetails ? 'rotate-180' : '',
                    ].join(' ')}
                  />
                </button>

                {showDetails && (
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {detection.details.map((detail) => (
                      <li
                        key={detail}
                        className="font-mono-spec rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10px] text-[var(--ink-secondary)]"
                      >
                        {translateDetailLine(detail, lang)}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onReplace}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t.loaded.replaceFile}
            </button>
            <button
              type="button"
              onClick={onClear}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--fail-border)] hover:bg-[var(--fail-soft)] hover:text-[var(--fail)] cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t.loaded.remove}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function FaceOverlayBoxes({
  imgWidth,
  imgHeight,
  detection,
}: {
  imgWidth: number;
  imgHeight: number;
  detection: DetectionResult;
}) {
  return (
    <svg
      viewBox={`0 0 ${imgWidth} ${imgHeight}`}
      preserveAspectRatio="xMidYMid meet"
      className="h-full w-full"
      aria-label="Detected face highlight"
    >
      {detection.face.boxes.map((box, index) => {
        const x = box.x * imgWidth;
        const y = box.y * imgHeight;
        const w = box.width * imgWidth;
        const h = box.height * imgHeight;
        const corner = Math.max(8, Math.min(w, h) * 0.2);
        const strokeWidth = Math.max(2, Math.round(Math.max(imgWidth, imgHeight) / 140));
        const stroke = index === 0 ? '#15803d' : '#b45309';

        return (
          <g key={index}>
            <rect
              x={x}
              y={y}
              width={w}
              height={h}
              fill="rgba(21, 128, 61, 0.08)"
              stroke={stroke}
              strokeWidth={strokeWidth * 0.5}
              strokeDasharray={`${strokeWidth * 2.5} ${strokeWidth * 2}`}
            />
            <path
              d={`M ${x} ${y + corner} V ${y} H ${x + corner} M ${x + w - corner} ${y} H ${x + w} V ${y + corner} M ${x + w} ${y + h - corner} V ${y + h} H ${x + w - corner} M ${x + corner} ${y + h} H ${x} V ${y + h - corner}`}
              fill="none"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </svg>
  );
}
