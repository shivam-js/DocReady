import { useEffect, useState } from 'react';
import {
  Check,
  Download,
  Eye,
  FolderArchive,
  Loader2,
  Trash2,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { downloadFormPackZip, type FormPackItem } from '../lib/formPack';
import { generatePrintableA4Sheet } from '../lib/printableSheet';

interface FormPackTrayProps {
  items: FormPackItem[];
  onRemoveItem: (kind: FormPackItem['kind']) => void;
  onClearPack: () => void;
}

export function FormPackTray({
  items,
  onRemoveItem,
  onClearPack,
}: FormPackTrayProps) {
  const { t } = useLanguage();
  const [includeA4, setIncludeA4] = useState(true);
  const [showA4Preview, setShowA4Preview] = useState(false);
  const [a4PreviewUrl, setA4PreviewUrl] = useState<string | null>(null);
  const [isLoadingA4, setIsLoadingA4] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const [zipped, setZipped] = useState(false);

  const photoItem = items.find((i) => i.kind === 'photo');

  useEffect(() => {
    return () => {
      if (a4PreviewUrl) URL.revokeObjectURL(a4PreviewUrl);
    };
  }, [a4PreviewUrl]);

  // Reset preview if photo is removed or replaced.
  useEffect(() => {
    if (!photoItem) {
      setShowA4Preview(false);
      setA4PreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      return;
    }
    if (!showA4Preview) return;

    let cancelled = false;
    setIsLoadingA4(true);
    generatePrintableA4Sheet(photoItem.url, 8)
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
        if (!cancelled) setIsLoadingA4(false);
      });

    return () => {
      cancelled = true;
    };
  }, [showA4Preview, photoItem]);

  if (items.length === 0) return null;

  const hasPhoto = Boolean(photoItem);

  const handleZip = async () => {
    setIsZipping(true);
    setZipped(false);
    try {
      await downloadFormPackZip(items, hasPhoto && includeA4);
      setZipped(true);
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <section
      aria-label={t.formPack.title}
      className="card-studio mt-5 overflow-hidden rounded-2xl border-[var(--accent)]/40 animate-rise"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--accent-soft)]/50 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <FolderArchive className="h-4 w-4 text-[var(--accent)]" />
          <h3 className="text-sm font-bold text-[var(--ink)]">
            {t.formPack.title} ({items.length})
          </h3>
        </div>
        <button
          type="button"
          onClick={onClearPack}
          className="text-[11px] font-semibold text-[var(--ink-muted)] hover:text-[var(--fail)] cursor-pointer"
        >
          {t.formPack.clearAll}
        </button>
      </div>

      <div className="space-y-3 p-4 sm:p-5">
        <div className="grid gap-2 sm:grid-cols-3">
          {items.map((item) => (
            <div
              key={item.kind}
              className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-2.5"
            >
              <div className="flex min-w-0 items-center gap-2">
                <img
                  src={item.url}
                  alt={t.loaded.kinds[item.kind].shortLabel}
                  className="h-9 w-9 shrink-0 rounded border border-[var(--border)] bg-white object-contain"
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[var(--ink)]">
                    {t.loaded.kinds[item.kind].shortLabel}
                  </p>
                  <p className="font-mono-spec text-[10px] text-[var(--pass)]">
                    {(item.sizeBytes / 1024).toFixed(1)} KB
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onRemoveItem(item.kind)}
                aria-label={`Remove ${item.kind}`}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--fail-soft)] hover:text-[var(--fail)] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        {hasPhoto && (
          <div className="space-y-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)]/60 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeA4}
                  onChange={(e) => setIncludeA4(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)] rounded cursor-pointer"
                />
                {t.formPack.includeA4}
              </label>

              <button
                type="button"
                onClick={() => setShowA4Preview((prev) => !prev)}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent)] hover:border-[var(--accent)] cursor-pointer"
              >
                <Eye className="h-3 w-3" />
                {showA4Preview ? t.formPack.hideA4Preview : t.formPack.previewA4Short}
              </button>
            </div>

            {showA4Preview && (
              <div className="flex flex-col items-center gap-2 rounded-lg border border-[var(--border)] bg-[#e9e6de] dark:bg-[#1f2630] p-3">
                {isLoadingA4 || !a4PreviewUrl ? (
                  <div className="flex items-center gap-2 py-8 text-xs text-[var(--ink-secondary)]">
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
                    {t.formPack.buildingA4}
                  </div>
                ) : (
                  <>
                    <img
                      src={a4PreviewUrl}
                      alt={t.formPack.a4PreviewTitle}
                      className="max-h-56 w-auto rounded-[2px] border border-black/15 bg-white shadow-sm"
                    />
                    <p className="text-[10px] text-[var(--ink-muted)] text-center">
                      {t.formPack.a4PreviewSubtitle}
                    </p>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          disabled={isZipping}
          onClick={handleZip}
          className={[
            'inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition-all cursor-pointer disabled:opacity-60',
            zipped
              ? 'bg-[var(--pass)] text-white'
              : 'bg-[var(--ink)] text-[var(--bg)] hover:opacity-90',
          ].join(' ')}
        >
          {isZipping ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {t.formPack.zipping}
            </>
          ) : zipped ? (
            <>
              <Check className="h-4 w-4 stroke-[2.6]" />
              {t.formPack.downloaded}
            </>
          ) : (
            <>
              <Download className="h-4 w-4" />
              {t.formPack.downloadZip(items.length + (hasPhoto && includeA4 ? 1 : 0))}
            </>
          )}
        </button>
      </div>
    </section>
  );
}
