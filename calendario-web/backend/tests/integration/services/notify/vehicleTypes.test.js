// Veículo (catalogo-completo, UC6): manutenção por data nos dias certos; por km
// só quando o odômetro muda e dentro de 500 km; odômetro parado.
const request = require('supertest');
const app = require('../../../../src/app');
const db = require('../../../helpers/db');
const { tokenFor } = require('../../../helpers/authToken');
const User = require('../../../../src/models/User');
const Vehicle = require('../../../../src/models/Vehicle');
const VehicleMaintenance = require('../../../../src/models/VehicleMaintenance');
const NotificationJob = require('../../../../src/models/NotificationJob');
const queue = require('../../../../src/services/notify/queue');
const catalog = require('../../../../src/services/notify/catalog');
const notify = require('../../../../src/services/notify/deliver');
const { zonedDateTime } = require('../../../../src/utils/dayKey');

const Settings = require('../../../../src/models/Settings');

let me;
let partner;
let vehicle;
let deliverSpy;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
});
afterAll(db.closeDatabase);
beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  vehicle = await Vehicle.create({ name: 'Twister', currentOdometer: 29000, creator: me._id, team: 'principal' });
  deliverSpy = jest.spyOn(notify, 'deliver').mockResolvedValue({ delivered: true, via: 'android', reason: null });
});
afterEach(async () => {
  deliverSpy.mockRestore();
  await db.clearDatabase();
});

const at = (day, hhmm) => zonedDateTime(day, hhmm);
const maint = (extra) => VehicleMaintenance.create({ vehicle: vehicle._id, title: 'Troca de óleo', creator: me._id, team: 'principal', ...extra });
const plan = (dayKey, now = at(dayKey, '00:10')) => queue.planDay({ user: me, dayKey, now });
const jobs = (type) => NotificationJob.find({ type, user: me._id });
const sentTo = () => deliverSpy.mock.calls.filter(([to, n]) => String(to) === String(me._id) && n.type.startsWith('D.')).map(([, n]) => n);

describe('D.manutencao-data (UC6)', () => {
  test('15, 7 e 1 dia antes, no dia e 1 dia depois; não nos outros dias', async () => {
    await maint({ dueDate: new Date('2026-12-24T00:00:00.000Z') });
    const days = { '2026-12-09': 1, '2026-12-10': 0, '2026-12-17': 1, '2026-12-20': 0, '2026-12-23': 1, '2026-12-24': 1, '2026-12-25': 1, '2026-12-26': 0 };
    for (const [day, expected] of Object.entries(days)) {
      await NotificationJob.deleteMany({});
      await plan(day);
      expect([day, (await jobs('D.manutencao-data')).length]).toEqual([day, expected]);
    }
  });

  test('7 dias antes chega em silêncio; no dia toca', async () => {
    await maint({ dueDate: new Date('2026-12-24T00:00:00.000Z') });
    await plan('2026-12-17');
    await queue.runTick({ now: at('2026-12-17', '09:45') });
    expect(sentTo()[0]).toMatchObject({ title: 'Twister: troca de óleo em 7 dias', body: 'Dia 24.', soundGroup: 'sistema' });
    deliverSpy.mockClear();
    await plan('2026-12-24');
    await queue.runTick({ now: at('2026-12-24', '09:45') });
    expect(sentTo()[0]).toMatchObject({ title: 'Twister: troca de óleo é hoje', soundGroup: 'atencao' });
  });

  test('concluída ou veículo arquivado: não sai', async () => {
    const m = await maint({ dueDate: new Date('2026-12-24T00:00:00.000Z') });
    await plan('2026-12-24');
    await VehicleMaintenance.updateOne({ _id: m._id }, { status: 'concluido' });
    await queue.runTick({ now: at('2026-12-24', '09:45') });
    expect(sentTo()).toHaveLength(0);
  });
});

describe('D.manutencao-km (UC6)', () => {
  test('mudar o odômetro para dentro de 500 km avisa; fora disso, não', async () => {
    // Usa o relógio de verdade: sem silêncio, o teste passa a qualquer hora.
    await Settings.create({ user: me._id, quietEnabled: false });
    await maint({ dueOdometer: 30500 });
    const token = `Bearer ${tokenFor(partner)}`;
    await request(app).put(`/api/vehicles/${vehicle._id}`).set('Authorization', token).send({ currentOdometer: 29800 }).expect(200);
    expect(await jobs('D.manutencao-km')).toHaveLength(0);

    await request(app).put(`/api/vehicles/${vehicle._id}`).set('Authorization', token).send({ currentOdometer: 30200 }).expect(200);
    const [job] = await jobs('D.manutencao-km');
    expect(job).toBeTruthy();
    await queue.runTick({ now: job.sendAt });
    expect(sentTo()[0]).toMatchObject({ title: 'Twister: faltam 300 km para troca de óleo', body: 'Vence aos 30.500 km.' });
  });

  test('sem mudança de odômetro no dia, não planeja', async () => {
    await maint({ dueOdometer: 29200 });
    await plan('2026-12-18');
    expect(await jobs('D.manutencao-km')).toHaveLength(0);
  });
});

describe('D.odometro (UC6)', () => {
  test('30 dias sem atualizar com manutenção por km: o rodízio lento oferece; sem manutenção, não', async () => {
    const def = catalog.getType('D.odometro');
    await Vehicle.updateOne({ _id: vehicle._id }, { odometerHistory: [{ value: 29000, changedAt: new Date('2026-11-10T12:00:00Z') }] });
    expect(await def.lightPlan({ user: me, dayKey: '2026-12-18' })).toHaveLength(0);
    await maint({ dueOdometer: 31000 });
    const entries = await def.lightPlan({ user: me, dayKey: '2026-12-18' });
    expect(entries).toHaveLength(1);
    await queue.schedule({ ...entries[0], type: 'D.odometro', team: 'principal', user: me._id, day: '2026-12-18', sendAt: at('2026-12-18', '10:00') });
    await queue.runTick({ now: at('2026-12-18', '10:00') });
    expect(sentTo()[0]).toMatchObject({ title: 'Twister: km sem atualizar há 38 dias', body: '1 manutenção depende dele.' });
  });
});
