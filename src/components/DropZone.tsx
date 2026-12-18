import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Lock, Upload } from 'lucide-react';
import type {
  DetectionResult,
  DocKind,
  LoadedFileInfo,
} from '../types/document';
import { LoadedFileCard } from './LoadedFileCard';

interface DropZoneProps {
  loadedFile: LoadedFileInfo | null;
  isDetecting: boolean;
  detection: DetectionResult | null;
  selectedKind: DocKind | null;
  isManualOverride: boolean;
  onFileLoaded: (info: LoadedFileInfo, img: HTMLImageElement) => void;
  onSelectKind: (kind: DocKind) => void;
  onClearFile: () => void;
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function DropZone({
  loadedFile,
  isDetecting,
  detection,
  selectedKind,
  isManualOverride,
  onFileLoaded,
  onSelectKind,
  onClearFile,
}: DropZoneProps) {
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
      onFileLoaded(
        {
          name: file.name || 'pasted-image.png',
          sizeBytes: file.size,
          mimeType: file.type,
          width: img.naturalWidth,
          height: img.naturalHeight,
          previewUrl,
        },
        img
      );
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
            className="pointer-events-none absolute top-3 left-3 h-4 w-4 rounded-tl-sm border-t-2 border-l-2 border-[var(--accent)]/40 transition-all duration-200 group-hover:border-[var(--accent)]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 right-3 h-4 w-4 rounded-tr-sm border-t-2 border-r-2 border-[var(--accent)]/40 transition-all duration-200 group-hover:border-[var(--accent)]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 rounded-bl-sm border-b-2 border-l-2 border-[var(--accent)]/40 transition-all duration-200 group-hover:border-[var(--accent)]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 right-3 h-4 w-4 rounded-br-sm border-b-2 border-r-2 border-[var(--accent)]/40 transition-all duration-200 group-hover:border-[var(--accent)]"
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
        <LoadedFileCard
          loadedFile={loadedFile}
          isDetecting={isDetecting}
          detection={detection}
          selectedKind={selectedKind}
          isManualOverride={isManualOverride}
          onSelectKind={onSelectKind}
          onReplace={openPicker}
          onClear={onClearFile}
        />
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
