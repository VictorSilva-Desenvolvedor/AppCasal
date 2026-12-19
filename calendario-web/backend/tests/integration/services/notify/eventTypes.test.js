// Avisos de compromisso, família A (avisos-essenciais, UC1-UC4, UC11, UC14).
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const Event = require('../../../../src/models/Event');
const Settings = require('../../../../src/models/Settings');
const NotificationJob = require('../../../../src/models/NotificationJob');
const queue = require('../../../../src/services/notify/queue');
const catalog = require('../../../../src/services/notify/catalog');
const notify = require('../../../../src/services/notify/deliver');
const { zonedDateTime } = require('../../../../src/utils/dayKey');

const DAY = '2026-12-17'; // quinta
const sp = (hhmm, day = DAY) => zonedDateTime(day, hhmm);
const MORNING = sp('00:10');

let me;
let partner;
let deliverSpy;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
});
afterAll(db.closeDatabase);

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  deliverSpy = jest.spyOn(notify, 'deliver').mockResolvedValue({ delivered: true, via: 'android', reason: null });
});
afterEach(async () => {
  deliverSpy.mockRestore();
  await db.clearDatabase();
});

const event = (extra = {}) =>
  Event.create({
    title: 'Dentista',
    date: new Date(`${DAY}T00:00:00Z`),
    time: '15:00',
    creator: me._id,
    team: 'principal',
    reminderOffsets: [10, 5, 3, 1],
    ...extra,
  });
const jobsOf = (type, user = me) => NotificationJob.find({ type, user: user._id }).sort({ sendAt: 1 });
const plan = (user = me, dayKey = DAY, now = MORNING) => queue.planDay({ user, dayKey, now });

describe('hora marcada (UC1)', () => {
  test('compromisso com hora planeja 1h, 15 min e na hora, todos de hora marcada e com a mesma etiqueta', async () => {
    const e = await event();
    await plan();
    const [h1] = await jobsOf('A.1h');
    const [m15] = await jobsOf('A.15min');
    const [now] = await jobsOf('A.na-hora');
    expect(h1.sendAt.toISOString()).toBe(sp('14:00').toISOString());
    expect(h1.expiresAt.toISOString()).toBe(sp('14:40').toISOString());
    expect(m15.sendAt.toISOString()).toBe(sp('14:45').toISOString());
    expect(m15.expiresAt.toISOString()).toBe(sp('15:00').toISOString());
    expect(now.sendAt.toISOString()).toBe(sp('15:00').toISOString());
    expect(now.expiresAt.toISOString()).toBe(sp('15:15').toISOString());
    expect(new Set([h1.tag, m15.tag, now.tag])).toEqual(new Set([`A:${e._id}:${DAY}`]));
    for (const code of ['A.1h', 'A.15min', 'A.na-hora']) expect(catalog.getType(code).timed).toBe(true);
    // A.rotina-1h (habito-tarefa) é o "em 1 hora" da rotina: também de hora marcada.
    expect(catalog.listTypes().filter((t) => t.timed).map((t) => t.code).sort()).toEqual(['A.15min', 'A.1h', 'A.na-hora', 'A.rotina-1h']);
    expect(h1.link).toBe(`/app/calendario?item=${e._id}&dia=${DAY}`);
  });

  test('compromisso sem hora não planeja nenhum dos três', async () => {
    await event({ time: '' });
    await plan();
    expect(await NotificationJob.countDocuments({ type: { $in: ['A.1h', 'A.15min', 'A.na-hora'] } })).toBe(0);
  });

  test('compromisso à 0h30 de amanhã tem o "em 1 hora" hoje às 23h30', async () => {
    await event({ date: new Date('2026-12-18T00:00:00Z'), time: '00:30' });
    await plan();
    const [h1] = await jobsOf('A.1h');
    expect(h1.sendAt.toISOString()).toBe(sp('23:30').toISOString());
    expect(await jobsOf('A.15min')).toHaveLength(0); // sai amanhã, no planejamento de amanhã
  });
});

