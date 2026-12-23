// robo-no-grupo: as mensagens do grupo entram no motor (UC2 a UC17, UC21 a
// UC23), pela porta dos avisos, com a Evolution e a IA de mentira.
const request = require('supertest');
const app = require('../../../../src/app');
const db = require('../../../helpers/db');
const fakeEvolution = require('../../../helpers/fakeEvolution');
const { useFakeAi, aiReturns, aiSpy, action } = require('../../../helpers/fakeAi');
const { fixDayClock, releaseClock } = require('../../../helpers/dayClock');
const User = require('../../../../src/models/User');
const Event = require('../../../../src/models/Event');
const BotMessage = require('../../../../src/models/BotMessage');
const BotPending = require('../../../../src/models/BotPending');
const BotAction = require('../../../../src/models/BotAction');
const WhatsappLink = require('../../../../src/models/WhatsappLink');
const inbox = require('../../../../src/services/whatsapp/inbox');
const groupInbox = require('../../../../src/services/whatsapp/groupInbox');
const { MARK, resetCounters } = require('../../../../src/services/whatsapp/sendToGroup');

const GROUP = '120363000000000001@g.us';
const VICTOR_JID = '5511999990000@s.whatsapp.net';
const MARIA_LID = '111@lid';
const MARIA_PN = '5511988887777@s.whatsapp.net';
const NOW = '2026-12-18T15:00:00.000Z'; // sexta, 12h em São Paulo
const SECRET = { 'x-appcasal-secret': 'segredo-dos-avisos' };

let evo;
let victor;
let maria;
let seq = 0;

useFakeAi();

function nowSeconds(offsetMs = 0) {
  return Math.floor((Date.now() + offsetMs) / 1000);
}

// Uma mensagem de texto no grupo. `from`: 'victor' (enviada por mim),
// 'maria' ou um jid qualquer.
function textMsg(text, { from = 'maria', id, replyTo = null, sentOffsetMs = 0, extraKey = {} } = {}) {
  seq += 1;
  const key = { remoteJid: GROUP, id: id || `W${seq}`, fromMe: from === 'victor', ...extraKey };
  if (from === 'maria') Object.assign(key, { participant: MARIA_LID, participantAlt: MARIA_PN });
  else if (from !== 'victor') key.participant = from;
  return {
    event: 'messages.upsert',
    instance: 'appcasal',
    data: {
      key,
      pushName: 'x',
      message: { conversation: text },
      messageTimestamp: nowSeconds(sentOffsetMs),
      ...(replyTo ? { contextInfo: { stanzaId: replyTo } } : {}),
    },
  };
}

async function post(body) {
  const res = await request(app).post('/api/bot/whatsapp').set(SECRET).send(body);
  expect(res.status).toBe(200);
  await groupInbox.idle('principal');
  return body;
}

const dentist = () => aiReturns({ actions: [action('createEvent', { title: 'Dentista', date: '2026-12-24', time: '15:00', recurrence: 'none' })] });

