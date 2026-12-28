// A tabela de execução do robô: para cada tipo de ação que ele já faz, a
// conferência antes de gravar (`precheck`) e a função de services/actions/
// que grava (`run`), com a frase de resposta. É o único lugar que conhece os
// nomes das ações (acoes-do-robo). Tipo que não está aqui e é da Entrega 2 em
// actionTypes.js recebe "ainda não faço isso por aqui"; as linhas da tarefa
// acoes-restantes moram em actionTableRestantes.js.
const Event = require('../../models/Event');
const { createEvent } = require('../actions/createEvent');
const { createTask } = require('../actions/createTask');
const { completeTask } = require('../actions/completeTask');
const { checkinHabit } = require('../actions/checkinHabit');
const { occursOn } = require('../../utils/recurrence');
const User = require('../../models/User');
const { createRoutine } = require('../actions/routine');
const replies = require('./replies');

// "Escova os dentes" e "escovar os dentes!" não; "Beber água" e "beber agua" sim:
// sem acento, caixa, pontuação e espaço sobrando.
function titleKey(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// A tarefa com o mesmo nome na lista de quem vai ficar com a nova (fora as de rotina).
async function sameTitleTask(team, a) {
  if (!a.title || !a.ids || !a.ids.ownerUserId) return null;
  const TaskItem = require('../../models/TaskItem');
  const key = titleKey(a.title);
  const tasks = await TaskItem.find({ team, belongsTo: a.ids.ownerUserId, routine: null }).select('title period').lean();
  return tasks.find((t) => titleKey(t.title) === key) || null;
}

function normalizeTitle(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// "Título parecido": igual sem acento e caixa, ou um contém o outro.
function similarTitle(a, b) {
  const x = normalizeTitle(a);
  const y = normalizeTitle(b);
  return Boolean(x && y) && (x === y || x.includes(y) || y.includes(x));
}

// Um compromisso do casal que já cai no mesmo dia, na mesma hora, com título
// parecido (inclusive os que repetem).
async function findSameEvent(team, { title, date, time }) {
  const dayStart = new Date(`${date}T00:00:00Z`);
  const candidates = await Event.find({
    team,
    time: time || '',
    date: { $lte: dayStart },
    $or: [
      { date: dayStart },
      { recurring: true },
      { 'recurrenceRule.frequency': { $in: ['daily', 'weekly', 'monthly', 'yearly'] } },
    ],
  });
  return candidates.find((e) => occursOn(e, date) && similarTitle(e.title, title)) || null;
}

// Hábitos que o robô não marca nesta entrega: o colaborativo precisa dizer
// a etapa.
const HABITS_ONLY_ON_SCREEN = ['colaborativo'];

const ACTION_TABLE = {
  createEvent: {
    async precheck(a, { team }) {
      const same = await findSameEvent(team, a);
      return same ? replies.refusal.alreadyExists({ title: same.title, date: a.date, time: same.time }) : null;
    },
    async run(actor, a, { requesterId, nameOf }) {
      const recurrence = a.recurrence || 'none';
      const { botAction } = await createEvent(actor, {
        title: a.title,
        date: a.date,
        time: a.time || '',
        recurrenceRule: { frequency: recurrence, daysOfWeek: recurrence === 'weekly' ? a.daysOfWeek || [] : [] },
        category: a.category || null,
        onlyFor: a.ids.onlyForUserId || null,
      });
      const onlyFor = a.ids.onlyForUserId;
      const line = replies.done.createEvent({
        title: a.title,
        date: a.date,
        time: a.time || '',
        recurrence,
        daysOfWeek: a.daysOfWeek,
        onlyForSelf: Boolean(onlyFor) && onlyFor === requesterId,
        onlyForName: onlyFor && onlyFor !== requesterId ? nameOf(onlyFor) : null,
      });
      return { botAction, line };
    },
  },

  // Trava contra repetida (28/12/2026, lista de tarefas por período): se a
  // pessoa já tem uma tarefa com o mesmo nome, não cria outra. No mesmo
  // período, avisa que já está; noutro período, só muda o período.
  createTask: {
    async precheck(a, { team }) {
      const same = await sameTitleTask(team, a);
      if (same && (!a.period || (same.period || 'dia-todo') === a.period)) return replies.refusal.taskAlreadyThere(same.title);
      return null;
    },
    async run(actor, a, { requesterId, nameOf }) {
      const same = await sameTitleTask(actor.team, a);
      if (same) {
        const { updateTask } = require('../actions/taskEdit');
        const { task, botAction } = await updateTask(actor, { taskId: same._id, changes: { period: a.period } });
        return { botAction, line: replies.done.taskMoved({ title: task.title, period: task.period }) };
      }
      const { botAction } = await createTask(actor, {
        title: a.title,
        kind: a.taskKind || 'unica',
        belongsTo: a.ids.ownerUserId,
        period: a.period,
      });
      const owner = a.ids.ownerUserId;
      return { botAction, line: replies.done.createTask({ title: a.title, ownerName: owner !== requesterId ? nameOf(owner) : null }) };
    },
  },

  completeTask: {
    async run(actor, a) {
      const { task, botAction } = await completeTask(actor, { taskId: a.ids.itemId, completed: true });
      return { botAction, line: replies.done.completeTask({ title: task.title }) };
    },
  },

  checkinHabit: {
    async precheck(a) {
      return HABITS_ONLY_ON_SCREEN.includes(a.ids.habitType) ? replies.refusal.habitScreen(a.ids.habitName) : null;
    },
    // Quem marca é a pessoa que fez (pode ser o par de quem mandou).
    actorUserId: (a) => a.ids.personUserId,
    async run(actor, a, { requesterId, nameOf, today }) {
      const { zonedDateTime, addDaysToKey } = require('../../utils/dayKey');
      const { habit, botAction } = await checkinHabit(
        actor,
        { habit: a.ids.itemId, day: a.day, value: a.ids.quantityHabit ? a.quantity : undefined },
        { now: zonedDateTime(today, '12:00') }
      );
      // Rotina: pode ser outro dia desta semana (habito-tarefa).
      const when = a.day === today ? 'hoje' : a.day === addDaysToKey(today, -1) ? 'ontem' : `no dia ${a.day.slice(8, 10)}/${a.day.slice(5, 7)}`;
      const person = a.ids.personUserId;
      return {
        botAction,
        line: replies.done.checkinHabit({
          name: habit.name,
          personName: person !== requesterId ? nameOf(person) : null,
          when,
          quantity: a.ids.quantityHabit ? a.quantity : undefined,
        }),
      };
    },
  },
};

// Rotina conectada (habito-tarefa). "Dos dois" cria uma rotina para cada um.
ACTION_TABLE.createRoutine = {
  async run(actor, a, { team, requesterId, nameOf, today }) {
    const { zonedDateTime } = require('../../utils/dayKey');
    const owners = a.ids.bothOwners
      ? (await User.find({ team }).sort({ createdAt: 1 }).select('_id')).map((u) => String(u._id))
      : [a.ids.ownerUserId || requesterId];
    const now = zonedDateTime(today, '12:00');
    const actions = [];
    for (const owner of owners) {
      const { botAction } = await createRoutine(actor, { name: a.title, daysOfWeek: a.daysOfWeek, time: a.time, owner }, { now });
      actions.push(botAction);
    }
    const owner = owners[0];
    const line = replies.done.createRoutine({
      title: a.title,
      daysOfWeek: a.daysOfWeek,
      time: a.time,
      both: owners.length > 1,
      ownerName: owners.length === 1 && owner !== requesterId ? nameOf(owner) : null,
    });
    return { botAction: actions[0], moreBotActions: actions.slice(1), line };
  },
};

ACTION_TABLE.createHabit = {
  async run(actor, a, { requesterId, nameOf }) {
    const { createHabit } = require('../actions/createHabit');
    const owner = a.ids.bothOwners ? 'casal' : a.ids.ownerUserId || requesterId;
    const { habit, botAction } = await createHabit(actor, { name: a.title, owner, daysOfWeek: a.daysOfWeek });
    const days = habit.frequency.kind === 'dias_semana' ? habit.frequency.daysOfWeek : [];
    return {
      botAction,
      line: replies.done.createHabit({
        title: habit.name,
        daysOfWeek: days,
        both: a.ids.bothOwners,
        ownerName: !a.ids.bothOwners && owner !== requesterId ? nameOf(owner) : null,
      }),
    };
  },
};

ACTION_TABLE.skipRoutineWeek = {
  async run(actor, a, { today }) {
    const { zonedDateTime } = require('../../utils/dayKey');
    const { skipRoutineWeek, weekLabel } = require('../actions/routine');
    const { routine, week, botAction } = await skipRoutineWeek(
      actor,
      { routineId: a.ids.itemId, day: a.date || today },
      { now: zonedDateTime(today, '12:00') }
    );
    return { botAction, line: replies.done.skipRoutineWeek({ title: routine.name, week: weekLabel(week) }) };
  },
};

// Registrar como a pessoa está (frase 41: "meio cansado hoje"). Só quem
// manda registra o próprio humor, como na tela. A faixa: a que a IA disse, se
// já chegou; sem ela, ou com uma que ainda não chegou hoje, a de agora (de
// madrugada, a madrugada, que não avisa o par).
const EMOTION_DEFAULT_INTENSITY = 3;

function emotionPeriod(a, { now, today }) {
  const { periodAt, PERIODS } = require('../actions/createEmotionEntry');
  const current = periodAt(now);
  const said = PERIODS.includes(a.period) ? a.period : null;
  if (!said) return current;
  if (a.day < today) return said;
  return PERIODS.indexOf(said) <= PERIODS.indexOf(current) ? said : current;
}

// Quem fala no feminino (User.feminine): a resposta diz "Calma", não "Calmo".
async function speaksFeminine(userId) {
  const User = require('../../models/User');
  const user = await User.findById(userId).select('feminine').lean();
  return Boolean(user && user.feminine);
}

ACTION_TABLE.createEmotionEntry = {
  async precheck(a, { requesterId, nameOf }) {
    const person = a.ids.personUserId;
    return person && person !== requesterId ? replies.refusal.emotionOnlySelf(nameOf(person)) : null;
  },
  async run(actor, a, ctx) {
    const { createEmotionEntry } = require('../actions/createEmotionEntry');
    const intensity = Number(a.intensity);
    const { entry, botAction } = await createEmotionEntry(
      actor,
      {
        day: a.day || ctx.today,
        period: emotionPeriod(a, ctx),
        emotion: a.emotion,
        intensity: Number.isInteger(intensity) && intensity >= 1 && intensity <= 5 ? intensity : EMOTION_DEFAULT_INTENSITY,
      },
      { now: ctx.now }
    );
    return {
      botAction,
      line: replies.done.createEmotionEntry({
        emotion: entry.emotion,
        day: entry.day,
        period: entry.period,
        today: ctx.today,
        feminine: await speaksFeminine(actor.userId),
      }),
    };
  },
};

// Entrega 2 (acoes-restantes): pagar parcela, lançar gasto, salvar filme,
// corrigir e apagar compromisso, conta que se repete e pagar conta.
Object.assign(ACTION_TABLE, require('./actionTableRestantes').RESTANTES);
// acoes-completas: corrigir, apagar, pausar e configurar.
Object.assign(ACTION_TABLE, require('./actionTableCompletas').COMPLETAS);

module.exports = { ACTION_TABLE, findSameEvent, similarTitle };
