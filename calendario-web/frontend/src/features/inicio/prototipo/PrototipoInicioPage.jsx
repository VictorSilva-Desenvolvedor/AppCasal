// PROTÓTIPO DESCARTÁVEL (chat-inicio, Missão 7). Não é a tela final: serve
// para o dono escolher entre as três variações. Apagar esta pasta, a rota
// /app/prototipo-inicio de App.jsx e public/prototipo-robo/ depois da escolha.
//
// Endereço: /app/prototipo-inicio?v=a|b|c
//   &estado=normal|cheio|vazio|sempar   dados do dia (cheio = 12 itens)
//   &aba=hoje|conversa                  variação C
//   &aberta=1                           faixa expandida (A) ou conversa crescida (B)
//   &painel=casa|compromisso            folha "A casa" ou formulário de compromisso
//   &rosto=bastidor|retalho|novelo      rosto do robô (padrão: um por variação)
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Icon, IconButton } from '../../../components/ui/index.js';
import { NotificationBell } from '../../../components/layout/NotificationBell.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { useTheme } from '../../../hooks/useTheme.js';
import { APP_MODULES } from '../../../constants/appModules.js';
import { api } from '../../../services/api.js';
import { personColorFor } from '../../calendar/calendarUtils.js';
import { buildStrip, lastUndoable, mergeConversation, messageMark } from '../inicioUtils.js';
import './prototipo.css';

const FACE_BY_VARIATION = { a: 'bastidor', b: 'retalho', c: 'novelo' };
const QUICK = [
  { id: 'evento', label: 'Compromisso', icon: 'calendar' },
  { id: 'tarefa', label: 'Tarefa', icon: 'habit-list-check' },
  { id: 'gasto', label: 'Gasto', icon: 'wallet' },
  { id: 'humor', label: 'Como estou', icon: 'smile' },
  { id: 'desfazer', label: 'Desfazer último', icon: 'rotate-ccw' },
];
const VISIBLE_OPEN = 5;
const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

function nowTimeSP() {
  return new Date().toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
}

function fixture(today, estado) {
  if (estado === 'vazio') return { ...today, events: [], habits: [], tasks: [] };
  if (estado === 'sempar') {
    const me = today.people.find((p) => p.id === today.me) || today.people[0];
    return { ...today, people: [me], events: [], habits: [], tasks: [] };
  }
  if (estado === 'cheio') {
    const extra = ['Tirar o frango do freezer', 'Pagar o boleto da escola', 'Ligar para a vó', 'Trocar a areia do gato', 'Separar roupa para lavar', 'Responder o síndico', 'Guardar a louça'];
    const tasks = [
      ...today.tasks,
      ...extra.map((title, i) => ({ id: `x${i}`, title, kind: 'diaria', period: 'dia-todo', belongsTo: today.me, completed: i > 4, completedBy: i > 4 ? today.me : null })),
    ];
    return { ...today, tasks };
  }
  return today;
}

function personStyle(users, id) {
  return { '--person': personColorFor(users, id) };
}

// O "feito": ponto-cruz na cor de quem fez; cruzado com as duas cores quando
// os dois fizeram. Vazio: a célula de aida.
function Stitch({ doneBy, users }) {
  const [a, b] = doneBy;
  return (
    <span
      className={`pi-stitch${a ? ' is-done' : ''}`}
      style={a ? { '--leg1': personColorFor(users, a), '--leg2': personColorFor(users, b || a) } : undefined}
      aria-hidden="true"
    />
  );
}

function StripRow({ item, users, partnerName }) {
  const meta =
    item.kind === 'event'
      ? item.time
        ? null
        : 'dia todo'
      : item.quantity
        ? `${item.value} de ${item.target} ${item.unit || ''}`.trim()
        : item.habitType && item.habitType !== 'individual'
          ? 'hábito dos dois'
          : item.kind === 'habit'
            ? 'hábito'
            : item.taskKind === 'unica'
              ? 'avulsa'
              : null;
  const viewOnly = item.kind === 'habit' && !item.mineToMark;
  return (
    <li className={`pi-row${item.done ? ' is-done' : ''}${item.past ? ' is-past' : ''}`}>
      <button type="button" className="pi-row-btn" aria-label={`${item.title}${item.done ? ', feito' : ''}`} disabled={viewOnly}>
        {item.kind === 'event' ? <span className="pi-row-time">{item.time || '—'}</span> : <Stitch doneBy={item.doneBy} users={users} />}
        <span className="pi-row-title">{item.title}</span>
        {meta && <span className="pi-row-meta">{viewOnly ? `só ${partnerName} marca` : meta}</span>}
      </button>
    </li>
  );
}

