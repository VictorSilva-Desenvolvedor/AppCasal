// UC2: o contexto do casal montado do banco traz só os dados do espaço do
// casal, com o "hoje" de São Paulo, e guarda a tradução dos IDs curtos.
const User = require('../../../../src/models/User');
const Habit = require('../../../../src/models/Habit');
const TaskItem = require('../../../../src/models/TaskItem');
const Event = require('../../../../src/models/Event');
const Vehicle = require('../../../../src/models/Vehicle');
const VehiclePayment = require('../../../../src/models/VehiclePayment');
const BotMessage = require('../../../../src/models/BotMessage');
const BotPending = require('../../../../src/models/BotPending');
const db = require('../../../helpers/db');
const { buildContext } = require('../../../../src/services/bot/buildContext');

let victor;
let maria;
let stranger;

// 22:00 de quinta, 17/12, em São Paulo = 01:00 de sexta em horário universal.
const NOW = new Date('2026-12-18T01:00:00Z');

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  victor = await User.create({ name: 'Victor', password: 'x', team: 'principal', aliases: ['Paulo'] });
  maria = await User.create({ name: 'Maria', password: 'x', team: 'principal' });
  stranger = await User.create({ name: 'Outro', password: 'x', team: 'teste' });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function event(overrides) {
  return Event.create({ title: 'X', date: '2026-12-20', creator: victor._id, team: 'principal', ...overrides });
}

test('agora, quem mandou e o casal, com os outros nomes', async () => {
  const { context, refs } = await buildContext({ team: 'principal', senderId: victor._id, now: NOW });

  expect(context.now).toBe('2026-12-17T22:00');
  expect(context.sender).toBe('victor');
  expect(context.couple).toEqual([
    { id: 'victor', name: 'Victor', aliases: ['Paulo'] },
    { id: 'maria', name: 'Maria', aliases: [] },
  ]);
  expect(refs.people.victor).toBe(String(victor._id));
  expect(refs.people.maria).toBe(String(maria._id));
});

test('hábitos ativos com o dono e o jeito de marcar; os de outro casal e os parados ficam de fora', async () => {
  const shared = await Habit.create({ name: 'Academia', type: 'casal', createdBy: victor._id, team: 'principal' });
  const water = await Habit.create({
    name: 'Água',
    type: 'casal',
    goalType: 'quantitativo',
    targetValue: 8,
    createdBy: victor._id,
    team: 'principal',
  });
  const mine = await Habit.create({ name: 'Leitura', type: 'individual', owner: maria._id, createdBy: maria._id, team: 'principal' });
  await Habit.create({ name: 'Parado', type: 'casal', active: false, createdBy: victor._id, team: 'principal' });
  await Habit.create({ name: 'Alheio', type: 'casal', createdBy: stranger._id, team: 'teste' });

  const { context, refs } = await buildContext({ team: 'principal', senderId: victor._id, now: NOW });

  expect(context.habits).toEqual([
    { id: 'H1', name: 'Academia', owner: null, mode: 'check' },
    { id: 'H2', name: 'Água', owner: null, mode: 'quantity' },
    { id: 'H3', name: 'Leitura', owner: 'maria', mode: 'check' },
  ]);
  expect(refs.items.H1).toMatchObject({ model: 'Habit', id: String(shared._id) });
  expect(refs.items.H2.id).toBe(String(water._id));
  expect(refs.items.H3).toMatchObject({ id: String(mine._id), owner: String(maria._id), habitType: 'individual' });
});

test('só as tarefas abertas do casal, com o dono', async () => {
  const open = await TaskItem.create({
    title: 'Arrumar a cama',
    kind: 'diaria',
    period: 'manha',
    belongsTo: maria._id,
    createdBy: maria._id,
    team: 'principal',
  });
  await TaskItem.create({ title: 'Feita', kind: 'unica', completed: true, belongsTo: victor._id, createdBy: victor._id, team: 'principal' });
  await TaskItem.create({ title: 'Alheia', kind: 'unica', belongsTo: stranger._id, createdBy: stranger._id, team: 'teste' });

  const { context, refs } = await buildContext({ team: 'principal', senderId: victor._id, now: NOW });

  expect(context.tasks).toEqual([{ id: 'T1', title: 'Arrumar a cama', kind: 'diaria', period: 'manha', owner: 'maria' }]);
  expect(refs.items.T1).toMatchObject({ model: 'TaskItem', id: String(open._id) });
});