beforeAll(async () => {
  await db.connect();
  await BotMessage.init();
  await BotPending.init();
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
  await WhatsappLink.create({
    team: 'principal',
    owner: victor._id,
    state: 'connected',
    lastSignalAt: new Date(),
    groupJid: GROUP,
    groupName: 'Nós dois',
    groupSince: new Date(Date.now() - 24 * 60 * 60 * 1000),
    members: [
      { user: victor._id, role: 'owner', jids: [VICTOR_JID] },
      { user: maria._id, role: 'partner', jids: [MARIA_LID, MARIA_PN] },
    ],
  });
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

describe('UC2: o robô não lê a si mesmo', () => {
  test('identificador guardado sozinho: descartado', async () => {
    await WhatsappLink.updateOne({ team: 'principal' }, { $set: { sentIds: ['ROBO9'] } });
    await post(textMsg('Dentista, qui 24/12 às 15h', { from: 'victor', id: 'ROBO9' }));
    expect(aiSpy()).not.toHaveBeenCalled();
    expect(await BotMessage.countDocuments()).toBe(0);
  });

  test('marca invisível sozinha: descartada', async () => {
    await post(textMsg(`${MARK}Dentista`, { from: 'victor' }));
    expect(aiSpy()).not.toHaveBeenCalled();
    expect(await BotMessage.countDocuments()).toBe(0);
  });

  test('prefixo 🤖 sozinho (sem a marca, com ou sem nome): descartado', async () => {
    await post(textMsg('🤖 Dentista, qui 24/12 às 15h', { from: 'victor' }));
    await post(textMsg('🤖 Sapo: Dentista', { from: 'victor' }));
    expect(aiSpy()).not.toHaveBeenCalled();
    expect(await BotMessage.countDocuments()).toBe(0);
  });

  test('UC23: trocar o nome não faz o robô ler a própria fala, nem a antiga nem a nova', async () => {
    dentist();
    await WhatsappLink.updateOne({ team: 'principal' }, { $set: { robotName: 'Sapo' } });
    await post(textMsg('dentista quinta 15h'));
    const line = evo.sent[0];
    expect(line.text.startsWith(`${MARK}🤖 Sapo: `)).toBe(true);
    await WhatsappLink.updateOne({ team: 'principal' }, { $set: { robotName: 'Rã' } });
    // A própria linha volta por outro aparelho, sem a marca e com outro id.
    await post(textMsg(line.text.replace(MARK, ''), { from: 'victor' }));
    await post(textMsg('🤖 Rã: oi', { from: 'victor' }));
    expect(aiSpy()).toHaveBeenCalledTimes(1);
    expect(await BotMessage.countDocuments({ source: 'whatsapp' })).toBe(1);
  });
});

describe('UC3: quem escreveu', () => {
  test('"enviada por mim" sem marca é do dono do número', async () => {
    dentist();
    await post(textMsg('dentista quinta 15h', { from: 'victor' }));
    const msg = await BotMessage.findOne({ source: 'whatsapp' });
    expect(String(msg.author)).toBe(String(victor._id));
  });

  test('participante cadastrado é o par, pelo identificador anônimo ou pelo número', async () => {
    dentist();
    await post(textMsg('dentista quinta 15h'));
    await post(textMsg('dentista quinta 15h', { from: MARIA_PN }));
    const msgs = await BotMessage.find({ source: 'whatsapp' });
    expect(msgs).toHaveLength(2);
    for (const m of msgs) expect(String(m.author)).toBe(String(maria._id));
  });

  test('desconhecido é ignorado sem gravar e sem registrar o texto', async () => {
    const spy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      await post(textMsg('texto de quem entrou depois', { from: '999@lid' }));
      expect(aiSpy()).not.toHaveBeenCalled();
      expect(await BotMessage.countDocuments()).toBe(0);
      expect(JSON.stringify(spy.mock.calls)).not.toContain('texto de quem entrou depois');
    } finally {
      spy.mockRestore();
    }
  });
});

describe('UC4 e UC5: entra no motor, uma vez e em ordem', () => {
  test('chega ao motor com origem, autor, texto e identificador; repetida grava uma vez', async () => {
    dentist();
    const body = textMsg('dentista quinta 15h', { id: 'WAX1' });
    await post(body);
    await post(body);
    expect(aiSpy()).toHaveBeenCalledTimes(1);
    const msg = await BotMessage.findOne();
    expect(msg).toMatchObject({ source: 'whatsapp', clientId: 'WAX1', text: 'dentista quinta 15h', outcome: 'done' });
    expect(await Event.countDocuments()).toBe(1);
    expect(evo.reactions).toHaveLength(1);
  });

  test('duas mensagens seguidas: a segunda só começa depois de a primeira terminar', async () => {
    const order = [];
    aiSpy().mockImplementation(async ({ message }) => {
      order.push(`começou ${message}`);
      // A primeira demora mais: sem a fila, a segunda terminaria antes.
      await new Promise((r) => setTimeout(r, message === 'primeira' ? 150 : 1));
      order.push(`terminou ${message}`);
      return require('../../../helpers/fakeAi').aiResult({ decision: 'ignore', actions: [] });
    });
    groupInbox.enqueueEvent({ team: 'principal', event: 'messages.upsert', data: textMsg('primeira').data, at: new Date() });
    groupInbox.enqueueEvent({ team: 'principal', event: 'messages.upsert', data: textMsg('segunda').data, at: new Date() });
    await groupInbox.idle('principal');
    expect(order).toEqual(['começou primeira', 'terminou primeira', 'começou segunda', 'terminou segunda']);
  });
});

describe('UC6 e UC7: hora de envio', () => {
  test('mensagem de antes do cadastro do grupo, ou com mais de 6 horas, é descartada sem gravar', async () => {
    await WhatsappLink.updateOne({ team: 'principal' }, { $set: { groupSince: new Date(Date.now() - 60 * 60 * 1000) } });
    await post(textMsg('dentista quinta 15h', { sentOffsetMs: -2 * 60 * 60 * 1000 }));
    await WhatsappLink.updateOne({ team: 'principal' }, { $set: { groupSince: new Date(Date.now() - 24 * 60 * 60 * 1000) } });
    await post(textMsg('dentista quinta 15h', { sentOffsetMs: -7 * 60 * 60 * 1000 }));
    expect(aiSpy()).not.toHaveBeenCalled();
    expect(await BotMessage.countDocuments()).toBe(0);
    expect(evo.reactions).toHaveLength(0);
  });

  test('"amanhã" escrito às 23h50 e entregue 00h10 conta a partir da hora em que foi escrito', async () => {
    releaseClock();
    fixDayClock('2026-12-19T03:10:00.000Z'); // 00h10 de sábado em São Paulo
    let seenNow = null;
    aiReturns(({ context }) => {
      seenNow = context.now;
      return { decision: 'ignore', actions: [] };
    });
    await post(textMsg('mercado amanhã', { sentOffsetMs: -20 * 60 * 1000 }));
    expect(seenNow).toBe('2026-12-18T23:50');
  });
});

describe('UC8 e UC9: a resposta no grupo', () => {
  test('fez: ✅ na mensagem original (com o autor) e uma linha curta com prefixo', async () => {
    dentist();
    await post(textMsg('dentista quinta 15h', { id: 'WD1' }));
    expect(evo.reactions).toEqual([{ key: { remoteJid: GROUP, id: 'WD1', fromMe: false, participant: MARIA_LID }, reaction: '✅' }]);
    expect(evo.sent.map((s) => s.text)).toEqual([`${MARK}🤖 Dentista, qui 24/12 às 15h`]);
    const msg = await BotMessage.findOne({ clientId: 'WD1' });
    expect(msg.groupReplyIds).toEqual([evo.sent[0].id]);
  });

  test('cinco ações: a linha diz "e mais 3"', async () => {
    aiReturns({
      actions: [1, 2, 3, 4, 5].map((d) => action('createEvent', { title: `Item ${d}`, date: `2026-12-2${d}`, time: '10:00', recurrence: 'none' })),
    });
    await post(textMsg('cinco coisas'));
    expect(evo.sent[0].text).toBe(`${MARK}🤖 Item 1, seg 21/12 às 10h; Item 2, ter 22/12 às 10h e mais 3`);
  });

  test('falta dado: uma pergunta citando a original, sem ✅', async () => {
    aiReturns({ decision: 'ask', actions: [], missing: ['dia'], question: 'Que dia é o dentista?' });
    await post(textMsg('marca o dentista', { id: 'WQ1' }));
    expect(evo.reactions).toHaveLength(0);
    expect(evo.sent).toHaveLength(1);
    const call = evo.calls.find((c) => c.path.includes('sendText'));
    expect(call.json.quoted).toEqual({
      key: { remoteJid: GROUP, id: 'WQ1', fromMe: false, participant: MARIA_LID },
      message: { conversation: 'marca o dentista' },
    });
    expect(await BotPending.countDocuments()).toBe(1);
  });

  test('nada entendido: nenhuma reação e nenhum texto', async () => {
    aiReturns({ decision: 'ignore', actions: [] });
    await post(textMsg('que horas você chega?'));
    expect(evo.reactions).toHaveLength(0);
    expect(evo.sent).toHaveLength(0);
    expect((await BotMessage.findOne()).outcome).toBe('not_understood');
  });

  test('erro numa mensagem que ele ia tratar: ❌', async () => {
    const { aiFails } = require('../../../helpers/fakeAi');
    aiFails(Object.assign(new Error('fora do ar'), { code: 'AI_TIMEOUT' }));
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await post(textMsg('dentista quinta 15h'));
    } finally {
      spy.mockRestore();
    }
    expect(evo.reactions.map((r) => r.reaction)).toEqual(['❌']);
    expect(evo.sent).toHaveLength(0);
  });
});

