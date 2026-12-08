import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate, type Location } from 'react-router-dom';
import { buttonStyles, Notice } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const inputCls =
  'w-full rounded-xl border border-line bg-surface p-3 text-base focus:border-link focus:outline-none aria-[invalid=true]:border-rose-500 sm:text-sm';

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const { user, enabled, signIn, signUp } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: Location } | null)?.from;
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentConfirmation, setSentConfirmation] = useState(false);
  const isSignup = mode === 'signup';

  if (user) return <Navigate to={from ?? '/'} replace />;

  const usernameError =
    isSignup && username && !/^[A-Za-z0-9_]{3,24}$/.test(username) ? '3–24 letters, numbers, or underscores.' : null;
  const passwordError = isSignup && password && password.length < 8 ? 'Use at least 8 characters.' : null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (usernameError || passwordError) return;
    setBusy(true);
    setError(null);
    try {
      if (isSignup) {
        const { needsConfirmation } = await signUp(email, username, password);
        if (needsConfirmation) return setSentConfirmation(true);
        toast(`Welcome, ${username}!`);
      } else {
        await signIn(email, password);
        toast('Welcome back!');
      }
      navigate(from ?? '/', { replace: true });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main id="main" className="mx-auto flex min-h-[calc(100dvh-3.5rem)] max-w-md flex-col justify-center p-4">
      <div className="rounded-3xl bg-surface p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold text-link">{isSignup ? 'Create your account' : 'Log in'}</h1>
        <p className="mt-1 text-sm text-muted">
          {isSignup ? 'Rate and review study spots around campus.' : 'Welcome back! Log in to write and manage reviews.'}
        </p>

        {!enabled && (
          <div className="mt-4">
            <Notice tone="error">Accounts aren’t configured yet: set the Supabase keys in client/.env.local (see README).</Notice>
          </div>
        )}

        {sentConfirmation ? (
          <div className="mt-6">
            <Notice>
              <p className="font-semibold">Check your email</p>
              <p className="mt-1">
                We sent a confirmation link to <strong>{email}</strong>. Click it, then come back and log in.
              </p>
            </Notice>
            <Link to="/login" state={location.state} className={`${buttonStyles.secondary} mt-4 w-full`}>
              Go to log in
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="email" className="mb-1 block text-sm font-semibold text-ink">
                Email
              </label>
              <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
            </div>
            {isSignup && (
              <div>
                <label htmlFor="username" className="mb-1 block text-sm font-semibold text-ink">
                  Username <span className="font-normal text-muted">(shown on your reviews)</span>
                </label>
                <input
                  id="username"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  aria-invalid={!!usernameError}
                  aria-describedby="username-hint"
                  className={inputCls}
                />
                <p id="username-hint" className={`mt-1 text-xs ${usernameError ? 'text-danger' : 'text-muted'}`}>
                  {usernameError ?? '3–24 letters, numbers, or underscores.'}
                </p>
              </div>
            )}
            <div>
              <div className="mb-1 flex items-baseline justify-between">
                <label htmlFor="password" className="block text-sm font-semibold text-ink">
                  Password
                </label>
                {!isSignup && (
                  <Link to="/forgot-password" state={{ email }} className="text-xs font-semibold text-link underline">
                    Forgot password?
                  </Link>
                )}
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={!!passwordError}
                  aria-describedby={isSignup ? 'password-hint' : undefined}
                  className={`${inputCls} pr-16`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded px-2 py-1 text-xs font-semibold text-link"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {isSignup && (
                <p id="password-hint" className={`mt-1 text-xs ${passwordError ? 'text-danger' : 'text-muted'}`}>
                  {passwordError ?? 'At least 8 characters.'}
                </p>
              )}
            </div>
            {error && (
              <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">
                {error}
              </p>
            )}
            <button type="submit" className={`${buttonStyles.primary} w-full`} disabled={busy || !enabled}>
              {busy ? 'Please wait…' : isSignup ? 'Create account' : 'Log in'}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-muted">
          {isSignup ? 'Already have an account? ' : 'New here? '}
          <Link to={isSignup ? '/login' : '/signup'} state={location.state} className="font-semibold text-link underline">
            {isSignup ? 'Log in' : 'Create an account'}
          </Link>
        </p>
      </div>
    </main>
  );
}
