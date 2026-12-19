import { useId, useState } from 'react';
import { buildClaimsPrompt, callAi, validateClaims, type ClaimCheckResult } from '../../ai';
import type { EvidenceItem } from '../../types';

interface ClaimsPanelProps {
  evidence: EvidenceItem[];
  claimsDraft: string;
  onClaimsDraftChange: (value: string) => void;
  results: ClaimCheckResult[];
  onResultsChange: (results: ClaimCheckResult[]) => void;
}

const STATUS_BADGES: Record<ClaimCheckResult['status'], { label: string; className: string }> = {
  supported: { label: 'Supported', className: 'border-emerald-300 bg-emerald-50 text-emerald-900' },
  weak: { label: 'Weak evidence', className: 'border-amber-300 bg-amber-50 text-amber-950' },
  no_evidence: { label: 'No evidence', className: 'border-rose-300 bg-rose-50 text-rose-900' },
};

/** "No evidence for..." panel checking user claims against uploaded evidence. */
export function ClaimsPanel({
  evidence,
  claimsDraft,
  onClaimsDraftChange,
  results,
  onResultsChange,
}: ClaimsPanelProps) {
  const textareaId = useId();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCheck = async () => {
    const claims = claimsDraft
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    if (claims.length === 0) return;

    setLoading(true);
    setError(null);
    try {
      const prompt = buildClaimsPrompt(claims, evidence);
      const res = await callAi('findings', prompt, 'claims');
      onResultsChange(validateClaims(res.claims, evidence));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to check claims.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section aria-labelledby="claims-panel-heading" className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="claims-panel-heading" className="text-base font-semibold text-slate-900">
          No evidence for…
        </h3>
        <button
          type="button"
          disabled={evidence.length === 0 || !claimsDraft.trim() || loading}
          onClick={handleCheck}
          className="rounded-md border border-slate-900 px-3 py-1.5 text-xs font-medium text-slate-900 hover:bg-slate-100 disabled:opacity-50"
        >
          {loading ? 'Checking…' : 'Check claims'}
        </button>
      </div>

      <div>
        <label htmlFor={textareaId} className="block text-xs font-medium text-slate-700">
          Claims you want to make (one per line)
        </label>
        <textarea
          id={textareaId}
          rows={3}
          value={claimsDraft}
          onChange={(event) => onClaimsDraftChange(event.target.value)}
          placeholder="Led the Q2 migration&#10;Reduced incident response time by half"
          className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900"
        />
      </div>

      {error && (
        <p role="alert" className="text-xs text-red-700">
          {error}
        </p>
      )}

      {results.length > 0 && (
        <ul className="space-y-2">
          {results.map((item, idx) => {
            const badge = STATUS_BADGES[item.status];
            return (
              <li key={idx} className="rounded border border-slate-200 bg-slate-50 p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">{item.claim}</span>
                  <span className={`rounded border px-2 py-0.5 font-medium ${badge.className}`}>
                    {badge.label}
                  </span>
                </div>
                <p className="mt-1 text-slate-700">{item.note}</p>
                <p className="mt-1 text-slate-500">
                  Evidence: {item.evidenceIds.join(', ') || 'None'}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