describe('UC10: responder citando a pergunta do robô', () => {
  const birthday = () =>
    aiReturns(({ message }) =>
      message === 'aniversário da Ana amanhã'
        ? { actions: [action('createEvent', { title: 'Aniversário da Ana', date: '2026-12-19', category: 'aniversario' })] }
        : { decision: 'ignore', actions: [] }
    );

  test('o par responde "sim" citando a pergunta: vale para aquela pergunta', async () => {
    birthday();
    await post(textMsg('aniversário da Ana amanhã', { from: 'victor', id: 'WB1' }));
    const question = evo.sent[0];
    expect(await BotPending.countDocuments()).toBe(1);

    await post(textMsg('sim', { id: 'WB2', replyTo: question.id }));
    const event = await Event.findOne({ title: 'Aniversário da Ana' });
    expect(event).not.toBeNull();
    expect(await BotPending.countDocuments()).toBe(0);
    const act = await BotAction.findOne({ itemId: event._id });
    expect(String(act.requestedBy)).toBe(String(victor._id));
    expect(String(act.confirmedBy)).toBe(String(maria._id));
    expect(evo.reactions.map((r) => [r.key.id, r.reaction])).toEqual([['WB2', '✅']]);
  });

  test('"sim" solto do par não vale para a pergunta do outro', async () => {
    birthday();
    await post(textMsg('aniversário da Ana amanhã', { from: 'victor' }));
    await post(textMsg('sim'));
    expect(await Event.countDocuments()).toBe(0);
    expect(await BotPending.countDocuments()).toBe(1);
    expect(evo.reactions).toHaveLength(0);
  });
});

