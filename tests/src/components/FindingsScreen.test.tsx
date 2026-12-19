import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { FindingsScreen } from '../../../src/components/findings';
import type { EvidenceItem, Finding } from '../../../src/types';

describe('FindingsScreen', () => {
  const evidence: EvidenceItem[] = [
    {
      id: 'E1',
      source: 'journal.md',
      author: 'Me',
      date: '2026-02-10',
      kind: 'journal',
      text: 'Energy dropped after travel.',
      isPrivate: false,
    },
  ];
  const findings: Finding[] = [
    {
      id: 'F1',
      title: 'Travel drained energy',
      summary: 'Energy dipped in Feb.',
      type: 'pattern',
      evidenceIds: ['E1'],
      authors: ['Me'],
      confidence: 'thin',
      caveat: 'Only 1 item.',
      months: ['2026-02'],
      isPrivate: false,
    },
    {
      id: 'F2',
      title: 'Missed reading goal',
      summary: 'Stopped reading in March.',
      type: 'broken_promise',
      evidenceIds: ['E1'],
      authors: ['Me'],
      confidence: 'thin',
      caveat: 'Only 1 item.',
      months: ['2026-03'],
      isPrivate: false,
    },
  ];

  it('filters findings by type tabs and passes axe accessibility checks', async () => {
    const { container } = render(
      <FindingsScreen
        profile="personal"
        evidence={evidence}
        findings={findings}
        onFindingsChange={vi.fn()}
        onToggleEvidencePrivate={vi.fn()}
      />,
    );

    expect(screen.getByText('Travel drained energy')).toBeInTheDocument();
    expect(screen.getByText('Missed reading goal')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Broken promise' }));
    expect(screen.queryByText('Travel drained energy')).not.toBeInTheDocument();
    expect(screen.getByText('Missed reading goal')).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
