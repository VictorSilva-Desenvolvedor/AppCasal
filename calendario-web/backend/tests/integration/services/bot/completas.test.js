// As ações de acoes-completas pelo caminho inteiro do robô: a IA (de mentira)
// devolve o tipo, o código confere, executa, responde e o "Desfazer" devolve
// tudo como era. Corrigir e apagar tarefa e hábito, arquivar, pausar, corrigir
// gasto, marcar visto, km e manutenção do veículo e configurações.
const User = require('../../../../src/models/User');
const TaskItem = require('../../../../src/models/TaskItem');
const Habit = require('../../../../src/models/Habit');
const HabitCheckin = require('../../../../src/models/HabitCheckin');
const FinanceEntry = require('../../../../src/models/FinanceEntry');
const FinanceCategory = require('../../../../src/models/FinanceCategory');
const FinanceMonth = require('../../../../src/models/FinanceMonth');
const WatchlistItem = require('../../../../src/models/WatchlistItem');
const Vehicle = require('../../../../src/models/Vehicle');
const VehicleMaintenance = require('../../../../src/models/VehicleMaintenance');
const VehiclePayment = require('../../../../src/models/VehiclePayment');
const Settings = require('../../../../src/models/Settings');
const Routine = require('../../../../src/models/Routine');
const BotMessage = require('../../../../src/models/BotMessage');
const BotPending = require('../../../../src/models/BotPending');
const BotAction = require('../../../../src/models/BotAction');
const db = require('../../../helpers/db');
const { useFakeAi, aiReturns, action } = require('../../../helpers/fakeAi');
const { receive } = require('../../../../src/services/bot/receive');
const { undo } = require('../../../../src/services/bot/undo');
const { buildContext } = require('../../../../src/services/bot/buildContext');
const { createRoutine } = require('../../../../src/services/actions/routine');
const { makeActor } = require('../../../../src/services/actions/actor');
const { getToday } = require('../../../../src/services/today');
const { todayKeyInTimezone, zonedDateTime } = require('../../../../src/utils/dayKey');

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
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function send(text, { from = victor, now = NOW, ...rest } = {}) {
  n += 1;
  return receive({ team: 'principal', authorId: from._id, text, clientId: `c${n}`, now, ...rest });
}

function undoMsg(out, who = maria) {
  return undo({ team: 'principal', userId: who._id, messageId: out.messageId, now: NOW });
}

function idIn(list, pick) {
  const found = (list || []).find(pick);
  if (!found) throw new Error('item não está no contexto');
  return found.id;
}

const task = (extra = {}) =>
  TaskItem.create({
    title: 'Lavar louça',
    kind: 'diaria',
    period: 'noite',
    belongsTo: victor._id,
    createdBy: victor._id,
    lastResetKey: todayKeyInTimezone(),
    team: 'principal',
    ...extra,
  });

const habit = (extra = {}) =>
  Habit.create({ name: 'Academia', type: 'individual', owner: victor._id, createdBy: victor._id, team: 'principal', ...extra });

