import type { EvidenceItem, Finding, ProfileConfig, PromiseItem } from '../types';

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

/** Build the next-year planning prompt from goals, findings, promises, and computed metrics. */
export function buildPlanPrompt(
  profile: ProfileConfig,
  goals: string[],
  findings: ReadonlyArray<Finding>,
  promises: ReadonlyArray<PromiseItem>,
  metricsSummary: string,
): string {
  const goalLines = goals.length > 0 ? goals.map((g, i) => `${i + 1}. ${g}`).join('\n') : 'None provided.';
  const findingLines =
    findings.length > 0
      ? findings.map((f) => `[${f.id}] (${f.type}, ${f.confidence}) ${f.title}: ${f.summary}`).join('\n')
      : 'No findings yet.';
  const promiseLines =
    promises.length > 0
      ? promises
          .map(
            (p) =>
              `[${p.id} from ${p.evidenceId}] ${p.date ?? 'unknown-date'} | ${p.author} | ${p.status} | ${p.text}`,
          )
          .join('\n')
      : 'No promises detected.';

  return [
    `Profile: ${profile.label} (${profile.id}). ${profile.findingsFocus}`,
    'Produce a realistic plan for next year:',
    '1. goalAudit: audit each of last year\'s goals (achieved, drifted, abandoned, or no_evidence) with evidenceIds and note.',
    '2. goals: 3 to 5 goals for next year, each linked to findingIds, sized to last year\'s actual capacity from <computed_facts> (sizeNote), assigned to quarter Q1–Q4 for seasonal patterns, with a concrete firstStep.',
    '3. earlyWarnings: warning signals grounded in evidenceIds.',
    '4. premortem: top 3 pre-mortem risks with evidenceIds and prevention.',
    '',
    '<last_year_goals>',
    goalLines,
    '</last_year_goals>',
    '',
    '<findings>',
    findingLines,
    '</findings>',
    '',
    '<promises>',
    promiseLines,
    '</promises>',
    '',
    '<computed_facts>',
    metricsSummary,
    '</computed_facts>',
  ].join('\n');
}
