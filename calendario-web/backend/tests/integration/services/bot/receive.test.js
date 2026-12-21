// UC1 (pela entrada), UC3, UC5, UC9, UC10 e UC11: o caminho de `receive` com a
// IA de mentira.
const User = require('../../../../src/models/User');
const Event = require('../../../../src/models/Event');
const TaskItem = require('../../../../src/models/TaskItem');
const Habit = require('../../../../src/models/Habit');
const HabitCheckin = require('../../../../src/models/HabitCheckin');
const BotMessage = require('../../../../src/models/BotMessage');
const BotPending = require('../../../../src/models/BotPending');
const BotAction = require('../../../../src/models/BotAction');
const Notification = require('../../../../src/models/Notification');
const db = require('../../../helpers/db');
const { useFakeAi, aiReturns, aiSpy, action } = require('../../../helpers/fakeAi');
const { receive } = require('../../../../src/services/bot/receive');
const { PENDING_TTL_MS } = require('../../../../src/services/bot/pending');
const { todayKeyInTimezone } = require('../../../../src/utils/dayKey');

let victor;
let maria;
let n = 0;

useFakeAi();

beforeAll(async () => {
  await db.connect();
  await BotMessage.init();
  await BotPending.init();
});

beforeEach(async () => {
  victor = await User.create({ name: 'Victor', password: 'x', team: 'principal' });
  maria = await User.create({ name: 'Maria', password: 'x', team: 'principal' });
  await User.create({ name: 'Outro', password: 'x', team: 'teste' });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function send(text, { from = victor, clientId, ...rest } = {}) {
  n += 1;
  return receive({ team: 'principal', authorId: from._id, text, clientId: clientId || `c${n}`, ...rest });
}

describe('mensagem repetida (UC1)', () => {
  test('o mesmo identificador é tratado uma vez só e devolve a mesma resposta', async () => {
    aiReturns({ actions: [action('createEvent', { title: 'Oftalmo', date: '2026-12-22', time: '09:00', recurrence: 'none' })] });

    const first = await send('oftalmo dia 22 às 9h', { clientId: 'igual' });
    const second = await send('oftalmo dia 22 às 9h', { clientId: 'igual' });

    expect(second).toEqual(first);
    expect(aiSpy()).toHaveBeenCalledTimes(1);
    expect(await Event.countDocuments()).toBe(1);
    expect(await BotMessage.countDocuments()).toBe(1);
  });

  test('texto vazio ou longo demais é recusado sem gravar', async () => {
    await expect(send('   ')).rejects.toMatchObject({ status: 400 });
    await expect(send('a'.repeat(1001))).rejects.toMatchObject({ status: 400 });
    expect(await BotMessage.countDocuments()).toBe(0);
    expect(aiSpy()).not.toHaveBeenCalled();
  });
});

describe('confiança alta: faz e responde (UC3)', () => {
  test('"oftalmo dia 22 às 9h" cria o compromisso dos dois, liga a ação à mensagem e responde', async () => {
    aiReturns({ actions: [action('createEvent', { title: 'Oftalmo', date: '2026-12-22', time: '09:00', recurrence: 'none' })] });

    const out = await send('oftalmo dia 22 às 9h');

    expect(out.outcome).toBe('done');
    expect(out.reply).toBe('Marquei Oftalmo para terça, 22/12, às 9h.');
    expect(out.question).toBeNull();
    const event = await Event.findOne();
    expect(event).toMatchObject({ title: 'Oftalmo', time: '09:00', onlyFor: null, team: 'principal' });
    const botAction = await BotAction.findOne();
    expect(String(botAction.message)).toBe(out.messageId);
    expect(String(botAction.requestedBy)).toBe(String(victor._id));
    expect(botAction.needsReview).toBe(false);
    expect(out.actions).toEqual([expect.objectContaining({ id: String(botAction._id), kind: 'createEvent', itemId: String(event._id) })]);
    const msg = await BotMessage.findById(out.messageId);
    expect(msg).toMatchObject({ outcome: 'done', reply: out.reply, text: 'oftalmo dia 22 às 9h' });
  });

  test('"festa da minha mãe sábado, só pra mim" cria o compromisso só de quem mandou', async () => {
    aiReturns(({ context }) => ({
      actions: [action('createEvent', { title: 'Festa da minha mãe', date: '2026-12-19', time: '16:00', onlyFor: context.sender })],
    }));

    const out = await send('festa da minha mãe sábado às 16h, só pra mim');

    expect(String((await Event.findOne()).onlyFor)).toBe(String(victor._id));
    expect(out.reply).toBe('Marquei só para você: Festa da minha mãe, sábado, 19/12, às 16h.');
  });

  test('ação do robô não gera o aviso "Novo evento" ao par', async () => {
    aiReturns({ actions: [action('createEvent', { title: 'Oftalmo', date: '2026-12-22' })] });
    await send('oftalmo dia 22');
    await new Promise((r) => setTimeout(r, 200));
    expect(await Notification.countDocuments({ title: 'Novo evento' })).toBe(0);
  });

  test('tarefa na lista do par, conclusão de tarefa e marcação de hábito', async () => {
    const task = await TaskItem.create({ title: 'Arrumar a cama', kind: 'diaria', belongsTo: victor._id, createdBy: victor._id, team: 'principal' });
    const habit = await Habit.create({ name: 'Academia', type: 'casal', createdBy: victor._id, team: 'principal' });
    const today = todayKeyInTimezone();
    aiReturns(({ context }) => ({
      actions: [
        action('createTask', { title: 'Comprar pão', taskKind: 'unica', owner: 'maria' }),
        action('completeTask', { itemId: context.tasks.find((t) => t.title === 'Arrumar a cama').id }),
        action('checkinHabit', { itemId: context.habits[0].id, person: 'maria', day: today }),
      ],
    }));

    const out = await send('maria compra pão, arrumei a cama e a maria foi na academia');

    expect(out.outcome).toBe('done');
    expect(out.reply).toBe(
      'Anotei a tarefa Comprar pão na lista de Maria. Marquei como feita: Arrumar a cama. Marquei o hábito Academia para Maria hoje.'
    );
    expect(await TaskItem.findOne({ title: 'Comprar pão' })).toMatchObject({ kind: 'unica' });
    expect(String((await TaskItem.findOne({ title: 'Comprar pão' })).belongsTo)).toBe(String(maria._id));
    expect((await TaskItem.findById(task._id)).completed).toBe(true);
    const checkin = await HabitCheckin.findOne({ habit: habit._id });
    expect(String(checkin.user)).toBe(String(maria._id));
    const actions = await BotAction.find().sort({ createdAt: 1 });
    expect(actions).toHaveLength(3);
    expect(actions.every((a) => String(a.requestedBy) === String(victor._id))).toBe(true);
  });
});

describe('faixas de confiança e perguntas obrigatórias (UC5)', () => {
  test('confiança média vira pergunta e guarda o rascunho por 1 hora', async () => {
    const now = new Date();
    aiReturns({
      decision: 'ask',
      question: 'É a sexta desta semana ou da outra?',
      actions: [{ ...action('createEvent', { title: 'Barbeiro', date: '2026-12-18', time: '18:00' }), confidence: 'medium' }],
    });

    const out = await send('marca o barbeiro pra próxima sexta às 18h', { now });

    expect(out.outcome).toBe('asked');
    expect(out.reply).toBeNull();
    expect(out.question.text).toBe('É a sexta desta semana ou da outra?');
    expect(await Event.countDocuments()).toBe(0);
    const pending = await BotPending.findById(out.question.id);
    expect(String(pending.user)).toBe(String(victor._id));
    expect(pending.draft).toMatchObject({ type: 'createEvent', title: 'Barbeiro', date: '2026-12-18' });
    expect(pending.draft.confidence).toBeUndefined();
    expect(pending.guess.ids).toBeDefined();
    expect(pending.expiresAt.getTime() - now.getTime()).toBe(PENDING_TTL_MS);
    expect(PENDING_TTL_MS).toBe(60 * 60 * 1000);
    const msg = await BotMessage.findById(out.messageId);
    expect(msg).toMatchObject({ outcome: 'asked', question: 'É a sexta desta semana ou da outra?' });
    expect(String(msg.pending)).toBe(out.question.id);
  });

  test('confiança baixa não grava, não responde em texto e fica "não entendeu"', async () => {
    aiReturns({ actions: [{ ...action('createEvent', { title: 'Algo', date: '2026-12-22' }), confidence: 'low' }] });

    const out = await send('algo talvez');

    expect(out).toMatchObject({ outcome: 'not_understood', reply: null, question: null, actions: [] });
    expect(await Event.countDocuments()).toBe(0);
    expect((await BotMessage.findById(out.messageId)).reason).toEqual(expect.any(String));
  });

  test('conversa solta ("kkk") fica "não entendeu", sem texto', async () => {
    aiReturns({ decision: 'ignore' });
    const out = await send('kkkkk boa');
    expect(out).toMatchObject({ outcome: 'not_understood', reply: null });
  });

  test('aniversário sem repetição pergunta mesmo com confiança alta, com palpite "todo ano"', async () => {
    aiReturns({
      actions: [action('createEvent', { title: 'Aniversário da Ana', date: '2026-12-18', category: 'aniversario' })],
    });

    const out = await send('aniversário da Ana amanhã');

    expect(out.outcome).toBe('asked');
    expect(out.question.text).toBe('Aniversário da Ana é todo ano?');
    const pending = await BotPending.findById(out.question.id);
    expect(pending.missing).toEqual(['recurrence']);
    expect(pending.guess.recurrence).toBe('yearly');
    expect(await Event.countDocuments()).toBe(0);
  });

  test('compromisso sem dia: pergunta o dia, sem palpite', async () => {
    aiReturns({ decision: 'ask', missing: ['dia', 'hora'], question: 'Que dia e que hora?', actions: [] });

    const out = await send('consulta com a nutri semana que vem');

    expect(out.question.text).toBe('Qual o dia?');
    const pending = await BotPending.findById(out.question.id);
    expect(pending.guess).toBeNull();
    expect(pending.missing).toEqual(['dia']);
  });

  test('"sim" sem pergunta em aberto não chama a IA e fica "não entendeu"', async () => {
    const out = await send('sim');
    expect(out.outcome).toBe('not_understood');
    expect(aiSpy()).not.toHaveBeenCalled();
  });

  test('pedido sem tipo de ação: recusa explicando', async () => {
    aiReturns({ decision: 'refuse', reply: 'Ainda não sei criar pagamentos.' });
    const out = await send('pagamento novo, pagar vps 25 por mes');
    expect(out.outcome).toBe('refused');
    expect(out.reply).toMatch(/^Ainda não sei fazer isso por aqui\./);
  });
});

describe('frase de ajuda no "não entendi" (consultas-do-robo, UC1)', () => {
  test('no app, pergunta que a IA ignora fica com o X e ganha a frase de ajuda', async () => {
    aiReturns({ decision: 'ignore' });
    const out = await send('Quais eventos dessa semana?');
    expect(out.outcome).toBe('not_understood');
    expect(out.reply).toMatch(/^Por aqui eu anoto /);
    expect((await BotMessage.findById(out.messageId)).reply).toBe(out.reply);
  });

  test('no app, recusa ganha a frase de ajuda depois da recusa', async () => {
    aiReturns({ decision: 'refuse', reply: 'x' });
    const out = await send('cria um veículo novo');
    expect(out.outcome).toBe('refused');
    expect(out.reply).toMatch(/^Ainda não sei fazer isso por aqui\. Por aqui eu anoto /);
  });

  test('no grupo, nada muda: pergunta ignorada fica em silêncio e a recusa vai sem ajuda', async () => {
    aiReturns({ decision: 'ignore' });
    const quiet = await send('Quais eventos dessa semana?', { source: 'whatsapp', group: { questionsAllowed: true } });
    expect(quiet).toMatchObject({ outcome: 'not_understood', reply: null });
    aiReturns({ decision: 'refuse', reply: 'x' });
    const refused = await send('cria um veículo novo', { source: 'whatsapp', group: { questionsAllowed: true } });
    expect(refused.reply).toBe('Ainda não sei fazer isso por aqui.');
  });
});

describe('duas ou mais coisas na mesma mensagem (UC9)', () => {
  test('as duas claras são feitas', async () => {
    aiReturns({
      actions: [
        action('createEvent', { title: 'Cinema', date: '2026-12-19', time: '20:00' }),
        action('createTask', { title: 'Comprar pipoca', taskKind: 'unica', owner: 'victor' }),
      ],
    });
    const out = await send('cinema sábado 20h e compra pipoca');
    expect(out.outcome).toBe('done');
    expect(out.actions).toHaveLength(2);
  });

  test('uma clara e uma duvidosa: faz uma e pergunta a outra', async () => {
    aiReturns({
      decision: 'ask',
      question: 'Qual sexta?',
      actions: [
        action('createEvent', { title: 'Cinema', date: '2026-12-19', time: '20:00' }),
        { ...action('createEvent', { title: 'Barbeiro', date: '2026-12-18', time: '18:00' }), confidence: 'medium' },
      ],
    });

    const out = await send('cinema sábado 20h e barbeiro próxima sexta 18h');

    expect(out.outcome).toBe('asked');
    expect(out.reply).toBe('Marquei Cinema para sábado, 19/12, às 20h.');
    expect(out.question.text).toBe('Qual sexta?');
    expect(await Event.countDocuments()).toBe(1);
  });

  test('duas duvidosas: pergunta a primeira e grava a segunda pelo palpite, com "confira"', async () => {
    aiReturns({
      decision: 'ask',
      question: 'Qual sexta?',
      actions: [
        { ...action('createEvent', { title: 'Barbeiro', date: '2026-12-18', time: '18:00' }), confidence: 'medium' },
        { ...action('createEvent', { title: 'Manicure', date: '2026-12-18', time: '10:00' }), confidence: 'medium' },
      ],
    });

    const out = await send('barbeiro e manicure próxima sexta');

    expect(out.outcome).toBe('asked');
    expect((await Event.find()).map((e) => e.title)).toEqual(['Manicure']);
    const botAction = await BotAction.findOne();
    expect(botAction.needsReview).toBe(true);
    expect(out.actions).toEqual([expect.objectContaining({ needsReview: true })]);
    expect((await BotPending.findById(out.question.id)).draft.title).toBe('Barbeiro');
  });
});

// Pagar parcela, salvar filme, lançar gasto, corrigir e apagar compromisso
// passaram a executar em acoes-restantes (tests/integration/services/bot/restantes.test.js);
// registrar sentimento ("meio cansado hoje") em tests/integration/services/bot/emotion.test.js.
describe('tipos da Entrega 2 e casos fora do alcance (UC10)', () => {
  test('rotina semanal: cria só o compromisso semanal e a resposta leva o aviso', async () => {
    aiReturns({
      actions: [action('createEvent', { title: 'Psicólogo', date: '2026-12-23', time: '15:00', recurrence: 'weekly', daysOfWeek: [3] })],
    });

    const out = await send('psicólogo toda quarta às 15h');

    expect(out.reply).toBe(
      'Marquei Psicólogo toda quarta às 15h, a partir de quarta, 23/12.'
    );
    const event = await Event.findOne();
    expect(event.recurrenceRule).toMatchObject({ frequency: 'weekly', daysOfWeek: [3] });
    expect(event.recurring).toBe(true);
    expect(await Habit.countDocuments()).toBe(0);
    expect(await TaskItem.countDocuments()).toBe(0);
  });

  test('hábito colaborativo: aponta a tela de Hábitos', async () => {
    await Habit.create({
      name: 'Louça',
      type: 'colaborativo',
      subtasks: [{ label: 'Lavar' }],
      createdBy: victor._id,
      team: 'principal',
    });
    aiReturns(({ context }) => ({ actions: [action('checkinHabit', { itemId: context.habits[0].id, person: 'victor' })] }));

    const out = await send('lavei a louça');

    expect(out).toMatchObject({ outcome: 'refused', reply: 'O hábito Louça eu ainda não marco por aqui; marque na tela de Hábitos.' });
    expect(await HabitCheckin.countDocuments()).toBe(0);
  });

  test('regra do app que recusa a ação vira uma linha de recusa, sem esconder o que deu certo', async () => {
    const habit = await Habit.create({ name: 'Academia', type: 'casal', createdBy: victor._id, team: 'principal' });
    const today = todayKeyInTimezone();
    await HabitCheckin.create({ habit: habit._id, day: today, user: victor._id, team: 'principal' });
    aiReturns(({ context }) => ({
      actions: [
        action('checkinHabit', { itemId: context.habits[0].id, person: 'victor', day: today }),
        action('createEvent', { title: 'Cinema', date: '2026-12-19' }),
      ],
    }));

    const out = await send('fui na academia e cinema sábado');

    expect(out.outcome).toBe('done');
    expect(out.reply).toBe('Não deu para marcar hábito: você já fez check-in nesse dia. Marquei Cinema para sábado, 19/12.');
  });
});

describe('compromisso que já existe (UC11)', () => {
  test('mesmo dia, mesma hora e título parecido: não cria outro e diz que já está marcado', async () => {
    await Event.create({ title: 'Dentista', date: '2026-12-21', time: '14:00', creator: maria._id, team: 'principal' });
    aiReturns({ actions: [action('createEvent', { title: 'dentista', date: '2026-12-21', time: '14:00' })] });

    const out = await send('dentista segunda 14h');

    expect(out).toMatchObject({ outcome: 'refused', reply: 'Dentista já está marcado para segunda, 21/12, às 14h.' });
    expect(await Event.countDocuments()).toBe(1);
  });

  test('compromisso que repete e cai no dia também conta', async () => {
    await Event.create({
      title: 'Psicólogo',
      date: '2026-12-02',
      time: '15:00',
      recurring: true,
      recurrenceRule: { frequency: 'weekly', daysOfWeek: [3] },
      creator: victor._id,
      team: 'principal',
    });
    aiReturns({ actions: [action('createEvent', { title: 'Psicólogo', date: '2026-12-23', time: '15:00' })] });

    const out = await send('psicólogo quarta 15h');

    expect(out.outcome).toBe('refused');
    expect(await Event.countDocuments()).toBe(1);
  });

  test('outra hora ou outro título cria normalmente', async () => {
    await Event.create({ title: 'Dentista', date: '2026-12-21', time: '14:00', creator: maria._id, team: 'principal' });
    aiReturns({
      actions: [
        action('createEvent', { title: 'Dentista', date: '2026-12-21', time: '16:00' }),
        action('createEvent', { title: 'Cabeleireiro', date: '2026-12-21', time: '14:00' }),
      ],
    });

    await send('dentista 16h e cabeleireiro 14h segunda');

    expect(await Event.countDocuments()).toBe(3);
  });

  test('a IA ignora dizendo que já existe: recusa explicando, sem X', async () => {
    aiReturns({ decision: 'ignore', reply: 'Já está marcado.' });
    const out = await send('dentista segunda 14h');
    expect(out).toMatchObject({ outcome: 'refused', reply: 'Isso já está anotado.' });
  });

  test('compromisso de outro casal não conta', async () => {
    const other = await User.findOne({ team: 'teste' });
    await Event.create({ title: 'Dentista', date: '2026-12-21', time: '14:00', creator: other._id, team: 'teste' });
    aiReturns({ actions: [action('createEvent', { title: 'Dentista', date: '2026-12-21', time: '14:00' })] });

    const out = await send('dentista segunda 14h');

    expect(out.outcome).toBe('done');
  });
});

describe('conferência pelo código antes de gravar', () => {
  test('ação que não passa é descartada e a mensagem fica "não entendeu"', async () => {
    aiReturns({ actions: [action('completeTask', { itemId: 'T99' })] });
    const out = await send('fiz a coisa');
    expect(out.outcome).toBe('not_understood');
    expect(await BotAction.countDocuments()).toBe(0);
  });
});
