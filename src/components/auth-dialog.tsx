import { useState } from 'react';
import { X } from 'lucide-react';
import { LovableMark } from '@lovable.dev/cloud-auth-js/react';
import { lovable } from '@/integrations/lovable';

type Provider = 'google' | 'lovable';

function GoogleMark() {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>;
}

export function AuthDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [busy, setBusy] = useState<Provider | null>(null);
  const [error, setError] = useState('');

  if (!open) return null;

  async function signIn(provider: Provider) {
    setBusy(provider);
    setError('');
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

  return <div className="modal-overlay" onClick={onClose}>
    <section className="help-modal auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title" onClick={(event) => event.stopPropagation()}>
      <button className="modal-close" aria-label="Close sign in" onClick={onClose}><X size={20} /></button>
      <span className="modal-icon"><LovableMark /></span>
      <h2 id="auth-title">Keep every card within reach.</h2>
      <p>Sign in to save your cards and images privately, then return to them from any device.</p>
      <div className="oauth-buttons">
        <button type="button" className="oauth-button google" onClick={() => signIn('google')} disabled={busy !== null}>
          <GoogleMark />{busy === 'google' ? 'Connecting…' : 'Continue with Google'}
        </button>
        <button type="button" className="oauth-button lovable" onClick={() => signIn('lovable')} disabled={busy !== null}>
          <LovableMark className="provider-mark" />{busy === 'lovable' ? 'Connecting…' : 'Continue with Lovable'}
        </button>
      </div>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <p className="auth-footnote">You can keep editing and downloading without an account. Only cards you choose to save are stored.</p>
    </section>
  </div>;
}
