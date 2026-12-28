// Conferência por código do que a IA devolveu, antes de qualquer gravação.
// Função pura (sem banco): usa a tradução dos IDs curtos montada por
// buildContext. Devolve { ok: true, action } com `action.ids` (os IDs do banco
// e as pessoas) ou { ok: false, reason }. O que não passa é descartado.
const { ACTION_TYPES, EMOTIONS, QUERY_SUBJECTS, QUERY_RANGES } = require('./actionTypes');
const { addDaysToKey, mondayStartKey } = require('../../utils/dayKey');

// Que tipo de item cada ação cita em `itemId` (pagar parcela aceita a parcela
// ou o veículo).
const ITEM_MODEL = {
  completeTask: ['TaskItem'],
  checkinHabit: ['Habit'],
  updateEvent: ['Event'],
  deleteEvent: ['Event'],
  payVehiclePayment: ['VehiclePayment', 'Vehicle'],
  payFinanceEntry: ['FinanceEntry'],
  skipRoutineWeek: ['Routine'],
  // acoes-completas.
  updateTask: ['TaskItem'],
  deleteTask: ['TaskItem'],
  updateHabit: ['Habit'],
  archiveHabit: ['Habit'],
  deleteHabit: ['Habit'],
  pauseItem: ['Habit', 'TaskItem', 'Routine'],
  updateFinanceEntry: ['FinanceEntry'],
  markWatched: ['WatchlistItem'],
  updateOdometer: ['Vehicle'],
  registerMaintenance: ['Vehicle'],
};

// Os tipos que citam o veículo como o item em si (não pela parcela).
const VEHICLE_AS_ITEM = ['updateOdometer', 'registerMaintenance'];

const MAX_MONTHS = 60;

