import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { DeviceNotifications } from './DeviceNotifications.jsx';

// Sem sessão, leva para a tela de entrar lembrando de onde a pessoa veio,
// para devolvê-la ao mesmo lugar depois de entrar. Com sessão, registra o
// aparelho para avisos em qualquer tela protegida (DeviceNotifications).
export function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();
  if (loading) return null;
  if (!isAuthenticated) {
    const from = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to="/login" replace state={{ from }} />;
  }
  return (
    <>
      <DeviceNotifications />
      <Outlet />
    </>
  );
}
