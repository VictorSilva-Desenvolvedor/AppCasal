import { useEffect, useState } from 'react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion.js';
import { robotLabel } from './inicioUtils.js';
import sprites from './robo-animacoes.json';

// O sapo-robô do dono. Cada animação é uma tira horizontal em public/robo/
// (gerada por scripts/robo/rosto.py); aqui só se troca o quadro no tempo dado.
// As cores são as do desenho, não as do tema. Animação sem laço toca uma vez e
// chama `onEnd` (a tela volta para "parado"). Com "reduzir movimento", fica no
// primeiro quadro.
export function RobotSprite({ name = 'parado', scale = 2, onEnd }) {
  const reduced = usePrefersReducedMotion();
  const anim = sprites.animations[name] || sprites.animations.parado;
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    setFrame(0);
    if (reduced) {
      if (!anim.loop && onEnd) {
        const id = setTimeout(onEnd, anim.frames * anim.frameMs);
        return () => clearTimeout(id);
      }
      return undefined;
    }
    let current = 0;
    const id = setInterval(() => {
      current += 1;
      if (current >= anim.frames) {
        if (!anim.loop) {
          clearInterval(id);
          if (onEnd) onEnd();
          return;
        }
        current = 0;
      }
      setFrame(current);
    }, anim.frameMs);
    return () => clearInterval(id);
    // onEnd muda a cada render da tela; a animação só reinicia ao trocar de nome.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, reduced]);

  const px = sprites.size * scale;
  return (
    <div
      className="robo-sprite"
      role="img"
      aria-label={robotLabel(name)}
      style={{
        width: px,
        height: px,
        backgroundImage: `url(/robo/${sprites.animations[name] ? name : 'parado'}.png)`,
        backgroundSize: `${anim.frames * px}px ${px}px`,
        backgroundPosition: `${-frame * px}px 0`,
      }}
    />
  );
}
