// robo-autonomo: o robô em passos pela entrada (`receive`), com a IA de
// mentira: conversa e mensagem marcada no contexto, mensagens seguidas,
// consultas (só leitura), correção com desfazer e refazer, plano B, memória,
// conversa no app e no grupo, e o que vai para a revisão.
const mongoose = require('mongoose');
const request = require('supertest');
const { tokenFor } = require('../../../helpers/authToken');
const User = require('../../../../src/models/User');
const TaskItem = require('../../../../src/models/TaskItem');
const Habit = require('../../../../src/models/Habit');
const HabitCheckin = require('../../../../src/models/HabitCheckin');
const Event = require('../../../../src/models/Event');
const FinanceEntry = require('../../../../src/models/FinanceEntry');
const FinanceCategory = require('../../../../src/models/FinanceCategory');
const WatchlistItem = require('../../../../src/models/WatchlistItem');
const Vehicle = require('../../../../src/models/Vehicle');
const VehicleMaintenance = require('../../../../src/models/VehicleMaintenance');
const VehiclePayment = require('../../../../src/models/VehiclePayment');
const EmotionEntry = require('../../../../src/models/EmotionEntry');
const BotMessage = require('../../../../src/models/BotMessage');
const BotPending = require('../../../../src/models/BotPending');
const BotAction = require('../../../../src/models/BotAction');
const BotMemory = require('../../../../src/models/BotMemory');
const AiUsage = require('../../../../src/models/AiUsage');
const db = require('../../../helpers/db');
const { useFakeAi, aiReturns, aiSpy, action } = require('../../../helpers/fakeAi');
const { receive } = require('../../../../src/services/bot/receive');
const { fetchRows, FETCH_TOOLS } = require('../../../../src/services/bot/tools/fetch');
const { TOOL_NAMES } = require('../../../../src/services/bot/actionTypes');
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
  victor = await User.create({ name: 'Victor', password: 'x', team: 'principal', aliases: ['Paulo'] });
  maria = await User.create({ name: 'Maria', password: 'x', team: 'principal', aliases: ['Clara'] });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function send(text, { from = victor, clientId, ...rest } = {}) {
  n += 1;
  return receive({ team: 'principal', authorId: from._id, text, clientId: clientId || `a${n}`, ...rest });
}

const today = () => todayKeyInTimezone();
const group = (extra = {}) => ({ source: 'whatsapp', group: { questionsAllowed: true, ...extra } });

// A IA de mentira em passos: uma resposta por chamada, na ordem.
function aiSteps(...steps) {
  let i = 0;
  return aiReturns((args) => {
    const step = steps[Math.min(i, steps.length - 1)];
    i += 1;
    return typeof step === 'function' ? step(args) : step;
  });
}

describe('ferramentas de leitura: só leem', () => {
  test('todas as ferramentas, com todos os filtros, não gravam nada no banco', async () => {
    const day = today();
    const category = await FinanceCategory.create({ name: 'Mercado', type: 'despesa', team: 'principal' });
    await TaskItem.create({ title: 'Lavar louça', kind: 'diaria', period: 'noite', belongsTo: maria._id, createdBy: maria._id, team: 'principal' });
    const habit = await Habit.create({ name: 'Água', type: 'casal', createdBy: victor._id, team: 'principal' });
    await HabitCheckin.create({ habit: habit._id, user: maria._id, day, team: 'principal' });
    await Event.create({ title: 'Dentista', date: new Date(`${day}T00:00:00Z`), time: '14:00', creator: victor._id, team: 'principal' });
    await FinanceEntry.create({ type: 'despesa', description: 'Mercado', amount: 40, paidAmount: 40, date: new Date(`${day}T00:00:00Z`), paidBy: maria._id, category: category._id, creator: maria._id, team: 'principal' });
    await WatchlistItem.create({ title: 'Duna', type: 'filme', creator: victor._id, team: 'principal' });
    const moto = await Vehicle.create({ name: 'Moto', currentOdometer: 100, creator: victor._id, team: 'principal' });
    await VehicleMaintenance.create({ vehicle: moto._id, title: 'Óleo', status: 'concluido', completedAt: new Date(), cost: 10, creator: victor._id, team: 'principal' });
    await VehiclePayment.create({ vehicle: moto._id, description: 'Parcela 1', amount: 10, dueDate: new Date(), creator: victor._id, team: 'principal' });
    await EmotionEntry.create({ day, period: 'manha', emotion: 'feliz', intensity: 3, user: maria._id, team: 'principal' });
    await BotMessage.create({ team: 'principal', author: victor._id, text: 'antes', outcome: 'done' });

    const snapshot = async () => {
      const out = {};
      for (const [name, c] of Object.entries(mongoose.connection.collections)) out[name] = JSON.stringify(await c.find({}).toArray());
      return out;
    };
    const before = await snapshot();
    const ops = [];
    mongoose.set('debug', (collection, method) => ops.push(`${collection}.${method}`));
    try {
      const refs = { items: {}, byUser: { [String(victor._id)]: 'victor', [String(maria._id)]: 'maria' } };
      const env = { today: today() };
      const filters = [{}, { person: 'maria' }, { text: 'mercado' }, { from: '2026-01-01', to: '2027-12-31' }, { kind: 'despesa', category: 'Mercado' }];
      expect(FETCH_TOOLS.sort()).toEqual([...TOOL_NAMES].sort());
      for (const tool of TOOL_NAMES) {
        for (const f of filters) {
          const rows = await fetchRows(tool, { team: 'principal', refs, filters: f, env });
          expect(Array.isArray(rows)).toBe(true);
        }
      }
      // E pelo outro espaço: nada do casal aparece.
      const stranger = await fetchRows('finance', { team: 'teste', refs, filters: {}, env });
      expect(stranger).toEqual([]);
    } finally {
      mongoose.set('debug', false);
    }
    const writes = ops.filter((op) => !/\.(find|findOne|countDocuments|aggregate|distinct|estimatedDocumentCount)$/.test(op));
    expect(writes).toEqual([]);
    expect(await snapshot()).toEqual(before);
  });
});

