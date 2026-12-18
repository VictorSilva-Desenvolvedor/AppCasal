const request = require('supertest');
const app = require('../../../src/app');
const User = require('../../../src/models/User');
const Habit = require('../../../src/models/Habit');
const HabitCheckin = require('../../../src/models/HabitCheckin');
const db = require('../../helpers/db');
const { tokenFor } = require('../../helpers/authToken');
const { waitForPartnerFact, countPartnerFactsAfterWait } = require('../../helpers/waitFor');
const { todayKeyInTimezone, addDaysToKey } = require('../../../src/utils/dayKey');
const { convertAlternado } = require('../../../src/services/habitAlternadoMigration');

let me;
let partner;
let stranger;
let meAuth;
let partnerAuth;
let strangerAuth;
let today;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  stranger = await User.create({ name: 'Outro', password: 'senha123', team: 'teste' });
  meAuth = { Authorization: `Bearer ${tokenFor(me)}` };
  partnerAuth = { Authorization: `Bearer ${tokenFor(partner)}` };
  strangerAuth = { Authorization: `Bearer ${tokenFor(stranger)}` };
  today = todayKeyInTimezone();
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

function checkin(auth, body) {
  return request(app).post('/api/habit-checkins').set(auth).send(body);
}

describe('POST /api/habit-checkins — hábito simples', () => {
  test('grava a marcação de hoje', async () => {
    const habit = await habitFor();

    const res = await checkin(meAuth, { habit: habit._id.toString(), day: today, note: 'feito' });

    expect(res.status).toBe(201);
    expect(res.body.day).toBe(today);
    expect(res.body.note).toBe('feito');
    expect(res.body.user.name).toBe('Victor');
    expect(res.body.value).toBeNull();
    expect(res.body.subtask).toBeNull();
    expect(await HabitCheckin.countDocuments({ habit: habit._id })).toBe(1);
  });

  test('aceita a marcação de ontem', async () => {
    const habit = await habitFor();

    const res = await checkin(meAuth, { habit: habit._id.toString(), day: addDaysToKey(today, -1) });

    expect(res.status).toBe(201);
  });

  test('repetir no mesmo dia é recusado', async () => {
    const habit = await habitFor();
    await checkin(meAuth, { habit: habit._id.toString(), day: today });

    const res = await checkin(meAuth, { habit: habit._id.toString(), day: today });

    expect(res.status).toBe(409);
    expect(res.body.message).toBe('Você já fez check-in nesse dia');
  });

  test('o par pode marcar o mesmo dia no hábito do casal', async () => {
    const habit = await habitFor();
    await checkin(meAuth, { habit: habit._id.toString(), day: today });

    const res = await checkin(partnerAuth, { habit: habit._id.toString(), day: today });

    expect(res.status).toBe(201);
  });

  test('o par pode marcar o mesmo dia no hábito espelhado', async () => {
    const habit = await habitFor({ type: 'espelhado' });
    await checkin(meAuth, { habit: habit._id.toString(), day: today });

    const res = await checkin(partnerAuth, { habit: habit._id.toString(), day: today });

    expect(res.status).toBe(201);
  });

  test('recusa sem hábito ou sem dia', async () => {
    const habit = await habitFor();

    const semDia = await checkin(meAuth, { habit: habit._id.toString() });
    const semHabito = await checkin(meAuth, { day: today });

    expect(semDia.status).toBe(400);
    expect(semDia.body.message).toBe('Hábito e dia são obrigatórios');
    expect(semHabito.status).toBe(400);
  });

  test('recusa dia em formato inválido', async () => {
    const habit = await habitFor();

    const res = await checkin(meAuth, { habit: habit._id.toString(), day: '18/12/2026' });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Dia inválido');
  });

  test('recusa dia futuro', async () => {
    const habit = await habitFor();

    const res = await checkin(meAuth, { habit: habit._id.toString(), day: addDaysToKey(today, 1) });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Não é possível fazer check-in de um dia futuro');
  });

  test('recusa dia anterior a ontem', async () => {
    const habit = await habitFor();

    const res = await checkin(meAuth, { habit: habit._id.toString(), day: addDaysToKey(today, -2) });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Check-in retroativo só é permitido para hoje ou ontem');
  });

  test('hábito arquivado não é encontrado', async () => {
    const habit = await habitFor({ active: false });

    const res = await checkin(meAuth, { habit: habit._id.toString(), day: today });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Hábito não encontrado');
  });

  test('hábito de outro espaço não é encontrado', async () => {
    const habit = await habitFor();

    const res = await checkin(strangerAuth, { habit: habit._id.toString(), day: today });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Hábito não encontrado');
  });

  test('hábito individual de outra pessoa é recusado', async () => {
    const habit = await habitFor({ type: 'individual', owner: partner._id });

    const res = await checkin(meAuth, { habit: habit._id.toString(), day: today });

    expect(res.status).toBe(403);
    expect(res.body.message).toBe('Este hábito individual não é seu');
  });

  test('hábito individual do próprio dono é aceito', async () => {
    const habit = await habitFor({ type: 'individual', owner: me._id });

    const res = await checkin(meAuth, { habit: habit._id.toString(), day: today });

    expect(res.status).toBe(201);
  });

  test('sem login, recusa', async () => {
    const habit = await habitFor();

    const res = await request(app).post('/api/habit-checkins').send({ habit: habit._id.toString(), day: today });

    expect(res.status).toBe(401);
  });
});

