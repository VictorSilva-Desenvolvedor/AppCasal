import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { Button, ConfirmDialog, Field } from '../../components/ui/index.js';
import { api } from '../../services/api.js';
import { useToast } from '../../hooks/useToast.js';
import { isWebPushSupported } from '../../hooks/usePushSubscription.js';
import { PushNotificationToggle } from './PushNotificationToggle.jsx';
import { FcmTestButton } from './FcmTestButton.jsx';
import {
  adjustmentLine,
  adjustmentReason,
  adjustmentState,
  adjustmentsEmpty,
  canUndo,
  mutedGroupsLine,
  LEVELS,
  PAUSE_MINUTES,
  SOUND_CHOICES,
  TONES,
  countLabel,
  estimateLine,
  formatHour,
  isPaused,
  isValidTime,
  pauseLabel,
  soundHint,
  toggleType,
} from './avisosUtils.js';

// Página "Avisos" (ajustes-de-avisos). Só o funcional, com os componentes que
// já existem: a tela de Configurações vai ser refeita no redesign.
// Cada toque grava na hora; se falhar, o controle volta ao valor de antes.

// Os avisos estão bloqueados neste aparelho? 'blocked', 'ok' ou 'unsupported'.
function useDeviceState() {
  const [state, setState] = useState('ok');
  useEffect(() => {
    let cancelled = false;
    async function check() {
      if (Capacitor.isNativePlatform()) {
        const status = await PushNotifications.checkPermissions();
        if (!cancelled) setState(status.receive === 'denied' ? 'blocked' : 'ok');
        return;
      }
      if (!isWebPushSupported()) setState('unsupported');
      else if (Notification.permission === 'denied') setState('blocked');
    }
    check().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  return state;
}

function CheckboxRow({ id, label, checked, disabled, onChange, hint }) {
  return (
    <div className="field">
      <label className="field-checkbox" htmlFor={id}>
        <input type="checkbox" id={id} checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
        <span>
          {label}
          {hint && (
            <>
              <br />
              <small className="field-hint">{hint}</small>
            </>
          )}
        </span>
      </label>
    </div>
  );
}

function RadioRow({ name, value, checked, label, hint, onChange }) {
  const id = `${name}-${value}`;
  return (
    <div className="field">
      <label className="field-checkbox" htmlFor={id}>
        <input type="radio" id={id} name={name} value={value} checked={checked} onChange={() => onChange(value)} />
        <span>
          <strong>{label}</strong>
          {hint && (
            <>
              <br />
              <small className="field-hint">{hint}</small>
            </>
          )}
        </span>
      </label>
    </div>
  );
}

function FamilyBlock({ family, hasPartner, onFamily, onType, onSound }) {
  const partnerless = family.letter === 'E' && !hasPartner;
  return (
    <div className="avisos-family">
      <CheckboxRow
        id={`familia-${family.letter}`}
        label={`${family.name} (${countLabel(family)})`}
        hint={partnerless ? 'Vale quando você convidar seu par.' : family.examples}
        checked={family.on && !partnerless}
        disabled={partnerless}
        onChange={(on) => onFamily(family, on)}
      />
      {!partnerless && (
        <details className="avisos-more">
          <summary>Mais opções</summary>
          <Field label="Como toca" htmlFor={`som-${family.letter}`}>
            <select id={`som-${family.letter}`} value={family.sound} onChange={(e) => onSound(family, e.target.value)}>
              {SOUND_CHOICES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </Field>
          <p className="field-hint">{soundHint(family.suggested)}</p>
          {family.types.map((type) => (
            <CheckboxRow
              key={type.code}
              id={`tipo-${type.code}`}
              label={type.label}
              checked={type.on}
              disabled={!family.on}
              onChange={(on) => onType(type, on)}
            />
          ))}
        </details>
      )}
    </div>
  );
}

// "Como estão meus avisos" (medir-avisos): o que o motor mudou, com o motivo
// e "Desfazer", e o interruptor "Ajustar sozinho". Sem números da semana
// (decisão do usuário, 17/12/2026).
function TuningBlock({ autoTune, onToggle }) {
  const { showToast } = useToast();
  const [list, setList] = useState(null);
  const [busy, setBusy] = useState(null);

  useEffect(() => {
    api
      .getNotifyAdjustments()
      .then(setList)
      .catch(() => setList([]));
  }, []);

  async function undo(adj) {
    setBusy(adj.id);
    try {
      const updated = await api.undoNotifyAdjustment(adj.id);
      setList((items) => items.map((a) => (a.id === adj.id ? updated : a)));
      showToast('Desfeito', 'success');
    } catch (err) {
      showToast(`Não deu para desfazer: ${err.message}`, 'error');
    } finally {
      setBusy(null);
    }
  }

  const now = new Date();
  return (
    <div className="card settings-form">
      <h3>Como estão meus avisos</h3>
      <CheckboxRow
        id="ajustar-sozinho"
        label="Ajustar sozinho"
        hint="O app muda o horário de avisos que você não costuma ver e põe em descanso os que você ignora. Você é avisado na conversa e pode desfazer."
        checked={autoTune}
        onChange={onToggle}
      />
      {list === null && <p>Carregando…</p>}
      {list && list.length === 0 && <p className="field-hint">{adjustmentsEmpty(autoTune)}</p>}
      {list && list.length > 0 && (
        <ul>
          {list.map((adj) => (
            <li key={adj.id}>
              <p>
                <strong>{adjustmentLine(adj)}</strong>
                {adjustmentState(adj, now) && ` · ${adjustmentState(adj, now)}`}
                <br />
                <small className="field-hint">{adjustmentReason(adj)}</small>
              </p>
              {canUndo(adj, now) && (
                <Button type="button" onClick={() => undo(adj)} disabled={busy === adj.id}>
                  Desfazer
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function AvisosPage() {
  const { showToast } = useToast();
  const [settings, setSettings] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [quietStart, setQuietStart] = useState('22:00');
  const [quietEnd, setQuietEnd] = useState('04:30');
  const [confirmRobotOff, setConfirmRobotOff] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const current = useRef(null);
  const device = useDeviceState();

  const apply = useCallback((next) => {
    current.current = next;
    setSettings(next);
    setQuietStart(next.quietStart || '22:00');
    setQuietEnd(next.quietEnd || '04:30');
  }, []);

  useEffect(() => {
    api
      .getSettings()
      .then(apply)
      .catch((err) => setLoadError(err.message));
  }, [apply]);

  // A faixa de pausa some sozinha quando a pausa acaba.
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30 * 1000);
    return () => clearInterval(id);
  }, []);

  // Grava na hora. `optimistic` muda a tela antes da resposta; se falhar,
  // volta ao que era.
  async function save(patch, optimistic) {
    const before = current.current;
    if (optimistic) apply(optimistic(before));
    try {
      apply(await api.updateSettings(patch));
      showToast('Salvo', 'success');
    } catch (err) {
      apply(before);
      showToast(`Não deu para salvar: ${err.message}`, 'error');
    }
  }

  const withNotify = (change) => (s) => ({ ...s, notify: { ...s.notify, ...change } });
  const withFamilies = (change) => (s) => ({
    ...s,
    notify: { ...s.notify, ...change },
    notifyCatalog: {
      ...s.notifyCatalog,
      families: s.notifyCatalog.families.map((f) => ({
        ...f,
        on: change.families?.[f.letter] ?? f.on,
        sound: change.sound?.[f.letter] ?? f.sound,
        types: change.mutedTypes ? f.types.map((t) => ({ ...t, on: !change.mutedTypes.includes(t.code) })) : f.types,
      })),
    },
  });

  if (!settings) {
    return (
      <section className="view">
        <h2>Avisos</h2>
        <p>{loadError ? `Não deu para carregar: ${loadError}` : 'Carregando…'}</p>
      </section>
    );
  }

  const { notify, notifyCatalog: catalog } = settings;
  const paused = isPaused(settings.pausedUntil, now);
  const families = catalog.families;
  const allOff = families.every((f) => !f.on);

  function setFamily(family, on) {
    if (family.letter === 'G' && !on) {
      setConfirmRobotOff(true);
      return;
    }
    const families = { ...notify.families, [family.letter]: on };
    save({ notify: { families: { [family.letter]: on } } }, withFamilies({ families }));
  }

  function setType(type, on) {
    const mutedTypes = toggleType(notify.mutedTypes, type.code, on);
    save({ notify: { mutedTypes } }, withFamilies({ mutedTypes }));
  }

  function setSound(family, value) {
    const sound = { ...notify.sound, [family.letter]: value };
    save({ notify: { sound: { [family.letter]: value } } }, withFamilies({ sound }));
  }

  function saveTime(field, value, setLocal) {
    if (!isValidTime(value)) {
      showToast('Hora inválida. Use o formato 22:00.', 'error');
      setLocal(settings[field]);
      return;
    }
    if (value === settings[field]) return;
    save({ [field]: value }, (s) => ({ ...s, [field]: value }));
  }

  return (
    <section className="view">
      <p>
        <Link to="/app/configuracoes">← Configurações</Link>
      </p>
      <h2>Avisos</h2>

      {(device === 'blocked' || paused) && (
        <div className="card settings-form" role="status">
          {device === 'blocked' && (
            <p>
              Os avisos estão bloqueados neste aparelho. Para liberar, abra as configurações do{' '}
              {Capacitor.isNativePlatform() ? 'Android → Apps → AppCasal → Notificações' : 'navegador, no cadeado ao lado do endereço'}{' '}
              e permita as notificações.
            </p>
          )}
          {paused && <p>{pauseLabel(settings.pausedUntil)}.</p>}
        </div>
      )}

      <div className="card settings-form">
        <h3>Agora</h3>
        {paused ? (
          <Button type="button" onClick={() => save({ pauseMinutes: 0 }, (s) => ({ ...s, pausedUntil: null }))}>
            Retomar agora
          </Button>
        ) : (
          <Button type="button" onClick={() => save({ pauseMinutes: PAUSE_MINUTES })}>
            Pausar por 2 horas
          </Button>
        )}
        <p className="field-hint">Na pausa, só o compromisso de hora marcada chega, e sem som.</p>
      </div>

      <div className="card settings-form">
        <h3>Quanto</h3>
        <div role="radiogroup" aria-label="Quantidade de avisos">
          {LEVELS.map((level) => (
            <RadioRow
              key={level.value}
              name="nivel"
              value={level.value}
              checked={notify.level === level.value}
              label={`${level.label} · ${estimateLine(catalog.estimates?.[level.value])}`}
              hint={level.hint}
              onChange={(value) => save({ notify: { level: value } }, withNotify({ level: value }))}
            />
          ))}
        </div>
      </div>

      <div className="card settings-form">
        <h3>À noite</h3>
        <CheckboxRow
          id="silencio-ligado"
          label={`Silêncio à noite, das ${formatHour(settings.quietStart)} às ${formatHour(settings.quietEnd)}`}
          checked={settings.quietEnabled !== false}
          onChange={(on) => save({ quietEnabled: on }, (s) => ({ ...s, quietEnabled: on }))}
        />
        {settings.quietEnabled !== false && (
          <>
            <Field label="Começa às" htmlFor="silencio-inicio">
              <input
                type="time"
                id="silencio-inicio"
                value={quietStart}
                onChange={(e) => setQuietStart(e.target.value)}
                onBlur={() => saveTime('quietStart', quietStart, setQuietStart)}
              />
            </Field>
            <Field label="Termina às" htmlFor="silencio-fim">
              <input
                type="time"
                id="silencio-fim"
                value={quietEnd}
                onChange={(e) => setQuietEnd(e.target.value)}
                onBlur={() => saveTime('quietEnd', quietEnd, setQuietEnd)}
              />
            </Field>
            <CheckboxRow
              id="silencio-hora-marcada"
              label="Compromisso com hora marcada avisa mesmo assim"
              checked={notify.timedBreaksQuiet}
              onChange={(on) => save({ notify: { timedBreaksQuiet: on } }, withNotify({ timedBreaksQuiet: on }))}
            />
            <p className="field-hint">O resumo da manhã e o fechamento do dia acompanham o seu silêncio.</p>
          </>
        )}
      </div>

      <div className="card settings-form">
        <h3>O que avisar</h3>
        {allOff && <p className="error-text">Com tudo desligado, nenhum aviso vai chegar.</p>}
        {families.map((family) => (
          <FamilyBlock
            key={family.letter}
            family={family}
            hasPartner={catalog.hasPartner}
            onFamily={setFamily}
            onType={setType}
            onSound={setSound}
          />
        ))}
        <p className="field-hint">
          O sino do app continua guardando tudo. Se um grupo de avisos foi silenciado nas configurações do Android, só
          lá dá para voltar o som.
        </p>
      </div>

      {catalog.toneAvailable && (
        <div className="card settings-form">
          <h3>Como fala</h3>
          <p className="field-hint">
            Muda só a segunda linha do aviso. O título, os nomes e os horários vêm sempre do app.
          </p>
          <div role="radiogroup" aria-label="Tom dos avisos">
            {TONES.map((tone) => (
              <RadioRow
                key={tone.value}
                name="tom"
                value={tone.value}
                checked={notify.tone === tone.value}
                label={tone.label}
                hint={tone.example}
                onChange={(value) => save({ notify: { tone: value } }, withNotify({ tone: value }))}
              />
            ))}
          </div>
        </div>
      )}

      <TuningBlock
        autoTune={notify.autoTune !== false}
        onToggle={(on) => save({ notify: { autoTune: on } }, withNotify({ autoTune: on }))}
      />

      <div className="card settings-form">
        <h3>Este aparelho</h3>
        {mutedGroupsLine(settings.deviceState?.mutedGroups) && <p>{mutedGroupsLine(settings.deviceState.mutedGroups)}</p>}
        <p>
          {device === 'unsupported'
            ? 'Este navegador não recebe avisos. Use o app no celular.'
            : 'Ative os avisos aqui e mande um aviso de teste para conferir.'}
        </p>
      </div>
      <PushNotificationToggle />
      <FcmTestButton />

      <ConfirmDialog
        open={confirmRobotOff}
        title="Desligar os avisos do robô?"
        message="Sem o aviso, a pergunta do robô vence sem resposta e ele grava o palpite dele."
        confirmLabel="Desligar"
        onCancel={() => setConfirmRobotOff(false)}
        onConfirm={() => {
          setConfirmRobotOff(false);
          const next = { ...notify.families, G: false };
          save({ notify: { families: { G: false } } }, withFamilies({ families: next }));
        }}
      />
    </section>
  );
}
