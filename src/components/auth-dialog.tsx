import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { LovableMark } from '@lovable.dev/cloud-auth-js/react';
import { lovable } from '@/integrations/lovable';
import { supabase } from '@/integrations/supabase/client';

type Provider = 'google' | 'lovable';
type Mode = 'signin' | 'signup';

function GoogleMark() {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>;
}

function passwordError(error: { code?: string | undefined; status?: number | undefined; message: string }): string {
  const code = error.code ?? '';
  const message = error.message.toLowerCase();
  if (code === 'invalid_credentials' || message.includes('invalid login credentials')) return 'That email and password do not match. Check them and try again.';
  if (code === 'email_not_confirmed' || message.includes('email not confirmed')) return 'Confirm your email first. Open the link in your inbox, then sign in.';
  if (code === 'user_already_exists' || code === 'email_exists' || message.includes('already registered')) return 'That email already has an account. Sign in instead.';
  if (code === 'weak_password' || message.includes('password should')) return 'Use a password with at least 6 characters.';
  if (code === 'email_address_invalid' || code === 'validation_failed' || message.includes('invalid email')) return 'Enter a valid email address.';
  if (code === 'over_request_rate_limit' || code === 'over_email_send_rate_limit' || error.status === 429) return 'Too many tries. Wait a few minutes and try again.';
  if (code === 'email_provider_disabled') return 'Email sign-in is not turned on yet. Use Google or Lovable for now.';
  return 'We couldn’t sign you in. Please try again.';
}

export function AuthDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [busy, setBusy] = useState<Provider | 'password' | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setNotice('');
    setPassword('');
  }, [open]);

  if (!open) return null;

  async function signIn(provider: Provider) {
    setBusy(provider);
    setError('');
    setNotice('');
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
      if (result.error) {
        setError('We couldn’t start sign-in. Please try again.');
        return;
      }
      if (!result.redirected) onClose();
    } catch {
      setError('We couldn’t start sign-in. Please try again.');
    } finally {
      setBusy(null);
    }
  }

  async function submitPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }
    if (mode === 'signup' && password.length < 6) {
      setError('Use a password with at least 6 characters.');
      return;
    }
    setBusy('password');
    setError('');
    setNotice('');
    try {
      if (mode === 'signin') {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (signInError) {
          setError(passwordError(signInError));
          return;
        }
        setPassword('');
        onClose();
        return;
      }
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: { emailRedirectTo: window.location.origin },
      });
      if (signUpError) {
        setError(passwordError(signUpError));
        return;
      }
      if (data.session) {
        setPassword('');
        onClose();
        return;
      }
      if (data.user && data.user.identities?.length === 0) {
        setError('That email already has an account. Sign in instead.');
        return;
      }
      setPassword('');
      setMode('signin');
      setNotice(`We sent a confirmation link to ${cleanEmail}. Open it, then sign in with your password.`);
    } catch {
      setError('We couldn’t sign you in. Please try again.');
    } finally {
      setBusy(null);
    }
  }

  function switchMode() {
    setMode(mode === 'signin' ? 'signup' : 'signin');
    setError('');
    setNotice('');
  }

  return <div className="modal-overlay" onClick={onClose}>
    <section className="help-modal auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title" onClick={(event) => event.stopPropagation()}>
      <button className="modal-close" aria-label="Close sign in" onClick={onClose}><X size={20} /></button>
      <span className="modal-icon"><LovableMark /></span>
      <h2 id="auth-title">Keep every card within reach.</h2>
      <p>Sign in to save your cards and images privately, then return to them from any device.</p>
      <form className="auth-form" onSubmit={submitPassword} noValidate>
        <label className="field"><span>Email</span><input type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
        <label className="field"><span>Password</span><input type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} placeholder={mode === 'signin' ? 'Your password' : 'At least 6 characters'} value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
        <button type="submit" className="button primary" disabled={busy !== null}>{busy === 'password' ? (mode === 'signin' ? 'Signing in…' : 'Creating account…') : (mode === 'signin' ? 'Sign in' : 'Create account')}</button>
      </form>
      <p className="auth-switch">{mode === 'signin' ? 'New here?' : 'Already have an account?'} <button type="button" className="auth-link" onClick={switchMode}>{mode === 'signin' ? 'Create an account' : 'Sign in'}</button></p>
      {error && <p className="auth-error" role="alert">{error}</p>}
      {notice && <p className="auth-notice" role="status">{notice}</p>}
      <div className="auth-divider"><span>or continue with</span></div>
      <div className="oauth-buttons">
        <button type="button" className="oauth-button google" onClick={() => signIn('google')} disabled={busy !== null}>
          <GoogleMark />{busy === 'google' ? 'Connecting…' : 'Continue with Google'}
        </button>
        <button type="button" className="oauth-button lovable" onClick={() => signIn('lovable')} disabled={busy !== null}>
          <LovableMark className="provider-mark" />{busy === 'lovable' ? 'Connecting…' : 'Continue with Lovable'}
        </button>
      </div>
      <p className="auth-footnote">You can keep editing and downloading without an account. Only cards you choose to save are stored.</p>
    </section>
  </div>;
}
