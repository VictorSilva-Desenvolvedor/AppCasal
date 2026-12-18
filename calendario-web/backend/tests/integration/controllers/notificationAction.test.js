// POST /api/notifications/:id/action (botoes-no-aviso, UC2-UC7). O `:id` é o
// aviso da fila (NotificationJob). Tipos de teste com botões; nada é enviado.
const request = require('supertest');
const app = require('../../../src/app');
const db = require('../../helpers/db');
const User = require('../../../src/models/User');
const Habit = require('../../../src/models/Habit');
const HabitCheckin = require('../../../src/models/HabitCheckin');
const Settings = require('../../../src/models/Settings');
const TaskItem = require('../../../src/models/TaskItem');
const NotificationJob = require('../../../src/models/NotificationJob');
const catalog = require('../../../src/services/notify/catalog');
const { answerNotice } = require('../../../src/services/notify/answer');
const { doneTask, doneHabit } = require('../../../src/services/notify/doneActions');
const { tokenFor } = require('../../helpers/authToken');
const { todayKeyInTimezone, zonedDateTime } = require('../../../src/utils/dayKey');

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const FAR = new Date('2099-01-01T00:00:00Z');

const replies = [];

const TASK_TYPE = {
  code: 'C.teste-botao',
  family: 'C',
  soundGroup: 'atencao',
  priority: catalog.PRIORITY.routine,
  validityMs: 2 * HOUR,
  load: (job) => TaskItem.findById(job.itemId),
  isDone: (task) => task.completed,
  buttons: () => [catalog.BUTTONS.done, catalog.BUTTONS.snooze],
  snoozeUntil: () => FAR,
  onAction: { done: ({ actor, item }) => doneTask(actor, item._id) },
  build: () => ({ title: 'Tarefa', body: 'Falta' }),
};

const HABIT_TYPE = {
  code: 'B.teste-botao',
  family: 'B',
  soundGroup: 'atencao',
  priority: catalog.PRIORITY.routine,
  validityMs: 2 * HOUR,
  load: (job) => Habit.findById(job.itemId),
  buttons: () => [catalog.BUTTONS.done],
  onAction: { done: ({ actor, item, job }) => doneHabit(actor, item._id, job.day) },
  build: () => ({ title: 'Hábito', body: 'Hora' }),
};

const REPLY_TYPE = {
  code: 'D.teste-resposta',
  family: 'D',
  soundGroup: 'conversa',
  priority: catalog.PRIORITY.bot,
  validityMs: 2 * HOUR,
  buttons: () => [catalog.BUTTONS.reply],
  onAction: {
    reply: ({ text, job }) => {
      replies.push({ text, job: String(job._id) });
      return { message: 'Resposta recebida.' };
    },
  },
  build: () => ({ title: 'Pergunta', body: 'Como foi?' }),
};

const TYPES = [TASK_TYPE, HABIT_TYPE, REPLY_TYPE];

let me;
let partner;
let today;
let seq = 0;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
  TYPES.forEach(catalog.defineType);
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  today = todayKeyInTimezone();
  replies.length = 0;
  // Sem silêncio: os testes da rota não dependem da hora em que rodam.
  await Settings.create({ user: me._id, quietStart: '00:00', quietEnd: '00:00' });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  TYPES.forEach((t) => catalog.removeType(t.code));
  await db.closeDatabase();
});

function sentJob(type, extra = {}) {
  seq++;
  const now = Date.now();
  return NotificationJob.create({
    team: 'principal',
    user: me._id,
    type: type.code,
    key: `${type.code}:${seq}`,
    priority: type.priority,
    sendAt: new Date(now - 5 * MIN),
    expiresAt: new Date(now + HOUR),
    status: 'sent',
    sentAt: new Date(now - 5 * MIN),
    day: today,
    actions: type.buttons().map((b) => b.code),
    ...extra,
  });
}

const task = (extra = {}) =>
  TaskItem.create({ title: 'Lixo', kind: 'diaria', belongsTo: me._id, createdBy: me._id, team: 'principal', ...extra });

const habit = (extra = {}) =>
  Habit.create({ name: 'Academia', type: 'individual', owner: me._id, createdBy: me._id, team: 'principal', ...extra });

const act = (id, body, user = me) =>
  request(app).post(`/api/notifications/${id}/action`).set('Authorization', `Bearer ${tokenFor(user)}`).send(body);

