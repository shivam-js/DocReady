import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Info,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import {
  DOCUMENT_QUICK_TARGETS_KB,
  FORM_PRESETS,
  type DocRuleSpec,
  type FormPreset,
  type PresetCategory,
} from '../data/presets';
import { useLanguage } from '../i18n/LanguageContext';
import type { NoticeExtractionResult } from '../lib/noticeExtractor';
import type { DocKind, LoadedFileInfo } from '../types/document';
import { NoticeExtractor } from './NoticeExtractor';

interface PresetSelectorProps {
  embedded?: boolean;
  loadedFile: LoadedFileInfo;
  activeKind: DocKind;
  selectedPresetId: string;
  customRule: DocRuleSpec;
  onSelectPreset: (presetId: string) => void;
  onUpdateCustomRule: (next: DocRuleSpec) => void;
  onApplyNoticeRules: (result: NoticeExtractionResult) => void;
}

type FilterKey = 'all' | PresetCategory | 'custom';

function formatKBShort(kb: number): string {
  if (kb >= 1024) return `${(kb / 1024).toFixed(kb % 1024 === 0 ? 0 : 1)} MB`;
  return `${kb} KB`;
}

function ratioMatches(actualW: number, actualH: number, targetW: number, targetH: number): boolean {
  if (!actualW || !actualH || !targetW || !targetH) return false;
  const r1 = actualW / actualH;
  const r2 = targetW / targetH;
  return Math.abs(r1 - r2) / r2 <= 0.08;
}

