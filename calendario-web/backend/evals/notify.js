// npm run eval:notify — escreve avisos de exemplo nos três tons com a IA de
// verdade e monta o placar da IA dos avisos (texto-por-ia, Missão 14). Chama
// IA de verdade e gasta cota: não faz parte do `npm test`.
//
// NUNCA abre o banco: o dia e os avisos são fixos (abaixo). Usa as mesmas
// instruções, o mesmo conferente e o mesmo filtro de repetição da produção.
//
// Quantas chamadas: tons x fornecedores x dias. O padrão (3 tons, gemini,
// 1 dia) gasta 3 chamadas.
//
// Opções:
//   --providers gemini,claude   fornecedores (padrão: gemini)
//   --tones direto,carinhoso    tons (padrão: os três)
//   --days 1                    dias simulados (a repetição é medida entre eles)
//   --write                     grava o placar em docs/tasks/texto-por-ia/placar.md
//   --dry                       IA de mentira (sem rede), para conferir o roteiro
//   --delay 4500                espera entre chamadas, em ms (limite por minuto)
const path = require('path');
const fs = require('fs');
const { buildWritePrompt, TONES } = require('../src/services/notify/text/prompt');
const { checkLine, allowedFrom } = require('../src/services/notify/text/check');
const { isRepeat } = require('../src/services/notify/text/repeat');
const { priceFor, costUsd, median } = require('./scoreboard');

const PEOPLE = ['Victor', 'Maria'];
const KNOWN_NAMES = [...PEOPLE, 'Academia', 'Leitura', 'Água', 'Dentista', 'Jantar com os pais', 'Viagem para a praia', 'Lavar louça', 'Arrumar a cama'];

const CONTEXT = {
  person: 'Victor',
  partner: 'Maria',
  moment: { weekday: 'sexta', part: 'tarde' },
  today: { tasksDone: 3, tasksTotal: 6, habitsDone: ['Água'], habitsPending: ['Academia', 'Leitura'] },
  partnerToday: { tasksDone: 5, habitsDone: 2 },
  mood: { mine: 'cansado', partner: 'feliz' },
  recentLines: [],
};

// Um aviso de cada tipo que aceita IA, com o título e os fatos como a
// produção monta (types/*.js e sources/couple.js).
const SAMPLE = [
  { type: 'A.vespera', title: 'Amanhã: Dentista às 15h', facts: { item: 'Dentista', time: '15h', day: 'amanhã', weekday: 'sábado' } },
  { type: 'A.1h', title: 'Jantar com os pais às 20h, em 1 hora', facts: { item: 'Jantar com os pais', time: '20h' } },
  { type: 'A.15min', title: 'Dentista às 15h, em 15 minutos', facts: { item: 'Dentista', time: '15h' } },
  { type: 'A.na-hora', title: 'Dentista às 15h: é agora', facts: { item: 'Dentista', time: '15h' } },
  { type: 'A.contagem', title: 'Faltam 10 dias: Viagem para a praia', facts: { item: 'Viagem para a praia', daysLeft: 10, weekday: 'segunda' } },
  { type: 'B.na-hora', title: 'Hora de Academia', facts: { habit: 'Academia', streak: 12, unit: 'dias', partner: 'Maria', partnerDone: true } },
  { type: 'B.sequencia-em-risco', title: 'Leitura: 4 dias em risco', facts: { habit: 'Leitura', streak: 4, unit: 'dias', until: 'meia-noite' } },
  { type: 'E.bloco-fechado', title: 'Maria fechou a manhã', facts: { partner: 'Maria', period: 'manhã', tasks: 3 } },
  { type: 'E.humor', title: 'Humor da Maria nesta tarde', facts: { name: 'Maria', emotion: 'cansado', period: 'nesta tarde' }, sensitive: true },
];

function parseArgs(argv) {
  const opts = { providers: ['gemini'], tones: Object.keys(TONES), days: 1, write: false, dry: false, delayMs: 4500 };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = () => argv[(i += 1)];
    if (arg === '--providers') opts.providers = next().split(',').map((s) => s.trim()).filter(Boolean);
    else if (arg === '--tones') opts.tones = next().split(',').map((s) => s.trim()).filter(Boolean);
    else if (arg === '--days') opts.days = Number(next());
    else if (arg === '--write') opts.write = true;
    else if (arg === '--dry') opts.dry = true;
    else if (arg === '--delay') opts.delayMs = Number(next());
    else throw new Error(`Opção desconhecida: ${arg}`);
  }
  return opts;
}

const callsFor = (opts) => opts.providers.length * opts.tones.length * opts.days;

// IA de mentira: três opções por aviso, a primeira às vezes com um dia
// inventado (para o conferente ter o que descartar).
async function dryWriter({ prompt }) {
  const { notices } = JSON.parse(prompt.user);
  const lines = new Map(notices.map((n, i) => [n.id, [i % 3 === 0 ? 'Amanhã tem mais.' : `Segue firme, ${n.tone}.`, 'Vai com calma.', 'Hoje conta.']]));
  return { ok: true, provider: 'dry', model: 'dry', usage: { inputTokens: 0, outputTokens: 0 }, ms: 1, lines };
}

