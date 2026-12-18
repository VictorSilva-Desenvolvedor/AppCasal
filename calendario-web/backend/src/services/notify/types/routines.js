// Rotina conectada (habito-tarefa).
//
// - A.rotina-1h: o aviso único da rotina, 1 hora antes do horário, só para o
//   dono. Provisório (costuras.md): catalogo-completo pode absorver o código.
//   O compromisso da rotina não gera A.* e o hábito dela não gera B.*: as
//   peças ficam fora (types/events.js e habitDay.js).
// - A.rotina-foi: 1 hora depois do horário, só se a rotina ainda não foi
//   marcada (nem a semana completa ou pulada). "Fui" marca o hábito do dia;
//   "Não fui" não marca nem quebra (a semana corrente nunca quebra) e o robô
//   pergunta na conversa se vai em outro dia desta semana ou pula a semana.
//   Provisório como o A.rotina-1h.
const Routine = require('../../../models/Routine');
const { PRIORITY, BUTTONS, defineType } = require('../catalog');
const { doneHabit } = require('../doneActions');
const { addDaysToKey, dayKeyFromDate, zonedDateTime } = require('../../../utils/dayKey');
const { plannedOn, routineStateOn } = require('../routineDay');
const { itemLink } = require('../itemLink');
const { hourLabel } = require('../wording');

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const OFF_SWITCH = { field: 'remindersMuted', offWhen: true };

const load = async (job) => {
  const routine = await Routine.findById(job.itemId);
  return routine && !routine.archived ? routine : null;
};

const basisFor = (routine, day) => ({ day, time: routine.time, ok: plannedOn(routine, day) });

const isDone = async (routine, job) => {
  const state = await routineStateOn(routine, job.basis.day);
  return state.done || state.skipped;
};

const markDone = async ({ actor, item, job }) => {
  const { message } = await doneHabit(actor, item.habit, job.basis.day);
  return { message: message === 'Hábito marcado.' ? 'Rotina marcada.' : message };
};

// Avisos que SAEM neste dia, `offsetMs` antes (-) ou depois (+) do horário: a
// rotina à 0h30 avisa às 23h30 da véspera; a das 23h30 pergunta à 0h30.
const planner = (code, offsetMs) => async ({ user, dayKey }) => {
  const routines = await Routine.find({ team: user.team, owner: user._id, archived: false });
  const entries = [];
  for (const routine of routines) {
    for (const day of [addDaysToKey(dayKey, -1), dayKey, addDaysToKey(dayKey, 1)]) {
      if (!plannedOn(routine, day)) continue;
      const sendAt = new Date(zonedDateTime(day, routine.time).getTime() + offsetMs);
      if (dayKeyFromDate(sendAt) !== dayKey) continue;
      const state = await routineStateOn(routine, day);
      if (state.done || state.skipped) continue;
      entries.push({
        key: [code, user._id, routine._id, day, routine.time].join(':'),
        itemType: 'Routine',
        itemId: routine._id,
        basis: basisFor(routine, day),
        sendAt,
        tag: `R:${routine._id}:${day}`,
        link: itemLink('habit', routine.habit),
      });
    }
  }
  return entries;
};

defineType({
  code: 'A.rotina-1h',
  family: 'A',
  soundGroup: 'atencao',
  priority: PRIORITY.timed,
  validityMs: 40 * MIN,
  planGraceMs: 5 * MIN,
  timed: true,
  offSwitch: OFF_SWITCH,
  load,
  // Feita (no dia ou a semana já completa) ou semana pulada: o aviso cai.
  isDone,
  basisOf: (routine, job) => basisFor(routine, job.basis.day),
  build: (job, routine) => ({
    title: `${routine.name} em 1 hora`,
    body: `Às ${hourLabel(routine.time)}.`,
    link: itemLink('habit', routine.habit),
  }),
  buttons: () => [BUTTONS.done],
  onAction: {
    done: markDone,
  },
  planDay: planner('A.rotina-1h', -HOUR),
});

defineType({
  code: 'A.rotina-foi',
  family: 'A',
  soundGroup: 'sistema',
  priority: PRIORITY.routine,
  validityMs: 3 * HOUR,
  offSwitch: OFF_SWITCH,
  load,
  isDone,
  basisOf: (routine, job) => basisFor(routine, job.basis.day),
  build: (job, routine) => ({
    title: `${routine.name}: foi?`,
    body: `Era às ${hourLabel(routine.time)}.`,
    link: itemLink('habit', routine.habit),
  }),
  buttons: () => [
    { code: 'done', label: 'Fui' },
    { code: 'no', label: 'Não fui' },
  ],
  onAction: {
    done: markDone,
    no: async ({ job, item, actor, now }) => {
      const { askAfterMissed } = require('../../attendance');
      await askAfterMissed({
        actor,
        question: `Você não foi em ${item.name} (${hourLabel(item.time)}). Vai em outro dia desta semana ou pula a semana?`,
        draft: { type: 'skipRoutineWeek', title: item.name, routineId: String(item._id), day: job.basis.day },
        now,
      });
      return { message: 'Anotado. Responda na conversa.' };
    },
  },
  planDay: planner('A.rotina-foi', HOUR),
});
