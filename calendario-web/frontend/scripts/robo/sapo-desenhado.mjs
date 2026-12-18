// Gera versões desenhadas (vetor) do sapo-robô do dono e uma folha de comparação.
// Uso: node scripts/robo/sapo-desenhado.mjs <pasta-de-saída>
// Cada versão é um SVG; a telinha recebe a expressão por parâmetro.
import fs from 'node:fs';
import path from 'node:path';

const out = process.argv[2];
if (!out) throw new Error('informe a pasta de saída');
fs.mkdirSync(out, { recursive: true });

// Expressões da telinha (desenhadas dentro de uma caixa 0..100 x 0..50).
const SCREENS = {
  sorriso: (c, w) => `
    <ellipse cx="28" cy="20" rx="7" ry="10" fill="${c}"/><ellipse cx="72" cy="20" rx="7" ry="10" fill="${c}"/>
    <path d="M30 34 Q50 46 70 34" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`,
  lingua: (c, w) => `
    <ellipse cx="28" cy="20" rx="7" ry="10" fill="${c}"/><ellipse cx="72" cy="20" rx="7" ry="10" fill="${c}"/>
    <path d="M32 32 Q50 38 68 32" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>
    <path d="M44 35 L44 43 Q50 49 56 43 L56 35" fill="none" stroke="${c}" stroke-width="${w * 0.8}" stroke-linejoin="round"/>`,
  linha: (c, w) => `
    <ellipse cx="26" cy="24" rx="7" ry="10" fill="${c}"/><ellipse cx="74" cy="24" rx="7" ry="10" fill="${c}"/>
    <path d="M33 24 L67 24" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`,
  pensando: (c) => `
    <ellipse cx="28" cy="18" rx="7" ry="9" fill="${c}"/><ellipse cx="72" cy="18" rx="7" ry="9" fill="${c}"/>
    <circle cx="38" cy="38" r="3.2" fill="${c}"/><circle cx="50" cy="38" r="3.2" fill="${c}" opacity=".7"/><circle cx="62" cy="38" r="3.2" fill="${c}" opacity=".4"/>`,
  feito: (c, w) => `
    <path d="M20 22 Q28 12 36 22" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>
    <path d="M64 22 Q72 12 80 22" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>
    <path d="M30 32 Q50 50 70 32 Z" fill="${c}"/>`,
  pergunta: (c, w) => `
    <ellipse cx="26" cy="20" rx="7" ry="10" fill="${c}"/><ellipse cx="74" cy="22" rx="6" ry="8" fill="${c}"/>
    <path d="M44 30 Q44 24 50 24 Q56 24 56 29 Q56 33 50 35 L50 38" fill="none" stroke="${c}" stroke-width="${w * 0.8}" stroke-linecap="round"/>
    <circle cx="50" cy="44" r="2.2" fill="${c}"/>`,
  ondulada: (c, w) => `
    <ellipse cx="28" cy="20" rx="7" ry="10" fill="${c}"/><ellipse cx="72" cy="20" rx="7" ry="10" fill="${c}"/>
    <path d="M30 36 Q36 30 42 36 T54 36 T66 36" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`,
  erro: (c, w) => `
    <path d="M20 14 L34 26 M34 14 L20 26 M66 14 L80 26 M80 14 L66 26" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>
    <path d="M34 40 Q50 30 66 40" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`,
};

const P = {
  corpo: '#C9DD2E', corpoClaro: '#DDE77A', corpoSombra: '#A9C21F', faixa: '#8FD13A',
  vidro: '#36B7F2', vidroFundo: '#1E8FD6', brilho: '#E9F8FF',
  tela: '#0B0D0C', led: '#2FDB7A',
  braco: '#F6A21C', espiral: '#EE7A12', parafuso: '#4A4A4A',
  mao: '#A6DD3C', maoFaixa: '#7CC52E', contorno: '#151515',
};

