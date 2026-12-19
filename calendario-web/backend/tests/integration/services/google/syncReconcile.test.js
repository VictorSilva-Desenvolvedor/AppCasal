const User = require('../../../../src/models/User');
const Event = require('../../../../src/models/Event');
const GoogleLink = require('../../../../src/models/GoogleLink');
const GoogleEventLink = require('../../../../src/models/GoogleEventLink');
const db = require('../../../helpers/db');
const fakeGoogle = require('../../../helpers/fakeGoogle');
const { fixDayClock, releaseClock } = require('../../../helpers/dayClock');
const auth = require('../../../../src/services/google/auth');
const sync = require('../../../../src/services/google/sync');

// A conferência por pessoa (UC10, UC14, UC15): o que mudou desde o último
// envio, para a agenda de quem.
let google;
let victor;
let clara;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  fixDayClock(); // 18/12/2026, meio-dia em São Paulo
  google = fakeGoogle.install();
  victor = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  clara = await User.create({ name: 'Clara', password: 'senha123', team: 'principal' });
  google.addAccount({ code: 'cod-victor', email: 'victor@gmail.com', sub: 'sub-victor' });
  google.addAccount({ code: 'cod-clara', email: 'clara@gmail.com', sub: 'sub-clara' });
  await auth.exchangeCode({ code: 'cod-victor', userId: victor._id, team: 'principal' });
});