describe('textos de hora marcada (UC14)', () => {
  test('em 1 hora, em 15 minutos, é agora; o da hora toca no silêncio', async () => {
    await event({ time: '23:00' });
    await plan();
    await queue.runTick({ now: sp('22:00') });
    await queue.runTick({ now: sp('22:45') });
    await queue.runTick({ now: sp('23:00') });
    const sent = deliverSpy.mock.calls.map(([, n]) => [n.title, n.body]);
    expect(sent).toEqual([
      // O título traz a hora (texto-por-ia); a segunda linha é a variação do dia.
      ['Dentista às 23h, em 1 hora', 'Dá tempo de se preparar.'],
      ['Dentista às 23h, em 15 minutos', 'Hora de ir se ajeitando.'],
      ['Dentista às 23h: é agora', 'Começa agora.'],
    ]);
    expect(deliverSpy.mock.calls[0][1].soundGroup).toBe('atencao');
  });
});

describe('quem recebe (UC11)', () => {
  test('os dois recebem; compromisso só de uma pessoa avisa só ela; quem silenciou não recebe', async () => {
    await event();
    await event({ title: 'Festa da mãe', onlyFor: partner._id });
    await Settings.create({ user: me._id, remindersMuted: true });
    await plan(me);
    await plan(partner);
    expect(await NotificationJob.countDocuments({ type: 'A.1h', user: partner._id })).toBe(2);
    // Quem desligou a família Compromissos nem tem o aviso criado
    // (ajustes-de-avisos: a pergunta "pode receber?" vale ao planejar).
    expect(await NotificationJob.countDocuments({ type: 'A.1h', user: me._id })).toBe(0);

    await queue.runTick({ now: sp('14:00') });
    const to = deliverSpy.mock.calls.map(([user]) => String(user));
    expect(to).not.toContain(String(me._id));
  });
});

describe('véspera e contagem (UC2, UC3)', () => {
  test('véspera às 19h do dia anterior, valendo até 21h30; antecedência de 1 dia é véspera, não contagem', async () => {
    await event({ date: new Date('2026-12-18T00:00:00Z') });
    await plan();
    const [eve] = await jobsOf('A.vespera');
    expect(eve.sendAt.toISOString()).toBe(sp('19:00').toISOString());
    expect(eve.expiresAt.toISOString()).toBe(sp('21:30').toISOString());
    expect(await jobsOf('A.contagem')).toHaveLength(0);
  });

  test('contagem às 9h30 nos dias de antecedência maiores que 1, valendo até 20h', async () => {
    await event({ date: new Date('2026-12-20T00:00:00Z') }); // a 3 dias
    await event({ title: 'Viagem', date: new Date('2026-12-21T00:00:00Z') }); // a 4 dias: nada
    await plan();
    const jobs = await jobsOf('A.contagem');
    expect(jobs).toHaveLength(1);
    expect(jobs[0].sendAt.toISOString()).toBe(sp('09:30').toISOString());
    expect(jobs[0].expiresAt.toISOString()).toBe(sp('20:00').toISOString());

    await queue.runTick({ now: sp('09:30') });
    expect(deliverSpy.mock.calls[0][1]).toMatchObject({ title: 'Faltam 3 dias: Dentista', body: 'Marcado para domingo, 20/12.', soundGroup: 'sistema' });
  });

  test('a conta de dias é pelo dia de São Paulo: depois de amanhã está a 2 dias', async () => {
    await event({ date: new Date('2026-12-19T00:00:00Z'), reminderOffsets: [2] });
    await plan(me, DAY, sp('08:00'));
    const jobs = await jobsOf('A.contagem');
    expect(jobs.map((j) => j.day)).toEqual([DAY]);
  });

  test('textos da véspera, com e sem hora', async () => {
    await event({ date: new Date('2026-12-18T00:00:00Z') });
    await event({ title: 'Folga', time: '', date: new Date('2026-12-18T00:00:00Z') });
    await plan();
    await queue.runTick({ now: sp('19:00') });
    await queue.runTick({ now: sp('19:10') });
    const sent = deliverSpy.mock.calls.map(([, n]) => [n.title, n.body]).sort();
    expect(sent).toEqual([
      ['Amanhã: Dentista às 15h', 'Fica para sexta-feira, 18/12.'],
      ['Amanhã: Folga', 'Vale o dia inteiro.'],
    ]);
  });

  test('compromisso que repete por semana tem só o "em 1 hora"', async () => {
    await event({ date: new Date('2026-12-03T00:00:00Z'), recurrenceRule: { frequency: 'weekly', daysOfWeek: [4] } });
    await plan(me, '2026-12-16', sp('00:10', '2026-12-16')); // véspera de uma quinta
    await plan();
    const types = (await NotificationJob.find({ user: me._id, type: /^A\./ })).map((j) => j.type).sort();
    expect(types).toEqual(['A.1h']);
  });

  test('compromisso que repete por ano tem véspera e contagem na próxima data', async () => {
    await event({ title: 'Aniversário da Ana', time: '', date: new Date('1990-12-20T00:00:00Z'), recurrenceRule: { frequency: 'yearly' } });
    await plan(me, '2026-12-17');
    await plan(me, '2026-12-19', sp('00:10', '2026-12-19'));
    expect((await jobsOf('A.contagem')).map((j) => j.day)).toEqual(['2026-12-17']);
    expect((await jobsOf('A.vespera')).map((j) => j.day)).toEqual(['2026-12-19']);
  });
});

