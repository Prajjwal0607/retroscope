import { useMemo, useState } from 'react';
import type { ConfidenceLevel, EvidenceItem, Finding, FindingType, FindingVote } from '../../types';
import { ChallengeForm } from './ChallengeForm';
import { EvidenceDrawer } from './EvidenceDrawer';
import { FindingHistoryList } from './FindingHistoryList';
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

const TYPE_ACCENTS: Record<FindingType, { bar: string; chip: string }> = {
  pattern: { bar: 'bg-sky-500', chip: 'border-sky-200 bg-sky-50 text-sky-900' },
  turning_point: { bar: 'bg-violet-500', chip: 'border-violet-200 bg-violet-50 text-violet-900' },
  blind_spot: { bar: 'bg-amber-500', chip: 'border-amber-200 bg-amber-50 text-amber-950' },
  broken_promise: { bar: 'bg-rose-500', chip: 'border-rose-200 bg-rose-50 text-rose-900' },
  disagreement: { bar: 'bg-teal-500', chip: 'border-teal-200 bg-teal-50 text-teal-900' },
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
    <article className="card relative overflow-hidden p-5 pl-6 transition-shadow hover:shadow-lift">
      <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1 ${TYPE_ACCENTS[finding.type].bar}`} />
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className={`chip ${TYPE_ACCENTS[finding.type].chip}`}>
              {TYPE_LABELS[finding.type]}
            </span>
            <span className={`chip ${conf.className}`}>
              {conf.label}
            </span>
            {latest && (
              <span className="chip border-brand-200 bg-brand-50 text-brand-900">
                {latest.verdict === 'revised' ? `v${history.length + 1} – revised` : 'Defended'}
              </span>
            )}
          </div>
          <h3 className="section-title">{finding.title}</h3>
        </div>
        <label className="flex items-center gap-1.5 text-xs font-medium text-slate-900">
          <input
            type="checkbox"
            checked={finding.isPrivate}
            onChange={(event) => onToggleFindingPrivate(finding.id, event.target.checked)}
            className="h-4 w-4 accent-brand-600"
          />
          Private
        </label>
      </div>

      <p className="mt-2 text-sm leading-relaxed text-slate-700">{finding.summary}</p>
      {finding.confidence === 'thin' && finding.caveat && (
        <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">
          Caveat: {finding.caveat}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-600">
        <p>
          Authors: {finding.authors.join(', ') || 'Unknown'} · Months:{' '}
          {finding.months.join(', ') || 'Unspecified'}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-expanded={showEvidence}
            onClick={() => setShowEvidence((prev) => !prev)}
            className="btn-secondary btn-sm"
          >
            {showEvidence ? 'Hide evidence' : `Show evidence (${supportingItems.length})`}
          </button>
          {history.length > 0 && (
            <button
              type="button"
              aria-expanded={showHistory}
              onClick={() => setShowHistory((prev) => !prev)}
              className="btn-secondary btn-sm"
            >
              {showHistory ? 'Hide history' : `Show history (${history.length})`}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowChallenge((prev) => !prev)}
            className="btn-primary btn-sm"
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

      {showHistory && <FindingHistoryList history={history} />}
      {showEvidence && (
        <EvidenceDrawer
          items={supportingItems}
          evidenceById={evidenceById}
          onToggleEvidencePrivate={onToggleEvidencePrivate}
        />
      )}
    </article>
  );
}