afterEach(async () => {
  fakeGoogle.uninstall();
  releaseClock();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

const day = (key) => new Date(`${key}T00:00:00.000Z`);
const mkEvent = (fields = {}) => Event.create({ title: 'Dentista', date: day('2026-12-24'), time: '15:00', creator: victor._id, team: 'principal', ...fields });
const pendingOf = async (user) =>
  (await GoogleEventLink.find({ user: user._id, pending: { $ne: null } }).lean()).map((l) => [String(l.event), l.pending]).sort();

async function connectClara() {
  await auth.exchangeCode({ code: 'cod-clara', userId: clara._id, team: 'principal' });
}

async function markAllSent() {
  // Simula o envio: o conteúdo atual passa a ser o enviado.
  const links = await GoogleEventLink.find({ pending: 'upsert' });
  for (const link of links) {
    const event = await Event.findById(link.event);
    await GoogleEventLink.updateOne({ _id: link._id }, { pending: null, sentHash: sync.hashFor(event) });
  }
}

test('UC14: só um conectado: só a agenda dele recebe', async () => {
  const e = await mkEvent();
  await sync.reconcileTeam('principal');
  expect(await pendingOf(victor)).toEqual([[String(e._id), 'upsert']]);
  expect(await pendingOf(clara)).toEqual([]);
});

test('UC14: o dos dois vai para as duas agendas; o de onlyFor, só para a do dono', async () => {
  await connectClara();
  const both = await mkEvent();
  const mine = await mkEvent({ title: 'Festa da mãe', onlyFor: clara._id });
  await sync.reconcileTeam('principal');
  expect(await pendingOf(victor)).toEqual([[String(both._id), 'upsert']]);
  expect(await pendingOf(clara)).toEqual([[String(both._id), 'upsert'], [String(mine._id), 'upsert']].sort());
});

test('UC10: compromisso de outro espaço de casal nunca entra', async () => {
  await mkEvent({ team: 'teste' });
  await sync.reconcileTeam('principal');
  expect(await GoogleEventLink.countDocuments()).toBe(0);
});

test('UC14: acha o alterado, o apagado e o dia pulado, e não reenvia o que não mudou', async () => {
  const same = await mkEvent({ title: 'Igual' });
  const changed = await mkEvent({ title: 'Muda' });
  const gone = await mkEvent({ title: 'Some' });
  const series = await mkEvent({ title: 'Psicólogo', date: day('2026-12-23'), recurring: true, recurrenceRule: { frequency: 'weekly' } });
  await sync.reconcileTeam('principal');
  await markAllSent();

  await Event.updateOne({ _id: changed._id }, { time: '16:00' });
  await Event.deleteOne({ _id: gone._id });
  await Event.updateOne({ _id: series._id }, { skippedDates: ['2026-12-30'] });
  await sync.reconcileTeam('principal');

  expect(await pendingOf(victor)).toEqual(
    [[String(changed._id), 'upsert'], [String(gone._id), 'delete'], [String(series._id), 'upsert']].sort()
  );
  expect((await GoogleEventLink.findOne({ event: same._id })).pending).toBeNull();
});

test('UC14: mudar "de quem é" tira o evento da agenda de quem deixou de receber', async () => {
  await connectClara();
  const e = await mkEvent();
  await sync.reconcileTeam('principal');
  await markAllSent();
  await Event.updateOne({ _id: e._id }, { onlyFor: clara._id });
  await sync.reconcileTeam('principal');
  expect(await pendingOf(victor)).toEqual([[String(e._id), 'delete']]);
  expect(await pendingOf(clara)).toEqual([]);
});

test('apagado antes de ser enviado: some da fila sem pedir nada ao Google', async () => {
  const e = await mkEvent();
  await sync.reconcileTeam('principal');
  await Event.deleteOne({ _id: e._id });
  await sync.reconcileTeam('principal');
  expect(await GoogleEventLink.countDocuments()).toBe(0);
});

test('UC15: compromisso único já passado não vai; série que continua vai; série que acabou, não', async () => {
  const past = await mkEvent({ title: 'Passado', date: day('2026-12-10') });
  const today = await mkEvent({ title: 'Hoje', date: day('2026-12-18') });
  const birthday = await mkEvent({ title: 'Aniversário', date: day('1990-05-14'), time: '', recurring: true, recurrenceRule: { frequency: 'yearly' } });
  const ended = await mkEvent({ title: 'Acabou', date: day('2026-11-01'), recurring: true, recurrenceRule: { frequency: 'daily', endDate: day('2026-11-20') } });
  await sync.reconcileTeam('principal');
  const ids = (await pendingOf(victor)).map(([id]) => id);
  expect(ids).toEqual(expect.arrayContaining([String(today._id), String(birthday._id)]));
  expect(ids).not.toContain(String(past._id));
  expect(ids).not.toContain(String(ended._id));
});

test('o que já foi enviado e ficou no passado continua acompanhado (corrigir o de ontem corrige lá)', async () => {
  const e = await mkEvent({ date: day('2026-12-19') });
  await sync.reconcileTeam('principal');
  await markAllSent();
  await Event.updateOne({ _id: e._id }, { date: day('2026-12-17') });
  await sync.reconcileTeam('principal');
  expect(await pendingOf(victor)).toEqual([[String(e._id), 'upsert']]);
});

test('"só este dia" e "este e os próximos" (vários compromissos) são tratados cada um por si', async () => {
  const series = await mkEvent({ title: 'Psicólogo', date: day('2026-12-23'), recurring: true, recurrenceRule: { frequency: 'weekly' } });
  await sync.reconcileTeam('principal');
  await markAllSent();
  // Só este dia: a série ganha um dia pulado e nasce um avulso ligado a ela.
  await Event.updateOne({ _id: series._id }, { skippedDates: ['2026-12-30'] });
  const single = await mkEvent({ title: 'Psicólogo', date: day('2026-12-30'), time: '17:00', seriesOf: series._id });
  // Este e os próximos: a série termina e nasce uma nova.
  await Event.updateOne({ _id: series._id }, { 'recurrenceRule.endDate': day('2027-01-05') });
  const next = await mkEvent({ title: 'Psicólogo', date: day('2027-01-13'), recurring: true, recurrenceRule: { frequency: 'weekly' }, seriesOf: series._id });
  await sync.reconcileTeam('principal');
  expect(await pendingOf(victor)).toEqual([[String(series._id), 'upsert'], [String(single._id), 'upsert'], [String(next._id), 'upsert']].sort());
});

test('desconectado não recebe nada; quem precisa reconectar acumula o que espera', async () => {
  await connectClara();
  await GoogleLink.updateOne({ user: victor._id }, { status: 'disconnected' });
  await GoogleLink.updateOne({ user: clara._id }, { status: 'needs-reconnect' });
  const e = await mkEvent();
  await sync.reconcileTeam('principal');
  expect(await pendingOf(victor)).toEqual([]);
  expect(await pendingOf(clara)).toEqual([[String(e._id), 'upsert']]);
});