describe('porteiro e dono (UC2)', () => {
  test('sem sessão: 401', async () => {
    const t = await task();
    const job = await sentJob(TASK_TYPE, { itemType: 'TaskItem', itemId: t._id });
    const res = await request(app).post(`/api/notifications/${job._id}/action`).send({ action: 'done' });
    expect(res.status).toBe(401);
  });

  test('aviso de outra pessoa: não encontrado, e nada muda', async () => {
    const t = await task();
    const job = await sentJob(TASK_TYPE, { itemType: 'TaskItem', itemId: t._id });
    const res = await act(job._id, { action: 'done' }, partner);
    expect(res.status).toBe(404);
    expect((await TaskItem.findById(t._id)).completed).toBe(false);
  });

  test('identificador que não existe ou inválido: não encontrado', async () => {
    expect((await act('000000000000000000000000', { action: 'done' })).status).toBe(404);
    expect((await act('xyz', { action: 'done' })).status).toBe(404);
  });

  test('botão que o aviso não tem: recusado', async () => {
    const t = await task();
    const job = await sentJob(TASK_TYPE, { itemType: 'TaskItem', itemId: t._id });
    const res = await act(job._id, { action: 'reply', text: 'oi' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('BAD_ACTION');
  });
});

describe('"esse aviso não vale mais" (UC5)', () => {
  test.each([
    ['vencido', { expiresAt: new Date(Date.now() - MIN) }],
    ['cancelado', { status: 'canceled' }],
    ['ainda não enviado', { status: 'pending', sentAt: null }],
  ])('aviso %s: 410 e nada muda', async (_label, extra) => {
    const t = await task();
    const job = await sentJob(TASK_TYPE, { itemType: 'TaskItem', itemId: t._id, ...extra });
    const res = await act(job._id, { action: 'done' });
    expect(res.status).toBe(410);
    expect(res.body).toMatchObject({ code: 'NOTICE_GONE', message: 'Esse aviso não vale mais.' });
    expect((await TaskItem.findById(t._id)).completed).toBe(false);
  });

  test('item apagado: 410', async () => {
    const t = await task();
    const job = await sentJob(TASK_TYPE, { itemType: 'TaskItem', itemId: t._id });
    await TaskItem.deleteOne({ _id: t._id });
    const res = await act(job._id, { action: 'done' });
    expect(res.status).toBe(410);
    expect(res.body.code).toBe('NOTICE_GONE');
  });
});

describe('"Feito" (UC3, UC4)', () => {
  test('conclui a tarefa, marca o aviso como respondido e cancela os outros pendentes do item', async () => {
    const t = await task();
    const job = await sentJob(TASK_TYPE, { itemType: 'TaskItem', itemId: t._id });
    const other = await NotificationJob.create({
      team: 'principal', user: me._id, type: TASK_TYPE.code, key: 'outro', priority: 50,
      itemType: 'TaskItem', itemId: t._id, sendAt: new Date(Date.now() + HOUR), expiresAt: new Date(Date.now() + 2 * HOUR),
    });

    const res = await act(job._id, { action: 'done' });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'answered', action: 'done' });
    expect(res.body.message).toBeTruthy();
    const saved = await TaskItem.findById(t._id);
    expect(saved.completed).toBe(true);
    expect(String(saved.completedBy)).toBe(String(me._id));
    const answered = await NotificationJob.findById(job._id);
    expect(answered.status).toBe('answered');
    expect(answered.answerAction).toBe('done');
    expect(answered.answeredAt).toBeInstanceOf(Date);
    expect((await NotificationJob.findById(other._id)).status).toBe('canceled');
  });

  test('tocar duas vezes dá o mesmo resultado: a tarefa continua concluída', async () => {
    const t = await task();
    const job = await sentJob(TASK_TYPE, { itemType: 'TaskItem', itemId: t._id });
    const first = await act(job._id, { action: 'done' });
    const second = await act(job._id, { action: 'done' });
    expect(second.status).toBe(200);
    expect(second.body).toEqual(first.body);
    expect((await TaskItem.findById(t._id)).completed).toBe(true);
  });

  test('tarefa já concluída pelo parceiro: "já estava feito", sem desmarcar', async () => {
    const t = await task({ completed: true, completedBy: partner._id, completedAt: new Date() });
    const job = await sentJob(TASK_TYPE, { itemType: 'TaskItem', itemId: t._id });
    const res = await act(job._id, { action: 'done' });
    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/já estava/i);
    const saved = await TaskItem.findById(t._id);
    expect(saved.completed).toBe(true);
    expect(String(saved.completedBy)).toBe(String(partner._id));
  });

  test('marca o hábito do dia; dois avisos do mesmo hábito não dão marcação em dobro', async () => {
    const h = await habit();
    const job = await sentJob(HABIT_TYPE, { itemType: 'Habit', itemId: h._id });
    const twin = await sentJob(HABIT_TYPE, { itemType: 'Habit', itemId: h._id });

    expect((await act(job._id, { action: 'done' })).status).toBe(200);
    expect((await act(job._id, { action: 'done' })).status).toBe(200);
    const again = await act(twin._id, { action: 'done' });

    expect(again.status).toBe(200);
    expect(again.body.message).toMatch(/já estava/i);
    expect(await HabitCheckin.countDocuments({ habit: h._id, user: me._id, day: today })).toBe(1);
  });
});

