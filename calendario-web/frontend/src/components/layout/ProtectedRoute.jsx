import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { DeviceNotifications } from './DeviceNotifications.jsx';
import { CalendarDataProvider } from '../../context/CalendarDataContext.jsx';
import { useHardwareBackButton } from '../../hooks/useHardwareBackButton.js';

// Sem sessão, leva para a tela de entrar lembrando de onde a pessoa veio,
// para devolvê-la ao mesmo lugar depois de entrar. Com sessão, registra o
// aparelho para avisos em qualquer tela protegida (DeviceNotifications).
// Os dados do calendário e o botão voltar do Android também moram aqui, para
// a tela inicial (fora da moldura) abrir o formulário de compromisso e
// fechar folhas com o voltar (chat-inicio).
export function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();
  if (loading) return null;
  if (!isAuthenticated) {
    const from = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to="/login" replace state={{ from }} />;
  }
  return (
    <CalendarDataProvider>
      <BackButton />
      <DeviceNotifications />
      <Outlet />
    </CalendarDataProvider>
  );
}

function BackButton() {
  useHardwareBackButton();
  return null;
}
