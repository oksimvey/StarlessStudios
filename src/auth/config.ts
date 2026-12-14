// Only publishable (or legacy anon) keys belong in this public client config.
export const authConfig = {
  url: import.meta.env.VITE_SUPABASE_URL || '',
  publishableKey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '',
};
