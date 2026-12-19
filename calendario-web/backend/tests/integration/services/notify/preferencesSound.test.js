// O grupo de som segue a escolha da pessoa para a família (ajustes-de-avisos, UC6).
const db = require('../../../helpers/db');
const User = require('../../../../src/models/User');
const Settings = require('../../../../src/models/Settings');
const NotificationJob = require('../../../../src/models/NotificationJob');
const queue = require('../../../../src/services/notify/queue');
const notify = require('../../../../src/services/notify/deliver');
const preferences = require('../../../../src/services/notify/preferences');
const { zonedDateTime } = require('../../../../src/utils/dayKey');

const NOON = zonedDateTime('2026-12-18', '12:00');
const HOUR = 60 * 60 * 1000;
let me;
let deliverSpy;

beforeAll(async () => {
  await db.connect();
  await NotificationJob.init();
});

beforeEach(async () => {
  me = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  deliverSpy = jest.spyOn(notify, 'deliver').mockResolvedValue({ delivered: true, via: 'android', reason: null });
});

afterEach(async () => {
  deliverSpy.mockRestore();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

const withSound = (sound) => Settings.create({ user: me._id, notify: { ...preferences.applyPatch(preferences.defaults(), { sound }), savedAt: new Date() } });

// Um aviso pronto para sair, de um tipo de verdade, sem reler item.
async function sendOf(type, soundGroup) {
  await queue.schedule({ team: 'principal', user: me._id, type, key: `k:${type}`, sendAt: NOON, expiresAt: new Date(NOON.getTime() + HOUR), soundGroup });
  await NotificationJob.updateMany({}, { $set: { sendAt: NOON } });
  // O tipo pode reler o item (e cancelar por não achar); aqui só importa o grupo.
  const def = require('../../../../src/services/notify/catalog').getType(type);
  const saved = { load: def.load, isDone: def.isDone, build: def.build, buttons: def.buttons };
  def.load = undefined;
  def.isDone = undefined;
  def.buttons = undefined;
  def.build = () => ({ title: 'T', body: 'B' });
  try {
    await queue.runTick({ now: NOON });
  } finally {
    Object.assign(def, saved);
  }
  return deliverSpy.mock.calls.at(-1)?.[1]?.soundGroup;
}

describe('UC6: grupo de som', () => {
  test('"como o app sugere" mantém o do catálogo', async () => {
    expect(await sendOf('B.na-hora')).toBe('atencao');
  });

  test('"sempre em silêncio" manda num grupo silencioso', async () => {
    await withSound({ B: 'off' });
    expect(await sendOf('B.na-hora')).toBe('sistema');
  });

  test('"sempre com som" manda num grupo que toca', async () => {
    await withSound({ H: 'on' });
    expect(await sendOf('H.placar')).toBe('atencao');
  });

  test('Casal com som sai em casal', async () => {
    await withSound({ E: 'on' });
    expect(await sendOf('E.parceiro-fez', 'sistema')).toBe('casal');
  });

  test('Robô em silêncio sai em conversa', async () => {
    await withSound({ G: 'off' });
    expect(await sendOf('G.confira', 'atencao')).toBe('conversa');
  });

  test('o grupo trocado pelo próprio aviso vale no "como o app sugere"', async () => {
    expect(await sendOf('D.manutencao-data', 'atencao')).toBe('atencao');
  });
});

describe('UC6: regra pura', () => {
  const prefs = (sound) => preferences.applyPatch(preferences.defaults(), { sound });
  test.each([
    ['A', 'app', 'atencao', 'atencao'],
    ['A', 'off', 'atencao', 'sistema'],
    ['H', 'on', 'sistema', 'atencao'],
    ['E', 'on', 'sistema', 'casal'],
    ['E', 'off', 'casal', 'sistema'],
    ['G', 'off', 'atencao', 'conversa'],
    ['G', 'on', 'conversa', 'atencao'],
  ])('família %s em "%s": %s vira %s', (family, choice, group, expected) => {
    expect(preferences.soundGroupFor(family, group, prefs({ [family]: choice }))).toBe(expected);
  });
});