describe('contexto completo', () => {
  test('a conversa recente vai para a IA, com quem disse, o que o robô respondeu e fez', async () => {
    aiReturns({ actions: [action('createTask', { title: 'Comprar pão', taskKind: 'unica', owner: 'victor' })] });
    await send('comprar pão');
    aiReturns({ decision: 'chat', reply: 'Oi, Maria!' });
    await send('oi robô', { from: maria });

    const { context } = aiSpy().mock.calls[1][0];
    expect(context.agent).toMatchObject({ step: 1, maxCalls: 6 });
    expect(context.audience).toBe('app');
    expect(context.conversation).toEqual([
      expect.objectContaining({
        id: 'M1',
        who: 'victor',
        text: 'comprar pão',
        reply: expect.stringContaining('Comprar pão'),
        actions: [expect.objectContaining({ id: 'A1', kind: 'createTask', title: 'Comprar pão', item: 'T1' })],
      }),
    ]);
    expect(context.burst).toEqual([]);
  });

  test('a mensagem marcada (de uma pessoa) entra inteira, com o que fez', async () => {
    aiReturns({ decision: 'ignore' });
    const listMsg = await send('comprar ração\ncomprar lâmpada', { from: maria });
    aiReturns(({ context }) => ({
      actions: [
        action('createTask', { title: 'Comprar ração', taskKind: 'unica', owner: 'maria' }),
        action('createTask', { title: 'Comprar lâmpada', taskKind: 'unica', owner: 'maria' }),
      ],
      _seen: context.quoted,
    }));
    const out = await send('lança isso', { replyTo: listMsg.messageId });
    const { context } = aiSpy().mock.calls[1][0];
    expect(context.quoted).toMatchObject({ who: 'maria', text: 'comprar ração comprar lâmpada', outcome: 'not_understood' });
    expect(out.outcome).toBe('done');
    expect(await TaskItem.countDocuments({ belongsTo: maria._id })).toBe(2);
  });

  test('mensagens seguidas da mesma pessoa são lidas juntas', async () => {
    aiReturns({ decision: 'ignore' });
    await send('gastei no mercado', { from: maria });
    aiReturns({ actions: [action('createFinanceEntry', { description: 'Mercado', amount: 52.3, paidBy: 'maria' })] });
    const out = await send('52,30', { from: maria });
    const { context } = aiSpy().mock.calls[1][0];
    expect(context.burst).toEqual(['M1']);
    expect(out.outcome).toBe('done');
    expect(await FinanceEntry.findOne({ amount: 52.3 })).not.toBeNull();
  });
});

