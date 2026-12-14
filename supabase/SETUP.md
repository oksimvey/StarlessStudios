# Starless Studios accounts

The existing GitHub Pages catalog and documentation remain public. Login and signup use the same social OAuth flow; a first successful sign-in creates a Supabase Auth user. The account page initializes and persists the user's own profile.

## Backend setup
1. Create a dedicated Supabase project for Starless Studios (do not reuse another app's database).
2. Run schema.sql in the SQL editor. The profiles table has explicit grants and per-user RLS.
3. Under Auth URL configuration set Site URL to https://oksimvey.github.io/StarlessStudios/ and allow exactly https://oksimvey.github.io/StarlessStudios/?auth=1 plus http://localhost:5173/StarlessStudios/?auth=1 for local development.
4. Create a GitHub OAuth application and Google OAuth Web application. Both use the callback URL shown in the Supabase provider settings. Add their client IDs and secrets directly to Supabase Auth provider settings. Do not commit secrets.
5. Set the public project URL and publishable key in src/auth/config.ts as fallback values, or pass VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY at build time. For local development copy .env.example to .env.local.
6. Build with npm ci and npm run build. Verify both providers, refresh/session persistence, sign out, profile update, and isolation using two different accounts. Verify the public catalog and project wiki URLs remain accessible without authentication.

Provider setup guides:
- https://supabase.com/docs/guides/auth/social-sign-in/auth-github
- https://supabase.com/docs/guides/auth/social-sign-in/auth-google
- https://supabase.com/docs/guides/auth/redirect-urls
