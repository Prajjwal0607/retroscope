import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { AuthScreen } from '../../../src/components/auth';

describe('AuthScreen', () => {
  it('toggles between sign-in and create-account, supports guest, and passes axe checks', async () => {
    const onAuthenticated = vi.fn();
    const { container } = render(<AuthScreen onAuthenticated={onAuthenticated} />);

    expect(screen.getByLabelText('User ID')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Enter both user ID and password.'));

    fireEvent.click(screen.getByRole('button', { name: 'Need an account? Create one' }));
    expect(screen.getByRole('heading', { name: 'Create a RetroScope account' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Continue as Guest' }));
    expect(onAuthenticated).toHaveBeenCalledWith({ userId: 'guest' });

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
