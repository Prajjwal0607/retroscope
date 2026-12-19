import { useMemo, useState } from 'react';
import type { ConfidenceLevel, EvidenceItem, Finding, FindingType, FindingVote } from '../../types';
import { ChallengeForm } from './ChallengeForm';
import { EvidenceDrawer } from './EvidenceDrawer';
import { TeamVoteBar } from './TeamVoteBar';

interface FindingCardProps {
  finding: Finding;
  evidenceById: Map<string, EvidenceItem>;
  teamAuthors?: string[];
  isTeam?: boolean;
  onToggleFindingPrivate: (id: string, isPrivate: boolean) => void;
  onToggleEvidencePrivate: (id: string, isPrivate: boolean) => void;
  onChallengeSubmit?: (finding: Finding, userReason: string, pointedIds: string[]) => Promise<void>;
  onVote?: (findingId: string, author: string, vote: FindingVote) => void;
}

const TYPE_LABELS: Record<FindingType, string> = {
  pattern: 'Pattern',
  turning_point: 'Turning point',
  blind_spot: 'Blind spot',
  broken_promise: 'Broken promise',
  disagreement: 'Disagreement',
};

const CONFIDENCE_STYLES: Record<ConfidenceLevel, { label: string; className: string }> = {
  high: { label: 'Confidence: High', className: 'border-emerald-300 bg-emerald-50 text-emerald-900' },
  medium: { label: 'Confidence: Medium', className: 'border-sky-300 bg-sky-50 text-sky-900' },
  thin: { label: 'Confidence: Thin', className: 'border-amber-300 bg-amber-50 text-amber-950' },
};

/** Card displaying one evidence-backed finding, challenge form, history, and team votes. */
export function FindingCard({
  finding,
  evidenceById,
  teamAuthors = [],
  isTeam = false,
  onToggleFindingPrivate,
  onToggleEvidencePrivate,
  onChallengeSubmit,
  onVote,
}: FindingCardProps) {
  const [showEvidence, setShowEvidence] = useState(false);
  const [showChallenge, setShowChallenge] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const conf = CONFIDENCE_STYLES[finding.confidence];
  const history = finding.history ?? [];
  const latest = history[history.length - 1];

  const supportingItems = useMemo(
    () =>
      finding.evidenceIds
        .map((id) => evidenceById.get(id))
        .filter((item): item is EvidenceItem => item !== undefined),
    [finding.evidenceIds, evidenceById],
  );

  return (
    <article className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-800">
              {TYPE_LABELS[finding.type]}
            </span>
            <span className={`rounded border px-2 py-0.5 font-medium ${conf.className}`}>
              {conf.label}
            </span>
            {latest && (
              <span className="rounded border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-medium text-indigo-900">
                {latest.verdict === 'revised' ? `v${history.length + 1} – revised` : 'Defended'}
              </span>
            )}
          </div>
          <h3 className="text-base font-semibold text-slate-900">{finding.title}</h3>
        </div>
        <label className="flex items-center gap-1.5 text-xs font-medium text-slate-900">
          <input
            type="checkbox"
            checked={finding.isPrivate}
            onChange={(event) => onToggleFindingPrivate(finding.id, event.target.checked)}
            className="h-4 w-4 accent-slate-900"
          />
          Private
        </label>
      </div>

      <p className="mt-2 text-sm text-slate-700">{finding.summary}</p>
      {finding.confidence === 'thin' && finding.caveat && (
        <p className="mt-2 rounded border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-950">
          Caveat: {finding.caveat}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <p>
          Authors: {finding.authors.join(', ') || 'Unknown'} · Months:{' '}
          {finding.months.join(', ') || 'Unspecified'}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-expanded={showEvidence}
            onClick={() => setShowEvidence((prev) => !prev)}
            className="rounded border border-slate-300 px-2.5 py-1 font-medium text-slate-800 hover:bg-slate-100"
          >
            {showEvidence ? 'Hide evidence' : `Show evidence (${supportingItems.length})`}
          </button>
          {history.length > 0 && (
            <button
              type="button"
              aria-expanded={showHistory}
              onClick={() => setShowHistory((prev) => !prev)}
              className="rounded border border-slate-300 px-2.5 py-1 font-medium text-slate-800 hover:bg-slate-100"
            >
              {showHistory ? 'Hide history' : `Show history (${history.length})`}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowChallenge((prev) => !prev)}
            className="rounded border border-slate-900 px-2.5 py-1 font-medium text-slate-900 hover:bg-slate-100"
          >
            Challenge
          </button>
        </div>
      </div>

      {isTeam && onVote && (
        <TeamVoteBar
          authors={teamAuthors}
          votes={finding.votes}
          onVote={(author, vote) => onVote(finding.id, author, vote)}
        />
      )}

      {showChallenge && onChallengeSubmit && (
        <ChallengeForm
          onCancel={() => setShowChallenge(false)}
          onSubmit={async (reason, ids) => {
            await onChallengeSubmit(finding, reason, ids);
            setShowChallenge(false);
          }}
        />
      )}

      {showHistory && history.length > 0 && (
        <ul className="mt-3 space-y-2 border-t border-slate-200 pt-3 text-xs">
          {history.map((entry) => (
            <li key={entry.version} className="rounded border border-slate-200 bg-slate-50 p-2.5">
              <p className="font-semibold text-slate-900">
                v{entry.version} ({entry.verdict}) · {entry.at.slice(0, 10)}
              </p>
              <p className="text-slate-700">Your challenge: {entry.userReason}</p>
              <p className="text-slate-700">Verdict reason: {entry.reason}</p>
              <p className="mt-1 text-slate-600">Previous title: {entry.finding.title}</p>
            </li>
          ))}
        </ul>
      )}

      {showEvidence && (
        <EvidenceDrawer items={supportingItems} onToggleEvidencePrivate={onToggleEvidencePrivate} />
      )}
    </article>
  );
}
