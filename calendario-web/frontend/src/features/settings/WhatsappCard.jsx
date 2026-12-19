import { useCallback, useEffect, useState } from 'react';
import { Button, Field } from '../../components/ui/index.js';
import { api } from '../../services/api.js';
import { useToast } from '../../hooks/useToast.js';
import { whatsappStatusText, groupPostsText } from './whatsappUtils.js';

// "WhatsApp do robô" (whatsapp-na-vps): parear o número do dono (QR code ou
// código de 8 letras), escolher o grupo do casal numa lista, dizer quem é
// quem, e ver o estado. Some para quem não é do espaço dono do número (404).
export function WhatsappCard() {
  const { showToast } = useToast();
  const [state, setState] = useState('loading'); // loading | ready | error | hidden
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);
  const [pairing, setPairing] = useState(null); // { qr, pairingCode }
  const [number, setNumber] = useState('');
  const [groups, setGroups] = useState(null);
  const [people, setPeople] = useState(null);
  const [owner, setOwner] = useState('');
  const [partner, setPartner] = useState('');
  const [robotName, setRobotName] = useState(null); // null = ainda não mexeu
  const [morningTime, setMorningTime] = useState(null); // null = ainda não mexeu

  const load = useCallback(async ({ quiet = false } = {}) => {
    if (!quiet) setState('loading');
    try {
      const status = await api.getWhatsappStatus();
      setData(status);
      setState('ready');
      return status;
    } catch (err) {
      setState(err.status === 404 ? 'hidden' : 'error');
      return null;
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Pareando: confere o estado a cada 5 s até conectar.
  useEffect(() => {
    if (!pairing) return undefined;
    const timer = setInterval(async () => {
      const status = await load({ quiet: true });
      if (status?.status === 'connected') {
        setPairing(null);
        showToast('WhatsApp conectado.', 'success');
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [pairing, load, showToast]);

  async function run(fn, success) {
    setBusy(true);
    try {
      const out = await fn();
      if (success) showToast(success, 'success');
      return out;
    } catch (err) {
      showToast(err.message, 'error');
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function pair(withNumber) {
    const out = await run(() => api.pairWhatsapp(withNumber ? number : undefined));
    if (!out) return;
    if (out.state === 'connected') {
      setPairing(null);
      await load({ quiet: true });
      return;
    }
    setPairing({ qr: out.qr, pairingCode: out.pairingCode });
  }

  async function listGroups() {
    const out = await run(() => api.getWhatsappGroups());
    if (out) setGroups(out.groups);
  }

  async function chooseGroup(jid) {
    const out = await run(() => api.chooseWhatsappGroup(jid), 'Grupo escolhido.');
    if (!out) return;
    setGroups(null);
    await load({ quiet: true });
    const list = await run(() => api.getWhatsappParticipants());
    if (list) {
      setPeople(list.participants);
      setOwner('');
      setPartner('');
    }
  }

  async function saveMembers() {
    const out = await run(() => api.saveWhatsappMembers(owner, partner));
    if (!out) return;
    showToast(out.confirmation ? 'Pronto. O robô confirmou no grupo.' : 'Pronto, mas a confirmação no grupo não saiu.', out.confirmation ? 'success' : 'error');
    setPeople(null);
    await load({ quiet: true });
  }

  async function restart() {
    await run(() => api.restartWhatsapp(), 'Pedido de religar enviado.');
    await load({ quiet: true });
  }

  async function saveRobotName(e) {
    e.preventDefault();
    const out = await run(() => api.setWhatsappRobotName(robotName ?? ''), 'Nome do robô salvo.');
    if (out) {
      setRobotName(null);
      load({ quiet: true });
    }
  }

  // Resumo da manhã, enquetes de tarefas, cobrança e resumo da semana no
  // grupo (resumo-no-grupo).
  async function saveGroupPosts(changes, success) {
    const out = await run(() => api.setWhatsappGroupPosts(changes), success);
    if (out) {
      setMorningTime(null);
      load({ quiet: true });
    }
  }

  function toggleGroupPosts(e) {
    const enabled = e.target.checked;
    saveGroupPosts({ enabled }, enabled ? 'Resumo no grupo ligado.' : 'Resumo no grupo desligado.');
  }

  function saveMorningTime(e) {
    e.preventDefault();
    if (morningTime) saveGroupPosts({ morningTime }, 'Horário do resumo salvo.');
  }

  async function toggleAppOnly() {
    const on = !data?.appOnly?.forced;
    await run(() => api.setWhatsappAppOnly(on), on ? 'Modo "só app" ligado.' : 'Modo "só app" desligado.');
    await load({ quiet: true });
  }

  if (state === 'hidden') return null;
  const text = state === 'ready' ? whatsappStatusText(data) : null;
  const connected = data?.status === 'connected';
  const paired = data && data.status !== 'off';

  return (
    <section className="card settings-form" aria-labelledby="whatsapp-card-title">
      <h3 id="whatsapp-card-title">WhatsApp do robô</h3>
      {state === 'loading' && <p role="status">Carregando…</p>}
      {state === 'error' && (
        <p role="alert">
          Não deu para carregar o estado.{' '}
          <Button variant="secondary" onClick={() => load()}>
            Tentar de novo
          </Button>
        </p>
      )}
      {text && (
        <>
          <p role="status">
            <strong>{text.headline}</strong>
            {text.lines.map((line) => (
              <span key={line}>
                <br />
                {line}
              </span>
            ))}
          </p>

          {text.canPair && !pairing && (
            <Button onClick={() => pair(false)} loading={busy}>
              Parear
            </Button>
          )}

          {pairing && (
            <div>
              {pairing.qr && (
                <p>
                  No celular: WhatsApp → Aparelhos conectados → Conectar um aparelho, e leia o código abaixo.
                  <br />
                  <img src={pairing.qr} alt="QR code para parear o WhatsApp" width="240" height="240" />
                </p>
              )}
              <Field label="Ou, só pelo celular: seu número com DDD" htmlFor="whatsapp-number">
                <input
                  id="whatsapp-number"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="11 99999-0000"
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                />
              </Field>
              <Button variant="secondary" onClick={() => pair(true)} loading={busy} disabled={number.replace(/\D/g, '').length < 10}>
                Pedir código
              </Button>
              {pairing.pairingCode && (
                <p>
                  Em "Conectar com número de telefone", digite: <strong aria-live="polite">{pairing.pairingCode}</strong>
                </p>
              )}
              <p className="field-hint">O WhatsApp aceita até 4 aparelhos conectados. Se já houver 4, tire um antes.</p>
            </div>
          )}

          {connected && data.isOwner && !groups && !people && (
            <Button variant="secondary" onClick={listGroups} loading={busy}>
              {data.group ? 'Trocar o grupo' : 'Escolher grupo'}
            </Button>
          )}
          {connected && data.isOwner && data.group && !groups && !people && data.members.length < 2 && (
            <>
              {' '}
              <Button variant="secondary" onClick={() => chooseGroup(data.group.jid)} loading={busy}>
                Dizer quem é quem
              </Button>
            </>
          )}

          {groups && (
            <fieldset>
              <legend>Qual é o grupo do casal?</legend>
              {groups.length === 0 && <p>Nenhum grupo encontrado no número.</p>}
              <ul className="whatsapp-group-list">
                {groups.map((g) => (
                  <li key={g.jid}>
                    <Button variant="secondary" onClick={() => chooseGroup(g.jid)} loading={busy}>
                      {g.name || 'Sem nome'} ({g.size} {g.size === 1 ? 'pessoa' : 'pessoas'})
                    </Button>
                  </li>
                ))}
              </ul>
              <Button variant="secondary" onClick={() => setGroups(null)}>
                Cancelar
              </Button>
            </fieldset>
          )}

          {people && (
            <fieldset>
              <legend>Quem é quem no grupo?</legend>
              <Field label="Você" htmlFor="whatsapp-owner">
                <select id="whatsapp-owner" value={owner} onChange={(e) => setOwner(e.target.value)}>
                  <option value="">Escolha</option>
                  {people.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name || p.phone || 'Sem nome'}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="O par" htmlFor="whatsapp-partner">
                <select id="whatsapp-partner" value={partner} onChange={(e) => setPartner(e.target.value)}>
                  <option value="">Escolha</option>
                  {people.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name || p.phone || 'Sem nome'}
                    </option>
                  ))}
                </select>
              </Field>
              <Button onClick={saveMembers} loading={busy} disabled={!owner || !partner || owner === partner}>
                Salvar
              </Button>{' '}
              <Button variant="secondary" onClick={() => setPeople(null)}>
                Cancelar
              </Button>
            </fieldset>
          )}

          {paired && !pairing && !groups && !people && (
            <div className="whatsapp-actions">
              {data.status !== 'app-only' && (
                <>
                  <Button variant="secondary" onClick={restart} loading={busy}>
                    Religar
                  </Button>{' '}
                </>
              )}
              <Button variant="secondary" onClick={toggleAppOnly} loading={busy}>
                {data.appOnly?.forced ? 'Desligar "só app"' : 'Ligar "só app"'}
              </Button>
            </div>
          )}

          {paired && data.group && !pairing && !groups && !people && (
            <form onSubmit={saveRobotName}>
              <Field label="Nome do robô no grupo (aparece depois do 🤖)" htmlFor="whatsapp-robot-name">
                <input
                  id="whatsapp-robot-name"
                  maxLength={20}
                  placeholder="Ex.: Sapo"
                  value={robotName ?? data.robotName ?? ''}
                  onChange={(e) => setRobotName(e.target.value)}
                />
              </Field>
              <Button type="submit" variant="secondary" loading={busy} disabled={robotName === null}>
                Salvar nome
              </Button>
            </form>
          )}

          {paired && data.group && !pairing && !groups && !people && (
            <form onSubmit={saveMorningTime}>
              <div className="field">
                <label className="field-checkbox" htmlFor="whatsapp-group-posts">
                  <input
                    type="checkbox"
                    id="whatsapp-group-posts"
                    checked={Boolean(data.groupPosts?.enabled)}
                    disabled={busy}
                    onChange={toggleGroupPosts}
                  />
                  Resumo da manhã e enquete de tarefas no grupo
                </label>
                <p className="field-hint">{groupPostsText(data)}</p>
              </div>
              <Field label="Horário do resumo (das 7h às 10h)" htmlFor="whatsapp-morning-time">
                <input
                  id="whatsapp-morning-time"
                  type="time"
                  min="07:00"
                  max="10:00"
                  value={morningTime ?? data.groupPosts?.morningTime ?? '07:00'}
                  onChange={(e) => setMorningTime(e.target.value)}
                />
              </Field>
              <Button type="submit" variant="secondary" loading={busy} disabled={morningTime === null}>
                Salvar horário
              </Button>
            </form>
          )}

          {text.outages.length > 0 && (
            <details>
              <summary>Últimas quedas</summary>
              <ul>
                {text.outages.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </section>
  );
}
