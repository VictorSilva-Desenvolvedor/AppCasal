// Rotas e ações pela porta única (catalogo-completo, UC11 e UC12).
const fs = require('fs');
const path = require('path');
const request = require('supertest');
const app = require('../../../../src/app');
const db = require('../../../helpers/db');
const { fixDayClock, releaseClock } = require('../../../helpers/dayClock');
const { tokenFor } = require('../../../helpers/authToken');
const User = require('../../../../src/models/User');
const Habit = require('../../../../src/models/Habit');
const EmotionEntry = require('../../../../src/models/EmotionEntry');
const NotificationJob = require('../../../../src/models/NotificationJob');
const queue = require('../../../../src/services/notify/queue');
const notify = require('../../../../src/services/notify/deliver');
const catalog = require('../../../../src/services/notify/catalog');
const { makeActor } = require('../../../../src/services/actions/actor');
const { createEvent } = require('../../../../src/services/actions/createEvent');
const { createTask } = require('../../../../src/services/actions/createTask');
const { createFinanceEntry } = require('../../../../src/services/actions/createFinanceEntry');
const { checkinHabit } = require('../../../../src/services/actions/checkinHabit');
const { todayKeyInTimezone } = require('../../../../src/utils/dayKey');

let me;
let partner;
let deliverSpy;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
});
afterAll(db.closeDatabase);
beforeEach(async () => {
  // Hora de dia: o silêncio da noite não pode segurar os avisos do teste.
  fixDayClock();
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  deliverSpy = jest.spyOn(notify, 'deliver').mockResolvedValue({ delivered: true, via: 'android', reason: null });
});
afterEach(async () => {
  releaseClock();
  deliverSpy.mockRestore();
  await db.clearDatabase();
});

const as = (u, source = 'app') => makeActor({ userId: u._id, team: 'principal', source });
const auth = (u) => ({ Authorization: `Bearer ${tokenFor(u)}` });
// As rotas avisam o par depois de responder: espera os avisos aparecerem.
async function jobsOf(type, user = me, min = 1, timeout = 1500) {
  const deadline = Date.now() + timeout;
  for (;;) {
    const jobs = await NotificationJob.find({ type, user: user._id }).sort({ createdAt: 1 });
    if (jobs.length >= min || Date.now() > deadline) return jobs;
    await new Promise((r) => setTimeout(r, 25));
  }
}
const fire = async (job) => {
  for (let i = 0; i < 3; i++) await queue.runTick({ now: new Date(job.sendAt.getTime() + i * 6 * 60 * 1000) });
};
const sentOf = (type) => deliverSpy.mock.calls.filter(([, n]) => n.type === type).map(([to, n]) => ({ to: String(to), ...n }));

