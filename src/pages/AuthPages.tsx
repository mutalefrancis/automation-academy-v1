import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, ArrowRight } from 'lucide-react';
import { supabase } from '../lib/supabase';

function AuthFrame({ children, title, subtitle }: { children: ReactNode; title: string; subtitle: string }) {
  return <div className="auth-page"><div className="auth-panel"><div className="brand auth-brand"><div className="brand-mark"><GraduationCap size={23}/></div><div><strong>Automation</strong><span>ACADEMY</span></div></div><div className="auth-heading"><span className="eyebrow">VECTA TECHNOLOGIES</span><h1>{title}</h1><p>{subtitle}</p></div>{children}<div className="auth-footer">© {new Date().getFullYear()} Automation Academy. All rights reserved.</div></div><div className="auth-visual"><div className="visual-content"><span className="visual-kicker">LEARN · BUILD · AUTOMATE</span><h2>Build skills that<br/>move industry forward.</h2><p>A learning community for the next generation of automation professionals.</p><div className="visual-lines"><span/><span/><span/></div></div></div></div>;
}

export function LoginPage() {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const [mode, setMode] = useState<'login'|'forgot'>('login'); const [resetMsg, setResetMsg] = useState(''); const navigate = useNavigate();

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setError(''); setBusy(true);
    const { error } = await supabase!.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) setError(error.message); else navigate('/hall');
  };

  const sendReset = async (e: FormEvent) => {
    e.preventDefault(); setError(''); setBusy(true); setResetMsg('');
    const { error } = await supabase!.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    setBusy(false);
    if (error) setError(error.message); else { setResetMsg('If that email is registered, a reset link is on its way.'); setMode('login'); }
  };

  if (mode === 'forgot') {
    return <AuthFrame title="Reset your password." subtitle="Enter your email and we'll send you a reset link.">
      <form className="form" onSubmit={sendReset}>
        <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="you@example.com"/></label>
        {error && <div className="error-box">{error}</div>}
        {resetMsg && <div className="success-box">{resetMsg}</div>}
        <button className="primary-button" disabled={busy}>{busy?'Sending...':'Send reset link'} <ArrowRight size={17}/></button>
      </form>
      <div className="auth-links">
        <button type="button" className="link-button" onClick={()=>setMode('login')}>Back to sign in</button>
      </div>
    </AuthFrame>;
  }

  return <AuthFrame title="Welcome back." subtitle="Sign in to access your Automation Academy account.">
    <form className="form" onSubmit={submit}>
      <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="you@example.com"/></label>
      <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required placeholder="Your password"/></label>
      {error && <div className="error-box">{error}</div>}
      {resetMsg && <div className="success-box">{resetMsg}</div>}
      <button className="primary-button" disabled={busy}>{busy?'Signing in...':'Sign in'} <ArrowRight size={17}/></button>
    </form>
    <div className="auth-links">
      <button type="button" className="link-button" onClick={()=>{setMode('forgot');setError('');}}>Forgot password?</button>
      <p className="auth-switch">New to the academy? <Link to="/register">Request an account</Link></p>
    </div>
  </AuthFrame>;
}

export function RegisterPage() {
  const [name,setName]=useState('');
  const [email,setEmail]=useState('');
  const [phone,setPhone]=useState('');
  const [password,setPassword]=useState('');
  const [applyAsTutor,setApplyAsTutor]=useState(false);
  const [tutorBio,setTutorBio]=useState('');
  const [error,setError]=useState('');
  const [done,setDone]=useState(false);
  const [busy,setBusy]=useState(false);

  const submit=async(e:FormEvent)=>{
    e.preventDefault();setError('');setBusy(true);
    const {error}=await supabase!.auth.signUp({
      email,
      password,
      options:{
        data:{
          full_name:name,
          phone,
          requested_role: applyAsTutor ? 'tutor' : 'student',
          tutor_bio: applyAsTutor ? tutorBio.trim() : ''
        }
      }
    });
    setBusy(false);
    if(error)setError(error.message);else setDone(true);
  };

  return <AuthFrame title="Join the academy." subtitle="Create your account. Access is granted after an administrator reviews your request.">
    {done?<div className="success-box"><strong>Registration received.</strong><p>Your account request has been submitted. An administrator must approve it before you can access the Main Hall.</p><Link to="/login">Return to sign in</Link></div>
    :<form className="form" onSubmit={submit}>
      <label>Full name<input value={name} onChange={e=>setName(e.target.value)} required placeholder="Your full name"/></label>
      <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="you@example.com"/></label>
      <label>Phone number <span className="optional">(optional)</span><input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+260..."/></label>
      <label style={{display:'flex',alignItems:'center',gap:'8px',fontWeight:600}}>
        <input type="checkbox" checked={applyAsTutor} onChange={e=>setApplyAsTutor(e.target.checked)} style={{width:'auto',margin:0}} />
        I am applying as a tutor
      </label>
      {applyAsTutor && <label>Tutor bio / qualifications <span className="optional">(optional)</span><textarea value={tutorBio} onChange={e=>setTutorBio(e.target.value)} rows={3} placeholder="Describe your teaching experience and qualifications"/></label>}
      <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} minLength={8} required placeholder="At least 8 characters"/></label>
      {error&&<div className="error-box">{error}</div>}
      <button className="primary-button" disabled={busy}>{busy?'Submitting...':'Request an account'} <ArrowRight size={17}/></button>
    </form>}
    <div className="auth-links">
      <p className="auth-switch">Already registered? <Link to="/login">Sign in</Link></p>
    </div>
  </AuthFrame>;
}

export function PendingPage(){return <div className="status-page"><div className="status-card"><div className="status-icon">⏳</div><span className="eyebrow">ACCOUNT REVIEW</span><h1>You're almost there.</h1><p>Your registration is awaiting approval from Automation Academy. You'll be able to access the Main Hall once your account is approved.</p><button className="secondary-button" onClick={()=>void supabase?.auth.signOut()}>Sign out</button></div></div>}
export function AccessStatusPage(){return <div className="status-page"><div className="status-card"><span className="eyebrow">ACCOUNT STATUS</span><h1>Access unavailable.</h1><p>Your account is not currently approved for access. Please contact the academy administrator for assistance.</p><button className="secondary-button" onClick={()=>void supabase?.auth.signOut()}>Sign out</button></div></div>}