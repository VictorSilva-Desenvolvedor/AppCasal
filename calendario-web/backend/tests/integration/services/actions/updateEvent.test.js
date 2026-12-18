// Corrigir compromisso pela ação: muda só o que foi pedido (UC11).
const User = require('../../../../src/models/User');
const Event = require('../../../../src/models/Event');
const BotAction = require('../../../../src/models/BotAction');
const db = require('../../../helpers/db');
const { countNotificationsAfterWait } = require('../../../helpers/waitFor');
const { makeActor } = require('../../../../src/services/actions/actor');
const { updateEvent } = require('../../../../src/services/actions/updateEvent');

let me;
let partner;
let bot;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  bot = makeActor({ userId: me._id, team: 'principal', source: 'bot' });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function fullEvent(overrides = {}) {
  return Event.create({
    title: 'Dentista',
    date: new Date('2026-12-22T00:00:00.000Z'),
    time: '09:00',
    color: '#ff0000',
    category: 'saude',
    reminderOffsets: [7, 2],
    attachments: [{ url: 'https://x/a.pdf', name: 'a.pdf', mimetype: 'application/pdf' }],
    recurrenceRule: { frequency: 'weekly', daysOfWeek: [2] },
    recurring: true,
    creator: me._id,
    team: 'principal',
    ...overrides,
  });
}

describe('corrigir compromisso pela ação (UC11)', () => {
  test('trocar a hora mantém cor, lembretes, repetição e anexos', async () => {
    const event = await fullEvent();

    const { event: updated } = await updateEvent(bot, { eventId: event._id, changes: { time: '16:00' } });

    expect(updated.time).toBe('16:00');
    const saved = await Event.findById(event._id);
    expect(saved.color).toBe('#ff0000');
    expect(saved.category).toBe('saude');
    expect(saved.reminderOffsets).toEqual([7, 2]);
    expect(saved.recurring).toBe(true);
    expect(saved.recurrenceRule.frequency).toBe('weekly');
    expect(saved.attachments).toHaveLength(1);
    expect(saved.date.toISOString()).toBe('2026-12-22T00:00:00.000Z');
  });

  test('grava BotAction com o valor de antes só dos campos mudados', async () => {
    const event = await fullEvent();
    const { botAction } = await updateEvent(bot, { eventId: event._id, changes: { date: '2026-12-23', time: '16:00' } });

    const recorded = await BotAction.findById(botAction._id);
    expect(recorded.kind).toBe('updateEvent');
    expect(Object.keys(recorded.before).sort()).toEqual(['date', 'time']);
    expect(recorded.before.time).toBe('09:00');
  });

  test('"o dentista é só meu" muda de quem ele é', async () => {
    const event = await fullEvent();
    await updateEvent(bot, { eventId: event._id, changes: { onlyFor: String(me._id) } });
    expect(String((await Event.findById(event._id)).onlyFor)).toBe(String(me._id));

    await updateEvent(bot, { eventId: event._id, changes: { onlyFor: null } });
    expect((await Event.findById(event._id)).onlyFor).toBeNull();
  });

  test('compromisso de outro espaço não é encontrado', async () => {
    const event = await fullEvent({ team: 'outro' });
    await expect(updateEvent(bot, { eventId: event._id, changes: { time: '16:00' } })).rejects.toMatchObject({
      status: 404,
      message: 'Evento não encontrado',
    });
  });

  test('pelo robô o par não recebe o aviso direto', async () => {
    const event = await fullEvent();
    await updateEvent(bot, { eventId: event._id, changes: { time: '16:00' } });
    expect(await countNotificationsAfterWait({ recipient: partner._id })).toBe(0);
  });
});
