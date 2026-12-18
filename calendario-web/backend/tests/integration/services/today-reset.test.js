// UC3: depois da virada do dia, a faixa "hoje" mostra a diária de ontem como
// aberta. Arquivo separado de propósito: a conferência de virada
// (ensureTaskItemsReset) guarda em memória o dia em que já rodou, e o Jest dá
// módulos limpos por arquivo. Aqui getToday é a primeira leitura do processo.
const User = require('../../../src/models/User');
const TaskItem = require('../../../src/models/TaskItem');
const db = require('../../helpers/db');
const { getToday } = require('../../../src/services/today');
const { todayKeyInTimezone, addDaysToKey } = require('../../../src/utils/dayKey');

beforeAll(async () => {
  await db.connect();
});

afterAll(async () => {
  await db.closeDatabase();
});

test('a diária feita ontem aparece aberta hoje, sem ninguém ter aberto a tela de Tarefas', async () => {
  const victor = await User.create({ name: 'Victor', password: 'x', team: 'principal' });
  const yesterday = addDaysToKey(todayKeyInTimezone(), -1);
  await TaskItem.create({
    title: 'Levar o lixo',
    kind: 'diaria',
    belongsTo: victor._id,
    createdBy: victor._id,
    completed: true,
    completedBy: victor._id,
    completedAt: new Date(),
    lastResetKey: yesterday,
    team: 'principal',
  });

  const out = await getToday({ team: 'principal', userId: victor._id });

  expect(out.tasks).toHaveLength(1);
  expect(out.tasks[0]).toMatchObject({ title: 'Levar o lixo', completed: false, completedBy: null });
});
