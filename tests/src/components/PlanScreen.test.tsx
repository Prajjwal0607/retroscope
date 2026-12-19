import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import type { SchemaOutputMap } from '../../../shared/schemas';
import { PlanScreen } from '../../../src/components/plan';
import type { EvidenceItem } from '../../../src/types';

describe('PlanScreen', () => {
  it('renders goals textarea, Promise Tracker, PlanResults, and passes axe checks', async () => {
    const evidence: EvidenceItem[] = [
      {
        id: 'E1',
        source: 'journal.md',
        author: 'Me',
        date: '2026-01-05',
        kind: 'journal',
        text: 'I will protect sleep.',
        isPrivate: false,
      },
    ];
    const plan: SchemaOutputMap['plan'] = {
      goalAudit: [{ goal: 'Protect sleep', status: 'drifted', evidenceIds: ['E1'], note: 'Slipped in Q3' }],
      goals: [
        {
          title: 'Cap late meetings',
          why: 'Reduce burnout',
          findingIds: ['F1'],
          quarter: 'Q1',
          firstStep: 'Block evenings after 18:00',
          sizeNote: 'Fits 12h/week capacity',
        },
      ],
      earlyWarnings: [{ signal: 'More than 2 late events/month', evidenceIds: ['E1'] }],
      premortem: [{ risk: 'Q3 crunch', evidenceIds: ['E1'], prevention: 'Freeze scope early' }],
    };

    const { container } = render(
      <PlanScreen
        profile="personal"
        evidence={evidence}
        findings={[]}
        goalsDraft="Protect sleep"
        onGoalsDraftChange={vi.fn()}
        plan={plan}
        onPlanChange={vi.fn()}
      />,
    );

    expect(screen.getByLabelText("Last year's goals (one per line)")).toHaveValue('Protect sleep');
    expect(screen.getByText('Promise Tracker (1)')).toBeInTheDocument();
    expect(screen.getByText('Goal Audit')).toBeInTheDocument();
    expect(screen.getByText('Cap late meetings')).toBeInTheDocument();
    expect(screen.getByText('Early Warnings')).toBeInTheDocument();
    expect(screen.getByText('Pre-mortem Risks')).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
