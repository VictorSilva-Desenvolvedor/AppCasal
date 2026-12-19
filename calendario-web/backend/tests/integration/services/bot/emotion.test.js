// "meio cansado hoje" (frase 41): o robô registra a emoção de quem mandou, na
// faixa de agora, com "Desfazer"; avisa o par pela porta única (E.humor), nunca
// de madrugada; não cria compromisso, tarefa nem marca hábito. IA de mentira.
const User = require('../../../../src/models/User');
const Event = require('../../../../src/models/Event');
const TaskItem = require('../../../../src/models/TaskItem');
const HabitCheckin = require('../../../../src/models/HabitCheckin');
const EmotionEntry = require('../../../../src/models/EmotionEntry');
const NotificationJob = require('../../../../src/models/NotificationJob');
const BotMessage = require('../../../../src/models/BotMessage');
const BotPending = require('../../../../src/models/BotPending');
const BotAction = require('../../../../src/models/BotAction');
const db = require('../../../helpers/db');
const queue = require('../../../../src/services/notify/queue');
const { useFakeAi, aiReturns, action } = require('../../../helpers/fakeAi');
const { fixDayClock, releaseClock } = require('../../../helpers/dayClock');
const { receive } = require('../../../../src/services/bot/receive');
const { undo } = require('../../../../src/services/bot/undo');

const MORNING = '2026-12-17T13:00:00.000Z'; // quinta, 10:00 em São Paulo
const DAWN = '2026-12-17T05:00:00.000Z'; // quinta, 02:00 em São Paulo
const TODAY = '2026-12-17';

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
});

afterEach(async () => {
  releaseClock();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

// O relógio do processo e o "agora" do robô andam juntos.
function send(text, { from = victor, at = MORNING } = {}) {
  n += 1;
  fixDayClock(at);
  return receive({ team: 'principal', authorId: from._id, text, clientId: `e${n}`, now: new Date(at) });
}

const humorJobs = () => NotificationJob.find({ type: 'E.humor' });

describe('"meio cansado hoje" registra a emoção', () => {
  test('de manhã: cansado para o Victor, hoje, manhã; nada de compromisso, tarefa ou hábito', async () => {
    aiReturns({ actions: [action('createEmotionEntry', { emotion: 'cansado', person: 'victor', day: TODAY, period: 'manha' })] });

    const out = await send('meio cansado hoje');

    expect(out.outcome).toBe('done');
    expect(out.reply).toBe('Anotei como você está nesta manhã: 😴 Cansado.');
    expect(out.actions).toEqual([expect.objectContaining({ kind: 'createEmotionEntry', itemType: 'EmotionEntry' })]);
    const entries = await EmotionEntry.find();
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ day: TODAY, period: 'manha', emotion: 'cansado', intensity: 3, team: 'principal' });
    expect(String(entries[0].user)).toBe(String(victor._id));
    expect(await Event.countDocuments()).toBe(0);
    expect(await TaskItem.countDocuments()).toBe(0);
    expect(await HabitCheckin.countDocuments()).toBe(0);
  });

  test('a folha da faixa enxerga o registro: a mesma busca por pessoa, dia e faixa o acha', async () => {
    aiReturns({ actions: [action('createEmotionEntry', { emotion: 'cansado', person: 'victor' })] });
    await send('meio cansado hoje');
    expect(await EmotionEntry.exists({ user: victor._id, day: TODAY, period: 'manha' })).toBeTruthy();
  });

  test('a intensidade dita fica; fora de 1 a 5, vale a do meio', async () => {
    aiReturns({ actions: [action('createEmotionEntry', { emotion: 'cansado', intensity: 2 })] });
    await send('um pouco cansado');
    aiReturns({ actions: [action('createEmotionEntry', { emotion: 'feliz', intensity: 9 })] });
    await send('feliz demais');
    // Relógio parado: os dois registros podem ter o mesmo createdAt, então
    // confere por emoção, não pela ordem.
    const byEmotion = Object.fromEntries((await EmotionEntry.find()).map((e) => [e.emotion, e.intensity]));
    expect(byEmotion).toEqual({ cansado: 2, feliz: 3 });
  });

  test('faixa que ainda não chegou vira a de agora', async () => {
    aiReturns({ actions: [action('createEmotionEntry', { emotion: 'cansado', day: TODAY, period: 'noite' })] });
    await send('cansado hoje');
    expect((await EmotionEntry.findOne()).period).toBe('manha');
  });

  test('ontem à noite fica ontem à noite', async () => {
    aiReturns({ actions: [action('createEmotionEntry', { emotion: 'triste', day: '2026-12-16', period: 'noite' })] });
    const out = await send('ontem à noite fiquei triste');
    expect(await EmotionEntry.findOne()).toMatchObject({ day: '2026-12-16', period: 'noite' });
    expect(out.reply).toBe('Anotei como você está ontem à noite: 😢 Triste.');
  });
});

