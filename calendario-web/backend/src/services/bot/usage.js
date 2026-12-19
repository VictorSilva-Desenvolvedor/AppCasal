// Registro do uso da IA por dia (AiUsage) e a leitura por mês com o preço
// estimado. Cada tentativa do `interpret` (a principal e a reserva) é uma
// chamada. As novas tentativas internas do Gemini em 503 não aparecem aqui:
// contam como a mesma chamada.
const AiUsage = require('../../models/AiUsage');
const prices = require('./prices');
const { dayKeyFromDate } = require('../../utils/dayKey');

function priceFor(model) {
  const name = String(model || '');
  return prices.models.find((p) => name.startsWith(p.match)) || null;
}

function costUsd({ model, inputTokens, outputTokens }) {
  const price = priceFor(model);
  if (!price) return 0;
  return (inputTokens * price.inputPerMTok + outputTokens * price.outputPerMTok) / 1_000_000;
}

function round(n) {
  return Math.round(n * 1e6) / 1e6;
}

// `attempts`: a lista do `interpret` ({ model, usage, error }). Sem lista
// (erro antes de chegar ao fornecedor), conta uma chamada de `model`.
async function recordUsage({ team, purpose = 'bot', provider, attempts, model = '', failed = false, now = new Date() }) {
  const list = attempts && attempts.length ? attempts : [{ model, usage: null, error: failed ? 'falhou' : null }];
  const day = dayKeyFromDate(now);
  for (const a of list) {
    await AiUsage.updateOne(
      { team, day, purpose, provider, model: a.model || model || '' },
      {
        $inc: {
          calls: 1,
          failures: a.error ? 1 : 0,
          inputTokens: a.usage?.inputTokens || 0,
          outputTokens: a.usage?.outputTokens || 0,
        },
      },
      { upsert: true }
    );
  }
}

// O uso de um mês (AAAA-MM) do casal: por dia e o total, com o custo estimado
// em dólar e em reais (cotação da tabela de preços).
async function readUsage({ team, month }) {
  const rows = await AiUsage.find({ team, day: { $gte: `${month}-01`, $lte: `${month}-31` } }).lean();
  const byDay = new Map();
  // `notifyCalls`: quantas das chamadas foram da IA dos avisos (texto-por-ia);
  // `audioCalls`: quantas foram transcrições de áudio do grupo (robo-no-grupo).
  const total = { calls: 0, notifyCalls: 0, audioCalls: 0, failures: 0, inputTokens: 0, outputTokens: 0, costUsd: 0 };
  for (const r of rows) {
    const day = byDay.get(r.day) || { day: r.day, calls: 0, notifyCalls: 0, audioCalls: 0, failures: 0, inputTokens: 0, outputTokens: 0, costUsd: 0 };
    const cost = costUsd(r);
    for (const target of [day, total]) {
      target.calls += r.calls;
      if (r.purpose === 'notify') target.notifyCalls += r.calls;
      if (r.purpose === 'audio') target.audioCalls += r.calls;
      target.failures += r.failures || 0;
      target.inputTokens += r.inputTokens;
      target.outputTokens += r.outputTokens;
      target.costUsd += cost;
    }
    byDay.set(r.day, day);
  }
  const days = [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day)).map((d) => ({ ...d, costUsd: round(d.costUsd) }));
  total.costUsd = round(total.costUsd);
  total.costBrl = round(total.costUsd * prices.usdToBrl);
  return { month, days, total, usdToBrl: prices.usdToBrl, pricesCheckedAt: prices.checkedAt };
}

module.exports = { recordUsage, readUsage, priceFor };
