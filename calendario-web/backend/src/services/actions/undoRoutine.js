const Routine = require('../../models/Routine');
const Event = require('../../models/Event');
const Habit = require('../../models/Habit');
const TaskItem = require('../../models/TaskItem');
const HabitCheckin = require('../../models/HabitCheckin');
const { logActivity } = require('../activityLogger');

// Desfazer das ações da rotina (habito-tarefa). Mesmo formato de undoAction:
// a lista do que muda e a função que aplica, ou a recusa.
function buildHandlers({ touchedSince, SOMEONE_CHANGED }) {
  return {
    // Desfazer "criar hábito": apaga, se ainda não tem marcação.
    async createHabit(action) {
      const habit = await Habit.findById(action.itemId);
      if (!habit) return { refusal: 'O hábito já foi apagado' };
      if (touchedSince('Habit', action.after, habit)) return { refusal: SOMEONE_CHANGED.Habit };
      if (await HabitCheckin.exists({ habit: habit._id })) return { refusal: 'O hábito já tem marcação; arquive pela tela de Hábitos' };
      return {
        changes: [`apaga o hábito ${habit.name}`],
        async apply(actor) {
          await Habit.deleteOne({ _id: habit._id });
          await logActivity({
            actor: actor.userId,
            action: 'deleted',
            module: 'habito',
            itemTitle: habit.name,
            details: 'Desfez a criação do hábito',
            team: actor.team,
          });
        },
      };
    },

    // Desfazer o pulo: a semana volta a valer. Se o pulo não mudou nada (a
    // semana já estava pulada), não há o que desfazer.
    async skipRoutineWeek(action) {
      const { unskipRoutineWeek, weekLabel } = require('./routine');
      const routine = await Routine.findById(action.itemId);
      if (!routine || routine.archived) return { refusal: 'A rotina já foi apagada' };
      const { week, added, days } = action.before || {};
      if (!added) return { changes: [], apply: async () => {} };
      if (!routine.skippedWeeks.includes(week)) return { refusal: 'Essa semana já voltou a valer' };
      return {
        changes: [`a rotina ${routine.name} volta a valer na semana de ${weekLabel(week)}`],
        async apply(actor) {
          await unskipRoutineWeek(actor, { routineId: routine._id, week, days });
        },
      };
    },

    async createRoutine(action) {
      const { dismantle } = require('./routine');
      const routine = await Routine.findById(action.itemId);
      if (!routine || routine.archived) return { refusal: 'A rotina já foi apagada' };
      if (touchedSince('Routine', action.after, routine)) return { refusal: SOMEONE_CHANGED.Routine };

      // Com marcação, o hábito guarda histórico: fica arquivado em vez de sumir.
      const marked = routine.habit ? await HabitCheckin.exists({ habit: routine.habit }) : null;
      const log = (actor) =>
        logActivity({
          actor: actor.userId,
          action: 'deleted',
          module: 'habito',
          itemTitle: routine.name,
          details: 'Desfez a criação da rotina',
          team: actor.team,
        });

      // A rotina nasceu de um compromisso que já existia: ele volta a ser
      // compromisso comum, como era.
      const fromEvent = action.before && action.before.fromEvent;
      const restoreEvent = async () => {
        if (!fromEvent) return;
        await Event.updateOne(
          { _id: fromEvent.id },
          { routine: null, reminderOffsets: fromEvent.reminderOffsets, onlyFor: fromEvent.onlyFor }
        );
        routine.event = null;
      };

      if (marked) {
        return {
          changes: [`apaga o compromisso e a tarefa da rotina ${routine.name}`, `o hábito ${routine.name} fica arquivado, com as marcações`],
          async apply(actor) {
            await restoreEvent();
            await dismantle(routine);
            await log(actor);
          },
        };
      }
      return {
        changes: [
          fromEvent
            ? `apaga a rotina ${routine.name} (hábito e tarefa); o compromisso volta a ser comum`
            : `apaga a rotina ${routine.name} (compromisso, hábito e tarefa)`,
        ],
        async apply(actor) {
          await restoreEvent();
          await Event.deleteMany({ _id: { $in: [routine.event, ...routine.pastEvents].filter(Boolean) } });
          await Habit.deleteOne({ _id: routine.habit });
          await TaskItem.deleteOne({ _id: routine.task });
          await Routine.deleteOne({ _id: routine._id });
          await log(actor);
        },
      };
    },
  };
}

module.exports = { buildHandlers };
