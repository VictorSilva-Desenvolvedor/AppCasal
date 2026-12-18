// O sapo-robô final do dono, desenhado em vetor (modelo C "pronto para pular",
// parafusos redondos dos lados e juntas de metal nas pernas). Fonte única do
// desenho: o componente <Sapo> usa no app e scripts/robo/sapo-desenhado.mjs usa
// para gerar a folha, os SVGs de conferência e os ícones.
//
// Devolve o SVG como texto. As partes que se mexem levam classes (ver sapo.css):
// .sapo-corpo (o sapo inteiro, para pulinho/balanço/tremida), .sapo-brilho (o
// reflexo do vidro dos olhos, que pisca), .sapo-telinha (a expressão em LED) e
// .sapo-ponto-1..3 (os pontinhos do "pensando").

// Expressões da telinha, desenhadas numa caixa 0..100 x 0..50.
const SCREENS = {
  sorriso: (c, w) => `
    <g class="sapo-olhos"><ellipse cx="28" cy="20" rx="7" ry="10" fill="${c}"/><ellipse cx="72" cy="20" rx="7" ry="10" fill="${c}"/></g>
    <path d="M30 34 Q50 46 70 34" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`,
  lingua: (c, w) => `
    <g class="sapo-olhos"><ellipse cx="28" cy="20" rx="7" ry="10" fill="${c}"/><ellipse cx="72" cy="20" rx="7" ry="10" fill="${c}"/></g>
    <path d="M32 32 Q50 38 68 32" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>
    <path d="M44 35 L44 43 Q50 49 56 43 L56 35" fill="none" stroke="${c}" stroke-width="${w * 0.8}" stroke-linejoin="round"/>`,
  linha: (c, w) => `
    <g class="sapo-olhos"><ellipse cx="26" cy="24" rx="7" ry="10" fill="${c}"/><ellipse cx="74" cy="24" rx="7" ry="10" fill="${c}"/></g>
    <path d="M33 24 L67 24" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`,
  pensando: (c) => `
    <g class="sapo-olhos"><ellipse cx="28" cy="18" rx="7" ry="9" fill="${c}"/><ellipse cx="72" cy="18" rx="7" ry="9" fill="${c}"/></g>
    <circle class="sapo-ponto sapo-ponto-1" cx="38" cy="38" r="3.6" fill="${c}"/><circle class="sapo-ponto sapo-ponto-2" cx="50" cy="38" r="3.6" fill="${c}" opacity=".7"/><circle class="sapo-ponto sapo-ponto-3" cx="62" cy="38" r="3.6" fill="${c}" opacity=".4"/>`,
  feito: (c, w) => `
    <path d="M20 22 Q28 12 36 22" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>
    <path d="M64 22 Q72 12 80 22" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>
    <path d="M30 32 Q50 50 70 32 Z" fill="${c}"/>`,
  pergunta: (c, w) => `
    <g class="sapo-olhos"><ellipse cx="26" cy="20" rx="7" ry="10" fill="${c}"/><ellipse cx="74" cy="22" rx="6" ry="8" fill="${c}"/></g>
    <path d="M44 30 Q44 24 50 24 Q56 24 56 29 Q56 33 50 35 L50 38" fill="none" stroke="${c}" stroke-width="${w * 0.8}" stroke-linecap="round"/>
    <circle cx="50" cy="44" r="2.2" fill="${c}"/>`,
  ondulada: (c, w) => `
    <g class="sapo-olhos"><ellipse cx="28" cy="20" rx="7" ry="10" fill="${c}"/><ellipse cx="72" cy="20" rx="7" ry="10" fill="${c}"/></g>
    <path d="M30 36 Q36 30 42 36 T54 36 T66 36" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`,
  erro: (c, w) => `
    <path d="M20 14 L34 26 M34 14 L20 26 M66 14 L80 26 M80 14 L66 26" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>
    <path d="M34 40 Q50 30 66 40" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`,
};

export const EXPRESSOES = Object.keys(SCREENS);

export const CORES = {
  corpo: '#C9DD2E', corpoClaro: '#DDE77A',
  vidro: '#36B7F2', vidroFundo: '#1E8FD6', vidroClaro: '#9FE2FF', brilho: '#E9F8FF',
  tela: '#0B0D0C', led: '#2FDB7A',
  coxa: '#F6A21C', espiral: '#EE7A12', parafuso: '#4A4A4A',
  mao: '#A6DD3C', maoFaixa: '#7CC52E', contorno: '#151515',
  metal: '#8C99A3', metalClaro: '#C9D1D7',
};

