import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button, Icon, IconButton, Modal } from '../../components/ui/index.js';
import { NotificationBell } from '../../components/layout/NotificationBell.jsx';
import { BottomNav } from '../../components/layout/BottomNav.jsx';
import { useLayout } from '../../hooks/useLayout.js';
import { useAuth } from '../../hooks/useAuth.js';
import { useTheme } from '../../hooks/useTheme.js';
import { useToast } from '../../hooks/useToast.js';
import { useCalendarData } from '../../hooks/useCalendarData.js';
import { usePendingIds } from '../../hooks/usePendingIds.js';
import { api } from '../../services/api.js';
import { APP_MODULES } from '../../constants/appModules.js';
import { personColorFor, personTextColorFor } from '../calendar/calendarUtils.js';
import { CouplePairing } from '../lobby/CouplePairing.jsx';
import { HabitCheckinForm } from '../habitos/HabitCheckinForm.jsx';
import {
  buildStrip,
  dayBands,
  tapAction,
  mergeConversation,
  lastUndoable,
  pollDelay,
  robotAnimation,
  reviewRows,
  greeting,
  changesAppearance,
} from './inicioUtils.js';
import { HojeStrip } from './HojeStrip.jsx';
import { Conversa } from './Conversa.jsx';
import { AtalhosRapidos } from './AtalhosRapidos.jsx';
import { FolhaEmocao } from './FolhaEmocao.jsx';
import { FolhaLista } from './FolhaLista.jsx';
import { listFromSearch } from './listaMarcavel.js';
import { useEmotionAsk } from './useEmotionAsk.js';
import { whatsappBanner } from '../settings/whatsappUtils.js';

const SP_TIME = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const SP_DATE = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'long', day: 'numeric', month: 'long' });

function newClientId() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function Avatar({ users, person }) {
  if (!person) {
    return (
      <span className="inicio-avatar is-empty" aria-hidden="true">
        <Icon name="plus" />
      </span>
    );
  }
  return (
    <span
      className="inicio-avatar"
      aria-hidden="true"
      style={{ '--person': personColorFor(users, person.id), '--person-ink': personTextColorFor(users, person.id) }}
    >
      {person.name?.[0]?.toUpperCase()}
    </span>
  );
}

