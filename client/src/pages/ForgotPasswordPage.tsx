import { useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { buttonStyles, Notice } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { inputCls } from './AuthPage';

export function ForgotPasswordPage() {
  const { enabled, sendPasswordReset } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState((location.state as { email?: string } | null)?.email ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Enter the email you signed up with.');
    setBusy(true);
    setError(null);
    try {
      await sendPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main id="main" className="mx-auto flex min-h-[calc(100dvh-3.5rem)] max-w-md flex-col justify-center p-4">
      <div className="rounded-3xl bg-surface p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold text-link">Reset your password</h1>
        <p className="mt-1 text-sm text-muted">We’ll email you a link to choose a new one.</p>

        {sent ? (
          <div className="mt-6">
            <Notice>
              <p className="font-semibold">Check your email</p>
              <p className="mt-1">
                If an account exists for <strong>{email}</strong>, a reset link is on its way. It expires in an hour.
              </p>
            </Notice>
            <button type="button" className={`${buttonStyles.secondary} mt-4 w-full`} onClick={() => setSent(false)}>
              Didn’t get it? Send again
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="email" className="mb-1 block text-sm font-semibold text-ink">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputCls}
              />
            </div>
            {error && (
              <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">
                {error}
              </p>
            )}
            <button type="submit" className={`${buttonStyles.primary} w-full`} disabled={busy || !enabled}>
              {busy ? 'Sending…' : 'Send reset link'}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-muted">
          Remembered it?{' '}
          <Link to="/login" className="font-semibold text-link underline">
            Back to log in
          </Link>
        </p>
      </div>
    </main>
  );
}