describe('"Adiar 1h" (UC6)', () => {
  test('cria um aviso novo para dali a 60 minutos, e só um mesmo tocando duas vezes', async () => {
    const t = await task();
    const job = await sentJob(TASK_TYPE, { itemType: 'TaskItem', itemId: t._id, tag: 'C:x' });
    const before = Date.now();

    const first = await act(job._id, { action: 'snooze' });
    const second = await act(job._id, { action: 'snooze' });

    expect(first.status).toBe(200);
    expect(second.body).toEqual(first.body);
    const again = await NotificationJob.find({ type: TASK_TYPE.code, status: 'pending' });
    expect(again).toHaveLength(1);
    expect(again[0].sendAt.getTime()).toBeGreaterThanOrEqual(before + HOUR);
    expect(again[0].sendAt.getTime()).toBeLessThan(before + HOUR + MIN);
    expect(String(again[0].itemId)).toBe(String(t._id));
    expect(again[0].tag).toBe('C:x');
    expect(again[0].snoozeCount).toBe(1);
    expect((await NotificationJob.findById(job._id)).status).toBe('answered');
  });

  const NOW = zonedDateTime('2026-12-18', '15:00');

  test('além do limite do tipo: recusa', async () => {
    const def = { ...TASK_TYPE, snoozeUntil: () => zonedDateTime('2026-12-18', '15:30') };
    catalog.defineType({ ...def, code: 'C.teste-limite' });
    try {
      const t = await task();
      const job = await sentJob({ ...def, code: 'C.teste-limite' }, {
        itemType: 'TaskItem', itemId: t._id, expiresAt: zonedDateTime('2026-12-18', '16:00'),
      });
      await expect(answerNotice({ userId: me._id, jobId: job._id, action: 'snooze', now: NOW }))
        .rejects.toMatchObject({ status: 409, code: 'SNOOZE_REFUSED' });
      expect(await NotificationJob.countDocuments({ status: 'pending' })).toBe(0);
    } finally {
      catalog.removeType('C.teste-limite');
    }
  });

  test('a volta cai no silêncio da noite: recusa', async () => {
    await Settings.updateOne({ user: me._id }, { $set: { quietStart: '22:00', quietEnd: '04:30' } });
    const t = await task();
    const job = await sentJob(TASK_TYPE, {
      itemType: 'TaskItem', itemId: t._id, expiresAt: zonedDateTime('2026-12-18', '23:00'),
    });
    await expect(answerNotice({ userId: me._id, jobId: job._id, action: 'snooze', now: zonedDateTime('2026-12-18', '21:30') }))
      .rejects.toMatchObject({ status: 409, code: 'SNOOZE_REFUSED' });
  });

  test('depois de três adiamentos: recusa', async () => {
    const t = await task();
    const job = await sentJob(TASK_TYPE, { itemType: 'TaskItem', itemId: t._id, snoozeCount: 3 });
    const res = await act(job._id, { action: 'snooze' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('SNOOZE_REFUSED');
  });
});

describe('"Responder" (UC7)', () => {
  test('guarda o texto no aviso e o entrega ao tipo', async () => {
    const job = await sentJob(REPLY_TYPE);
    const res = await act(job._id, { action: 'reply', text: '  foi ótimo  ' });
    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Resposta recebida.');
    expect(replies).toEqual([{ text: 'foi ótimo', job: String(job._id) }]);
    const saved = await NotificationJob.findById(job._id);
    expect(saved.answerText).toBe('foi ótimo');
    expect(saved.status).toBe('answered');
  });

  test('texto vazio é recusado e o aviso continua valendo', async () => {
    const job = await sentJob(REPLY_TYPE);
    const res = await act(job._id, { action: 'reply', text: '   ' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('EMPTY_REPLY');
    expect(replies).toHaveLength(0);
    expect((await NotificationJob.findById(job._id)).status).toBe('sent');
  });
});
