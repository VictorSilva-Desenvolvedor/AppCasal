// UC6, UC7 e UC8: a pergunta em aberto. "Sim" e "não" sem IA, resposta longa
// com IA, resposta do par ligada à pergunta (replyTo), validade de 1 hora,
// palpite com "confira", troca de pergunta e varredura de passagem.
const User = require('../../../../src/models/User');
const Event = require('../../../../src/models/Event');
const BotMessage = require('../../../../src/models/BotMessage');
const BotPending = require('../../../../src/models/BotPending');
const BotAction = require('../../../../src/models/BotAction');
const db = require('../../../helpers/db');
const { useFakeAi, aiReturns, aiSpy, action } = require('../../../helpers/fakeAi');
const { receive } = require('../../../../src/services/bot/receive');
const { sweepExpiredPending, parseYesNo, PENDING_TTL_MS } = require('../../../../src/services/bot/pending');
const { listConversation } = require('../../../../src/services/bot/conversation');

let victor;
let maria;
let stranger;
let n = 0;
const T0 = new Date('2026-12-17T13:00:00Z'); // 10:00 em São Paulo
const after = (ms) => new Date(T0.getTime() + ms);

useFakeAi();

beforeAll(async () => {
  await db.connect();
  await BotMessage.init();
  await BotPending.init();
});