describe('tarefas', () => {
  // Lista de tarefas por período (28/12/2026): nada repetido, nada de erro.
  test('lista por período: a que já existe muda de período, a igual fica, a nova entra', async () => {
    const louca = await task();
    await task({ title: 'Escovar os dentes', period: 'manha' });
    aiReturns(({ context }) => ({
      actions: [
        action('createTask', { title: 'lavar louça', taskKind: 'diaria', period: 'tarde', owner: 'victor' }),
        action('createTask', { title: 'Escovar os dentes', taskKind: 'diaria', period: 'manha', owner: 'victor' }),
        action('updateTask', { itemId: idIn(context.tasks, (x) => x.title === 'Escovar os dentes'), period: 'manha' }),
        action('createTask', { title: 'Beber água', taskKind: 'diaria', period: 'tarde', owner: 'victor' }),
      ],
    }));

    const out = await send('Modificar tarefas\n\nPela manhã\nEscovar os dentes\n\nPela tarde\nLavar louça\nBeber água');

    expect(out.outcome).toBe('done');
    expect(out.reply).toContain('Passei Lavar louça para a tarde.');
    expect(out.reply).toContain('Escovar os dentes já está na lista, do mesmo jeito.');
    expect(out.reply).toContain('Escovar os dentes já estava assim.');
    expect((await TaskItem.findById(louca._id)).period).toBe('tarde');
    expect(await TaskItem.countDocuments({ title: /escovar/i })).toBe(1);
    expect(await TaskItem.countDocuments({ title: 'Beber água', period: 'tarde' })).toBe(1);
    expect(await TaskItem.countDocuments({ title: /louça/i })).toBe(1);
  });

  test('"muda a louça para de manhã": corrige, responde e o desfazer volta', async () => {
    const t = await task({ color: undefined });
    aiReturns(({ context }) => ({ actions: [action('updateTask', { itemId: idIn(context.tasks, (x) => x.title === 'Lavar louça'), period: 'manha' })] }));

    const out = await send('muda a louça para de manhã');

    expect(out.outcome).toBe('done');
    expect(out.reply).toBe('Corrigi a tarefa Lavar louça: agora fica de manhã.');
    expect((await TaskItem.findById(t._id)).period).toBe('manha');

    expect((await undoMsg(out)).status).toBe('undone');
    expect((await TaskItem.findById(t._id)).period).toBe('noite');
  });

  test('nome, tipo e dono juntos; vai para a lista do par', async () => {
    const t = await task();
    aiReturns(({ context }) => ({
      actions: [action('updateTask', { itemId: idIn(context.tasks, (x) => x.title === 'Lavar louça'), title: 'Lavar a louça', taskKind: 'unica', owner: 'maria' })],
    }));

    const out = await send('a louça agora é tarefa única da maria e chama lavar a louça');

    expect(out.reply).toBe('Corrigi a tarefa Lavar louça: o nome agora é Lavar a louça, agora é única e foi para a lista de Maria.');
    const saved = await TaskItem.findById(t._id);
    expect(saved).toMatchObject({ title: 'Lavar a louça', kind: 'unica', period: 'dia-todo' });
    expect(String(saved.belongsTo)).toBe(String(maria._id));
  });

  test('tarefa da lista do par que outra pessoa não criou: recusa com a regra do app', async () => {
    await task({ belongsTo: maria._id, createdBy: maria._id });
    aiReturns(({ context }) => ({ actions: [action('updateTask', { itemId: context.tasks[0].id, period: 'manha' })] }));
    const out = await send('muda a louça da maria pra manhã');
    expect(out).toMatchObject({ outcome: 'refused', reply: 'Não deu para corrigir tarefa: você só pode alterar itens da sua lista ou que você mesmo adicionou.' });
  });

  test('"apaga a tarefa da louça": apaga na hora e o desfazer recria igual, com o mesmo id', async () => {
    const t = await task({ order: 4 });
    aiReturns(({ context }) => ({ actions: [action('deleteTask', { itemId: context.tasks[0].id })] }));

    const out = await send('apaga a tarefa da louça');

    expect(out.reply).toBe('Apaguei a tarefa Lavar louça.');
    expect(await TaskItem.countDocuments()).toBe(0);

    const undone = await undoMsg(out);
    expect(undone.changes).toEqual(['a tarefa Lavar louça volta para a lista']);
    const back = await TaskItem.findById(t._id);
    expect(back).toMatchObject({ title: 'Lavar louça', kind: 'diaria', period: 'noite', order: 4 });
  });

  test('apagar com dúvida pergunta antes; o "sim" apaga', async () => {
    await task();
    aiReturns(({ context }) => ({ decision: 'ask', actions: [{ ...action('deleteTask', { itemId: context.tasks[0].id }), confidence: 'medium' }] }));

    const out = await send('tira a louça');

    expect(out.outcome).toBe('asked');
    expect(out.question.text).toBe('Apago a tarefa Lavar louça?');
    expect(await TaskItem.countDocuments()).toBe(1);

    const yes = await send('sim');
    expect(yes.reply).toBe('Apaguei a tarefa Lavar louça.');
    expect(await TaskItem.countDocuments()).toBe(0);
  });
});

