import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { returnPathFrom } from '../../services/session.js';

export function PublicOnlyRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();
  if (loading) return null;
  if (isAuthenticated) return <Navigate to={returnPathFrom(location.state)} replace />;
  return <Outlet />;
}
