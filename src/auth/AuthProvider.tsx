import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { oauthRedirect, supabase } from './client';

type Provider = 'github' | 'google';
type AuthState = {
  session: Session | null;
  loading: boolean;
  configured: boolean;
  callbackError: string;
  signIn: (provider: Provider) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [callbackError, setCallbackError] = useState(() => {
    const query = new URLSearchParams(window.location.search);
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    return query.get('error_description') || fragment.get('error_description') || '';
  });

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let active = true;
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, next) => {
      if (active) setSession(next);
    });
    void client.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      setSession(data.session);
      if (error) setCallbackError(error.message);
      setLoading(false);
      const url = new URL(window.location.href);
      if (url.searchParams.has('auth')) {
        url.searchParams.delete('auth');
        url.searchParams.delete('code');
        url.searchParams.delete('error');
        url.searchParams.delete('error_code');
        url.searchParams.delete('error_description');
        url.hash = data.session ? '/account' : '/login';
        window.history.replaceState(null, '', url);
        window.dispatchEvent(new HashChangeEvent('hashchange'));
      }
    }).catch(() => {
      if (active) {
        setCallbackError('Unable to restore your session. Please try again.');
        setLoading(false);
      }
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  async function signIn(provider: Provider) {
    if (!supabase) throw new Error('Account service is not configured yet.');
    setCallbackError('');
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: oauthRedirect() },
    });
    if (error) throw error;
  }

  async function signOut() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setSession(null);
    window.location.href = import.meta.env.BASE_URL + '#/login';
  }

  return <AuthContext.Provider value={{ session, loading, configured: Boolean(supabase), callbackError, signIn, signOut }}>
    {children}
  </AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('AuthProvider is missing');
  return context;
}