describe('hábitos', () => {
  test('"academia só seg, qua e sex": muda os dias e o desfazer volta', async () => {
    const h = await habit();
    aiReturns(({ context }) => ({ actions: [action('updateHabit', { itemId: context.habits[0].id, daysOfWeek: [1, 3, 5] })] }));

    const out = await send('academia agora só seg qua e sex');

    expect(out.reply).toBe('Corrigi o hábito Academia: agora toda segunda, quarta e sexta.');
    expect((await Habit.findById(h._id)).frequency).toMatchObject({ kind: 'dias_semana', daysOfWeek: [1, 3, 5] });
    await undoMsg(out);
    expect((await Habit.findById(h._id)).frequency.kind).toBe('diario');
  });

  test('meta nova num hábito por quantidade; e nome', async () => {
    const h = await habit({ name: 'Água', type: 'casal', owner: null, goalType: 'quantitativo', targetValue: 8, unit: 'copos' });
    aiReturns(({ context }) => ({ actions: [action('updateHabit', { itemId: context.habits[0].id, quantity: 10, title: 'Beber água' })] }));

    const out = await send('aumenta a água pra 10 e chama de beber água');

    expect(out.reply).toBe('Corrigi o hábito Água: o nome agora é Beber água e a meta agora é 10 copos.');
    expect(await Habit.findById(h._id)).toMatchObject({ name: 'Beber água', targetValue: 10 });
  });

  test('meta num hábito de marcar feito é recusada', async () => {
    await habit();
    aiReturns(({ context }) => ({ actions: [action('updateHabit', { itemId: context.habits[0].id, quantity: 3 })] }));
    const out = await send('academia meta 3');
    expect(out.reply).toBe('Não deu para corrigir hábito: o hábito Academia não é por quantidade.');
  });

  test('só quem criou corrige (regra da tela)', async () => {
    await habit({ createdBy: maria._id });
    aiReturns(({ context }) => ({ actions: [action('updateHabit', { itemId: context.habits[0].id, title: 'Musculação' })] }));
    const out = await send('muda o nome da academia');
    expect(out.reply).toBe('Não deu para corrigir hábito: você só pode editar hábitos que você criou.');
  });

  test('arquivar: sai dos ativos e o desfazer reativa', async () => {
    const h = await habit();
    aiReturns(({ context }) => ({ actions: [action('archiveHabit', { itemId: context.habits[0].id })] }));

    const out = await send('para o hábito academia');

    expect(out.reply).toBe('Arquivei o hábito Academia; o histórico fica guardado.');
    expect((await Habit.findById(h._id)).active).toBe(false);
    await undoMsg(out);
    expect((await Habit.findById(h._id)).active).toBe(true);
  });

  test('apagar leva as marcações; o desfazer devolve o hábito e as marcações', async () => {
    const h = await habit({ currentStreak: 3 });
    const marks = [];
    for (const day of ['2026-12-15', '2026-12-16']) {
      marks.push(await HabitCheckin.create({ habit: h._id, user: victor._id, day, team: 'principal' }));
    }
    aiReturns(({ context }) => ({ actions: [action('deleteHabit', { itemId: context.habits[0].id })] }));

    const out = await send('apaga o hábito academia');

    expect(out.reply).toBe('Apaguei o hábito Academia e as marcações dele.');
    expect(await Habit.countDocuments()).toBe(0);
    expect(await HabitCheckin.countDocuments()).toBe(0);

    const undone = await undoMsg(out);
    expect(undone.changes).toEqual(['o hábito Academia volta com as 2 marcações']);
    expect(await Habit.findById(h._id)).toMatchObject({ name: 'Academia', currentStreak: 3 });
    expect((await HabitCheckin.find().sort({ day: 1 })).map((c) => String(c._id))).toEqual(marks.map((m) => String(m._id)));
  });

  test('hábito de rotina não é apagado', async () => {
    await createRoutine(makeActor({ userId: victor._id, team: 'principal' }), { name: 'Terapia', daysOfWeek: [4], time: '18:00' }, { now: NOW });
    aiReturns(({ context }) => ({ actions: [action('deleteHabit', { itemId: context.habits[0].id })] }));
    const out = await send('apaga o hábito terapia');
    expect(out.reply).toBe('Não deu para apagar hábito: este hábito guarda o histórico de uma rotina e não pode ser excluído.');
  });
});

