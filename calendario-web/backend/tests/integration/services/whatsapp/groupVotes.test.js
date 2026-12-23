// resumo-no-grupo: o voto na enquete de tarefas marca e desmarca (UC18), pela
// porta dos avisos, com a Evolution de mentira.
const request = require('supertest');
const app = require('../../../../src/app');
const db = require('../../../helpers/db');
const fakeEvolution = require('../../../helpers/fakeEvolution');
const { fixDayClock, releaseClock } = require('../../../helpers/dayClock');
const User = require('../../../../src/models/User');
const TaskItem = require('../../../../src/models/TaskItem');
const GroupPost = require('../../../../src/models/GroupPost');
const WhatsappLink = require('../../../../src/models/WhatsappLink');
const BotMessage = require('../../../../src/models/BotMessage');
const inbox = require('../../../../src/services/whatsapp/inbox');
const groupInbox = require('../../../../src/services/whatsapp/groupInbox');
const { resetCounters } = require('../../../../src/services/whatsapp/sendToGroup');

const GROUP = '120363000000000001@g.us';
const VICTOR_JID = '5511999990000@s.whatsapp.net';
const MARIA_LID = '111@lid';
const MARIA_PN = '5511988887777@s.whatsapp.net';
const NOW = '2026-12-24T13:00:00.000Z'; // quinta, 10h em São Paulo
const SECRET = { 'x-appcasal-secret': 'segredo-dos-avisos' };
const POLL_ID = 'POLLMARIA';

let evo;
let victor;
let maria;
let lixo;
let louca;
let seq = 0;

// O aviso de voto como a Evolution 2.3.8 manda depois de abrir o voto:
// `selectedOptions` com os nomes. `selected: null` imita o voto que ela não
// conseguiu abrir (enquete fora do banco dela): fica o conteúdo cifrado.
function vote(selected, { from = 'maria', pollId = POLL_ID } = {}) {
  seq += 1;
  const key = { remoteJid: GROUP, id: `V${seq}`, fromMe: from === 'victor' };
  if (from === 'maria') Object.assign(key, { participant: MARIA_LID, participantAlt: MARIA_PN });
  else if (from !== 'victor') key.participant = from;
  const voteBody = selected === null ? { encPayload: { type: 'Buffer', data: [1, 2] }, encIv: { type: 'Buffer', data: [3] } } : { selectedOptions: selected };
  return {
    event: 'messages.upsert',
    instance: 'appcasal',
    data: {
      key,
      pushName: 'x',
      messageType: 'pollUpdateMessage',
      message: { pollUpdateMessage: { pollCreationMessageKey: { remoteJid: GROUP, fromMe: true, id: pollId }, vote: voteBody } },
      messageTimestamp: Math.floor(Date.now() / 1000),
    },
  };
}

async function post(body) {
  const res = await request(app).post('/api/bot/whatsapp').set(SECRET).send(body);
  expect(res.status).toBe(200);
  await groupInbox.idle('principal');
}

const fresh = (t) => TaskItem.findById(t._id);

async function poll(fields = {}) {
  return GroupPost.create({
    team: 'principal',
    subject: 'tarefas',
    day: '2026-12-24',
    person: maria._id,
    key: `principal:tarefas:2026-12-24:${maria._id}:${fields.messageId || POLL_ID}`,
    state: 'sent',
    sentAt: new Date('2026-12-24T10:05:00.000Z'),
    messageId: POLL_ID,
    options: [
      { name: 'Lixo', task: lixo._id },
      { name: 'Louça', task: louca._id },
    ],
    votes: [],
    marked: [],
    ...fields,
  });
}

beforeAll(async () => {
  await db.connect();
  await GroupPost.init();
  await BotMessage.init();
});

beforeEach(async () => {
  fixDayClock(NOW);
  evo = fakeEvolution.install();
  evo.instance = { name: 'appcasal' };
  evo.setState('open');
  inbox.resetMemo();
  resetCounters();
  groupInbox.reset();
  groupInbox.start();
  victor = await User.create({ name: 'Victor', password: 'x', team: 'principal' });
  maria = await User.create({ name: 'Maria', password: 'x', team: 'principal' });
  lixo = await TaskItem.create({ title: 'Lixo', kind: 'diaria', belongsTo: maria._id, createdBy: maria._id, team: 'principal' });
  louca = await TaskItem.create({ title: 'Louça', kind: 'diaria', belongsTo: maria._id, createdBy: maria._id, team: 'principal' });
  await WhatsappLink.create({
    team: 'principal',
    owner: victor._id,
    state: 'connected',
    lastSignalAt: new Date(),
    groupJid: GROUP,
    groupName: 'Nós dois',
    groupSince: new Date('2026-12-01T00:00:00.000Z'),
    members: [
      { user: victor._id, role: 'owner', jids: [VICTOR_JID] },
      { user: maria._id, role: 'partner', jids: [MARIA_LID, MARIA_PN] },
    ],
  });
  await poll();
});

