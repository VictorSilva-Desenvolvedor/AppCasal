import { useEffect, useId, useMemo } from 'react';
import { sapoSvg, situacao } from './sapoDesenho.js';

// O sapo-robô desenhado (vetor). `name` é a situação do robô (parado, lendo,
// pensando, feito, perguntando, nao-entendi, erro, desfez): troca a expressão
// da telinha e o movimento (CSS em sapo.css). Situação de momento (feito,
// erro...) fica um pouco na tela e chama `onEnd`, para a tela voltar a
// "parado". Com "reduzir movimento", o CSS tira os movimentos e só a
// expressão muda. As cores são as do desenho, não as do tema.
//
// `size` é a largura em px; abaixo de 80 px o traço engrossa para ler bem.
// Sem `label`, o sapo é decorativo (escondido do leitor de tela).
export function Sapo({ name = 'parado', size = 44, label, onEnd, className = '' }) {
  const rawId = useId();
  const id = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const sit = situacao(name);
  const small = size < 80;
  const svg = useMemo(
    () => sapoSvg({ expressao: sit.expressao, traco: small ? 6 : 4, ledW: small ? 7.5 : 5, sombra: !small, id }),
    [sit.expressao, small, id],
  );

  useEffect(() => {
    if (!sit.ms || !onEnd) return undefined;
    const t = setTimeout(onEnd, sit.ms);
    return () => clearTimeout(t);
    // onEnd muda a cada render da tela; só reinicia ao trocar de situação.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name]);

  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };
  return (
    <span
      key={name}
      className={`sapo is-${sit.movimento}${className ? ` ${className}` : ''}`}
      style={{ width: size, height: Math.round((size * 230) / 272) }}
      {...a11y}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
