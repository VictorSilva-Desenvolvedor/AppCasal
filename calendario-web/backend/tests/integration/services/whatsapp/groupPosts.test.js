// resumo-no-grupo: a rodada das mensagens automáticas ao grupo (UC1, UC4,
// UC6, UC7, UC9, UC10, UC12, UC13, UC14, UC17), com a Evolution de mentira.
const db = require('../../../helpers/db');
const fakeEvolution = require('../../../helpers/fakeEvolution');
const { fixDayClock, releaseClock } = require('../../../helpers/dayClock');
const User = require('../../../../src/models/User');
const Event = require('../../../../src/models/Event');
const TaskItem = require('../../../../src/models/TaskItem');
const FinanceEntry = require('../../../../src/models/FinanceEntry');
const Settings = require('../../../../src/models/Settings');
const GroupPost = require('../../../../src/models/GroupPost');
const WhatsappLink = require('../../../../src/models/WhatsappLink');
const NotificationJob = require('../../../../src/models/NotificationJob');
const weekly = require('../../../../src/services/notify/sources/weekly');
const { runRound } = require('../../../../src/services/whatsapp/groupPosts/round');
const { MARK, resetCounters } = require('../../../../src/services/whatsapp/sendToGroup');

const GROUP = '120363000000000001@g.us';
// Quinta, 24/12/2026, em São Paulo (UTC-3).
const at = (hhmm, day = '2026-12-24') => new Date(`${day}T${hhmm}:00.000-03:00`);

let evo;
let victor;
let maria;

async function round(hhmm, day) {
  const now = at(hhmm, day);
  fixDayClock(now.toISOString());
  await runRound({ now, pauseMs: 0 });
}

const event = (fields) =>
  Event.create({ title: 'Dentista', date: new Date('2026-12-24T00:00:00.000Z'), time: '15:00', creator: victor._id, team: 'principal', ...fields });

const task = (user, title, fields = {}) => TaskItem.create({ title, kind: 'diaria', belongsTo: user._id, createdBy: user._id, team: 'principal', ...fields });

const bill = (fields = {}) =>
  FinanceEntry.create({
    type: 'despesa',
    description: 'Luz',
    amount: 180,
    date: new Date('2026-12-24T12:00:00.000Z'),
    paidBy: victor._id,
    creator: victor._id,
    team: 'principal',
    ...fields,
  });

beforeAll(async () => {
  await db.connect();
  await GroupPost.init();
});

beforeEach(async () => {
  fixDayClock(at('06:00').toISOString());
  evo = fakeEvolution.install();
  evo.instance = { name: 'appcasal' };
  evo.setState('open');
  resetCounters();
  victor = await User.create({ name: 'Victor', password: 'x', team: 'principal' });
  maria = await User.create({ name: 'Maria', password: 'x', team: 'principal' });
  await WhatsappLink.create({
    team: 'principal',
    owner: victor._id,
    state: 'connected',
    lastSignalAt: new Date(),
    groupJid: GROUP,
    groupName: 'Nós dois',
    groupSince: new Date('2026-12-01T00:00:00.000Z'),
    groupPosts: { enabled: true, morningTime: '07:00' },
    members: [
      { user: victor._id, role: 'owner', jids: ['5511999990000@s.whatsapp.net'] },
      { user: maria._id, role: 'partner', jids: ['111@lid'] },
    ],
  });
});

