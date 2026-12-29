import React, { useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/AuthContext';
import { isSupabaseConfigured } from './lib/supabase';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoginPage, RegisterPage, PendingPage, AccessStatusPage } from './pages/AuthPages';
import { HallPage, CoursesPage, DashboardPage, StaffPage, LearnersPage, ManageCoursesPage, BundleRequestsPage } from './pages/PortalPages';
import { ProfilePage } from './pages/ProfilePage';
import { EnrolmentsPage } from './pages/EnrolmentsPage';
import { ManageBundlesPage } from './pages/ManageBundlesPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { LandingPage } from './pages/LandingPage';
import './styles.css';

const titleMap: Record<string, string> = {
  '/': 'Automation Academy — Vecta Technologies',
  '/login': 'Sign in · Automation Academy',
  '/register': 'Request account · Automation Academy',
  '/hall': 'Main Hall · Automation Academy',
  '/courses': 'Courses & Bundles · Automation Academy',
  '/profile': 'Profile · Automation Academy',
  '/staff': 'Academy Staff · Automation Academy',
  '/dashboard': 'Tutor Dashboard · Automation Academy',
  '/learners': 'Learners · Automation Academy',
  '/manage-courses': 'Manage Courses · Automation Academy',
  '/bundle-requests': 'Bundle Requests · Automation Academy',
  '/enrolments': 'Enrolments · Automation Academy',
  '/manage-bundles': 'Manage Bundles · Automation Academy',
  '/reset-password': 'Reset Password · Automation Academy',
};

function usePageTitle(){
  const location = useLocation();
  useEffect(() => {
    document.title = titleMap[location.pathname] || 'Automation Academy';
  }, [location.pathname]);
}

function AppRoutes(){
  usePageTitle();
  const {profile}=useAuth();
  const adminOnly = profile?.role === 'admin';
  const managerOnly = adminOnly || profile?.role === 'tutor';
  return <Routes>
    <Route path="/" element={<LandingPage/>}/>
    <Route path="/login" element={<LoginPage/>}/>
    <Route path="/register" element={<RegisterPage/>}/>
    <Route path="/pending" element={<PendingPage/>}/>
    <Route path="/access-status" element={<AccessStatusPage/>}/>
    <Route path="/reset-password" element={<ResetPasswordPage/>}/>
    <Route element={<ProtectedRoute/>}>
      <Route element={<Layout/>}>
        <Route path="/hall" element={<HallPage/>}/>
        <Route path="/courses" element={<CoursesPage/>}/>
        <Route path="/profile" element={<ProfilePage/>}/>
        <Route path="/staff" element={<StaffPage/>}/>
        <Route path="/dashboard" element={managerOnly?<DashboardPage/>:<Navigate to="/hall" replace/>}/>
        <Route path="/learners" element={managerOnly?<LearnersPage/>:<Navigate to="/hall" replace/>}/>
        <Route path="/manage-courses" element={managerOnly?<ManageCoursesPage/>:<Navigate to="/hall" replace/>}/>
        <Route path="/bundle-requests" element={adminOnly?<BundleRequestsPage/>:<Navigate to="/hall" replace/>}/>
        <Route path="/enrolments" element={adminOnly?<EnrolmentsPage/>:<Navigate to="/hall" replace/>}/>
        <Route path="/manage-bundles" element={adminOnly?<ManageBundlesPage/>:<Navigate to="/hall" replace/>}/>
      </Route>
    </Route>
    <Route path="*" element={<Navigate to="/hall" replace/>}/>
  </Routes>;
}

function App(){
  if(!isSupabaseConfigured)return <div className="setup-screen"><div className="setup-card"><div className="brand-mark"><span>AA</span></div><span className="eyebrow">INITIAL SETUP REQUIRED</span><h1>Connect your academy.</h1><p>The interface is ready. Add your Supabase project URL and publishable key to the <code>.env</code> file, then restart the development server.</p><code>VITE_SUPABASE_URL<br/>VITE_SUPABASE_ANON_KEY</code><p className="setup-small">See README.md for the database setup and deployment instructions.</p></div></div>;
  return <AuthProvider><BrowserRouter><AppRoutes/></BrowserRouter></AuthProvider>;
}

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);