// Desenho base do sapo (viewBox 0 0 240 220). Opções mudam traço e acabamento.
function sapo({ expressao = 'sorriso', traco = 4, contorno = P.contorno, adesivo = false, sombra = true, cabeca = 1, olhos = 1, bracos = true, led = P.led, ledW = 5 }) {
  const k = contorno;
  const s = traco;
  const tela = SCREENS[expressao](led, ledW);
  const olho = (cx, flip) => `
    <g transform="translate(${cx} 48) scale(${flip ? -olhos : olhos} ${olhos})">
      <path d="M-30 30 Q-36 -18 -6 -40 Q8 -44 18 -30 Q34 -8 30 30 Z" fill="${P.corpo}" stroke="${k}" stroke-width="${s}" stroke-linejoin="round"/>
      <path d="M-20 16 Q-24 -14 -4 -30 Q8 -32 14 -22 Q24 -6 20 16 Z" fill="${P.vidro}" stroke="${k}" stroke-width="${s * 0.6}"/>
      <path d="M2 14 Q2 -12 10 -22 Q22 -6 18 14 Z" fill="${P.vidroFundo}" opacity=".55"/>
      <path class="pisca" d="M-15 2 Q-15 -14 -4 -19" fill="none" stroke="${P.brilho}" stroke-width="${s * 1.2}" stroke-linecap="round"/>
    </g>`;
  const braco = (lado) => {
    const x = lado < 0 ? 34 : 206;
    const m = lado < 0 ? 1 : -1;
    return `
    <g transform="translate(${x} 128) scale(${m} 1)">
      <path d="M8 -26 Q-22 -22 -20 6 Q-18 28 4 30 Q20 16 18 -8 Z" fill="${P.braco}" stroke="${k}" stroke-width="${s}" stroke-linejoin="round"/>
      <path d="M-4 0 q6 -8 10 0 q2 8 -8 8 q-10 -2 -6 -14" fill="none" stroke="${P.espiral}" stroke-width="${s * 0.8}" stroke-linecap="round"/>
      ${lado > 0 ? `<circle cx="10" cy="-18" r="6" fill="${P.parafuso}" stroke="${k}" stroke-width="${s * 0.5}"/><path d="M7 -21 l6 6 M13 -21 l-6 6" stroke="#ddd" stroke-width="1.4"/>` : ''}
      <path d="M-4 28 Q-30 36 -34 50 Q-30 60 -18 56 Q-12 66 -2 60 Q6 66 10 56 Q14 44 6 30 Z" fill="${P.mao}" stroke="${k}" stroke-width="${s}" stroke-linejoin="round"/>
      <path d="M-22 48 Q-10 42 2 46" fill="none" stroke="${P.maoFaixa}" stroke-width="${s}" stroke-linecap="round"/>
    </g>`;
  };
  const pe = (cx) => `
    <g transform="translate(${cx} 196)">
      <ellipse cx="0" cy="-10" rx="11" ry="7" fill="${P.braco}" stroke="${k}" stroke-width="${s * 0.7}"/>
      <path d="M-20 4 Q-20 -8 0 -8 Q20 -8 20 4 Q14 12 6 8 Q0 14 -6 8 Q-14 12 -20 4 Z" fill="${P.mao}" stroke="${k}" stroke-width="${s}" stroke-linejoin="round"/>
    </g>`;
  const corpo = `
    <path d="M120 66 Q206 62 210 130 Q212 188 120 192 Q28 188 30 130 Q34 62 120 66 Z" fill="${P.corpo}" stroke="${k}" stroke-width="${s}" stroke-linejoin="round"/>
    <path d="M56 150 Q120 176 184 150 Q180 184 120 186 Q60 184 56 150 Z" fill="${P.corpoClaro}"/>
    <path d="M44 128 Q46 88 80 74" fill="none" stroke="${P.corpoClaro}" stroke-width="${s * 2}" stroke-linecap="round" opacity=".8"/>
    <g transform="translate(62 86) scale(1.16 1.16)">
      <path d="M8 0 Q50 -8 92 0 Q106 24 92 48 Q50 56 8 48 Q-6 24 8 0 Z" fill="${P.tela}" stroke="${k}" stroke-width="${s * 0.6}"/>
      <g class="telinha">${tela}</g>
    </g>`;
  const sticker = adesivo
    ? `<g opacity="1" transform="translate(0 0)">
        <path d="M120 22 Q226 24 226 124 Q228 214 120 214 Q12 214 14 124 Q14 24 120 22 Z" fill="#fff"/>
      </g>`
    : '';
  const sombraChao = sombra ? `<ellipse cx="120" cy="206" rx="78" ry="8" fill="#000" opacity=".12"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 220" width="240" height="220">
    ${sticker}${sombraChao}
    <g transform="translate(120 112) scale(${cabeca}) translate(-120 -112)">
      ${pe(92)}${pe(148)}
      ${olho(86, false)}${olho(154, true)}
      ${corpo}
      ${bracos ? braco(-1) : ''}
      ${bracos ? braco(1) : ''}
    </g>
  </svg>`;
}

