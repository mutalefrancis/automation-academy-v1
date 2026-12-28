import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';

export function ProtectedRoute() {
  const { user, profile, loading } = useAuth();
  if (loading) return <div className="screen-center">Loading your academy…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (!profile) return <div className="screen-center">Your profile is being prepared. Please refresh in a moment.</div>;
  if (profile.status === 'pending') return <Navigate to="/pending" replace />;
  if (profile.status !== 'approved') return <Navigate to="/access-status" replace />;
  return <Outlet />;
}
