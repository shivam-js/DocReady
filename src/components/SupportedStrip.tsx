import { Camera, FileImage, Fingerprint, PenLine } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

const ICONS = [Camera, PenLine, Fingerprint, FileImage];

export function SupportedStrip() {
  const { lang, t } = useLanguage();

  const items = [
    ...t.supported.items,
    {
      title: lang === 'hi' ? 'डॉक्यूमेंट व आईडी कार्ड' : 'ID Cards & Documents',
      spec: lang === 'hi' ? 'बिना क्रॉप · < 1 MB' : 'No crop · < 1 MB',
      detail:
        lang === 'hi'
          ? 'आईडी कार्ड, मार्कशीट या सर्टिफिकेट को बिना क्रॉप किए किसी भी KB/MB से कम करें।'
          : 'Shrink ID cards, marksheets, or certificates below any KB/MB limit without cropping.',
    },
  ];

  return (
    <section
      id="supported"
      className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-16 sm:px-6 lg:px-8"
    >
      <div className="card-studio overflow-hidden rounded-2xl">
        <div className="grid divide-y divide-[var(--border)] sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          {items.map((item, idx) => {
            const Icon = ICONS[idx] ?? Camera;
            return (
              <div key={item.title} className="p-6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] text-[var(--accent)]">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <span className="font-mono-spec rounded-md bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-medium text-[var(--ink-secondary)]">
                    {item.spec}
                  </span>
                </div>
                <h3 className="mt-4 text-sm font-bold tracking-[-0.015em] text-[var(--ink)]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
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
