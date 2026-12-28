import { useEffect, useState } from 'react';
import { Button, Field } from '../../components/ui/index.js';
import { useTheme } from '../../hooks/useTheme.js';
import { useToast } from '../../hooks/useToast.js';
import { ColorThemeSwatches } from './ColorThemeSwatches.jsx';
import { Link } from 'react-router-dom';
import { api } from '../../services/api.js';
import { settingsSummary } from './avisosUtils.js';
import { PreferencesForm } from './PreferencesForm.jsx';
import { AiUsageCard } from './AiUsageCard.jsx';
import { BotMemoryCard } from './BotMemoryCard.jsx';
import { GoogleCalendarCard } from './GoogleCalendarCard.jsx';
import { DriveExportCard } from './DriveExportCard.jsx';
import { WhatsappCard } from './WhatsappCard.jsx';

// A linha que abre a página Avisos, com o resumo do estado.
function AvisosLink() {
  const [summary, setSummary] = useState('');
  useEffect(() => {
    api
      .getSettings()
      .then((settings) => setSummary(settingsSummary(settings)))
      .catch(() => {});
  }, []);
  return (
    <div className="card settings-form">
      <Link to="/app/configuracoes/avisos" className="settings-link">
        <span>
          <strong>Avisos</strong>
          {summary && (
            <>
              <br />
              <small className="field-hint">{summary}</small>
            </>
          )}
        </span>
        <span aria-hidden="true">›</span>
      </Link>
    </div>
  );
}

export function SettingsPage() {
  const { theme, background, saveThemeAndBackground } = useTheme();
  const { showToast } = useToast();

  const [selectedTheme, setSelectedTheme] = useState(theme);
  const [backgroundInput, setBackgroundInput] = useState(background);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => setSelectedTheme(theme), [theme]);
  useEffect(() => setBackgroundInput(background), [background]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      await saveThemeAndBackground(selectedTheme, backgroundInput.trim());
      showToast('Configurações salvas', 'success');
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="view settings-page">
      <h2>Configurações</h2>
      <p>A aparência (tema, cor e plano de fundo) vale só para a sua conta.</p>

      <form className="card settings-form" onSubmit={handleSubmit}>
        <h3>Aparência</h3>
        <Field label="Tema" htmlFor="settings-theme">
          <select
            id="settings-theme"
            value={selectedTheme}
            onChange={(event) => setSelectedTheme(event.target.value)}
          >
            <option value="light">Claro</option>
            <option value="dark">Escuro</option>
          </select>
        </Field>

        <div className="field">
          <span className="field-label" id="settings-color-theme-label">
            Cor de destaque
          </span>
          <ColorThemeSwatches />
        </div>

        <Field label="Plano de fundo (URL de imagem, opcional)" htmlFor="settings-background">
          <input
            type="text"
            id="settings-background"
            placeholder="https://..."
            value={backgroundInput}
            onChange={(event) => setBackgroundInput(event.target.value)}
          />
        </Field>

        <p className="error-text">{error}</p>
        <Button type="submit" loading={saving}>
          Salvar configurações
        </Button>
      </form>

      <AvisosLink />
      <PreferencesForm />
      <GoogleCalendarCard />
      <DriveExportCard />
      <WhatsappCard />
      <BotMemoryCard />
      <AiUsageCard />
      <div className="card settings-form">
        <Link to="/app/configuracoes/atividades" className="settings-link">
          <span>
            <strong>Registro de atividades</strong>
            <br />
            <small className="field-hint">Quem fez o quê e quando</small>
          </span>
          <span aria-hidden="true">›</span>
        </Link>
      </div>
    </section>
  );
}
