import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { WrappedSlides } from '../../../src/components/stories/WrappedSlides';
import { CommandPalette, type Command } from '../../../src/components/ui/CommandPalette';
import type { EvidenceItem } from '../../../src/types';

describe('CommandPalette', () => {
  it('filters commands, runs the active one on Enter, and passes axe checks', async () => {
    const runA = vi.fn();
    const runB = vi.fn();
    const onClose = vi.fn();
    const commands: Command[] = [
      { id: 'a', label: 'Go to Findings', group: 'Navigate', run: runA },
      { id: 'b', label: 'Open Settings', group: 'Navigate', run: runB },
    ];
    const { container } = render(<CommandPalette open onClose={onClose} commands={commands} />);

    const input = screen.getByRole('combobox', { name: 'Search commands' });
    fireEvent.change(input, { target: { value: 'settings' } });
    expect(screen.queryByText('Go to Findings')).not.toBeInTheDocument();
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(runB).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalled();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});

describe('WrappedSlides', () => {
  const evidence: EvidenceItem[] = [
    { id: 'E1', source: 'log.csv', author: 'Sam', date: '2026-01-04', kind: 'csv', text: 'Felt stressed', isPrivate: false },
    { id: 'E2', source: 'log.csv', author: 'Priya', date: '2026-02-04', kind: 'csv', text: 'Shipped v2', isPrivate: false },
  ];

  it('steps through slides with the keyboard and closes on Escape', () => {
    const onClose = vi.fn();
    render(
      <WrappedSlides open onClose={onClose} evidence={evidence} findings={[]} profileLabel="Team" year="2026" />,
    );
    expect(screen.getByRole('dialog', { name: '2026 Year Wrapped' })).toBeInTheDocument();
    expect(screen.getByText(/Slide 1 of/)).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(screen.getByText(/Slide 2 of/)).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });
});
