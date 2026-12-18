// As ações da Entrega 2 pelo robô (UC15 e UC16): saem de "ainda não faço" e
// passam a executar; o contexto traz parcelas, contas e categorias só do casal,
// sem valores; o código confere e pergunta antes de gravar. IA de mentira.
const User = require('../../../../src/models/User');
const Event = require('../../../../src/models/Event');
const Vehicle = require('../../../../src/models/Vehicle');
const VehiclePayment = require('../../../../src/models/VehiclePayment');
const FinanceEntry = require('../../../../src/models/FinanceEntry');
const FinanceCategory = require('../../../../src/models/FinanceCategory');
const WatchlistItem = require('../../../../src/models/WatchlistItem');
const BotMessage = require('../../../../src/models/BotMessage');
const BotPending = require('../../../../src/models/BotPending');
const BotAction = require('../../../../src/models/BotAction');
const db = require('../../../helpers/db');
const posterSearch = require('../../../../src/services/posterSearch');
const { useFakeAi, aiReturns, aiSpy, action } = require('../../../helpers/fakeAi');
const { receive } = require('../../../../src/services/bot/receive');
const { undo } = require('../../../../src/services/bot/undo');
const { sweepExpiredPending, PENDING_TTL_MS } = require('../../../../src/services/bot/pending');
const { buildContext } = require('../../../../src/services/bot/buildContext');

const NOW = new Date('2026-12-17T13:00:00Z'); // quinta, 10:00 em São Paulo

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
  jest.spyOn(posterSearch, 'searchPoster').mockResolvedValue([]);
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function send(text, { from = victor, now = NOW, ...rest } = {}) {
  n += 1;
  return receive({ team: 'principal', authorId: from._id, text, clientId: `r${n}`, now, ...rest });
}

// O id curto que o contexto deu a um item, pelo texto que aparece nele.
function idIn(list, pick) {
  const found = (list || []).find(pick);
  if (!found) throw new Error('item não está no contexto');
  return found.id;
}

async function moto({ team = 'principal', payments = [{ description: 'Parcela 7/24', amount: 612, dueDate: '2026-12-20' }] } = {}) {
  const vehicle = await Vehicle.create({ name: 'Moto', creator: victor._id, team });
  const docs = [];
  for (const p of payments) {
    docs.push(
      await VehiclePayment.create({
        vehicle: vehicle._id,
        description: p.description,
        amount: p.amount,
        dueDate: new Date(`${p.dueDate}T00:00:00Z`),
        creator: victor._id,
        team,
      })
    );
  }
  return { vehicle, payments: docs };
}

function event(fields = {}) {
  return Event.create({
    title: 'Dentista',
    date: new Date('2026-12-21T00:00:00Z'),
    time: '14:00',
    color: '#ff0000',
    reminderOffsets: [7, 2],
    creator: victor._id,
    team: 'principal',
    ...fields,
  });
}

