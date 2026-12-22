import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { BeforeAfterPreview } from './components/BeforeAfterPreview';
import { BestSelfiePicker } from './components/BestSelfiePicker';
import { DropZone } from './components/DropZone';
import { Footer } from './components/Footer';
import { FormPackTray } from './components/FormPackTray';
import { HowItWorks } from './components/HowItWorks';
import { Navbar } from './components/Navbar';
import { StudioWorkspace } from './components/StudioWorkspace';
import { SupportedStrip } from './components/SupportedStrip';
import {
  DEFAULT_CUSTOM_RULES,
  FORM_PRESETS,
  type DocRuleSpec,
} from './data/presets';
import { useLanguage } from './i18n/LanguageContext';
import { classifyDocumentImage } from './lib/documentClassifier';
import type { FormPackItem } from './lib/formPack';
import type { NoticeExtractionResult } from './lib/noticeExtractor';
import type {
  DetectionResult,
  DocKind,
  LoadedFileInfo,
} from './types/document';

type Theme = 'light' | 'dark';

function getInitialTheme(): Theme {
  if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
    return 'dark';
  }
  return 'light';
}

export function App() {
  const { lang, t } = useLanguage();
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [loadedFile, setLoadedFile] = useState<LoadedFileInfo | null>(null);
  const [loadedImageEl, setLoadedImageEl] = useState<HTMLImageElement | null>(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [detection, setDetection] = useState<DetectionResult | null>(null);
  const [selectedKind, setSelectedKind] = useState<DocKind | null>(null);
  const [isManualOverride, setIsManualOverride] = useState(false);
  const [selectedPresetId, setSelectedPresetId] = useState<string>(FORM_PRESETS[0].id);
  const [customRules, setCustomRules] = useState<Record<DocKind, DocRuleSpec>>(DEFAULT_CUSTOM_RULES);
  const [formPack, setFormPack] = useState<FormPackItem[]>([]);
  const requestIdRef = useRef(0);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  const activeKind: DocKind = selectedKind ?? detection?.detectedKind ?? 'photo';
  const isInFormPack = formPack.some((item) => item.kind === activeKind);
  const activePreset =
    selectedPresetId === 'custom'
      ? null
      : FORM_PRESETS.find((p) => p.id === selectedPresetId) ?? FORM_PRESETS[0];
  const activeRule: DocRuleSpec | null =
    activeKind === 'document' || selectedPresetId === 'custom'
      ? customRules[activeKind]
      : activePreset?.rules[activeKind] ?? null;

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    root.style.colorScheme = theme;
    try {
      localStorage.setItem('docready-theme', theme);
    } catch {
      // Ignore storage errors in restricted browsing modes.
    }
  }, [theme]);

  useEffect(() => {
    return () => {
      if (loadedFile?.previewUrl) URL.revokeObjectURL(loadedFile.previewUrl);
    };
  }, [loadedFile]);

  const handleFileLoaded = async (info: LoadedFileInfo, img: HTMLImageElement) => {
    const currentId = ++requestIdRef.current;

    setLoadedFile((prev) => {
      if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
      return info;
    });
    setLoadedImageEl(img);
    setIsDetecting(true);
    setDetection(null);
    setSelectedKind(null);
    setIsManualOverride(false);

    const result = await classifyDocumentImage(img);
    if (requestIdRef.current !== currentId) return;

    setDetection(result);
    setSelectedKind(result.detectedKind);
    setIsDetecting(false);

    setSelectedPresetId((prevId) => {
      if (result.detectedKind === 'document') return 'custom';
      if (prevId === 'custom') return prevId;
      const current = FORM_PRESETS.find((p) => p.id === prevId);
      if (current?.rules[result.detectedKind]) return prevId;
      const fallback = FORM_PRESETS.find((p) => p.rules[result.detectedKind]);
      return fallback ? fallback.id : prevId;
    });
  };

  const handleReplaceFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return;

    const previewUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      handleFileLoaded(
        {
          name: file.name || 'image.jpg',
          sizeBytes: file.size,
          mimeType: file.type,
          width: img.naturalWidth,
          height: img.naturalHeight,
          previewUrl,
        },
        img
      );
    };
    img.onerror = () => URL.revokeObjectURL(previewUrl);
    img.src = previewUrl;
  };

  const handleSelectKind = (kind: DocKind) => {
    setSelectedKind(kind);
    setIsManualOverride(detection ? kind !== detection.detectedKind : true);
    if (kind === 'document') {
      setSelectedPresetId('custom');
    } else if (selectedPresetId === 'custom') {
      const match = FORM_PRESETS.find((p) => p.rules[kind]);
      if (match) setSelectedPresetId(match.id);
    }
  };

  const handleUpdateCustomRule = (next: DocRuleSpec) => {
    setCustomRules((prev) => ({
      ...prev,
      [activeKind]: next,
    }));
  };

  const handleApplyNoticeRules = (result: NoticeExtractionResult) => {
    setCustomRules((prev) => {
      const next = { ...prev };
      (['photo', 'signature', 'thumb'] as DocKind[]).forEach((k) => {
        const extracted = result.rules[k];
        if (extracted) {
          next[k] = {
            widthPx: extracted.widthPx,
            heightPx: extracted.heightPx,
            physicalLabel: extracted.physicalLabel ?? result.examName,
            minKB: extracted.minKB,
            maxKB: extracted.maxKB,
            format: extracted.format,
            background: extracted.background,
            note: `${result.examName}: ${extracted.note}`,
            supportsNameDate: extracted.supportsNameDate,
          };
        }
      });
      return next;
    });
    setSelectedPresetId('custom');
  };

  const handleClearFile = () => {
    requestIdRef.current++;
    setLoadedFile((prev) => {
      if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
      return null;
    });
    setLoadedImageEl(null);
    setIsDetecting(false);
    setDetection(null);
    setSelectedKind(null);
    setIsManualOverride(false);
  };

  const handleAddToPack = (item: FormPackItem) => {
    setFormPack((prev) => {
      const existing = prev.find((p) => p.kind === item.kind);
      if (existing?.url) URL.revokeObjectURL(existing.url);
      return [...prev.filter((p) => p.kind !== item.kind), item];
    });
  };

  const handleRemovePackItem = (kind: DocKind) => {
    setFormPack((prev) => {
      const target = prev.find((p) => p.kind === kind);
      if (target?.url) URL.revokeObjectURL(target.url);
      return prev.filter((p) => p.kind !== kind);
    });
  };

  const handleClearPack = () => {
    setFormPack((prev) => {
      for (const item of prev) URL.revokeObjectURL(item.url);
      return [];
    });
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <div id="top" className="flex min-h-screen flex-col">
      <Navbar theme={theme} onToggleTheme={toggleTheme} />

      <input
        ref={replaceInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        onChange={handleReplaceFileChange}
        className="sr-only"
        aria-label={t.loaded.replaceFile}
      />

      <main className="flex-1">
        {!loadedFile || !loadedImageEl ? (
          /* ================= LANDING HERO (Calm & Eye-Catching) ================= */
          <>
            <section className="mx-auto max-w-6xl px-4 pt-9 pb-14 sm:px-6 sm:pt-14 sm:pb-16 lg:px-8">
              <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14">
                <div className="animate-rise min-w-0">
                  <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--ink-secondary)]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--pass)]" aria-hidden="true" />
                    {t.hero.badge}
                  </div>

                  <h1 className="text-4xl font-extrabold leading-[1.06] tracking-[-0.035em] text-[var(--ink)] sm:text-5xl lg:text-[56px]">
                    {t.hero.titleLine1}
                    <br />
                    {t.hero.titleLine2Prefix}{' '}
                    <span
                      className={
                        lang === 'en'
                          ? 'font-serif-editorial text-[1.08em] font-normal italic text-[var(--accent)]'
                          : 'text-[var(--accent)]'
                      }
                    >
                      {t.hero.titleLine2Accent}
                    </span>
                  </h1>

                  <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--ink-secondary)] sm:text-[17px]">
                    {t.hero.subtitle}
                  </p>

                  <div className="animate-rise-delay-1 mt-7">
                    <DropZone
                      loadedFile={null}
                      isDetecting={false}
                      detection={null}
                      selectedKind={null}
                      isManualOverride={false}
                      onFileLoaded={handleFileLoaded}
                      onSelectKind={handleSelectKind}
                      onClearFile={handleClearFile}
                    />
                    <BestSelfiePicker onPickWinner={handleFileLoaded} />
                  </div>

                  <div className="animate-rise-delay-2 mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[var(--ink-secondary)]">
                    {t.hero.checks.map((item) => (
                      <span key={item} className="inline-flex items-center gap-1.5">
                        <Check className="h-3.5 w-3.5 stroke-[2.6] text-[var(--pass)]" />
                        {item}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="animate-rise-delay-1">
                  <BeforeAfterPreview />
                </div>
              </div>
            </section>

            <HowItWorks />
            <SupportedStrip />
          </>
        ) : (
          /* ================= FOCUSED 2-COLUMN STUDIO WORKSPACE ================= */
          <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
            <StudioWorkspace
              loadedFile={loadedFile}
              imageEl={loadedImageEl}
              isDetecting={isDetecting}
              detection={detection}
              activeKind={activeKind}
              isManualOverride={isManualOverride}
              selectedPresetId={selectedPresetId}
              presetName={
                activePreset
                  ? t.presets.presetNames[activePreset.id]?.shortName ?? activePreset.shortName
                  : t.presets.customTargetHeading
              }
              customRule={customRules[activeKind]}
              activeRule={activeRule}
              isInFormPack={isInFormPack}
              onSelectKind={handleSelectKind}
              onSelectPreset={setSelectedPresetId}
              onUpdateCustomRule={handleUpdateCustomRule}
              onApplyNoticeRules={handleApplyNoticeRules}
              onAddToPack={handleAddToPack}
              onReplaceFile={() => replaceInputRef.current?.click()}
              onClearFile={handleClearFile}
            />

            <FormPackTray
              items={formPack}
              onRemoveItem={handleRemovePackItem}
              onClearPack={handleClearPack}
            />
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default App;
