// Salvar filme pela ação, na forma do robô (UC9).
const User = require('../../../../src/models/User');
const WatchlistItem = require('../../../../src/models/WatchlistItem');
const BotAction = require('../../../../src/models/BotAction');
const db = require('../../../helpers/db');
const posterSearch = require('../../../../src/services/posterSearch');
const { countNotificationsAfterWait } = require('../../../helpers/waitFor');
const { makeActor } = require('../../../../src/services/actions/actor');
const { saveWatchlistItem } = require('../../../../src/services/actions/saveWatchlistItem');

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
  jest.restoreAllMocks();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

const BOT_OPTIONS = { skipSameTitle: true, lookup: true };

describe('salvar filme pelo robô (UC9)', () => {
  test('cria como "quero ver", grava BotAction e preenche a capa quando a busca responde', async () => {
    jest.spyOn(posterSearch, 'searchPoster').mockResolvedValue([{ id: 1, title: 'Duna', posterUrl: 'https://img/duna.jpg' }]);
    jest.spyOn(posterSearch, 'getDetails').mockResolvedValue({ genres: ['Ficção científica'], duration: '2h 35min', director: 'Denis' });

    const { item, created, botAction, enrichment } = await saveWatchlistItem(bot, { title: 'Duna', type: 'filme' }, BOT_OPTIONS);
    await enrichment;

    expect(created).toBe(true);
    const saved = await WatchlistItem.findById(item._id);
    expect(saved.status).toBe('quero_ver');
    expect(saved.posterUrl).toBe('https://img/duna.jpg');
    expect(saved.genres).toEqual(['Ficção científica']);
    expect(saved.duration).toBe('2h 35min');
    expect(posterSearch.searchPoster).toHaveBeenCalledWith('filme', 'Duna');
    expect((await BotAction.findById(botAction._id)).kind).toBe('saveWatchlistItem');
  });

  test('título que já existe (sem diferenciar maiúsculas) não cria outro', async () => {
    jest.spyOn(posterSearch, 'searchPoster').mockResolvedValue([]);
    await saveWatchlistItem(bot, { title: 'Duna', type: 'filme' }, BOT_OPTIONS);

    const second = await saveWatchlistItem(bot, { title: 'duna', type: 'filme' }, BOT_OPTIONS);

    expect(second.created).toBe(false);
    expect(second.botAction).toBeNull();
    expect(second.item.title).toBe('Duna');
    expect(await WatchlistItem.countDocuments()).toBe(1);
  });

  test('título de outro espaço não conta como repetido', async () => {
    jest.spyOn(posterSearch, 'searchPoster').mockResolvedValue([]);
    await WatchlistItem.create({ title: 'Duna', type: 'filme', creator: me._id, team: 'outro' });

    const out = await saveWatchlistItem(bot, { title: 'Duna', type: 'filme' }, BOT_OPTIONS);
    expect(out.created).toBe(true);
  });

  test('busca de capa fora do ar salva só o título', async () => {
    jest.spyOn(posterSearch, 'searchPoster').mockRejectedValue(new Error('fora do ar'));
    jest.spyOn(console, 'error').mockImplementation(() => {});

    const { item, enrichment } = await saveWatchlistItem(bot, { title: 'Duna', type: 'filme' }, BOT_OPTIONS);
    await enrichment;

    const saved = await WatchlistItem.findById(item._id);
    expect(saved.title).toBe('Duna');
    expect(saved.posterUrl).toBe('');
  });

  test('busca que demora não segura o item: fica só com o título', async () => {
    jest.spyOn(posterSearch, 'searchPoster').mockImplementation(() => new Promise(() => {}));

    const { item, enrichment } = await saveWatchlistItem(bot, { title: 'Duna', type: 'filme' }, { ...BOT_OPTIONS, timeoutMs: 50 });
    expect(await enrichment).toBeNull();
    expect((await WatchlistItem.findById(item._id)).posterUrl).toBe('');
  });

  test('pelo robô o par não recebe o aviso direto', async () => {
    jest.spyOn(posterSearch, 'searchPoster').mockResolvedValue([]);
    await saveWatchlistItem(bot, { title: 'Duna', type: 'filme' }, BOT_OPTIONS);
    expect(await countNotificationsAfterWait({ recipient: partner._id })).toBe(0);
  });
});
