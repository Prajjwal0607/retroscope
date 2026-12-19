import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { StoriesScreen, type StoryResult } from '../../../src/components/stories';

describe('StoriesScreen', () => {
  it('renders audience picker, story preview, export buttons, and passes axe checks', async () => {
    const story: StoryResult = {
      title: '2026 in Review',
      markdown: '## Highlights\n- Shipped RetroScope safely.',
      audienceId: 'linkedin',
      privacyStatus: 'Privacy check passed',
    };

    const { container } = render(
      <StoriesScreen
        profile="work"
        evidence={[]}
        findings={[]}
        story={story}
        onStoryChange={vi.fn()}
      />,
    );

    expect(screen.getByLabelText('Audience')).toBeInTheDocument();
    expect(screen.getByText('Privacy check passed')).toBeInTheDocument();
    expect(screen.getByText('2026 in Review')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Download .md' })).toBeInTheDocument();

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
