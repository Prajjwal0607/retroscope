import { describe, expect, it } from 'vitest';
import { buildPlanPrompt } from '../../../src/ai/prompts';
import { getProfile } from '../../../src/profiles';
import type { Finding, PromiseItem } from '../../../src/types';

describe('buildPlanPrompt', () => {
  it('includes last year goals, findings, promises, and computed facts', () => {
    const findings: Finding[] = [
      {
        id: 'F1',
        title: 'Overload in Q3',
        summary: 'Too many late meetings.',
        type: 'pattern',
        evidenceIds: ['E1'],
        authors: ['Me'],
        confidence: 'thin',
        caveat: 'Only 1 item.',
        months: ['2026-07'],
        isPrivate: false,
      },
    ];
    const promises: PromiseItem[] = [
      {
        id: 'P1',
        evidenceId: 'E1',
        author: 'Me',
        date: '2026-01-05',
        text: 'I will block Friday afternoons.',
        status: 'broken',
        laterEvidenceIds: ['E2'],
      },
    ];

    const prompt = buildPlanPrompt(
      getProfile('work'),
      ['Ship v2 by Q2', 'Keep Fridays clear'],
      findings,
      promises,
      '2026-07 (Me): meetingHours=40',
    );

    expect(prompt).toContain('Ship v2 by Q2');
    expect(prompt).toContain('Keep Fridays clear');
    expect(prompt).toContain('[F1]');
    expect(prompt).toContain('I will block Friday afternoons.');
    expect(prompt).toContain('2026-07 (Me): meetingHours=40');
  });
});
