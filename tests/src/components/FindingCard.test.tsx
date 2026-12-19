import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FindingCard } from '../../../src/components/findings';
import type { EvidenceItem, Finding } from '../../../src/types';

describe('FindingCard', () => {
  it('renders thin caveat, EvidenceDrawer, ChallengeForm, history, and team votes', () => {
    const evidence: EvidenceItem = {
      id: 'E1',
      source: 'notes.md',
      author: 'Alex',
      date: '2026-05-01',
      kind: 'journal',
      text: 'Felt exhausted after back-to-back calls.',
      isPrivate: false,
    };
    const finding: Finding = {
      id: 'F1',
      title: 'Meeting fatigue in May',
      summary: 'High call load.',
      type: 'pattern',
      evidenceIds: ['E1'],
      authors: ['Alex'],
      confidence: 'thin',
      caveat: 'Only 1 item found.',
      months: ['2026-05'],
      isPrivate: false,
      history: [
        {
          version: 1,
          finding: {
            title: 'Old title',
            summary: 'Old summary',
            type: 'pattern',
            evidenceIds: ['E1'],
            authors: ['Alex'],
            confidence: 'thin',
            caveat: 'Only 1 item.',
            months: ['2026-05'],
          },
          verdict: 'revised',
          reason: 'Clarified scope.',
          userReason: 'Was only May',
          at: '2026-06-01T00:00:00.000Z',
        },
      ],
      votes: { Alex: 'agree' },
    };

    const onVote = vi.fn();

    render(
      <FindingCard
        finding={finding}
        evidenceById={new Map([[evidence.id, evidence]])}
        teamAuthors={['Alex', 'Sam']}
        isTeam
        onToggleFindingPrivate={vi.fn()}
        onToggleEvidencePrivate={vi.fn()}
        onChallengeSubmit={vi.fn().mockResolvedValue(undefined)}
        onVote={onVote}
      />,
    );

    expect(screen.getByText('Confidence: Thin')).toBeInTheDocument();
    expect(screen.getByText('v2 – revised')).toBeInTheDocument();
    expect(screen.getByText(/Caveat: Only 1 item found\./)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Show evidence/ }));
    expect(screen.getByText(/Felt exhausted after back-to-back calls\./)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Show history/ }));
    expect(screen.getByText(/Previous title: Old title/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Challenge' }));
    expect(screen.getByLabelText('Why do you disagree?')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Disagree (0)' }));
    expect(onVote).toHaveBeenCalledWith('F1', 'Alex', 'disagree');
  });
});
