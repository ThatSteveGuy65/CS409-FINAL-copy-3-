import type { Session, User } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { supabase } from '../lib/supabase';

interface AuthState {
  /** False until the stored session has been checked (avoid flashing "Log in"). */
  ready: boolean;
  /** False when Supabase env vars are missing (browse-only mode). */
  enabled: boolean;
  user: User | null;
  username: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, username: string, password: string) => Promise<{ needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  /** Email a password-reset link that opens /reset-password. */
  sendPasswordReset: (email: string) => Promise<void>;
  /** Set a new password for the signed-in (or just-recovered) user. */
  updatePassword: (password: string) => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

function friendly(message: string) {
  if (/invalid login credentials/i.test(message)) return 'That email and password don’t match. Try again.';
  if (/email not confirmed/i.test(message)) return 'Please confirm your email first — check your inbox.';
  if (/already registered/i.test(message)) return 'An account with that email already exists. Try logging in.';
  if (/same.*password|different from the old/i.test(message)) return 'Choose a password you haven’t used before.';
  if (/rate limit|security purposes/i.test(message)) return 'Too many requests. Wait a minute and try again.';
  if (/profiles_username_key|duplicate key/i.test(message)) return 'That username is taken. Pick another.';
  return message;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!supabase);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const value = useMemo<AuthState>(() => {
    const need = () => {
      if (!supabase) throw new Error('Accounts are not set up yet (missing Supabase keys).');
      return supabase;
    };
    const user = session?.user ?? null;
    return {
      ready,
      enabled: !!supabase,
      user,
      username: (user?.user_metadata?.username as string | undefined) ?? user?.email?.split('@')[0] ?? null,
      async signIn(email, password) {
        const { error } = await need().auth.signInWithPassword({ email, password });
        if (error) throw new Error(friendly(error.message));
      },
      async signUp(email, username, password) {
        const { data, error } = await need().auth.signUp({ email, password, options: { data: { username } } });
        if (error) throw new Error(friendly(error.message));
        return { needsConfirmation: !data.session };
      },
      async signOut() {
        await need().auth.signOut();
      },
      async sendPasswordReset(email) {
        const { error } = await need().auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw new Error(friendly(error.message));
      },
      async updatePassword(password) {
        const { error } = await need().auth.updateUser({ password });
        if (error) throw new Error(friendly(error.message));
      },
    };
  }, [session, ready]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
