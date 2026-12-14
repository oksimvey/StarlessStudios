import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { loadProfile, saveProfile } from '../auth/profile';
import StudioMark from './StudioMark';

function GoogleIcon() {
  return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2.1H12v4h5.4a4.6 4.6 0 0 1-2 3v2.6h3.3c1.9-1.8 2.9-4.4 2.9-7.5Z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.7-2.4l-3.3-2.6c-.9.6-2.1 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3v2.7A10 10 0 0 0 12 22Z"/><path fill="#FBBC05" d="M6.4 13.9a6 6 0 0 1 0-3.8V7.4H3a10 10 0 0 0 0 9.2l3.4-2.7Z"/><path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A9.7 9.7 0 0 0 12 2a10 10 0 0 0-9 5.4l3.4 2.7C7.2 7.8 9.4 6 12 6Z"/></svg>;
}
function GitHubIcon() {
  return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .9a11.1 11.1 0 0 0-3.5 21.6c.6.1.8-.2.8-.5v-2c-3.4.7-4.1-1.5-4.1-1.5-.6-1.4-1.4-1.8-1.4-1.8-1.1-.8.1-.8.1-.8 1.2.1 1.8 1.2 1.8 1.2 1.1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.7-.3-5.5-1.4-5.5-6a4.7 4.7 0 0 1 1.3-3.3c-.1-.3-.6-1.6.2-3.3 0 0 1-.3 3.4 1.3a11.6 11.6 0 0 1 6.2 0c2.4-1.6 3.4-1.3 3.4-1.3.8 1.7.3 3 .2 3.3a4.7 4.7 0 0 1 1.3 3.3c0 4.7-2.9 5.7-5.6 6 .4.4.8 1.1.8 2.2V22c0 .3.2.6.8.5A11.1 11.1 0 0 0 12 .9Z"/></svg>;
}

function messageOf(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

export default function AccountPage({ mode }: { mode: 'login' | 'signup' | 'account' }) {
  const auth = useAuth();
  const user = auth.session?.user;
  const userId = user?.id;
  const suggested = String(user?.user_metadata.full_name || user?.user_metadata.user_name || user?.email?.split('@')[0] || '').slice(0, 80);
  const [name, setName] = useState('');
  const [profileLoading, setProfileLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!userId) return;
    let active = true;
    setProfileLoading(true);
    setError('');
    setNotice('');
    void loadProfile(userId).then(async (profile) => {
      if (!active) return;
      if (!profile) {
        await saveProfile(userId, suggested);
        if (!active) return;
      }
      setName(profile?.display_name ?? suggested);
    }).catch((err: unknown) => {
      if (active) setError(messageOf(err));
    }).finally(() => { if (active) setProfileLoading(false); });
    return () => { active = false; };
  }, [userId, suggested]);

  async function login(provider: 'google' | 'github') {
    setBusy(true);
    setError('');
    try { await auth.signIn(provider); }
    catch (err) { setError(messageOf(err)); setBusy(false); }
  }

  async function update(event: FormEvent) {
    event.preventDefault();
    if (!userId) return;
    setBusy(true); setError(''); setNotice('');
    try { await saveProfile(userId, name.trim()); setNotice('Profile saved.'); }
    catch (err) { setError(messageOf(err)); }
    finally { setBusy(false); }
  }

  async function logout() {
    setBusy(true); setError('');
    try { await auth.signOut(); }
    catch (err) { setError(messageOf(err)); setBusy(false); }
  }

  const signup = mode === 'signup';
  return <section className="account-screen">
    <div className="account-panel">
      <a className="account-brand" href={import.meta.env.BASE_URL}><StudioMark /> STARLESS STUDIOS</a>
      {auth.loading ? <p role="status">Restoring your session…</p> : user ? <>
        <p className="account-kicker">YOUR ACCOUNT</p>
        <h1>Welcome back.</h1>
        <p className="account-subtitle">Manage your Starless Studios profile.</p>
        <form onSubmit={update} className="account-form">
          <label htmlFor="account-email">Email</label>
          <input id="account-email" value={user.email || ''} readOnly />
          <label htmlFor="account-name">Display name</label>
          <input id="account-name" value={name} maxLength={80} onChange={e => setName(e.target.value)} disabled={profileLoading || busy} />
          <button className="account-primary" disabled={busy || profileLoading} type="submit">Save profile</button>
        </form>
        <button type="button" className="account-secondary" onClick={() => void logout()} disabled={busy}>Sign out</button>
      </> : <>
        <p className="account-kicker">STARLESS / ACCOUNT</p>
        <h1>{signup ? 'Create your account.' : 'Welcome back.'}</h1>
        <p className="account-subtitle">{signup ? 'Join Starless Studios with your existing account.' : 'Sign in to your Starless Studios account.'}</p>
        <div className="account-providers">
          <button type="button" onClick={() => void login('google')} disabled={busy || !auth.configured}><GoogleIcon /> Continue with Google</button>
          <button type="button" onClick={() => void login('github')} disabled={busy || !auth.configured}><GitHubIcon /> Continue with GitHub</button>
        </div>
        {!auth.configured && <p className="account-status" role="status">Account service is not configured yet.</p>}
        <p className="account-switch">{signup ? 'Already have an account?' : 'New to Starless?'} <a href={import.meta.env.BASE_URL + (signup ? '#/login' : '#/signup')}>{signup ? 'Sign in' : 'Create account'}</a></p>
        <p className="account-small">Your first social sign-in creates an account automatically. No password is required.</p>
      </>}
      {(error || auth.callbackError) && <p role="alert" className="account-error">{error || auth.callbackError}</p>}
      {notice && <p role="status" className="account-status">{notice}</p>}
      <a className="account-back" href={import.meta.env.BASE_URL}>← Back to Starless</a>
    </div>
  </section>;
}
