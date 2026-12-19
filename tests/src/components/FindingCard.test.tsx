import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FindingCard } from '../../../src/components/findings';
import type { EvidenceItem, Finding } from '../../../src/types';

describe('FindingCard', () => {
  it('renders thin caveat and toggles EvidenceDrawer', () => {
    const evidence: EvidenceItem = {
      id: 'E1',
      source: 'notes.md',
      author: 'Me',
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
      authors: ['Me'],
      confidence: 'thin',
      caveat: 'Only 1 item found.',
      months: ['2026-05'],
      isPrivate: false,
    };

    const onToggleFindingPrivate = vi.fn();
    const onToggleEvidencePrivate = vi.fn();
    const onChallenge = vi.fn();

    render(
      <FindingCard
        finding={finding}
        evidenceById={new Map([[evidence.id, evidence]])}
        onToggleFindingPrivate={onToggleFindingPrivate}
        onToggleEvidencePrivate={onToggleEvidencePrivate}
        onChallenge={onChallenge}
      />,
    );

    expect(screen.getByText('Confidence: Thin')).toBeInTheDocument();
    expect(screen.getByText(/Caveat: Only 1 item found\./)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Show evidence/ }));
    expect(screen.getByText(/Felt exhausted after back-to-back calls\./)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Challenge' }));
    expect(onChallenge).toHaveBeenCalledWith(finding);
  });
});
