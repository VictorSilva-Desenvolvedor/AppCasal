import { useEffect, useState } from 'react';
import { Button, Field } from '../../components/ui/index.js';
import { useTheme } from '../../hooks/useTheme.js';
import { useToast } from '../../hooks/useToast.js';

function CheckboxField({ id, label, checked, onChange }) {
  return (
    <div className="field">
      <label className="field-checkbox" htmlFor={id}>
        <input type="checkbox" id={id} checked={checked} onChange={onChange} />
        {label}
      </label>
    </div>
  );
}

export function PreferencesForm() {
  const {
    hidePastEventsByDefault,
    financeDefaultScope,
    activityLogLimit,
    updatePreferences,
  } = useTheme();
  const { showToast } = useToast();

  const [hidePast, setHidePast] = useState(hidePastEventsByDefault);
  const [financeScope, setFinanceScope] = useState(financeDefaultScope);
  const [logLimit, setLogLimit] = useState(activityLogLimit);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => setHidePast(hidePastEventsByDefault), [hidePastEventsByDefault]);
  useEffect(() => setFinanceScope(financeDefaultScope), [financeDefaultScope]);
  useEffect(() => setLogLimit(activityLogLimit), [activityLogLimit]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      await updatePreferences({
        hidePastEventsByDefault: hidePast,
        financeDefaultScope: financeScope,
        activityLogLimit: Number(logLimit),
      });
      showToast('Preferências salvas', 'success');
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="card settings-form">
      <h3>Preferências do sistema</h3>
      <p className="field-hint">Os ajustes de avisos ficam na página Avisos.</p>
      <form onSubmit={handleSubmit}>
        <CheckboxField
          id="pref-hide-past-default"
          label="Ocultar eventos passados por padrão em novos eventos"
          checked={hidePast}
          onChange={(event) => setHidePast(event.target.checked)}
        />

        <Field label="Visualização padrão do Financeiro" htmlFor="pref-finance-scope">
          <select
            id="pref-finance-scope"
            value={financeScope}
            onChange={(event) => setFinanceScope(event.target.value)}
          >
            <option value="self">Meu</option>
            <option value="partner">Outra pessoa</option>
          </select>
        </Field>

        <Field label="Itens exibidos no log de atividades" htmlFor="pref-activity-log-limit">
          <select
            id="pref-activity-log-limit"
            value={logLimit}
            onChange={(event) => setLogLimit(event.target.value)}
          >
            <option value={50}>50</option>
            <option value={100}>100</option>
            <option value={200}>200</option>
            <option value={500}>500</option>
          </select>
        </Field>

        <p className="error-text">{error}</p>
        <Button type="submit" loading={saving}>
          Salvar preferências
        </Button>
      </form>
    </div>
  );
}
