import { describe, expect, it } from 'vitest';
import type { ValidatedFinding } from '../../../shared/schemas';
import { extractCitations, validateFindings } from '../../../src/ai/validate';

describe('validateFindings', () => {
  const evidence = [
    { id: 'E1', author: 'Me' },
    { id: 'E2', author: 'Alex' },
    { id: 'E3', author: 'Me' },
  ];

  it('removes unknown IDs, drops empty findings, enforces thin rule, and recomputes authors', () => {
    const input: ValidatedFinding[] = [
      {
        id: 'F1',
        title: 'Ghost finding',
        summary: 'No real evidence',
        type: 'pattern',
        evidenceIds: ['E999'],
        authors: ['Nobody'],
        confidence: 'high',
        caveat: '',
        months: ['2026-01'],
      },
      {
        id: 'F2',
        title: 'Two items only',
        summary: 'Supported by E1 and E2',
        type: 'blind_spot',
        evidenceIds: ['E1', 'E99', 'E2'],
        authors: ['WrongAuthor'],
        confidence: 'high',
        caveat: '',
        months: ['2026-02'],
      },
      {
        id: 'F3',
        title: 'Three items',
        summary: 'Strong support',
        type: 'pattern',
        evidenceIds: ['E1', 'E2', 'E3'],
        authors: [],
        confidence: 'high',
        caveat: '',
        months: ['2026-03'],
      },
    ];

    const result = validateFindings(input, evidence);
    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({
      id: 'F2',
      evidenceIds: ['E1', 'E2'],
      authors: ['Me', 'Alex'],
      confidence: 'thin',
    });
    expect(result[0].caveat).toContain('Thin evidence');
    expect(result[1]).toMatchObject({
      id: 'F3',
      confidence: 'high',
      authors: ['Me', 'Alex'],
    });
  });

  it('accepts monthly rollup IDs', () => {
    const result = validateFindings(
      [
        {
          id: 'F-R',
          title: 'Monthly spike',
          summary: 'March incidents',
          type: 'pattern',
          evidenceIds: ['E10', 'E11', 'E12'],
          authors: [],
          confidence: 'medium',
          caveat: '',
          months: ['2026-03'],
        },
      ],
      [
        { id: 'E10', author: 'Alex' },
        { id: 'E11', author: 'Sam' },
        { id: 'E12', author: 'Priya' },
      ],
    );
    expect(result).toHaveLength(1);
    expect(result[0].evidenceIds).toEqual(['E10', 'E11', 'E12']);
  });
});

describe('extractCitations', () => {
  it('extracts unique [E12]-style IDs in order', () => {
    const text = 'March was heavy [E12] due to outages [E3, E12] and late calls [E7].';
    expect(extractCitations(text)).toEqual(['E12', 'E3', 'E7']);
  });
});
