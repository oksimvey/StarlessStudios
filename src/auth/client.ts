import { createClient } from '@supabase/supabase-js';
import { authConfig } from './config';

export const supabase = authConfig.url && authConfig.publishableKey
  ? createClient(authConfig.url, authConfig.publishableKey, {
      auth: {
        flowType: 'pkce',
        detectSessionInUrl: true,
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;

export function oauthRedirect() {
  const url = new URL(import.meta.env.BASE_URL, window.location.origin);
  url.searchParams.set('auth', '1');
  return url.toString();
}
