import { useMemo, useRef, useState } from 'react';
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
import type { EvidenceItem, Finding, FindingType, FindingVote, ProfileId } from '../../types';
import { ClaimsPanel } from './ClaimsPanel';
import { FindingCard } from './FindingCard';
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

type FilterType = 'all' | FindingType;

const FILTER_TABS: ReadonlyArray<{ id: FilterType; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'pattern', label: 'Pattern' },
  { id: 'turning_point', label: 'Turning point' },
  { id: 'blind_spot', label: 'Blind spot' },
  { id: 'broken_promise', label: 'Broken promise' },
  { id: 'disagreement', label: 'Disagreement' },
];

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
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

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
  };

  const handleVote = (findingId: string, author: string, vote: FindingVote) => {
    onFindingsChange(
      findings.map((f) =>
        f.id === findingId ? { ...f, votes: { ...(f.votes ?? {}), [author]: vote } } : f,
      ),
    );
  };

  const handleTabKeyDown = (index: number, event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const next = (index + delta + FILTER_TABS.length) % FILTER_TABS.length;
    setFilter(FILTER_TABS[next].id);
    tabRefs.current[next]?.focus();
  };

  return (
    <section aria-labelledby="findings-heading" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="findings-heading" tabIndex={-1} className="text-xl font-semibold text-slate-900">
          Findings
        </h2>
        <button
          type="button"
          disabled={evidence.length === 0 || loading}
          onClick={handleAnalyse}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {loading ? 'Analysing…' : 'Analyse my year'}
        </button>
      </div>

      <div aria-live="polite" className="text-sm text-slate-700">
        {loading && 'Analysing your evidence with Gemini…'}
        {!loading && demoMode && 'Demo mode: showing precomputed sample output.'}
      </div>

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">
          <span>{error}</span>
          {evidence.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onFindingsChange(buildDemoFindings(evidence));
                setDemoMode(true);
                setError(null);
              }}
              className="rounded border border-red-700 bg-white px-3 py-1 text-xs font-medium text-red-900 hover:bg-red-100"
            >
              Load demo findings
            </button>
          )}
        </div>
      )}

      <div role="tablist" aria-label="Filter findings by type" className="flex flex-wrap gap-2">
        {FILTER_TABS.map((tab, index) => {
          const selected = filter === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              role="tab"
              type="button"
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => setFilter(tab.id)}
              onKeyDown={(event) => handleTabKeyDown(index, event)}
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                selected ? 'bg-slate-900 text-white' : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" className="space-y-4">
        {filtered.length === 0 ? (
          <p className="text-sm text-slate-600">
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
