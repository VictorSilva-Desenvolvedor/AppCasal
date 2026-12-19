// Planejador do dia (catalogo-completo, UC19): conta da manhã, piso e teto,
// fontes leves na ordem, corte de baixo para cima e nunca repetir fato.
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const NotificationJob = require('../../../../src/models/NotificationJob');
const NotifyDayPlan = require('../../../../src/models/NotifyDayPlan');
const catalog = require('../../../../src/services/notify/catalog');
const planner = require('../../../../src/services/notify/planner');
const { zonedDateTime } = require('../../../../src/utils/dayKey');

const DAY = '2026-12-17';
const sp = (hhmm, day = DAY) => zonedDateTime(day, hhmm);
const MIN = 60 * 1000;

let me;
let lightEntries;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
  // Tipos de teste, um por nível do dia parado e um de lazer.
  const base = { soundGroup: 'sistema', validityMs: 60 * MIN, build: () => ({ title: 't', body: 'b' }) };
  catalog.defineType({ ...base, code: 'G.tl-facts', family: 'G', priority: 50, light: 'facts', lightPlan: async () => lightEntries.facts });
  catalog.defineType({ ...base, code: 'G.tl-slow', family: 'G', priority: 60, light: 'slow', factRepeatDays: 7, lightPlan: async () => lightEntries.slow });
  catalog.defineType({ ...base, code: 'F.tl-lazer', family: 'F', priority: 70 });
});
afterAll(async () => {
  ['G.tl-facts', 'G.tl-slow', 'F.tl-lazer'].forEach(catalog.removeType);
  await db.closeDatabase();
});
beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  lightEntries = { facts: [], slow: [] };
});
afterEach(db.clearDatabase);

let seq = 0;
// Avisos já na fila para hoje (hora certa), espalhados das 9h às 21h.
async function seed(n, { type = 'G.teste', status = 'pending', day = DAY, priority = 90 } = {}) {
  for (let i = 0; i < n; i++) {
    const sendAt = new Date(sp('09:00', day).getTime() + i * 20 * MIN);
    await NotificationJob.create({
      team: 'principal', user: me._id, type, day, sendAt, expiresAt: new Date(sendAt.getTime() + 10 * MIN),
      key: `seed-${seq++}`, priority, status, sentAt: status === 'sent' ? sendAt : null,
    });
  }
}
const entry = (id) => ({ key: `light-${id}`, itemType: 'Habit', itemId: id });

test('a conta soma a fila do dia e a previsão de reação (6 sem histórico)', async () => {
  await seed(10);
  expect(await planner.countDay({ user: me, dayKey: DAY, now: sp('06:45') })).toBe(16);
});

test('abaixo do piso: liga as fontes leves na ordem e para no piso', async () => {
  await seed(15); // 15 + 6 = 21
  const ids = [1, 2, 3, 4, 5].map(() => new (require('mongoose').Types.ObjectId)());
  lightEntries.facts = ids.map(entry);
  lightEntries.slow = [entry(new (require('mongoose').Types.ObjectId)())];

  const plan = await planner.balanceDay({ user: me, dayKey: DAY, now: sp('06:45') });
  // 21 + desagrupar (2) = 23; "como você está" nas três faixas = 26; 2 do tipo de fatos = 28.
  expect(plan.ungroup).toBe(true);
  expect(plan.added).toEqual(['ungroup', 'G.como-esta', 'G.como-esta', 'G.como-esta', 'G.tl-facts', 'G.tl-facts']);
  expect(plan.forecast).toBe(28);
  expect(plan.belowFloor).toBe(false);
  expect(await NotificationJob.countDocuments({ type: 'G.tl-facts' })).toBe(2);
  expect(await NotificationJob.countDocuments({ type: 'G.tl-slow' })).toBe(0);
  // Sem hora própria: vai para o maior intervalo sem aviso, dentro do dia.
  const placed = await NotificationJob.find({ type: 'G.tl-facts' });
  for (const job of placed) {
    expect(job.sendAt.getTime()).toBeGreaterThanOrEqual(sp('08:00').getTime());
    expect(job.sendAt.getTime()).toBeLessThanOrEqual(sp('21:30').getTime());
  }
  // Rodar de novo não duplica nem soma.
  const again = await planner.balanceDay({ user: me, dayKey: DAY, now: sp('06:45') });
  expect(again.forecast).toBe(28);
  expect(await NotificationJob.countDocuments({ type: 'G.tl-facts' })).toBe(2);
});

