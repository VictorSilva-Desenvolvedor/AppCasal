const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../../../src/app');
const User = require('../../../src/models/User');
const db = require('../../helpers/db');
const { tokenFor } = require('../../helpers/authToken');

const DAY = 24 * 60 * 60;
const NINETY_DAYS = 90 * DAY;

beforeAll(async () => {
  await db.connect();
});

afterEach(async () => {
  await db.clearDatabase();
  delete process.env.JWT_EXPIRES_IN;
});

afterAll(async () => {
  await db.closeDatabase();
});

function lifetime(token) {
  const { iat, exp } = jwt.decode(token);
  return exp - iat;
}

function expiredTokenFor(user) {
  const past = Math.floor(Date.now() / 1000) - 10 * DAY;
  return jwt.sign({ id: user._id, team: user.team, iat: past, exp: past + DAY }, process.env.JWT_SECRET);
}

describe('validade do passe (UC1)', () => {
  it('login devolve passe de 90 dias', async () => {
    await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
    const res = await request(app).post('/api/auth/login').send({ name: 'Maria', password: 'senha123' });

    expect(res.status).toBe(200);
    expect(lifetime(res.body.token)).toBe(NINETY_DAYS);
  });

  it('cadastro devolve passe de 90 dias', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'Novata', password: 'senha123' });

    expect(res.status).toBe(201);
    expect(lifetime(res.body.token)).toBe(NINETY_DAYS);
  });

  it('entrar no espaço do parceiro devolve passe de 90 dias', async () => {
    const victor = await User.create({ name: 'Victor', password: 'senha123', team: 'solo-v' });
    const maria = await User.create({ name: 'Maria', password: 'senha123', team: 'solo-m' });
    const code = await request(app).post('/api/couple/code').set('Authorization', `Bearer ${tokenFor(victor)}`);
    const res = await request(app)
      .post('/api/couple/join')
      .set('Authorization', `Bearer ${tokenFor(maria)}`)
      .send({ code: code.body.code });

    expect(res.status).toBe(200);
    expect(lifetime(res.body.token)).toBe(NINETY_DAYS);
  });

  it('a validade pode ser trocada pela variável de ambiente', async () => {
    process.env.JWT_EXPIRES_IN = '4m';
    await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
    const res = await request(app).post('/api/auth/login').send({ name: 'Maria', password: 'senha123' });

    expect(lifetime(res.body.token)).toBe(4 * 60);
  });
});

describe('recusa do porteiro (UC2, UC3)', () => {
  it('passe ausente é recusado com o código de sessão encerrada', async () => {
    const res = await request(app).get('/api/events');

    expect(res.status).toBe(401);
    expect(res.body.code).toBe('SESSION_INVALID');
  });

  it('passe vencido é recusado com o código', async () => {
    const user = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
    const res = await request(app).get('/api/events').set('Authorization', `Bearer ${expiredTokenFor(user)}`);

    expect(res.status).toBe(401);
    expect(res.body.code).toBe('SESSION_INVALID');
  });

  it('passe de conta apagada é recusado com o código', async () => {
    const user = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
    const token = tokenFor(user);
    await User.deleteOne({ _id: user._id });
    const res = await request(app).get('/api/events').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(401);
    expect(res.body.code).toBe('SESSION_INVALID');
  });

  it('senha errada no login responde 401 sem o código', async () => {
    await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
    const res = await request(app).post('/api/auth/login').send({ name: 'Maria', password: 'errada' });

    expect(res.status).toBe(401);
    expect(res.body.code).toBeUndefined();
  });

  it('usuário inexistente no login responde 401 sem o código', async () => {
    const res = await request(app).post('/api/auth/login').send({ name: 'Ninguem', password: 'x' });

    expect(res.status).toBe(401);
    expect(res.body.code).toBeUndefined();
  });
});

describe('renovação (UC4, UC5)', () => {
  it('passe válido ganha passe novo de validade cheia e os dados atuais da pessoa', async () => {
    const user = await User.create({ name: 'Maria', password: 'senha123', team: 'solo-m' });
    const oldToken = tokenFor(user);
    await User.updateOne({ _id: user._id }, { team: 'principal' });

    const res = await request(app).post('/api/auth/refresh').set('Authorization', `Bearer ${oldToken}`);

    expect(res.status).toBe(200);
    expect(lifetime(res.body.token)).toBe(NINETY_DAYS);
    expect(res.body.user.name).toBe('Maria');
    expect(res.body.user.team).toBe('principal');
    expect(res.body.user.password).toBeUndefined();
    expect(jwt.decode(res.body.token).team).toBe('principal');
  });

  it('passe vencido não renova', async () => {
    const user = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
    const res = await request(app).post('/api/auth/refresh').set('Authorization', `Bearer ${expiredTokenFor(user)}`);

    expect(res.status).toBe(401);
    expect(res.body.code).toBe('SESSION_INVALID');
  });

  it('conta apagada não renova', async () => {
    const user = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
    const token = tokenFor(user);
    await User.deleteOne({ _id: user._id });
    const res = await request(app).post('/api/auth/refresh').set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(401);
    expect(res.body.code).toBe('SESSION_INVALID');
  });
});
