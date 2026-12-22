const request = require('supertest');
const app = require('../../../src/app');
const User = require('../../../src/models/User');
const Habit = require('../../../src/models/Habit');
const db = require('../../helpers/db');
const { tokenFor } = require('../../helpers/authToken');
const { cleanupTurnField } = require('../../../src/services/habitAlternadoMigration');

// Criar, editar e ler hábito sem o tipo "vez alternada" (sem-vez-alternada, UC3).
let me;
let partner;
let meAuth;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  meAuth = { Authorization: `Bearer ${tokenFor(me)}` };
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function create(body) {
  return request(app).post('/api/habits').set(meAuth).send(body);
}

describe('POST /api/habits', () => {
  test('pedir o tipo alternado é recusado com mensagem clara', async () => {
    const res = await create({ name: 'Louça', type: 'alternado', startingUserId: partner._id.toString() });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('O tipo de hábito "Alternado" não existe mais');
    expect(await Habit.countDocuments()).toBe(0);
  });

  test.each(['casal', 'espelhado'])('o tipo %s continua sendo criado', async (type) => {
    const res = await create({ name: 'Academia', type });

    expect(res.status).toBe(201);
    expect(res.body.type).toBe(type);
  });

  test('ignora "quem começa"', async () => {
    const res = await create({ name: 'Academia', type: 'casal', startingUserId: partner._id.toString() });

    expect(res.status).toBe(201);
    expect(res.body.currentTurnUserId ?? null).toBeNull();
    expect((await Habit.collection.findOne({})).currentTurnUserId ?? null).toBeNull();
  });

  test('tipo desconhecido continua recusado', async () => {
    const res = await create({ name: 'Academia', type: 'qualquer' });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Tipo inválido');
  });
});

describe('PUT /api/habits/:id', () => {
  test('ignora "quem começa" e não grava vez', async () => {
    const habit = await Habit.create({ name: 'Academia', type: 'casal', createdBy: me._id, team: 'principal' });

    const res = await request(app)
      .put(`/api/habits/${habit._id}`)
      .set(meAuth)
      .send({ name: 'Academia 2', startingUserId: partner._id.toString() });

    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Academia 2');
    expect((await Habit.collection.findOne({ _id: habit._id })).currentTurnUserId ?? null).toBeNull();
  });
});

describe('GET /api/habits', () => {
  test('depois da limpeza final, a leitura de um hábito antigo não traz de quem é a vez', async () => {
    await Habit.collection.insertOne({
      name: 'Louça',
      type: 'casal',
      owner: null,
      currentTurnUserId: partner._id,
      subtasks: [],
      freezeDays: [],
      createdBy: me._id,
      active: true,
      team: 'principal',
      createdAt: new Date(),
    });
    await cleanupTurnField();

    const res = await request(app).get('/api/habits').set(meAuth);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).not.toHaveProperty('currentTurnUserId');
  });
});

// Arquivar e apagar de vez, como são hoje (habito-tarefa, UC2).
describe('arquivar e apagar de vez', () => {
  const HabitCheckin = require('../../../src/models/HabitCheckin');

  async function habitWithCheckins() {
    const habit = await Habit.create({
      name: 'Ler',
      type: 'individual',
      owner: me._id,
      createdBy: me._id,
      team: 'principal',
    });
    await HabitCheckin.create({ habit: habit._id, user: me._id, day: '2026-12-01', team: 'principal' });
    await HabitCheckin.create({ habit: habit._id, user: me._id, day: '2026-12-02', team: 'principal' });
    return habit;
  }

  test('arquivar mantém o hábito e as marcações', async () => {
    const habit = await habitWithCheckins();

    const res = await request(app).delete(`/api/habits/${habit._id}`).set(meAuth);

    expect(res.status).toBe(200);
    expect((await Habit.findById(habit._id)).active).toBe(false);
    expect(await HabitCheckin.countDocuments({ habit: habit._id })).toBe(2);
  });

  // 22/12/2026: apagar fica ao lado de arquivar (o dono pediu "apagar além
  // de arquivar"); não precisa mais arquivar antes.
  test('apagar de vez um hábito ativo leva o hábito e as marcações', async () => {
    const habit = await habitWithCheckins();

    const res = await request(app).delete(`/api/habits/${habit._id}/permanent`).set(meAuth);

    expect(res.status).toBe(204);
    expect(await Habit.findById(habit._id)).toBeNull();
    expect(await HabitCheckin.countDocuments({ habit: habit._id })).toBe(0);
  });

  test('apagar de vez um hábito arquivado leva o hábito e as marcações', async () => {
    const habit = await habitWithCheckins();
    await Habit.updateOne({ _id: habit._id }, { active: false });

    const res = await request(app).delete(`/api/habits/${habit._id}/permanent`).set(meAuth);

    expect(res.status).toBe(204);
    expect(await Habit.findById(habit._id)).toBeNull();
    expect(await HabitCheckin.countDocuments({ habit: habit._id })).toBe(0);
  });
});