describe('pausa', () => {
  test('"sem academia essa semana": pausa até domingo, some do Meu dia e volta sozinha', async () => {
    const h = await habit();
    aiReturns(({ context }) => ({ actions: [action('pauseItem', { itemId: context.habits[0].id })] }));

    const out = await send('sem academia essa semana');

    expect(out.reply).toBe(
      'Pausei o hábito Academia até domingo, 20/12: não aparece, não avisa e não conta na sequência. Volta sozinho em 21/12.'
    );
    const saved = await Habit.findById(h._id);
    expect(saved.pauses.map((p) => [p.from, p.to])).toEqual([['2026-12-17', '2026-12-20']]);
    expect((await getToday({ team: 'principal', userId: victor._id, now: NOW })).habits).toEqual([]);
    expect((await getToday({ team: 'principal', userId: victor._id, now: zonedDateTime('2026-12-21', '10:00') })).habits).toHaveLength(1);

    // O contexto seguinte diz até quando está pausado.
    const { context } = await buildContext({ team: 'principal', senderId: victor._id, now: NOW });
    expect(context.habits[0].pausedUntil).toBe('2026-12-20');

    await undoMsg(out);
    expect((await Habit.findById(h._id)).pauses).toHaveLength(0);
  });

  test('tarefa com o período dito', async () => {
    const t = await task();
    aiReturns(({ context }) => ({ actions: [action('pauseItem', { itemId: context.tasks[0].id, date: '2026-12-18', until: '2026-12-22' })] }));

    const out = await send('tira a louça de sexta até terça');

    expect(out.reply).toBe(
      'Pausei a tarefa Lavar louça de sexta, 18/12 a terça, 22/12: não aparece nas listas nem nos avisos. Volta sozinha em 23/12.'
    );
    expect((await TaskItem.findById(t._id)).pauses[0]).toMatchObject({ from: '2026-12-18', to: '2026-12-22' });
  });

  test('pausa que termina antes de começar é descartada na conferência', async () => {
    await task();
    aiReturns(({ context }) => ({ actions: [action('pauseItem', { itemId: context.tasks[0].id, date: '2026-12-20', until: '2026-12-18' })] }));
    const out = await send('pausa a louça');
    expect(out.outcome).toBe('not_understood');
    expect((await TaskItem.findOne()).pauses).toHaveLength(0);
  });

  test('o hábito de uma rotina pula as semanas da rotina', async () => {
    const { routine } = await createRoutine(makeActor({ userId: victor._id, team: 'principal' }), { name: 'Terapia', daysOfWeek: [4], time: '18:00' }, { now: NOW });
    aiReturns(({ context }) => ({ actions: [action('pauseItem', { itemId: context.habits[0].id, until: '2026-12-27' })] }));

    const out = await send('sem terapia essa semana e a próxima');

    expect(out.reply).toBe(
      'Pulei a semana de 14/12 de Terapia: ela não conta nem quebra a sequência. Pulei a semana de 21/12 de Terapia: ela não conta nem quebra a sequência.'
    );
    expect((await Routine.findById(routine._id)).skippedWeeks).toEqual(['2026-12-14', '2026-12-21']);
    await undoMsg(out);
    expect((await Routine.findById(routine._id)).skippedWeeks).toEqual([]);
  });
});

describe('gastos', () => {
  async function expense(extra = {}) {
    return FinanceEntry.create({
      type: 'despesa',
      description: 'Mercado',
      amount: 54.9,
      paidAmount: 54.9,
      date: new Date('2026-12-16T00:00:00Z'),
      paidBy: victor._id,
      creator: victor._id,
      team: 'principal',
      ...extra,
    });
  }

  test('o contexto traz os últimos gastos, o mais novo como G1, sem valor', async () => {
    await expense({ description: 'Padaria', createdAt: new Date('2026-12-15T12:00:00Z') });
    await expense({ createdAt: new Date('2026-12-16T12:00:00Z') });
    const { context, refs } = await buildContext({ team: 'principal', senderId: victor._id, now: NOW });
    expect(context.expenses).toEqual([
      { id: 'G1', label: 'Mercado', date: '2026-12-16', paidBy: 'victor', category: null },
      { id: 'G2', label: 'Padaria', date: '2026-12-16', paidBy: 'victor', category: null },
    ]);
    expect(JSON.stringify(context.expenses)).not.toContain('54');
    expect(refs.items.G1.model).toBe('FinanceEntry');
  });

  test('"o mercado foi 45": valor novo, continua pago; o desfazer volta', async () => {
    const e = await expense();
    aiReturns(({ context }) => ({ actions: [action('updateFinanceEntry', { itemId: context.expenses[0].id, amount: 45 })] }));

    const out = await send('o último gasto foi 45, não 54,90');

    expect(out.reply).toBe('Corrigi o gasto Mercado: agora é R$ 45,00.');
    expect(await FinanceEntry.findById(e._id)).toMatchObject({ amount: 45, paidAmount: 45 });
    await undoMsg(out);
    expect(await FinanceEntry.findById(e._id)).toMatchObject({ amount: 54.9, paidAmount: 54.9 });
  });

  test('data, categoria e quem pagou', async () => {
    const e = await expense();
    const cat = await FinanceCategory.create({ name: 'Supermercado', type: 'despesa', team: 'principal' });
    aiReturns(({ context }) => ({
      actions: [action('updateFinanceEntry', { itemId: context.expenses[0].id, date: '2026-12-15', financeCategory: 'supermercado', paidBy: 'maria' })],
    }));

    const out = await send('o mercado foi terça, categoria supermercado, e a maria que pagou');

    expect(out.reply).toBe('Corrigi o gasto Mercado: a data agora é 15/12, a categoria agora é Supermercado e pago por Maria.');
    const saved = await FinanceEntry.findById(e._id);
    expect(saved.date.toISOString()).toBe('2026-12-15T00:00:00.000Z');
    expect(String(saved.category)).toBe(String(cat._id));
    expect(String(saved.paidBy)).toBe(String(maria._id));
  });

  test('mês fechado recusa', async () => {
    await expense();
    await FinanceMonth.create({ month: 12, year: 2026, status: 'fechado', team: 'principal' });
    aiReturns(({ context }) => ({ actions: [action('updateFinanceEntry', { itemId: context.expenses[0].id, amount: 45 })] }));
    const out = await send('o mercado foi 45');
    expect(out.reply).toBe('Não deu para corrigir gasto: este mês está finalizado — reabra o mês para editar lançamentos.');
  });
});

