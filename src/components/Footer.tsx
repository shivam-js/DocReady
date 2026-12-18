import { ShieldCheck } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { Logo } from './Logo';

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-[var(--border)] bg-[var(--bg-subtle)]/60">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-center gap-3 px-4 py-9 text-center sm:px-6 lg:px-8">
        <Logo size={28} />
        <p className="text-xs font-medium text-[var(--ink-muted)]">
          {t.footer.tagline}
        </p>
        <div className="flex items-center justify-center gap-1.5 text-xs text-[var(--ink-secondary)]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--pass)]" />
          <span>{t.footer.privacy}</span>
        </div>
      </div>
    </footer>
  );
}
