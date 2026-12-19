import type { EvidenceItem, Finding, ProfileConfig } from '../types';

/** Format evidence items into prompt lines. */
function formatEvidenceLines(items: ReadonlyArray<EvidenceItem>): string {
  return items
    .map((item) => `[${item.id}] ${item.date ?? 'unknown-date'} | ${item.author} | ${item.source} | ${item.text}`)
    .join('\n');
}

/** Format evidence items and computed metrics into the findings analysis prompt. */
export function buildFindingsPrompt(
  profile: ProfileConfig,
  items: ReadonlyArray<EvidenceItem>,
  metricsSummary: string,
): string {
  const teamRule =
    profile.id === 'team'
      ? " Because this is a team profile, include at least one 'disagreement' finding when authors' evidence conflicts."
      : '';

  return [
    `Profile: ${profile.label} (${profile.id}).`,
    profile.findingsFocus,
    'Return 6 to 10 evidence-backed findings across all five types: pattern, turning_point, blind_spot, broken_promise, and disagreement.' +
      teamRule,
    'Cite exact evidence IDs (e.g. E12). Mark confidence as "thin" and explain the gap honestly when fewer than 3 items support a finding.',
    'Do not compute numbers yourself; rely only on <computed_facts>.',
    '',
    '<computed_facts>',
    metricsSummary,
    '</computed_facts>',
    '',
    '<evidence>',
    formatEvidenceLines(items),
    '</evidence>',
  ].join('\n');
}

/** Build a two-role (Analyst vs Skeptic) prompt to challenge an existing finding. */
export function buildChallengePrompt(
  finding: Finding,
  items: ReadonlyArray<EvidenceItem>,
  userReason: string,
  pointedEvidenceIds: string[] = [],
): string {
  const pointedLine =
    pointedEvidenceIds.length > 0
      ? `User also points to evidence IDs: ${pointedEvidenceIds.join(', ')}.`
      : 'No additional evidence IDs specified by user.';

  return [
    'Re-examine the finding below using two roles in one response:',
    '1. Analyst: re-examine the finding honestly in light of the user reason and all evidence.',
    '2. Skeptic: argue the opposite conclusion using the evidence.',
    'Return verdict "revised" (with an updated revisedFinding) or "defended" (if the original finding holds), plus analystArgument, skepticArgument, evidenceIds, and reason.',
    '',
    `Original finding (${finding.id}, ${finding.type}, confidence: ${finding.confidence}):`,
    `Title: ${finding.title}`,
    `Summary: ${finding.summary}`,
    `Cited evidence: ${finding.evidenceIds.join(', ')}`,
    `User reason for disagreeing: ${userReason}`,
    pointedLine,
    '',
    '<evidence>',
    formatEvidenceLines(items),
    '</evidence>',
  ].join('\n');
}
