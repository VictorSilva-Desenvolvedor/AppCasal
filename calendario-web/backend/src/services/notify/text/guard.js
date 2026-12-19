// Trava de segurança da IA dos avisos (texto-por-ia). Antes de cada chamada:
//
// - chave de desligar: NOTIFY_AI_ENABLED=false (sem a chave do fornecedor,
//   também fica desligada);
// - teto diário por casal: NOTIFY_AI_DAILY_CALLS chamadas dos avisos por dia
//   de São Paulo (padrão 40), contadas no AiUsage com o motivo "notify";
// - o robô tem prioridade: a cota gratuita do Gemini (cerca de 350 chamadas
//   por dia) é uma só para o robô e os avisos. Quando o total do dia, somando
//   todos os usos e casais, chega a NOTIFY_AI_SHARED_STOP (padrão 250), os
//   avisos param e o resto fica para o robô;
// - três falhas seguidas: nada mais até o dia seguinte (guardado na memória;
//   o servidor reiniciado começa a conta de novo, e o teto continua valendo).
//
// Travado, o aviso sai na hora com o texto fixo. Nada aqui atrasa o envio.
const AiUsage = require('../../../models/AiUsage');
const { dayKeyFromDate } = require('../../../utils/dayKey');
const { notifyProvider } = require('./write');

const PURPOSE = 'notify';
const FAIL_STREAK = 3;

function limits(env = process.env) {
  return {
    dailyCalls: Number(env.NOTIFY_AI_DAILY_CALLS) || 40,
    sharedStop: Number(env.NOTIFY_AI_SHARED_STOP) || 250,
  };
}

const KEYS = { gemini: 'GEMINI_API_KEY', claude: 'ANTHROPIC_API_KEY' };

function isEnabled(env = process.env) {
  if (env.NOTIFY_AI_ENABLED === 'false') return false;
  const key = KEYS[notifyProvider(env)];
  return Boolean(key && env[key]);
}

const failures = new Map(); // team -> { day, streak }

function noteResult({ team, now = new Date(), ok }) {
  const day = dayKeyFromDate(now);
  const current = failures.get(team);
  const streak = ok ? 0 : (current && current.day === day ? current.streak : 0) + 1;
  failures.set(team, { day, streak });
}

function resetFailures() {
  failures.clear();
}

async function sumCalls(filter) {
  const [row] = await AiUsage.aggregate([{ $match: filter }, { $group: { _id: null, calls: { $sum: '$calls' } } }]);
  return row ? row.calls : 0;
}

async function canCall({ team, now = new Date(), env = process.env }) {
  if (!isEnabled(env)) return { ok: false, reason: 'off' };
  const day = dayKeyFromDate(now);
  const failing = failures.get(team);
  if (failing && failing.day === day && failing.streak >= FAIL_STREAK) return { ok: false, reason: 'failing' };
  const { dailyCalls, sharedStop } = limits(env);
  if ((await sumCalls({ team, day, purpose: PURPOSE })) >= dailyCalls) return { ok: false, reason: 'cap' };
  const provider = notifyProvider(env);
  if (provider === 'gemini' && (await sumCalls({ day, provider: 'gemini' })) >= sharedStop) return { ok: false, reason: 'shared-quota' };
  return { ok: true };
}

module.exports = { canCall, noteResult, resetFailures, isEnabled, limits, PURPOSE, FAIL_STREAK };