describe('os tipos novos executam (UC15)', () => {
  test('"parcela da moto paga": paga a parcela, lança no Financeiro e responde com "Desfazer"', async () => {
    const { payments } = await moto();
    aiReturns(({ context }) => ({
      actions: [action('payVehiclePayment', { itemId: idIn(context.vehicles[0].payments, (p) => p.label === 'Parcela 7/24') })],
    }));

    const out = await send('parcela da moto paga');

    expect(out.outcome).toBe('done');
    expect(out.reply).toBe(
      'Marquei como paga a parcela Parcela 7/24 de Moto (R$ 612,00, vencimento 20/12). No Financeiro, lancei o gasto.'
    );
    expect((await VehiclePayment.findById(payments[0]._id)).status).toBe('pago');
    expect(await FinanceEntry.countDocuments()).toBe(1);
    expect(out.actions).toEqual([expect.objectContaining({ kind: 'payVehiclePayment' })]);

    const undone = await undo({ team: 'principal', userId: maria._id, messageId: out.messageId });
    expect(undone.status).toBe('undone');
    expect((await VehiclePayment.findById(payments[0]._id)).status).toBe('pendente');
    expect(await FinanceEntry.countDocuments()).toBe(0);
  });

  test('pelo veículo, paga a pendente mais antiga dele', async () => {
    const { payments } = await moto({
      payments: [
        { description: 'Parcela 8/24', amount: 612, dueDate: '2027-01-20' },
        { description: 'Parcela 7/24', amount: 612, dueDate: '2026-12-20' },
      ],
    });
    aiReturns(({ context }) => ({ actions: [action('payVehiclePayment', { itemId: context.vehicles[0].id })] }));

    await send('paguei a moto');

    expect((await VehiclePayment.findById(payments[1]._id)).status).toBe('pago');
    expect((await VehiclePayment.findById(payments[0]._id)).status).toBe('pendente');
  });

  test('"gastei 54,90 no mercado": despesa de hoje, paga por quem escreveu, na categoria do casal', async () => {
    const cat = await FinanceCategory.create({ name: 'Mercado', type: 'despesa', team: 'principal' });
    aiReturns({ actions: [action('createFinanceEntry', { description: 'Mercado', amount: 54.9, paidBy: 'victor', financeCategory: 'mercado' })] });

    const out = await send('gastei 54,90 no mercado');

    expect(out.reply).toBe('Anotei o gasto Mercado: R$ 54,90, hoje, pago por você.');
    const entry = await FinanceEntry.findOne();
    expect(entry.date.toISOString()).toBe('2026-12-17T00:00:00.000Z');
    expect(entry.paidAmount).toBe(54.9);
    expect(String(entry.paidBy)).toBe(String(victor._id));
    expect(String(entry.category)).toBe(String(cat._id));
  });

  test('categoria que o casal não tem fica sem categoria', async () => {
    aiReturns({ actions: [action('createFinanceEntry', { description: 'Padaria', amount: 12.5, financeCategory: 'Padaria' })] });
    await send('padaria 12,50');
    expect((await FinanceEntry.findOne()).category).toBeNull();
  });

  test('"anota Duna pra gente assistir" duas vezes: um Duna só, e a segunda diz que já estava', async () => {
    aiReturns({ actions: [action('saveWatchlistItem', { title: 'Duna', mediaType: 'filme' })] });

    const first = await send('anota Duna pra gente assistir');
    const second = await send('anota Duna pra gente assistir de novo');

    expect(first.reply).toBe('Anotei Duna na lista para ver (filme).');
    expect(second).toMatchObject({ outcome: 'refused', reply: 'Duna já está na lista.' });
    expect(await WatchlistItem.countDocuments()).toBe(1);
  });

  test('"muda o dentista para 16h": só a hora muda; cor e lembretes ficam', async () => {
    const dentist = await event();
    aiReturns(({ context }) => ({
      actions: [action('updateEvent', { itemId: idIn(context.events, (e) => e.title === 'Dentista'), date: '2026-12-21', time: '16:00' })],
    }));

    const out = await send('muda o dentista para 16h');

    expect(out.reply).toBe('Mudei Dentista para segunda, 21/12, às 16h.');
    const saved = await Event.findById(dentist._id);
    expect(saved.time).toBe('16:00');
    expect(saved.color).toBe('#ff0000');
    expect(saved.reminderOffsets).toEqual([7, 2]);
  });

  test('compromisso que se repete: a hora muda em todas as vezes e a resposta diz isso', async () => {
    const psi = await event({
      title: 'Psicólogo',
      date: new Date('2026-12-01T00:00:00Z'),
      recurring: true,
      recurrenceRule: { frequency: 'weekly', daysOfWeek: [2] },
    });
    aiReturns(({ context }) => ({
      actions: [action('updateEvent', { itemId: idIn(context.events, (e) => e.title === 'Psicólogo'), date: '2026-12-24', time: '16:00' })],
    }));

    const out = await send('muda o psicólogo para quinta às 16h');

    expect(out.reply).toBe('Mudei Psicólogo em todas as vezes, inclusive as que já passaram: agora toda quinta às 16h.');
    const saved = await Event.findById(psi._id);
    expect(saved.recurrenceRule.daysOfWeek).toEqual([4]);
    expect(saved.date.toISOString()).toBe('2026-12-03T00:00:00.000Z');
    expect(saved.time).toBe('16:00');
  });

  test('"o dentista é só meu" muda de quem ele é', async () => {
    const dentist = await event();
    aiReturns(({ context }) => ({
      actions: [action('updateEvent', { itemId: idIn(context.events, (e) => e.title === 'Dentista'), date: '2026-12-21', onlyFor: 'victor' })],
    }));

    const out = await send('o dentista é só meu');

    expect(out.reply).toBe('Mudei Dentista para segunda, 21/12, às 14h. Agora é só seu.');
    expect(String((await Event.findById(dentist._id)).onlyFor)).toBe(String(victor._id));
  });

  test('"cancela o dentista" e depois "Desfazer": some e volta igual', async () => {
    const dentist = await event({ onlyFor: maria._id });
    aiReturns(({ context }) => ({ actions: [action('deleteEvent', { itemId: idIn(context.events, (e) => e.title === 'Dentista') })] }));

    const out = await send('cancela o dentista');

    expect(out.reply).toBe('Apaguei Dentista de segunda, 21/12, às 14h.');
    expect(await Event.findById(dentist._id)).toBeNull();
    await undo({ team: 'principal', userId: victor._id, messageId: out.messageId });
    const back = await Event.findById(dentist._id);
    expect(back.time).toBe('14:00');
    expect(String(back.onlyFor)).toBe(String(maria._id));
  });

  test('"pagar vps 25 por mês, 12 meses": cria a conta; "paguei a vps" paga o primeiro mês', async () => {
    aiReturns({ actions: [action('createRecurringBill', { description: 'VPS', amount: 25, months: 12 })] });
    const created = await send('conta nova vps 25 mensal por 12 meses');

    expect(created.reply).toBe('Criei a conta VPS: R$ 25,00 por mês, 12 meses, de 17/12/2026 a 17/11/2027.');
    expect(await FinanceEntry.countDocuments({ description: 'VPS' })).toBe(12);

    aiReturns(({ context }) => ({ actions: [action('payFinanceEntry', { itemId: idIn(context.bills, (b) => b.label === 'VPS') })] }));
    const paid = await send('paguei a vps');

    expect(paid.reply).toBe('Marquei como paga: VPS de 17/12 (R$ 25,00).');
    const first = await FinanceEntry.findOne({ description: 'VPS' }).sort({ date: 1 });
    expect(first.paidAmount).toBe(25);
  });
});

