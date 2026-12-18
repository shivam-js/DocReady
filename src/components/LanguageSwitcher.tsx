import { Languages } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

export function LanguageSwitcher() {
  const { lang, setLang, t } = useLanguage();

  return (
    <div className="mx-auto flex max-w-6xl justify-end px-4 pt-3 sm:px-6 lg:px-8">
      <div
        role="group"
        aria-label={t.nav.langGroupLabel}
        className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] p-1 shadow-xs"
      >
        <span className="pl-2 pr-1 text-[var(--ink-muted)]" aria-hidden="true">
          <Languages className="h-3.5 w-3.5" />
        </span>

        <button
          type="button"
          onClick={() => setLang('en')}
          aria-pressed={lang === 'en'}
          className={[
            'h-7 rounded-full px-3 text-xs font-semibold transition-all cursor-pointer',
            lang === 'en'
              ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-xs'
              : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]',
          ].join(' ')}
        >
          English
        </button>

        <button
          type="button"
          onClick={() => setLang('hi')}
          aria-pressed={lang === 'hi'}
          className={[
            'h-7 rounded-full px-3 text-xs font-semibold transition-all cursor-pointer',
            lang === 'hi'
              ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-xs'
              : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]',
          ].join(' ')}
        >
          हिन्दी
        </button>
      </div>
    </div>
  );
}
