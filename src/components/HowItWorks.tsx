export function HowItWorks() {
  const steps = [
    {
      num: '01',
      title: 'Drop anything',
      desc: 'Add a selfie, signature photo, or thumb impression straight from your phone or laptop.',
    },
    {
      num: '02',
      title: 'Pick your form',
      desc: 'Choose an exam, job, or visa preset—or enter custom pixel and KB limits in seconds.',
    },
    {
      num: '03',
      title: 'Check & download',
      desc: 'Verify quality before submitting and save a crisp file that matches the limit every time.',
    },
  ];

  return (
    <section
      id="how-it-works"
      className="mx-auto max-w-6xl scroll-mt-20 px-4 py-14 sm:px-6 lg:px-8"
    >
      <div className="mb-8 flex flex-col justify-between gap-2 border-b border-[var(--border)] pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-[0.1em] uppercase text-[var(--accent)]">
            How it works
          </p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-[-0.03em] text-[var(--ink)] sm:text-3xl">
            Three steps. No confusing settings.
          </h2>
        </div>
        <p className="max-w-sm text-sm text-[var(--ink-secondary)]">
          Built for the last 10 minutes before a form deadline.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {steps.map((step) => (
          <div
            key={step.num}
            className="card-studio flex flex-col justify-between rounded-2xl p-6"
          >
            <div>
              <span className="font-mono-spec text-xs font-semibold text-[var(--accent)]">
                {step.num}
              </span>
              <h3 className="mt-3 text-lg font-bold tracking-[-0.02em] text-[var(--ink)]">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                {step.desc}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
