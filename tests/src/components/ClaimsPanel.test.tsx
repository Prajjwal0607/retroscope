import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { ClaimsPanel } from '../../../src/components/findings/ClaimsPanel';
import type { EvidenceItem } from '../../../src/types';

describe('ClaimsPanel', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('checks claims via AI and passes axe accessibility checks', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          text: JSON.stringify({
            claims: [
              { claim: 'Led Q2 migration', status: 'supported', evidenceIds: ['E1'], note: 'One item only' },
            ],
          }),
          model: 'gemini-2.5-flash',
        }),
      }),
    );

    const evidence: EvidenceItem[] = [
      { id: 'E1', source: 'work.md', author: 'Me', date: '2026-04-01', kind: 'journal', text: 'Migrated DB', isPrivate: false },
    ];
    const onResultsChange = vi.fn();

    const { container } = render(
      <ClaimsPanel
        evidence={evidence}
        claimsDraft="Led Q2 migration"
        onClaimsDraftChange={vi.fn()}
        results={[{ claim: 'Led Q2 migration', status: 'weak', evidenceIds: ['E1'], note: 'One item only' }]}
        onResultsChange={onResultsChange}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Check claims' }));
    await waitFor(() => expect(onResultsChange).toHaveBeenCalled());
    expect(screen.getByText('Weak evidence')).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
