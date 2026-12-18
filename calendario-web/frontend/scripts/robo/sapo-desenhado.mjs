// Gera os SVGs de conferência do sapo-robô final (as 8 expressões da telinha)
// e uma folha HTML. O desenho mora em src/components/sapo/sapoDesenho.js, o
// mesmo que o app usa. Os modelos A e B e os outros estilos robóticos ficam
// só no histórico do git.
// Uso: node scripts/robo/sapo-desenhado.mjs <pasta-de-saída>
import fs from 'node:fs';
import path from 'node:path';
import { EXPRESSOES, sapoSvg } from '../../src/components/sapo/sapoDesenho.js';

const out = process.argv[2];
if (!out) throw new Error('informe a pasta de saída');
fs.mkdirSync(out, { recursive: true });

for (const f of fs.readdirSync(out)) if (f.endsWith('.svg')) fs.unlinkSync(path.join(out, f));
for (const e of EXPRESSOES) fs.writeFileSync(path.join(out, `sapo-final-${e}.svg`), sapoSvg({ expressao: e, dimensoes: true }));

let n = 0;
const svg = (o) => sapoSvg({ ...o, id: `f${(n += 1)}` });
fs.writeFileSync(path.join(out, 'folha.html'), `<!doctype html><meta charset="utf-8"><style>
  body{font-family:system-ui,sans-serif;background:#f7f4f9;margin:24px;color:#222;width:1260px}
  h1{font-size:22px;margin:0 0 4px} p{margin:2px 0 8px;color:#666;font-size:13px}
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
</style><h1>Sapo-robô final — modelo C, parafusos dos lados, juntas de metal nas pernas</h1>
<p>Grande, as 8 expressões da telinha e uma prévia na conversa (claro e escuro).</p>
<div class="linha">
  <div class="grande">${svg({})}</div>
  <div class="exprs">${EXPRESSOES.map((e) => `<figure>${svg({ expressao: e })}<figcaption>${e}</figcaption></figure>`).join('')}</div>
  <div class="chat">
    <div class="msg eu">fui na academia hj</div>
    <div class="msg robo"><span class="av">${svg({ expressao: 'feito', traco: 6, ledW: 7.5, sombra: false })}</span><span class="txt">Marquei Academia de hoje para você.</span></div>
    <div class="msg robo escuro"><span class="av">${svg({ expressao: 'pergunta', traco: 6, ledW: 7.5, sombra: false })}</span><span class="txt">É todo ano?</span></div>
  </div>
</div>`);
console.log('ok', EXPRESSOES.length, 'expressões');
