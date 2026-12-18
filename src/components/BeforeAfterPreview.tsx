import { useCallback, useRef, useState } from 'react';
import { Check, GripVertical, MoveHorizontal } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

const SAMPLE_SRC = '/samples/passport-sample.jpg';

export function BeforeAfterPreview() {
  const { t } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);
  const gestureRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    mode: 'undecided' | 'horizontal' | 'vertical';
  }>({ active: false, pointerId: null, startX: 0, startY: 0, mode: 'undecided' });

  const [split, setSplit] = useState(46);
  const [isDragging, setIsDragging] = useState(false);

  const updateFromClientX = useCallback((clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const raw = ((clientX - rect.left) / rect.width) * 100;
    setSplit(Math.min(92, Math.max(8, raw)));
  }, []);

  // Mouse clicks/drags anywhere on the stage slide immediately;
  // touch gestures allow vertical page scrolling cleanly via `touch-pan-y`.
  const handleStagePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') {
      setIsDragging(true);
      event.currentTarget.setPointerCapture(event.pointerId);
      updateFromClientX(event.clientX);
      return;
    }

    // For touch/pen: wait until movement direction is clear before engaging slider.
    gestureRef.current = {
      active: true,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      mode: 'undecided',
    };
  };

  const handleStagePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') {
      if (isDragging) updateFromClientX(event.clientX);
      return;
    }

    const g = gestureRef.current;
    if (!g.active || g.pointerId !== event.pointerId) return;

    if (g.mode === 'undecided') {
      const dx = Math.abs(event.clientX - g.startX);
      const dy = Math.abs(event.clientY - g.startY);
      if (dx < 6 && dy < 6) return;

      if (dy > dx) {
        // User is scrolling the page vertically — get out of the way immediately!
        g.mode = 'vertical';
        g.active = false;
        setIsDragging(false);
        return;
      }

      g.mode = 'horizontal';
      setIsDragging(true);
    }

    if (g.mode === 'horizontal') {
      updateFromClientX(event.clientX);
    }
  };

  const handleStagePointerUp = () => {
    gestureRef.current.active = false;
    gestureRef.current.mode = 'undecided';
    gestureRef.current.pointerId = null;
    setIsDragging(false);
  };

  // Grabbing the center handle directly slides smoothly on both touch and mouse.
  const handleKnobPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    event.stopPropagation();
    setIsDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
    updateFromClientX(event.clientX);
  };

  const handleKnobPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    event.stopPropagation();
    updateFromClientX(event.clientX);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setSplit((s) => Math.max(8, s - 4));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      setSplit((s) => Math.min(92, s + 4));
    }
  };

  return (
    <div className="mx-auto w-full max-w-[390px]">
      <div className="card-studio card-studio-lift overflow-hidden rounded-2xl p-2.5 sm:p-3">
        {/* Card header strip */}
        <div className="mb-2.5 flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[var(--pass)]" aria-hidden="true" />
            <span className="text-[11px] font-semibold tracking-[0.04em] uppercase text-[var(--ink-secondary)]">
              {t.preview.sampleLabel}
            </span>
          </div>
          <span className="font-mono-spec text-[11px] font-medium text-[var(--ink-muted)]">
            3.5 × 4.5 cm
          </span>
        </div>

        {/* Interactive Before / After stage — touch-pan-y lets phones scroll freely! */}
        <div
          ref={containerRef}
          role="slider"
          tabIndex={0}
          aria-label={t.preview.sliderAria}
          aria-valuemin={8}
          aria-valuemax={92}
          aria-valuenow={Math.round(split)}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerUp}
          onKeyDown={handleKeyDown}
          className="relative aspect-[3.5/4.5] w-full select-none overflow-hidden rounded-xl border border-[var(--border)] bg-[#f4f2ed] touch-pan-y cursor-ew-resize focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          {/* AFTER layer (crisp white studio passport output) */}
          <div className="absolute inset-0 bg-white">
            <img
              src={SAMPLE_SRC}
              alt="Sample passport photo formatted cleanly"
              draggable={false}
              className="h-full w-full object-cover object-top"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-4 rounded-sm border border-dashed border-[#15803d]/35"
            />
            <div
              aria-hidden="true"
              className="stamp-badge pointer-events-none absolute top-4 right-4 inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[10px] font-extrabold uppercase"
            >
              <Check className="h-3 w-3 stroke-[3]" />
              {t.preview.ready}
            </div>
            <span className="font-mono-spec pointer-events-none absolute right-3 bottom-3 rounded-md border border-[#b8e0c4] bg-white/95 px-2 py-1 text-[10px] font-semibold text-[#15803d] shadow-xs">
              350×450 px · 38 KB
            </span>
          </div>

          {/* BEFORE layer */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
          >
            <img
              src={SAMPLE_SRC}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="h-full w-full object-cover object-top scale-[1.09] -rotate-[2.6deg] translate-y-2"
              style={{
                filter: 'brightness(0.76) contrast(0.84) saturate(0.78) sepia(0.24) blur(0.85px)',
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 22% 18%, rgba(255,232,190,0.12) 0%, rgba(28,22,15,0.48) 88%), linear-gradient(125deg, rgba(40,30,18,0.22) 0%, transparent 48%, rgba(18,14,10,0.36) 100%)',
              }}
            />
            <span className="font-mono-spec pointer-events-none absolute bottom-3 left-3 rounded-md border border-white/20 bg-black/60 px-2 py-1 text-[10px] font-semibold text-white/95 backdrop-blur-xs">
              1920×2560 · 2.4 MB
            </span>
          </div>

          {/* Top corner labels */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 left-3 rounded-md bg-black/55 px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase text-white backdrop-blur-xs transition-opacity duration-150"
            style={{ opacity: split > 20 ? 1 : 0 }}
          >
            {t.preview.before}
          </span>

          {/* Divider line & touch-draggable handle */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-[2px] -translate-x-1/2 bg-white shadow-[0_0_0_1px_rgba(19,24,32,0.18)]"
            style={{ left: `${split}%` }}
          >
            <div
              onPointerDown={handleKnobPointerDown}
              onPointerMove={handleKnobPointerMove}
              onPointerUp={handleStagePointerUp}
              onPointerCancel={handleStagePointerUp}
              className={[
                'pointer-events-auto touch-none absolute top-1/2 left-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[var(--accent)] text-[var(--accent-ink)] shadow-lg transition-transform duration-150 cursor-ew-resize',
                isDragging ? 'scale-110' : 'scale-100',
              ].join(' ')}
            >
              <GripVertical className="h-4 w-4" />
            </div>
          </div>
        </div>

        {/* Bottom hint & spec summary */}
        <div className="mt-2.5 flex items-center justify-between px-1 text-[11px] text-[var(--ink-muted)]">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <MoveHorizontal className="h-3.5 w-3.5 text-[var(--accent)]" />
            {t.preview.dragHint}
          </span>
          <span className="font-mono-spec font-medium text-[var(--pass)]">
            {t.preview.limitBadge}
          </span>
        </div>
      </div>
    </div>
  );
}