describe('mudanças (UC4)', () => {
  test('hora mudou: os avisos antigos são cancelados e os novos criados; nada sai na hora antiga', async () => {
    const e = await event();
    await plan();
    await Event.updateOne({ _id: e._id }, { time: '17:00' });
    await queue.itemChanged({ team: 'principal', itemType: 'Event', itemId: e._id, change: 'updated', now: MORNING });
    const pending = await NotificationJob.find({ type: 'A.1h', user: me._id, status: 'pending' });
    expect(pending.map((j) => j.sendAt.toISOString())).toEqual([sp('16:00').toISOString()]);
    await queue.runTick({ now: sp('14:00') });
    expect(deliverSpy).not.toHaveBeenCalled();
  });

  test('hora mudou sem avisar a fila: a releitura cancela o aviso antigo', async () => {
    const e = await event();
    await plan();
    await Event.updateOne({ _id: e._id }, { time: '17:00' });
    await queue.runTick({ now: sp('14:00') });
    expect(deliverSpy).not.toHaveBeenCalled();
    const [old] = await jobsOf('A.1h');
    expect(old.reason).toBe('changed');
  });

  test('compromisso apagado: tudo cancelado', async () => {
    const e = await event();
    await plan();
    await Event.deleteOne({ _id: e._id });
    await queue.itemChanged({ team: 'principal', itemType: 'Event', itemId: e._id, change: 'deleted', now: MORNING });
    expect(await NotificationJob.countDocuments({ itemId: e._id, status: 'pending' })).toBe(0);
  });

  test('virou "só da Maria": o Victor deixa de receber', async () => {
    const e = await event();
    await plan();
    await Event.updateOne({ _id: e._id }, { onlyFor: partner._id });
    await queue.runTick({ now: sp('14:00') });
    expect(deliverSpy).not.toHaveBeenCalled();
  });

  test('criado a 30 minutos da hora: só o de 15 minutos e o da hora existem', async () => {
    await event();
    await plan(me, DAY, sp('14:30'));
    // O "foi?" (A.foi, habito-tarefa) sai depois da hora e não entra nesta conta.
    const types = (await NotificationJob.find({ user: me._id, type: /^A\./ })).map((j) => j.type).filter((t) => t !== 'A.foi').sort();
    expect(types).toEqual(['A.15min', 'A.na-hora']);
  });

  test('planejar duas vezes não duplica (UC13)', async () => {
    await event();
    await plan();
    await plan();
    expect(await NotificationJob.countDocuments({ user: me._id, type: /^A\./, $nor: [{ type: 'A.foi' }] })).toBe(3);
  });
});
