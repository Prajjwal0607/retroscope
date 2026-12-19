import type { EvidenceItem, Finding, ProfileConfig, StoryAudience } from '../types';

/** Build a story generation prompt using only the provided (filtered) evidence and findings. */
export function buildStoryPrompt(
  profile: ProfileConfig,
  audience: StoryAudience,
  items: ReadonlyArray<EvidenceItem>,
  findings: ReadonlyArray<Finding>,
  metricsSummary: string,
): string {
  const findingLines =
    findings.length > 0
      ? findings.map((f) => `[${f.id}] ${f.title}: ${f.summary}`).join('\n')
      : 'No findings yet.';
  const evidenceLines =
    items.length > 0
      ? items
          .map((item) => `[${item.id}] ${item.date ?? 'unknown-date'} | ${item.author} | ${item.source} | ${item.text}`)
          .join('\n')
      : 'No evidence items.';

  return [
    `Profile: ${profile.label} (${profile.id}).`,
    `Audience: ${audience.label}.`,
    `Instructions: ${audience.instructions}`,
    'Return a clear, honest story in markdown with a fitting title. Only state facts supported by the provided evidence and findings.',
    '',
    '<computed_facts>',
    metricsSummary,
    '</computed_facts>',
    '',
    '<findings>',
    findingLines,
    '</findings>',
    '',
    '<evidence>',
    evidenceLines,
    '</evidence>',
  ].join('\n');
}

/** Build an audit prompt to check a generated story for leaks of private items. */
export function buildAuditPrompt(
  storyMarkdown: string,
  privateItems: ReadonlyArray<Pick<EvidenceItem, 'id' | 'text'>>,
): string {
  const privateLines = privateItems
    .map((item) => `[${item.id}] ${item.text.slice(0, 120)}`)
    .join('\n');

  return [
    'Audit the story below against the list of private items.',
    'If any sentence in the story reveals, paraphrases, or leaks a private item, list the exact sentence and privateItemId in leaks and set passed to false.',
    'If no private items are leaked, return leaks: [] and passed: true.',
    '',
    '<private_items>',
    privateLines,
    '</private_items>',
    '',
    '<story>',
    storyMarkdown,
    '</story>',
  ].join('\n');
}

/** Build a prompt to check user claims against uploaded evidence. */
export function buildClaimsPrompt(
  claims: string[],
  items: ReadonlyArray<EvidenceItem>,
): string {
  const claimLines = claims.map((c, i) => `${i + 1}. ${c}`).join('\n');
  const evidenceLines = items
    .map((item) => `[${item.id}] ${item.date ?? 'unknown-date'} | ${item.author} | ${item.source} | ${item.text}`)
    .join('\n');

  return [
    'Check each claim below against the evidence. Do not invent support.',
    'For each claim, return status "supported" (3+ solid items), "weak" (1-2 items or partial), or "no_evidence" (0 items), exact evidenceIds, and a short note.',
    '',
    '<claims>',
    claimLines,
    '</claims>',
    '',
    '<evidence>',
    evidenceLines,
    '</evidence>',
  ].join('\n');
}
