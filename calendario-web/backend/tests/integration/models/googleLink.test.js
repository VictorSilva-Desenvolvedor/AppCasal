const mongoose = require('mongoose');
const GoogleLink = require('../../../src/models/GoogleLink');
const GoogleEventLink = require('../../../src/models/GoogleEventLink');
const db = require('../../helpers/db');

// Registros da agenda-google (UC10): uma conexão por pessoa e um registro por
// compromisso e por pessoa.
beforeAll(async () => {
  await db.connect();
  await GoogleLink.init();
  await GoogleEventLink.init();
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

const id = () => new mongoose.Types.ObjectId();

describe('GoogleLink', () => {
  test('uma conexão por pessoa; começa desconectada e sem tokens à mostra', async () => {
    const user = id();
    const link = await GoogleLink.create({ team: 'principal', user });
    expect(link.status).toBe('disconnected');
    expect(link.toJSON().refreshToken).toBeUndefined();
    expect(link.toJSON().accessToken).toBeUndefined();
    await expect(GoogleLink.create({ team: 'principal', user })).rejects.toMatchObject({ code: 11000 });
  });

  test('estado só aceita os valores conhecidos', async () => {
    await expect(GoogleLink.create({ team: 'principal', user: id(), status: 'qualquer' })).rejects.toThrow();
  });
});

describe('GoogleEventLink', () => {
  test('um registro por compromisso e por pessoa; dois para o compromisso dos dois', async () => {
    const event = id();
    const [a, b] = [id(), id()];
    await GoogleEventLink.create({ team: 'principal', event, user: a });
    await GoogleEventLink.create({ team: 'principal', event, user: b });
    await expect(GoogleEventLink.create({ team: 'principal', event, user: a })).rejects.toMatchObject({ code: 11000 });
    const link = await GoogleEventLink.findOne({ event, user: a });
    expect(link.googleId).toBe(String(event));
    expect(link.attempts).toBe(0);
    expect(link.sentHash).toBeNull();
  });
});
