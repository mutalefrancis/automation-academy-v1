import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, KeyRound } from 'lucide-react';
import { supabase } from '../lib/supabase';

export function ResetPasswordPage(){
  const [ready, setReady] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    supabase!.auth.getSession().then(({ data }) => {
      setHasSession(Boolean(data.session));
      setReady(true);
    });
    const { data: { subscription } } = supabase!.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' && session) {
        setHasSession(true);
        setReady(true);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(''); setMessage('');
    if (password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    setBusy(true);
    const { error } = await supabase!.auth.updateUser({ password });
    setBusy(false);
    if (error) { setError(error.message); return; }
    setMessage('Password updated. Redirecting to sign in...');
    setTimeout(() => {
      void supabase!.auth.signOut().then(() => navigate('/login', { replace: true }));
    }, 1200);
  };

  if (!ready) return <div className="status-page"><div className="status-card">Preparing your reset...</div></div>;

  if (!hasSession) {
    return <div className="status-page"><div className="status-card">
      <span className="eyebrow">PASSWORD RESET</span>
      <h1>Link expired or invalid.</h1>
      <p>Your reset link is no longer valid. Request a new one from the sign-in page.</p>
      <Link className="primary-button" to="/login" style={{marginTop:'12px',display:'inline-flex'}}>Back to sign in</Link>
    </div></div>;
  }

  return <div className="auth-page"><div className="auth-panel">
    <div className="brand auth-brand"><div className="brand-mark"><KeyRound size={23}/></div><div><strong>Automation</strong><span>ACADEMY</span></div></div>
    <div className="auth-heading"><span className="eyebrow">PASSWORD RESET</span><h1>Set a new password.</h1><p>Choose a password of at least 8 characters.</p></div>
    <form className="form" onSubmit={submit}>
      <label>New password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} minLength={8} required placeholder="At least 8 characters" /></label>
      <label>Confirm new password<input type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} minLength={8} required /></label>
      {error && <div className="error-box">{error}</div>}
      {message && <div className="success-box">{message}</div>}
      <button className="primary-button" disabled={busy}>{busy?'Updating...':'Update password'} <ArrowRight size={17}/></button>
    </form>
    <p className="auth-switch"><Link to="/login">Back to sign in</Link></p>
    <div className="auth-footer">© {new Date().getFullYear()} Automation Academy. All rights reserved.</div>
  </div><div className="auth-visual"><div className="visual-content"><span className="visual-kicker">LEARN · BUILD · AUTOMATE</span><h2>Secure your<br/>learning account.</h2><p>Set a new password and continue your journey with Automation Academy.</p><div className="visual-lines"><span/><span/><span/></div></div></div></div>;
}