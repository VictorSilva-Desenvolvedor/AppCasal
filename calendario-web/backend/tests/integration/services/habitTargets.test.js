const User = require('../../../src/models/User');
const Habit = require('../../../src/models/Habit');
const HabitCheckin = require('../../../src/models/HabitCheckin');
const db = require('../../helpers/db');
const { resolveTargetUsersAndCompletion } = require('../../../src/services/habitStreakService');

// Quem é o alvo do lembrete de um hábito num dia e se cada um já fez a sua
// parte, para os quatro tipos que ficam no app (sem-vez-alternada, UC5).
const DAY = '2026-12-15';

let me;
let partner;
let users;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  users = [me, partner];
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function habitFor(overrides = {}) {
  return Habit.create({ name: 'Academia', type: 'casal', createdBy: me._id, team: 'principal', ...overrides });
}

function mark(habit, user, extra = {}) {
  return HabitCheckin.create({ habit: habit._id, user: user._id, day: DAY, team: 'principal', ...extra });
}

function summary(targets) {
  return targets.map((t) => [t.user.name, t.done]);
}

describe('resolveTargetUsersAndCompletion', () => {
  test.each(['casal', 'espelhado'])('%s: os dois são alvo, cada um com a sua parte', async (type) => {
    const habit = await habitFor({ type });
    await mark(habit, me);

    const targets = await resolveTargetUsersAndCompletion(habit, DAY, users);

    expect(summary(targets)).toEqual([
      ['Victor', true],
      ['Maria', false],
    ]);
  });

  test('casal: com os dois marcando, os dois estão feitos', async () => {
    const habit = await habitFor({ type: 'casal' });
    await mark(habit, me);
    await mark(habit, partner);

    const targets = await resolveTargetUsersAndCompletion(habit, DAY, users);

    expect(summary(targets)).toEqual([
      ['Victor', true],
      ['Maria', true],
    ]);
  });

  test('individual: só o dono é alvo', async () => {
    const habit = await habitFor({ type: 'individual', owner: partner._id });

    const targets = await resolveTargetUsersAndCompletion(habit, DAY, users);

    expect(summary(targets)).toEqual([['Maria', false]]);
  });

  test('colaborativo: os dois são alvo e ficam feitos quando todas as etapas estão marcadas', async () => {
    const habit = await habitFor({ type: 'colaborativo', subtasks: [{ label: 'Lavar' }, { label: 'Secar' }] });
    await mark(habit, me, { subtask: habit.subtasks[0]._id });

    expect(summary(await resolveTargetUsersAndCompletion(habit, DAY, users))).toEqual([
      ['Victor', false],
      ['Maria', false],
    ]);

    await mark(habit, partner, { subtask: habit.subtasks[1]._id });

    expect(summary(await resolveTargetUsersAndCompletion(habit, DAY, users))).toEqual([
      ['Victor', true],
      ['Maria', true],
    ]);
  });
});