afterEach(async () => {
  jest.restoreAllMocks();
  fakeEvolution.uninstall();
  releaseClock();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

describe('UC1 e UC9: o resumo da manhã sai uma vez', () => {
  test('com compromisso: uma mensagem só, com marca e prefixo, mesmo com várias rodadas', async () => {
    await event();
    await round('07:10');
    await round('07:11');
    await round('08:00');
    expect(evo.sent).toHaveLength(1);
    expect(evo.sent[0].number).toBe(GROUP);
    expect(evo.sent[0].text.startsWith(`${MARK}🤖 `)).toBe(true);
    expect(evo.sent[0].text).toContain('• 15h Dentista');
    const posts = await GroupPost.find({ subject: 'manha' });
    expect(posts).toHaveLength(1);
    expect(posts[0]).toMatchObject({ state: 'sent', day: '2026-12-24', messageId: evo.sent[0].id });
  });

  test('antes da hora (com a variação de até 6 minutos), nada sai', async () => {
    await event();
    await round('06:59');
    expect(evo.sent).toHaveLength(0);
    expect(await GroupPost.countDocuments()).toBe(0);
  });

  test('compromisso só de uma pessoa fica de fora', async () => {
    await event({ title: 'Terapia', time: '10:00', onlyFor: maria._id });
    await event();
    await round('07:10');
    expect(evo.sent[0].text).not.toContain('Terapia');
  });

  test('a chave única segura duas rodadas ao mesmo tempo', async () => {
    await event();
    const now = at('07:10');
    fixDayClock(now.toISOString());
    await Promise.all([runRound({ now, pauseMs: 0 }), runRound({ now, pauseMs: 0 })]);
    expect(evo.sent).toHaveLength(1);
  });
});

describe('UC11: o push de cada um não depende do grupo', () => {
  test('com o resumo no grupo ligado e enviado, o H.manha das duas pessoas continua na fila', async () => {
    await event();
    await task(maria, 'Lixo');
    fixDayClock(at('00:10').toISOString());
    await require('../../../../src/services/notify/queue').planDayForAll({ dayKey: '2026-12-24', now: at('00:10') });
    await round('07:10');
    const jobs = await NotificationJob.find({ type: 'H.manha' }).select('user').lean();
    expect(jobs.map((j) => String(j.user)).sort()).toEqual([String(victor._id), String(maria._id)].sort());
    expect(evo.sent).toHaveLength(1);
  });
});

describe('UC4: dia vazio', () => {
  test('sem compromisso e sem conta, o grupo não recebe nada', async () => {
    await round('07:10');
    await round('09:00');
    expect(evo.sent).toHaveLength(0);
    expect(evo.polls).toHaveLength(0);
    expect(await GroupPost.countDocuments({ state: 'sent' })).toBe(0);
  });
});

describe('UC7: validade', () => {
  test('o WhatsApp volta às 11h: o resumo da manhã não sai atrasado', async () => {
    await event();
    await WhatsappLink.updateOne({}, { outageStartedAt: at('06:50') });
    await round('07:10');
    expect(evo.sent).toHaveLength(0);
    await WhatsappLink.updateOne({}, { outageStartedAt: null });
    await round('11:00');
    expect(evo.sent).toHaveLength(0);
    expect(await GroupPost.findOne({ subject: 'manha' })).toMatchObject({ state: 'expired' });
  });
});

describe('UC10: sem sinal, "só app" ou desligado', () => {
  test.each([
    ['só app', { appOnlyForced: true }],
    ['sem sinal', { outageStartedAt: new Date('2026-12-24T09:00:00.000Z') }],
    ['desligado no cartão', { 'groupPosts.enabled': false }],
    ['desconectado', { state: 'disconnected' }],
  ])('%s: nada sai e nada fica acumulado', async (_label, change) => {
    await event();
    await WhatsappLink.updateOne({}, { $set: change });
    await round('07:10');
    expect(evo.sent).toHaveLength(0);
    expect(await GroupPost.countDocuments({ state: { $in: ['sending', 'sent'] } })).toBe(0);
  });
});

describe('UC6: teto do dia e silêncio', () => {
  test('passou de 5 no dia: a cobrança é descartada, não adiada', async () => {
    await bill();
    for (let i = 0; i < 5; i += 1) {
      await GroupPost.create({ team: 'principal', subject: 'tarefas', day: '2026-12-24', key: `x${i}`, state: 'sent', sentAt: at('07:10') });
    }
    await round('18:05');
    expect(evo.sent).toHaveLength(0);
    expect(await GroupPost.findOne({ subject: 'cobranca' })).toMatchObject({ state: 'skipped' });
  });

  test('às 22h30 nada automático sai', async () => {
    await bill();
    await round('22:30');
    expect(evo.sent).toHaveLength(0);
  });
});

describe('UC12: cobrança das 18h', () => {
  test('conta de hoje aberta: sai uma vez, com valor', async () => {
    await bill();
    await round('07:10'); // o resumo da manhã leva a conta
    await round('18:05');
    await round('18:30');
    const charges = evo.sent.filter((m) => m.text.includes('Ainda em aberto hoje'));
    expect(charges).toHaveLength(1);
    expect(charges[0].text).toContain('Luz (R$ 180,00)');
  });

  test('paga entre a manhã e as 18h: não sai', async () => {
    const luz = await bill();
    await round('07:10');
    await FinanceEntry.updateOne({ _id: luz._id }, { paidAmount: 180 });
    await round('18:05');
    expect(evo.sent.filter((m) => m.text.includes('Ainda em aberto'))).toHaveLength(0);
  });

  test('alguém esconde valores: sai sem valor', async () => {
    await bill();
    await Settings.create({ user: maria._id, hideFinanceValues: true });
    await round('18:05');
    expect(evo.sent[0].text).not.toContain('R$');
  });
});

describe('UC13: resumo da semana', () => {
  test('domingo às 19h, uma vez, sem a linha de humor', async () => {
    const spy = jest.spyOn(weekly, 'weeklyLines').mockResolvedValue(['Resumo da semana (21/12 a 27/12)', 'Maria: 3 de 4 hábitos, 2 tarefas.']);
    await round('19:05', '2026-12-27');
    await round('19:40', '2026-12-27');
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ team: 'principal', dayKey: '2026-12-27', withEmotions: false }));
    const weeklyMsgs = evo.sent.filter((m) => m.text.includes('Resumo da semana'));
    expect(weeklyMsgs).toHaveLength(1);
  });

  test('em outro dia da semana, não sai', async () => {
    const spy = jest.spyOn(weekly, 'weeklyLines').mockResolvedValue(['Resumo da semana', 'x']);
    await round('19:05');
    expect(spy).not.toHaveBeenCalled();
  });
});

