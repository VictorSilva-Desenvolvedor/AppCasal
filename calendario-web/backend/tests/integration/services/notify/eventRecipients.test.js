// Quem recebe os avisos de um compromisso (avisos-essenciais, UC11).
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const Event = require('../../../../src/models/Event');
const mongoose = require('mongoose');
const Settings = require('../../../../src/models/Settings');
const { eventRecipients, isEventForUser } = require('../../../../src/services/notify/eventRecipients');

let me;
let partner;

beforeAll(db.connect);
afterAll(db.closeDatabase);

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  await User.create({ name: 'Teste', password: 'senha123', team: 'teste' });
});
afterEach(db.clearDatabase);

const event = (extra = {}) =>
  Event.create({ title: 'Dentista', date: new Date('2026-12-20T00:00:00Z'), creator: me._id, team: 'principal', ...extra });
const names = (list) => list.map((u) => u.name).sort();

describe('quem recebe um compromisso (UC11)', () => {
  test('os dois do casal, mesmo quando só um criou e não há convite', async () => {
    expect(names(await eventRecipients(await event()))).toEqual(['Maria', 'Victor']);
  });

  test('compromisso "só de fulano" avisa só aquela pessoa', async () => {
    const e = await event({ onlyFor: partner._id });
    expect(names(await eventRecipients(e))).toEqual(['Maria']);
    expect(isEventForUser(e, me._id)).toBe(false);
    expect(isEventForUser(e, partner._id)).toBe(true);
  });

  test('convite antigo, aceito ou recusado, não muda nada', async () => {
    const e = await event();
    await mongoose.connection.collection('invitations').insertOne({ event: e._id, inviter: me._id, invitee: partner._id, status: 'declined' });
    expect(names(await eventRecipients(e))).toEqual(['Maria', 'Victor']);
  });

  test('quem silenciou os lembretes não recebe', async () => {
    await Settings.create({ user: partner._id, remindersMuted: true });
    expect(names(await eventRecipients(await event()))).toEqual(['Victor']);
  });
});