export function PresetSelector({
  embedded = false,
  loadedFile,
  activeKind,
  selectedPresetId,
  customRule,
  onSelectPreset,
  onUpdateCustomRule,
  onApplyNoticeRules,
}: PresetSelectorProps) {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [showNoticeReader, setShowNoticeReader] = useState(false);

  const isDocument = activeKind === 'document';
  const isCustom = isDocument || selectedPresetId === 'custom';

  const filteredPresets = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = FORM_PRESETS.filter((preset) => {
      if (filter !== 'all' && filter !== 'custom' && preset.category !== filter) {
        return false;
      }
      if (!q) return true;
      const loc = t.presets.presetNames[preset.id];
      return (
        preset.name.toLowerCase().includes(q) ||
        preset.shortName.toLowerCase().includes(q) ||
        preset.region.toLowerCase().includes(q) ||
        preset.officialLabel.toLowerCase().includes(q) ||
        preset.keywords.some((kw) => kw.toLowerCase().includes(q)) ||
        loc?.name.toLowerCase().includes(q) ||
        loc?.shortName.toLowerCase().includes(q)
      );
    });

    // Float presets that have a published rule for the active document type to the top!
    return [...list].sort((a, b) => {
      const aHas = a.rules[activeKind] ? 1 : 0;
      const bHas = b.rules[activeKind] ? 1 : 0;
      return bHas - aHas;
    });
  }, [query, filter, activeKind, t.presets.presetNames]);

  const activePreset: FormPreset | null = isCustom
    ? null
    : FORM_PRESETS.find((p) => p.id === selectedPresetId) ?? FORM_PRESETS[0];

  const activeRule: DocRuleSpec | null = isCustom
    ? customRule
    : activePreset?.rules[activeKind] ?? null;

  const actualKB = loadedFile.sizeBytes / 1024;
  const kbOk = activeRule ? actualKB >= activeRule.minKB && actualKB <= activeRule.maxKB : false;
  const kbStatus = activeRule
    ? actualKB < activeRule.minKB
      ? t.presets.compare.tooSmall(formatKBShort(activeRule.minKB))
      : actualKB > activeRule.maxKB
        ? t.presets.compare.tooLarge(formatKBShort(activeRule.maxKB))
        : t.presets.compare.insideLimit
    : '';

  const exactPixels = activeRule
    ? loadedFile.width === activeRule.widthPx && loadedFile.height === activeRule.heightPx
    : false;
  const ratioOk = activeRule
    ? ratioMatches(loadedFile.width, loadedFile.height, activeRule.widthPx, activeRule.heightPx)
    : false;

  const actualFormat =
    loadedFile.mimeType === 'image/png'
      ? 'PNG'
      : loadedFile.mimeType === 'image/webp'
        ? 'WEBP'
        : 'JPG';
  const formatOk = activeRule ? actualFormat === activeRule.format : false;

  const kindLabel = t.presets.kindWords[activeKind];

  // Clean dedicated Step 2 card for Document / ID Card Compress-Only mode!
  if (isDocument) {
    const targetMaxKB = customRule.maxKB;
    const isUnderLimit = actualKB <= targetMaxKB;
    const actualFmt =
      loadedFile.mimeType === 'image/png'
        ? 'PNG'
        : loadedFile.mimeType === 'image/webp'
          ? 'WEBP'
          : 'JPG';

    return (
      <section
        aria-label={t.presets.documentModeHeading}
        className={
          embedded
            ? 'space-y-4'
            : 'card-studio mt-5 overflow-hidden rounded-2xl animate-rise'
        }
      >
        {!embedded && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 sm:px-5">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.06em] uppercase text-[var(--accent)]">
                {t.presets.documentStepLabel}
              </p>
              <h2 className="text-sm font-bold text-[var(--ink)] sm:text-base">
                {t.presets.documentModeHeading}
              </h2>
            </div>
            <span className="font-mono-spec rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
              {loadedFile.width}×{loadedFile.height} px · {formatKBShort(Math.round(actualKB))}
            </span>
          </div>
        )}

        <div className={embedded ? 'space-y-4' : 'space-y-4 p-4 sm:p-5'}>
          {embedded && (
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[var(--ink)]">
                {t.presets.documentModeHeading}
              </h2>
              <span className="font-mono-spec text-[11px] text-[var(--ink-muted)]">
                {formatKBShort(Math.round(actualKB))}
              </span>
            </div>
          )}
          <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
            {t.presets.documentModeDesc}
          </p>

          {/* One-tap file size limit pills */}
          <div className="flex flex-wrap gap-2">
            {DOCUMENT_QUICK_TARGETS_KB.map((kb) => {
              const active = targetMaxKB === kb;
              const label =
                kb >= 1000
                  ? t.presets.underMBLabel(kb / 1000)
                  : t.presets.underKBLabel(kb);
              return (
                <button
                  key={kb}
                  type="button"
                  onClick={() =>
                    onUpdateCustomRule({
                      ...customRule,
                      minKB: 1,
                      maxKB: kb,
                      widthPx: 0,
                      heightPx: 0,
                    })
                  }
                  className={[
                    'font-mono-spec h-9 rounded-xl border px-3 text-xs font-semibold transition-all cursor-pointer',
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] shadow-xs'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]',
                  ].join(' ')}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Custom Max KB + Format */}
          <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)]/70 p-3 sm:max-w-md">
            <label className="flex flex-col gap-1 text-[11px] font-medium text-[var(--ink-secondary)]">
              {t.presets.maxKB}
              <input
                type="number"
                min={10}
                max={20480}
                value={customRule.maxKB}
                onChange={(e) =>
                  onUpdateCustomRule({
                    ...customRule,
                    minKB: 1,
                    maxKB: Math.max(10, Number(e.target.value) || 10),
                    widthPx: 0,
                    heightPx: 0,
                  })
                }
                className="font-mono-spec h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1 text-[11px] font-medium text-[var(--ink-secondary)]">
              {t.presets.format}
              <select
                value={customRule.format}
                onChange={(e) =>
                  onUpdateCustomRule({
                    ...customRule,
                    format: e.target.value as 'JPG' | 'PNG',
                    widthPx: 0,
                    heightPx: 0,
                  })
                }
                className="font-mono-spec h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-xs text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
              >
                <option value="JPG">JPG</option>
                <option value="PNG">PNG</option>
              </select>
            </label>
          </div>

          {/* Live comparison */}
          <div className="grid gap-2 sm:grid-cols-3">
            <CompareCell
              label={t.presets.compare.fileSize}
              yoursLabel={t.presets.compare.yours}
              target={`≤ ${targetMaxKB >= 1000 ? `${(targetMaxKB / 1000).toFixed(targetMaxKB % 1000 === 0 ? 0 : 1)} MB` : `${targetMaxKB} KB`}`}
              actual={`${actualKB.toFixed(actualKB >= 100 ? 0 : 1)} KB`}
              ok={isUnderLimit}
              note={
                isUnderLimit
                  ? t.presets.compare.insideLimit
                  : t.presets.compare.tooLarge(`${targetMaxKB} KB`)
              }
            />
            <CompareCell
              label={t.presets.compare.dimensions}
              yoursLabel={t.presets.compare.yours}
              target={t.presets.keepRatioValue}
              actual={`${loadedFile.width}×${loadedFile.height} px`}
              ok={true}
              note={t.presets.noCropNote}
            />
            <CompareCell
              label={t.presets.compare.formatLabel}
              yoursLabel={t.presets.compare.yours}
              target={customRule.format}
              actual={actualFmt}
              ok={actualFmt === customRule.format}
              note={
                actualFmt === customRule.format
                  ? t.presets.compare.matches
                  : t.presets.compare.convertTo(customRule.format)
              }
            />
          </div>
        </div>
      </section>
    );
  }
  const localizedActiveName = activePreset
    ? t.presets.presetNames[activePreset.id]?.name ?? activePreset.name
    : t.presets.customTargetHeading;
  const localizedNote = activePreset && activeRule
    ? t.presets.ruleNotes[activePreset.id]?.[activeKind] ?? activeRule.note
    : activeRule?.note ?? '';

  return (
    <section
      aria-label={t.presets.heading}
      className={
        embedded
          ? 'space-y-4'
          : 'card-studio mt-5 overflow-hidden rounded-2xl animate-rise'
      }
    >
      {/* Header */}
      <div
        className={
          embedded
            ? 'flex flex-wrap items-center justify-between gap-2'
            : 'flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 sm:px-5'
        }
      >
        <div>
          {!embedded && (
            <p className="text-[11px] font-semibold tracking-[0.06em] uppercase text-[var(--accent)]">
              {t.presets.stepLabel}
            </p>
          )}
          <h2 className="text-sm font-bold text-[var(--ink)] sm:text-base">
            {t.presets.heading}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowNoticeReader((prev) => !prev)}
            aria-pressed={showNoticeReader}
            className={[
              'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors cursor-pointer',
              showNoticeReader
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--accent)]/60 hover:text-[var(--ink)]',
            ].join(' ')}
          >
            <FileText className="h-3.5 w-3.5" />
            {t.notice.openBtn}
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectPreset('custom');
              setFilter('custom');
            }}
            className={[
              'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors cursor-pointer',
              isCustom
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]',
            ].join(' ')}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {t.presets.customBtn}
          </button>
        </div>
      </div>

      <div className={embedded ? 'space-y-3.5' : 'space-y-4 p-4 sm:p-5'}>
        {showNoticeReader && (
          <NoticeExtractor
            activeKind={activeKind}
            onApplyRules={(res) => {
              onApplyNoticeRules(res);
              setFilter('custom');
              setShowNoticeReader(false);
            }}
            onClose={() => setShowNoticeReader(false)}
          />
        )}
        {filter !== 'custom' && (
          <div className="space-y-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.presets.searchPlaceholder}
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pr-3 pl-9 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'india-exam', 'india-job', 'india-id', 'global-visa'] as FilterKey[]).map(
                  (key) => {
                    const active = filter === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setFilter(key)}
                        className={[
                          'rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer',
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                            : 'border-[var(--border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]',
                        ].join(' ')}
                      >
                        {t.presets.categories[key]}
                      </button>
                    );
                  }
                )}
              </div>
              <span className="font-mono-spec text-[11px] text-[var(--ink-muted)]">
                {filteredPresets.length}/{FORM_PRESETS.length}
              </span>
            </div>
          </div>
        )}

        {filter !== 'custom' && (
          <div className="grid max-h-56 gap-2 overflow-y-auto pr-0.5 sm:grid-cols-2">
            {filteredPresets.length === 0 ? (
              <p className="col-span-full rounded-xl border border-dashed border-[var(--border)] p-4 text-center text-xs text-[var(--ink-muted)]">
                {t.presets.emptySearch}
              </p>
            ) : (
              filteredPresets.map((preset) => {
                const rule = preset.rules[activeKind];
                const selected = !isCustom && activePreset?.id === preset.id;
                const displayShort = t.presets.presetNames[preset.id]?.shortName ?? preset.shortName;
                const displayRegion = t.presets.regions[preset.region] ?? preset.region;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectPreset(preset.id)}
                    className={[
                      'flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-all cursor-pointer',
                      selected
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]/70 shadow-xs'
                        : 'border-[var(--border)] bg-[var(--surface-muted)]/60 hover:border-[var(--border-strong)] hover:bg-[var(--surface)]',
                    ].join(' ')}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="truncate text-xs font-bold text-[var(--ink)]">
                        {displayShort}
                      </span>
                      <span className="shrink-0 rounded bg-[var(--bg)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--ink-muted)]">
                        {displayRegion}
                      </span>
                    </div>
                    {rule ? (
                      <span className="font-mono-spec text-[11px] text-[var(--ink-secondary)]">
                        {rule.widthPx}×{rule.heightPx} px · {formatKBShort(rule.minKB)}–{formatKBShort(rule.maxKB)}
                      </span>
                    ) : (
                      <span className="text-[11px] text-[var(--ink-muted)]">
                        {t.presets.noRuleListed(kindLabel)}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        )}

        {isCustom && (
          <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--bg)]/70 p-3.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-[var(--ink)]">
                {t.presets.customTitle(kindLabel)}
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  onSelectPreset(FORM_PRESETS[0].id);
                }}
                className="text-[11px] font-semibold text-[var(--accent)] hover:underline cursor-pointer"
              >
                {t.presets.backToPresets}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
              <label className="flex flex-col gap-1 text-[11px] font-medium text-[var(--ink-secondary)]">
                {t.presets.widthPx}
                <input
                  type="number"
                  min={20}
                  max={4000}
                  value={customRule.widthPx}
                  onChange={(e) =>
                    onUpdateCustomRule({
                      ...customRule,
                      widthPx: Math.max(20, Number(e.target.value) || 20),
                    })
                  }
                  className="font-mono-spec h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1 text-[11px] font-medium text-[var(--ink-secondary)]">
                {t.presets.heightPx}
                <input
                  type="number"
                  min={20}
                  max={4000}
                  value={customRule.heightPx}
                  onChange={(e) =>
                    onUpdateCustomRule({
                      ...customRule,
                      heightPx: Math.max(20, Number(e.target.value) || 20),
                    })
                  }
                  className="font-mono-spec h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1 text-[11px] font-medium text-[var(--ink-secondary)]">
                {t.presets.minKB}
                <input
                  type="number"
                  min={1}
                  max={10240}
                  value={customRule.minKB}
                  onChange={(e) =>
                    onUpdateCustomRule({
                      ...customRule,
                      minKB: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className="font-mono-spec h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1 text-[11px] font-medium text-[var(--ink-secondary)]">
                {t.presets.maxKB}
                <input
                  type="number"
                  min={1}
                  max={20480}
                  value={customRule.maxKB}
                  onChange={(e) =>
                    onUpdateCustomRule({
                      ...customRule,
                      maxKB: Math.max(customRule.minKB, Number(e.target.value) || customRule.minKB),
                    })
                  }
                  className="font-mono-spec h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                />
              </label>

              <label className="col-span-2 flex flex-col gap-1 text-[11px] font-medium text-[var(--ink-secondary)] sm:col-span-1">
                {t.presets.format}
                <select
                  value={customRule.format}
                  onChange={(e) =>
                    onUpdateCustomRule({
                      ...customRule,
                      format: e.target.value as 'JPG' | 'PNG',
                    })
                  }
                  className="font-mono-spec h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-xs text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                >
                  <option value="JPG">JPG</option>
                  <option value="PNG">PNG</option>
                </select>
              </label>
            </div>
          </div>
        )}

        {activeRule ? (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/80 p-3.5 sm:p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[var(--ink)]">{localizedActiveName}</p>
                <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">{localizedNote}</p>
              </div>
              {activePreset && (
                <a
                  href={activePreset.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent)] transition-colors hover:border-[var(--accent)]"
                >
                  {activePreset.officialLabel}
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              <CompareCell
                label={t.presets.compare.fileSize}
                yoursLabel={t.presets.compare.yours}
                target={`${formatKBShort(activeRule.minKB)}–${formatKBShort(activeRule.maxKB)}`}
                actual={`${actualKB.toFixed(actualKB >= 100 ? 0 : 1)} KB`}
                ok={kbOk}
                note={kbStatus}
              />
              <CompareCell
                label={t.presets.compare.dimensions}
                yoursLabel={t.presets.compare.yours}
                target={`${activeRule.widthPx}×${activeRule.heightPx} px`}
                actual={`${loadedFile.width}×${loadedFile.height} px`}
                ok={exactPixels || ratioOk}
                note={
                  exactPixels
                    ? t.presets.compare.exactMatch
                    : ratioOk
                      ? t.presets.compare.ratioOk
                      : t.presets.compare.needsCrop
                }
              />
              <CompareCell
                label={t.presets.compare.formatLabel}
                yoursLabel={t.presets.compare.yours}
                target={activeRule.format}
                actual={actualFormat}
                ok={formatOk}
                note={
                  formatOk
                    ? t.presets.compare.matches
                    : t.presets.compare.convertTo(activeRule.format)
                }
              />
            </div>

            <div className="mt-3 flex items-start gap-2 text-[11px] text-[var(--ink-muted)]">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
              <span>
                {t.presets.disclaimerPrefix}{' '}
                <strong className="text-[var(--ink-secondary)]">
                  {t.presets.disclaimerNext}
                </strong>
              </span>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-2.5 rounded-xl border border-[var(--warn-border)] bg-[var(--warn-soft)] p-3.5 text-xs text-[var(--warn)]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              <strong>{localizedActiveName}</strong> {t.presets.missingRuleBefore}{' '}
              <strong>{kindLabel}</strong> {t.presets.missingRuleMiddle}{' '}
              <strong>{t.presets.customBtn}</strong> {t.presets.missingRuleAfter}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

function CompareCell({
  label,
  yoursLabel,
  target,
  actual,
  ok,
  note,
}: {
  label: string;
  yoursLabel: string;
  target: string;
  actual: string;
  ok: boolean;
  note: string;
}) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5">
      <div className="flex items-center justify-between gap-1">
        <span className="text-[10px] font-semibold tracking-[0.04em] uppercase text-[var(--ink-muted)]">
          {label}
        </span>
        {ok ? (
          <CheckCircle2 className="h-3.5 w-3.5 text-[var(--pass)]" />
        ) : (
          <AlertCircle className="h-3.5 w-3.5 text-[var(--warn)]" />
        )}
      </div>
      <p className="font-mono-spec mt-1 text-xs font-bold text-[var(--ink)]">{target}</p>
      <p className="font-mono-spec mt-0.5 text-[10px] text-[var(--ink-muted)]">
        {yoursLabel} {actual}
      </p>
      <p
        className={[
          'mt-1 text-[10px] font-semibold',
          ok ? 'text-[var(--pass)]' : 'text-[var(--warn)]',
        ].join(' ')}
      >
        {note}
      </p>
    </div>
  );
}
