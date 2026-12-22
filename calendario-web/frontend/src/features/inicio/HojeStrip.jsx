import { useState } from 'react';
import { Button, Icon, ProgressBar } from '../../components/ui/index.js';
import { carriedLabel } from './inicioUtils.js';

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
  const quantity = item.kind === 'habit' && item.quantity;
  const sobra = item.carriedFrom ? `, ${carriedLabel(item.carriedFrom)}` : '';
  const label = `${kindLabel(item)}: ${item.title}${meta ? `, ${meta}` : ''}${sobra}${markable ? (item.done ? ', feito' : ', aberto') : ''}`;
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
        {item.carriedFrom && <span className="inicio-item-sobra">{carriedLabel(item.carriedFrom)}</span>}
        {quantity ? (
          <ProgressBar className="inicio-item-progress" value={item.value ?? 0} max={item.target} unit={item.unit} size="sm" decorative />
        ) : (
          meta && !timeInMark && <span className="inicio-item-meta">{meta}</span>
        )}
      </button>
    </li>
  );
}

function StripList({ items, isPending, onTap, label }) {
  return (
    <ul className="inicio-strip-list" aria-label={label}>
      {items.map((item) => (
        <StripItem key={item.key} item={item} busy={isPending(item.key)} onTap={onTap} />
      ))}
    </ul>
  );
}

// "Depois: noite · 4": as faixas seguintes, recolhidas até o toque.
function LaterBands({ later, isPending, onTap }) {
  const [open, setOpen] = useState(false);
  if (!later.length) return null;
  const summary = later.map((b) => `${b.label.toLowerCase()} · ${b.items.length}`).join(', ');
  return (
    <div className="inicio-depois">
      <button type="button" className="inicio-depois-toggle" aria-expanded={open} aria-controls="inicio-depois-lista" onClick={() => setOpen((v) => !v)}>
        <span>Depois: {summary}</span>
        <Icon name="chevron-right" />
      </button>
      {open && (
        <div id="inicio-depois-lista" className="inicio-depois-lista">
          {later.map((band) => (
            <section key={band.period} aria-label={band.label}>
              <h3 className="inicio-depois-title">{band.label}</h3>
              <StripList items={band.items} isPending={isPending} onTap={onTap} label={band.label} />
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

// A faixa "hoje": só os itens de quem está usando (os do casal entram aqui;
// os só do par saíram do Início em 22/12/2026). Por faixa do dia (22/12/2026):
// a faixa atual com as sobras das anteriores ("da manhã") e as seguintes
// recolhidas em "Depois". O resumo "x de y feitos" fica no topo da tela.
// Compromisso abre o calendário; tarefa e hábito marcam com um toque.
export function HojeStrip({ state, bands, isPending, onTap, onRetry }) {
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
  if (!bands) return null;
  const empty = bands.now.length === 0;
  return (
    <div className="inicio-strip">
      <section className="inicio-strip-group" aria-labelledby="inicio-meu-dia">
        <h2 className="inicio-strip-title" id="inicio-meu-dia">
          Meu dia <span className="inicio-faixa">{bands.label}</span>
        </h2>
        {empty ? (
          <p className="inicio-muted">
            {bands.later.length ? `Nada para a ${bands.label.toLowerCase()}.` : 'Nada seu hoje. Conte ao sapo o que vem por aí.'}
          </p>
        ) : (
          <StripList items={bands.now} isPending={isPending} onTap={onTap} label={bands.label} />
        )}
        <LaterBands later={bands.later} isPending={isPending} onTap={onTap} />
      </section>
    </div>
  );
}
