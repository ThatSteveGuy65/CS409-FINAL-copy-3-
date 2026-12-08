import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { buttonStyles, Notice, Spinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { inputCls } from './AuthPage';

/**
 * Landing page for the emailed reset link. Supabase reads the token from the URL
 * and signs the user in with a short-lived recovery session, so `user` is set here.
 */
export function ResetPasswordPage() {
  const { ready, user, updatePassword } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Supabase puts ?error_description=... in the hash when the link is expired or already used.
  const linkError = new URLSearchParams(window.location.hash.slice(1)).get('error_description');

  const passwordError = password && password.length < 8 ? 'Use at least 8 characters.' : null;
  const confirmError = confirm && confirm !== password ? 'Passwords don’t match.' : null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!password || passwordError || confirmError || confirm !== password) return;
    setBusy(true);
    setError(null);
    try {
      await updatePassword(password);
      toast('Password updated. You’re logged in.');
      navigate('/', { replace: true });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return <Spinner label="Checking your link" />;

  return (
    <main id="main" className="mx-auto flex min-h-[calc(100dvh-3.5rem)] max-w-md flex-col justify-center p-4">
      <div className="rounded-3xl bg-surface p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold text-link">Choose a new password</h1>

        {!user ? (
          <div className="mt-6">
            <Notice tone="error">
              {linkError ? `${linkError}.` : 'This reset link is invalid or has expired.'} Request a new one to continue.
            </Notice>
            <Link to="/forgot-password" className={`${buttonStyles.primary} mt-4 w-full`}>
              Send a new link
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <p className="text-sm text-muted">
              For <strong>{user.email}</strong>
            </p>
            <div>
              <label htmlFor="new-password" className="mb-1 block text-sm font-semibold text-ink">
                New password
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  type={show ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={!!passwordError}
                  aria-describedby="new-password-hint"
                  className={`${inputCls} pr-16`}
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded px-2 py-1 text-xs font-semibold text-link"
                  aria-label={show ? 'Hide password' : 'Show password'}
                >
                  {show ? 'Hide' : 'Show'}
                </button>
              </div>
              <p id="new-password-hint" className={`mt-1 text-xs ${passwordError ? 'text-danger' : 'text-muted'}`}>
                {passwordError ?? 'At least 8 characters.'}
              </p>
            </div>
            <div>
              <label htmlFor="confirm-password" className="mb-1 block text-sm font-semibold text-ink">
                Confirm new password
              </label>
              <input
                id="confirm-password"
                type={show ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                aria-invalid={!!confirmError}
                aria-describedby="confirm-hint"
                className={inputCls}
              />
              {confirmError && (
                <p id="confirm-hint" className="mt-1 text-xs text-danger">
                  {confirmError}
                </p>
              )}
            </div>
            {error && (
              <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">
                {error}
              </p>
            )}
            <button type="submit" className={`${buttonStyles.primary} w-full`} disabled={busy}>
              {busy ? 'Saving…' : 'Update password'}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