describe('consultas em passos', () => {
  test('a IA consulta, vê o resultado e responde com as próprias palavras; cada chamada conta', async () => {
    const category = await FinanceCategory.create({ name: 'Mercado', type: 'despesa', team: 'principal' });
    await FinanceEntry.create({ type: 'despesa', description: 'Mercado', amount: 95.1, paidAmount: 95.1, date: new Date(`${today()}T00:00:00Z`), paidBy: maria._id, category: category._id, creator: maria._id, team: 'principal' });
    aiSteps(
      { decision: 'lookup', lookups: [{ tool: 'finance', person: 'Clara', category: 'mercado' }] },
      ({ context }) => ({ decision: 'chat', reply: `A Clara gastou R$ 95,10 com mercado. (${context.agent.results.length})` })
    );
    const out = await send('quanto a Clara gastou com mercado esse mês?');
    expect(out.outcome).toBe('answered');
    expect(out.reply).toBe('A Clara gastou R$ 95,10 com mercado. (1)');
    expect(aiSpy()).toHaveBeenCalledTimes(2);
    const seen = aiSpy().mock.calls[1][0].context.agent.results[0].text;
    expect(seen).toContain('"Mercado" R$ 95,10');
    expect((await BotMessage.findById(out.messageId)).aiCalls).toBe(2);
    expect((await AiUsage.findOne()).calls).toBe(2);
  });

  test('número que não saiu dos dados não vai para a pessoa', async () => {
    aiReturns({ decision: 'chat', reply: 'Vocês gastaram R$ 1.234,00 este mês.' });
    const out = await send('quanto gastamos?');
    expect(out.reply).toBe('Não consegui conferir esses números agora. Dá uma olhada direto no app.');
  });

  test('o lançamento achado na consulta pode ser corrigido no passo seguinte', async () => {
    const old = await FinanceEntry.create({ type: 'receita', description: 'Salário', amount: 1000, paidAmount: 1000, date: new Date(`${today()}T00:00:00Z`), paidBy: maria._id, creator: maria._id, team: 'principal' });
    aiSteps({ decision: 'lookup', lookups: [{ tool: 'finance', text: 'salario', kind: 'receita' }] }, ({ context }) => {
      const found = context.expenses.find((e) => e.label === 'Salário');
      return { actions: [action('updateFinanceEntry', { itemId: found.id, amount: 1100 })] };
    });
    const out = await send('o salário da Clara foi 1100', { from: maria });
    expect(out.outcome).toBe('done');
    expect((await FinanceEntry.findById(old._id)).amount).toBe(1100);
  });
});

describe('correção e reação', () => {
  test('"não, era ganho": desfaz o gasto e lança o ganho; a mensagem corrigida vai para a revisão', async () => {
    aiReturns({ actions: [action('createFinanceEntry', { description: 'Freela', amount: 300, paidBy: 'maria' })] });
    const first = await send('freela 300', { from: maria });
    expect(await FinanceEntry.countDocuments({ type: 'despesa' })).toBe(1);

    aiReturns(({ context }) => {
      expect(context.conversation[0].actions[0]).toMatchObject({ kind: 'createFinanceEntry', title: 'Freela' });
      return {
        reply: 'Desculpa, corrigi.',
        actions: [
          action('undoMessage', { itemId: 'M1' }),
          action('createFinanceEntry', { description: 'Freela', amount: 300, paidBy: 'maria', entryType: 'receita' }),
        ],
      };
    });
    const out = await send('não, era ganho', { from: maria });

    expect(out.outcome).toBe('done');
    expect(await FinanceEntry.countDocuments({ type: 'despesa' })).toBe(0);
    expect(await FinanceEntry.countDocuments({ type: 'receita', amount: 300 })).toBe(1);
    expect(out.reply).toMatch(/^Desfiz: /);
    expect(out.reply).toContain('Desculpa, corrigi.');
    const corrected = await BotMessage.findById(first.messageId);
    expect(corrected.undoneAt).not.toBeNull();
    expect(corrected.learn).toMatchObject({ kind: 'corrected', by: new mongoose.Types.ObjectId(out.messageId) });
    // Desfazer pelo robô não fala de novo na conversa.
    expect(await BotMessage.countDocuments({ role: 'bot' })).toBe(0);
  });

  test('"era 85, não 58": corrige o valor do gasto que o robô lançou', async () => {
    aiReturns({ actions: [action('createFinanceEntry', { description: 'Farmácia', amount: 58 })] });
    await send('lança 58 de farmácia');
    aiReturns(({ context }) => ({ actions: [action('updateFinanceEntry', { itemId: context.conversation[0].actions[0].item, amount: 85 })] }));
    const out = await send('era 85, não 58');
    expect(out.outcome).toBe('done');
    expect(await FinanceEntry.findOne({ description: 'Farmácia' })).toMatchObject({ amount: 85 });
  });

  test('reação depois de uma recusa: a IA vê a troca anterior e faz o conserto', async () => {
    aiReturns({ decision: 'refuse', reply: null });
    await send('Salario\nGanhos\n1.850\nJaneiro', { from: maria });
    aiReturns(({ context }) => {
      expect(context.conversation[0]).toMatchObject({ outcome: 'refused', reply: expect.stringContaining('Ainda não sei') });
      return {
        reply: 'Desculpa! Lancei o salário de janeiro.',
        actions: [action('createFinanceEntry', { description: 'Salário', amount: 1850, entryType: 'receita', paidBy: 'maria', date: '2027-01-01' })],
      };
    });
    const out = await send('Osh', { from: maria });
    expect(out.outcome).toBe('done');
    expect(await FinanceEntry.findOne({ type: 'receita', amount: 1850 })).not.toBeNull();
  });
});

