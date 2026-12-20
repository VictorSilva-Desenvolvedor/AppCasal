import { Button, Icon } from '../../components/ui/index.js';
import { Sapo } from '../../components/sapo/Sapo.jsx';

function itemMeta(item) {
  if (item.kind === 'event') return item.time || 'dia todo';
  if (item.kind === 'routine') return `${item.time}${item.streak ? ` · ${item.streak} sem.` : ''}`;
  if (item.kind === 'habit' && item.quantity) {
    return `${item.value ?? 0}/${item.target ?? '?'}${item.unit ? ` ${item.unit}` : ''}`;
  }
  return null;
}

function kindLabel(item) {
  if (item.kind === 'event') return 'Compromisso';
  if (item.kind === 'habit') return 'Hábito';
  if (item.kind === 'routine') return 'Rotina';
  return 'Tarefa';
}

function StripItem({ item, busy, onTap }) {
  const meta = itemMeta(item);
  // Compromisso com hora mostra a hora na pedrinha da esquerda (Lagoa).
  const timeInMark = item.kind === 'event' && item.time;
  const markable = item.markable;
  const label = `${kindLabel(item)}: ${item.title}${meta ? `, ${meta}` : ''}${markable ? (item.done ? ', feito' : ', aberto') : ''}`;
  return (
    <li>
      <button
        type="button"
        className={`inicio-item is-${item.kind}${item.done ? ' is-done' : ''}${item.past ? ' is-past' : ''}`}
        onClick={() => onTap(item)}
        disabled={busy}
        aria-busy={busy || undefined}
        aria-label={label}
        aria-pressed={markable ? item.done : undefined}
        data-item-id={item.id}
      >
        <span className={`inicio-item-mark${timeInMark ? ' is-time' : ''}`} aria-hidden="true">
          {item.kind === 'event' ? timeInMark ? item.time : <Icon name="calendar" /> : item.done ? <Icon name="check" /> : ''}
        </span>
        <span className="inicio-item-title">
          {item.emoji ? `${item.emoji} ` : ''}
          {item.title}
        </span>
        {meta && !timeInMark && <span className="inicio-item-meta">{meta}</span>}
      </button>
    </li>
  );
}

function StripList({ title, items, isPending, onTap, emptyText }) {
  return (
    <section className="inicio-strip-group" aria-label={title}>
      <h2 className="inicio-strip-title">{title}</h2>
      {items.length ? (
        <ul className="inicio-strip-list">
          {items.map((item) => (
            <StripItem key={item.key} item={item} busy={isPending(item.key)} onTap={onTap} />
          ))}
        </ul>
      ) : (
        <p className="inicio-muted">{emptyText}</p>
      )}
    </section>
  );
}

// A faixa "hoje": meus itens e os do par (o resumo "x de y feitos" fica no
// topo da tela). Compromisso abre o calendário; tarefa e hábito marcam com um
// toque (bolinha cheia = feito).
export function HojeStrip({ state, strip, partnerName, isPending, onTap, onRetry }) {
  if (state === 'loading') return <p className="inicio-muted" role="status">Carregando o dia…</p>;
  if (state === 'error') {
    return (
      <div className="inicio-strip-error" role="alert">
        <p>Não deu para carregar o dia.</p>
        <Button variant="secondary" onClick={onRetry}>
          Tentar de novo
        </Button>
      </div>
    );
  }
  if (!strip) return null;
  const empty = !strip.mine.length && !strip.partner.length;
  if (empty) {
    return (
      <div className="inicio-strip-empty">
        <Sapo name="parado" size={160} />
        <p className="inicio-muted">Nada para hoje. Conte ao robô o que vem por aí.</p>
      </div>
    );
  }
  return (
    <div className="inicio-strip">
      <StripList title="Meu dia" items={strip.mine} isPending={isPending} onTap={onTap} emptyText="Nada seu hoje." />
      {partnerName && (
        <StripList
          title={`Dia de ${partnerName}`}
          items={strip.partner}
          isPending={isPending}
          onTap={onTap}
          emptyText={`Nada de ${partnerName} hoje.`}
        />
      )}
    </div>
  );
}