const VERSOES = [
  { id: 'v1-fiel', nome: '1. Fiel ao desenho', nota: 'traço preto médio, igual ao seu', opts: { traco: 4 } },
  { id: 'v2-fofo', nome: '2. Fofo', nota: 'traço grosso, olhos maiores, mais "mascote"', opts: { traco: 6, olhos: 1.15 } },
  { id: 'v3-adesivo', nome: '3. Adesivo', nota: 'borda branca de figurinha, sem sombra', opts: { traco: 4, adesivo: true, sombra: false } },
  { id: 'v4-suave', nome: '4. Traço suave', nota: 'contorno verde-escuro fino, mais delicado', opts: { traco: 2.5, contorno: '#3E5A12' } },
];
const EXPR = ['sorriso', 'pensando', 'feito', 'pergunta', 'lingua', 'linha', 'ondulada', 'erro'];

for (const v of VERSOES) {
  for (const e of EXPR) fs.writeFileSync(path.join(out, `${v.id}-${e}.svg`), sapo({ ...v.opts, expressao: e }));
}

// Folha HTML: versão grande + as 8 expressões pequenas, e uma prévia em balão de conversa.
const linhas = VERSOES.map((v) => `
  <section>
    <h2>${v.nome}</h2><p>${v.nota}</p>
    <div class="linha">
      <div class="grande">${sapo({ ...v.opts, expressao: 'sorriso' })}</div>
      <div class="exprs">${EXPR.map((e) => `<figure>${sapo({ ...v.opts, expressao: e })}<figcaption>${e}</figcaption></figure>`).join('')}</div>
      <div class="chat">
        <div class="msg eu">fui na academia hj</div>
        <div class="msg robo"><span class="av">${sapo({ ...v.opts, expressao: 'feito' })}</span><span class="txt">Marquei Academia de hoje para você.</span></div>
        <div class="msg robo escuro"><span class="av">${sapo({ ...v.opts, expressao: 'pergunta' })}</span><span class="txt">É todo ano?</span></div>
      </div>
    </div>
  </section>`).join('');
fs.writeFileSync(path.join(out, 'folha.html'), `<!doctype html><meta charset="utf-8"><style>
  body{font-family:system-ui,sans-serif;background:#f7f4f9;margin:24px;color:#222;width:1260px}
  h1{font-size:22px;margin:0 0 4px} h2{font-size:18px;margin:18px 0 0} p{margin:2px 0 8px;color:#666;font-size:13px}
  .linha{display:flex;gap:18px;align-items:center}
  .grande svg{width:240px;height:220px;background:#e9e4ef;border-radius:16px}
  .exprs{display:grid;grid-template-columns:repeat(4,96px);gap:6px}
  figure{margin:0;text-align:center;font-size:11px;color:#666} figure svg{width:96px;height:88px;background:#e9e4ef;border-radius:10px}
  .chat{display:flex;flex-direction:column;gap:8px;width:330px}
  .msg{font-size:14px;padding:8px 12px;border-radius:14px;max-width:260px}
  .eu{align-self:flex-end;background:#dfe6f7}
  .robo{display:flex;gap:8px;align-items:center;background:#fff;border:1px solid #e3dcea}
  .robo.escuro{background:#1b1a26;color:#eee;border-color:#1b1a26}
  .av svg{width:52px;height:48px;display:block}
</style><h1>Sapo-robô desenhado — 4 versões (vetor, anima por código)</h1>
<p>Cada versão: grande, as 8 expressões da telinha e uma prévia na conversa (claro e escuro).</p>${linhas}`);
console.log('ok', VERSOES.length, 'versões');
