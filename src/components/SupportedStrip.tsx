import { Camera, Fingerprint, PenLine } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

const ICONS = [Camera, PenLine, Fingerprint];

export function SupportedStrip() {
  const { t } = useLanguage();

  return (
    <section
      id="supported"
      className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-16 sm:px-6 lg:px-8"
    >
      <div className="card-studio overflow-hidden rounded-2xl">
        <div className="grid divide-y divide-[var(--border)] md:grid-cols-3 md:divide-x md:divide-y-0">
          {t.supported.items.map((item, idx) => {
            const Icon = ICONS[idx] ?? Camera;
            return (
              <div key={item.title} className="p-6 sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] text-[var(--accent)]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono-spec rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
                    {item.spec}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-bold tracking-[-0.015em] text-[var(--ink)]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {item.detail}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
