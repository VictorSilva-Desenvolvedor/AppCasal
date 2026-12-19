const request = require('supertest');
const app = require('../../../src/app');
const User = require('../../../src/models/User');
const db = require('../../helpers/db');
const { tokenFor } = require('../../helpers/authToken');

// enxugar-modulos (UC5, UC6): as rotas dos módulos que saíram não respondem
// mais; o histórico de atividades continua.
beforeAll(async () => {
  await db.connect();
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

describe('rotas que saíram', () => {
  test.each([
    '/api/candy-entries',
    '/api/candy-entries/ranking',
    '/api/update-requests',
    '/api/finance-simulations',
    '/api/weekly-summary',
    '/api/invitations',
  ])('%s não existe mais', async (path) => {
    const me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
    const res = await request(app).get(path).set('Authorization', `Bearer ${tokenFor(me)}`);
    expect(res.status).toBe(404);
  });

  test('o histórico de atividades continua respondendo', async () => {
    const me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
    const res = await request(app).get('/api/activity-logs').set('Authorization', `Bearer ${tokenFor(me)}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});
