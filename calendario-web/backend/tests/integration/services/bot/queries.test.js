// consultas-do-robo: as consultas no banco de mentira (UC6, UC7, UC10 a UC14).
const User = require('../../../../src/models/User');
const Event = require('../../../../src/models/Event');
const TaskItem = require('../../../../src/models/TaskItem');
const FinanceEntry = require('../../../../src/models/FinanceEntry');
const Vehicle = require('../../../../src/models/Vehicle');
const FinanceCategory = require('../../../../src/models/FinanceCategory');
const Habit = require('../../../../src/models/Habit');
const HabitCheckin = require('../../../../src/models/HabitCheckin');
const WatchlistItem = require('../../../../src/models/WatchlistItem');
const VehiclePayment = require('../../../../src/models/VehiclePayment');
const BotMessage = require('../../../../src/models/BotMessage');
const BotAction = require('../../../../src/models/BotAction');
const db = require('../../../helpers/db');
const { useFakeAi, aiReturns, aiSpy, action } = require('../../../helpers/fakeAi');
const { queryEvents } = require('../../../../src/services/bot/queries/events');
const { receive } = require('../../../../src/services/bot/receive');

useFakeAi();

// Segunda, 21/12/2026, 10h em São Paulo.
const NOW = new Date('2026-12-21T13:00:00Z');
let n = 0;

function send(text, { from, ...rest } = {}) {
  n += 1;
  return receive({ team: 'principal', authorId: (from || victor)._id, text, clientId: `q${n}`, now: NOW, ...rest });
}

let victor;
let maria;

