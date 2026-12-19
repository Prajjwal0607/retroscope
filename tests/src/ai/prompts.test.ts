import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildFindingsPrompt } from '../../../src/ai/prompts';
import { MAX_FINDINGS_PROMPT_CHARS } from '../../../src/config';
import { parseFiles } from '../../../src/parsers';
import { getProfile } from '../../../src/profiles';
import type { EvidenceItem } from '../../../src/types';

describe('buildFindingsPrompt', () => {
  it('includes every evidence ID (even private), computed facts, and team disagreement rule', () => {
    const items: EvidenceItem[] = [
      {
        id: 'E1',
        source: 'retro.md',
        author: 'Alex',
        date: '2026-03-04',
        kind: 'retro',
        text: 'Deploys were smooth.',
        isPrivate: false,
      },
      {
        id: 'E2',
        source: 'retro.md',
        author: 'Sam',
        date: null,
        kind: 'retro',
        text: 'Deploys caused anxiety and late nights.',
        isPrivate: true,
      },
    ];

    const prompt = buildFindingsPrompt(getProfile('team'), items, '2026-03 (Alex): entries=1');
    expect(prompt).toContain('<computed_facts>');
    expect(prompt).toContain('2026-03 (Alex): entries=1');
    expect(prompt).toContain('[E1] 2026-03-04 | Alex | retro.md | Deploys were smooth.');
    expect(prompt).toContain('[E2] unknown-date | Sam | retro.md | Deploys caused anxiety and late nights.');
    expect(prompt).toContain('disagreement');
  });

  it('keeps prompt under 60,000 chars with the 360-row team sample using rollups', () => {
    const csvPath = path.resolve(process.cwd(), 'public/samples/team/team-year-2026-incidents-and-logs.csv');
    const csvContent = fs.readFileSync(csvPath, 'utf8');
    const parsed = parseFiles(
      [{ name: 'team-year-2026-incidents-and-logs.csv', author: 'Team', kind: 'csv' }],
      [csvContent],
    );

    const prompt = buildFindingsPrompt(getProfile('team'), parsed.items, '2026-01..12');
    expect(prompt.length).toBeLessThan(MAX_FINDINGS_PROMPT_CHARS);
    expect(prompt).toContain('30 rows');
  });
});
