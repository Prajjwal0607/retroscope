import { describe, expect, it } from 'vitest';
import { buildClaimsPrompt, validateClaims } from '../../../src/ai';

describe('validateClaims', () => {
  const evidence = [{ id: 'E1' }, { id: 'E2' }, { id: 'E3' }];

  it('strips unknown IDs, forces no_evidence at 0, and downgrades supported to weak under 3', () => {
    const validated = validateClaims(
      [
        { claim: 'Claim A', status: 'supported', evidenceIds: ['E99'], note: 'Missing' },
        { claim: 'Claim B', status: 'supported', evidenceIds: ['E1', 'E2', 'E99'], note: 'Partial' },
        { claim: 'Claim C', status: 'supported', evidenceIds: ['E1', 'E2', 'E3'], note: 'Solid' },
      ],
      evidence,
    );

    expect(validated[0]).toMatchObject({ evidenceIds: [], status: 'no_evidence' });
    expect(validated[1]).toMatchObject({ evidenceIds: ['E1', 'E2'], status: 'weak' });
    expect(validated[2]).toMatchObject({ evidenceIds: ['E1', 'E2', 'E3'], status: 'supported' });
  });

  it('builds claims prompt with claims and evidence lines', () => {
    const prompt = buildClaimsPrompt(
      ['Led migration'],
      [{ id: 'E1', source: 'work.md', author: 'Me', date: '2026-04-01', kind: 'journal', text: 'Shipped v2', isPrivate: false }],
    );
    expect(prompt).toContain('Led migration');
    expect(prompt).toContain('[E1] 2026-04-01 | Me | work.md | Shipped v2');
  });
});
