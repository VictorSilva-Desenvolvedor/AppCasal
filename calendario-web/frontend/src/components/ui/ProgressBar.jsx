import { progressInfo } from './progress.js';

// Barra de progresso de quantidade (Lagoa): trilho no broto, cheio no lago,
// com o "3/8" ao lado. `label` dá o nome ao leitor de tela; `decorative`
// esconde a barra quando quem a contém (um botão) já diz o número.
// `hideText`: só a barra (o número já aparece em outro lugar).
export function ProgressBar({ value, max, unit = '', label, decorative = false, hideText = false, size = 'md', className = '' }) {
  const info = progressInfo({ value, max, unit });
  const a11y = decorative
    ? { 'aria-hidden': 'true' }
    : {
        role: 'progressbar',
        'aria-valuenow': info.max ? Math.min(info.value, info.max) : info.value,
        'aria-valuemin': 0,
        'aria-valuemax': info.max ?? undefined,
        'aria-valuetext': info.valueText,
        'aria-label': label,
      };
  return (
    <div className={`progress is-${size}${info.complete ? ' is-complete' : ''}${className ? ` ${className}` : ''}`} {...a11y}>
      <span className="progress-track">
        <span className="progress-fill" style={{ width: `${info.percent}%` }} />
      </span>
      {!hideText && <span className="progress-text">{info.text}</span>}
    </div>
  );
}