describe('watchlist', () => {
  test('"já vimos Duna": marca visto, sai do contexto e o desfazer volta', async () => {
    const item = await WatchlistItem.create({ title: 'Duna', type: 'filme', creator: victor._id, team: 'principal' });
    await WatchlistItem.create({ title: 'Visto antes', type: 'filme', status: 'visto_ouvido', creator: victor._id, team: 'principal' });
    aiReturns(({ context }) => ({ actions: [action('markWatched', { itemId: idIn(context.watchlist, (w) => w.title === 'Duna') })] }));

    const out = await send('já vimos duna');

    expect(out.reply).toBe('Marquei Duna como visto.');
    expect((await WatchlistItem.findById(item._id)).status).toBe('visto_ouvido');
    const { context } = await buildContext({ team: 'principal', senderId: victor._id, now: NOW });
    expect(context.watchlist).toEqual([]);
    await undoMsg(out);
    expect((await WatchlistItem.findById(item._id)).status).toBe('quero_ver');
  });
});

describe('veículo', () => {
  async function moto(extra = {}) {
    return Vehicle.create({ name: 'Moto', currentOdometer: 30000, creator: victor._id, team: 'principal', ...extra });
  }

  test('veículo sem parcela também entra no contexto, com o km', async () => {
    await moto();
    const { context } = await buildContext({ team: 'principal', senderId: victor._id, now: NOW });
    expect(context.vehicles).toEqual([{ id: 'V1', name: 'Moto', odometer: 30000, payments: [] }]);
  });

  test('"a moto tá com 32.500 km": atualiza, guarda o anterior e o desfazer volta', async () => {
    const v = await moto();
    aiReturns({ actions: [action('updateOdometer', { itemId: 'V1', odometer: 32500 })] });

    const out = await send('a moto tá com 32.500 km');

    expect(out.reply).toBe('Atualizei o km de Moto: 32.500 km.');
    const saved = await Vehicle.findById(v._id);
    expect(saved.currentOdometer).toBe(32500);
    expect(saved.odometerHistory[0].value).toBe(30000);
    await undoMsg(out);
    const back = await Vehicle.findById(v._id);
    expect(back.currentOdometer).toBe(30000);
    expect(back.odometerHistory).toHaveLength(0);
  });

  test('manutenção pendente parecida: conclui, sobe o km e cria a próxima; o desfazer volta tudo', async () => {
    const v = await moto();
    const oil = await VehicleMaintenance.create({
      vehicle: v._id,
      title: 'Trocar óleo',
      category: 'oleo',
      recurrenceKm: 3000,
      creator: victor._id,
      team: 'principal',
    });
    aiReturns({ actions: [action('registerMaintenance', { itemId: 'V1', title: 'Troca de óleo', amount: 250, odometer: 31000 })] });

    const out = await send('troquei o óleo da moto com 31 mil, 250 reais');

    expect(out.reply).toBe('Marquei como feita a manutenção Trocar óleo de Moto (31.000 km, R$ 250,00). O km de Moto foi para 31.000 km.');
    expect(await VehicleMaintenance.findById(oil._id)).toMatchObject({ status: 'concluido', completedOdometer: 31000, cost: 250 });
    const next = await VehicleMaintenance.findOne({ _id: { $ne: oil._id } });
    expect(next).toMatchObject({ status: 'pendente', dueOdometer: 34000 });
    expect((await Vehicle.findById(v._id)).currentOdometer).toBe(31000);

    await undoMsg(out);
    expect(await VehicleMaintenance.findById(oil._id)).toMatchObject({ status: 'pendente', completedOdometer: null, cost: null });
    expect(await VehicleMaintenance.countDocuments()).toBe(1);
    expect((await Vehicle.findById(v._id)).currentOdometer).toBe(30000);
  });

  test('sem pendente parecida: anota uma já feita; o desfazer apaga', async () => {
    await moto();
    aiReturns({ actions: [action('registerMaintenance', { itemId: 'V1', title: 'Lavagem', amount: 40 })] });

    const out = await send('lavei a moto, 40 reais');

    expect(out.reply).toBe('Anotei a manutenção Lavagem de Moto (R$ 40,00).');
    expect(await VehicleMaintenance.findOne()).toMatchObject({ status: 'concluido', category: 'outros', cost: 40 });
    await undoMsg(out);
    expect(await VehicleMaintenance.countDocuments()).toBe(0);
  });

  test('pagar parcela sem dizer o veículo não pergunta "qual" por causa de veículo sem parcela', async () => {
    const v = await moto();
    await moto({ name: 'Carro' });
    await VehiclePayment.create({ vehicle: v._id, description: 'Parcela 1/2', amount: 100, dueDate: new Date('2026-12-20T00:00:00Z'), creator: victor._id, team: 'principal' });
    aiReturns({ actions: [action('payVehiclePayment', {})] });
    const out = await send('paguei a parcela');
    expect(out.outcome).toBe('done');
  });
});

