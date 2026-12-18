import { AlertTriangle, CheckCircle2, ShieldAlert, XCircle } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { CheckId, QualityReport } from '../lib/qualityChecker';

interface QualityScorecardProps {
  report: QualityReport;
}

export function QualityScorecard({ report }: QualityScorecardProps) {
  const { t } = useLanguage();

  const allPass = report.failCount === 0 && report.warnCount === 0;
  const hasFail = report.failCount > 0;

  const badgeClass = allPass
    ? 'border-[var(--pass-border)] bg-[var(--pass-soft)] text-[var(--pass)]'
    : hasFail
      ? 'border-[var(--fail-border)] bg-[var(--fail-soft)] text-[var(--fail)]'
      : 'border-[var(--warn-border)] bg-[var(--warn-soft)] text-[var(--warn)]';

  const summaryText = allPass
    ? t.scorecard.allPassed(report.passedCount, report.totalCount)
    : hasFail
      ? t.scorecard.needsFix(report.passedCount, report.totalCount)
      : t.scorecard.checkTips(report.passedCount, report.totalCount);

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/70 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border)]">
        <div className="flex items-center gap-2">
          {allPass ? (
            <CheckCircle2 className="h-4 w-4 text-[var(--pass)]" />
          ) : (
            <ShieldAlert className="h-4 w-4 text-[var(--warn)]" />
          )}
          <h3 className="text-xs font-bold text-[var(--ink)]">
            {t.scorecard.title}
          </h3>
        </div>
        <span
          className={`font-mono-spec rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${badgeClass}`}
        >
          {summaryText}
        </span>
      </div>

      <ul className="mt-2.5 grid gap-2 sm:grid-cols-2">
        {report.items.map((item) => {
          const Icon =
            item.status === 'pass'
              ? CheckCircle2
              : item.status === 'warn'
                ? AlertTriangle
                : XCircle;
          const iconColor =
            item.status === 'pass'
              ? 'text-[var(--pass)]'
              : item.status === 'warn'
                ? 'text-[var(--warn)]'
                : 'text-[var(--fail)]';
          const valueColor =
            item.status === 'pass'
              ? 'text-[var(--pass)]'
              : item.status === 'warn'
                ? 'text-[var(--warn)]'
                : 'text-[var(--fail)]';

          const label = t.scorecard.checks[item.id as CheckId];
          const displayValue = localizeCheckValue(item.value, t.scorecard.values);
          const tip = item.tipKey
            ? t.scorecard.tips[item.tipKey as keyof typeof t.scorecard.tips]
            : undefined;

          return (
            <li
              key={item.id}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1.5">
                  <Icon className={`h-3.5 w-3.5 shrink-0 ${iconColor}`} />
                  <span className="truncate text-[11px] font-semibold text-[var(--ink)]">
                    {label}
                  </span>
                </div>
                <span className={`font-mono-spec shrink-0 text-[10px] font-semibold ${valueColor}`}>
                  {displayValue}
                </span>
              </div>
              {tip && (
                <p className="mt-1 pl-5 text-[10px] leading-snug text-[var(--ink-secondary)]">
                  {tip}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function localizeCheckValue(
  raw: string,
  values: Record<string, string>
): string {
  if (raw in values) return values[raw];
  const mWhite = raw.match(/^(\d+)% white$/);
  if (mWhite && values._pctWhite) {
    return values._pctWhite.replace('{n}', mWhite[1]);
  }
  const mInk = raw.match(/^(\d+)% ink$/);
  if (mInk && values._pctInk) {
    return values._pctInk.replace('{n}', mInk[1]);
  }
  const mFaces = raw.match(/^(\d+) faces$/);
  if (mFaces && values._faces) {
    return values._faces.replace('{n}', mFaces[1]);
  }
  return raw;
}