describe('o contexto (UC15)', () => {
  test('traz parcelas, contas em aberto e categorias só do casal; contas e categorias sem valores', async () => {
    await moto();
    await moto({ team: 'outro', payments: [{ description: 'Parcela alheia', amount: 1, dueDate: '2026-12-20' }] });
    await FinanceCategory.create({ name: 'Mercado', type: 'despesa', team: 'principal' });
    await FinanceCategory.create({ name: 'Salário', type: 'receita', team: 'principal' });
    await FinanceCategory.create({ name: 'Alheia', type: 'despesa', team: 'outro' });
    await FinanceEntry.create({
      type: 'despesa',
      description: 'Internet',
      amount: 120,
      date: '2026-12-10',
      nature: 'fixa',
      paidBy: victor._id,
      creator: victor._id,
      team: 'principal',
    });
    await FinanceEntry.create({
      type: 'despesa',
      description: 'Internet alheia',
      amount: 1,
      date: '2026-12-10',
      nature: 'fixa',
      paidBy: victor._id,
      creator: victor._id,
      team: 'outro',
    });

    const { context } = await buildContext({ team: 'principal', senderId: victor._id, now: NOW });

    expect(context.vehicles.map((v) => v.name)).toEqual(['Moto']);
    expect(context.vehicles[0].payments.map((p) => p.label)).toEqual(['Parcela 7/24']);
    expect(context.bills).toEqual([{ id: 'B1', label: 'Internet', dueDate: '2026-12-10' }]);
    expect(context.financeCategories).toEqual(['Mercado']);
  });
});

