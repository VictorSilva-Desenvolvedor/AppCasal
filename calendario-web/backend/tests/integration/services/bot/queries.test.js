// consultas-do-robo: as consultas no banco de mentira (UC6, UC7, UC10 a UC14).
const User = require('../../../../src/models/User');
const Event = require('../../../../src/models/Event');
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
    expect(out.reply).toMatch(/^Isso eu ainda não consulto\. Consulto compromissos/);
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
