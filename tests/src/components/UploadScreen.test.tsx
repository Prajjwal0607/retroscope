import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { UploadScreen } from '../../../src/components/upload';
import type { EvidenceItem, ProfileId, UploadedFile } from '../../../src/types';

describe('UploadScreen', () => {
  it('renders profile picker, drop zone, and private review list with no axe violations', async () => {
    const onProfileChange = vi.fn<(p: ProfileId) => void>();
    const onDataChange = vi.fn();
    const onPrefillRoles = vi.fn();
    const files: UploadedFile[] = [{ name: 'journal.md', author: 'Me', kind: 'journal' }];
    const evidence: EvidenceItem[] = [
      {
        id: 'E1',
        source: 'journal.md',
        author: 'Me',
        date: '2026-02-01',
        kind: 'journal',
        text: 'Started therapy and felt better.',
        isPrivate: true,
      },
    ];

    const { container } = render(
      <UploadScreen
        profile="personal"
        onProfileChange={onProfileChange}
        files={files}
        contents={['2026-02-01\nStarted therapy and felt better.']}
        evidence={evidence}
        onDataChange={onDataChange}
        onPrefillRoles={onPrefillRoles}
      />,
    );

    fireEvent.click(screen.getByRole('radio', { name: /Work/i }));
    expect(onProfileChange).toHaveBeenCalledWith('work');

    fireEvent.click(screen.getByRole('button', { name: 'Review private items' }));
    const checkbox = screen.getByRole('checkbox', { name: 'Private' });
    expect(checkbox).toBeChecked();
    fireEvent.click(checkbox);
    expect(onDataChange).toHaveBeenCalled();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
