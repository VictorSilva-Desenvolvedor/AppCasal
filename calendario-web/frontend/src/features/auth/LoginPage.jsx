import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button, Card, Field, Icon } from '../../components/ui/index.js';
import { useAuth } from '../../hooks/useAuth.js';
import { useToast } from '../../hooks/useToast.js';
import { Sapo } from '../../components/sapo/Sapo.jsx';
import { AuthHeroPanel } from './AuthHeroPanel.jsx';
import { returnPathFrom } from '../../services/session.js';

export function LoginPage() {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login, sessionExpired, clearSessionExpired } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  // Chegou aqui porque o servidor recusou a sessão: avisa uma vez. A marca
  // evita o aviso em dobro quando o efeito roda duas vezes (modo estrito).
  const expiredNoticeShown = useRef(false);
  useEffect(() => {
    if (!sessionExpired || expiredNoticeShown.current) return;
    expiredNoticeShown.current = true;
    showToast('Sua sessão expirou. Entre de novo.', 'warning');
    clearSessionExpired();
  }, [sessionExpired, clearSessionExpired, showToast]);

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    try {
      await login({ name: name.trim(), password });
      navigate(returnPathFrom(location.state), { replace: true });
    } catch (err) {
      showToast(err.message, 'error');
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <AuthHeroPanel tagline="Os planos, as contas e os hábitos de vocês dois." />

        <div className="auth-form-side">
          <Card className="auth-card fade-in">
            <Sapo name="parado" size={160} className="auth-sapo" />
            <h2>Bem-vindo de volta</h2>
            <p>Entre para ver o calendário de nós dois</p>

            <form onSubmit={handleSubmit}>
              <Field label="Nome" htmlFor="name">
                <input
                  type="text"
                  id="name"
                  name="name"
                  required
                  autoFocus
                  autoComplete="username"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </Field>
              <Field label="Senha" htmlFor="password">
                <div className="password-field">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="password"
                    name="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    aria-pressed={showPassword}
                  >
                    <Icon name={showPassword ? 'eye-off' : 'eye'} />
                  </button>
                </div>
              </Field>
              <Button type="submit" block loading={loading}>
                Entrar
              </Button>
            </form>

            <p className="auth-footer">
              Não tem conta? <Link to="/register">Cadastre-se</Link>
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
