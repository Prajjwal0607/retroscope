import { describe, expect, it } from 'vitest';
import { applyChallengeResult, countVotes, validateChallengeResult } from '../../../src/ai/challenge';
import { buildChallengePrompt } from '../../../src/ai/prompts';
import type { Finding } from '../../../src/types';

describe('challenge and voting helpers', () => {
  const evidence = [
    { id: 'E1', author: 'Alex' },
    { id: 'E2', author: 'Sam' },
    { id: 'E3', author: 'Alex' },
  ];

  const baseFinding: Finding = {
    id: 'F1',
    title: 'Original title',
    summary: 'Original summary',
    type: 'pattern',
    evidenceIds: ['E1', 'E2', 'E3'],
    authors: ['Alex', 'Sam'],
    confidence: 'high',
    caveat: '',
    months: ['2026-03'],
    isPrivate: false,
  };

  it('builds a two-role challenge prompt', () => {
    const prompt = buildChallengePrompt(
      baseFinding,
      [{ id: 'E1', source: 'retro.md', author: 'Alex', date: '2026-03-01', kind: 'retro', text: 'Smooth', isPrivate: false }],
      'I disagree because March was calm.',
      ['E1'],
    );
    expect(prompt).toContain('Analyst:');
    expect(prompt).toContain('Skeptic:');
    expect(prompt).toContain('I disagree because March was calm.');
    expect(prompt).toContain('[E1]');
  });

  it('validates evidence IDs on challenge result', () => {
    const cleaned = validateChallengeResult(
      {
        verdict: 'revised',
        analystArgument: 'Analyst view',
        skepticArgument: 'Skeptic view',
        revisedFinding: {
          ...baseFinding,
          evidenceIds: ['E1', 'E999'],
        },
        evidenceIds: ['E1', 'E999', 'E2'],
        reason: 'Dropped invalid IDs',
      },
      evidence,
    );

    expect(cleaned.evidenceIds).toEqual(['E1', 'E2']);
    expect(cleaned.revisedFinding.evidenceIds).toEqual(['E1']);
    expect(cleaned.revisedFinding.confidence).toBe('thin');
  });

  it('appends version history on revised and defended verdicts', () => {
    const revised = applyChallengeResult(
      baseFinding,
      {
        verdict: 'revised',
        analystArgument: 'A',
        skepticArgument: 'S',
        revisedFinding: {
          ...baseFinding,
          title: 'Revised title',
          summary: 'Revised summary',
        },
        evidenceIds: ['E1', 'E2', 'E3'],
        reason: 'Updated based on user note',
      },
      evidence,
      'Context was missing',
      '2026-04-01T00:00:00.000Z',
    );

    expect(revised.title).toBe('Revised title');
    expect(revised.history).toHaveLength(1);
    expect(revised.history?.[0]).toMatchObject({
      version: 1,
      verdict: 'revised',
      userReason: 'Context was missing',
    });
    expect(revised.history?.[0].finding.title).toBe('Original title');

    const defended = applyChallengeResult(
      revised,
      {
        verdict: 'defended',
        analystArgument: 'A2',
        skepticArgument: 'S2',
        revisedFinding: { ...baseFinding, title: 'Ignored' },
        evidenceIds: ['E1', 'E2', 'E3'],
        reason: 'Original evidence still holds',
      },
      evidence,
      'Still unsure',
      '2026-04-02T00:00:00.000Z',
    );

    expect(defended.title).toBe('Revised title');
    expect(defended.history).toHaveLength(2);
    expect(defended.history?.[1].verdict).toBe('defended');
  });

  it('counts agree and disagree votes per author', () => {
    expect(countVotes(undefined)).toEqual({ agree: 0, disagree: 0 });
    expect(countVotes({ Alex: 'agree', Sam: 'disagree', Pat: 'agree' })).toEqual({
      agree: 2,
      disagree: 1,
    });
  });
});
