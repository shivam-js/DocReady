import { ShieldCheck } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';

interface NavbarProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export function Navbar({ theme, onToggleTheme }: NavbarProps) {
  const { t } = useLanguage();

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)]/80 bg-[var(--bg)]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <a
          href="#top"
          className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
        >
          <Logo />
        </a>

        <nav className="flex items-center gap-2 sm:gap-4" aria-label="Primary navigation">
          <a
            href="#how-it-works"
            className="hidden rounded-lg px-2.5 py-1.5 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)] md:inline-flex"
          >
            {t.nav.howItWorks}
          </a>
          <a
            href="#supported"
            className="hidden rounded-lg px-2.5 py-1.5 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)] md:inline-flex"
          >
            {t.nav.whatItFixes}
          </a>

          <span
            className="hidden items-center gap-1.5 rounded-full border border-[var(--pass-border)] bg-[var(--pass-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--pass)] sm:inline-flex"
            title={t.nav.privacyTitle}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {t.nav.privacyPill}
          </span>

          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </nav>
      </div>
    </header>
  );
}