// Hábitos do par (22/12/2026): qualquer pessoa do casal cria para o outro,
// arquiva, reativa e apaga o hábito que o outro criou; quem criou é avisado
// quando o par apaga.
describe('hábito criado pelo par', () => {
  const HabitCheckin = require('../../../src/models/HabitCheckin');
  const { waitForPartnerFact, countPartnerFactsAfterWait } = require('../../helpers/waitFor');

  function partnerHabit(extra = {}) {
    return Habit.create({ name: 'Yoga', type: 'individual', owner: partner._id, createdBy: partner._id, team: 'principal', ...extra });
  }

  test('criar um hábito individual para o par', async () => {
    const res = await create({ name: 'Remédio', type: 'individual', owner: partner._id.toString() });

    expect(res.status).toBe(201);
    expect(res.body.owner._id).toBe(String(partner._id));
    expect(res.body.createdBy._id).toBe(String(me._id));
  });

  test('criar para alguém de fora do casal é recusado', async () => {
    const stranger = await User.create({ name: 'Outro', password: 'senha123', team: 'teste' });

    const res = await create({ name: 'Remédio', type: 'individual', owner: stranger._id.toString() });

    expect(res.status).toBe(400);
    expect(await Habit.countDocuments()).toBe(0);
  });

  test('arquivar o hábito do par', async () => {
    const habit = await partnerHabit();

    const res = await request(app).delete(`/api/habits/${habit._id}`).set(meAuth);

    expect(res.status).toBe(200);
    expect((await Habit.findById(habit._id)).active).toBe(false);
  });

  test('reativar o hábito do par', async () => {
    const habit = await partnerHabit({ active: false });

    const res = await request(app).put(`/api/habits/${habit._id}`).set(meAuth).send({ active: true });

    expect(res.status).toBe(200);
    expect((await Habit.findById(habit._id)).active).toBe(true);
  });

  test('editar o hábito do par continua só com quem criou', async () => {
    const habit = await partnerHabit();

    const res = await request(app).put(`/api/habits/${habit._id}`).set(meAuth).send({ name: 'Pilates' });

    expect(res.status).toBe(403);
    expect((await Habit.findById(habit._id)).name).toBe('Yoga');
  });

  test('apagar o hábito do par leva o hábito e as marcações e avisa quem criou', async () => {
    const habit = await partnerHabit();
    await HabitCheckin.create({ habit: habit._id, user: partner._id, day: '2026-12-01', team: 'principal' });

    const res = await request(app).delete(`/api/habits/${habit._id}/permanent`).set(meAuth);

    expect(res.status).toBe(204);
    expect(await Habit.findById(habit._id)).toBeNull();
    expect(await HabitCheckin.countDocuments({ habit: habit._id })).toBe(0);
    const { fact } = await waitForPartnerFact({ recipient: partner._id, kind: 'habit-deleted' });
    expect(fact.name).toBe('Yoga');
    expect(await countPartnerFactsAfterWait({ recipient: me._id })).toBe(0);
  });

  test('apagar o próprio hábito não avisa ninguém', async () => {
    const habit = await Habit.create({ name: 'Ler', type: 'casal', createdBy: me._id, team: 'principal' });

    await request(app).delete(`/api/habits/${habit._id}/permanent`).set(meAuth);

    expect(await countPartnerFactsAfterWait({ kind: 'habit-deleted' })).toBe(0);
  });

  test('hábito de outro casal continua fora de alcance', async () => {
    const stranger = await User.create({ name: 'Outro', password: 'senha123', team: 'teste' });
    const habit = await Habit.create({ name: 'Deles', type: 'casal', createdBy: stranger._id, team: 'teste' });

    const res = await request(app).delete(`/api/habits/${habit._id}/permanent`).set(meAuth);

    expect(res.status).toBe(404);
    expect(await Habit.countDocuments()).toBe(1);
  });
});
