import { useEffect, useRef, useState } from 'react';
import { Award, CheckCircle2, Images, Loader2, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { rankSelfies, type RankedSelfie } from '../lib/bestSelfieRanker';
import type { LoadedFileInfo } from '../types/document';

interface BestSelfiePickerProps {
  onPickWinner: (info: LoadedFileInfo, img: HTMLImageElement) => void;
}

export function BestSelfiePicker({ onPickWinner }: BestSelfiePickerProps) {
  const { t } = useLanguage();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isRanking, setIsRanking] = useState(false);
  const [ranked, setRanked] = useState<RankedSelfie[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      for (const item of ranked) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, [ranked]);

  const handleFilesSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []).filter((f) =>
      ['image/jpeg', 'image/png', 'image/webp'].includes(f.type)
    );
    event.target.value = '';

    if (files.length < 2) {
      setError(t.bestSelfie.minTwoError);
      setIsOpen(true);
      return;
    }

    setError(null);
    setIsOpen(true);
    setIsRanking(true);

    try {
      const results = await rankSelfies(files.slice(0, 5));
      setRanked((prev) => {
        for (const p of prev) URL.revokeObjectURL(p.previewUrl);
        return results;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : t.bestSelfie.rankError);
    } finally {
      setIsRanking(false);
    }
  };

  const handleUseWinner = (item: RankedSelfie) => {
    // Pass a fresh clone URL so revoking ranked URLs never breaks the active loaded image.
    const freshUrl = URL.createObjectURL(item.file);
    const freshImg = new Image();
    freshImg.onload = () => {
      onPickWinner(
        {
          name: item.file.name,
          sizeBytes: item.file.size,
          mimeType: item.file.type,
          width: freshImg.naturalWidth,
          height: freshImg.naturalHeight,
          previewUrl: freshUrl,
        },
        freshImg
      );
      setIsOpen(false);
      setRanked((prev) => {
        for (const p of prev) URL.revokeObjectURL(p.previewUrl);
        return [];
      });
    };
    freshImg.src = freshUrl;
  };

  return (
    <div className="mt-3">
      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        multiple
        onChange={handleFilesSelected}
        className="sr-only"
        aria-label={t.bestSelfie.triggerBtn}
      />

      {!isOpen ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:border-[var(--accent)]/60 hover:text-[var(--ink)] cursor-pointer"
        >
          <Images className="h-3.5 w-3.5 text-[var(--accent)]" />
          {t.bestSelfie.triggerBtn}
        </button>
      ) : (
        <div className="card-studio overflow-hidden rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-[var(--pass)]" />
              <h3 className="text-xs font-bold text-[var(--ink)]">
                {t.bestSelfie.heading}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="text-[11px] font-semibold text-[var(--accent)] hover:underline cursor-pointer"
              >
                {t.bestSelfie.pickAgain}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setError(null);
                  setRanked((prev) => {
                    for (const p of prev) URL.revokeObjectURL(p.previewUrl);
                    return [];
                  });
                }}
                aria-label={t.bestSelfie.closeLabel}
                className="flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {isRanking ? (
            <div className="flex items-center justify-center gap-2 py-8 text-xs font-medium text-[var(--ink-secondary)]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
              {t.bestSelfie.ranking}
            </div>
          ) : error ? (
            <p className="mt-3 rounded-lg border border-[var(--warn-border)] bg-[var(--warn-soft)] px-3 py-2 text-xs text-[var(--warn)]">
              {error}
            </p>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {ranked.map((item, idx) => {
                const isBest = idx === 0;
                return (
                  <div
                    key={item.id}
                    className={[
                      'flex flex-col overflow-hidden rounded-xl border p-2',
                      isBest
                        ? 'border-[var(--pass)] bg-[var(--pass-soft)]/30'
                        : 'border-[var(--border)] bg-[var(--surface-muted)]/60',
                    ].join(' ')}
                  >
                    <div className="relative aspect-[3.5/4] overflow-hidden rounded-lg bg-white">
                      <img
                        src={item.previewUrl}
                        alt={item.file.name}
                        className="h-full w-full object-cover object-top"
                      />
                      <span
                        className={[
                          'font-mono-spec absolute top-1.5 left-1.5 rounded-md px-1.5 py-0.5 text-[10px] font-bold',
                          isBest
                            ? 'bg-[var(--pass)] text-white'
                            : 'bg-black/65 text-white',
                        ].join(' ')}
                      >
                        {isBest ? `#1 · ${item.score}` : `#${idx + 1} · ${item.score}`}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1">
                      {item.tags.slice(0, 3).map((tag) => (
                        <span
                          key={tag}
                          className="rounded bg-[var(--bg)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--ink-secondary)]"
                        >
                          {t.bestSelfie.tags[tag as keyof typeof t.bestSelfie.tags] ?? tag}
                        </span>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleUseWinner(item)}
                      className={[
                        'mt-2 inline-flex h-8 w-full items-center justify-center gap-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer',
                        isBest
                          ? 'bg-[var(--pass)] text-white hover:opacity-95'
                          : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)]',
                      ].join(' ')}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {isBest ? t.bestSelfie.useBest : t.bestSelfie.useThis}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
