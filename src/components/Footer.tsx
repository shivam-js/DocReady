import { ShieldCheck } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { Logo } from './Logo';

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-[var(--border)] bg-[var(--bg-subtle)]/60">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex flex-col gap-1.5">
          <Logo size={26} />
          <p className="text-xs text-[var(--ink-muted)]">
            {t.footer.tagline}
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--pass)]" />
          <span>{t.footer.privacy}</span>
        </div>
      </div>
    </footer>
  );
}
