const request = require('supertest');
const app = require('../../../src/app');
const User = require('../../../src/models/User');
const Habit = require('../../../src/models/Habit');
const db = require('../../helpers/db');
const { tokenFor } = require('../../helpers/authToken');

// Criar, editar e ler hábito sem o tipo "vez alternada" (sem-vez-alternada, UC3).
let me;
let partner;
let meAuth;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  partner = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  meAuth = { Authorization: `Bearer ${tokenFor(me)}` };
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function create(body) {
  return request(app).post('/api/habits').set(meAuth).send(body);
}

describe('POST /api/habits', () => {
  test('pedir o tipo alternado é recusado com mensagem clara', async () => {
    const res = await create({ name: 'Louça', type: 'alternado', startingUserId: partner._id.toString() });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('O tipo de hábito "Alternado" não existe mais');
    expect(await Habit.countDocuments()).toBe(0);
  });

  test.each(['casal', 'espelhado'])('o tipo %s continua sendo criado', async (type) => {
    const res = await create({ name: 'Academia', type });

    expect(res.status).toBe(201);
    expect(res.body.type).toBe(type);
  });

  test('tipo desconhecido continua recusado', async () => {
    const res = await create({ name: 'Academia', type: 'qualquer' });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Tipo inválido');
  });
});
