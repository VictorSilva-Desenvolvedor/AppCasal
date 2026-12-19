import { useEffect, useState } from 'react';
import { Button } from '../../components/ui/index.js';
import { api } from '../../services/api.js';
import { usageSummary } from '../inicio/inicioUtils.js';

function todayKeySaoPaulo() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}

function dayLabel(key) {
  const [, m, d] = key.split('-');
  return `${d}/${m}`;
}

// "Uso da IA": quantas vezes o robô e os avisos chamaram a IA e quanto isso custou (estimativa
// em reais pela tabela de preços do servidor), hoje, no mês e dia a dia.
export function AiUsageCard() {
  const [state, setState] = useState('loading');
  const [summary, setSummary] = useState(null);

  async function load() {
    setState('loading');
    try {
      const usage = await api.getBotUsage();
      setSummary(usageSummary(usage, todayKeySaoPaulo()));
      setState('ready');
    } catch {
      setState('error');
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <section className="card settings-form" aria-labelledby="ai-usage-title">
      <h3 id="ai-usage-title">Uso da IA</h3>
      {state === 'loading' && <p role="status">Carregando…</p>}
      {state === 'error' && (
        <p role="alert">
          Não deu para carregar o uso.{' '}
          <Button variant="secondary" onClick={load}>
            Tentar de novo
          </Button>
        </p>
      )}
      {state === 'ready' && summary.empty && <p>O robô ainda não chamou a IA neste mês.</p>}
      {state === 'ready' && !summary.empty && (
        <>
          <p>
            Hoje: {summary.today.calls} {summary.today.calls === 1 ? 'chamada' : 'chamadas'}
            {summary.today.notifyCalls > 0 && ` (${summary.today.notifyCalls} dos avisos)`}
            {summary.today.audioCalls > 0 && ` (${summary.today.audioCalls} de áudio)`}, {summary.today.brl}.
            <br />
            No mês: {summary.month.calls} {summary.month.calls === 1 ? 'chamada' : 'chamadas'}, {summary.month.brl}.
          </p>
          <table className="ai-usage-table">
            <thead>
              <tr>
                <th scope="col">Dia</th>
                <th scope="col">Chamadas</th>
                <th scope="col">Falhas</th>
                <th scope="col">Custo</th>
              </tr>
            </thead>
            <tbody>
              {summary.days.map((d) => (
                <tr key={d.day}>
                  <td>{dayLabel(d.day)}</td>
                  <td>{d.calls}</td>
                  <td>{d.failures}</td>
                  <td>{d.brl}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="field-hint">Valores em reais são estimativa, pela cotação e pelos preços guardados no servidor.</p>
        </>
      )}
    </section>
  );
}