describe('aviso ao par', () => {
  test('pela porta única: um aviso de humor para a Maria, ligado ao registro; a fila também sabe', async () => {
    const spy = jest.spyOn(queue, 'itemChanged');
    aiReturns({ actions: [action('createEmotionEntry', { emotion: 'cansado', person: 'victor', period: 'manha' })] });

    await send('meio cansado hoje');

    const entry = await EmotionEntry.findOne();
    const jobs = await humorJobs();
    expect(jobs).toHaveLength(1);
    expect(jobs[0]).toMatchObject({ status: 'pending', itemType: 'EmotionEntry', tag: `E.humor:${entry._id}`, link: `/app/emocoes?item=${entry._id}` });
    expect(String(jobs[0].user)).toBe(String(maria._id));
    expect(jobs[0].basis).toEqual({ emotion: 'cansado' });
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ itemType: 'EmotionEntry', change: 'created', source: 'bot' }));
  });

  test('de madrugada: a faixa é a madrugada e o par não é avisado', async () => {
    aiReturns({ actions: [action('createEmotionEntry', { emotion: 'ansioso', day: TODAY, period: 'manha' })] });

    const out = await send('sem sono, ansioso', { at: DAWN });

    expect(out.outcome).toBe('done');
    expect(await EmotionEntry.findOne()).toMatchObject({ day: TODAY, period: 'madrugada' });
    expect(out.reply).toBe('Anotei como você está nesta madrugada: 😰 Ansioso.');
    expect(await humorJobs()).toHaveLength(0);
  });
});

describe('desfazer', () => {
  test('apaga o registro e cancela o aviso de humor que ainda não saiu', async () => {
    aiReturns({ actions: [action('createEmotionEntry', { emotion: 'cansado' })] });
    const out = await send('meio cansado hoje');

    const undone = await undo({ team: 'principal', userId: victor._id, messageId: out.messageId, now: new Date(MORNING) });

    expect(undone.status).toBe('undone');
    expect(undone.changes).toEqual(['apaga o registro de emoção de 17/12']);
    expect(await EmotionEntry.countDocuments()).toBe(0);
    const [job] = await humorJobs();
    expect(job.status).toBe('canceled');
    expect((await BotAction.findOne()).undoneAt).not.toBeNull();
  });

  test('o par não desfaz o registro de emoção do outro', async () => {
    aiReturns({ actions: [action('createEmotionEntry', { emotion: 'cansado' })] });
    const out = await send('meio cansado hoje');

    const undone = await undo({ team: 'principal', userId: maria._id, messageId: out.messageId, now: new Date(MORNING) });

    expect(undone).toMatchObject({ status: 'refused', refusals: ['Só quem registrou a emoção pode desfazer'] });
    expect(await EmotionEntry.countDocuments()).toBe(1);
  });

  test('depois que o par deixou uma ideia de apoio, não desfaz', async () => {
    aiReturns({ actions: [action('createEmotionEntry', { emotion: 'cansado' })] });
    const out = await send('meio cansado hoje');
    await EmotionEntry.updateOne({}, { helpText: 'um cochilo?', helpTextBy: maria._id, helpTextAt: new Date() });

    const undone = await undo({ team: 'principal', userId: victor._id, messageId: out.messageId, now: new Date(MORNING) });

    expect(undone).toMatchObject({ status: 'refused', refusals: ['Alguém já mexeu neste registro de emoção depois; não dá para desfazer'] });
    expect(await EmotionEntry.countDocuments()).toBe(1);
  });
});

describe('conferência', () => {
  test('a emoção de outra pessoa não é registrada: responde explicando', async () => {
    aiReturns({ actions: [action('createEmotionEntry', { emotion: 'cansado', person: 'maria' })] });

    const out = await send('a clara tá cansada');

    expect(out.outcome).toBe('refused');
    expect(out.reply).toBe('Como Maria está, só Maria anota; o registro de emoção é de cada um.');
    expect(await EmotionEntry.countDocuments()).toBe(0);
    expect(await BotAction.countDocuments()).toBe(0);
  });

  test('emoção fora da lista é descartada sem gravar', async () => {
    aiReturns({ actions: [action('createEmotionEntry', { emotion: 'radiante' })] });
    const out = await send('radiante hoje');
    expect(out.outcome).not.toBe('done');
    expect(await EmotionEntry.countDocuments()).toBe(0);
  });

  test('dia futuro é descartado sem gravar', async () => {
    aiReturns({ actions: [action('createEmotionEntry', { emotion: 'animado', day: '2026-12-18' })] });
    await send('amanhã vou estar animado');
    expect(await EmotionEntry.countDocuments()).toBe(0);
  });

  test('com dúvida, pergunta; o "sim" registra', async () => {
    aiReturns({ decision: 'ask', actions: [action('createEmotionEntry', { emotion: 'cansado', confidence: 'medium' })] });

    const asked = await send('meio assim hoje');
    expect(asked.outcome).toBe('asked');
    expect(asked.question.text).toBe('Anoto que você está assim: 😴 Cansado?');
    expect(await EmotionEntry.countDocuments()).toBe(0);

    const yes = await send('sim');
    expect(yes.outcome).toBe('done');
    expect(await EmotionEntry.findOne()).toMatchObject({ emotion: 'cansado', period: 'manha' });
  });
});
