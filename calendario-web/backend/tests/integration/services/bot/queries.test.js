// consultas-do-robo: as consultas no banco de mentira (UC6, UC7, UC10 a UC14).
const User = require('../../../../src/models/User');
const Event = require('../../../../src/models/Event');
const db = require('../../../helpers/db');
const { queryEvents } = require('../../../../src/services/bot/queries/events');

let victor;
let maria;

beforeAll(async () => {
  await db.connect();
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