// Tela inicial (22/12/2026: a conversa primeiro). Visual da Lagoa: topo curvo
// e enxuto no musgo com o casal, a saudação e o progresso do dia; logo abaixo
// a conversa com o sapo (últimas falas e o campo à vista), depois "Meu dia"
// (só os itens de quem está usando) e os atalhos.
export function InicioPage() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme, reloadSettings } = useTheme();
  const { showToast } = useToast();
  const { users } = useCalendarData();
  const navigate = useNavigate();
  const { isPending, run } = usePendingIds();
  const isDark = theme === 'dark';
  // A barra inferior do celular também no Início (a casca do resto do app
  // não envolve esta tela); o "Mais" abre "A casa".
  // Na web (a partir de 769 px) o Início fica dentro da casca: a lateral e o
  // cabeçalho já têm o sino, o tema e o casal; aqui ficam a saudação, a
  // conversa encaixada numa coluna alta e, ao lado, o dia (22/12/2026).
  const layout = useLayout();
  const isMobile = layout === 'mobile';
  const web = !isMobile;

  // ---- faixa "hoje"
  const [today, setToday] = useState(null);
  const [todayState, setTodayState] = useState('loading');
  const loadToday = useCallback(async () => {
    try {
      const data = await api.getToday();
      setToday(data);
      setTodayState('ready');
    } catch {
      setTodayState((s) => (s === 'ready' ? 'ready' : 'error'));
    }
  }, []);
  useEffect(() => {
    loadToday();
  }, [loadToday]);

  // ---- faixa do WhatsApp do robô (whatsapp-na-vps): só quando há problema.
  // Quem não é do espaço dono do número recebe 404 e não vê nada.
  const [whatsapp, setWhatsapp] = useState(null);
  useEffect(() => {
    let stopped = false;
    async function loadWhatsapp() {
      if (document.visibilityState !== 'visible') return;
      try {
        const data = await api.getWhatsappStatus();
        if (!stopped) setWhatsapp(data);
      } catch {
        if (!stopped) setWhatsapp(null);
      }
    }
    loadWhatsapp();
    const timer = setInterval(loadWhatsapp, 2 * 60 * 1000);
    document.addEventListener('visibilitychange', loadWhatsapp);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', loadWhatsapp);
    };
  }, []);
  const whatsappNotice = whatsappBanner(whatsapp);

  const me = today?.me ?? String(user?._id ?? user?.id ?? '');
  const people = today?.people ?? [];
  const meP = people.find((p) => p.id === me) ?? (user ? { id: me, name: user.name } : null);
  const partner = people.find((p) => p.id !== me) ?? null;
  const nameOf = useCallback((id) => people.find((p) => p.id === id)?.name, [people]);
  // A hora de São Paulo, renovada a cada minuto: muda a faixa do "Meu dia".
  const [nowTime, setNowTime] = useState(() => SP_TIME.format(new Date()));
  useEffect(() => {
    const timer = setInterval(() => setNowTime(SP_TIME.format(new Date())), 60 * 1000);
    return () => clearInterval(timer);
  }, []);
  const strip = useMemo(() => (today ? buildStrip(today, nowTime) : null), [today, nowTime]);
  const bands = useMemo(() => (strip ? dayBands(strip.mine, nowTime) : null), [strip, nowTime]);

  // ---- folha marcável aberta pelo aviso (`?marcar=tarefas-manha`, 23/12/2026).
  // A marca sai do endereço junto com as outras (noticeOpen.withoutOpenParams).
  const location = useLocation();
  const [noticeList, setNoticeList] = useState(null);
  useEffect(() => {
    const wanted = listFromSearch(location.search);
    if (wanted) setNoticeList(wanted);
  }, [location.key, location.search]);

  // ---- conversa
  const [serverMessages, setServerMessages] = useState([]);
  const [convState, setConvState] = useState('loading');
  const [localSends, setLocalSends] = useState([]);
  const loadConversation = useCallback(async () => {
    try {
      const data = await api.getBotConversation();
      setServerMessages(data.messages || []);
      setConvState('ready');
    } catch {
      setConvState((s) => (s === 'ready' ? 'ready' : 'error'));
    }
  }, []);

  // Leitura de tempos em tempos: parada com a tela escondida, imediata ao voltar.
  const timerRef = useRef(null);
  useEffect(() => {
    let stopped = false;
    function schedule(cameBack) {
      clearTimeout(timerRef.current);
      const delay = pollDelay({ visible: document.visibilityState === 'visible', cameBack });
      if (delay === null || stopped) return;
      timerRef.current = setTimeout(async () => {
        await loadConversation();
        if (cameBack) loadToday();
        schedule(false);
      }, delay);
    }
    loadConversation().then(() => schedule(false));
    function onVisibility() {
      schedule(document.visibilityState === 'visible');
    }
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stopped = true;
      clearTimeout(timerRef.current);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [loadConversation, loadToday]);

  const messages = useMemo(() => mergeConversation(serverMessages, localSends), [serverMessages, localSends]);
  const undoTarget = useMemo(() => lastUndoable(serverMessages, me), [serverMessages, me]);

  // ---- robô
  const [sendingSince, setSendingSince] = useState(null);
  const [robotEvent, setRobotEvent] = useState(null);
  const [clock, setClock] = useState(Date.now());
  useEffect(() => {
    if (sendingSince === null) return undefined;
    const id = setInterval(() => setClock(Date.now()), 500);
    return () => clearInterval(id);
  }, [sendingSince]);
  const openQuestion = Boolean(today?.pending);
  const robot = robotAnimation({ sendingSince, now: clock, event: robotEvent, openQuestion });

  // ---- pergunta do robô respondida pela resposta ligada (replyTo)
  const [replyTo, setReplyTo] = useState(null);

  // ---- desfazer
  const [undoConfirm, setUndoConfirm] = useState(null);
  const undo = useCallback(
    async (messageId, confirm = false) => {
      try {
        const out = await api.undoBotMessage(messageId, { confirm });
        if (out.status === 'needsConfirmation') {
          setUndoConfirm({ messageId, changes: out.changes || [] });
          return;
        }
        setUndoConfirm(null);
        if (out.status === 'undone') {
          setRobotEvent('undone');
          // O desfeito pode ter sido a aparência: relê para voltar na hora.
          reloadSettings();
          showToast('Desfeito', 'success');
        } else {
          showToast(out.refusals?.[0] || 'Não deu para desfazer', 'error');
        }
      } catch (err) {
        showToast(err.message || 'Não deu para desfazer', 'error');
      }
      loadConversation();
      loadToday();
    },
    [showToast, loadConversation, loadToday, reloadSettings],
  );

  // ---- enviar
  const deliver = useCallback(
    async ({ clientId, text, replyTo: linked }) => {
      setSendingSince(Date.now());
      setClock(Date.now());
      setRobotEvent(null);
      try {
        const result = await api.sendBotMessage({ text, clientId, replyTo: linked || undefined });
        await loadConversation();
        setLocalSends((prev) => prev.filter((l) => l.clientId !== clientId));
        setRobotEvent(['done', 'asked', 'not_understood', 'error', 'answered'].includes(result.outcome) ? result.outcome : null);
        if (result.actions?.length) {
          loadToday();
          if (changesAppearance(result.actions)) reloadSettings();
          showToast(result.reply || 'Feito', 'success', {
            action: { label: 'Desfazer', onClick: () => undo(result.messageId) },
            duration: 8000,
          });
        }
      } catch {
        setLocalSends((prev) => prev.map((l) => (l.clientId === clientId ? { ...l, status: 'failed' } : l)));
        setRobotEvent('error');
      } finally {
        setSendingSince(null);
      }
    },
    [loadConversation, loadToday, showToast, undo, reloadSettings],
  );

  function send(text) {
    const entry = { clientId: newClientId(), text, authorId: me, createdAt: new Date().toISOString(), status: 'sending', replyTo };
    setLocalSends((prev) => [...prev, entry]);
    setReplyTo(null);
    deliver(entry);
  }

  function retry(message) {
    if (message.local) {
      const entry = localSends.find((l) => l.clientId === message.clientId);
      if (!entry) return;
      setLocalSends((prev) => prev.map((l) => (l.clientId === entry.clientId ? { ...l, status: 'sending' } : l)));
      deliver(entry);
      return;
    }
    send(message.text);
  }

  // ---- toques na faixa
  const [quantityHabit, setQuantityHabit] = useState(null);
  async function handleTap(item) {
    const action = tapAction(item, me);
    // Abre o Calendário já na edição simples do compromisso, no dia certo
    // (mesmo endereço do aviso: ?item=&dia=).
    if (action.type === 'openCalendar') {
      const params = new URLSearchParams({ item: String(action.id) });
      if (action.day) params.set('dia', action.day);
      return navigate(`/app/calendario?${params.toString()}`);
    }
    if (action.type === 'openHabits') return navigate('/app/habitos');
    if (action.type === 'none') {
      showToast('Esse é do seu par', 'warning');
      return undefined;
    }
    if (action.type === 'quantityForm') {
      const habit = today.habits.find((h) => h.id === action.habitId);
      setQuantityHabit({ _id: habit.id, goalType: habit.goalType, emoji: habit.emoji, unit: habit.unit, name: habit.name });
      return undefined;
    }
    return run(item.key, async () => {
      try {
        if (action.type === 'toggleTask') await api.toggleTaskItem(action.id);
        else if (action.type === 'checkin') await api.createHabitCheckin({ habit: action.habitId, day: today.day });
        else if (action.type === 'uncheck') await api.deleteHabitCheckin(action.checkinId);
        await loadToday();
      } catch (err) {
        showToast(err.message || 'Não deu para marcar', 'error');
      }
    });
  }

  // ---- confira
  const [confiraOpen, setConfiraOpen] = useState(false);
  const rows = reviewRows(today?.review);
  async function confirmRow(row) {
    await run(`review:${row.id}`, async () => {
      try {
        await api.confirmBotReview(row.id);
        await loadToday();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }

  // ---- casa (módulos, par e sair)
  const [casaOpen, setCasaOpen] = useState(false);
  const [pairingOpen, setPairingOpen] = useState(false);
  const peopleLoaded = Boolean(today);

  // ---- folha de emoções: sobe sozinha uma vez por faixa, depois de a faixa
  // "hoje" carregar, nunca por cima de outra coisa (emocoes-popup).
  const emotion = useEmotionAsk({
    userId: me,
    ready: todayState === 'ready',
    busy: () => openQuestion || Boolean(replyTo) || sendingSince !== null,
  });

  // Tudo o que vem depois da conversa: no celular segue na mesma coluna; na
  // web vira a coluna do lado.
  const side = (
    <>
      {whatsappNotice && (
        <Link to="/app/configuracoes" className="inicio-whatsapp-banner" role="status">
          {whatsappNotice}
        </Link>
      )}

      {peopleLoaded && !partner && (
        <section className="inicio-welcome" aria-labelledby="inicio-welcome-title">
          <h2 id="inicio-welcome-title">Bem-vindos ao AppCasal</h2>
          <p>O app é do casal: traga seu par para o mesmo espaço, e o robô anota para os dois.</p>
          <Button onClick={() => setPairingOpen(true)}>Convidar seu par</Button>
        </section>
      )}

      <HojeStrip
        state={todayState}
        bands={bands}
        isPending={isPending}
        onTap={handleTap}
        onRetry={() => {
          setTodayState('loading');
          loadToday();
        }}
      />

      <AtalhosRapidos me={meP} partner={partner} day={today?.day} onSaved={loadToday} onEmotion={emotion.openSheet} />
    </>
  );

  return (
    <div className={`inicio-page${isMobile ? ' has-bottom-nav' : ` is-web is-${layout}`}`}>
      <div className="inicio-topo">
      {!web && (
      <header className="inicio-header">
        <button type="button" className="inicio-couple" onClick={() => setCasaOpen(true)} aria-label="Abrir a casa: módulos e conta">
          <span className="inicio-avatars">
            <Avatar users={users} person={meP} />
            <Avatar users={users} person={partner} />
          </span>
          <span className="inicio-couple-names">{partner ? `${meP?.name ?? ''} & ${partner.name}` : (meP?.name ?? '')}</span>
        </button>
        <div className="inicio-header-actions">
          <NotificationBell />
          <IconButton
            title={isDark ? 'Usar tema claro' : 'Usar tema escuro'}
            aria-label={isDark ? 'Usar tema claro' : 'Usar tema escuro'}
            onClick={toggleTheme}
          >
            <Icon name={isDark ? 'sun' : 'moon'} />
          </IconButton>
          <IconButton title="A casa" aria-label="A casa" onClick={() => setCasaOpen(true)}>
            <Icon name="menu" />
          </IconButton>
        </div>
      </header>
      )}

        <div className="inicio-day">
          <h1 className="inicio-date">
            <span className="inicio-ola">{greeting(SP_TIME.format(new Date()))}</span>{' '}
            <span className="inicio-date-day">{SP_DATE.format(new Date())}</span>
          </h1>
          {(rows.length > 0 || (strip && strip.summary.total > 0)) && (
            <div className="inicio-progresso">
              {strip && strip.summary.total > 0 && (
                <>
                  <span className="inicio-summary">
                    {strip.summary.done} de {strip.summary.total} feitos
                  </span>
                  <span className="inicio-progresso-trilho" aria-hidden="true">
                    <span style={{ width: `${Math.round((strip.summary.done / strip.summary.total) * 100)}%` }} />
                  </span>
                </>
              )}
              {rows.length > 0 && (
                <button type="button" className="inicio-confira" onClick={() => setConfiraOpen(true)}>
                  Confira {today.review.count}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <main className="inicio-main">
        <Conversa
          messages={messages}
          me={me}
          nameOf={nameOf}
          state={convState}
          robot={robot}
          onRobotEnd={() => setRobotEvent(null)}
          onSend={send}
          onRetry={retry}
          onUndo={(id) => undo(id)}
          onUndoLast={() => undoTarget && undo(undoTarget.id)}
          hasUndoLast={Boolean(undoTarget)}
          replyTo={replyTo}
          onAnswer={(pendingId) => setReplyTo(pendingId)}
          onCancelReply={() => setReplyTo(null)}
          onListChanged={loadToday}
          docked={web}
        />

        {web ? <aside className="inicio-lado" aria-label="O seu dia">{side}</aside> : side}
      </main>

      <Modal open={casaOpen} onClose={() => setCasaOpen(false)} title="A casa">
        <nav aria-label="Módulos do aplicativo">
          <ul className="inicio-casa-list">
            {APP_MODULES.map((m) => (
              <li key={m.to}>
                <Link to={m.to} className="inicio-casa-link">
                  <Icon name={m.icon} /> {m.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="modal-actions">
          {!partner && (
            <Button
              variant="secondary"
              onClick={() => {
                setCasaOpen(false);
                setPairingOpen(true);
              }}
            >
              Convidar seu par
            </Button>
          )}
          <Button variant="secondary" onClick={logout}>
            Sair
          </Button>
        </div>
      </Modal>

      <CouplePairing open={pairingOpen} onClose={() => setPairingOpen(false)} />

      <FolhaEmocao open={emotion.open} onClose={emotion.closeSheet} />

      <FolhaLista request={noticeList} me={me} onClose={() => setNoticeList(null)} onChanged={loadToday} />

      <Modal open={Boolean(quantityHabit)} onClose={() => setQuantityHabit(null)} title={quantityHabit ? `${quantityHabit.emoji || ''} ${quantityHabit.name}` : ''}>
        {quantityHabit && (
          <HabitCheckinForm
            habit={quantityHabit}
            day={today.day}
            onSaved={() => {
              setQuantityHabit(null);
              loadToday();
            }}
            onCancel={() => setQuantityHabit(null)}
          />
        )}
      </Modal>

      <Modal open={confiraOpen} onClose={() => setConfiraOpen(false)} title="Confira o que o robô fez">
        {rows.length ? (
          <ul className="inicio-confira-list">
            {rows.map((row) => (
              <li key={row.id}>
                <span>{row.label}</span>
                <span className="inicio-confira-actions">
                  <Button variant="secondary" className="inicio-btn-sm" loading={isPending(`review:${row.id}`)} onClick={() => confirmRow(row)}>
                    Está certo
                  </Button>
                  {row.canUndo && (
                    <Button variant="secondary" className="inicio-btn-sm" onClick={() => undo(row.messageId)}>
                      Desfazer
                    </Button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="inicio-muted">Nada para conferir.</p>
        )}
      </Modal>

      <Modal open={Boolean(undoConfirm)} onClose={() => setUndoConfirm(null)} title="Desfazer?">
        {undoConfirm && (
          <>
            <p>Isso foi há mais de 3 dias. Desfazer vai:</p>
            <ul className="inicio-changes">
              {undoConfirm.changes.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
            <div className="modal-actions">
              <Button variant="secondary" onClick={() => setUndoConfirm(null)}>
                Manter
              </Button>
              <Button variant="danger" onClick={() => undo(undoConfirm.messageId, true)}>
                Desfazer
              </Button>
            </div>
          </>
        )}
      </Modal>
      {isMobile && <BottomNav moreOpen={casaOpen} onMore={() => setCasaOpen((open) => !open)} />}
    </div>
  );
}