test('compromissos dos próximos 14 dias pelo dia de São Paulo, com os repetidos', async () => {
  await event({ title: 'Hoje à noite', date: '2026-12-17', time: '23:00' });
  await event({ title: 'Ontem', date: '2026-12-16', time: '10:00' });
  await event({ title: 'Último dia', date: '2026-12-31', time: '' });
  await event({ title: 'Longe demais', date: '2027-01-01', time: '' });
  await event({ title: 'Psicólogo', date: '2026-12-02', time: '15:00', recurrenceRule: { frequency: 'weekly', daysOfWeek: [3] }, recurring: true });
  await Event.create({ title: 'Alheio', date: '2026-12-20', creator: stranger._id, team: 'teste' });

  const { context, refs } = await buildContext({ team: 'principal', senderId: victor._id, now: NOW });

  expect(context.events).toEqual([
    { id: 'C1', title: 'Hoje à noite', date: '2026-12-17', time: '23:00' },
    { id: 'C2', title: 'Psicólogo', date: '2026-12-23', time: '15:00' },
    { id: 'C3', title: 'Psicólogo', date: '2026-12-30', time: '15:00' },
    { id: 'C4', title: 'Último dia', date: '2026-12-31', time: '' },
  ]);
  expect(refs.items.C2.id).toBe(refs.items.C3.id);
  expect(refs.items.C1.model).toBe('Event');
});

test('parcelas de veículo pendentes do casal', async () => {
  const moto = await Vehicle.create({ name: 'Moto', creator: victor._id, team: 'principal' });
  const due = await VehiclePayment.create({
    vehicle: moto._id,
    description: 'Parcela 7/24',
    amount: 612,
    dueDate: new Date('2026-12-20T00:00:00Z'),
    creator: victor._id,
    team: 'principal',
  });
  await VehiclePayment.create({
    vehicle: moto._id,
    description: 'Parcela 6/24',
    amount: 612,
    dueDate: new Date('2026-11-20T00:00:00Z'),
    status: 'pago',
    creator: victor._id,
    team: 'principal',
  });

  const { context, refs } = await buildContext({ team: 'principal', senderId: victor._id, now: NOW });

  expect(context.vehicles).toEqual([
    { id: 'V1', name: 'Moto', odometer: 0, payments: [{ id: 'P1', label: 'Parcela 7/24', dueDate: '2026-12-20', amount: 612 }] },
  ]);
  expect(refs.items.P1).toMatchObject({ model: 'VehiclePayment', id: String(due._id) });
});

test('a pergunta em aberto de quem mandou; a do par não entra', async () => {
  const msg = await BotMessage.create({ team: 'principal', author: maria._id, text: 'x', clientId: 'm1' });
  await BotPending.create({
    team: 'principal',
    user: maria._id,
    message: msg._id,
    question: 'É todo ano?',
    draft: { type: 'createEvent', title: 'Aniversário da Ana' },
    expiresAt: new Date(NOW.getTime() + 3600000),
  });

  const asVictor = await buildContext({ team: 'principal', senderId: victor._id, now: NOW });
  expect(asVictor.context.pending).toBeNull();

  const asMaria = await buildContext({ team: 'principal', senderId: maria._id, now: NOW });
  expect(asMaria.context.pending).toEqual({
    id: 'Q1',
    from: 'maria',
    question: 'É todo ano?',
    draft: { type: 'createEvent', title: 'Aniversário da Ana' },
  });
});

test('pergunta indicada de fora (resposta ligada a ela) entra como de quem responde', async () => {
  const msg = await BotMessage.create({ team: 'principal', author: maria._id, text: 'x', clientId: 'm1' });
  const pending = await BotPending.create({
    team: 'principal',
    user: maria._id,
    message: msg._id,
    question: 'É todo ano?',
    draft: { type: 'createEvent' },
    expiresAt: new Date(NOW.getTime() + 3600000),
  });

  const { context, refs } = await buildContext({ team: 'principal', senderId: victor._id, now: NOW, pending });

  expect(context.pending).toMatchObject({ id: 'Q1', from: 'victor' });
  expect(refs.pending.Q1).toBe(String(pending._id));
});