describe('UC14: falhas seguidas abrem o disjuntor', () => {
  test('a terceira falha seguida liga "só app" e avisa o dono uma vez', async () => {
    await bill();
    for (const [i, subject] of [['1', 'semanal'], ['2', 'manha']]) {
      await GroupPost.create({ team: 'principal', subject, day: `2026-12-2${i}`, key: `f${i}`, state: 'failed', sentAt: at('07:10', `2026-12-2${i}`) });
    }
    evo.failNext(500, { match: 'sendText' });
    await round('18:05');
    expect(await GroupPost.findOne({ subject: 'cobranca' })).toMatchObject({ state: 'failed' });
    const link = await WhatsappLink.findOne();
    expect(link.appOnlyForced).toBe(true);
    expect(await NotificationJob.countDocuments({ type: 'G.robo-pausado', user: victor._id })).toBe(1);
  });

  test('uma falha só não abre o disjuntor', async () => {
    await bill();
    evo.failNext(500, { match: 'sendText' });
    await round('18:05');
    expect((await WhatsappLink.findOne()).appOnlyForced).toBe(false);
  });
});

describe('UC17: enquete de tarefas do dia', () => {
  test('uma por pessoa com tarefa aberta, logo depois do resumo, cada opção ligada à tarefa', async () => {
    await event();
    const lixo = await task(maria, 'Lixo');
    const louca = await task(maria, 'Louça');
    await task(maria, 'Feita', { completed: true, completedAt: new Date() });
    await task(maria, 'Semanal', { kind: 'semanal' });
    await round('07:10');
    await round('07:30');
    expect(evo.sent).toHaveLength(1);
    expect(evo.polls).toHaveLength(1); // Victor não tem tarefa
    expect(evo.polls[0]).toMatchObject({ number: GROUP, values: ['Lixo', 'Louça'], selectableCount: 0 });
    expect(evo.polls[0].name).toBe(`${MARK}🤖 Tarefas de hoje: Maria`);
    const post = await GroupPost.findOne({ subject: 'tarefas', person: maria._id }).lean();
    expect(post).toMatchObject({ state: 'sent', messageId: evo.polls[0].id });
    expect(String(post.person)).toBe(String(maria._id));
    expect(post.options.map((o) => [o.name, String(o.task)])).toEqual([
      ['Lixo', String(lixo._id)],
      ['Louça', String(louca._id)],
    ]);
    const link = await WhatsappLink.findOne();
    expect(link.sentIds).toContain(evo.polls[0].id);
  });

  test('sai mesmo em dia sem compromisso; acima de 10 tarefas, corta', async () => {
    for (let i = 1; i <= 12; i += 1) await task(victor, `Tarefa ${i}`, { order: i });
    await round('07:10');
    expect(evo.sent).toHaveLength(0);
    expect(evo.polls).toHaveLength(1);
    expect(evo.polls[0].values).toHaveLength(10);
    expect(evo.polls[0].name).toContain('(+2 no app)');
  });

  test('conta no teto do dia e respeita "grupo ativo?"', async () => {
    await task(maria, 'Lixo');
    await WhatsappLink.updateOne({}, { appOnlyForced: true });
    await round('07:10');
    expect(evo.polls).toHaveLength(0);
    await WhatsappLink.updateOne({}, { appOnlyForced: false });
    for (let i = 0; i < 5; i += 1) {
      await GroupPost.create({ team: 'principal', subject: 'semanal', day: '2026-12-24', key: `y${i}`, state: 'sent', sentAt: at('07:00') });
    }
    await round('07:20');
    expect(evo.polls).toHaveLength(0);
    expect(await GroupPost.findOne({ subject: 'tarefas', person: maria._id }).lean()).toMatchObject({ state: 'skipped' });
  });
});