beforeEach(async () => {
  victor = await User.create({ name: 'Victor', password: 'x', team: 'principal' });
  maria = await User.create({ name: 'Maria', password: 'x', team: 'principal' });
  stranger = await User.create({ name: 'Outro', password: 'x', team: 'teste' });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function send(text, { from = maria, team = 'principal', now = after(60_000), ...rest } = {}) {
  n += 1;
  return receive({ team, authorId: from._id, text, clientId: `p${n}`, now, ...rest });
}

// Maria pergunta pelo aniversário da Ana (palpite: todo ano).
async function askBirthday({ from = maria, now = T0 } = {}) {
  aiReturns({ actions: [action('createEvent', { title: 'Aniversário da Ana', date: '2026-12-18', category: 'aniversario' })] });
  const out = await send('aniversário da Ana amanhã', { from, now });
  aiSpy().mockClear();
  return out;
}

async function askBarber({ from = victor, now = T0 } = {}) {
  aiReturns({
    decision: 'ask',
    question: 'Qual sexta?',
    actions: [{ ...action('createEvent', { title: 'Barbeiro', date: '2026-12-18', time: '18:00' }), confidence: 'medium' }],
  });
  const out = await send('barbeiro próxima sexta 18h', { from, now });
  aiSpy().mockClear();
  return out;
}

async function askDay({ from = maria, now = T0 } = {}) {
  aiReturns({ decision: 'ask', missing: ['dia'], actions: [] });
  const out = await send('consulta com a nutri semana que vem', { from, now });
  aiSpy().mockClear();
  return out;
}

describe('"sim" e "não" curtos (UC6)', () => {
  test('reconhece as respostas curtas', () => {
    expect(parseYesNo('Sim!')).toBe('yes');
    expect(parseYesNo('pode sim')).toBe('yes');
    expect(parseYesNo('NÃO')).toBe('no');
    expect(parseYesNo('não, só esse ano')).toBeNull();
    expect(parseYesNo('sim, dia 20')).toBeNull();
  });

  test('"sim" resolve sem chamar a IA e grava o palpite', async () => {
    await askBirthday();

    const out = await send('sim');

    expect(aiSpy()).not.toHaveBeenCalled();
    expect(out.outcome).toBe('done');
    expect(out.reply).toBe('Marquei Aniversário da Ana para sexta, 18/12, todo ano.');
    const event = await Event.findOne();
    expect(event.recurrenceRule.frequency).toBe('yearly');
    expect(await BotPending.countDocuments()).toBe(0);
    const botAction = await BotAction.findOne();
    expect(String(botAction.message)).toBe(out.messageId);
    expect(botAction.needsReview).toBe(false);
  });

  test('"não" ao "é todo ano?" grava só este ano', async () => {
    await askBirthday();
    const out = await send('não');
    expect(out.reply).toBe('Marquei Aniversário da Ana para sexta, 18/12.');
    expect((await Event.findOne()).recurrenceRule.frequency).toBe('none');
  });

  test('"não" a outra pergunta descarta o rascunho', async () => {
    await askBarber();
    const out = await send('não', { from: victor });
    expect(out).toMatchObject({ outcome: 'done', reply: 'Tudo bem, não anotei Barbeiro.', actions: [] });
    expect(await Event.countDocuments()).toBe(0);
    expect(await BotPending.countDocuments()).toBe(0);
  });

  test('"sim" a uma pergunta sem palpite repete a pergunta e a mantém', async () => {
    await askDay();
    const out = await send('sim');
    expect(out).toMatchObject({ outcome: 'asked', reply: 'Preciso de mais um detalhe: Qual o dia?' });
    expect(await BotPending.countDocuments()).toBe(1);
  });

  test('resposta longa passa pela IA, com a pergunta no contexto, e completa o rascunho', async () => {
    await askDay();
    aiReturns(({ context }) => ({
      actions: [action('answerPending', { itemId: context.pending.id, title: 'Nutri', date: '2026-12-20', time: '15:00' })],
    }));

    const out = await send('dia 20 às 15h');

    const { context } = aiSpy().mock.calls[0][0];
    expect(context.pending).toMatchObject({ id: 'Q1', from: 'maria', question: 'Qual o dia?' });
    expect(out.reply).toBe('Marquei Nutri para domingo, 20/12, às 15h.');
    expect(await Event.findOne()).toMatchObject({ title: 'Nutri', time: '15:00' });
    expect(await BotPending.countDocuments()).toBe(0);
  });

  test('"sim" solto de quem não é o dono da pergunta não grava nada', async () => {
    await askBirthday({ from: maria });
    const out = await send('sim', { from: victor });
    expect(out.outcome).toBe('not_understood');
    expect(await Event.countDocuments()).toBe(0);
    expect(await BotPending.countDocuments()).toBe(1);
  });

  test('mensagem de outro assunto deixa a pergunta como está', async () => {
    const asked = await askBirthday();
    const before = await BotPending.findById(asked.question.id).lean();
    aiReturns({ actions: [action('createEvent', { title: 'Cinema', date: '2026-12-19', time: '20:00' })] });

    const out = await send('cinema sábado 20h');

    expect(out.outcome).toBe('done');
    const still = await BotPending.findById(asked.question.id).lean();
    expect(still.expiresAt).toEqual(before.expiresAt);
    expect(still.guess).toEqual(before.guess);
  });
});

describe('resposta do par ligada à pergunta (replyTo)', () => {
  test('"sim" do par com replyTo resolve; a ação guarda quem pediu e quem confirmou', async () => {
    const asked = await askBirthday({ from: maria });

    const out = await send('sim', { from: victor, replyTo: asked.question.id });

    expect(out.outcome).toBe('done');
    expect(await Event.countDocuments()).toBe(1);
    const botAction = await BotAction.findOne();
    expect(String(botAction.requestedBy)).toBe(String(maria._id));
    expect(String(botAction.confirmedBy)).toBe(String(victor._id));
  });

  test('replyTo pode ser a mensagem que fez a pergunta', async () => {
    const asked = await askBirthday({ from: maria });
    const out = await send('sim', { from: victor, replyTo: asked.messageId });
    expect(out.outcome).toBe('done');
  });

  test('resposta longa do par com replyTo vai à IA com a pergunta como dele', async () => {
    const asked = await askDay({ from: maria });
    aiReturns(({ context }) => ({
      actions: [action('answerPending', { itemId: context.pending.id, title: 'Nutri', date: '2026-12-21' })],
    }));

    const out = await send('dia 21', { from: victor, replyTo: asked.question.id });

    expect(aiSpy().mock.calls[0][0].context.pending.from).toBe('victor');
    expect(out.outcome).toBe('done');
    const botAction = await BotAction.findOne();
    expect(String(botAction.requestedBy)).toBe(String(maria._id));
    expect(String(botAction.confirmedBy)).toBe(String(victor._id));
  });

  test('replyTo de pergunta vencida não grava nada', async () => {
    const asked = await askBirthday({ from: maria });
    await BotPending.updateOne({ _id: asked.question.id }, { expiresAt: after(-1) });
    const out = await send('sim', { from: victor, replyTo: asked.question.id, now: after(1000) });
    expect(out.outcome).toBe('not_understood');
    expect(await BotAction.countDocuments({ needsReview: false })).toBe(0);
  });

  test('replyTo de pergunta de outro espaço não grava nada', async () => {
    const asked = await askBirthday({ from: maria });
    const out = await send('sim', { from: stranger, team: 'teste', replyTo: asked.question.id });
    expect(out.outcome).toBe('not_understood');
    expect(await Event.countDocuments()).toBe(0);
    expect(await BotPending.countDocuments()).toBe(1);
  });
});

describe('validade da pergunta (UC7)', () => {
  test('vencida com palpite: grava com "confira" e o robô fala na conversa; rodar de novo não duplica', async () => {
    await askBarber();

    await sweepExpiredPending({ now: after(PENDING_TTL_MS + 1) });
    await sweepExpiredPending({ now: after(PENDING_TTL_MS + 2) });

    expect(await Event.countDocuments()).toBe(1);
    const botAction = await BotAction.findOne();
    expect(botAction.needsReview).toBe(true);
    expect(String(botAction.requestedBy)).toBe(String(victor._id));
    const lines = await BotMessage.find({ role: 'bot' });
    expect(lines.map((l) => l.text)).toEqual([
      'Ninguém respondeu, então anotei pelo meu palpite: Marquei Barbeiro para sexta, 18/12, às 18h. Confira.',
    ]);
    expect(await BotPending.countDocuments()).toBe(0);
  });

  test('ainda dentro do prazo não fecha', async () => {
    await askBarber();
    await sweepExpiredPending({ now: after(PENDING_TTL_MS - 1000) });
    expect(await BotPending.countDocuments()).toBe(1);
  });

  test('vencida sem palpite: não grava e avisa', async () => {
    await askDay();
    await sweepExpiredPending({ now: after(PENDING_TTL_MS + 1) });
    expect(await Event.countDocuments()).toBe(0);
    expect((await BotMessage.findOne({ role: 'bot' })).text).toBe('Ninguém respondeu a "Qual o dia?", então não anotei nada.');
  });

  test('a varredura roda ao receber mensagem do casal', async () => {
    await askBarber({ from: victor });
    aiReturns({ decision: 'ignore' });
    await send('kkk', { from: maria, now: after(PENDING_TTL_MS + 5000) });
    expect(await BotAction.countDocuments({ needsReview: true })).toBe(1);
  });

  test('"sim" depois do prazo encontra o palpite já gravado e não grava de novo', async () => {
    await askBarber({ from: victor });
    const out = await send('sim', { from: victor, now: after(PENDING_TTL_MS + 5000) });
    expect(out.outcome).toBe('not_understood');
    expect(await Event.countDocuments()).toBe(1);
  });

  test('a varredura roda ao ler a conversa e só fecha as do casal', async () => {
    await askBarber({ from: victor });
    await BotPending.create({
      team: 'teste',
      user: stranger._id,
      message: (await BotMessage.findOne())._id,
      question: 'x',
      expiresAt: after(1),
    });

    const page = await listConversation({ team: 'principal', now: after(PENDING_TTL_MS + 5000) });

    expect(await BotPending.countDocuments({ team: 'principal' })).toBe(0);
    expect(await BotPending.countDocuments({ team: 'teste' })).toBe(1);
    expect(page.messages.at(-1)).toMatchObject({ role: 'bot', author: null });
  });
});

describe('nova dúvida com pergunta já em aberto (UC8)', () => {
  test('a antiga fecha pelo palpite com "confira" e a nova assume', async () => {
    const first = await askBarber({ from: victor });
    aiReturns({ actions: [action('createEvent', { title: 'Aniversário do Léo', date: '2026-12-28', category: 'aniversario' })] });

    const out = await send('aniversário do Léo dia 28', { from: victor });

    expect(out.outcome).toBe('asked');
    expect(out.reply).toBe('Sobre a pergunta anterior, anotei pelo meu palpite: Marquei Barbeiro para sexta, 18/12, às 18h. Confira.');
    expect(out.question.text).toBe('Aniversário do Léo é todo ano?');
    expect(await BotPending.findById(first.question.id)).toBeNull();
    const pendings = await BotPending.find();
    expect(pendings).toHaveLength(1);
    expect(pendings[0].draft.title).toBe('Aniversário do Léo');
    expect((await BotAction.findOne()).needsReview).toBe(true);
  });
});
