// Conferência por código do que a IA devolveu contra o contexto da mensagem:
// item do tipo certo e existente, pessoa do casal, hábito nunca em dia futuro.
// Falhou, é AI_BAD_RESPONSE (o `interpret` pode tentar a reserva) e nada é gravado.
const { badResponse } = require('./responseFormat');
const { normalizeName } = require('./validate');

function idsOf(context) {
  return {
    checkinHabit: new Set((context.habits || []).map((h) => h.id)),
    completeTask: new Set((context.tasks || []).map((t) => t.id)),
    updateEvent: new Set((context.events || []).map((e) => e.id)),
    deleteEvent: new Set((context.events || []).map((e) => e.id)),
    payVehiclePayment: new Set(
      (context.vehicles || []).flatMap((v) => [v.id, ...(v.payments || []).map((p) => p.id)])
    ),
    payFinanceEntry: new Set((context.bills || []).map((b) => b.id)),
    skipRoutineWeek: new Set((context.routines || []).map((r) => r.id)),
    answerPending: new Set(context.pending && context.pending.from === context.sender ? [context.pending.id] : []),
  };
}

const PERSON_FIELDS = ['person', 'owner', 'paidBy', 'onlyFor'];

function hasWord(text, word) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^\\p{L}])${escaped}($|[^\\p{L}])`, 'u').test(text);
}

const SELF_WORDS = ['eu', 'quero', 'queria', 'vou', 'preciso'];
const BOTH_WORDS = ['a gente', 'nos dois', 'eu e', 'nosso', 'nossa', 'nossos', 'nossas'];

// Quem fala do próprio querer ("quero…", "vou começar a…", "preciso…") sem
// citar o par, "a gente" ou "nós" é dono do hábito ou da rotina nova, mesmo que
// a IA tenha dito "casal". Citou os dois, continua do casal.
function ownerFromSpeech(action, message, context) {
  if (!['createHabit', 'createRoutine'].includes(action.type) || action.owner !== 'casal') return;
  if (!message || !context.sender) return;
  const raw = String(message).toLowerCase();
  const text = normalizeName(message);
  const partnerNames = (context.couple || [])
    .filter((p) => p.id !== context.sender)
    .flatMap((p) => [p.id, p.name, ...(p.aliases || [])])
    .filter(Boolean)
    .map(normalizeName);
  const citesBoth =
    hasWord(raw, 'nós') ||
    BOTH_WORDS.some((w) => hasWord(text, w)) ||
    partnerNames.some((n) => hasWord(text, n));
  if (citesBoth) return;
  if (SELF_WORDS.some((w) => hasWord(text, w))) action.owner = context.sender;
}

function checkAgainstContext(result, context, message) {
  const ids = idsOf(context);
  const people = new Set((context.couple || []).map((p) => p.id));
  const today = String(context.now || '').slice(0, 10);

  result.actions.forEach((action, i) => {
    const where = `actions[${i}] (${action.type})`;
    const allowed = ids[action.type];
    // Pagar parcela sem dizer qual (vários veículos): o código pergunta.
    const optional = action.type === 'payVehiclePayment' && action.itemId === undefined;
    if (allowed && !optional && !allowed.has(action.itemId)) {
      throw badResponse(`${where}: item ${action.itemId} não existe no contexto para esse tipo`);
    }
    for (const field of PERSON_FIELDS) {
      // "casal" desfaz o "é só de fulano" ao corrigir um compromisso.
      if (field === 'onlyFor' && action.type === 'updateEvent' && action[field] === 'casal') continue;
      // "casal" numa rotina: uma para cada (habito-tarefa).
      if (field === 'owner' && ['createRoutine', 'createHabit'].includes(action.type) && action[field] === 'casal') continue;
      if (action[field] !== undefined && !people.has(action[field])) {
        throw badResponse(`${where}: ${field} ${action[field]} não é do casal`);
      }
    }
    ownerFromSpeech(action, message, context);
    if (action.type === 'checkinHabit' && today && action.day && action.day > today) {
      throw badResponse(`${where}: hábito em dia futuro (${action.day})`);
    }
  });
  return result;
}

module.exports = { checkAgainstContext };