function normalizeName(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

function isRealDay(key) {
  return typeof key === 'string' && DAY.test(key) && addDaysToKey(key, 0) === key;
}

function fail(reason) {
  return { ok: false, reason };
}

function person(refs, short) {
  return short === undefined || short === null ? undefined : refs.people[short] || null;
}

function validateAction(input, { refs, today }) {
  if (!input || !ACTION_TYPES[input.type]) return fail(`tipo desconhecido: ${input && input.type}`);
  const action = { ...input, ids: { ...(input.ids || {}) } };
  const { ids } = action;

  for (const field of ['date', 'day', 'until']) {
    if (action[field] !== undefined && !isRealDay(action[field])) return fail(`${field} inválido: ${action[field]}`);
  }

  // "É dos dois" ao corrigir compromisso.
  if (action.type === 'updateEvent' && action.onlyFor === 'casal') {
    delete action.onlyFor;
    ids.onlyForBoth = true;
  }

  // "Nós dois" numa rotina: uma para cada (habito-tarefa).
  if ((action.type === 'createRoutine' || action.type === 'createHabit') && action.owner === 'casal') {
    delete action.owner;
    ids.bothOwners = true;
  }

  for (const field of ['person', 'owner', 'paidBy', 'onlyFor']) {
    if (person(refs, action[field]) === null) return fail(`${field} não é do casal: ${action[field]}`);
  }

  const models = ITEM_MODEL[action.type];
  const vehicleWithoutItem = action.type === 'payVehiclePayment' && !action.itemId && !ids.itemId && !ids.vehicleId;
  if (models && !ids.itemId && !ids.vehicleId && !vehicleWithoutItem) {
    const ref = refs.items[action.itemId];
    if (!ref || !models.includes(ref.model)) return fail(`item ${action.itemId} não existe para ${action.type}`);
    const model = ref.model;
    ids.model = model;
    if (model === 'Vehicle' && !VEHICLE_AS_ITEM.includes(action.type)) ids.vehicleId = ref.id;
    else ids.itemId = ref.id;
    if (model === 'Vehicle') ids.vehicleName = ref.name;
    if (ref.routineId) ids.routineId = ref.routineId;
    if (ref.vehicleId) ids.vehicleId = ref.vehicleId;
    if (ref.title) ids.title = ref.title;
    if (ref.label) ids.label = ref.label;
    if (model === 'Routine') ids.routineName = ref.name;
    if (model === 'Event') {
      ids.day = ref.day;
      ids.time = ref.time;
      ids.recurring = Boolean(ref.recurring);
    }
    if (model === 'Habit') {
      ids.habitName = ref.name;
      ids.habitType = ref.habitType;
      ids.habitOwner = ref.owner;
      ids.quantityHabit = Boolean(ref.quantity);
    }
  }
  if (action.type === 'answerPending' && !ids.pendingId) {
    const pendingId = refs.pending && refs.pending[action.itemId];
    if (!pendingId) return fail(`pergunta ${action.itemId} não está em aberto`);
    ids.pendingId = pendingId;
  }

  if (action.type === 'createEvent' || action.type === 'answerPending') {
    ids.onlyForUserId = action.onlyFor ? person(refs, action.onlyFor) : null;
  }
  if (action.type === 'createTask') {
    ids.ownerUserId = action.owner ? person(refs, action.owner) : refs.sender;
  }
  if (action.type === 'checkinHabit') {
    ids.personUserId = action.person ? person(refs, action.person) : ids.personUserId || refs.sender;
    if (!action.day) action.day = today;
    if (action.day > today) return fail(`hábito em dia futuro: ${action.day}`);
    if (ids.habitType === 'individual' && ids.habitOwner && ids.habitOwner !== ids.personUserId) {
      return fail('hábito individual de outra pessoa');
    }
  }
  if (action.type === 'createFinanceEntry' || action.type === 'createRecurringBill') {
    if (!action.description || !(Number(action.amount) > 0)) return fail('gasto sem descrição ou sem valor');
    if (action.type === 'createFinanceEntry' && action.entryType !== 'receita') action.entryType = 'despesa';
    ids.paidByUserId = action.paidBy ? person(refs, action.paidBy) : refs.sender;
    const categories = refs.categories || {};
    ids.categoryId = action.financeCategory ? categories[normalizeName(action.financeCategory)] || null : null;
  }
  if (action.type === 'createRecurringBill') {
    const months = Number(action.months);
    if (!Number.isInteger(months) || months < 1 || months > MAX_MONTHS) return fail(`quantidade de meses inválida: ${action.months}`);
    if (!action.date) action.date = today;
  }
  if (action.type === 'updateEvent') {
    if (action.onlyFor) ids.onlyForUserId = person(refs, action.onlyFor);
  }
  if (action.type === 'createEmotionEntry') {
    if (!EMOTIONS.includes(action.emotion)) return fail(`emoção fora da lista: ${action.emotion}`);
    ids.personUserId = action.person ? person(refs, action.person) : refs.sender;
    if (!action.day) action.day = today;
    if (action.day > today) return fail(`sentimento em dia futuro: ${action.day}`);
  }
  if (action.type === 'createHabit') {
    if (!action.title) return fail('hábito sem nome');
    if (!ids.bothOwners) ids.ownerUserId = action.owner ? person(refs, action.owner) : refs.sender;
  }
  if (action.type === 'createRoutine') {
    if (!action.title || !Array.isArray(action.daysOfWeek) || !action.daysOfWeek.length) return fail('rotina sem nome ou sem dias');
    if (!ids.bothOwners) ids.ownerUserId = action.owner ? person(refs, action.owner) : ids.ownerUserId || refs.sender;
  }
  const completas = validateCompletas(action, { refs, today });
  if (completas) return fail(completas);
  if (action.type === 'query') {
    if (!QUERY_SUBJECTS.includes(action.subject)) return fail(`consulta sem assunto: ${action.subject}`);
    if (action.range !== undefined && !QUERY_RANGES.includes(action.range)) delete action.range;
    if (action.range === 'day' && !action.date) return fail('consulta de um dia sem data');
    // "day" com a data de hoje ou de amanhã: a resposta fala "Hoje"/"Amanhã".
    if (action.range === 'day' && action.date === today) action.range = 'today';
    if (action.range === 'day' && action.date === addDaysToKey(today, 1)) action.range = 'tomorrow';
    if (action.range !== 'day') delete action.date;
    if (action.person) ids.personUserId = person(refs, action.person);
  }
  return { ok: true, action };
}

// As conferências dos tipos de acoes-completas. Devolve o motivo da recusa ou
// null; completa `action.ids`.
function validateCompletas(action, { refs, today }) {
  const { ids } = action;
  if (action.type === 'updateTask') {
    if (action.owner) ids.ownerUserId = person(refs, action.owner);
    if (action.title === undefined && !action.taskKind && !action.period && !action.owner) return 'tarefa sem nada para mudar';
  }
  if (action.type === 'updateHabit') {
    if (action.quantity !== undefined && !(Number(action.quantity) > 0)) return `meta inválida: ${action.quantity}`;
    if (action.title === undefined && action.daysOfWeek === undefined && action.quantity === undefined) return 'hábito sem nada para mudar';
  }
  if (action.type === 'pauseItem') {
    // Sem dizer até quando: até o domingo da semana do primeiro dia.
    if (!action.date || action.date < today) action.date = today;
    if (!action.until) action.until = addDaysToKey(mondayStartKey(action.date), 6);
    if (action.until < action.date) return `pausa termina antes de começar: ${action.date} a ${action.until}`;
  }
  if (action.type === 'updateFinanceEntry') {
    if (action.amount !== undefined && !(Number(action.amount) > 0)) return `valor inválido: ${action.amount}`;
    if (action.paidBy) ids.paidByUserId = person(refs, action.paidBy);
    if (action.financeCategory) {
      const categories = refs.categories || {};
      ids.categoryId = categories[normalizeName(action.financeCategory)] || null;
      if (!ids.categoryId) delete action.financeCategory;
    }
    const fields = ['description', 'amount', 'date', 'financeCategory', 'paidBy'];
    if (!fields.some((f) => action[f] !== undefined)) return 'gasto sem nada para mudar';
  }
  if (action.type === 'updateOdometer') {
    if (!(Number(action.odometer) >= 0) || action.odometer === undefined) return `km inválido: ${action.odometer}`;
  }
  if (action.type === 'registerMaintenance') {
    if (!action.title) return 'manutenção sem nome';
    if (action.date && action.date > today) return `manutenção em dia futuro: ${action.date}`;
  }
  if (action.type === 'updateNoticeSettings') {
    if (action.noticeFamily && typeof action.enabled !== 'boolean') return 'tipo de aviso sem dizer se liga ou desliga';
    const fields = ['noticeFamily', 'noticeLevel', 'tone', 'quietEnabled', 'quietStart', 'quietEnd'];
    if (!fields.some((f) => action[f] !== undefined)) return 'avisos sem nada para mudar';
  }
  if (action.type === 'updateAppearance' && !action.themeMode && !action.colorTheme) return 'aparência sem nada para mudar';
  return null;
}

module.exports = { validateAction, isRealDay, normalizeName };