describe('conferência e perguntas (UC16)', () => {
  test('parcela de veículo que não está no contexto não grava', async () => {
    await moto();
    aiReturns({ actions: [action('payVehiclePayment', { itemId: 'P9' })] });

    const out = await send('paguei a parcela');

    expect(out.outcome).toBe('not_understood');
    expect(await BotAction.countDocuments()).toBe(0);
  });

  test('sem dizer o veículo, com dois veículos pendentes, pergunta qual', async () => {
    await moto();
    const carro = await Vehicle.create({ name: 'Carro', creator: victor._id, team: 'principal' });
    await VehiclePayment.create({ vehicle: carro._id, description: 'IPVA', amount: 900, dueDate: new Date('2026-12-30T00:00:00Z'), creator: victor._id, team: 'principal' });
    aiReturns({ actions: [action('payVehiclePayment', {})] });

    const out = await send('paguei a parcela');

    expect(out.outcome).toBe('asked');
    expect(out.question.text).toBe('De qual veículo é a parcela: Moto ou Carro?');
    expect(await VehiclePayment.countDocuments({ status: 'pago' })).toBe(0);
  });

  test('dois compromissos candidatos viram pergunta; a resposta com a escolha apaga e fecha a pergunta', async () => {
    const first = await event();
    const second = await event({ date: new Date('2026-12-23T00:00:00Z'), time: '' });
    aiReturns(({ context }) => ({ actions: [action('deleteEvent', { itemId: idIn(context.events, (e) => e.date === '2026-12-21') })] }));

    const out = await send('cancela o dentista');

    expect(out.outcome).toBe('asked');
    expect(out.question.text).toBe('Qual Dentista: segunda, 21/12, às 14h ou quarta, 23/12?');
    expect(await Event.countDocuments()).toBe(2);

    aiReturns(({ context }) => ({ actions: [action('deleteEvent', { itemId: idIn(context.events, (e) => e.date === '2026-12-23') })] }));
    const answer = await send('o de quarta');

    expect(answer.outcome).toBe('done');
    expect(await Event.findById(second._id)).toBeNull();
    expect(await Event.findById(first._id)).not.toBeNull();
    expect(await BotPending.countDocuments()).toBe(0);
  });

  test('apagar compromisso que se repete sempre pergunta; "só a próxima" pula aquele dia e se desfaz', async () => {
    const psi = await event({
      title: 'Psicólogo',
      date: new Date('2026-12-01T00:00:00Z'),
      recurring: true,
      recurrenceRule: { frequency: 'weekly', daysOfWeek: [2] },
    });
    aiReturns(({ context }) => ({ actions: [action('deleteEvent', { itemId: idIn(context.events, (e) => e.title === 'Psicólogo') })] }));

    const out = await send('cancela o psicólogo');

    expect(out.outcome).toBe('asked');
    expect(out.question.text).toBe('Psicólogo se repete. Apago só a próxima (terça, 22/12) ou todas?');

    const sim = await send('sim');
    expect(sim.outcome).toBe('asked');

    const next = await send('só a próxima');
    expect(next.reply).toBe('Tirei só Psicólogo de terça, 22/12; as outras vezes continuam.');
    expect((await Event.findById(psi._id)).skippedDates).toEqual(['2026-12-22']);
    expect(aiSpy()).toHaveBeenCalledTimes(1);

    await undo({ team: 'principal', userId: victor._id, messageId: next.messageId });
    expect((await Event.findById(psi._id)).skippedDates).toEqual([]);
  });

  test('"todas" apaga a série', async () => {
    const psi = await event({
      title: 'Psicólogo',
      date: new Date('2026-12-01T00:00:00Z'),
      recurring: true,
      recurrenceRule: { frequency: 'weekly', daysOfWeek: [2] },
    });
    aiReturns(({ context }) => ({ actions: [action('deleteEvent', { itemId: idIn(context.events, (e) => e.title === 'Psicólogo') })] }));
    await send('cancela o psicólogo');

    const all = await send('todas');

    expect(all.reply).toBe('Apaguei Psicólogo, todas as vezes.');
    expect(await Event.findById(psi._id)).toBeNull();
  });

  test('pergunta de apagar que vence não apaga nada', async () => {
    await event({
      title: 'Psicólogo',
      date: new Date('2026-12-01T00:00:00Z'),
      recurring: true,
      recurrenceRule: { frequency: 'weekly', daysOfWeek: [2] },
    });
    aiReturns(({ context }) => ({ actions: [action('deleteEvent', { itemId: idIn(context.events, (e) => e.title === 'Psicólogo') })] }));
    await send('cancela o psicólogo');

    await sweepExpiredPending({ now: new Date(NOW.getTime() + PENDING_TTL_MS + 1000) });

    expect(await Event.countDocuments()).toBe(1);
    expect(await BotAction.countDocuments()).toBe(0);
  });

  test('apagar com confiança média pergunta antes; o "sim" apaga', async () => {
    const dentist = await event();
    aiReturns(({ context }) => ({
      decision: 'ask',
      actions: [{ ...action('deleteEvent', { itemId: idIn(context.events, (e) => e.title === 'Dentista') }), confidence: 'medium' }],
    }));

    const out = await send('acho que dá pra tirar o dentista');
    expect(out.question.text).toBe('Apago Dentista de segunda, 21/12, às 14h?');
    expect(await Event.findById(dentist._id)).not.toBeNull();

    await send('sim');
    expect(await Event.findById(dentist._id)).toBeNull();
  });

  test('compromisso de outro espaço é descartado', async () => {
    const alheio = await Event.create({ title: 'Dentista', date: new Date('2026-12-21T00:00:00Z'), creator: victor._id, team: 'outro' });
    aiReturns({ actions: [action('deleteEvent', { itemId: 'C1' })] });

    const out = await send('cancela o dentista');

    expect(out.outcome).toBe('not_understood');
    expect(await Event.findById(alheio._id)).not.toBeNull();
  });

  test('mudar o dia de um compromisso que se repete todo dia: recusa explicando', async () => {
    await event({ title: 'Remédio', date: new Date('2026-12-01T00:00:00Z'), recurring: true, recurrenceRule: { frequency: 'daily' } });
    aiReturns(({ context }) => ({
      actions: [action('updateEvent', { itemId: idIn(context.events, (e) => e.title === 'Remédio' && e.date === '2026-12-17'), date: '2026-12-18' })],
    }));

    const out = await send('muda o remédio pra amanhã');

    expect(out).toMatchObject({
      outcome: 'refused',
      reply: 'Remédio se repete; por aqui eu só mudo a hora de todas as vezes. Para mudar o dia, use o Calendário.',
    });
  });
});
