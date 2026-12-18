import { Camera, Fingerprint, PenLine } from 'lucide-react';

export function SupportedStrip() {
  const items = [
    {
      icon: Camera,
      title: 'Passport & Form Photos',
      spec: '20–50 KB · JPG',
      detail: 'Face centered, clean plain background, optional name & date strip, blur check.',
    },
    {
      icon: PenLine,
      title: 'Signatures',
      spec: '10–20 KB · JPG',
      detail: 'Paper shadows removed, lined background cleaned, sharp dark ink on pure white.',
    },
    {
      icon: Fingerprint,
      title: 'Thumb Impressions',
      spec: '10–50 KB · JPG',
      detail: 'Clear ridges kept readable while staying safely under strict upload file limits.',
    },
  ];

  return (
    <section
      id="supported"
      className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-16 sm:px-6 lg:px-8"
    >
      <div className="card-studio overflow-hidden rounded-2xl">
        <div className="grid divide-y divide-[var(--border)] md:grid-cols-3 md:divide-x md:divide-y-0">
          {items.map(({ icon: Icon, title, spec, detail }) => (
            <div key={title} className="p-6 sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] text-[var(--accent)]">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="font-mono-spec rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
                  {spec}
                </span>
              </div>
              <h3 className="mt-4 text-base font-bold tracking-[-0.015em] text-[var(--ink)]">
                {title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
