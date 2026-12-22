import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { ProtectedRoute } from './components/layout/ProtectedRoute.jsx';
import { PublicOnlyRoute } from './components/layout/PublicOnlyRoute.jsx';
import { AppShell } from './components/layout/AppShell.jsx';
import { InicioPage } from './features/inicio/InicioPage.jsx';
import { LoginPage } from './features/auth/LoginPage.jsx';
import { RegisterPage } from './features/auth/RegisterPage.jsx';
import { CalendarPage } from './features/calendar/CalendarPage.jsx';
import { SettingsPage } from './features/settings/SettingsPage.jsx';
import { AvisosPage } from './features/settings/AvisosPage.jsx';
import { AtividadesPage } from './features/settings/AtividadesPage.jsx';
import { FinanceiroPage } from './features/financeiro/FinanceiroPage.jsx';
import { EmocoesPage } from './features/emocoes/EmocoesPage.jsx';
import { HabitosPage } from './features/habitos/HabitosPage.jsx';
import { WatchlistPage } from './features/watchlist/WatchlistPage.jsx';
import { TarefasPage } from './features/tarefas/TarefasPage.jsx';
import { VeiculosPage } from './features/veiculos/VeiculosPage.jsx';
import { useAuth } from './hooks/useAuth.js';

function RootRedirect() {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return null;
  return <Navigate to={isAuthenticated ? '/app' : '/login'} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <ThemeProvider>
          <Routes>
            <Route path="/" element={<RootRedirect />} />

            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              {/* O Início também passa pela casca: no celular ela o deixa
                  sozinho (topo curvo próprio); na web ganha a lateral. */}
              <Route element={<AppShell />}>
                <Route path="/app" element={<InicioPage />} />
                <Route path="/app/calendario" element={<CalendarPage />} />
                <Route path="/app/financeiro" element={<FinanceiroPage />} />
                <Route path="/app/emocoes" element={<EmocoesPage />} />
                <Route path="/app/habitos" element={<HabitosPage />} />
                <Route path="/app/watchlist" element={<WatchlistPage />} />
                <Route path="/app/tarefas" element={<TarefasPage />} />
                <Route path="/app/veiculos" element={<VeiculosPage />} />
                <Route path="/app/atividades" element={<Navigate to="/app/configuracoes/atividades" replace />} />
                <Route path="/app/configuracoes" element={<SettingsPage />} />
                <Route path="/app/configuracoes/avisos" element={<AvisosPage />} />
                <Route path="/app/configuracoes/atividades" element={<AtividadesPage />} />
              </Route>
            </Route>

            <Route path="*" element={<RootRedirect />} />
          </Routes>
        </ThemeProvider>
      </ToastProvider>
    </AuthProvider>
  );
}
