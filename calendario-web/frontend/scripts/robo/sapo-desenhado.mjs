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

// Desenho base do sapo sentado (viewBox 0 0 260 230), como no desenho do dono:
// olhos de vidro em cima, telinha preta grande, ombros laranja com espiral,
// patas da frente descendo até o chão com mãos verdes listradas, patinhas de trás sob a barriga.
function sapo({ expressao = 'sorriso', traco = 4, contorno = P.contorno, adesivo = false, sombra = true, olhos = 1, led = P.led, ledW = 5 }) {
  const k = contorno;
  const s = traco;
  const tela = SCREENS[expressao](led, ledW);
  const st = (w = 1) => `stroke="${k}" stroke-width="${s * w}" stroke-linejoin="round" stroke-linecap="round"`;
  const olho = (cx, flip) => `
    <g transform="translate(${cx} 74) scale(${flip ? -olhos : olhos} ${olhos})">
      <path d="M-32 28 C-38 -8 -24 -50 0 -56 C20 -52 34 -18 30 28 Z" fill="${P.corpo}" ${st()}/>
      <path d="M-12 -44 C-26 -28 -28 -4 -24 16 L18 10 C20 -14 14 -34 0 -48 Z" fill="url(#vidro)" ${st(0.6)}/>
      <path class="pisca" d="M-16 -2 C-18 -16 -14 -28 -6 -38" fill="none" stroke="${P.brilho}" stroke-width="${s * 1.1}" stroke-linecap="round"/>
    </g>`;
  const mao = (flip) => `
    <g transform="translate(${flip ? 260 : 0} 0) scale(${flip ? -1 : 1} 1)">
      <path d="M52 176 C36 172 16 178 6 188 C-4 196 0 208 12 206 C14 216 28 216 30 207 C36 214 48 212 48 202 C58 204 62 188 52 176 Z" fill="${P.mao}" ${st()}/>
      <path d="M28 182 C36 180 44 182 48 186" fill="none" stroke="${P.corpoClaro}" stroke-width="${s * 0.9}" stroke-linecap="round"/>
      <path d="M12 193 C22 187 36 187 48 192" fill="none" stroke="${P.maoFaixa}" stroke-width="${s * 1.3}" stroke-linecap="round"/>
      <path d="M18 203 C26 198 36 198 44 200" fill="none" stroke="${P.corpoClaro}" stroke-width="${s * 0.9}" stroke-linecap="round"/>
    </g>`;
  const pata = (flip) => `
    <g transform="translate(${flip ? 260 : 0} 0) scale(${flip ? -1 : 1} 1)">
      <path d="M44 130 C30 148 24 164 30 176 L54 178 C60 162 66 146 62 130 Z" fill="${P.braco}" ${st()}/>
      <path d="M36 158 C40 152 48 152 50 158 C48 166 38 168 36 158 Z" fill="${P.espiral}" opacity=".8"/>
      <path d="M50 140 c4 4 4 10 0 14" fill="none" stroke="${P.espiral}" stroke-width="${s * 0.7}" stroke-linecap="round"/>
      <ellipse cx="42" cy="177" rx="13" ry="5" fill="#2b2b2b" ${st(0.5)}/>
    </g>`;
  const ombro = (flip) => `
    <g transform="translate(${flip ? 260 : 0} 0) scale(${flip ? -1 : 1} 1)">
      <path d="M30 104 C24 124 34 142 52 142 C66 140 72 124 68 108 C62 94 38 92 30 104 Z" fill="${P.braco}" ${st()}/>
      <path d="M48 118 c4 -6 12 -2 10 5 c-2 7 -14 7 -16 -1 c-2 -10 10 -16 18 -10" fill="none" stroke="${P.espiral}" stroke-width="${s * 0.8}" stroke-linecap="round"/>
      <path d="M36 112 c3 6 3 12 0 18" fill="none" stroke="${P.espiral}" stroke-width="${s * 0.7}" stroke-linecap="round" opacity=".8"/>
      ${flip ? `<circle cx="52" cy="98" r="7" fill="${P.parafuso}" ${st(0.5)}/><path d="M49 95 l6 6 M55 95 l-6 6" stroke="#ddd" stroke-width="1.5"/>` : ''}
    </g>`;
  const patinha = (cx) => `
    <g transform="translate(${cx} 0)">
      <ellipse cx="0" cy="194" rx="10" ry="6" fill="${P.braco}" ${st(0.7)}/>
      <path d="M-18 212 C-20 202 -10 198 0 198 C10 198 20 202 18 212 C14 218 6 218 4 214 C0 218 -6 218 -6 214 C-10 218 -16 218 -18 212 Z" fill="${P.mao}" ${st()}/>
      <path d="M-6 208 l0 5 M5 208 l0 5" stroke="${k}" stroke-width="${s * 0.5}" stroke-linecap="round"/>
    </g>`;
  const corpo = `
    <path d="M130 58 C192 56 222 104 220 148 C218 182 182 194 130 194 C78 194 42 182 40 148 C38 104 68 56 130 58 Z" fill="${P.corpo}" ${st()}/>
    <path d="M50 152 C74 178 186 178 210 152 C206 180 176 188 130 188 C84 188 54 180 50 152 Z" fill="${P.corpoClaro}"/>
    <path d="M56 104 C66 82 88 70 112 66" fill="none" stroke="${P.corpoClaro}" stroke-width="${s * 1.6}" stroke-linecap="round" opacity=".7"/>
    <ellipse cx="130" cy="114" rx="60" ry="34" fill="${P.tela}" ${st(0.7)}/>
    <g class="telinha" transform="translate(84 90) scale(0.92)">${tela}</g>`;
  const sticker = adesivo ? `<path d="M130 6 C236 10 262 120 256 176 C252 226 190 228 130 228 C70 228 8 226 4 176 C-2 120 24 10 130 6 Z" fill="#fff"/>` : '';
  const chao = sombra ? `<ellipse cx="130" cy="216" rx="114" ry="8" fill="#000" opacity=".12"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 230" width="260" height="230">
    <defs><linearGradient id="vidro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9FE2FF"/><stop offset=".45" stop-color="${P.vidro}"/><stop offset="1" stop-color="${P.vidroFundo}"/></linearGradient></defs>
    ${sticker}${chao}
    ${olho(98, false)}${olho(162, true)}
    ${corpo}
    ${patinha(108)}${patinha(152)}
    ${pata(false)}${pata(true)}
    ${mao(false)}${mao(true)}
    ${ombro(false)}${ombro(true)}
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
  .grande svg{width:260px;height:230px;background:#e9e4ef;border-radius:16px}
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