function StripList({ items, users, partnerName, showAll }) {
  const open = items.filter((i) => !i.done);
  const done = items.filter((i) => i.done);
  const visible = showAll ? open : open.slice(0, VISIBLE_OPEN);
  const hidden = open.length - visible.length;
  return (
    <>
      <ul className="pi-rows">
        {visible.map((item) => (
          <StripRow key={item.key} item={item} users={users} partnerName={partnerName} />
        ))}
      </ul>
      {hidden > 0 && (
        <button type="button" className="pi-more">
          Ver mais {hidden}
        </button>
      )}
      {done.length > 0 && (
        <details className="pi-done">
          <summary>
            <span className="pi-done-stitches" aria-hidden="true">
              {done.slice(0, 4).map((i) => (
                <Stitch key={i.key} doneBy={i.doneBy} users={users} />
              ))}
            </span>
            {done.length} {done.length === 1 ? 'feito' : 'feitos'}
          </summary>
          <ul className="pi-rows">
            {done.map((item) => (
              <StripRow key={item.key} item={item} users={users} partnerName={partnerName} />
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

function EmptyStrip() {
  return (
    <div className="pi-empty">
      <Stitch doneBy={[]} users={[]} />
      <p>Nada marcado para hoje. Escreva para o robô ou use um botão abaixo para anotar.</p>
    </div>
  );
}

function StripSections({ strip, users, partner, showAll }) {
  if (!strip.mine.length && !strip.partner.length) return <EmptyStrip />;
  return (
    <>
      {strip.mine.length > 0 && <StripList items={strip.mine} users={users} partnerName={partner?.name} showAll={showAll} />}
      {strip.partner.length > 0 && (
        <>
          <h3 className="pi-sub" style={personStyle(users, partner?.id)}>
            Da {partner?.name}
          </h3>
          <StripList items={strip.partner} users={users} partnerName={partner?.name} showAll={showAll} />
        </>
      )}
    </>
  );
}

function ReviewChip({ count }) {
  if (!count) return null;
  return (
    <button type="button" className="pi-review" aria-label={`${count} ${count === 1 ? 'item' : 'itens'} para conferir`}>
      {count} confira
    </button>
  );
}

function Face({ face, theme, size }) {
  return (
    <img
      className="pi-face"
      src={`/prototipo-robo/${face}-${theme === 'dark' ? 'escuro' : 'claro'}-1x.png`}
      width={size}
      height={size}
      alt=""
    />
  );
}

// O X de "não entendi": círculo fino, traço fino, cor neutra. O ponto-cruz é
// quadrado, grosso e na cor da pessoa; os dois não se confundem.
function MissMark({ retry }) {
  return (
    <span className={`pi-miss${retry ? ' is-error' : ''}`} role="img" aria-label={retry ? 'deu erro' : 'o robô não entendeu'}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <circle cx="8" cy="8" r="7" />
        <path d="M5.5 5.5l5 5M10.5 5.5l-5 5" />
      </svg>
    </span>
  );
}

function Message({ m, users, me, face, theme, undoableId }) {
  const mark = messageMark(m);
  const authorId = m.author?.id;
  const mine = authorId === me;
  const person = users.find((u) => u._id === authorId);
  return (
    <li className={`pi-msg${m.role === 'bot' ? ' is-bot' : ''}${mine ? ' is-mine' : ''}`}>
      {m.role === 'person' && (
        <div className="pi-say" style={personStyle(users, authorId)}>
          <span className="pi-say-name">{person?.name}</span>
          <p className="pi-say-text">
            {m.text}
            {mark !== 'none' && <MissMark retry={mark === 'x-retry'} />}
          </p>
          {mark === 'x-retry' && (
            <button type="button" className="pi-retry" aria-label="Tentar de novo: deu erro ao enviar">
              Tentar de novo
            </button>
          )}
        </div>
      )}
      {m.local && m.status === 'sending' && (
        <div className="pi-bot is-thinking" role="status">
          <Face face={face} theme={theme} size={32} />
          <div className="pi-bot-body">
            <p>Lendo…</p>
            <span className="pi-answer-hint">às vezes leva uns 10 segundos</span>
          </div>
        </div>
      )}
      {(m.role === 'bot' || m.reply || m.question) && (
        <div className={`pi-bot${m.questionOpen ? ' is-question' : ''}`}>
          <Face face={face} theme={theme} size={32} />
          <div className="pi-bot-body">
            <p>{m.role === 'bot' ? m.text : m.reply || m.question}</p>
            {m.questionOpen && (
              <div className="pi-answers">
                <button type="button" className="pi-answer">
                  Sim
                </button>
                <button type="button" className="pi-answer">
                  Não
                </button>
                <span className="pi-answer-hint">ou escreva a resposta</span>
              </div>
            )}
            {m.actions?.some((a) => !a.undoneAt) && m.role === 'person' && (
              <button type="button" className={`pi-undo${m.id === undoableId ? ' is-last' : ''}`}>
                Desfazer
              </button>
            )}
            {m.actions?.some((a) => a.needsReview) && <span className="pi-flag">confira</span>}
          </div>
        </div>
      )}
    </li>
  );
}

function Conversation({ messages, users, me, face, theme, limit }) {
  const undoable = lastUndoable(messages, me);
  const shown = limit ? messages.slice(-limit) : messages;
  const ref = useRef(null);
  // A conversa abre na fala mais nova, como num aplicativo de mensagens.
  useLayoutEffect(() => {
    const box = ref.current?.parentElement;
    if (box) box.scrollTop = box.scrollHeight;
  }, [messages.length, limit]);
  return (
    <ol className="pi-talk" aria-label="Conversa com o robô" ref={ref}>
      {!limit && (
        <li className="pi-talk-head">
          <Face face={face} theme={theme} size={64} />
          <p>Conversa de vocês dois com o robô. Escreva como falaria: “dentista dia 22 às 9h”.</p>
        </li>
      )}
      {shown.map((m) => (
        <Message key={m.id} m={m} users={users} me={me} face={face} theme={theme} undoableId={undoable?.id} />
      ))}
    </ol>
  );
}

function QuickButtons({ scroll }) {
  return (
    <div className={`pi-quick${scroll ? ' is-scroll' : ''}`} role="group" aria-label="Anotar rápido">
      {QUICK.map((q) => (
        <button key={q.id} type="button" className="pi-quick-btn">
          <Icon name={q.icon} />
          {q.label}
        </button>
      ))}
    </div>
  );
}

function Composer() {
  return (
    <form className="pi-composer" onSubmit={(e) => e.preventDefault()}>
      <label className="sr-only" htmlFor="pi-input">
        Mensagem para o robô
      </label>
      <input id="pi-input" className="pi-input" placeholder="Escreva para o robô…" autoComplete="off" />
      <button type="submit" className="btn btn-primary pi-send">
        Enviar
      </button>
    </form>
  );
}

function Header({ users, me, partner, onCasa }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  return (
    <header className="pi-header">
      <div className="pi-couple">
        {[me, partner].filter(Boolean).map((p) => (
          <span key={p.id} className="pi-avatar" style={personStyle(users, p.id)} aria-hidden="true">
            {p.name[0]}
          </span>
        ))}
        <span className="pi-couple-names">{partner ? `${me.name} & ${partner.name}` : me?.name}</span>
      </div>
      <div className="pi-header-actions">
        <NotificationBell />
        <IconButton title={isDark ? 'Usar tema claro' : 'Usar tema escuro'} aria-label={isDark ? 'Usar tema claro' : 'Usar tema escuro'} onClick={toggleTheme}>
          <Icon name={isDark ? 'sun' : 'moon'} />
        </IconButton>
        <IconButton title="A casa: módulos e conta" aria-label="A casa: módulos e conta" onClick={onCasa}>
          <Icon name="menu" />
        </IconButton>
      </div>
    </header>
  );
}

function DayTitle({ summary, review }) {
  const d = new Date();
  return (
    <div className="pi-day">
      <h1 className="pi-day-title">
        {WEEKDAYS[d.getDay()]}, {d.getDate()}
      </h1>
      <p className="pi-day-sub">
        {summary.total ? `${summary.done} de ${summary.total} feitos` : 'Dia livre'}
        <ReviewChip count={review} />
      </p>
    </div>
  );
}

function Welcome() {
  return (
    <section className="pi-welcome card card-stitched">
      <h2>Bem-vindos ao AppCasal</h2>
      <p>O primeiro passo é trazer seu par para o mesmo espaço. Até lá, o robô anota só para você.</p>
      <div className="pi-welcome-actions">
        <button type="button" className="btn btn-primary">
          Convidar seu par
        </button>
        <button type="button" className="btn btn-secondary">
          Tenho um código
        </button>
      </div>
    </section>
  );
}

// Folha "A casa": o bastidor do mês, os módulos, convidar o par e sair.
function CasaSheet({ open, onClose }) {
  const { logout } = useAuth();
  if (!open) return null;
  const today = new Date().getDate();
  return (
    <div className="pi-sheet-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="pi-sheet" role="dialog" aria-modal="true" aria-label="A casa">
        <div className="pi-sheet-handle" />
        <h2 className="pi-sheet-title">A casa</h2>
        <div className="pi-hoop" aria-label="Bastidor do mês">
          {Array.from({ length: 31 }, (_, i) => (
            <span key={i} className={`pi-hoop-day${i + 1 === today ? ' is-today' : ''}${i + 1 < today && i % 3 !== 1 ? ' is-done' : ''}`}>
              {i + 1}
            </span>
          ))}
        </div>
        <ul className="pi-modules">
          {APP_MODULES.slice(0, 8).map((m) => (
            <li key={m.to}>
              <Link to={m.to} className="pi-module">
                <Icon name={m.icon} />
                {m.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="pi-sheet-actions">
          <button type="button" className="btn btn-secondary">
            Convidar seu par
          </button>
          <button type="button" className="btn btn-secondary" onClick={logout}>
            Sair
          </button>
        </div>
      </div>
    </div>
  );
}

// Só a parte que muda no formulário de compromisso: "de quem é" no lugar do
// convite, logo abaixo do título, já em "dos dois".
function EventFormPreview({ partner, onClose }) {
  return (
    <div className="pi-sheet-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="card modal pi-form" role="dialog" aria-modal="true" aria-label="Novo compromisso">
        <h2 className="pi-sheet-title">Novo compromisso</h2>
        <label className="pi-field">
          Título
          <input className="pi-input" defaultValue="Oftalmo" />
        </label>
        <div className="pi-field" role="radiogroup" aria-labelledby="pi-owner-label">
          <span id="pi-owner-label">De quem é</span>
          <div className="pi-owner">
            {['Dos dois', 'Só meu', `Só da ${partner?.name || 'Maria'}`].map((label, i) => (
              <label key={label} className={`pi-owner-opt${i === 0 ? ' is-on' : ''}`}>
                <input type="radio" name="owner" defaultChecked={i === 0} />
                {label}
              </label>
            ))}
          </div>
        </div>
        <div className="pi-form-row">
          <label className="pi-field">
            Dia
            <input className="pi-input" defaultValue="22/12" />
          </label>
          <label className="pi-field">
            Hora
            <input className="pi-input" defaultValue="09:00" />
          </label>
        </div>
        <button type="button" className="btn btn-primary">
          Salvar
        </button>
      </div>
    </div>
  );
}

export function PrototipoInicioPage() {
  const [params, setParams] = useSearchParams();
  const v = (params.get('v') || 'a').toLowerCase();
  const estado = params.get('estado') || 'normal';
  const aba = params.get('aba') || 'hoje';
  const aberta = params.get('aberta') === '1';
  const painel = params.get('painel');
  const face = params.get('rosto') || FACE_BY_VARIATION[v] || 'bastidor';
  const { theme } = useTheme();
  const [today, setToday] = useState(null);
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([api.getToday(), api.getBotConversation()])
      .then(([t, c]) => {
        setToday(t);
        setMessages(c.messages);
      })
      .catch((err) => setError(err.message));
  }, []);

  const data = useMemo(() => (today ? fixture(today, estado) : null), [today, estado]);
  const strip = useMemo(() => (data ? buildStrip(data, nowTimeSP()) : null), [data]);

  function setParam(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  if (error) return <p className="pi-error">Não deu para carregar o dia: {error}</p>;
  if (!data) return <p className="pi-loading">Carregando o dia…</p>;

  const users = data.people.map((p) => ({ _id: p.id, name: p.name }));
  const me = data.people.find((p) => p.id === data.me);
  const partner = data.people.find((p) => p.id !== data.me) || null;
  const sending = params.get('enviando')
    ? [{ clientId: 'proto-1', text: 'oftalmo dia 22 às 9h', authorId: data.me, status: 'sending', createdAt: new Date().toISOString() }]
    : [];
  const talk = mergeConversation(estado === 'sempar' || estado === 'vazio' ? [] : messages, sending);
  const reviewCount = estado === 'normal' || estado === 'cheio' ? data.review.count : 0;
  const hasNew = talk.some((m) => m.questionOpen);
  const convoProps = { messages: talk, users, me: data.me, face, theme };

  return (
    <div className={`pi pi-v${v}`} data-variacao={v}>
      <Header users={users} me={me} partner={partner} onCasa={() => setParam('painel', 'casa')} />

      {v === 'a' && (
        <>
          <section className={`pi-band${aberta ? ' is-open' : ''}`} aria-label="Hoje">
            <button type="button" className="pi-band-bar" aria-expanded={aberta} onClick={() => setParam('aberta', aberta ? '' : '1')}>
              <span className="pi-band-count">
                <strong>Hoje</strong> {strip.summary.total ? `${strip.summary.done} de ${strip.summary.total} feitos` : 'nada marcado'}
              </span>
              <ReviewChip count={reviewCount} />
              <Icon name={aberta ? 'chevron-left' : 'chevron-right'} className="pi-band-chevron" />
            </button>
            {aberta ? (
              <div className="pi-band-list">
                <StripSections strip={strip} users={users} partner={partner} />
              </div>
            ) : (
              <ul className="pi-band-next">
                {strip.mine
                  .filter((i) => !i.done && !i.past)
                  .slice(0, 2)
                  .map((i) => (
                    <li key={i.key} className="pi-band-chip">
                      {i.kind === 'event' ? <span className="pi-row-time">{i.time}</span> : <Stitch doneBy={[]} users={users} />}
                      {i.title}
                    </li>
                  ))}
              </ul>
            )}
          </section>
          {estado === 'sempar' && <Welcome />}
          <div className="pi-scroll">
            <Conversation {...convoProps} />
          </div>
          <div className="pi-dock">
            <QuickButtons scroll />
            <Composer />
          </div>
        </>
      )}

      {v === 'b' && (
        <>
          {!aberta && (
            <div className="pi-scroll">
              <DayTitle summary={strip.summary} review={reviewCount} />
              {estado === 'sempar' && <Welcome />}
              <section className="pi-today card card-stitched" aria-label="Hoje">
                <StripSections strip={strip} users={users} partner={partner} />
              </section>
            </div>
          )}
          {!aberta && (
            <div className="pi-quick-row">
              <QuickButtons scroll />
            </div>
          )}
          <section className={`pi-panel${aberta ? ' is-grown' : ''}`} aria-label="Conversa">
            <button type="button" className="pi-panel-grip" aria-label={aberta ? 'Diminuir a conversa' : 'Aumentar a conversa'} onClick={() => setParam('aberta', aberta ? '' : '1')} />
            <div className={aberta ? 'pi-scroll' : 'pi-panel-peek'}>
              <Conversation {...convoProps} limit={aberta ? 0 : 2} />
            </div>
            <Composer />
          </section>
        </>
      )}

      {v === 'c' && (
        <>
          <div className="pi-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={aba === 'hoje'} className="pi-tab" onClick={() => setParam('aba', 'hoje')}>
              Hoje
              <span className="pi-tab-count">
                {strip.summary.done}/{strip.summary.total}
              </span>
            </button>
            <button type="button" role="tab" aria-selected={aba === 'conversa'} className="pi-tab" onClick={() => setParam('aba', 'conversa')}>
              Conversa
              {hasNew && aba !== 'conversa' && <span className="pi-dot" aria-label="fala nova" />}
            </button>
          </div>
          <div className="pi-cols">
            <div className={`pi-scroll pi-col-hoje${aba === 'hoje' ? ' is-active' : ''}`}>
              <DayTitle summary={strip.summary} review={reviewCount} />
              {estado === 'sempar' && <Welcome />}
              <section className="pi-today card card-stitched" aria-label="Hoje">
                <StripSections strip={strip} users={users} partner={partner} />
              </section>
            </div>
            <div className={`pi-scroll pi-col-conversa${aba === 'conversa' ? ' is-active' : ''}`}>
              <Conversation {...convoProps} />
            </div>
          </div>
          <div className="pi-dock">
            <QuickButtons scroll />
            <Composer />
          </div>
        </>
      )}

      <CasaSheet open={painel === 'casa'} onClose={() => setParam('painel', '')} />
      {painel === 'compromisso' && <EventFormPreview partner={partner} onClose={() => setParam('painel', '')} />}
    </div>
  );
}
