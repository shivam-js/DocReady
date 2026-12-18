import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { BeforeAfterPreview } from './components/BeforeAfterPreview';
import { DropZone, type LoadedFileInfo } from './components/DropZone';
import { Footer } from './components/Footer';
import { HowItWorks } from './components/HowItWorks';
import { Navbar } from './components/Navbar';
import { SupportedStrip } from './components/SupportedStrip';

type Theme = 'light' | 'dark';

function getInitialTheme(): Theme {
  if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
    return 'dark';
  }
  return 'light';
}

export function App() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [loadedFile, setLoadedFile] = useState<LoadedFileInfo | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.style.colorScheme = theme;
    try {
      localStorage.setItem('docready-theme', theme);
    } catch {
      // Ignore storage errors in restricted browsing modes.
    }
  }, [theme]);

  useEffect(() => {
    return () => {
      if (loadedFile?.previewUrl) {
        URL.revokeObjectURL(loadedFile.previewUrl);
      }
    };
  }, [loadedFile]);

  const handleFileLoaded = (info: LoadedFileInfo) => {
    setLoadedFile((prev) => {
      if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
      return info;
    });
  };

  const handleClearFile = () => {
    setLoadedFile((prev) => {
      if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
      return null;
    });
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <div id="top" className="flex min-h-screen flex-col">
      <Navbar theme={theme} onToggleTheme={toggleTheme} />

      <main className="flex-1">
        {/* Hero + immediate workspace */}
        <section className="mx-auto max-w-6xl px-4 pt-10 pb-12 sm:px-6 sm:pt-14 sm:pb-16 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-[1.18fr_0.82fr] lg:gap-12">
            {/* Left column: clear headline + live DropZone */}
            <div className="animate-rise">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--ink-secondary)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--pass)]" aria-hidden="true" />
                Free · No sign-up · Exact KB & pixel control
              </div>

              <h1 className="text-4xl font-extrabold leading-[1.06] tracking-[-0.035em] text-[var(--ink)] sm:text-5xl lg:text-[56px]">
                Upload once.
                <br />
                Pass every{' '}
                <span className="font-serif-editorial text-[1.08em] font-normal italic text-[var(--accent)]">
                  form check.
                </span>
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--ink-secondary)] sm:text-[17px]">
                Fix exam photos, job signatures, and thumb impressions to the exact size,
                background, and KB limit—privately right inside your browser.
              </p>

              <div className="animate-rise-delay-1 mt-7">
                <DropZone
                  loadedFile={loadedFile}
                  onFileLoaded={handleFileLoaded}
                  onClearFile={handleClearFile}
                />
              </div>

              {/* Tiny honest checklist strip */}
              <div className="animate-rise-delay-2 mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[var(--ink-secondary)]">
                {['No watermarks', 'No account needed', 'Works on phone & laptop'].map((item) => (
                  <span key={item} className="inline-flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-[var(--pass)] stroke-[2.6]" />
                    {item}
                  </span>
                ))}
              </div>
            </div>

            {/* Right column: eye-catching interactive Before / After slider */}
            <div className="animate-rise-delay-1">
              <BeforeAfterPreview />
            </div>
          </div>
        </section>

        <HowItWorks />
        <SupportedStrip />
      </main>

      <Footer />
    </div>
  );
}

export default App;
