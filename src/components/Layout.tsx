import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { BookOpen, LayoutDashboard, LogOut, Megaphone, Users, GraduationCap, Package, UserCircle, ClipboardList } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';

export function Layout() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const isManager = profile?.role === 'admin' || profile?.role === 'tutor';
  const isAdmin = profile?.role === 'admin';
  const signOut = async () => { await supabase?.auth.signOut(); navigate('/login'); };
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><GraduationCap size={22}/></div><div><strong>Automation</strong><span>ACADEMY</span></div></div>
      <div className="side-label">WORKSPACE</div>
      <nav>
        <NavLink to="/hall"><Megaphone size={18}/> Main Hall</NavLink>
        <NavLink to="/courses"><BookOpen size={18}/> Courses</NavLink>
        <NavLink to="/profile"><UserCircle size={18}/> Profile</NavLink>
        {isManager && <NavLink to="/dashboard"><LayoutDashboard size={18}/> Tutor dashboard</NavLink>}
        {isManager && <NavLink to="/learners"><Users size={18}/> Learners</NavLink>}
        {isAdmin && <NavLink to="/enrolments"><ClipboardList size={18}/> Enrolments</NavLink>}
        {isAdmin && <NavLink to="/bundle-requests"><Package size={18}/> Requests</NavLink>}
        {isAdmin && <NavLink to="/manage-bundles"><Package size={18}/> Bundles</NavLink>}
        <NavLink to="/staff"><Users size={18}/> Staff</NavLink>
        <button className="mobile-signout" onClick={signOut} type="button"><LogOut size={18}/> Sign out</button>
      </nav>
      <div className="sidebar-bottom"><div className="profile-mini"><div className="avatar">{profile?.full_name?.charAt(0) ?? 'A'}</div><div className="profile-mini-text"><strong>{profile?.full_name}</strong><span>{profile?.role}</span></div></div><button className="signout" onClick={signOut}><LogOut size={17}/> Sign out</button></div>
    </aside>
    <main className="main-area"><header className="topbar"><div><span className="eyebrow">VECTA TECHNOLOGIES</span><strong>Learning community</strong></div><div className="topbar-right"><span className="status-dot"/> {profile?.role}</div></header><div className="page-content"><Outlet/></div></main>
  </div>;
}