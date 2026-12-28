import { useEffect, useState, type FormEvent } from 'react';
import { User, Mail, Shield, Calendar, Lock, Check } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';

export function ProfilePage(){
  const { profile, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');

  useEffect(()=>{
    if (profile) {
      setFullName(profile.full_name || '');
      setPhone(profile.phone || '');
    }
  }, [profile]);

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileMsg(''); setProfileErr('');
    setSavingProfile(true);
    const { error } = await supabase!
      .from('profiles')
      .update({ full_name: fullName.trim(), phone: phone.trim() || null })
      .eq('id', profile!.id);
    setSavingProfile(false);
    if (error) setProfileErr(error.message);
    else { setProfileMsg('Profile updated.'); void refreshProfile(); }
  };

  const changePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwMsg(''); setPwErr('');
    if (password.length < 8) { setPwErr('Password must be at least 8 characters.'); return; }
    if (password !== confirm) { setPwErr('Passwords do not match.'); return; }
    setSavingPassword(true);
    const { error } = await supabase!.auth.updateUser({ password });
    setSavingPassword(false);
    if (error) setPwErr(error.message);
    else { setPwMsg('Password changed.'); setPassword(''); setConfirm(''); }
  };

  if (!profile) return <div className="empty-state">Loading profile...</div>;

  const joined = new Date(profile.created_at).toLocaleDateString(undefined,{day:'numeric',month:'long',year:'numeric'});

  return <>
    <div className="page-heading">
      <div>
        <span className="eyebrow">YOUR ACCOUNT</span>
        <h1>Profile</h1>
        <p>View and update your personal details.</p>
      </div>
      <div className="heading-icon"><User size={23}/></div>
    </div>

    <div className="profile-grid">
      <section className="panel-form">
        <div className="section-heading"><div><h2>Personal details</h2><p>Your name and contact number.</p></div></div>
        <form onSubmit={saveProfile} className="profile-form">
          <label>Full name
            <input value={fullName} onChange={e=>setFullName(e.target.value)} required />
          </label>
          <label>Phone number <span className="optional">(optional)</span>
            <input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+260..." />
          </label>
          {profileErr && <div className="error-box">{profileErr}</div>}
          {profileMsg && <div className="success-box">{profileMsg}</div>}
          <div className="form-actions">
            <button className="primary-button" disabled={savingProfile}>{savingProfile?'Saving...':'Save changes'}</button>
          </div>
        </form>
      </section>

      <section className="panel-form">
        <div className="section-heading"><div><h2>Account</h2><p>Read-only account information.</p></div></div>
        <div className="profile-info-list">
          <div className="profile-info-row"><Mail size={16}/><span>Email</span><strong>{profile.email}</strong></div>
          <div className="profile-info-row"><Shield size={16}/><span>Role</span><strong style={{textTransform:'capitalize'}}>{profile.role}</strong></div>
          <div className="profile-info-row"><Check size={16}/><span>Status</span><strong style={{textTransform:'capitalize'}}>{profile.status}</strong></div>
          <div className="profile-info-row"><Calendar size={16}/><span>Joined</span><strong>{joined}</strong></div>
        </div>
      </section>

      <section className="panel-form">
        <div className="section-heading"><div><h2>Change password</h2><p>Use at least 8 characters.</p></div></div>
        <form onSubmit={changePassword} className="profile-form">
          <label>New password
            <input type="password" value={password} onChange={e=>setPassword(e.target.value)} minLength={8} required placeholder="At least 8 characters" />
          </label>
          <label>Confirm new password
            <input type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} minLength={8} required />
          </label>
          {pwErr && <div className="error-box">{pwErr}</div>}
          {pwMsg && <div className="success-box">{pwMsg}</div>}
          <div className="form-actions">
            <button className="primary-button" disabled={savingPassword}><Lock size={15}/> {savingPassword?'Updating...':'Update password'}</button>
          </div>
        </form>
      </section>
    </div>
  </>;
}