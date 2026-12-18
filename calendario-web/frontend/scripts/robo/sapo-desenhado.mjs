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

// Desenho base do sapo sentado (viewBox 0 0 260 230), lido do desenho do dono:
// as partes laranja com espiral são as COXAS das patas de trás, dobradas ao lado do corpo;
// os pés verdes grandes são pés de sapo (dedos longos com pontas redondas e membrana);
// as patinhas pequenas do meio são as patas da frente, com a bolinha laranja no pulso.
function sapo({ robo = 0, modelo = 'A', expressao = 'sorriso', traco = 4, contorno = P.contorno, sombra = true, led = P.led, ledW = 5 }) {
  const k = contorno;
  const s = traco;
  const tela = SCREENS[expressao](led, ledW);
  const st = (w = 1) => `stroke="${k}" stroke-width="${s * w}" stroke-linejoin="round" stroke-linecap="round"`;
  const espelho = (flip, conteudo) => `<g transform="translate(${flip ? 260 : 0} 0) scale(${flip ? -1 : 1} 1)">${conteudo}</g>`;
  const olho = (cx, flip) => `
    <g transform="translate(${cx} 74) scale(${flip ? -1 : 1} 1)">
      <path d="M-32 28 C-38 -8 -24 -50 0 -56 C20 -52 34 -18 30 28 Z" fill="${P.corpo}" ${st()}/>
      <path d="M-12 -44 C-26 -28 -28 -4 -24 16 L18 10 C20 -14 14 -34 0 -48 Z" fill="url(#vidro)" ${st(0.6)}/>
      <path class="pisca" d="M-16 -2 C-18 -16 -14 -28 -6 -38" fill="none" stroke="${P.brilho}" stroke-width="${s * 1.1}" stroke-linecap="round"/>
    </g>`;
  // Pé de sapo: membrana verde, três dedos longos com pontas redondas, faixas claras.
  const pe = (x, y, ang = 0, esc = 1) => `
    <g transform="translate(${x} ${y}) rotate(${ang}) scale(${esc})">
      <path d="M2 -6 C-12 -8 -30 -4 -40 4 L-36 14 C-28 12 -22 16 -20 22 L-12 24 C-10 18 -4 16 2 20 L8 14 C10 6 8 -2 2 -6 Z" fill="${P.mao}" ${st()}/>
      <circle cx="-40" cy="8" r="5.5" fill="${P.mao}" ${st(0.8)}/>
      <circle cx="-17" cy="22" r="5.5" fill="${P.mao}" ${st(0.8)}/>
      <circle cx="5" cy="16" r="5.5" fill="${P.mao}" ${st(0.8)}/>
      <path d="M-30 4 C-22 6 -14 8 -6 6" fill="none" stroke="${P.maoFaixa}" stroke-width="${s}" stroke-linecap="round"/>
      <path d="M-24 10 C-18 12 -12 12 -6 10" fill="none" stroke="${P.corpoClaro}" stroke-width="${s * 0.8}" stroke-linecap="round"/>
    </g>`;
  const espiral = (x, y, r = 1) => `<path d="M${x} ${y} c${4 * r} ${-6 * r} ${12 * r} ${-2 * r} ${10 * r} ${5 * r} c${-2 * r} ${7 * r} ${-14 * r} ${7 * r} ${-16 * r} ${-1 * r} c${-2 * r} ${-10 * r} ${10 * r} ${-16 * r} ${18 * r} ${-10 * r}" fill="none" stroke="${P.espiral}" stroke-width="${s * 0.8}" stroke-linecap="round"/>`;
  const parafuso = (x, y) => `<circle cx="${x}" cy="${y}" r="6.5" fill="${P.parafuso}" ${st(0.5)}/><path d="M${x - 3} ${y - 3} l6 6 M${x + 3} ${y - 3} l-6 6" stroke="#ddd" stroke-width="1.5"/>`;

  // Pata de trás, um lado (desenhada para o lado esquerdo; o direito é espelhado).
  const traseira = {
    // A — coxa dobrada como no desenho: joelho para cima e para fora, canela descendo, pé aberto para fora.
    A: (flip) => espelho(flip, `
      <path d="M70 176 C46 178 26 160 28 130 C30 106 50 98 64 110 C78 124 84 160 70 176 Z" fill="${P.braco}" ${st()}/>
      ${espiral(44, 134, 1.1)}
      <path d="M36 150 c4 6 10 8 16 6" fill="none" stroke="${P.espiral}" stroke-width="${s * 0.7}" stroke-linecap="round" opacity=".8"/>
      ${flip ? parafuso(58, 112) : ''}
      <path d="M32 146 C26 160 34 178 44 188 L58 186 C56 172 50 158 42 148 Z" fill="${P.braco}" ${st()}/>
      <ellipse cx="50" cy="190" rx="12" ry="4.5" fill="#2b2b2b" ${st(0.5)}/>
      ${pe(58, 196, -8, 1.15)}`),
    // B — sapo agachado: coxas grandes e redondas encostadas no quadril, pés compridos à frente delas.
    B: (flip) => espelho(flip, `
      <ellipse cx="50" cy="160" rx="34" ry="28" fill="${P.braco}" ${st()} transform="rotate(-18 50 160)"/>
      ${espiral(44, 160, 1.2)}
      ${flip ? parafuso(62, 138) : ''}
      <ellipse cx="54" cy="190" rx="11" ry="4.5" fill="#2b2b2b" ${st(0.5)}/>
      ${pe(60, 198, -4, 1.25)}`),
    // C — pronto para pular: coxas atrás do corpo (só aparecem dos lados), pés grandes no chão.
    C: (flip) => espelho(flip, `
      <path d="M78 150 C60 112 24 116 20 146 C16 172 40 190 66 186 Z" fill="${P.braco}" ${st()}/>
      ${espiral(34, 150, 1.1)}
      ${flip ? parafuso(52, 124) : ''}
      ${pe(62, 198, -6, 1.3)}`),
  }[modelo];
  const atras = modelo === 'C'; // no C as coxas ficam atrás do corpo
  const frente = (cx) => `
    <g transform="translate(${cx} 0)">
      <ellipse cx="3" cy="194" rx="10" ry="6" fill="${P.braco}" ${st(0.7)}/>
      <path d="M-14 212 C-16 202 -8 198 3 198 C14 198 20 202 18 212 Z" fill="${P.mao}" ${st()}/>
      <circle cx="-12" cy="212" r="4" fill="${P.mao}" ${st(0.7)}/><circle cx="3" cy="214" r="4" fill="${P.mao}" ${st(0.7)}/><circle cx="17" cy="212" r="4" fill="${P.mao}" ${st(0.7)}/>
    </g>`;

  const rebite = (x, y, r = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#B9C2C9" ${st(0.45)}/><circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.35}" fill="#fff" opacity=".8"/>`;
  const metal = `
    ${robo >= 1 ? `
      <path d="M58 98 C70 86 86 80 100 78" fill="none" stroke="${P.corpoSombra}" stroke-width="${s * 0.7}" stroke-dasharray="1 0"/>
      <path d="M50 150 C74 170 186 170 210 150" fill="none" stroke="${P.corpoSombra}" stroke-width="${s * 0.7}"/>
      ${rebite(60, 150)}${rebite(200, 150)}
      <ellipse cx="130" cy="114" rx="66" ry="40" fill="none" stroke="#8C99A3" stroke-width="${s * 1.3}"/>
      ${rebite(70, 92, 2.6)}${rebite(190, 92, 2.6)}${rebite(70, 136, 2.6)}${rebite(190, 136, 2.6)}` : ''}
    ${robo >= 2 ? `
      <g transform="translate(130 58)">
        <path d="M-3 0 L-2 -16 L2 -16 L3 0 Z" fill="#8C99A3" ${st(0.5)}/>
        <circle cx="0" cy="-20" r="5" fill="${P.led}" ${st(0.6)}/><circle cx="-1.5" cy="-21.5" r="1.6" fill="#fff" opacity=".9"/>
      </g>
      <path d="M96 178 L164 178" stroke="${P.corpoSombra}" stroke-width="${s * 0.7}" stroke-linecap="round"/>
      <rect x="112" y="166" width="36" height="7" rx="3" fill="#2b2b2b" ${st(0.4)}/>
      <circle cx="119" cy="169.5" r="1.8" fill="${P.led}"/><circle cx="127" cy="169.5" r="1.8" fill="#F6C21C"/><circle cx="135" cy="169.5" r="1.8" fill="#E8503A"/>` : ''}
    ${robo >= 3 ? `
      <path d="M130 60 L130 104" stroke="${P.corpoSombra}" stroke-width="${s * 0.6}" opacity=".0"/>
      <path d="M44 120 L60 120 M200 120 L216 120" stroke="${P.corpoSombra}" stroke-width="${s * 0.7}" stroke-linecap="round"/>
      <path d="M48 112 C46 126 46 140 50 152 M212 112 C214 126 214 140 210 152" fill="none" stroke="${P.corpoSombra}" stroke-width="${s * 0.7}"/>
      ${rebite(56, 116, 2.4)}${rebite(204, 116, 2.4)}` : ''}`;
  const juntas = robo >= 1 ? `
    ${[ [52, 186], [208, 186] ].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="12" ry="5" fill="#8C99A3" ${st(0.5)}/>`).join('')}` : '';
  const olhoAro = (cx, flip) => robo >= 1 ? `
    <g transform="translate(${cx} 74) scale(${flip ? -1 : 1} 1)">
      <path d="M-12 -44 C-26 -28 -28 -4 -24 16 L18 10 C20 -14 14 -34 0 -48 Z" fill="none" stroke="#8C99A3" stroke-width="${s * 0.9}"/>
      ${robo >= 2 ? rebite(-20, 14, 2.4) : ''}
    </g>` : '';
  const corpo = `
    <path d="M130 58 C192 56 222 104 220 148 C218 182 182 194 130 194 C78 194 42 182 40 148 C38 104 68 56 130 58 Z" fill="${P.corpo}" ${st()}/>
    <path d="M50 152 C74 178 186 178 210 152 C206 180 176 188 130 188 C84 188 54 180 50 152 Z" fill="${P.corpoClaro}"/>
    <path d="M56 104 C66 82 88 70 112 66" fill="none" stroke="${P.corpoClaro}" stroke-width="${s * 1.6}" stroke-linecap="round" opacity=".7"/>
    <ellipse cx="130" cy="114" rx="60" ry="34" fill="${P.tela}" ${st(0.7)}/>
    <g class="telinha" transform="translate(84 90) scale(0.92)">${tela}</g>`;
  const chao = sombra ? `<ellipse cx="130" cy="214" rx="116" ry="8" fill="#000" opacity=".12"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 0 272 230" width="272" height="230">
    <defs><linearGradient id="vidro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9FE2FF"/><stop offset=".45" stop-color="${P.vidro}"/><stop offset="1" stop-color="${P.vidroFundo}"/></linearGradient></defs>
    ${chao}
    ${olho(98, false)}${olho(162, true)}
    ${olhoAro(98, false)}${olhoAro(162, true)}
    ${atras ? traseira(false) + traseira(true) : ''}
    ${corpo}
    ${metal}
    ${atras ? '' : traseira(false) + traseira(true)}
    ${juntas}
    ${frente(108)}${frente(152)}
  </svg>`;
}

const VERSOES = [
  { id: 'c0-atual', nome: 'C. Atual', nota: 'o escolhido, sem mudança', opts: { modelo: 'C', robo: 0 } },
  { id: 'c1-leve', nome: 'C + robótico leve', nota: 'aro de metal na telinha e nos olhos, rebites, emendas de chapa, juntas de metal nos pés', opts: { modelo: 'C', robo: 1 } },
  { id: 'c2-medio', nome: 'C + robótico médio', nota: 'o leve + antena com luz verde e painel de luzes na barriga', opts: { modelo: 'C', robo: 2 } },
  { id: 'c3-forte', nome: 'C + robótico forte', nota: 'o médio + mais emendas e rebites nas laterais', opts: { modelo: 'C', robo: 3 } },
];
const EXPR = ['sorriso', 'pensando', 'feito', 'pergunta', 'lingua', 'linha', 'ondulada', 'erro'];

for (const f of fs.readdirSync(out)) if (f.endsWith('.svg')) fs.unlinkSync(path.join(out, f));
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
  .grande svg{width:272px;height:230px;background:#e9e4ef;border-radius:16px}
  .exprs{display:grid;grid-template-columns:repeat(4,96px);gap:6px}
  figure{margin:0;text-align:center;font-size:11px;color:#666} figure svg{width:96px;height:88px;background:#e9e4ef;border-radius:10px}
  .chat{display:flex;flex-direction:column;gap:8px;width:330px}
  .msg{font-size:14px;padding:8px 12px;border-radius:14px;max-width:260px}
  .eu{align-self:flex-end;background:#dfe6f7}
  .robo{display:flex;gap:8px;align-items:center;background:#fff;border:1px solid #e3dcea}
  .robo.escuro{background:#1b1a26;color:#eee;border-color:#1b1a26}
  .av svg{width:52px;height:48px;display:block}
</style><h1>Sapo-robô desenhado — modelos de pata (vetor, anima por código)</h1>
<p>Cada versão: grande, as 8 expressões da telinha e uma prévia na conversa (claro e escuro).</p>${linhas}`);
console.log('ok', VERSOES.length, 'versões');
