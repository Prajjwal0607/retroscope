import { useId, useMemo, useState } from 'react';
import type { SchemaOutputMap } from '../../../shared/schemas';
import { buildPlanPrompt, callAi } from '../../ai';
import { computeMonthlyMetrics, findPromises, summariseMetrics } from '../../metrics';
import { getProfile } from '../../profiles';
import type { EvidenceItem, Finding, ProfileId } from '../../types';
import { PageHeader } from '../ui/PageHeader';
import { useToast } from '../ui/Toast';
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
  const toast = useToast();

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
      toast({ title: 'Plan ready', description: `${result.goals.length} goals sized to last year's capacity.` });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to generate plan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section aria-labelledby="plan-heading" className="space-y-6">
      <PageHeader
        id="plan-heading"
        eyebrow="Step 4 · Next year"
        title="Plan Next Year"
        description="Audit last year's goals, see which promises were kept, and get 3–5 goals sized to the capacity you actually had."
        actions={
          <button
            type="button"
            disabled={evidence.length === 0 || loading}
            onClick={handleGenerate}
            className="btn-brand"
          >
            {loading ? 'Generating plan…' : 'Generate plan'}
          </button>
        }
      />

      <div className="card p-5">
        <label htmlFor={goalsId} className="block text-sm font-medium text-slate-900">
          Last year&apos;s goals (one per line)
        </label>
        <textarea
          id={goalsId}
          rows={4}
          value={goalsDraft}
          onChange={(event) => onGoalsDraftChange(event.target.value)}
          placeholder="Ship v1 by Q2&#10;Keep meeting load under 15h/week"
          className="mt-1 input"
        />
      </div>

      <div aria-live="polite" className="text-sm text-slate-700">
        {loading && 'Building your capacity-sized plan…'}
      </div>

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <span>{error}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={evidence.length === 0 || loading}
              onClick={handleGenerate}
              className="btn btn-sm border border-red-300 bg-white text-red-900 hover:bg-red-100"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => {
                const firstEvidence = evidence[0]?.id ?? 'E1';
                const goals = goalsDraft.split('\n').map((l) => l.trim()).filter(Boolean);
                onPlanChange({
                  goalAudit: (goals.length > 0 ? goals : ['Sample goal']).map((goal) => ({
                    goal,
                    status: 'drifted',
                    evidenceIds: [firstEvidence],
                    note: 'Precomputed Demo mode audit.',
                  })),
                  goals: [
                    {
                      title: 'Demo: Protect focus blocks',
                      why: 'Precomputed demo output based on your uploaded year.',
                      findingIds: findings[0] ? [findings[0].id] : [],
                      quarter: 'Q1',
                      firstStep: 'Block 2 hours every Tuesday morning.',
                      sizeNote: 'Sized to observed weekly capacity.',
                    },
                  ],
                  earlyWarnings: [{ signal: 'Repeated late-evening events', evidenceIds: [firstEvidence] }],
                  premortem: [{ risk: 'Scope creep in Q3', evidenceIds: [firstEvidence], prevention: 'Cap active projects at 2.' }],
                });
                setError(null);
              }}
              className="btn btn-sm border border-red-300 bg-white text-red-900 hover:bg-red-100"
            >
              Load demo plan
            </button>
          </div>
        </div>
      )}

      <PromiseTracker promises={promises} />
      {plan && <PlanResults plan={plan} onNavigateToFindings={onNavigateToFindings} />}
    </section>
  );
}