describe('POST /api/habit-checkins — por quantidade', () => {
  test('exige uma quantidade maior que zero', async () => {
    const habit = await habitFor({ goalType: 'quantitativo', targetValue: 8, unit: 'copos' });

    const semValor = await checkin(meAuth, { habit: habit._id.toString(), day: today });
    const zero = await checkin(meAuth, { habit: habit._id.toString(), day: today, value: 0 });

    expect(semValor.status).toBe(400);
    expect(semValor.body.message).toBe('Informe uma quantidade maior que zero');
    expect(zero.status).toBe(400);
  });

  test('aceita vários lançamentos no mesmo dia e guarda o valor de cada um', async () => {
    const habit = await habitFor({ goalType: 'quantitativo', targetValue: 8, unit: 'copos' });

    const primeiro = await checkin(meAuth, { habit: habit._id.toString(), day: today, value: 2 });
    const segundo = await checkin(meAuth, { habit: habit._id.toString(), day: today, value: 3 });

    expect(primeiro.status).toBe(201);
    expect(segundo.status).toBe(201);
    expect(segundo.body.value).toBe(3);
    expect(await HabitCheckin.countDocuments({ habit: habit._id, day: today })).toBe(2);
  });
});

describe('POST /api/habit-checkins — por etapa (colaborativo)', () => {
  async function collaborativeHabit() {
    return habitFor({
      type: 'colaborativo',
      subtasks: [{ label: 'Lavar' }, { label: 'Secar' }, { label: 'Arquivada', active: false }],
    });
  }

  test('grava a etapa marcada', async () => {
    const habit = await collaborativeHabit();
    const lavar = habit.subtasks[0];

    const res = await checkin(meAuth, { habit: habit._id.toString(), day: today, subtask: lavar._id.toString() });

    expect(res.status).toBe(201);
    expect(res.body.subtask).toBe(lavar._id.toString());
  });

  test('etapa inválida ou arquivada é recusada', async () => {
    const habit = await collaborativeHabit();

    const semEtapa = await checkin(meAuth, { habit: habit._id.toString(), day: today });
    const arquivada = await checkin(meAuth, {
      habit: habit._id.toString(),
      day: today,
      subtask: habit.subtasks[2]._id.toString(),
    });

    expect(semEtapa.status).toBe(400);
    expect(semEtapa.body.message).toBe('Subtarefa inválida');
    expect(arquivada.status).toBe(400);
  });

  test('etapa já feita no dia é recusada, mesmo por outra pessoa', async () => {
    const habit = await collaborativeHabit();
    const lavar = habit.subtasks[0]._id.toString();
    await checkin(meAuth, { habit: habit._id.toString(), day: today, subtask: lavar });

    const res = await checkin(partnerAuth, { habit: habit._id.toString(), day: today, subtask: lavar });

    expect(res.status).toBe(409);
    expect(res.body.message).toBe('Essa subtarefa já foi concluída nesse dia');
  });
});

describe('POST /api/habit-checkins — hábito que era de vez alternada', () => {
  // Gravado direto na coleção, como ficou no banco antes da conversão.
  async function convertedHabit() {
    const { insertedId } = await Habit.collection.insertOne({
      name: 'Louça',
      type: 'alternado',
      owner: null,
      currentTurnUserId: partner._id,
      subtasks: [],
      freezeDays: [],
      createdBy: me._id,
      active: true,
      team: 'principal',
    });
    await convertAlternado();
    return insertedId.toString();
  }

  test('depois da conversão, os dois marcam no mesmo dia e ninguém recebe "não é sua vez"', async () => {
    const habit = await convertedHabit();

    const mine = await checkin(meAuth, { habit, day: today });
    const theirs = await checkin(partnerAuth, { habit, day: today });

    expect(mine.status).toBe(201);
    expect(theirs.status).toBe(201);
    expect(await HabitCheckin.countDocuments({ habit })).toBe(2);
  });

  test('marcar não mexe em nenhum campo de vez', async () => {
    const habit = await convertedHabit();

    await checkin(meAuth, { habit, day: today });

    expect((await Habit.collection.findOne({ name: 'Louça' })).currentTurnUserId ?? null).toBeNull();
  });
});

