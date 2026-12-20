import { useMemo, useState } from 'react';
import {
  applyChallengeResult,
  buildChallengePrompt,
  buildFindingsPrompt,
  callAi,
  validateFindings,
  type ClaimCheckResult,
} from '../../ai';
import { computeMonthlyMetrics, summariseMetrics } from '../../metrics';
import { getProfile } from '../../profiles';
import type { EvidenceItem, Finding, FindingVote, ProfileId } from '../../types';
import { AnimatedNumber } from '../ui/AnimatedNumber';
import { PageHeader } from '../ui/PageHeader';
import { useToast } from '../ui/Toast';
import { ClaimsPanel } from './ClaimsPanel';
import { FindingCard } from './FindingCard';
import { FindingsFilterTabs, type FilterType } from './FindingsFilterTabs';
import { buildDemoFindings } from './demoFindings';

interface FindingsScreenProps {
  profile: ProfileId;
  evidence: EvidenceItem[];
  findings: Finding[];
  onFindingsChange: (findings: Finding[]) => void;
  onToggleEvidencePrivate: (id: string, isPrivate: boolean) => void;
  claimsDraft?: string;
  onClaimsDraftChange?: (value: string) => void;
  claimsResults?: ClaimCheckResult[];
  onClaimsResultsChange?: (results: ClaimCheckResult[]) => void;
}

/** Findings analysis screen with type filter tabs, challenge flow, and team voting. */
export function FindingsScreen({
  profile,
  evidence,
  findings,
  onFindingsChange,
  onToggleEvidencePrivate,
  claimsDraft = '',
  onClaimsDraftChange,
  claimsResults = [],
  onClaimsResultsChange,
}: FindingsScreenProps) {
  const [filter, setFilter] = useState<FilterType>('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const toast = useToast();

  const evidenceById = useMemo(
    () => new Map(evidence.map((item) => [item.id, item])),
    [evidence],
  );
  const teamAuthors = useMemo(
    () => Array.from(new Set(evidence.map((item) => item.author).filter(Boolean))),
    [evidence],
  );
  const filtered = useMemo(
    () => (filter === 'all' ? findings : findings.filter((f) => f.type === filter)),
    [findings, filter],
  );

  const handleAnalyse = async () => {
    setLoading(true);
    setError(null);
    setDemoMode(false);
    try {
      const metrics = summariseMetrics(computeMonthlyMetrics(evidence));
      const prompt = buildFindingsPrompt(getProfile(profile), evidence, metrics);
      const res = await callAi('findings', prompt, 'findings');
      const validated = validateFindings(res.findings, evidence);
      const prevPrivate = new Map(findings.map((f) => [f.id, f.isPrivate]));
      onFindingsChange(validated.map((f) => ({ ...f, isPrivate: prevPrivate.get(f.id) ?? false })));
      toast({
        title: `${validated.length} findings ready`,
        description: `${validated.filter((f) => f.confidence === 'thin').length} marked thin. Every one cites its evidence.`,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to analyse findings.');
    } finally {
      setLoading(false);
    }
  };

  const handleChallengeSubmit = async (finding: Finding, userReason: string, pointedIds: string[]) => {
    const prompt = buildChallengePrompt(finding, evidence, userReason, pointedIds);
    const res = await callAi('challenge', prompt, 'challenge');
    const updated = applyChallengeResult(finding, res, evidence, userReason);
    onFindingsChange(findings.map((f) => (f.id === finding.id ? updated : f)));
    toast({
      title: res.verdict === 'revised' ? 'Finding revised' : 'Finding defended',
      description: res.verdict === 'revised' ? 'Your challenge changed the conclusion.' : 'The evidence still supports it.',
      tone: 'info',
    });
  };

  const handleVote = (findingId: string, author: string, vote: FindingVote) => {
    onFindingsChange(
      findings.map((f) =>
        f.id === findingId ? { ...f, votes: { ...(f.votes ?? {}), [author]: vote } } : f,
      ),
    );
  };

  return (
    <section aria-labelledby="findings-heading" className="space-y-5">
      <PageHeader
        id="findings-heading"
        eyebrow={`Step 2 · ${getProfile(profile).label} profile`}
        title="Findings"
        description="Patterns, turning points, blind spots, broken promises and disagreements. Each one cites its evidence, and anything backed by fewer than 3 items is marked thin."
        actions={
          <button
            type="button"
            disabled={evidence.length === 0 || loading}
            onClick={handleAnalyse}
            className="btn-brand"
          >
            {loading ? 'Analysing…' : 'Analyse my year'}
          </button>
        }
      />

      {findings.length > 0 && (
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['Findings', findings.length],
            ['High confidence', findings.filter((f) => f.confidence === 'high').length],
            ['Thin evidence', findings.filter((f) => f.confidence === 'thin').length],
            ['Challenged', findings.filter((f) => (f.history ?? []).length > 0).length],
          ].map(([label, value]) => (
            <div key={label} className="card card-interactive p-4">
              <dt className="text-xs font-medium text-slate-500">{label}</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                <AnimatedNumber value={Number(value)} />
              </dd>
            </div>
          ))}
        </dl>
      )}

      {loading && (
        <div aria-hidden="true" className="grid gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card space-y-3 p-5">
              <div className="h-3 w-32 animate-pulse rounded bg-slate-100" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
              <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
            </div>
          ))}
        </div>
      )}

      <div aria-live="polite" className="text-sm text-slate-700">
        {loading && 'Analysing your evidence with Gemini…'}
        {!loading && demoMode && 'Demo mode: showing precomputed sample output.'}
      </div>

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <span>{error}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={evidence.length === 0 || loading}
              onClick={handleAnalyse}
              className="btn btn-sm border border-red-300 bg-white text-red-900 hover:bg-red-100"
            >
              Retry
            </button>
            {evidence.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onFindingsChange(buildDemoFindings(evidence));
                  setDemoMode(true);
                  setError(null);
                }}
                className="btn btn-sm border border-red-300 bg-white text-red-900 hover:bg-red-100"
              >
                Load demo findings
              </button>
            )}
          </div>
        </div>
      )}

      <FindingsFilterTabs filter={filter} onChange={setFilter} />

      <div role="tabpanel" className="space-y-4">
        {filtered.length === 0 ? (
          <p className="card px-5 py-10 text-center text-sm text-slate-600">
            {evidence.length === 0
              ? 'Upload or load a sample year first, then click "Analyse my year".'
              : 'No findings match this filter yet.'}
          </p>
        ) : (
          filtered.map((finding) => (
            <FindingCard
              key={finding.id}
              finding={finding}
              evidenceById={evidenceById}
              teamAuthors={teamAuthors}
              isTeam={profile === 'team'}
              onToggleFindingPrivate={(id, isPrivate) =>
                onFindingsChange(findings.map((f) => (f.id === id ? { ...f, isPrivate } : f)))
              }
              onToggleEvidencePrivate={onToggleEvidencePrivate}
              onChallengeSubmit={handleChallengeSubmit}
              onVote={handleVote}
            />
          ))
        )}
      </div>

      {onClaimsDraftChange && onClaimsResultsChange && (
        <ClaimsPanel
          evidence={evidence}
          claimsDraft={claimsDraft}
          onClaimsDraftChange={onClaimsDraftChange}
          results={claimsResults}
          onResultsChange={onClaimsResultsChange}
        />
      )}
    </section>
  );
}