describe('plano B', () => {
  test('palpite que não mexe em dinheiro: grava com "confira" e Desfazer', async () => {
    aiReturns({ actions: [{ ...action('createTask', { title: 'Comprar pão', taskKind: 'unica', owner: 'victor' }), review: true }] });
    const out = await send('Lista\n- pão');
    expect(out.outcome).toBe('done');
    expect(out.actions).toEqual([expect.objectContaining({ needsReview: true })]);
    expect(out.reply).toContain('marquei para conferir');
  });

  test('palpite que mexe em dinheiro: pergunta antes, com o palpite guardado', async () => {
    aiReturns({
      question: 'Lanço como conta a pagar em janeiro ou como gasto de hoje?',
      actions: [{ ...action('createRecurringBill', { description: 'Dívida', amount: 300, months: 1, date: '2027-01-17' }), review: true }],
    });
    const out = await send('Nova dívida 300 palhaço só no próximo mês');
    expect(out.outcome).toBe('asked');
    expect(out.question.text).toBe('Lanço como conta a pagar em janeiro ou como gasto de hoje?');
    expect(await FinanceEntry.countDocuments()).toBe(0);
    expect((await BotPending.findById(out.question.id)).guess).toMatchObject({ type: 'createRecurringBill', amount: 300 });
  });

  test('a ação que completa a pergunta em aberto fecha a pergunta', async () => {
    aiReturns({ decision: 'ask', question: 'De quanto?', actions: [{ ...action('createFinanceEntry', { description: 'Padaria', amount: 1 }), confidence: 'medium' }] });
    await send('lança a padaria');
    expect(await BotPending.countDocuments()).toBe(1);
    aiReturns({ actions: [action('createFinanceEntry', { description: 'Padaria', amount: 27 })] });
    const out = await send('27');
    expect(out.outcome).toBe('done');
    expect(await BotPending.countDocuments()).toBe(0);
  });
});

describe('conversa', () => {
  test('no app, "Olá bot" ganha resposta curta', async () => {
    aiReturns({ decision: 'chat', reply: 'Oi! Me diga o que anotar.' });
    const out = await send('Olá bot');
    expect(out).toMatchObject({ outcome: 'answered', reply: 'Oi! Me diga o que anotar.' });
  });

  test('no grupo, conversa que não é com o robô fica em silêncio', async () => {
    aiReturns({ decision: 'chat', reply: 'Bom dia!' });
    const out = await send('bom dia amor', { from: maria, ...group() });
    expect(out).toMatchObject({ outcome: 'not_understood', reply: null });
    // Conversa do casal no grupo não é falha do robô.
    expect((await BotMessage.findById(out.messageId)).learn).toBeNull();
  });

  test('no grupo, chamado pelo nome, responde', async () => {
    aiReturns({ decision: 'chat', reply: 'Bom dia!' });
    const out = await send('bom dia robô', { from: maria, ...group() });
    expect(out).toMatchObject({ outcome: 'answered', answers: ['Bom dia!'] });
    const named = await send('valeu Sapinho', { from: maria, ...group({ robotName: 'Sapinho' }) });
    expect(named.outcome).toBe('answered');
  });

  test('no grupo, marcar a resposta do robô é falar com ele', async () => {
    aiReturns({ decision: 'chat', reply: 'Foi o que entendi.' });
    const out = await send('por quê?', { from: maria, ...group({ quotedPart: 'bot' }) });
    expect(out.outcome).toBe('answered');
  });

  test('recusa com sugestão do que dá para fazer no lugar', async () => {
    aiReturns({ decision: 'refuse', reply: 'Posso anotar uma tarefa para você ligar para ela.' });
    const out = await send('manda mensagem pra minha mãe');
    expect(out.outcome).toBe('refused');
    expect(out.reply).toBe('Ainda não sei fazer isso por aqui. Posso anotar uma tarefa para você ligar para ela.');
  });
});

