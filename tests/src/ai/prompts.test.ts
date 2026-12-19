import { describe, expect, it } from 'vitest';
import { buildFindingsPrompt } from '../../../src/ai/prompts';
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
});
