import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  FileImage,
  ImagePlus,
  Lock,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';

export interface LoadedFileInfo {
  name: string;
  sizeBytes: number;
  mimeType: string;
  width: number;
  height: number;
  previewUrl: string;
}

interface DropZoneProps {
  loadedFile: LoadedFileInfo | null;
  onFileLoaded: (info: LoadedFileInfo) => void;
  onClearFile: () => void;
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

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

export function DropZone({ loadedFile, onFileLoaded, onClearFile }: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const processFile = (file: File) => {
    setError(null);

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('Please choose a JPG, PNG, or WebP image file.');
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      onFileLoaded({
        name: file.name || 'pasted-image.png',
        sizeBytes: file.size,
        mimeType: file.type,
        width: img.naturalWidth,
        height: img.naturalHeight,
        previewUrl,
      });
    };

    img.onerror = () => {
      URL.revokeObjectURL(previewUrl);
      setError('Could not read that image. Please try a different file.');
    };

    img.src = previewUrl;
  };

  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            event.preventDefault();
            processFile(file);
            break;
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  });

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) processFile(file);
    event.target.value = '';
  };

  const openPicker = () => {
    inputRef.current?.click();
  };

  return (
    <div className="w-full">
      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="sr-only"
        aria-label="Choose an image file"
      />

      {!loadedFile ? (
        <div
          role="button"
          tabIndex={0}
          onClick={openPicker}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openPicker();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          aria-label="Drop a photo, signature, or thumb impression here, or click to browse"
          className={[
            'group relative overflow-hidden rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]',
            isDragging
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] scale-[1.01]'
              : 'border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--accent)]/60 hover:bg-[var(--surface-muted)]',
          ].join(' ')}
          style={{ boxShadow: 'var(--shadow-card)' }}
        >
          {/* Subtle studio viewfinder corner ticks */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 left-3 h-4 w-4 border-t-2 border-l-2 border-[var(--accent)]/40 rounded-tl-sm transition-all duration-200 group-hover:border-[var(--accent)]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 right-3 h-4 w-4 border-t-2 border-r-2 border-[var(--accent)]/40 rounded-tr-sm transition-all duration-200 group-hover:border-[var(--accent)]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 border-b-2 border-l-2 border-[var(--accent)]/40 rounded-bl-sm transition-all duration-200 group-hover:border-[var(--accent)]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 right-3 h-4 w-4 border-b-2 border-r-2 border-[var(--accent)]/40 rounded-br-sm transition-all duration-200 group-hover:border-[var(--accent)]"
          />

          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--bg)] text-[var(--accent)] transition-transform duration-200 group-hover:-translate-y-0.5">
            {isDragging ? (
              <Upload className="h-6 w-6" />
            ) : (
              <ImagePlus className="h-6 w-6" />
            )}
          </div>

          <p className="text-lg font-bold tracking-[-0.02em] text-[var(--ink)]">
            {isDragging ? 'Release to load your file' : 'Drop your photo, signature, or thumbprint'}
          </p>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            Or click to browse from your device · Press{' '}
            <kbd className="font-mono-spec rounded border border-[var(--border-strong)] bg-[var(--bg)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--ink)]">
              Ctrl+V
            </kbd>{' '}
            to paste
          </p>

          <div className="mt-5 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <span className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--accent-ink)] shadow-sm transition-colors group-hover:bg-[var(--accent-hover)]">
              <Upload className="h-4 w-4" />
              Choose image
            </span>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-[var(--ink-muted)]">
            <span className="font-mono-spec">JPG · PNG · WEBP</span>
            <span aria-hidden="true">•</span>
            <span className="inline-flex items-center gap-1">
              <Lock className="h-3 w-3 text-[var(--pass)]" />
              Never uploaded to any server
            </span>
          </div>
        </div>
      ) : (
        <div className="card-studio overflow-hidden rounded-2xl">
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

          <div className="grid gap-5 p-4 sm:grid-cols-[148px_1fr] sm:p-5">
            <div className="relative flex aspect-[3.5/4.5] max-h-52 w-full items-center justify-center overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)] sm:max-h-none">
              <img
                src={loadedFile.previewUrl}
                alt="Your loaded file preview"
                className="h-full w-full object-contain"
              />
            </div>

            <div className="flex flex-col justify-between gap-4">
              <div>
                <p className="text-xs font-semibold tracking-[0.06em] uppercase text-[var(--ink-muted)]">
                  Actual file details
                </p>

                <dl className="mt-3 grid grid-cols-3 gap-2.5">
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-2.5">
                    <dt className="text-[11px] text-[var(--ink-muted)]">Size</dt>
                    <dd className="font-mono-spec mt-0.5 text-sm font-semibold text-[var(--ink)]">
                      {formatKB(loadedFile.sizeBytes)}
                    </dd>
                  </div>
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-2.5">
                    <dt className="text-[11px] text-[var(--ink-muted)]">Pixels</dt>
                    <dd className="font-mono-spec mt-0.5 text-sm font-semibold text-[var(--ink)]">
                      {loadedFile.width}×{loadedFile.height}
                    </dd>
                  </div>
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] p-2.5">
                    <dt className="text-[11px] text-[var(--ink-muted)]">Ratio</dt>
                    <dd className="font-mono-spec mt-0.5 text-sm font-semibold text-[var(--ink)]">
                      {formatRatio(loadedFile.width, loadedFile.height)}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)]/70 p-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  <FileImage className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                  <p>
                    File read privately in your browser. Next up: automatic{' '}
                    <strong className="font-semibold text-[var(--ink)]">
                      photo / signature / thumbprint
                    </strong>{' '}
                    detection arrives in Feature #2.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={openPicker}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-ink)] transition-colors hover:bg-[var(--accent-hover)] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Replace file
                </button>
                <button
                  type="button"
                  onClick={onClearFile}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--fail-border)] hover:bg-[var(--fail-soft)] hover:text-[var(--fail)] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-[var(--fail-border)] bg-[var(--fail-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--fail)]"
        >
          {error}
        </p>
      )}
    </div>
  );
}
