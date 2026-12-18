// Conferência por código do que a IA devolveu, antes de qualquer gravação.
// Função pura (sem banco): usa a tradução dos IDs curtos montada por
// buildContext. Devolve { ok: true, action } com `action.ids` (os IDs do banco
// e as pessoas) ou { ok: false, reason }. O que não passa é descartado.
const { ACTION_TYPES } = require('./actionTypes');
const { addDaysToKey } = require('../../utils/dayKey');

// Que tipo de item cada ação cita em `itemId`.
const ITEM_MODEL = {
  completeTask: 'TaskItem',
  checkinHabit: 'Habit',
  updateEvent: 'Event',
  deleteEvent: 'Event',
  payVehiclePayment: 'VehiclePayment',
};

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

  for (const field of ['date', 'day']) {
    if (action[field] !== undefined && !isRealDay(action[field])) return fail(`${field} inválido: ${action[field]}`);
  }

  for (const field of ['person', 'owner', 'paidBy', 'onlyFor']) {
    if (person(refs, action[field]) === null) return fail(`${field} não é do casal: ${action[field]}`);
  }

  const model = ITEM_MODEL[action.type];
  if (model && !ids.itemId) {
    const ref = refs.items[action.itemId];
    if (!ref || ref.model !== model) return fail(`item ${action.itemId} não existe para ${action.type}`);
    ids.itemId = ref.id;
    if (ref.title) ids.title = ref.title;
    if (ref.label) ids.label = ref.label;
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
  return { ok: true, action };
}

module.exports = { validateAction, isRealDay };
