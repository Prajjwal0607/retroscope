import { useId, useState } from 'react';
import { loginUser, registerUser, type AuthSession } from '../../storage';

interface AuthScreenProps {
  onAuthenticated: (session: AuthSession) => void;
}

/** Accessible ID + password sign-in and account creation screen. */
export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const userIdInputId = useId();
  const passwordInputId = useId();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const session =
        mode === 'login'
          ? await loginUser(userId, password)
          : await registerUser(userId, password);
      onAuthenticated(session);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section aria-labelledby="auth-heading" className="mx-auto max-w-md space-y-5 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <div>
        <h2 id="auth-heading" tabIndex={-1} className="text-xl font-semibold text-slate-900">
          {mode === 'login' ? 'Sign in to RetroScope' : 'Create a RetroScope account'}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Credentials are hashed and stored locally in your browser&apos;s IndexedDB.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor={userIdInputId} className="block text-sm font-medium text-slate-900">
            User ID
          </label>
          <input
            id={userIdInputId}
            type="text"
            autoComplete="username"
            value={userId}
            onChange={(event) => setUserId(event.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />
        </div>

        <div>
          <label htmlFor={passwordInputId} className="block text-sm font-medium text-slate-900">
            Password
          </label>
          <input
            id={passwordInputId}
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900"
          />
        </div>

        {error && (
          <p role="alert" className="rounded border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-900">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {loading ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
        </button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 text-xs">
        <button
          type="button"
          onClick={() => {
            setMode((prev) => (prev === 'login' ? 'register' : 'login'));
            setError(null);
          }}
          className="font-medium text-slate-700 underline hover:text-slate-900"
        >
          {mode === 'login' ? 'Need an account? Create one' : 'Already have an account? Sign in'}
        </button>
        <button
          type="button"
          onClick={() => onAuthenticated({ userId: 'guest' })}
          className="font-medium text-slate-700 hover:text-slate-900"
        >
          Continue as Guest
        </button>
      </div>
    </section>
  );
}
