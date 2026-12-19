import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { SettingsScreen } from '../../../src/components/settings';

describe('SettingsScreen', () => {
  it('updates key and model, resets to default, and passes axe checks', async () => {
    const onChange = vi.fn();
    const { container } = render(
      <SettingsScreen settings={{ apiKey: 'test-key', model: 'gemini-2.5-pro' }} onChange={onChange} />,
    );

    fireEvent.change(screen.getByLabelText('Gemini API Key (optional)'), {
      target: { value: 'new-key' },
    });
    expect(onChange).toHaveBeenCalledWith({ apiKey: 'new-key', model: 'gemini-2.5-pro' });

    fireEvent.change(screen.getByLabelText('Preferred Model'), {
      target: { value: 'gemini-2.5-flash-lite' },
    });
    expect(onChange).toHaveBeenCalledWith({ apiKey: 'test-key', model: 'gemini-2.5-flash-lite' });

    fireEvent.click(screen.getByRole('button', { name: 'Reset to default' }));
    expect(onChange).toHaveBeenCalledWith({ apiKey: '', model: '' });

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
