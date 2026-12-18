// Medição avulsa de custo e demora para o texto dos avisos (pedido da tarefa
// texto-por-ia). Um lote de exemplo de avisos, com fatos fixos, vai para cada
// fornecedor; mede-se tokens, preço e tempo. Não grava nada e não abre o banco.
const { priceFor, costUsd, median, percentile } = require('./scoreboard');

const SYSTEM = `Você escreve a segunda linha de avisos de celular de um app de calendário de um casal, em português do Brasil. Uma frase curta (até 90 caracteres), calorosa e direta, usando só os fatos dados. Não invente nomes, números nem horários.`;

// Fatos de exemplo, no espírito dos tipos do catálogo (avisos-essenciais).
const SAMPLE_NOTICES = [
  { type: 'A.vespera', facts: { title: 'Dentista', when: 'amanhã às 14:00' } },
  { type: 'A.1h', facts: { title: 'Jantar com os pais da Maria', when: 'às 20:00' } },
  { type: 'A.contagem', facts: { title: 'Viagem para a praia', daysLeft: 10 } },
  { type: 'B.na-hora', facts: { habit: 'Academia', streak: 4 } },
  { type: 'B.sequencia-em-risco', facts: { habit: 'Água', streak: 12, hoursLeft: 3 } },
  { type: 'C.abre-periodo', facts: { period: 'manhã', tasks: ['Arrumar a cama', 'Tomar café da manhã', 'Pegar marmita'] } },
  { type: 'C.fecha-periodo', facts: { period: 'noite', pending: ['Escovar os dentes', 'Ir dormir'] } },
  { type: 'E.bloco-fechado', facts: { partner: 'Maria', period: 'manhã' } },
  { type: 'H.manha', facts: { events: 1, habits: 2, tasks: 6 } },
  { type: 'H.fechamento', facts: { done: 9, total: 11, habitsDone: 2 } },
];

const GEMINI_LINE_SCHEMA = {
  type: 'OBJECT',
  properties: { line: { type: 'STRING' } },
  required: ['line'],
};
const JSON_LINE_SCHEMA = {
  type: 'object',
  properties: { line: { type: 'string' } },
  required: ['line'],
  additionalProperties: false,
};

function userPrompt(notice) {
  return `Tipo do aviso: ${notice.type}\nFatos: ${JSON.stringify(notice.facts)}`;
}

const PROVIDER_MODULES = {
  gemini: () => require('../src/services/bot/providers/gemini'),
  claude: () => require('../src/services/bot/providers/claude'),
};

// `completeFn(provider, { system, user, signal })` existe para os testes.
async function measureNotices({
  providers,
  prices,
  notices = SAMPLE_NOTICES,
  completeFn,
  timeoutMs = 30000,
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  delayMs = {},
  textsPerDay = 40,
}) {
  const call =
    completeFn ||
    ((provider, args) =>
      PROVIDER_MODULES[provider]().complete({ ...args, geminiSchema: GEMINI_LINE_SCHEMA, jsonSchema: JSON_LINE_SCHEMA }));

  const results = [];
  for (const provider of providers) {
    const rows = [];
    for (const notice of notices) {
      const started = Date.now();
      try {
        const out = await call(provider, { system: SYSTEM, user: userPrompt(notice), signal: AbortSignal.timeout(timeoutMs) });
        rows.push({ ok: true, ms: Date.now() - started, usage: out.usage, model: out.model, text: out.text });
      } catch (err) {
        rows.push({ ok: false, ms: Date.now() - started, error: err.message });
      }
      if (delayMs[provider]) await sleep(delayMs[provider]);
    }
    const ok = rows.filter((r) => r.ok);
    const costs = ok.map((r) => costUsd(r.usage, priceFor(r.model, prices)));
    const perText = costs.length ? costs.reduce((a, b) => a + b, 0) / costs.length : 0;
    results.push({
      provider,
      models: [...new Set(ok.map((r) => r.model))],
      calls: rows.length,
      failures: rows.length - ok.length,
      costPerTextUsd: perText,
      costPerMonthBrl: perText * textsPerDay * 30 * prices.usdToBrl,
      medianMs: median(ok.map((r) => r.ms)),
      p90Ms: percentile(ok.map((r) => r.ms), 90),
      samples: ok.slice(0, 3).map((r) => r.text),
    });
  }
  return { textsPerDay, results };
}

function renderNotices({ textsPerDay, results }) {
  const lines = [
    '## Texto dos avisos (medição avulsa para texto-por-ia)',
    '',
    `Lote de exemplo de ${SAMPLE_NOTICES.length} avisos por fornecedor. Mês = ${textsPerDay} textos por dia, 30 dias.`,
    '',
    '| Fornecedor | Modelo | Preço por texto | Preço por mês | Mediana | p90 | Falhas |',
    '|---|---|---|---|---|---|---|',
  ];
  for (const r of results) {
    lines.push(
      `| ${r.provider} | ${r.models.join(', ')} | US$ ${r.costPerTextUsd.toFixed(6)} | R$ ${r.costPerMonthBrl.toFixed(2).replace('.', ',')} | ${r.medianMs == null ? '—' : `${(r.medianMs / 1000).toFixed(2)} s`} | ${r.p90Ms == null ? '—' : `${(r.p90Ms / 1000).toFixed(2)} s`} | ${r.failures}/${r.calls} |`
    );
  }
  return `${lines.join('\n')}\n`;
}

module.exports = { measureNotices, renderNotices, SAMPLE_NOTICES };
