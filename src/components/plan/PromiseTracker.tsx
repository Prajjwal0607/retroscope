import type { PromiseItem } from '../../types';

interface PromiseTrackerProps {
  promises: PromiseItem[];
}

const STATUS_BADGES: Record<PromiseItem['status'], { label: string; className: string }> = {
  kept: { label: 'Kept', className: 'border-emerald-300 bg-emerald-50 text-emerald-900' },
  broken: { label: 'Broken', className: 'border-rose-300 bg-rose-50 text-rose-900' },
  silent: { label: 'Silent', className: 'border-slate-300 bg-slate-100 text-slate-800' },
};

/** List of commitments extracted from evidence with kept/broken/silent status. */
export function PromiseTracker({ promises }: PromiseTrackerProps) {
  return (
    <section aria-labelledby="promise-tracker-heading" className="space-y-3">
      <h3 id="promise-tracker-heading" className="section-title">
        Promise Tracker ({promises.length})
      </h3>
      {promises.length === 0 ? (
        <p className="text-sm text-slate-600">
          No commitment phrases (&quot;I will&quot;, &quot;we will&quot;, &quot;plan to&quot;, etc.) found yet.
        </p>
      ) : (
        <ul className="space-y-2">
          {promises.map((promise) => {
            const badge = STATUS_BADGES[promise.status];
            return (
              <li
                key={promise.id}
                className="card flex flex-wrap items-start justify-between gap-3 p-4 text-sm"
              >
                <div className="space-y-1">
                  <p className="text-slate-900">{promise.text}</p>
                  <p className="text-xs text-slate-600">
                    {promise.id} · {promise.evidenceId} · {promise.author} ·{' '}
                    {promise.date ?? 'unknown-date'}
                    {promise.laterEvidenceIds.length > 0 &&
                      ` · Follow-ups: ${promise.laterEvidenceIds.slice(0, 6).join(', ')}${
                        promise.laterEvidenceIds.length > 6 ? ` +${promise.laterEvidenceIds.length - 6} more` : ''
                      }`}
                  </p>
                </div>
                <span className={`chip ${badge.className}`}>
                  {badge.label}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
