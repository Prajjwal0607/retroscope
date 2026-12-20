import type { SchemaOutputMap } from '../../../shared/schemas';

type PlanOutput = SchemaOutputMap['plan'];

interface PlanResultsProps {
  plan: PlanOutput;
  onNavigateToFindings?: () => void;
}

const AUDIT_LABELS: Record<PlanOutput['goalAudit'][number]['status'], string> = {
  achieved: 'Achieved',
  drifted: 'Drifted',
  abandoned: 'Abandoned',
  no_evidence: 'No evidence',
};

const AUDIT_STYLES: Record<PlanOutput['goalAudit'][number]['status'], string> = {
  achieved: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  drifted: 'border-amber-200 bg-amber-50 text-amber-950',
  abandoned: 'border-rose-200 bg-rose-50 text-rose-900',
  no_evidence: 'border-slate-200 bg-slate-100 text-slate-800',
};

const QUARTERS: ReadonlyArray<'Q1' | 'Q2' | 'Q3' | 'Q4'> = ['Q1', 'Q2', 'Q3', 'Q4'];

/** Renders Goal audit table, Goals by quarter, Early warnings, and Pre-mortem. */
export function PlanResults({ plan, onNavigateToFindings }: PlanResultsProps) {
  return (
    <div className="space-y-6">
      <section aria-labelledby="goal-audit-heading" className="space-y-2">
        <h3 id="goal-audit-heading" className="section-title">
          Goal Audit
        </h3>
        <div className="overflow-x-auto card">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-700">
              <tr>
                <th className="px-3 py-2">Goal</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Note</th>
                <th className="px-3 py-2">Evidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {plan.goalAudit.map((row, idx) => (
                <tr key={idx}>
                  <td className="px-3 py-2 font-medium text-slate-900">{row.goal}</td>
                  <td className="px-3 py-2">
                    <span className={`chip ${AUDIT_STYLES[row.status]}`}>{AUDIT_LABELS[row.status]}</span>
                  </td>
                  <td className="px-3 py-2 text-slate-700">{row.note}</td>
                  <td className="px-3 py-2 text-xs text-slate-600">
                    {row.evidenceIds.join(', ') || 'None'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="goals-quarter-heading" className="space-y-3">
        <h3 id="goals-quarter-heading" className="section-title">
          Next Year Goals by Quarter
        </h3>
        <div className="grid gap-4 md:grid-cols-2">
          {QUARTERS.map((quarter) => {
            const quarterGoals = plan.goals.filter((g) => g.quarter === quarter);
            return (
              <div key={quarter} className="card p-5">
                <h4 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <span className="grid h-7 w-9 place-items-center rounded-lg bg-ink text-xs text-white">{quarter}</span>
                  {quarterGoals.length} goal{quarterGoals.length === 1 ? '' : 's'}
                </h4>
                {quarterGoals.length === 0 ? (
                  <p className="mt-1 text-xs text-slate-500">No goals scheduled.</p>
                ) : (
                  <ul className="mt-2 space-y-3">
                    {quarterGoals.map((goal, idx) => (
                      <li key={idx} className="space-y-1 border-t border-slate-100 pt-2 text-xs first:border-t-0 first:pt-0">
                        <p className="text-sm font-medium text-slate-900">{goal.title}</p>
                        <p className="text-slate-700">Why: {goal.why}</p>
                        <p className="text-slate-700">First step: {goal.firstStep}</p>
                        <p className="text-slate-600">Capacity note: {goal.sizeNote}</p>
                        <p className="text-slate-600">
                          Linked findings: {goal.findingIds.join(', ') || 'None'}
                          {onNavigateToFindings && goal.findingIds.length > 0 && (
                            <button
                              type="button"
                              onClick={onNavigateToFindings}
                              className="ml-2 underline hover:text-slate-900"
                            >
                              View findings
                            </button>
                          )}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section aria-labelledby="early-warnings-heading" className="card p-5">
          <h3 id="early-warnings-heading" className="section-title">
            Early Warnings
          </h3>
          <ul className="mt-2 space-y-2 text-sm text-slate-700">
            {plan.earlyWarnings.map((w, idx) => (
              <li key={idx} className="border-t border-slate-100 pt-2 first:border-t-0 first:pt-0">
                <p>{w.signal}</p>
                <p className="text-xs text-slate-500">Evidence: {w.evidenceIds.join(', ') || 'None'}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="premortem-heading" className="card p-5">
          <h3 id="premortem-heading" className="section-title">
            Pre-mortem Risks
          </h3>
          <ul className="mt-2 space-y-2 text-sm text-slate-700">
            {plan.premortem.map((p, idx) => (
              <li key={idx} className="border-t border-slate-100 pt-2 first:border-t-0 first:pt-0">
                <p className="font-medium text-slate-900">{p.risk}</p>
                <p className="text-xs text-slate-700">Prevention: {p.prevention}</p>
                <p className="text-xs text-slate-500">Evidence: {p.evidenceIds.join(', ') || 'None'}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
