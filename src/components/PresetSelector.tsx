import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Info,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  FORM_PRESETS,
  type DocRuleSpec,
  type FormPreset,
  type PresetCategory,
} from '../data/presets';
import type { DocKind, LoadedFileInfo } from '../types/document';

interface PresetSelectorProps {
  loadedFile: LoadedFileInfo;
  activeKind: DocKind;
  selectedPresetId: string;
  customRule: DocRuleSpec;
  onSelectPreset: (presetId: string) => void;
  onUpdateCustomRule: (next: DocRuleSpec) => void;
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
  loadedFile,
  activeKind,
  selectedPresetId,
  customRule,
  onSelectPreset,
  onUpdateCustomRule,
}: PresetSelectorProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');

  const isCustom = selectedPresetId === 'custom';

  const filteredPresets = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FORM_PRESETS.filter((preset) => {
      if (filter !== 'all' && filter !== 'custom' && preset.category !== filter) {
        return false;
      }
      if (!q) return true;
      return (
        preset.name.toLowerCase().includes(q) ||
        preset.shortName.toLowerCase().includes(q) ||
        preset.region.toLowerCase().includes(q) ||
        preset.officialLabel.toLowerCase().includes(q)
      );
    });
  }, [query, filter]);

  const activePreset: FormPreset | null = isCustom
    ? null
    : FORM_PRESETS.find((p) => p.id === selectedPresetId) ?? FORM_PRESETS[0];

  const activeRule: DocRuleSpec | null = isCustom
    ? customRule
    : activePreset?.rules[activeKind] ?? null;

  // Real checks comparing the user's actual loaded image against the selected form rule!
  const actualKB = loadedFile.sizeBytes / 1024;
  const kbOk = activeRule ? actualKB >= activeRule.minKB && actualKB <= activeRule.maxKB : false;
  const kbStatus = activeRule
    ? actualKB < activeRule.minKB
      ? `Too small (min ${formatKBShort(activeRule.minKB)})`
      : actualKB > activeRule.maxKB
        ? `Too large (max ${formatKBShort(activeRule.maxKB)})`
        : 'Inside limit'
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

  const kindLabel =
    activeKind === 'photo'
      ? 'photo'
      : activeKind === 'signature'
        ? 'signature'
        : 'thumb impression';

  return (
    <section
      aria-label="Choose your form preset"
      className="card-studio mt-5 overflow-hidden rounded-2xl animate-rise"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 sm:px-5">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.06em] uppercase text-[var(--accent)]">
            Step 2 · Form rules
          </p>
          <h2 className="text-sm font-bold text-[var(--ink)] sm:text-base">
            Pick your exam, job, or visa
          </h2>
        </div>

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
          Custom size
        </button>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {/* Search + category filter pills */}
        {filter !== 'custom' && (
          <div className="space-y-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search SSC, UPSC, NEET, IBPS, US Visa…"
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pr-3 pl-9 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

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
                      {CATEGORY_LABELS[key]}
                    </button>
                  );
                }
              )}
            </div>
          </div>
        )}

        {/* Preset grid */}
        {filter !== 'custom' && (
          <div className="grid max-h-56 gap-2 overflow-y-auto pr-0.5 sm:grid-cols-2">
            {filteredPresets.length === 0 ? (
              <p className="col-span-full rounded-xl border border-dashed border-[var(--border)] p-4 text-center text-xs text-[var(--ink-muted)]">
                No matching preset. Click <strong>Custom size</strong> above to enter your exact limits.
              </p>
            ) : (
              filteredPresets.map((preset) => {
                const rule = preset.rules[activeKind];
                const selected = !isCustom && activePreset?.id === preset.id;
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
                        {preset.shortName}
                      </span>
                      <span className="shrink-0 rounded bg-[var(--bg)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--ink-muted)]">
                        {preset.region}
                      </span>
                    </div>
                    {rule ? (
                      <span className="font-mono-spec text-[11px] text-[var(--ink-secondary)]">
                        {rule.widthPx}×{rule.heightPx} px · {formatKBShort(rule.minKB)}–{formatKBShort(rule.maxKB)}
                      </span>
                    ) : (
                      <span className="text-[11px] text-[var(--ink-muted)]">
                        No {kindLabel} rule listed
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        )}

        {/* Custom rule editor */}
        {isCustom && (
          <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--bg)]/70 p-3.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-[var(--ink)]">
                Custom {kindLabel} limits
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  onSelectPreset(FORM_PRESETS[0].id);
                }}
                className="text-[11px] font-semibold text-[var(--accent)] hover:underline cursor-pointer"
              >
                Back to presets
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
              <label className="flex flex-col gap-1 text-[11px] font-medium text-[var(--ink-secondary)]">
                Width (px)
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
                Height (px)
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
                Min KB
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
                Max KB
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
                Format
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

        {/* Active rule summary + LIVE comparison against actual uploaded file */}
        {activeRule ? (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/80 p-3.5 sm:p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[var(--ink)]">
                  {isCustom ? 'Your custom target' : activePreset?.name}
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                  {activeRule.note}
                </p>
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

            {/* Real comparison rows */}
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              <CompareCell
                label="File size"
                target={`${formatKBShort(activeRule.minKB)}–${formatKBShort(activeRule.maxKB)}`}
                actual={`${actualKB.toFixed(actualKB >= 100 ? 0 : 1)} KB`}
                ok={kbOk}
                note={kbStatus}
              />
              <CompareCell
                label="Dimensions"
                target={`${activeRule.widthPx}×${activeRule.heightPx} px`}
                actual={`${loadedFile.width}×${loadedFile.height} px`}
                ok={exactPixels || ratioOk}
                note={
                  exactPixels
                    ? 'Exact match'
                    : ratioOk
                      ? 'Ratio ok · resize'
                      : 'Needs crop & resize'
                }
              />
              <CompareCell
                label="Format"
                target={activeRule.format}
                actual={actualFormat}
                ok={formatOk}
                note={formatOk ? 'Matches' : `Convert to ${activeRule.format}`}
              />
            </div>

            <div className="mt-3 flex items-start gap-2 text-[11px] text-[var(--ink-muted)]">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
              <span>
                Common published rule—always cross-check your exact notification PDF before final submission. Automatic fixing & download arrives in <strong>Feature #4</strong>.
              </span>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-2.5 rounded-xl border border-[var(--warn-border)] bg-[var(--warn-soft)] p-3.5 text-xs text-[var(--warn)]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              <strong>{activePreset?.name}</strong> doesn’t normally publish a separate{' '}
              <strong>{kindLabel}</strong> spec. Switch to <strong>Custom size</strong> above if
              your notice asks for one, or change the document type above.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

function CompareCell({
  label,
  target,
  actual,
  ok,
  note,
}: {
  label: string;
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
        Yours: {actual}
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