describe('UC11: "desfaz" pelo grupo', () => {
  test('citando a linha do robô: desfaz aquela mensagem e confirma numa linha', async () => {
    dentist();
    await post(textMsg('dentista quinta 15h', { id: 'WU1' }));
    aiReturns({ actions: [action('createEvent', { title: 'Mercado', date: '2026-12-19', time: '10:00', recurrence: 'none' })] });
    await post(textMsg('mercado amanhã 10h', { id: 'WU2' }));
    const dentistLine = evo.sent[0];

    await post(textMsg('desfaz', { from: 'victor', id: 'WU3', replyTo: dentistLine.id }));
    expect(await Event.countDocuments({ title: 'Dentista' })).toBe(0);
    expect(await Event.countDocuments({ title: 'Mercado' })).toBe(1);
    expect(evo.sent.at(-1).text).toBe(`${MARK}🤖 Desfeito: Dentista, qui 24/12 às 15h`);
    expect(evo.reactions.at(-1)).toMatchObject({ key: { id: 'WU3' }, reaction: '✅' });
    expect(aiSpy()).toHaveBeenCalledTimes(2);
  });

  test('"desfaz" solto desfaz a última de quem escreveu, uma vez só mesmo repetido', async () => {
    dentist();
    await post(textMsg('dentista quinta 15h', { id: 'WS1' }));
    aiReturns({ actions: [action('createEvent', { title: 'Mercado', date: '2026-12-19', time: '10:00', recurrence: 'none' })] });
    await post(textMsg('mercado amanhã 10h', { id: 'WS2' }));
    const undoMsg = textMsg('Desfaz', { id: 'WS3' });
    await post(undoMsg);
    await post(undoMsg);
    expect(await Event.countDocuments({ title: 'Mercado' })).toBe(0);
    expect(await Event.countDocuments({ title: 'Dentista' })).toBe(1);
    expect(evo.sent.filter((s) => s.text.includes('Desfeito'))).toHaveLength(1);
  });

  test('"desfaz" sem nada para desfazer: fica quieto', async () => {
    await post(textMsg('desfaz'));
    expect(evo.sent).toHaveLength(0);
    expect(evo.reactions).toHaveLength(0);
  });
});