beforeAll(async () => {
  await db.connect();
  await BotMessage.init();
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

function event(fields) {
  return Event.create({ creator: victor._id, team: 'principal', ...fields });
}

const app = { where: 'app' };

describe('compromissos (UC6)', () => {
  test('série semanal uma vez por dia, dia pulado fora, ordem por dia e hora', async () => {
    await event({
      title: 'Natação',
      date: new Date('2026-12-01T00:00:00Z'),
      time: '07:00',
      recurring: true,
      recurrenceRule: { frequency: 'weekly', daysOfWeek: [2, 4] },
      skippedDates: ['2026-12-24'],
    });
    await event({ title: 'Dentista', date: new Date('2026-12-22T00:00:00Z'), time: '15:00' });
    await event({ title: 'Ceia', date: new Date('2026-12-24T00:00:00Z') });
    const { items } = await queryEvents({ team: 'principal', from: '2026-12-21', to: '2026-12-27', audience: app });
    expect(items.map((i) => `${i.day} ${i.time} ${i.title}`)).toEqual([
      '2026-12-22 07:00 Natação',
      '2026-12-22 15:00 Dentista',
      '2026-12-24  Ceia',
    ]);
  });

  test('compromisso de rotina aparece', async () => {
    await event({ title: 'Terapia', date: new Date('2026-12-23T00:00:00Z'), time: '18:00', routine: victor._id, onlyFor: victor._id });
    const { items } = await queryEvents({ team: 'principal', from: '2026-12-21', to: '2026-12-27', audience: app });
    expect(items.map((i) => i.title)).toEqual(['Terapia']);
  });

  test('"só da Clara": aparece no app; no grupo só quando ela pergunta', async () => {
    await event({ title: 'Manicure', date: new Date('2026-12-23T00:00:00Z'), onlyFor: maria._id });
    await event({ title: 'Cinema', date: new Date('2026-12-23T00:00:00Z') });
    const range = { team: 'principal', from: '2026-12-21', to: '2026-12-27' };
    expect((await queryEvents({ ...range, audience: app })).items).toHaveLength(2);
    const victorAsks = await queryEvents({ ...range, audience: { where: 'group', askerId: String(victor._id) } });
    expect(victorAsks.items.map((i) => i.title)).toEqual(['Cinema']);
    const mariaAsks = await queryEvents({ ...range, audience: { where: 'group', askerId: String(maria._id) } });
    expect(mariaAsks.items.map((i) => i.title).sort()).toEqual(['Cinema', 'Manicure']);
  });

  test('outro espaço nunca aparece', async () => {
    await Event.create({ title: 'Alheio', date: new Date('2026-12-23T00:00:00Z'), creator: victor._id, team: 'teste' });
    const { items } = await queryEvents({ team: 'principal', from: '2026-12-21', to: '2026-12-27', audience: app });
    expect(items).toEqual([]);
  });
});

describe('o motor responde (UC7)', () => {
  test('"Quais eventos dessa semana?": responde a lista, desfecho "answered", sem ação', async () => {
    await event({ title: 'Dentista', date: new Date('2026-12-22T00:00:00Z'), time: '15:00' });
    await event({ title: 'Aniversário da Ana', date: new Date('2026-12-25T00:00:00Z') });
    aiReturns({ actions: [action('query', { subject: 'events', range: 'this_week' })] });

    const out = await send('Quais eventos dessa semana?');

    expect(out).toMatchObject({ outcome: 'answered', question: null, actions: [] });
    expect(out.reply).toBe('Esta semana (seg 21/12 a dom 27/12):\n- Dentista, ter 22/12, às 15h\n- Aniversário da Ana, sex 25/12');
    expect(await BotAction.countDocuments()).toBe(0);
    expect(await BotMessage.findById(out.messageId)).toMatchObject({ outcome: 'answered', reply: out.reply });
    expect(aiSpy()).toHaveBeenCalledTimes(1);
  });

  test('lista vazia responde "nada marcado"', async () => {
    aiReturns({ actions: [action('query', { subject: 'events', range: 'tomorrow' })] });
    const out = await send('o que tem amanhã?');
    expect(out).toMatchObject({ outcome: 'answered', reply: 'Nada marcado amanhã (ter 22/12).' });
  });

  test('mais de 8 itens vira "e mais N"', async () => {
    for (let i = 0; i < 10; i += 1) await event({ title: `Item ${i}`, date: new Date('2026-12-23T00:00:00Z'), time: `1${i}:00` });
    aiReturns({ actions: [action('query', { subject: 'events', range: 'day', date: '2026-12-23' })] });
    const out = await send('o que tem dia 23?');
    const lines = out.reply.split('\n');
    expect(lines).toHaveLength(10);
    expect(lines[9]).toBe('e mais 2 (veja no Calendário)');
  });

  test('pedido e pergunta juntos: cria e responde, com o novo na lista', async () => {
    await event({ title: 'Mercado', date: new Date('2026-12-25T00:00:00Z'), time: '09:00' });
    aiReturns({
      actions: [
        action('createEvent', { title: 'Dentista', date: '2026-12-25', time: '10:00', recurrence: 'none' }),
        action('query', { subject: 'events', range: 'day', date: '2026-12-25' }),
      ],
    });
    const out = await send('marca dentista sexta 10h e me diz o que mais tem sexta');
    expect(out.outcome).toBe('done');
    expect(out.actions).toHaveLength(1);
    expect(out.reply).toBe('Marquei Dentista para sexta, 25/12, às 10h.\n\nSexta, 25/12:\n- Mercado, às 9h\n- Dentista, às 10h');
  });

  test('assunto "other": diz o que o robô consulta', async () => {
    aiReturns({ actions: [action('query', { subject: 'other' })] });
    const out = await send('vai chover amanhã?');
    expect(out.outcome).toBe('answered');
    expect(out.reply).toBe(
      'Isso eu ainda não consulto. Consulto compromissos, tarefas, contas e parcelas, gastos do mês, hábitos e a lista de filmes e séries.'
    );
  });

  test('a mesma mensagem reenviada devolve a resposta guardada, sem nova chamada', async () => {
    aiReturns({ actions: [action('query', { subject: 'events', range: 'tomorrow' })] });
    const first = await send('o que tem amanhã?', { clientId: 'igual' });
    const again = await send('o que tem amanhã?', { clientId: 'igual' });
    expect(again).toEqual(first);
    expect(aiSpy()).toHaveBeenCalledTimes(1);
  });

  test('a frase de ajuda lista o que já consulta', async () => {
    aiReturns({ decision: 'ignore' });
    const out = await send('qual o saldo do banco?');
    expect(out.reply).toContain('respondo perguntas sobre compromissos');
  });
});

describe('tarefas (UC10)', () => {
  function task(fields) {
    return TaskItem.create({ team: 'principal', createdBy: victor._id, belongsTo: victor._id, kind: 'unica', ...fields });
  }

  test('as abertas da lista de quem perguntou; diária feita hoje e de rotina não aparecem', async () => {
    await task({ title: 'Comprar pão' });
    await task({ title: 'Arrumar a cama', kind: 'diaria', period: 'manha' });
    await task({ title: 'Lavar a louça', kind: 'diaria', completed: true, completedAt: NOW });
    await task({ title: 'Terapia', kind: 'semanal', routine: victor._id });
    await task({ title: 'Da Maria', belongsTo: maria._id });
    aiReturns({ actions: [action('query', { subject: 'tasks' })] });
    const out = await send('tenho alguma tarefa pendente?');
    expect(out).toMatchObject({ outcome: 'answered', reply: 'Tarefas abertas na sua lista:\n- Comprar pão\n- Arrumar a cama (hoje)' });
  });

  test('"e as da Maria?" no app mostra as dela', async () => {
    await task({ title: 'Pagar a luz', belongsTo: maria._id });
    aiReturns({ actions: [action('query', { subject: 'tasks', person: 'maria' })] });
    const out = await send('e as tarefas da Maria?');
    expect(out.reply).toBe('Tarefas abertas na lista de Maria:\n- Pagar a luz');
  });

  test('a resposta leva a lista marcável com os ids (consultas-do-robo, 23/12)', async () => {
    const pao = await task({ title: 'Comprar pão' });
    const cama = await task({ title: 'Arrumar a cama', kind: 'diaria', period: 'manha' });
    aiReturns({ actions: [action('query', { subject: 'tasks' })] });
    const out = await send('me dê as tarefas de hoje');
    expect(out.checklists).toEqual([
      expect.objectContaining({
        list: 'tasks',
        title: 'Tarefas abertas na sua lista:',
        personId: String(victor._id),
        items: [
          expect.objectContaining({ kind: 'task', id: String(pao._id), title: 'Comprar pão', done: false, checkable: true }),
          expect.objectContaining({ kind: 'task', id: String(cama._id), title: 'Arrumar a cama', note: 'hoje', done: false }),
        ],
      }),
    ]);
    expect(out.reply).toContain(out.checklists[0].text);
    const saved = await BotMessage.findById(out.messageId);
    expect(saved.result.checklists).toHaveLength(1);
  });

  test('lista vazia não tem lista marcável', async () => {
    aiReturns({ actions: [action('query', { subject: 'tasks' })] });
    expect((await send('tenho tarefa?')).checklists).toEqual([]);
  });

  test('lista vazia responde também', async () => {
    aiReturns({ actions: [action('query', { subject: 'tasks' })] });
    expect((await send('tenho tarefa?')).reply).toBe('Nenhuma tarefa aberta na sua lista.');
  });

  test('no grupo, a lista do par fica só no app', async () => {
    await task({ title: 'Pagar a luz', belongsTo: maria._id });
    aiReturns({ actions: [action('query', { subject: 'tasks', person: 'maria' })] });
    const out = await send('e as tarefas da Maria?', { source: 'whatsapp', group: { questionsAllowed: true } });
    expect(out.reply).toBe('As tarefas de Maria eu mostro só no app.');
  });
});

describe('contas e parcelas (UC11)', () => {
  function bill(fields) {
    return FinanceEntry.create({ team: 'principal', type: 'despesa', nature: 'fixa', paidBy: victor._id, creator: victor._id, ...fields });
  }

  test('em aberto no período, atrasadas primeiro, com valor; série mostra só a próxima em aberto', async () => {
    const root = await bill({ description: 'Internet', amount: 120, date: new Date('2026-12-23T12:00:00Z') });
    await bill({ description: 'Internet', amount: 120, date: new Date('2027-01-23T12:00:00Z'), recurringRootId: root._id });
    await bill({ description: 'Luz', amount: 90, paidAmount: 30, date: new Date('2026-12-15T12:00:00Z') });
    await bill({ description: 'Água', amount: 50, paidAmount: 50, date: new Date('2026-12-22T12:00:00Z') });
    await bill({ description: 'Seguro', amount: 300, date: new Date('2027-02-10T12:00:00Z') });
    await bill({ description: 'Mercado', amount: 200, nature: 'unica', date: new Date('2026-12-22T12:00:00Z') });
    const moto = await Vehicle.create({ name: 'Moto', team: 'principal', creator: victor._id });
    await VehiclePayment.create({ vehicle: moto._id, description: 'Parcela 7/24', amount: 612, dueDate: new Date('2026-12-26T00:00:00Z'), team: 'principal', creator: victor._id });
    await VehiclePayment.create({ vehicle: moto._id, description: 'Parcela 6/24', amount: 612, dueDate: new Date('2026-11-26T00:00:00Z'), status: 'pago', team: 'principal', creator: victor._id });
    aiReturns({ actions: [action('query', { subject: 'bills', range: 'this_week' })] });

    const out = await send('quais contas vencem essa semana?');

    expect(out.reply).toBe(
      'Contas e parcelas a pagar até dom 27/12:\n' +
        '- Luz, venceu ter 15/12 (atrasada): R$ 60,00\n' +
        '- Internet, vence qua 23/12: R$ 120,00\n' +
        '- Parcela 7/24 de Moto, vence sáb 26/12: R$ 612,00'
    );
  });

  test('sem período: os próximos 30 dias; nada a pagar responde também', async () => {
    aiReturns({ actions: [action('query', { subject: 'bills' })] });
    expect((await send('tem conta pra pagar?')).reply).toBe('Nenhuma conta ou parcela a pagar até qua 20/01.');
  });
});

describe('gastos do mês (UC12)', () => {
  function spent(fields) {
    return FinanceEntry.create({ team: 'principal', type: 'despesa', nature: 'unica', paidBy: victor._id, creator: victor._id, ...fields });
  }

  async function seed() {
    const casa = await FinanceCategory.create({ name: 'Casa', type: 'despesa', team: 'principal' });
    const lazer = await FinanceCategory.create({ name: 'Lazer', type: 'despesa', team: 'principal' });
    const mercado = await FinanceCategory.create({ name: 'Mercado', type: 'despesa', team: 'principal' });
    const saude = await FinanceCategory.create({ name: 'Saúde', type: 'despesa', team: 'principal' });
    await spent({ description: 'Aluguel', amount: 1500, paidAmount: 1500, category: casa._id, date: '2026-12-01' });
    await spent({ description: 'Luz', amount: 200, category: casa._id, date: '2026-12-20', nature: 'fixa' });
    await spent({ description: 'Feira', amount: 300, paidAmount: 300, category: mercado._id, date: '2026-12-10' });
    await spent({ description: 'Cinema', amount: 80, paidAmount: 80, category: lazer._id, date: '2026-12-31' });
    await spent({ description: 'Remédio', amount: 50, paidAmount: 50, category: saude._id, date: '2026-12-15' });
    await spent({ description: 'Sofá novo', amount: 3000, date: '2026-12-12', wishType: 'desejo' });
    await spent({ description: 'Janeiro', amount: 999, paidAmount: 999, date: '2027-01-01' });
    await FinanceEntry.create({ type: 'receita', description: 'Salário', amount: 5000, date: '2026-12-05', paidBy: victor._id, creator: victor._id, team: 'principal' });
  }

  test('pagos de lançados e as 3 maiores categorias; Comodidades e outro mês fora', async () => {
    await seed();
    aiReturns({ actions: [action('query', { subject: 'spending', range: 'this_month' })] });
    const out = await send('quanto a gente gastou esse mês?');
    expect(out.reply).toBe(
      [
        'Finanças em dezembro de 2026:',
        '- Ganhos: R$ 5.000,00',
        '- Gastos: R$ 2.130,00 (R$ 1.930,00 pagos)',
        '- Saldo: R$ 2.870,00',
        '',
        'Maiores gastos por categoria:',
        '- Casa: R$ 1.700,00',
        '- Mercado: R$ 300,00',
        '- Lazer: R$ 80,00',
        '',
        'Lançamentos:',
        '- ter 01/12 Aluguel: R$ 1.500,00 (pago)',
        '- sáb 05/12 Salário: R$ 5.000,00 (ganho)',
        '- qui 10/12 Feira: R$ 300,00 (pago)',
        '- ter 15/12 Remédio: R$ 50,00 (pago)',
        '- dom 20/12 Luz: R$ 200,00 (a pagar)',
        '- qui 31/12 Cinema: R$ 80,00 (pago)',
      ].join('\n')
    );
  });

  // 28/12/2026: "como estão as finanças da Clara em janeiro? faça em lista".
  test('com pessoa dita: só os lançamentos dela; ganho com data adiante fica a receber', async () => {
    await seed();
    await FinanceEntry.create({ type: 'receita', description: 'Salário', amount: 2450, date: '2027-01-01', paidBy: maria._id, creator: maria._id, team: 'principal' });
    await FinanceEntry.create({ type: 'despesa', description: 'Curso', amount: 300, date: '2027-01-10', paidBy: maria._id, creator: maria._id, team: 'principal' });
    aiReturns({ actions: [action('query', { subject: 'spending', range: 'next_month', person: 'maria' })] });
    const out = await send('como estão as finanças da maria em janeiro? faça em lista');
    expect(out.reply).toBe(
      [
        'Finanças de Maria em janeiro de 2027:',
        '- Ganhos: R$ 2.450,00',
        '- Gastos: R$ 300,00 (R$ 0,00 pagos)',
        '- Saldo: R$ 2.150,00',
        '',
        'Maiores gastos por categoria:',
        '- Sem categoria: R$ 300,00',
        '',
        'Lançamentos:',
        '- sex 01/01 Salário: R$ 2.450,00 (ganho a receber)',
        '- dom 10/01 Curso: R$ 300,00 (a pagar)',
      ].join('\n')
    );
  });

  test('o mês é o de São Paulo: 31/12 às 23h ainda é dezembro; 1º/1 às 0h30 já é janeiro', async () => {
    await seed();
    aiReturns({ actions: [action('query', { subject: 'spending' })] });
    const dec = await send('quanto gastamos?', { now: new Date('2027-01-01T02:00:00Z') });
    expect(dec.reply).toMatch(/^Finanças em dezembro de 2026/);
    const jan = await send('quanto gastamos?', { now: new Date('2027-01-01T03:30:00Z') });
    expect(jan.reply).toMatch(/^Finanças em janeiro de 2027:\n- Ganhos: R\$ 0,00\n- Gastos: R\$ 999,00 \(R\$ 999,00 pagos\)/);
    expect(jan.reply).toContain('- sex 01/01 Janeiro: R$ 999,00 (pago)');
  });

  test('mês sem despesa responde também', async () => {
    aiReturns({ actions: [action('query', { subject: 'spending' })] });
    expect((await send('quanto gastamos?')).reply).toBe('Nada lançado em dezembro de 2026.');
  });
});

describe('hábitos (UC13)', () => {
  function habit(fields) {
    return Habit.create({ team: 'principal', createdBy: victor._id, type: 'casal', ...fields });
  }

  async function seed() {
    const academia = await habit({ name: 'Academia', currentStreak: 5 });
    await habit({ name: 'Leitura', type: 'individual', owner: victor._id });
    await habit({ name: 'Yoga', type: 'individual', owner: maria._id });
    await habit({ name: 'Natação', frequency: { kind: 'dias_semana', daysOfWeek: [2, 4] } });
    await HabitCheckin.create({ habit: academia._id, user: victor._id, day: '2026-12-21', team: 'principal' });
  }

  test('feitos hoje e os que faltam, com a sequência; só os que valem hoje', async () => {
    await seed();
    aiReturns({ actions: [action('query', { subject: 'habits', range: 'today' })] });
    const out = await send('já fiz todos os hábitos hoje?');
    expect(out.reply).toBe('Hábitos hoje: 1 de 2 feitos.\n- Academia: feito (sequência de 5)\n- Leitura: falta');
  });

  test('no app, os da Maria quando a pergunta cita ela; no grupo, sempre os de quem perguntou', async () => {
    await seed();
    aiReturns({ actions: [action('query', { subject: 'habits', person: 'maria' })] });
    const app = await send('a Maria fez os hábitos?');
    expect(app.reply).toBe('Hábitos de Maria hoje: 0 de 2 feitos.\n- Academia: falta (sequência de 5)\n- Yoga: falta');
    const group = await send('a Maria fez os hábitos?', { source: 'whatsapp', group: { questionsAllowed: true } });
    expect(group.reply).not.toContain('Yoga');
    expect(group.reply).toContain('Leitura');
  });

  test('lista marcável dos hábitos: feito marcado; quantidade não marca por aqui', async () => {
    await seed();
    const agua = await habit({ name: 'Água', goalType: 'quantitativo', targetValue: 8, unit: 'copos' });
    aiReturns({ actions: [action('query', { subject: 'habits', range: 'today' })] });
    const out = await send('quais hábitos faltam?');
    const [list] = out.checklists;
    expect(list).toEqual(expect.objectContaining({ list: 'habits', day: '2026-12-21', personId: String(victor._id) }));
    const byTitle = Object.fromEntries(list.items.map((i) => [i.title, i]));
    expect(byTitle.Academia).toEqual(expect.objectContaining({ kind: 'habit', done: true, checkable: true }));
    expect(byTitle.Leitura).toEqual(expect.objectContaining({ done: false, checkable: true }));
    expect(byTitle['Água']).toEqual(expect.objectContaining({ id: String(agua._id), checkable: false }));
  });

  test('hábitos de outro dia: lista sem marcar', async () => {
    await seed();
    aiReturns({ actions: [action('query', { subject: 'habits', range: 'tomorrow' })] });
    const out = await send('quais hábitos amanhã?');
    expect(out.checklists[0].items.every((i) => !i.checkable)).toBe(true);
  });

  test('sem hábito para o dia responde também', async () => {
    aiReturns({ actions: [action('query', { subject: 'habits' })] });
    expect((await send('e os hábitos?')).reply).toBe('Nenhum hábito para hoje.');
  });
});

describe('watchlist (UC14)', () => {
  async function item(title, type, status = 'quero_ver', at = '2026-12-01T00:00:00Z') {
    const doc = new WatchlistItem({ title, type, status, team: 'principal', creator: victor._id, createdAt: new Date(at), updatedAt: new Date(at) });
    return doc.save({ timestamps: false });
  }

  test('só o que falta ver, filmes e séries separados, mais novos primeiro', async () => {
    await item('Matrix', 'filme', 'quero_ver', '2026-12-01T00:00:00Z');
    await item('Duna', 'filme', 'quero_ver', '2026-12-10T00:00:00Z');
    await item('Dark', 'serie');
    await item('Titanic', 'filme', 'visto_ouvido');
    await item('Lost', 'serie', 'em_andamento');
    await WatchlistItem.create({ title: 'Alheio', type: 'filme', team: 'teste', creator: victor._id });
    aiReturns({ actions: [action('query', { subject: 'watchlist' })] });
    const out = await send('o que falta a gente ver na lista?');
    expect(out.reply).toBe('Falta ver 3 itens:\n- Filmes: Duna, Matrix\n- Séries: Dark');
  });

  test('lista vazia responde também', async () => {
    aiReturns({ actions: [action('query', { subject: 'watchlist' })] });
    expect((await send('o que falta ver?')).reply).toBe('A lista para ver está vazia.');
  });
});