// Caixa do desenho (o sapo sentado). Proporção largura/altura = 272/230.
export const VIEWBOX = { x: -6, y: 0, w: 272, h: 230 };

/**
 * @param {object} [o]
 * @param {string} [o.expressao] uma de EXPRESSOES
 * @param {number} [o.traco] espessura do contorno (4 no grande; mais grosso lê melhor pequeno)
 * @param {number} [o.ledW] espessura do traço de LED na telinha
 * @param {boolean} [o.sombra] sombra no chão
 * @param {string} [o.id] sufixo para o id do degradê (vários sapos na mesma página)
 * @param {object} [o.cores] troca de cores (ex.: silhueta para ícone)
 * @param {boolean} [o.dimensoes] põe width/height no <svg> (para arquivos soltos)
 */
export function sapoSvg({ expressao = 'sorriso', traco = 4, ledW = 5, sombra = true, id = 'a', cores = {}, dimensoes = false } = {}) {
  const P = { ...CORES, ...cores };
  const k = P.contorno;
  const s = traco;
  const grad = `sapo-vidro-${id}`;
  const tela = (SCREENS[expressao] || SCREENS.sorriso)(P.led, ledW);
  const st = (w = 1) => `stroke="${k}" stroke-width="${s * w}" stroke-linejoin="round" stroke-linecap="round"`;
  const espelho = (flip, conteudo) => `<g transform="translate(${flip ? 260 : 0} 0) scale(${flip ? -1 : 1} 1)">${conteudo}</g>`;

  const olho = (cx, flip) => `
    <g transform="translate(${cx} 74) scale(${flip ? -1 : 1} 1)">
      <path d="M-32 28 C-38 -8 -24 -50 0 -56 C20 -52 34 -18 30 28 Z" fill="${P.corpo}" ${st()}/>
      <path class="sapo-vidro" d="M-12 -44 C-26 -28 -28 -4 -24 16 L18 10 C20 -14 14 -34 0 -48 Z" fill="url(#${grad})" ${st(0.6)}/>
      <path class="sapo-brilho" d="M-16 -2 C-18 -16 -14 -28 -6 -38" fill="none" stroke="${P.brilho}" stroke-width="${s * 1.1}" stroke-linecap="round"/>
    </g>`;
  // Pé de sapo: membrana, três dedos longos com pontas redondas, faixas claras.
  const pe = (x, y, ang, esc) => `
    <g transform="translate(${x} ${y}) rotate(${ang}) scale(${esc})">
      <path d="M2 -6 C-12 -8 -30 -4 -40 4 L-36 14 C-28 12 -22 16 -20 22 L-12 24 C-10 18 -4 16 2 20 L8 14 C10 6 8 -2 2 -6 Z" fill="${P.mao}" ${st()}/>
      <circle cx="-40" cy="8" r="5.5" fill="${P.mao}" ${st(0.8)}/>
      <circle cx="-17" cy="22" r="5.5" fill="${P.mao}" ${st(0.8)}/>
      <circle cx="5" cy="16" r="5.5" fill="${P.mao}" ${st(0.8)}/>
      <path d="M-30 4 C-22 6 -14 8 -6 6" fill="none" stroke="${P.maoFaixa}" stroke-width="${s}" stroke-linecap="round"/>
      <path d="M-24 10 C-18 12 -12 12 -6 10" fill="none" stroke="${P.corpoClaro}" stroke-width="${s * 0.8}" stroke-linecap="round"/>
    </g>`;
  const espiral = (x, y, r) => `<path d="M${x} ${y} c${4 * r} ${-6 * r} ${12 * r} ${-2 * r} ${10 * r} ${5 * r} c${-2 * r} ${7 * r} ${-14 * r} ${7 * r} ${-16 * r} ${-1 * r} c${-2 * r} ${-10 * r} ${10 * r} ${-16 * r} ${18 * r} ${-10 * r}" fill="none" stroke="${P.espiral}" stroke-width="${s * 0.8}" stroke-linecap="round"/>`;
  const parafusoCoxa = (x, y) => `<circle cx="${x}" cy="${y}" r="6.5" fill="${P.parafuso}" ${st(0.5)}/><path d="M${x - 3} ${y - 3} l6 6 M${x + 3} ${y - 3} l-6 6" stroke="#ddd" stroke-width="1.5"/>`;
  // Coxas atrás do corpo (só aparecem dos lados) e pés grandes no chão.
  const traseira = (flip) => espelho(flip, `
    <path d="M78 150 C60 112 24 116 20 146 C16 172 40 190 66 186 Z" fill="${P.coxa}" ${st()}/>
    ${espiral(34, 150, 1.1)}
    ${flip ? parafusoCoxa(52, 124) : ''}
    ${pe(62, 198, -6, 1.3)}`);
  // Patinhas da frente com a bolinha laranja no pulso.
  const frente = (cx) => `
    <g transform="translate(${cx} 0)">
      <ellipse cx="3" cy="194" rx="10" ry="6" fill="${P.coxa}" ${st(0.7)}/>
      <path d="M-14 212 C-16 202 -8 198 3 198 C14 198 20 202 18 212 Z" fill="${P.mao}" ${st()}/>
      <circle cx="-12" cy="212" r="4" fill="${P.mao}" ${st(0.7)}/><circle cx="3" cy="214" r="4" fill="${P.mao}" ${st(0.7)}/><circle cx="17" cy="212" r="4" fill="${P.mao}" ${st(0.7)}/>
    </g>`;
  const corpo = `
    <path d="M130 58 C192 56 222 104 220 148 C218 182 182 194 130 194 C78 194 42 182 40 148 C38 104 68 56 130 58 Z" fill="${P.corpo}" ${st()}/>
    <path d="M50 152 C74 178 186 178 210 152 C206 180 176 188 130 188 C84 188 54 180 50 152 Z" fill="${P.corpoClaro}"/>
    <path d="M56 104 C66 82 88 70 112 66" fill="none" stroke="${P.corpoClaro}" stroke-width="${s * 1.6}" stroke-linecap="round" opacity=".7"/>
    <ellipse class="sapo-tela" cx="130" cy="114" rx="60" ry="34" fill="${P.tela}" ${st(0.7)}/>
    <g class="sapo-telinha" transform="translate(84 90) scale(0.92)">${tela}</g>`;
  // Parafusos redondos dos lados (o acabamento robótico escolhido).
  const parafusos = [48, 212]
    .map((x) => `<circle cx="${x}" cy="118" r="11" fill="${P.metalClaro}" ${st(0.7)}/><circle cx="${x}" cy="118" r="5" fill="${P.metal}"/><path d="M${x - 6} 118 h12 M${x} 112 v12" stroke="${k}" stroke-width="1.2" opacity=".5"/>`)
    .join('');
  // Juntas de metal entre as coxas e os pés.
  const juntas = [52, 208].map((x) => `<ellipse cx="${x}" cy="186" rx="12" ry="5" fill="${P.metal}" ${st(0.5)}/>`).join('');
  const chao = sombra ? `<ellipse class="sapo-sombra" cx="130" cy="214" rx="116" ry="8" fill="#000" opacity=".12"/>` : '';
  const dims = dimensoes ? ` width="${VIEWBOX.w}" height="${VIEWBOX.h}"` : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" class="sapo-svg" viewBox="${VIEWBOX.x} ${VIEWBOX.y} ${VIEWBOX.w} ${VIEWBOX.h}"${dims} aria-hidden="true" focusable="false">
    <defs><linearGradient id="${grad}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${P.vidroClaro}"/><stop offset=".45" stop-color="${P.vidro}"/><stop offset="1" stop-color="${P.vidroFundo}"/></linearGradient></defs>
    ${chao}
    <g class="sapo-corpo">
      ${olho(98, false)}${olho(162, true)}
      ${traseira(false)}${traseira(true)}
      ${corpo}
      ${parafusos}
      ${juntas}
      ${frente(108)}${frente(152)}
    </g>
  </svg>`;
}

// Cada situação do robô no app vira uma expressão da telinha e um movimento
// (classe CSS em sapo.css). `ms` é quanto a situação fica na tela antes de
// voltar a "parado" (só as que não ficam em laço).
export const SITUACOES = {
  parado: { expressao: 'sorriso', movimento: 'parado' },
  lendo: { expressao: 'linha', movimento: 'lendo' },
  pensando: { expressao: 'pensando', movimento: 'pensando' },
  feito: { expressao: 'feito', movimento: 'feito', ms: 1400 },
  perguntando: { expressao: 'pergunta', movimento: 'perguntando' },
  'nao-entendi': { expressao: 'ondulada', movimento: 'nao-entendi', ms: 1600 },
  erro: { expressao: 'erro', movimento: 'erro', ms: 1600 },
  desfez: { expressao: 'lingua', movimento: 'desfez', ms: 1400 },
};

export function situacao(name) {
  return SITUACOES[name] || SITUACOES.parado;
}