describe('UC12: mensagem editada', () => {
  const NotificationJob = require('../../../../src/models/NotificationJob');
  const edited = (id, text, type = 14) => ({
    event: 'messages.edited',
    instance: 'appcasal',
    data: { key: { remoteJid: GROUP, id, fromMe: false, participant: MARIA_LID }, type, editedMessage: text === null ? {} : { conversation: text } },
  });
  const updated = (id, text) => ({
    event: 'messages.update',
    instance: 'appcasal',
    data: { keyId: id, remoteJid: GROUP, fromMe: false, participant: MARIA_LID, status: 'SERVER_ACK', message: { editedMessage: { message: { conversation: text } } } },
  });
  const byText = () =>
    aiReturns(({ message }) => ({
      actions: [action('createEvent', { title: 'Dentista', date: message.includes('sexta') ? '2026-12-25' : '2026-12-24', time: '15:00', recurrence: 'none' })],
    }));

  test('texto novo e item intacto: desfaz e refaz; os dois avisos da mesma edição valem uma vez', async () => {
    byText();
    await post(textMsg('dentista quinta 15h', { id: 'WE1' }));
    await post(edited('WE1', 'dentista sexta 15h'));
    await post(updated('WE1', 'dentista sexta 15h'));
    const events = await Event.find({ title: 'Dentista' });
    expect(events).toHaveLength(1);
    expect(events[0].date.toISOString().slice(0, 10)).toBe('2026-12-25');
    expect(aiSpy()).toHaveBeenCalledTimes(2);
    expect((await BotMessage.findOne({ clientId: 'WE1' })).editedAt).not.toBeNull();
    const redo = await BotMessage.findOne({ clientId: /^WE1#/ });
    expect(redo).toMatchObject({ text: 'dentista sexta 15h', outcome: 'done' });
    expect(redo.editedAt).not.toBeNull();
    expect(evo.sent.at(-1).text).toBe(`${MARK}🤖 Dentista, sex 25/12 às 15h`);
  });

  test('item já mexido no app: fica como está e ganha "confira"', async () => {
    byText();
    await post(textMsg('dentista quinta 15h', { id: 'WE2' }));
    await Event.updateOne({ title: 'Dentista' }, { $set: { title: 'Dentista da Maria' } });
    await post(edited('WE2', 'dentista sexta 15h'));
    const events = await Event.find();
    expect(events).toHaveLength(1);
    expect(events[0].title).toBe('Dentista da Maria');
    expect((await BotAction.findOne()).needsReview).toBe(true);
    expect(aiSpy()).toHaveBeenCalledTimes(1);
  });

  test('edição sem texto legível: "confira" e aviso ao autor', async () => {
    byText();
    await post(textMsg('dentista quinta 15h', { id: 'WE3' }));
    await post(edited('WE3', null));
    expect(await Event.countDocuments()).toBe(1);
    expect((await BotAction.findOne()).needsReview).toBe(true);
    const job = await NotificationJob.findOne({ type: 'G.confira' });
    expect(String(job.user)).toBe(String(maria._id));
  });

  test('edição de uma pergunta em aberto: a pergunta é cancelada e o texto novo é tratado', async () => {
    aiReturns(({ message }) =>
      message === 'marca o dentista'
        ? { decision: 'ask', actions: [], missing: ['dia'], question: 'Que dia?' }
        : { actions: [action('createEvent', { title: 'Dentista', date: '2026-12-24', time: '15:00', recurrence: 'none' })] }
    );
    await post(textMsg('marca o dentista', { id: 'WE4' }));
    expect(await BotPending.countDocuments()).toBe(1);
    await post(edited('WE4', 'marca o dentista quinta 15h'));
    expect(await BotPending.countDocuments()).toBe(0);
    expect(await Event.countDocuments()).toBe(1);
  });
});

describe('UC13: mensagem apagada', () => {
  const deleted = (id) => ({ event: 'messages.delete', instance: 'appcasal', data: { remoteJid: GROUP, id, fromMe: false, participant: MARIA_LID, status: 'DELETED' } });

  test('nada é desfeito e a mensagem fica marcada', async () => {
    dentist();
    await post(textMsg('dentista quinta 15h', { id: 'WX1' }));
    await post(deleted('WX1'));
    expect(await Event.countDocuments()).toBe(1);
    expect((await BotMessage.findOne({ clientId: 'WX1' })).deletedInGroupAt).not.toBeNull();
    expect(evo.sent).toHaveLength(1);
  });

  test('a pergunta nascida dela é cancelada sem gravar o palpite', async () => {
    aiReturns({ actions: [action('createEvent', { title: 'Aniversário da Ana', date: '2026-12-19', category: 'aniversario' })] });
    await post(textMsg('aniversário da Ana amanhã', { id: 'WX2' }));
    expect(await BotPending.countDocuments()).toBe(1);
    await post(deleted('WX2'));
    expect(await BotPending.countDocuments()).toBe(0);
    expect(await Event.countDocuments()).toBe(0);
  });
});

describe('consultas-do-robo (UC9): consulta no grupo', () => {
  test('a resposta sai numa mensagem só, citando a pergunta, sem reação', async () => {
    await Event.create({ title: 'Cinema', date: new Date('2026-12-19T00:00:00Z'), time: '20:00', creator: victor._id, team: 'principal' });
    aiReturns({ actions: [action('query', { subject: 'events', range: 'tomorrow' })] });
    await post(textMsg('o que tem amanhã?', { id: 'WC1' }));
    expect(evo.reactions).toHaveLength(0);
    expect(evo.sent.map((s) => s.text)).toEqual([`${MARK}🤖 Amanhã (sáb 19/12):\n- Cinema, às 20h`]);
    const call = evo.calls.find((c) => c.path.includes('sendText'));
    expect(call.json.quoted.key.id).toBe('WC1');
    const msg = await BotMessage.findOne({ clientId: 'WC1' });
    expect(msg.outcome).toBe('answered');
    expect(msg.groupReplyIds).toEqual([evo.sent[0].id]);
  });

  test('compromisso "só da outra pessoa" não aparece; o de quem perguntou, sim', async () => {
    const day = new Date('2026-12-19T00:00:00Z');
    await Event.create({ title: 'Manicure', date: day, onlyFor: maria._id, creator: maria._id, team: 'principal' });
    await Event.create({ title: 'Barbeiro', date: day, onlyFor: victor._id, creator: victor._id, team: 'principal' });
    aiReturns({ actions: [action('query', { subject: 'events', range: 'tomorrow' })] });
    await post(textMsg('o que tem amanhã?', { from: 'victor' }));
    expect(evo.sent[0].text).toContain('Barbeiro');
    expect(evo.sent[0].text).not.toContain('Manicure');
  });

  test('"me dê as tarefas de hoje": responde com enquete marcável, não com texto', async () => {
    const TaskItem = require('../../../../src/models/TaskItem');
    const GroupPost = require('../../../../src/models/GroupPost');
    const lixo = await TaskItem.create({ team: 'principal', createdBy: maria._id, belongsTo: maria._id, kind: 'diaria', period: 'manha', title: 'Lixo' });
    const louca = await TaskItem.create({ team: 'principal', createdBy: maria._id, belongsTo: maria._id, kind: 'unica', title: 'Louça' });
    aiReturns({ actions: [action('query', { subject: 'tasks' })] });
    await post(textMsg('me dê as tarefas de hoje', { id: 'WT1' }));
    expect(evo.sent).toHaveLength(0);
    expect(evo.polls).toHaveLength(1);
    expect(evo.polls[0].name).toBe(`${MARK}🤖 Tarefas abertas na sua lista. Marque o que já fez.`);
    expect(evo.polls[0].values).toEqual(['Louça', 'Lixo']);
    const saved = await GroupPost.findOne({ subject: 'consulta' });
    expect(saved).toEqual(expect.objectContaining({ state: 'sent', day: '2026-12-18', messageId: evo.polls[0].id }));
    expect(String(saved.person)).toBe(String(maria._id));
    expect(saved.options.map((o) => [o.name, String(o.task)])).toEqual([
      ['Louça', String(louca._id)],
      ['Lixo', String(lixo._id)],
    ]);
    expect((await BotMessage.findOne({ clientId: 'WT1' })).groupReplyIds).toEqual([evo.polls[0].id]);
  });

  test('mais tarefas que o limite da enquete: as primeiras e quantas faltam', async () => {
    const TaskItem = require('../../../../src/models/TaskItem');
    const { POLL_MAX_OPTIONS } = require('../../../../src/services/whatsapp/groupPosts/compose');
    for (let i = 0; i < POLL_MAX_OPTIONS + 2; i += 1) {
      await TaskItem.create({ team: 'principal', createdBy: maria._id, belongsTo: maria._id, kind: 'unica', title: `Tarefa ${i}`, order: i });
    }
    aiReturns({ actions: [action('query', { subject: 'tasks' })] });
    await post(textMsg('o que falta fazer?'));
    expect(evo.polls[0].values).toHaveLength(POLL_MAX_OPTIONS);
    expect(evo.polls[0].name).toContain('Mais 2 no app.');
  });

  test('sem nada aberto: texto, como antes', async () => {
    aiReturns({ actions: [action('query', { subject: 'tasks' })] });
    await post(textMsg('lista de tarefas'));
    expect(evo.polls).toHaveLength(0);
    expect(evo.sent.map((s) => s.text)).toEqual([`${MARK}🤖 Nenhuma tarefa aberta na sua lista.`]);
  });

  test('em "só app", nada sai', async () => {
    aiReturns({ actions: [action('query', { subject: 'events', range: 'tomorrow' })] });
    await WhatsappLink.updateOne({ team: 'principal' }, { $set: { appOnlyForced: true } });
    await post(textMsg('o que tem amanhã?'));
    expect(evo.sent).toHaveLength(0);
    expect(aiSpy()).not.toHaveBeenCalled();
  });
});

describe('UC14 e UC15: tetos e "grupo ativo?"', () => {
  test('em "só app" ou sem sinal, nada é lido nem enviado', async () => {
    dentist();
    await WhatsappLink.updateOne({ team: 'principal' }, { $set: { appOnlyForced: true } });
    await post(textMsg('dentista quinta 15h'));
    await WhatsappLink.updateOne({ team: 'principal' }, { $set: { appOnlyForced: false, outageStartedAt: new Date() } });
    await post(textMsg('dentista quinta 15h'));
    expect(aiSpy()).not.toHaveBeenCalled();
    expect(await BotMessage.countDocuments()).toBe(0);
    expect(evo.sent).toHaveLength(0);
    expect(evo.reactions).toHaveLength(0);
  });

  test('muitas mensagens seguidas: o disjuntor para o robô e o resto não é lido', async () => {
    const { LIMITS } = require('../../../../src/services/whatsapp/sendToGroup');
    aiReturns(({ message }) => ({ actions: [action('createEvent', { title: message, date: '2026-12-24', time: '15:00', recurrence: 'none' })] }));
    // Cada mensagem feita gasta duas saídas (✅ e a linha).
    const n = LIMITS.perMinute / 2 + 2;
    for (let i = 0; i < n; i += 1) await post(textMsg(`consulta ${i}`));
    expect(evo.sent.length + evo.reactions.length).toBe(LIMITS.perMinute);
    expect((await WhatsappLink.findOne({ team: 'principal' })).appOnlyForced).toBe(true);
    expect(await BotMessage.countDocuments()).toBe(LIMITS.perMinute / 2 + 1);
  });
});

describe('UC16: regras só do grupo', () => {
  test('dúvida em conversa solta vira "confira" silencioso, não pergunta', async () => {
    aiReturns({ actions: [{ ...action('createEvent', { title: 'Jantar', date: '2026-12-19', time: '20:00', recurrence: 'none' }), confidence: 'medium' }] });
    await post(textMsg('acho que amanhã tem jantar às 20h', { id: 'WR1' }));
    expect(await BotPending.countDocuments()).toBe(0);
    expect(await Event.countDocuments({ title: 'Jantar' })).toBe(1);
    expect((await BotAction.findOne()).needsReview).toBe(true);
    // Só a reação: nada escrito no grupo.
    expect(evo.reactions.map((r) => r.reaction)).toEqual(['✅']);
    expect(evo.sent).toHaveLength(0);
  });

  test('no app, a mesma dúvida continua virando pergunta', async () => {
    const { receive } = require('../../../../src/services/bot/receive');
    aiReturns({ actions: [{ ...action('createEvent', { title: 'Jantar', date: '2026-12-19', time: '20:00', recurrence: 'none' }), confidence: 'medium' }] });
    const out = await receive({ team: 'principal', authorId: maria._id, text: 'jantar amanhã 20h?', clientId: 'app1' });
    expect(out.outcome).toBe('asked');
  });

  test('passou do teto de perguntas por hora: o palpite é gravado com "confira", sem perguntar', async () => {
    const { QUESTIONS_PER_HOUR } = groupInbox;
    for (let i = 0; i < QUESTIONS_PER_HOUR; i += 1) {
      await BotMessage.create({ team: 'principal', source: 'whatsapp', clientId: `old${i}`, author: victor._id, text: 'x', outcome: 'asked' });
    }
    aiReturns({ actions: [action('createEvent', { title: 'Aniversário da Ana', date: '2026-12-19', category: 'aniversario' })] });
    await post(textMsg('aniversário da Ana amanhã'));
    expect(await BotPending.countDocuments()).toBe(0);
    const event = await Event.findOne({ title: 'Aniversário da Ana' });
    expect(event).not.toBeNull();
    expect((await BotAction.findOne({ itemId: event._id })).needsReview).toBe(true);
    expect(evo.sent).toHaveLength(0);
  });

  test('sem palpite e sem poder perguntar: nada é feito, sem reação', async () => {
    const { QUESTIONS_PER_HOUR } = groupInbox;
    for (let i = 0; i < QUESTIONS_PER_HOUR; i += 1) {
      await BotMessage.create({ team: 'principal', source: 'whatsapp', clientId: `old${i}`, author: victor._id, text: 'x', outcome: 'asked' });
    }
    aiReturns({ decision: 'ask', actions: [], missing: ['dia'], question: 'Que dia?' });
    await post(textMsg('marca o dentista'));
    expect(await BotPending.countDocuments()).toBe(0);
    expect(evo.sent).toHaveLength(0);
    expect(evo.reactions).toHaveLength(0);
  });
});

describe('UC17: o que nasceu no grupo e o robô diz depois', () => {
  const { sweepExpiredPending, PENDING_TTL_MS } = require('../../../../src/services/bot/pending');
  const birthday = () => aiReturns({ actions: [action('createEvent', { title: 'Aniversário da Ana', date: '2026-12-19', category: 'aniversario' })] });

  test('pergunta do grupo que vence: a fala do robô sai também no grupo', async () => {
    birthday();
    await post(textMsg('aniversário da Ana amanhã'));
    expect(evo.sent).toHaveLength(1);
    await sweepExpiredPending({ team: 'principal', now: new Date(Date.now() + PENDING_TTL_MS + 1000) });
    expect(await Event.countDocuments()).toBe(1);
    expect(evo.sent).toHaveLength(2);
    expect(evo.sent[1].text.startsWith(`${MARK}🤖 `)).toBe(true);
  });

  test('pergunta nascida no app: fica só no app', async () => {
    const { receive } = require('../../../../src/services/bot/receive');
    birthday();
    await receive({ team: 'principal', authorId: maria._id, text: 'aniversário da Ana amanhã', clientId: 'app1' });
    await sweepExpiredPending({ team: 'principal', now: new Date(Date.now() + PENDING_TTL_MS + 1000) });
    expect(await Event.countDocuments()).toBe(1);
    expect(evo.sent).toHaveLength(0);
  });

  test('grupo em "só app": a fala fica só no app', async () => {
    birthday();
    await post(textMsg('aniversário da Ana amanhã'));
    await WhatsappLink.updateOne({ team: 'principal' }, { $set: { appOnlyForced: true } });
    await sweepExpiredPending({ team: 'principal', now: new Date(Date.now() + PENDING_TTL_MS + 1000) });
    expect(evo.sent).toHaveLength(1);
  });
});

describe('UC21 e UC22: áudio', () => {
  const aiService = require('../../../../src/services/aiService');
  const AiUsage = require('../../../../src/models/AiUsage');
  let transcribe;

  function audioMsg({ from = 'maria', id, seconds = 10, sentOffsetMs = 0 } = {}) {
    const body = textMsg('x', { from, id, sentOffsetMs });
    body.data.message = { audioMessage: { seconds, fileLength: '30000', mimetype: 'audio/ogg; codecs=opus', ptt: true, url: 'https://mmg', mediaKey: { 0: 1 } } };
    return body;
  }

  beforeEach(() => {
    transcribe = jest
      .spyOn(aiService, 'transcribeAudio')
      .mockResolvedValue({ text: 'marca dentista quinta às três da tarde', model: 'gemini-3.5-flash-lite', usage: { inputTokens: 500, outputTokens: 20 } });
  });

  test('áudio curto do par: baixado, transcrito, entra no motor como texto e o uso soma em "áudio"', async () => {
    dentist();
    await post(audioMsg({ id: 'WA1' }));
    const download = evo.calls.find((c) => c.path.includes('getBase64FromMediaMessage'));
    expect(download.json.message.message.audioMessage.seconds).toBe(10);
    expect(transcribe).toHaveBeenCalledWith(expect.objectContaining({ base64: evo.media.base64, mimetype: 'audio/ogg' }));
    expect(aiSpy().mock.calls[0][0].message).toBe('marca dentista quinta às três da tarde');
    const msg = await BotMessage.findOne({ clientId: 'WA1' });
    expect(msg).toMatchObject({ text: 'marca dentista quinta às três da tarde', fromAudio: true, author: maria._id });
    expect(await AiUsage.findOne({ purpose: 'audio' })).toMatchObject({ calls: 1, inputTokens: 500 });
    // O arquivo não fica guardado em lugar nenhum.
    expect(JSON.stringify(await BotMessage.find().lean())).not.toContain(evo.media.base64);
  });

  test('UC22: ação nascida de áudio responde com a linha do que foi entendido', async () => {
    dentist();
    await post(audioMsg());
    expect(evo.reactions.map((r) => r.reaction)).toEqual(['✅']);
    expect(evo.sent.at(-1).text).toBe(`${MARK}🤖 Ouvi: "marca dentista quinta às três da tarde". Dentista, qui 24/12 às 15h`);
  });

  test('áudio longo demais, de desconhecido ou de antes do cadastro: ignorado sem baixar', async () => {
    await post(audioMsg({ seconds: 300 }));
    await post(audioMsg({ from: '999@lid' }));
    await WhatsappLink.updateOne({ team: 'principal' }, { $set: { groupSince: new Date() } });
    await post(audioMsg({ sentOffsetMs: -60 * 1000 }));
    expect(evo.calls.some((c) => c.path.includes('getBase64FromMediaMessage'))).toBe(false);
    expect(transcribe).not.toHaveBeenCalled();
    expect(await BotMessage.countDocuments()).toBe(0);
  });

  test('UC22: transcrição vazia ou com falha não cria nada e não reage', async () => {
    transcribe.mockResolvedValueOnce({ text: '  ', model: 'gemini-3.5-flash-lite', usage: {} });
    await post(audioMsg());
    transcribe.mockRejectedValueOnce(Object.assign(new Error('fora'), { code: 'AI_TIMEOUT' }));
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await post(audioMsg());
    } finally {
      spy.mockRestore();
    }
    expect(aiSpy()).not.toHaveBeenCalled();
    expect(await BotMessage.countDocuments()).toBe(0);
    expect(evo.reactions).toHaveLength(0);
    expect(evo.sent).toHaveLength(0);
    expect((await AiUsage.findOne({ purpose: 'audio' })).failures).toBe(1);
  });
});

describe('UC18: sinais do dia a dia no grupo (IA de mentira)', () => {
  const Habit = require('../../../../src/models/Habit');
  const HabitCheckin = require('../../../../src/models/HabitCheckin');

  test('"saindo da academia" marca o hábito de quem escreveu, com ✅ e a linha', async () => {
    await Habit.create({ name: 'Academia', type: 'casal', createdBy: victor._id, team: 'principal' });
    aiReturns(({ context }) => ({ actions: [action('checkinHabit', { itemId: context.habits[0].id, day: '2026-12-18' })] }));
    await post(textMsg('saindo da academia', { from: 'victor' }));
    const checkin = await HabitCheckin.findOne();
    expect(String(checkin.user)).toBe(String(victor._id));
    expect(evo.sent.at(-1).text).toBe(`${MARK}🤖 Academia`);
  });

  test('"amanhã vou na academia": nada marcado, nenhuma reação', async () => {
    await Habit.create({ name: 'Academia', type: 'casal', createdBy: victor._id, team: 'principal' });
    aiReturns({ decision: 'ignore', actions: [] });
    await post(textMsg('amanhã vou na academia', { from: 'victor' }));
    expect(await HabitCheckin.countDocuments()).toBe(0);
    expect(evo.reactions).toHaveLength(0);
    expect(evo.sent).toHaveLength(0);
  });
});

describe('UC19: a conversa do app mostra as falas do grupo', () => {
  const { listConversation } = require('../../../../src/services/bot/conversation');

  test('origem, autor e as marcas "apagada", "editada" e "de áudio"', async () => {
    dentist();
    await post(textMsg('dentista quinta 15h', { id: 'WC1' }));
    await post({ event: 'messages.delete', instance: 'appcasal', data: { remoteJid: GROUP, id: 'WC1', status: 'DELETED' } });
    await BotMessage.create({ team: 'principal', source: 'whatsapp', clientId: 'WC2', author: victor._id, text: 'oi', outcome: 'not_understood', editedAt: new Date(), fromAudio: true });
    const { messages } = await listConversation({ team: 'principal' });
    const first = messages.find((m) => m.clientId === 'WC1');
    expect(first).toMatchObject({ source: 'whatsapp', author: { id: String(maria._id), name: 'Maria' }, editedAt: null, fromAudio: false });
    expect(first.deletedInGroupAt).not.toBeNull();
    const second = messages.find((m) => m.clientId === 'WC2');
    expect(second).toMatchObject({ deletedInGroupAt: null, fromAudio: true });
    expect(second.editedAt).not.toBeNull();
  });
});
