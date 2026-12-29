import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';

function AppSkeleton(){
  return <div className="app-shell">
    <aside className="sidebar skeleton-sidebar">
      <div className="skeleton skeleton-brand"/>
      <div className="skeleton skeleton-label"/>
      <div className="skeleton-nav">
        {Array.from({length:5}).map((_,i)=><div className="skeleton skeleton-nav-item" key={i}/>)}
      </div>
    </aside>
    <main className="main-area">
      <header className="topbar skeleton-topbar">
        <div className="skeleton skeleton-eyebrow"/>
        <div className="skeleton skeleton-pill"/>
      </header>
      <div className="page-content">
        <div className="skeleton skeleton-h1"/>
        <div className="skeleton skeleton-sub"/>
        <div className="skeleton skeleton-banner"/>
        <div className="skeleton-grid">
          <div className="skeleton skeleton-card"/>
          <div className="skeleton skeleton-card"/>
          <div className="skeleton skeleton-card"/>
        </div>
      </div>
    </main>
  </div>;
}

export function ProtectedRoute() {
  const { user, profile, loading } = useAuth();
  if (loading) return <AppSkeleton/>;
  if (!user) return <Navigate to="/login" replace />;
  if (!profile) return <AppSkeleton/>;
  if (profile.status === 'pending') return <Navigate to="/pending" replace />;
  if (profile.status !== 'approved') return <Navigate to="/access-status" replace />;
  return <Outlet />;
}