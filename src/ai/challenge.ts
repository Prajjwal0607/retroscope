import type { SchemaOutputMap } from '../../shared/schemas';
import type { EvidenceItem, Finding, FindingHistoryEntry, FindingVote } from '../types';
import { validateFindings } from './validate';

type ChallengeOutput = SchemaOutputMap['challenge'];

/** Validate evidence IDs inside a challenge AI response against real evidence. */
export function validateChallengeResult(
  result: ChallengeOutput,
  evidence: ReadonlyArray<Pick<EvidenceItem, 'id' | 'author'>>,
): ChallengeOutput {
  const validSet = new Set(evidence.map((e) => e.id));
  const seen = new Set<string>();
  const evidenceIds = result.evidenceIds.filter((id) => {
    if (!validSet.has(id) || seen.has(id)) return false;
    seen.add(id);
    return true;
  });

  const validatedRevised = validateFindings([result.revisedFinding], evidence)[0];
  if (!validatedRevised) {
    return {
      ...result,
      verdict: 'defended',
      evidenceIds,
      revisedFinding: { ...result.revisedFinding, evidenceIds: [] },
    };
  }

  return {
    ...result,
    evidenceIds,
    revisedFinding: validatedRevised,
  };
}

/** Apply a validated challenge response to a finding, appending to version history. */
export function applyChallengeResult(
  finding: Finding,
  rawResult: ChallengeOutput,
  evidence: ReadonlyArray<Pick<EvidenceItem, 'id' | 'author'>>,
  userReason: string,
  at: string = new Date().toISOString(),
): Finding {
  const result = validateChallengeResult(rawResult, evidence);
  const prevHistory = finding.history ?? [];
  const entry: FindingHistoryEntry = {
    version: prevHistory.length + 1,
    finding: {
      title: finding.title,
      summary: finding.summary,
      type: finding.type,
      evidenceIds: finding.evidenceIds,
      authors: finding.authors,
      confidence: finding.confidence,
      caveat: finding.caveat,
      months: finding.months,
    },
    verdict: result.verdict,
    reason: result.reason,
    userReason,
    at,
  };

  const nextHistory = [...prevHistory, entry];
  if (result.verdict === 'revised') {
    const rev = result.revisedFinding;
    return {
      ...finding,
      title: rev.title,
      summary: rev.summary,
      type: rev.type,
      evidenceIds: rev.evidenceIds,
      authors: rev.authors,
      confidence: rev.confidence,
      caveat: rev.caveat,
      months: rev.months,
      history: nextHistory,
    };
  }

  return {
    ...finding,
    history: nextHistory,
  };
}

/** Count agree and disagree votes on a finding. */
export function countVotes(votes?: Record<string, FindingVote>): { agree: number; disagree: number } {
  let agree = 0;
  let disagree = 0;
  if (!votes) return { agree, disagree };
  for (const vote of Object.values(votes)) {
    if (vote === 'agree') agree += 1;
    else if (vote === 'disagree') disagree += 1;
  }
  return { agree, disagree };
}
