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
    <section aria-labelledby="auth-heading" className="grid items-center gap-10 py-4 lg:grid-cols-[1.1fr_1fr] lg:py-10">
      <div className="space-y-6">
        <p className="eyebrow">Evidence-backed year in review</p>
        <p className="text-4xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-5xl">
          Your year,{' '}
          <span className="bg-gradient-to-r from-brand-600 to-sky-500 bg-clip-text text-transparent">with receipts.</span>
        </p>
        <p className="max-w-lg text-base leading-relaxed text-slate-600">
          RetroScope reads your journals, calendars, retros and logs, finds what really happened, and shows the
          evidence behind every insight. It says when the evidence is thin, and it never shares what you mark private.
        </p>
        <ul className="grid max-w-lg gap-3 sm:grid-cols-3">
          {[
            ['Cited', 'Every finding links to its source rows'],
            ['Challengeable', 'Argue with any conclusion'],
            ['Private', 'Data stays in your browser'],
          ].map(([title, text]) => (
            <li key={title} className="card p-3">
              <p className="text-sm font-semibold text-slate-900">{title}</p>
              <p className="mt-0.5 text-xs text-slate-600">{text}</p>
            </li>
          ))}
        </ul>
      </div>
      <div className="card mx-auto w-full max-w-md space-y-5 p-6 sm:p-8">
      <div>
        <h2 id="auth-heading" tabIndex={-1} className="text-xl font-semibold tracking-tight text-slate-900">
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
            className="mt-1 input"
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
            className="mt-1 input"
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
          className="btn-brand w-full py-2.5"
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
          className="btn-secondary btn-sm"
        >
          Continue as Guest
        </button>
      </div>
      </div>
    </section>
  );
}
