import { useId, useMemo, useState } from 'react';
import type { SchemaOutputMap } from '../../../shared/schemas';
import { buildPlanPrompt, callAi } from '../../ai';
import { computeMonthlyMetrics, findPromises, summariseMetrics } from '../../metrics';
import { getProfile } from '../../profiles';
import type { EvidenceItem, Finding, ProfileId } from '../../types';
import { PlanResults } from './PlanResults';
import { PromiseTracker } from './PromiseTracker';

type PlanOutput = SchemaOutputMap['plan'];

interface PlanScreenProps {
  profile: ProfileId;
  evidence: EvidenceItem[];
  findings: Finding[];
  goalsDraft: string;
  onGoalsDraftChange: (value: string) => void;
  plan: PlanOutput | null;
  onPlanChange: (plan: PlanOutput | null) => void;
  onNavigateToFindings?: () => void;
}

/** Plan screen for goal auditing, Promise Tracker, and capacity-sized next-year planning. */
export function PlanScreen({
  profile,
  evidence,
  findings,
  goalsDraft,
  onGoalsDraftChange,
  plan,
  onPlanChange,
  onNavigateToFindings,
}: PlanScreenProps) {
  const goalsId = useId();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const promises = useMemo(() => findPromises(evidence), [evidence]);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const goals = goalsDraft
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      const metrics = summariseMetrics(computeMonthlyMetrics(evidence));
      const prompt = buildPlanPrompt(getProfile(profile), goals, findings, promises, metrics);
      const result = await callAi('plan', prompt, 'plan');
      onPlanChange(result);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to generate plan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section aria-labelledby="plan-heading" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="plan-heading" tabIndex={-1} className="text-xl font-semibold text-slate-900">
          Plan Next Year
        </h2>
        <button
          type="button"
          disabled={evidence.length === 0 || loading}
          onClick={handleGenerate}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {loading ? 'Generating plan…' : 'Generate plan'}
        </button>
      </div>

      <div>
        <label htmlFor={goalsId} className="block text-sm font-medium text-slate-900">
          Last year&apos;s goals (one per line)
        </label>
        <textarea
          id={goalsId}
          rows={4}
          value={goalsDraft}
          onChange={(event) => onGoalsDraftChange(event.target.value)}
          placeholder="Ship v1 by Q2&#10;Keep meeting load under 15h/week"
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900"
        />
      </div>

      <div aria-live="polite" className="text-sm text-slate-700">
        {loading && 'Building your capacity-sized plan…'}
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">
          {error}
        </div>
      )}

      <PromiseTracker promises={promises} />
      {plan && <PlanResults plan={plan} onNavigateToFindings={onNavigateToFindings} />}
    </section>
  );
}
