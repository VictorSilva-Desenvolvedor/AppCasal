// Listas marcáveis (consultas-do-robo e botoes-no-aviso, 23/12/2026):
// POST /api/checklist/mark marca e desmarca pelas ações da tela, sem alternar;
// GET /api/checklist monta a folha aberta pelo "Ver todas" do aviso.
const request = require('supertest');
const app = require('../../../src/app');
const User = require('../../../src/models/User');
const TaskItem = require('../../../src/models/TaskItem');
const Habit = require('../../../src/models/Habit');
const HabitCheckin = require('../../../src/models/HabitCheckin');
const db = require('../../helpers/db');
const { tokenFor } = require('../../helpers/authToken');
const { todayKeyInTimezone } = require('../../../src/utils/dayKey');

let me;
let partner;
let token;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  token = tokenFor(me);
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

const mark = (body, who = token) => request(app).post('/api/checklist/mark').set('Authorization', `Bearer ${who}`).send(body);
const task = (fields = {}) =>
  TaskItem.create({ title: 'Tirar lixo', kind: 'diaria', period: 'manha', belongsTo: me._id, createdBy: me._id, team: 'principal', ...fields });
const habit = (fields = {}) => Habit.create({ name: 'Leitura', type: 'individual', owner: me._id, createdBy: me._id, team: 'principal', ...fields });

describe('POST /api/checklist/mark', () => {
  test('tarefa: marcar duas vezes deixa concluída (não alterna)', async () => {
    const t = await task();
    expect((await mark({ kind: 'task', id: String(t._id), done: true })).body).toEqual({ done: true, changed: true });
    expect((await mark({ kind: 'task', id: String(t._id), done: true })).body).toEqual({ done: true, changed: false });
    expect((await TaskItem.findById(t._id)).completed).toBe(true);
  });

  test('tarefa: desmarcar reabre', async () => {
    const t = await task({ completed: true, completedAt: new Date(), completedBy: me._id });
    const res = await mark({ kind: 'task', id: String(t._id), done: false });
    expect(res.body).toEqual({ done: false, changed: true });
    expect((await TaskItem.findById(t._id)).completed).toBe(false);
  });

  test('hábito: marca hoje, repetir não duplica, desmarcar apaga a marcação', async () => {
    const h = await habit();
    expect((await mark({ kind: 'habit', id: String(h._id), done: true })).body).toEqual({ done: true, changed: true });
    expect((await mark({ kind: 'habit', id: String(h._id), done: true })).body).toEqual({ done: true, changed: false });
    expect(await HabitCheckin.countDocuments({ habit: h._id, day: todayKeyInTimezone() })).toBe(1);
    expect((await mark({ kind: 'habit', id: String(h._id), done: false })).body).toEqual({ done: false, changed: true });
    expect(await HabitCheckin.countDocuments({ habit: h._id })).toBe(0);
  });

  test('hábito de quantidade não marca por aqui', async () => {
    const h = await habit({ goalType: 'quantitativo', targetValue: 8 });
    const res = await mark({ kind: 'habit', id: String(h._id), done: true });
    expect(res.status).toBe(400);
  });

  test('hábito individual do par: recusado', async () => {
    const h = await habit({ owner: partner._id });
    expect((await mark({ kind: 'habit', id: String(h._id), done: true })).status).toBe(403);
  });

  test('tipo inválido: 400', async () => {
    expect((await mark({ kind: 'nada', id: 'x', done: true })).status).toBe(400);
  });
});

describe('GET /api/checklist', () => {
  test('tarefas de um período, feitas marcadas', async () => {
    await task({ title: 'Cama', order: 0 });
    await task({ title: 'Lixo', order: 1, completed: true, completedAt: new Date(), completedBy: me._id, lastResetKey: todayKeyInTimezone() });
    await task({ title: 'Janta', period: 'noite' });
    const res = await request(app).get('/api/checklist?lista=tarefas&periodo=manha').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.title).toBe('Manhã: tarefas');
    expect(res.body.items.map((i) => [i.title, i.done])).toEqual([
      ['Cama', false],
      ['Lixo', true],
    ]);
  });

  test('hábitos de hoje', async () => {
    await habit();
    const res = await request(app).get('/api/checklist?lista=habitos').set('Authorization', `Bearer ${token}`);
    expect(res.body).toEqual(expect.objectContaining({ list: 'habits', title: 'Hábitos de hoje' }));
    expect(res.body.items).toEqual([expect.objectContaining({ title: 'Leitura', done: false, checkable: true })]);
  });

  test('lista desconhecida: 400', async () => {
    expect((await request(app).get('/api/checklist?lista=nada').set('Authorization', `Bearer ${token}`)).status).toBe(400);
  });
});
