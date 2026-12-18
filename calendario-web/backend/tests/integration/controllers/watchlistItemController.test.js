// Rota de criar item da watchlist (POST /api/watchlist-items): o que ela faz
// hoje, antes e depois de a regra ir para services/actions/ (UC3).
const request = require('supertest');
const app = require('../../../src/app');
const User = require('../../../src/models/User');
const WatchlistItem = require('../../../src/models/WatchlistItem');
const ActivityLog = require('../../../src/models/ActivityLog');
const db = require('../../helpers/db');
const { tokenFor } = require('../../helpers/authToken');
const { waitForNotification, countNotificationsAfterWait } = require('../../helpers/waitFor');

let victor;
let maria;
let auth;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  victor = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  maria = await User.create({ name: 'Maria', password: 'senha123', team: 'principal' });
  auth = { Authorization: `Bearer ${tokenFor(victor)}` };
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function post(body) {
  return request(app).post('/api/watchlist-items').set(auth).send(body);
}

describe('POST /api/watchlist-items (UC3)', () => {
  test('cria como "quero ver", com os padrões e quem criou', async () => {
    const res = await post({ title: 'Duna', type: 'filme' });

    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Duna');
    expect(res.body.type).toBe('filme');
    expect(res.body.status).toBe('quero_ver');
    expect(res.body.posterUrl).toBe('');
    expect(res.body.genres).toEqual([]);
    expect(res.body.rating).toBeNull();
    expect(res.body.creator.name).toBe('Victor');
    expect(res.body.team).toBe('principal');
  });

  test('recusa sem título ou sem tipo', async () => {
    const semTitulo = await post({ type: 'filme' });
    const semTipo = await post({ title: 'Duna' });

    expect(semTitulo.status).toBe(400);
    expect(semTitulo.body.message).toBe('Título e tipo são obrigatórios');
    expect(semTipo.status).toBe(400);
    expect(await WatchlistItem.countDocuments()).toBe(0);
  });

  test('recusa tipo fora da lista', async () => {
    const res = await post({ title: 'Duna', type: 'livro' });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Tipo inválido');
  });

  test('grava os campos opcionais vindos do formulário', async () => {
    const res = await post({
      title: 'Duna',
      type: 'filme',
      note: 'no cinema',
      posterUrl: 'https://img/duna.jpg',
      genres: ['Ficção científica'],
      director: 'Denis Villeneuve',
      duration: '2h 35min',
      rating: 8.1,
      synopsis: 'Areia.',
    });

    expect(res.status).toBe(201);
    const saved = await WatchlistItem.findById(res.body._id);
    expect(saved.note).toBe('no cinema');
    expect(saved.posterUrl).toBe('https://img/duna.jpg');
    expect(saved.genres).toEqual(['Ficção científica']);
    expect(saved.director).toBe('Denis Villeneuve');
    expect(saved.duration).toBe('2h 35min');
    expect(saved.rating).toBe(8.1);
    expect(saved.synopsis).toBe('Areia.');
  });

  test('pela tela, título repetido cria outro item (como hoje)', async () => {
    await post({ title: 'Duna', type: 'filme' });
    const res = await post({ title: 'duna', type: 'filme' });

    expect(res.status).toBe(201);
    expect(await WatchlistItem.countDocuments()).toBe(2);
  });

  test('registra no histórico de atividades', async () => {
    await post({ title: 'Duna', type: 'filme' });
    expect(await ActivityLog.findOne({ module: 'watchlist', eventTitle: 'Duna' })).not.toBeNull();
  });

  test('o par recebe o aviso "Novo item na watchlist"; quem criou não', async () => {
    await post({ title: 'Duna', type: 'filme' });

    const n = await waitForNotification({ recipient: maria._id, title: 'Novo item na watchlist' });
    expect(n.body).toBe('📺 "Duna" foi adicionado à watchlist.');
    expect(await countNotificationsAfterWait({ recipient: victor._id })).toBe(0);
  });
});
