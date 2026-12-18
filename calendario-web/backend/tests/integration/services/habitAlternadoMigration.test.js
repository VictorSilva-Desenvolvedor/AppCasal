const User = require('../../../src/models/User');
const Habit = require('../../../src/models/Habit');
const HabitCheckin = require('../../../src/models/HabitCheckin');
const db = require('../../helpers/db');
const {
  collectAlternado,
  convertAlternado,
  cleanupTurnField,
  checkAlternadoGone,
} = require('../../../src/services/habitAlternadoMigration');

// Cópia e conversão dos hábitos de vez alternada (sem-vez-alternada, UC1 e UC2).
// Os hábitos alternados são gravados direto na coleção: o tipo sai da lista do
// modelo no fim da tarefa, e a conversão precisa continuar achando os antigos.
let me;
let partner;
let other;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  other = await User.create({ name: 'Teste', password: 'senha123', team: 'teste' });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

async function rawHabit(fields) {
  const doc = {
    name: 'Louça',
    type: 'alternado',
    owner: null,
    currentTurnUserId: partner._id,
    subtasks: [],
    freezeDays: [],
    currentStreak: 7,
    bestStreak: 12,
    createdBy: me._id,
    active: true,
    team: 'principal',
    ...fields,
  };
  const { insertedId } = await Habit.collection.insertOne(doc);
  return insertedId;
}

function mark(habitId, user, day) {
  return HabitCheckin.create({ habit: habitId, user: user._id, day, team: 'principal' });
}

async function setup() {
  const louca = await rawHabit({ name: 'Louça' });
  const lixo = await rawHabit({ name: 'Lixo', active: false, currentTurnUserId: me._id, currentStreak: 0 });
  const testeAlt = await rawHabit({ name: 'Alternado do teste', team: 'teste', createdBy: other._id, currentTurnUserId: other._id });
  const academia = await Habit.create({ name: 'Academia', type: 'casal', createdBy: me._id, team: 'principal', currentStreak: 3 });
  await mark(louca, me, '2026-12-10');
  await mark(louca, partner, '2026-12-11');
  await mark(lixo, me, '2026-12-01');
  await mark(academia._id, me, '2026-12-10');
  return { louca, lixo, testeAlt, academia };
}

describe('collectAlternado (cópia)', () => {
  test('traz todos os hábitos alternados, ativos e arquivados, com as marcações deles, e nada de outros tipos', async () => {
    const { louca, lixo, testeAlt } = await setup();

    const copy = await collectAlternado();

    expect(copy.habits.map((h) => String(h._id)).sort()).toEqual([louca, lixo, testeAlt].map(String).sort());
    expect(copy.checkins).toHaveLength(3);
    expect(copy.checkins.every((c) => [String(louca), String(lixo)].includes(String(c.habit)))).toBe(true);
  });

  test('o resumo lista nome, espaço, sequência, de quem é a vez e quantas marcações', async () => {
    await setup();

    const { summary } = await collectAlternado();
    const louca = summary.find((s) => s.name === 'Louça');

    expect(louca).toEqual({
      id: expect.any(String),
      name: 'Louça',
      team: 'principal',
      active: true,
      currentStreak: 7,
      bestStreak: 12,
      turn: 'Maria',
      checkins: 2,
    });
    expect(summary.find((s) => s.name === 'Lixo')).toMatchObject({ active: false, turn: 'Victor', checkins: 1 });
  });

  test('sem hábitos alternados, a cópia sai vazia', async () => {
    const copy = await collectAlternado();
    expect(copy).toEqual({ habits: [], checkins: [], summary: [] });
  });
});

describe('convertAlternado (conversão)', () => {
  test('troca o tipo para Sincronizado e limpa a vez, mantendo nome, marcações e sequência', async () => {
    const { louca, lixo } = await setup();

    const changed = await convertAlternado();

    expect(changed).toBe(3);
    const after = await Habit.collection.findOne({ _id: louca });
    expect(after).toMatchObject({ name: 'Louça', type: 'casal', currentTurnUserId: null, currentStreak: 7, bestStreak: 12 });
    expect(await Habit.collection.findOne({ _id: lixo })).toMatchObject({ type: 'casal', active: false });
    expect(await HabitCheckin.countDocuments({ habit: louca })).toBe(2);
    expect(await HabitCheckin.countDocuments()).toBe(4);
  });

  test('o hábito convertido passa na validação do modelo', async () => {
    const { louca } = await setup();
    await convertAlternado();

    const habit = await Habit.findById(louca);

    await expect(habit.validate()).resolves.toBeUndefined();
  });

  test('rodar duas vezes dá o mesmo resultado', async () => {
    await setup();
    await convertAlternado();
    const first = await Habit.collection.find({}).sort({ _id: 1 }).toArray();

    const changed = await convertAlternado();

    expect(changed).toBe(0);
    expect(await Habit.collection.find({}).sort({ _id: 1 }).toArray()).toEqual(first);
  });

  test('hábitos de outros tipos não são tocados', async () => {
    const { academia } = await setup();
    const before = await Habit.collection.findOne({ _id: academia._id });

    await convertAlternado();

    expect(await Habit.collection.findOne({ _id: academia._id })).toEqual(before);
  });

  test('pode ser limitada a um espaço; o outro espaço fica como estava', async () => {
    const { louca, testeAlt } = await setup();

    const changed = await convertAlternado({ team: 'principal' });

    expect(changed).toBe(2);
    expect((await Habit.collection.findOne({ _id: louca })).type).toBe('casal');
    expect((await Habit.collection.findOne({ _id: testeAlt })).type).toBe('alternado');
  });
});

// Limpeza final e conferência (UC7).
describe('cleanupTurnField e checkAlternadoGone (limpeza final)', () => {
  test('a conferência conta os alternados que sobraram e os hábitos com o campo da vez', async () => {
    await setup();

    expect(await checkAlternadoGone()).toEqual({ alternado: 3, withTurnField: 3 });
  });

  test('depois de converter e limpar, nenhum hábito tem o campo da vez nem o tipo antigo', async () => {
    const { academia } = await setup();
    await Habit.collection.updateOne({ _id: academia._id }, { $set: { currentTurnUserId: null } });
    await convertAlternado();

    const cleaned = await cleanupTurnField();

    expect(cleaned).toBe(4);
    expect(await checkAlternadoGone()).toEqual({ alternado: 0, withTurnField: 0 });
    const all = await Habit.collection.find({}).toArray();
    expect(all.every((h) => !('currentTurnUserId' in h))).toBe(true);
    expect(await HabitCheckin.countDocuments()).toBe(4);
  });

  test('limpar de novo não muda nada', async () => {
    await setup();
    await convertAlternado();
    await cleanupTurnField();

    expect(await cleanupTurnField()).toBe(0);
  });
});

test('o modelo não aceita mais o tipo alternado nem guarda o campo da vez', async () => {
  const habit = new Habit({ name: 'Louça', type: 'alternado', createdBy: me._id, currentTurnUserId: partner._id });

  await expect(habit.validate()).rejects.toThrow(/type/);
  expect(habit.toObject()).not.toHaveProperty('currentTurnUserId');
});