describe('memória', () => {
  test('o que a IA aprende fica guardado (sem repetir) e volta no contexto', async () => {
    aiReturns({ decision: 'chat', reply: 'Anotado!', remember: ['"Palhaço" é o apelido do Victor.'] });
    const first = await send('quando eu falar palhaço é o Victor', { from: maria });
    aiReturns({ decision: 'chat', reply: 'Ok!', remember: ['"palhaço" é o apelido do victor.'] });
    await send('isso mesmo, viu', { from: maria });
    const notes = await BotMemory.find();
    expect(notes).toHaveLength(1);
    expect(notes[0]).toMatchObject({ text: '"Palhaço" é o apelido do Victor.', team: 'principal' });
    expect(String(notes[0].sourceMessage)).toBe(first.messageId);
    expect(aiSpy().mock.calls[1][0].context.memory).toEqual([{ id: 'N1', text: '"Palhaço" é o apelido do Victor.' }]);
  });
});

describe('aprender com os erros', () => {
  test('não entendeu no app vai para a revisão; desfeito pelo botão também', async () => {
    aiReturns({ decision: 'ignore' });
    const failed = await send('asdf qwer');
    expect((await BotMessage.findById(failed.messageId)).learn).toMatchObject({ kind: 'failed' });

    aiReturns({ actions: [action('createTask', { title: 'X', taskKind: 'unica', owner: 'victor' })] });
    const done = await send('tarefa x');
    const { undo } = require('../../../../src/services/bot/undo');
    await undo({ team: 'principal', userId: victor._id, messageId: done.messageId });
    expect((await BotMessage.findById(done.messageId)).learn).toMatchObject({ kind: 'undone' });
  });
});

describe('rotas da memória e da revisão', () => {
  const app = require('../../../../src/app');
  const auth = (user) => ({ Authorization: `Bearer ${tokenFor(user)}` });

  test('GET e DELETE da memória, só do próprio casal; GET da revisão', async () => {
    const note = await BotMemory.create({ team: 'principal', text: 'nota' });
    const alheia = await BotMemory.create({ team: 'outro', text: 'de outro casal' });
    const stranger = await User.create({ name: 'Estranho', password: 'x', team: 'outro' });

    const list = await request(app).get('/api/bot/memory').set(auth(victor));
    expect(list.status).toBe(200);
    expect(list.body.notes).toEqual([expect.objectContaining({ id: String(note._id), text: 'nota' })]);

    expect((await request(app).delete(`/api/bot/memory/${alheia._id}`).set(auth(victor))).status).toBe(404);
    expect((await request(app).delete(`/api/bot/memory/${note._id}`).set(auth(stranger))).status).toBe(404);
    expect((await request(app).delete(`/api/bot/memory/${note._id}`).set(auth(maria))).status).toBe(204);
    expect(await BotMemory.countDocuments({ team: 'principal' })).toBe(0);

    await BotMessage.create({ team: 'principal', author: victor._id, text: 'zzz', outcome: 'not_understood', learn: { kind: 'failed', at: new Date() } });
    const learning = await request(app).get('/api/bot/learning').set(auth(victor));
    expect(learning.status).toBe(200);
    expect(learning.body.items).toEqual([expect.objectContaining({ text: 'zzz', kind: 'failed' })]);
    expect((await request(app).get('/api/bot/learning').set(auth(stranger))).body.items).toEqual([]);
  });
});

describe('troca de tipo pela correção', () => {
  test('updateFinanceEntry com "receita" num lançamento do robô vira desfazer e lançar de novo', async () => {
    aiReturns({ actions: [action('createFinanceEntry', { description: 'Freela', amount: 300, paidBy: 'maria' })] });
    await send('freela 300', { from: maria });
    aiReturns(({ context }) => ({ actions: [action('updateFinanceEntry', { itemId: context.conversation[0].actions[0].item, entryType: 'receita' })] }));
    const out = await send('não, era ganho', { from: maria });
    expect(out.outcome).toBe('done');
    expect(await FinanceEntry.countDocuments({ type: 'despesa' })).toBe(0);
    expect(await FinanceEntry.findOne({ type: 'receita' })).toMatchObject({ amount: 300, description: 'Freela' });
  });
});