test('fatos acabam antes do piso: o dia fica abaixo e isso é registrado', async () => {
  await seed(5);
  const plan = await planner.balanceDay({ user: me, dayKey: DAY, now: sp('06:45') });
  expect(plan.belowFloor).toBe(true);
  expect(plan.forecast).toBeLessThan(planner.FLOOR);
  expect(await NotifyDayPlan.countDocuments({ user: me._id, day: DAY })).toBe(1);
});

test('rodízio lento não repete o mesmo item em menos de 7 dias', async () => {
  await seed(18); // 24 + 2 = 26; sem fatos do dia além do "como está"
  const repeated = new (require('mongoose').Types.ObjectId)();
  await NotificationJob.create({
    team: 'principal', user: me._id, type: 'G.tl-slow', itemType: 'Habit', itemId: repeated, day: '2026-12-14',
    sendAt: sp('10:00', '2026-12-14'), expiresAt: sp('11:00', '2026-12-14'), key: 'slow-old', priority: 60, status: 'sent', sentAt: sp('10:00', '2026-12-14'),
  });
  // Com o "como está" já registrado nas três faixas, só sobra o lento.
  const EmotionEntry = require('../../../../src/models/EmotionEntry');
  for (const period of ['manha', 'tarde', 'noite']) {
    await EmotionEntry.collection.insertOne({ user: me._id, team: 'principal', day: DAY, period, emotion: 'feliz', intensity: 3 });
  }
  lightEntries.slow = [entry(repeated), entry(new (require('mongoose').Types.ObjectId)())];
  const plan = await planner.balanceDay({ user: me, dayKey: DAY, now: sp('06:45') });
  const slow = await NotificationJob.find({ type: 'G.tl-slow', status: 'pending' });
  // Um fato por vez, e não o que saiu há 3 dias.
  expect(slow).toHaveLength(1);
  expect(String(slow[0].itemId)).not.toBe(String(repeated));
  expect(plan.added).toContain('G.tl-slow');
});

test('acima do teto: corta lazer primeiro, de baixo para cima', async () => {
  await seed(33); // 33 + 6 = 39
  await seed(3, { type: 'F.tl-lazer', priority: 70 }); // 42
  const plan = await planner.balanceDay({ user: me, dayKey: DAY, now: sp('06:45') });
  expect(plan.forecast).toBe(planner.CEILING);
  expect(await NotificationJob.countDocuments({ type: 'F.tl-lazer', status: 'canceled', reason: 'ceiling' })).toBe(2);
  expect(plan.cut).toEqual(['F.tl-lazer', 'F.tl-lazer']);
  expect(plan.ungroup).toBe(false);
});

test('recontagem às 17h: o que já saiu conta, e só entra aviso leve para depois de agora', async () => {
  await seed(10, { status: 'sent' });
  await seed(5);
  lightEntries.facts = [{ ...entry(new (require('mongoose').Types.ObjectId)()), sendAt: sp('10:00') }];
  const plan = await planner.balanceDay({ user: me, dayKey: DAY, now: sp('17:00') });
  // A previsão de reação cai com o resto do dia; nada leve com hora já passada.
  expect(await NotificationJob.countDocuments({ type: 'G.tl-facts' })).toBe(0);
  const como = await NotificationJob.find({ type: 'G.como-esta' });
  expect(como.map((j) => j.basis.period)).toEqual(['noite']);
  expect(plan.countedAt.toISOString()).toBe(sp('17:00').toISOString());
});

test('acima do teto mesmo com cortes: o agrupado do parceiro junta em 1 hora', async () => {
  const partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  await seed(40);
  const plan = await planner.balanceDay({ user: me, dayKey: DAY, now: sp('06:45') });
  expect(plan.cut).toEqual(['E.parceiro-fez']);

  const { partnerDid } = require('../../../../src/services/notify/partnerActivity');
  const now = sp('10:00');
  await partnerDid({ actorId: partner._id, kind: 'expense', name: 'Mercado' }, { now });
  const [job] = await NotificationJob.find({ type: 'E.parceiro-fez', user: me._id });
  expect(job.sendAt.getTime() - now.getTime()).toBe(60 * MIN);
});
