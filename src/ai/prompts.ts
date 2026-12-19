import type { EvidenceItem, ProfileConfig } from '../types';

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

  const evidenceLines = items
    .map((item) => `[${item.id}] ${item.date ?? 'unknown-date'} | ${item.author} | ${item.source} | ${item.text}`)
    .join('\n');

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
    evidenceLines,
    '</evidence>',
  ].join('\n');
}