describe('configurações', () => {
  test('"desliga os avisos de hábitos": desliga a família só de quem pediu; o desfazer volta', async () => {
    aiReturns({ actions: [action('updateNoticeSettings', { noticeFamily: 'habitos', enabled: false })] });

    const out = await send('para de me avisar dos hábitos');

    expect(out.reply).toBe('Pronto: desliguei os avisos de hábitos.');
    const mine = await Settings.findOne({ user: victor._id });
    expect(mine.notify.families.B).toBe(false);
    expect(await Settings.findOne({ user: maria._id })).toBeNull();

    await undoMsg(out);
    const back = await Settings.findOne({ user: victor._id });
    expect(back.notify.savedAt).toBeNull();
  });

  test('quantidade, tom e silêncio à noite numa mensagem', async () => {
    aiReturns({ actions: [action('updateNoticeSettings', { noticeLevel: 'essencial', tone: 'direto', quietStart: '23:00' })] });

    const out = await send('menos avisos, fala direto e o silêncio começa 23h');

    expect(out.reply).toBe(
      'Pronto: a quantidade de avisos agora é Essencial, os avisos agora falam no tom direto e o silêncio à noite começa às 23h.'
    );
    const saved = await Settings.findOne({ user: victor._id });
    expect(saved.notify).toMatchObject({ level: 'essencial', tone: 'direto' });
    expect(saved.quietStart).toBe('23:00');
  });

  test('já estava assim: recusa sem gravar', async () => {
    aiReturns({ actions: [action('updateNoticeSettings', { quietEnabled: true })] });
    const out = await send('liga o silêncio à noite');
    expect(out.reply).toBe('Não deu para mudar os avisos: já está assim.');
    expect(await BotAction.countDocuments()).toBe(0);
  });

  test('"modo escuro, cor verde": grava no servidor e o desfazer volta', async () => {
    aiReturns({ actions: [action('updateAppearance', { themeMode: 'escuro', colorTheme: 'green' })] });

    const out = await send('coloca no modo escuro com a cor verde');

    expect(out.reply).toBe('Mudei a aparência: tema escuro e cor Verde.');
    expect(await Settings.findOne({ user: victor._id })).toMatchObject({ theme: 'dark', colorTheme: 'green' });
    await undoMsg(out);
    expect(await Settings.findOne({ user: victor._id })).toMatchObject({ theme: 'light', colorTheme: 'indigo' });
  });
});