describe('empurrãozinho ao par', () => {
  test('sai quando o par ainda não marcou o hábito do casal no dia', async () => {
    const habit = await habitFor();

    await checkin(meAuth, { habit: habit._id.toString(), day: today });

    const { job } = await waitForPartnerFact({ recipient: partner._id, kind: 'habit-nudge' });
    expect(job.type).toBe('E.empurrao');
    expect(await countPartnerFactsAfterWait({ recipient: me._id })).toBe(0);
  });

  test('não sai quando o par já marcou', async () => {
    const habit = await habitFor();
    await HabitCheckin.create({ habit: habit._id, user: partner._id, day: today, team: 'principal' });

    await checkin(meAuth, { habit: habit._id.toString(), day: today });

    expect(await countPartnerFactsAfterWait({ recipient: partner._id, kind: 'habit-nudge' })).toBe(0);
    // No lugar do empurrão, "vocês dois fizeram" para quem fez primeiro.
    expect(await countPartnerFactsAfterWait({ recipient: partner._id, kind: 'habit-both' })).toBe(1);
  });

  test('no colaborativo, sai dizendo quantas etapas faltam', async () => {
    const habit = await habitFor({ type: 'colaborativo', subtasks: [{ label: 'Lavar' }, { label: 'Secar' }] });

    await checkin(meAuth, { habit: habit._id.toString(), day: today, subtask: habit.subtasks[0]._id.toString() });

    const { job } = await waitForPartnerFact({ recipient: partner._id, kind: 'habit-nudge' });
    expect(job.type).toBe('E.empurrao');
  });

  test('hábito individual não manda empurrão: entra no agrupado', async () => {
    const habit = await habitFor({ type: 'individual', owner: me._id });

    await checkin(meAuth, { habit: habit._id.toString(), day: today });

    expect(await countPartnerFactsAfterWait({ recipient: partner._id, kind: 'habit-nudge' })).toBe(0);
    expect(await countPartnerFactsAfterWait({ recipient: partner._id, kind: 'habit-checkin' })).toBe(1);
  });
});

describe('DELETE /api/habit-checkins/:id', () => {
  test('apagar a própria marcação funciona e fica só no registro', async () => {
    const habit = await habitFor();
    const mine = await HabitCheckin.create({ habit: habit._id, user: me._id, day: today, team: 'principal' });

    const res = await request(app).delete(`/api/habit-checkins/${mine._id}`).set(meAuth);

    expect(res.status).toBe(204);
    expect(await HabitCheckin.findById(mine._id)).toBeNull();
    expect(await countPartnerFactsAfterWait({ recipient: partner._id })).toBe(0);
  });

  test('apagar a marcação do outro é recusado', async () => {
    const habit = await habitFor();
    const theirs = await HabitCheckin.create({ habit: habit._id, user: partner._id, day: today, team: 'principal' });

    const res = await request(app).delete(`/api/habit-checkins/${theirs._id}`).set(meAuth);

    expect(res.status).toBe(403);
    expect(res.body.message).toBe('Você só pode excluir seus próprios check-ins');
    expect(await HabitCheckin.findById(theirs._id)).not.toBeNull();
  });
});

// habito-tarefa (UC15): na rotina, vale qualquer dia da semana corrente até
// hoje; o hábito comum continua só hoje e ontem.
describe('marcar dia que passou em hábito de rotina', () => {
  const { makeActor } = require('../../../src/services/actions/actor');
  const { createRoutine } = require('../../../src/services/actions/routine');
  const { checkinHabit } = require('../../../src/services/actions/checkinHabit');
  const FRIDAY = new Date('2026-12-18T15:00:00Z'); // sexta, 12h em São Paulo

  async function routineHabit() {
    const actor = makeActor({ userId: me._id, team: 'principal' });
    const { routine } = await createRoutine(actor, { name: 'Psicólogo', daysOfWeek: [3], time: '15:00' }, { now: new Date('2026-12-01T15:00:00Z') });
    return { actor, habitId: String(routine.habit) };
  }

  test('aceita a segunda desta semana numa sexta', async () => {
    const { actor, habitId } = await routineHabit();
    const { checkin } = await checkinHabit(actor, { habit: habitId, day: '2026-12-14' }, { now: FRIDAY });
    expect(checkin.day).toBe('2026-12-14');
  });

  test('recusa dia futuro e dia da semana passada', async () => {
    const { actor, habitId } = await routineHabit();
    await expect(checkinHabit(actor, { habit: habitId, day: '2026-12-19' }, { now: FRIDAY })).rejects.toMatchObject({ status: 400 });
    await expect(checkinHabit(actor, { habit: habitId, day: '2026-12-13' }, { now: FRIDAY })).rejects.toMatchObject({
      status: 400,
      message: 'Na rotina, dá para marcar qualquer dia desta semana até hoje',
    });
  });

  test('hábito comum continua só hoje e ontem', async () => {
    const actor = makeActor({ userId: me._id, team: 'principal' });
    const habit = await Habit.create({ name: 'Ler', type: 'individual', owner: me._id, createdBy: me._id, team: 'principal' });
    await expect(checkinHabit(actor, { habit: String(habit._id), day: '2026-12-16' }, { now: FRIDAY })).rejects.toMatchObject({
      message: 'Check-in retroativo só é permitido para hoje ou ontem',
    });
    await expect(checkinHabit(actor, { habit: String(habit._id), day: '2026-12-17' }, { now: FRIDAY })).resolves.toBeTruthy();
  });
});
