import { describe, expect, it } from 'vitest';
import { buildAuditPrompt, buildStoryPrompt } from '../../../src/ai/storyPrompts';
import { filterPublicEvidence, filterPublicFindings } from '../../../src/privacy';
import { getProfile } from '../../../src/profiles';
import type { EvidenceItem, Finding } from '../../../src/types';

describe('buildStoryPrompt with filterPublic', () => {
  it('never includes private evidence or private finding text in the prompt', () => {
    const profile = getProfile('work');
    const audience = profile.storyAudiences.find((a) => a.id === 'linkedin')!;
    const evidence: EvidenceItem[] = [
      {
        id: 'E1',
        source: 'work.md',
        author: 'Me',
        date: '2026-03-01',
        kind: 'journal',
        text: 'Launched the billing dashboard.',
        isPrivate: false,
      },
      {
        id: 'E2',
        source: 'notes.md',
        author: 'Me',
        date: '2026-03-02',
        kind: 'journal',
        text: 'SECRET_SALARY_OR_THERAPY_NOTE',
        isPrivate: true,
      },
    ];
    const findings: Finding[] = [
      {
        id: 'F1',
        title: 'Public launch win',
        summary: 'Shipped billing dashboard.',
        type: 'pattern',
        evidenceIds: ['E1'],
        authors: ['Me'],
        confidence: 'thin',
        caveat: 'Only 1 item.',
        months: ['2026-03'],
        isPrivate: false,
      },
      {
        id: 'F2',
        title: 'SECRET_FINDING_TITLE',
        summary: 'Private burnout note.',
        type: 'blind_spot',
        evidenceIds: ['E2'],
        authors: ['Me'],
        confidence: 'thin',
        caveat: 'Only 1 item.',
        months: ['2026-03'],
        isPrivate: true,
      },
    ];

    const prompt = buildStoryPrompt(
      profile,
      audience,
      filterPublicEvidence(evidence),
      filterPublicFindings(findings),
      '2026-03 (Me): entries=1',
    );

    expect(prompt).toContain('Launched the billing dashboard.');
    expect(prompt).toContain('Public launch win');
    expect(prompt).not.toContain('SECRET_SALARY_OR_THERAPY_NOTE');
    expect(prompt).not.toContain('SECRET_FINDING_TITLE');

    const auditPrompt = buildAuditPrompt('I went to therapy.', [
      { id: 'E2', text: 'Started therapy in March.' },
    ]);
    expect(auditPrompt).toContain('[E2] Started therapy in March.');
    expect(auditPrompt).toContain('I went to therapy.');
  });
});