describe('nenhum envio direto sobrou (UC11)', () => {
  test('o tipo provisório E.direto não existe e nenhum arquivo chama notifyPartner', () => {
    expect(catalog.getType('E.direto')).toBeNull();
    const src = path.join(__dirname, '../../../../src');
    const offenders = [];
    const walk = (dir) => {
      for (const name of fs.readdirSync(dir)) {
        const full = path.join(dir, name);
        if (fs.statSync(full).isDirectory()) walk(full);
        else if (name.endsWith('.js') && /notifyPartner\(\{|notificationService'/.test(fs.readFileSync(full, 'utf8'))) offenders.push(full);
      }
    };
    walk(src);
    expect(offenders).toEqual([]);
  });
});

describe('ações entram no agrupado (UC11)', () => {
  test('compromisso, despesa e hábito individual do par viram um aviso só', async () => {
    const habit = await Habit.create({ name: 'Academia', type: 'individual', owner: partner._id, createdBy: partner._id, team: 'principal' });
    await createEvent(as(partner), { title: 'Dentista', date: '2026-12-30', time: '15:00' });
    await createFinanceEntry(as(partner), { type: 'despesa', description: 'Mercado', amount: 50, date: '2026-12-18' });
    await checkinHabit(as(partner), { habit: habit._id, day: todayKeyInTimezone() });
    const [job] = await jobsOf('E.parceiro-fez');
    expect(job.facts.map((f) => f.kind)).toEqual(['event-created', 'expense', 'habit-checkin']);
    expect(await jobsOf('E.parceiro-fez', partner, 1, 0)).toHaveLength(0);
  });

  test('compromisso criado pelo robô entra uma vez; o que é só de quem criou não entra', async () => {
    await createEvent(as(partner, 'bot'), { title: 'Dentista', date: '2026-12-30', time: '15:00' });
    await createEvent(as(partner), { title: 'Unha', date: '2026-12-30', onlyFor: partner._id });
    const [job] = await jobsOf('E.parceiro-fez');
    expect(job.facts.map((f) => f.name)).toEqual(['Dentista']);
  });

  test('ruído fica só no registro: categoria nova não gera aviso', async () => {
    await request(app).post('/api/finance-categories').set(auth(partner)).send({ name: 'Pets', type: 'despesa' });
    expect(await jobsOf('E.parceiro-fez', me, 1, 300)).toHaveLength(0);
  });
});

describe('tarefa na sua lista e apagada (UC12)', () => {
  test('o par põe duas tarefas na sua lista: um aviso com as duas', async () => {
    await createTask(as(partner), { title: 'Comprar ração', kind: 'diaria', period: 'tarde', belongsTo: me._id });
    await createTask(as(partner), { title: 'Pagar boleto', kind: 'unica', belongsTo: me._id });
    const jobs = await jobsOf('E.tarefa-para-voce');
    expect(jobs).toHaveLength(1);
    await fire(jobs[0]);
    expect(sentOf('E.tarefa-para-voce')[0]).toMatchObject({ to: String(me._id), title: 'Maria pôs 2 tarefas na sua lista', body: 'Comprar ração e Pagar boleto.' });
  });

  test('uma tarefa só: diz o período', async () => {
    await createTask(as(partner), { title: 'Comprar ração', kind: 'diaria', period: 'tarde', belongsTo: me._id });
    await fire((await jobsOf('E.tarefa-para-voce'))[0]);
    expect(sentOf('E.tarefa-para-voce')[0]).toMatchObject({ title: 'Maria pôs na sua lista', body: 'Comprar ração, à tarde.' });
  });

  test('o par apaga um item da sua lista', async () => {
    const { task: item } = await createTask(as(partner), { title: 'Lavar louça', kind: 'unica', belongsTo: me._id });
    await request(app).delete(`/api/task-items/${item._id}`).set(auth(partner)).expect(204);
    const [job] = await jobsOf('E.apagou-da-sua-lista');
    await fire(job);
    expect(sentOf('E.apagou-da-sua-lista')[0]).toMatchObject({ title: 'Maria tirou uma tarefa da sua lista', body: 'Lavar louça.' });
  });
});

describe('empurrão, os dois e reação (UC12)', () => {
  const day = () => todayKeyInTimezone();
  let leitura;
  beforeEach(async () => {
    leitura = await Habit.create({ name: 'Leitura', type: 'casal', createdBy: partner._id, team: 'principal' });
  });

  test('o par marca: empurrão; você marca antes do envio: some', async () => {
    await checkinHabit(as(partner), { habit: leitura._id, day: day() });
    const [job] = await jobsOf('E.empurrao');
    expect(job).toBeTruthy();
    await checkinHabit(as(me), { habit: leitura._id, day: day() });
    await fire(job);
    expect(sentOf('E.empurrao')).toHaveLength(0);
  });

  test('a segunda pessoa completa: "vocês dois" para quem fez primeiro', async () => {
    await checkinHabit(as(partner), { habit: leitura._id, day: day() });
    await checkinHabit(as(me), { habit: leitura._id, day: day() });
    const [job] = await jobsOf('E.os-dois', partner);
    await fire(job);
    expect(sentOf('E.os-dois')[0]).toMatchObject({ to: String(partner._id), title: 'Vocês dois fizeram Leitura hoje' });
  });

  test('o empurrão diz quem e qual hábito', async () => {
    await checkinHabit(as(partner), { habit: leitura._id, day: day() });
    await fire((await jobsOf('E.empurrao'))[0]);
    expect(sentOf('E.empurrao')[0]).toMatchObject({ title: 'Maria já fez Leitura hoje', body: 'Falta você.', soundGroup: 'casal' });
  });

  test('reação ao seu check-in; reação removida antes do envio some', async () => {
    const { checkin } = await checkinHabit(as(me), { habit: leitura._id, day: day() });
    await request(app).post(`/api/habit-checkins/${checkin._id}/reactions`).set(auth(partner)).send({ emoji: '🔥' }).expect(200);
    const [job] = await jobsOf('E.reacao');
    await fire(job);
    expect(sentOf('E.reacao')[0]).toMatchObject({ title: 'Maria reagiu 🔥 ao seu Leitura' });

    deliverSpy.mockClear();
    await request(app).post(`/api/habit-checkins/${checkin._id}/reactions`).set(auth(partner)).send({ emoji: '❤️' }).expect(200);
    await request(app).delete(`/api/habit-checkins/${checkin._id}/reactions`).set(auth(partner)).expect(200);
    const pending = (await jobsOf('E.reacao', me, 2)).find((j) => j.status === 'pending');
    await fire(pending);
    expect(sentOf('E.reacao')).toHaveLength(0);
  });
});

describe('humor do par (UC12, missão 15)', () => {
  const post = (u, body) => request(app).post('/api/emotion-entries').set(auth(u)).send({ day: todayKeyInTimezone(), period: 'tarde', intensity: 3, ...body });

  test('o aviso diz a emoção e o motivo, nunca a nota', async () => {
    const { body: entry } = await post(partner, { emotion: 'cansado', reasons: ['trabalho'], note: 'segredo' }).expect(201);
    const [job] = await jobsOf('E.humor');
    await fire(job);
    const [sent] = sentOf('E.humor');
    expect(sent).toMatchObject({ title: 'Humor da Maria nesta tarde', body: '😴 Cansado · trabalho', soundGroup: 'casal' });
    expect(JSON.stringify(sent)).not.toContain('segredo');
    expect(entry._id).toBeTruthy();
  });

  test('o toque no aviso de humor abre o registro na tela de Emoções (UC6, emocoes-popup)', async () => {
    const { body: entry } = await post(partner, { emotion: 'cansado' }).expect(201);
    const [job] = await jobsOf('E.humor');
    await fire(job);
    expect(sentOf('E.humor')[0]).toMatchObject({ link: `/app/emocoes?item=${entry._id}` });
  });

  test('registro de madrugada é aceito e não gera aviso ao par (UC7, emocoes-popup)', async () => {
    const { body: entry } = await post(partner, { emotion: 'cansado', period: 'madrugada' }).expect(201);
    expect(entry.period).toBe('madrugada');
    await request(app).put(`/api/emotion-entries/${entry._id}`).set(auth(partner)).send({ emotion: 'feliz' }).expect(200);
    expect(await NotificationJob.countDocuments({ type: 'E.humor' })).toBe(0);
  });

  test('trocar a emoção troca o aviso (mesma etiqueta); apagar cancela', async () => {
    const { body: entry } = await post(partner, { emotion: 'cansado' }).expect(201);
    await request(app).put(`/api/emotion-entries/${entry._id}`).set(auth(partner)).send({ emotion: 'feliz' }).expect(200);
    const jobs = await jobsOf('E.humor', me, 2);
    expect(jobs).toHaveLength(2);
    expect(new Set(jobs.map((j) => j.tag)).size).toBe(1);
    await fire(jobs[1]);
    const sent = sentOf('E.humor');
    expect(sent).toHaveLength(1);
    expect(sent[0].body).toBe('😊 Feliz');

    await request(app).delete(`/api/emotion-entries/${entry._id}`).set(auth(partner)).expect(204);
    const { body: other } = await post(partner, { emotion: 'triste' }).expect(201);
    await EmotionEntry.deleteOne({ _id: other._id });
    deliverSpy.mockClear();
    await fire((await jobsOf('E.humor', me, 3)).find((j) => j.status === 'pending'));
    expect(sentOf('E.humor')).toHaveLength(0);
  });

  test('a ideia de apoio no seu registro chega para você', async () => {
    const { body: entry } = await post(me, { emotion: 'triste' }).expect(201);
    await request(app).put(`/api/emotion-entries/${entry._id}`).set(auth(partner)).send({ helpText: 'Que tal uma caminhada?' }).expect(200);
    const [job] = await jobsOf('E.apoio');
    await fire(job);
    expect(sentOf('E.apoio')[0]).toMatchObject({ title: 'Maria deixou uma ideia para o seu dia', body: 'Que tal uma caminhada?' });
  });
});