afterEach(async () => {
  inbox.offGroupMessage();
  fakeEvolution.uninstall();
  releaseClock();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

const silent = () => {
  expect(evo.sent).toHaveLength(0);
  expect(evo.reactions).toHaveLength(0);
  expect(evo.polls).toHaveLength(0);
};

describe('UC18: votar marca a tarefa', () => {
  test('o voto de Maria marca a tarefa em nome dela, uma vez, sem mensagem', async () => {
    await post(vote(['Lixo']));
    const t = await fresh(lixo);
    expect(t.completed).toBe(true);
    expect(String(t.completedBy)).toBe(String(maria._id));
    expect((await fresh(louca)).completed).toBe(false);
    const p = await GroupPost.findOne({ messageId: POLL_ID });
    expect(p.marked.map((m) => [String(m.task), String(m.by)])).toEqual([[String(lixo._id), String(maria._id)]]);
    expect(p.votes.map((v) => [String(v.user), v.options])).toEqual([[String(maria._id), ['Lixo']]]);
    expect(await BotMessage.countDocuments()).toBe(0);
    silent();
  });

  test('o mesmo voto entregue duas vezes não muda nada', async () => {
    await post(vote(['Lixo']));
    const first = (await fresh(lixo)).completedAt;
    await post(vote(['Lixo']));
    expect((await fresh(lixo)).completedAt).toEqual(first);
    expect((await GroupPost.findOne()).marked).toHaveLength(1);
  });

  test('o dono do número vota do celular (enviada por mim): marca em nome dele', async () => {
    await post(vote(['Louça'], { from: 'victor' }));
    const t = await fresh(louca);
    expect(t.completed).toBe(true);
    expect(String(t.completedBy)).toBe(String(victor._id));
  });

  test('a opção "Ainda nenhuma" não marca nada', async () => {
    await GroupPost.updateOne({}, { options: [{ name: 'Lixo', task: lixo._id }, { name: 'Ainda nenhuma', task: null }] });
    await post(vote(['Ainda nenhuma']));
    expect((await fresh(lixo)).completed).toBe(false);
  });
});

describe('UC18: tirar o voto desmarca', () => {
  test('trocar o voto: o que saiu é desmarcado, o que entrou é marcado', async () => {
    await post(vote(['Lixo']));
    await post(vote(['Louça']));
    expect((await fresh(lixo)).completed).toBe(false);
    expect((await fresh(louca)).completed).toBe(true);
  });

  test('lista vazia: desmarca o que a enquete marcou', async () => {
    await post(vote(['Lixo', 'Louça']));
    await post(vote([]));
    expect((await fresh(lixo)).completed).toBe(false);
    expect((await fresh(louca)).completed).toBe(false);
    expect((await GroupPost.findOne()).marked).toHaveLength(0);
  });

  test('o outro ainda escolhe a opção: não desmarca', async () => {
    await post(vote(['Lixo']));
    await post(vote(['Lixo'], { from: 'victor' }));
    await post(vote([]));
    expect((await fresh(lixo)).completed).toBe(true);
    await post(vote([], { from: 'victor' }));
    expect((await fresh(lixo)).completed).toBe(false);
  });

  test('tarefa concluída pelo app: o voto não muda nada e tirar o voto não desmarca', async () => {
    await TaskItem.updateOne({ _id: lixo._id }, { completed: true, completedAt: new Date(), completedBy: maria._id });
    await post(vote(['Lixo']));
    await post(vote([]));
    expect((await fresh(lixo)).completed).toBe(true);
    expect((await GroupPost.findOne()).marked).toHaveLength(0);
    silent();
  });
});

describe('UC18: votos que não fazem nada', () => {
  test('voto de quem não está no cadastro', async () => {
    await post(vote(['Lixo'], { from: '999@lid' }));
    expect((await fresh(lixo)).completed).toBe(false);
  });

  test('voto em enquete de outro dia', async () => {
    await GroupPost.updateOne({}, { day: '2026-12-23' });
    await post(vote(['Lixo']));
    expect((await fresh(lixo)).completed).toBe(false);
  });

  test('voto que a Evolution não conseguiu abrir', async () => {
    await post(vote(['Lixo']));
    await post(vote(null));
    expect((await fresh(lixo)).completed).toBe(true);
  });

  test('voto numa enquete que não é do robô', async () => {
    await post(vote(['Lixo'], { pollId: 'OUTRA' }));
    expect((await fresh(lixo)).completed).toBe(false);
  });

  test('grupo em "só app": voto ignorado', async () => {
    await WhatsappLink.updateOne({}, { appOnlyForced: true });
    await post(vote(['Lixo']));
    expect((await fresh(lixo)).completed).toBe(false);
  });
});

describe('enquete de consulta (consultas-do-robo, 23/12/2026)', () => {
  const Habit = require('../../../../src/models/Habit');
  const HabitCheckin = require('../../../../src/models/HabitCheckin');
  let leitura;

  beforeEach(async () => {
    await GroupPost.deleteMany({});
    leitura = await Habit.create({ name: 'Leitura', type: 'casal', createdBy: maria._id, team: 'principal' });
    await poll({
      subject: 'consulta',
      key: 'principal:consulta:msg1:0',
      options: [
        { name: 'Lixo', task: lixo._id },
        { name: 'Leitura', habit: leitura._id },
      ],
    });
  });

  test('o voto marca a tarefa e faz o check-in do hábito de quem perguntou', async () => {
    await post(vote(['Lixo', 'Leitura']));
    expect((await fresh(lixo)).completed).toBe(true);
    expect(await HabitCheckin.countDocuments({ habit: leitura._id, user: maria._id, day: '2026-12-24' })).toBe(1);
    silent();
  });

  test('tirar o voto desfaz o que a enquete marcou', async () => {
    await post(vote(['Lixo', 'Leitura']));
    await post(vote([]));
    expect((await fresh(lixo)).completed).toBe(false);
    expect(await HabitCheckin.countDocuments({ habit: leitura._id })).toBe(0);
  });

  test('o voto do par no hábito de quem perguntou não marca nada para ele', async () => {
    await post(vote(['Leitura'], { from: 'victor' }));
    expect(await HabitCheckin.countDocuments({ habit: leitura._id })).toBe(0);
  });
});
