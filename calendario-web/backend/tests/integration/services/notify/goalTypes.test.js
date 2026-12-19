// Metas e reembolsos (catalogo-completo, UC7).
const request = require('supertest');
const app = require('../../../../src/app');
const db = require('../../../helpers/db');
const { fixDayClock, releaseClock } = require('../../../helpers/dayClock');
const { tokenFor } = require('../../../helpers/authToken');
const User = require('../../../../src/models/User');
const FinanceGoal = require('../../../../src/models/FinanceGoal');
const Reimbursement = require('../../../../src/models/Reimbursement');
const NotificationJob = require('../../../../src/models/NotificationJob');
const queue = require('../../../../src/services/notify/queue');
const notify = require('../../../../src/services/notify/deliver');
const { zonedDateTime, todayKeyInTimezone } = require('../../../../src/utils/dayKey');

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

const auth = (u) => ({ Authorization: `Bearer ${tokenFor(u)}` });
const jobs = (type, user = me) => NotificationJob.find({ type, user: user._id });
const sentOf = (type) => deliverSpy.mock.calls.filter(([, n]) => n.type === type);
// Uma rodada solta um aviso por pessoa: roda três, a 6 minutos uma da outra.
const fire = async (job) => {
  for (let i = 0; i < 3; i++) await queue.runTick({ now: new Date(job.sendAt.getTime() + i * 6 * 60 * 1000) });
};

describe('D.meta-marco (UC7)', () => {
  test('cruzar 50% avisa uma vez; subir dentro do mesmo marco não repete', async () => {
    const { body: goal } = await request(app).post('/api/finance-goals').set(auth(partner)).send({ name: 'Viagem', targetAmount: 5000, currentAmount: 1000 }).expect(201);
    expect(await jobs('D.meta-marco')).toHaveLength(0);

    await request(app).put(`/api/finance-goals/${goal._id}`).set(auth(partner)).send({ currentAmount: 2500 }).expect(200);
    const [job] = await jobs('D.meta-marco');
    expect(job.basis).toEqual({ kind: 'percent', value: 50 });
    await fire(job);
    expect(sentOf('D.meta-marco')[0][1]).toMatchObject({ title: 'Viagem: metade do caminho', body: 'R$ 2.500,00 de R$ 5.000,00.' });

    await request(app).put(`/api/finance-goals/${goal._id}`).set(auth(partner)).send({ currentAmount: 2600 }).expect(200);
    expect((await jobs('D.meta-marco')).filter((j) => j.status === 'pending')).toHaveLength(0);
  });

  test('valor voltou abaixo do marco antes do envio: não sai', async () => {
    const { body: goal } = await request(app).post('/api/finance-goals').set(auth(me)).send({ name: 'Viagem', targetAmount: 1000, currentAmount: 0 }).expect(201);
    await request(app).put(`/api/finance-goals/${goal._id}`).set(auth(me)).send({ currentAmount: 800 }).expect(200);
    const [job] = (await jobs('D.meta-marco')).filter((j) => j.basis.value === 75);
    await FinanceGoal.updateOne({ _id: goal._id }, { currentAmount: 100 });
    await fire(job);
    expect(sentOf('D.meta-marco')).toHaveLength(0);
  });
});

describe('reembolsos (UC7)', () => {
  test('reembolso novo vai para quem deve; quitado vai para o outro', async () => {
    const { body: r } = await request(app)
      .post('/api/reimbursements')
      .set(auth(partner))
      .send({ owedBy: me._id, owedTo: partner._id, amount: 45, description: 'Divisão de "Mercado"' })
      .expect(201);
    expect(await jobs('D.reembolso-novo', partner)).toHaveLength(0);
    const [novo] = await jobs('D.reembolso-novo');
    await fire(novo);
    expect(sentOf('D.reembolso-novo')[0][1]).toMatchObject({ title: 'Você deve R$ 45,00 à Maria', body: 'Divisão de "Mercado".', soundGroup: 'casal' });

    await request(app).put(`/api/reimbursements/${r._id}/quitar`).set(auth(me)).expect(200);
    expect(await jobs('D.reembolso-quitado')).toHaveLength(0);
    const [quitado] = await jobs('D.reembolso-quitado', partner);
    await fire(quitado);
    expect(sentOf('D.reembolso-quitado')[0]).toEqual([partner._id, expect.objectContaining({ title: 'Victor quitou R$ 45,00' })]);
  });

  test('parado há 7 dias avisa quem deve, às 18h', async () => {
    const day = todayKeyInTimezone();
    const r = await Reimbursement.create({ owedBy: me._id, owedTo: partner._id, amount: 45, description: 'Pizza', creator: partner._id, team: 'principal' });
    await Reimbursement.collection.updateOne({ _id: r._id }, { $set: { createdAt: new Date(Date.now() - 7 * 24 * 3600 * 1000) } });
    await queue.planDay({ user: me, dayKey: day, now: zonedDateTime(day, '00:10') });
    const [job] = await jobs('D.reembolso-parado');
    expect(job.sendAt).toEqual(zonedDateTime(day, '18:00'));
    await fire(job);
    expect(sentOf('D.reembolso-parado')[0][1]).toMatchObject({ title: 'Reembolso aberto há 7 dias', body: 'R$ 45,00 à Maria.' });
  });

  test('acerto da sexta: saldo diferente de zero avisa; o mesmo saldo não repete na sexta seguinte', async () => {
    await Reimbursement.create({ owedBy: partner._id, owedTo: me._id, amount: 120, description: 'Luz', creator: me._id, team: 'principal' });
    for (const friday of ['2026-12-18', '2026-12-25']) {
      await queue.planDay({ user: me, dayKey: friday, now: zonedDateTime(friday, '00:10') });
      const [job] = (await jobs('D.acerto')).filter((j) => j.day === friday);
      await fire(job);
    }
    const sent = sentOf('D.acerto');
    expect(sent).toHaveLength(1);
    expect(sent[0][1]).toMatchObject({ title: 'Entre vocês: Maria te deve R$ 120,00', body: '1 reembolso em aberto.' });
  });
});