async function runNotifyEval({ providers, tones, days, writer, prices, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), delayMs = 0 }) {
  const rows = [];
  for (const provider of providers) {
    for (const tone of tones) {
      const row = { provider, tone, calls: 0, failures: 0, options: 0, notices: 0, accepted: 0, check: 0, repeat: 0, costUsd: 0, ms: [], models: new Set(), samples: [], reasons: {} };
      let recent = [];
      for (let day = 0; day < days; day += 1) {
        const notices = SAMPLE.map((s, i) => ({ id: `n${i + 1}`, type: s.type, title: s.title, facts: s.facts, tone: s.sensitive && tone === 'brincalhao' ? 'carinhoso' : tone }));
        const prompt = buildWritePrompt({ context: { ...CONTEXT, recentLines: recent.slice(-15) }, notices });
        const out = await writer({ prompt, provider });
        row.calls += 1;
        row.ms.push(out.ms || 0);
        if (out.model) row.models.add(out.model);
        row.costUsd += costUsd(out.usage, priceFor(out.model, prices));
        if (!out.ok) row.failures += 1;
        for (let i = 0; i < SAMPLE.length; i += 1) {
          row.notices += 1;
          const allowed = allowedFrom({ title: SAMPLE[i].title, facts: SAMPLE[i].facts, people: PEOPLE });
          for (const option of out.lines.get(notices[i].id) || []) {
            row.options += 1;
            const verdict = checkLine(option, { allowed, knownNames: KNOWN_NAMES });
            if (!verdict.ok) {
              row.check += 1;
              row.reasons[verdict.reason] = (row.reasons[verdict.reason] || 0) + 1;
              continue;
            }
            if (isRepeat(option, recent)) {
              row.repeat += 1;
              continue;
            }
            row.accepted += 1;
            recent.push(option);
            if (row.samples.length < 4) row.samples.push(`${SAMPLE[i].title} / ${option}`);
            break;
          }
        }
        recent = recent.slice(-30);
        if (delayMs) await sleep(delayMs);
      }
      rows.push({ ...row, models: [...row.models], medianMs: median(row.ms) });
    }
  }
  return rows;
}

const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '—');

function renderPlacar(rows, { days, prices, at = new Date().toISOString().slice(0, 10) }) {
  const lines = [
    '# Placar da IA dos avisos (texto-por-ia)',
    '',
    `Gerado por \`npm run eval:notify\` em ${at}. ${SAMPLE.length} avisos de exemplo por chamada (um de cada tipo que aceita IA), ${days} dia(s) simulado(s). Preços de ${prices.checkedAt}.`,
    '',
    '| Fornecedor | Tom | Modelo | Chamadas | Falhas | Avisos com linha | Descartadas pelo conferente | Recusadas por repetição | Preço por lote | Demora (mediana) |',
    '|---|---|---|---|---|---|---|---|---|---|',
  ];
  for (const r of rows) {
    lines.push(
      `| ${r.provider} | ${r.tone} | ${r.models.join(', ') || '—'} | ${r.calls} | ${r.failures} | ${r.accepted}/${r.notices} (${pct(r.accepted, r.notices)}) | ${r.check}/${r.options} (${pct(r.check, r.options)}) | ${r.repeat} | US$ ${(r.costUsd / Math.max(1, r.calls)).toFixed(6)} | ${r.medianMs == null ? '—' : `${(r.medianMs / 1000).toFixed(2)} s`} |`
    );
  }
  lines.push('', '## Motivos de descarte', '');
  for (const r of rows) lines.push(`- ${r.provider} / ${r.tone}: ${Object.entries(r.reasons).map(([k, v]) => `${k} ${v}`).join(', ') || 'nenhum'}`);
  lines.push('', '## Amostras', '');
  for (const r of rows) for (const s of r.samples) lines.push(`- ${r.provider} / ${r.tone}: ${s}`);
  lines.push('', 'Regra do plano: tom com mais de um terço de descarte é desligado; ajustar as instruções em no máximo duas rodadas.');
  return `${lines.join('\n')}\n`;
}

async function main(argv) {
  require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
  const opts = parseArgs(argv);
  const prices = require('../src/services/bot/prices');
  const writer = opts.dry ? dryWriter : (args) => require('../src/services/notify/text/write').writeLines(args);
  console.log(`IA dos avisos: ${callsFor(opts)} chamada(s) ${opts.dry ? 'de mentira' : 'de verdade'}.`);
  const rows = await runNotifyEval({ ...opts, writer, prices, delayMs: opts.dry ? 0 : opts.delayMs });
  const md = renderPlacar(rows, { days: opts.days, prices });
  if (opts.write && !opts.dry) {
    const file = path.join(__dirname, '..', '..', '..', 'docs', 'tasks', 'texto-por-ia', 'placar.md');
    fs.writeFileSync(file, md);
    console.log(`Placar gravado em ${file}`);
  } else {
    console.log(md);
  }
}

if (require.main === module) {
  main(process.argv.slice(2)).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { parseArgs, callsFor, runNotifyEval, renderPlacar, dryWriter, SAMPLE };
