import { useEffect, useRef, useState } from 'react';
import { Button, Icon } from '../../components/ui/index.js';
import { useCloseOnBack } from '../../hooks/useCloseOnBack.js';
import { Sapo } from '../../components/sapo/Sapo.jsx';
import { canUndoMessage, messageMark, previewMessages, robotLabel, sourceLabel } from './inicioUtils.js';
import { replyWithoutLists } from './listaMarcavel.js';
import { ListaMarcavel } from './ListaMarcavel.jsx';

function hourOf(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function PersonLine({ message, me, nameOf, onRetry }) {
  const mine = message.author?.id === me;
  const mark = messageMark(message);
  const who = mine ? 'Você' : nameOf(message.author?.id) || message.author?.name || 'Par';
  const origin = sourceLabel(message);
  return (
    <li className={`inicio-msg is-person${mine ? ' is-mine' : ''}`}>
      <span className="inicio-msg-who">
        {who} · {hourOf(message.createdAt)}
        {origin && ` · ${origin}`}
      </span>
      <p className="inicio-msg-text">
        {message.text}
        {(mark === 'x' || mark === 'x-retry') && (
          <span className="inicio-msg-x" role="img" aria-label={mark === 'x' ? 'O robô não entendeu' : 'Deu erro'}>
            {' '}✕
          </span>
        )}
      </p>
      {message.local && message.status === 'sending' && <span className="inicio-msg-status">enviando…</span>}
      {(mark === 'retry' || mark === 'x-retry') && mine && (
        <Button variant="secondary" className="inicio-btn-sm" onClick={() => onRetry(message)}>
          Tentar de novo
        </Button>
      )}
    </li>
  );
}

function BotLine({ message, me, onUndo, onAnswer, replyTo, onListChanged }) {
  // Consulta de tarefas ou hábitos: a lista vira caixinhas (23/12/2026).
  const lists = message.checklists || [];
  const text = message.role === 'bot' ? message.text : lists.length ? replyWithoutLists(message.reply, lists) : message.reply;
  const canUndo = canUndoMessage(message, me);
  const question = message.question && message.questionOpen ? message.question : null;
  // No "não entendi" e no erro (o servidor não manda texto), o sapo aparece
  // com a cara da situação e uma frase curta.
  const face =
    message.role === 'person' && message.outcome === 'not_understood'
      ? 'nao-entendi'
      : message.role === 'person' && message.outcome === 'error'
        ? 'erro'
        : null;
  if (!text && !lists.length && !question && !message.undoneAt && !face) return null;
  return (
    <li className="inicio-msg is-bot">
      {face ? (
        <span className="inicio-msg-who inicio-msg-who-sapo">
          <Sapo name={face} size={40} />
          Robô
        </span>
      ) : (
        <span className="inicio-msg-who">Robô</span>
      )}
      {text && <p className="inicio-msg-text">{text}</p>}
      {lists.map((list, i) => (
        <ListaMarcavel key={`${message.id}:${i}`} list={list} me={me} onChanged={onListChanged} />
      ))}
      {!text && face && <p className="inicio-msg-text">{face === 'erro' ? 'Deu erro aqui. Tente de novo.' : 'Não entendi.'}</p>}
      {question && (
        <button
          type="button"
          className={`inicio-question${replyTo === message.pendingId ? ' is-active' : ''}`}
          onClick={() => onAnswer(message.pendingId, question)}
        >
          {question} <span className="inicio-question-hint">(tocar para responder)</span>
        </button>
      )}
      {message.undoneAt && <span className="inicio-msg-status">desfeito</span>}
      {canUndo && (
        <Button variant="secondary" className="inicio-btn-sm" onClick={() => onUndo(message.id)}>
          Desfazer
        </Button>
      )}
    </li>
  );
}

// A conversa do casal com o robô, o primeiro bloco do Início (22/12/2026):
// o sapo na borda do cartão, as últimas falas e o campo de digitar sempre à
// vista. "Ver tudo" abre a conversa inteira numa folha que cobre a tela; o
// voltar do Android e o Esc recolhem a folha.
// `docked` (web): a conversa é a coluna alta do Início, já inteira, com a
// lista rolando por dentro e o campo sempre no pé; não há folha nem "Ver tudo".
export function Conversa({
  docked = false,
  messages,
  me,
  nameOf,
  state,
  robot,
  onRobotEnd,
  onSend,
  onRetry,
  onUndo,
  onUndoLast,
  hasUndoLast,
  replyTo,
  onAnswer,
  onCancelReply,
  onListChanged,
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const closeRef = useRef(null);
  const toggleRef = useRef(null);
  const wasOpen = useRef(false);

  // O botão que abriu/fechou some ao trocar de estado: o foco passa para o
  // "Recolher" (ao abrir) ou volta para o "Ver tudo" (ao fechar).
  useEffect(() => {
    const lost = !document.activeElement || document.activeElement === document.body;
    if (open && !wasOpen.current && lost) closeRef.current?.focus();
    if (!open && wasOpen.current && lost) toggleRef.current?.focus();
    wasOpen.current = open;
  }, [open]);

  useEffect(() => {
    if ((open || docked) && listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [open, docked, messages.length]);

  useCloseOnBack(open, () => setOpen(false));
  useEffect(() => {
    if (!open) return undefined;
    function onKey(e) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  // A pergunta já está à vista no cartão: responder só leva o foco ao campo.
  useEffect(() => {
    if (replyTo) inputRef.current?.focus();
  }, [replyTo]);

  function handleSubmit(e) {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    onSend(value);
    setText('');
  }

  const { shown, hidden } = open || docked ? { shown: messages, hidden: 0 } : previewMessages(messages);

  return (
    <section className={`inicio-conversa${open ? ' is-open' : ''}${docked ? ' is-docked' : ''}`} aria-labelledby="inicio-conversa-titulo">
      <div className="inicio-conversa-folha">
        <div className="inicio-conversa-head">
          <span className="inicio-conversa-vitoria">
            <Sapo className="inicio-conversa-sapo" name={robot} size={open ? 96 : 72} label={robotLabel(robot)} onEnd={onRobotEnd} />
          </span>
          <div className="inicio-conversa-titulo">
            <h2 id="inicio-conversa-titulo">Sapo</h2>
            <small>Anota para os dois</small>
          </div>
          {hasUndoLast && (
            <Button variant="secondary" className="inicio-btn-sm" onClick={onUndoLast}>
              Desfazer último
            </Button>
          )}
          {docked ? null : open ? (
            <button
              ref={closeRef}
              type="button"
              className="inicio-conversa-fechar"
              aria-expanded={open}
              aria-label="Recolher conversa"
              title="Recolher conversa"
              onClick={() => setOpen(false)}
            >
              <Icon name="x" />
            </button>
          ) : (
            messages.length > 0 && (
              <button
                ref={toggleRef}
                type="button"
                className="inicio-conversa-toggle"
                aria-expanded={open}
                aria-label={hidden ? `Ver a conversa toda (mais ${hidden} antes)` : 'Ver a conversa toda'}
                onClick={() => setOpen(true)}
              >
                Ver tudo
              </button>
            )
          )}
        </div>

        <ol className="inicio-msgs" ref={listRef} aria-live="polite">
          {state === 'loading' && !messages.length && <li className="inicio-muted">Lendo a conversa…</li>}
          {state === 'error' && !messages.length && <li className="inicio-muted">Não deu para ler a conversa.</li>}
          {state === 'ready' && !messages.length && (
            <li className="inicio-muted">Escreva o que aconteceu ou o que vem por aí, que o robô anota.</li>
          )}
          {shown.map((m) =>
            m.role === 'bot' ? (
              <BotLine key={m.id} message={m} me={me} onUndo={onUndo} onAnswer={onAnswer} replyTo={replyTo} onListChanged={onListChanged} />
            ) : (
              <PersonOrPair
                key={m.id}
                message={m}
                me={me}
                nameOf={nameOf}
                onRetry={onRetry}
                onUndo={onUndo}
                onAnswer={onAnswer}
                replyTo={replyTo}
                onListChanged={onListChanged}
              />
            ),
          )}
        </ol>

        <form className="inicio-composer" onSubmit={handleSubmit}>
          {replyTo && (
            <p className="inicio-replying">
              Respondendo à pergunta do robô.{' '}
              <button type="button" className="inicio-link" onClick={onCancelReply}>
                Cancelar
              </button>
            </p>
          )}
          <label htmlFor="inicio-texto" className="inicio-sr">
            Mensagem para o robô
          </label>
          <input
            id="inicio-texto"
            ref={inputRef}
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={replyTo ? 'Sua resposta' : 'Ex.: dentista quinta às 15h'}
            maxLength={1000}
            autoComplete="off"
            enterKeyHint="send"
          />
          <button type="submit" className="inicio-enviar" disabled={!text.trim()} aria-label="Enviar" title="Enviar">
            <Icon name="arrow-right" />
          </button>
        </form>
      </div>
    </section>
  );
}

function PersonOrPair(props) {
  return (
    <>
      <PersonLine {...props} />
      {!props.message.local && <BotLine {...props} />}
    </>
  );
}
