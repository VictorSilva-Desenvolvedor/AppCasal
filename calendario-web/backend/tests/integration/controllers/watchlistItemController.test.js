// Rota de criar item da watchlist (POST /api/watchlist-items): o que ela faz
// hoje, antes e depois de a regra ir para services/actions/ (UC3).
const request = require('supertest');
const app = require('../../../src/app');
const User = require('../../../src/models/User');
const WatchlistItem = require('../../../src/models/WatchlistItem');
const ActivityLog = require('../../../src/models/ActivityLog');
const db = require('../../helpers/db');
const posterSearch = require('../../../src/services/posterSearch');
const { tokenFor } = require('../../helpers/authToken');
const { waitForPartnerFact, countPartnerFactsAfterWait } = require('../../helpers/waitFor');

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
  jest.restoreAllMocks();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

function post(body) {
  return request(app).post('/api/watchlist-items').set(auth).send(body);
}

describe('POST /api/watchlist-items (UC3)', () => {
  beforeEach(() => {
    // Sem rede nos testes: a busca de capa responde vazio, salvo onde o teste diz outra coisa.
    jest.spyOn(posterSearch, 'searchPoster').mockResolvedValue([]);
  });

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

  test('o item novo entra no agrupado do par; quem criou não recebe', async () => {
    await post({ title: 'Duna', type: 'filme' });

    const { fact } = await waitForPartnerFact({ recipient: maria._id, kind: 'watchlist-added' });
    expect(fact.name).toBe('Duna');
    expect(await countPartnerFactsAfterWait({ recipient: victor._id })).toBe(0);
  });
});

describe('POST /api/watchlist-items só com título e tipo (UC5)', () => {
  test('completa capa e dados quando a busca responde', async () => {
    jest.spyOn(posterSearch, 'searchPoster').mockResolvedValue([{ id: 7, title: 'Duna', posterUrl: 'https://img/duna.jpg' }]);
    jest.spyOn(posterSearch, 'getDetails').mockResolvedValue({ genres: ['Ficção científica'], duration: '2h 35min', director: 'Denis' });

    const res = await post({ title: 'Duna', type: 'filme' });

    expect(res.status).toBe(201);
    expect(posterSearch.searchPoster).toHaveBeenCalledWith('filme', 'Duna');
    expect(res.body.posterUrl).toBe('https://img/duna.jpg');
    expect(res.body.genres).toEqual(['Ficção científica']);
    expect(res.body.duration).toBe('2h 35min');
    expect(res.body.creator.name).toBe('Victor');
    const saved = await WatchlistItem.findById(res.body._id);
    expect(saved.posterUrl).toBe('https://img/duna.jpg');
    expect(saved.director).toBe('Denis');
  });

  test('busca fora do ar salva só o título', async () => {
    jest.spyOn(posterSearch, 'searchPoster').mockRejectedValue(new Error('fora do ar'));
    jest.spyOn(console, 'error').mockImplementation(() => {});

    const res = await post({ title: 'Duna', type: 'filme' });

    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Duna');
    expect(res.body.posterUrl).toBe('');
    expect(await WatchlistItem.countDocuments()).toBe(1);
  });

  test('com capa já informada, não chama a busca', async () => {
    const spy = jest.spyOn(posterSearch, 'searchPoster');

    const res = await post({ title: 'Duna', type: 'filme', posterUrl: 'https://img/minha.jpg' });

    expect(res.status).toBe(201);
    expect(spy).not.toHaveBeenCalled();
    expect(res.body.posterUrl).toBe('https://img/minha.jpg');
  });
});
