import { useLanguage } from '../i18n/LanguageContext';

export function LanguageSwitcher() {
  const { lang, setLang, t } = useLanguage();

  return (
    <div
      role="group"
      aria-label={t.nav.langGroupLabel}
      className="inline-flex h-9 shrink-0 items-center rounded-full border border-[var(--border)] bg-[var(--surface)] p-0.5"
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        aria-pressed={lang === 'en'}
        className={[
          'h-7.5 rounded-full px-2 sm:px-2.5 text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap',
          lang === 'en'
            ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-xs'
            : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]',
        ].join(' ')}
      >
        <span className="sm:hidden">EN</span>
        <span className="hidden sm:inline">English</span>
      </button>

      <button
        type="button"
        onClick={() => setLang('hi')}
        aria-pressed={lang === 'hi'}
        className={[
          'h-7.5 rounded-full px-2 sm:px-2.5 text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap',
          lang === 'hi'
            ? 'bg-[var(--accent)] text-[var(--accent-ink)] shadow-xs'
            : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]',
        ].join(' ')}
      >
        <span className="sm:hidden">हिं</span>
        <span className="hidden sm:inline">हिन्दी</span>
      </button>
    </div>
  );
}
