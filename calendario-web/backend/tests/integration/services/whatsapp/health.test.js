const db = require('../../../helpers/db');
const fakeEvolution = require('../../../helpers/fakeEvolution');
const { fixDayClock, releaseClock } = require('../../../helpers/dayClock');
const User = require('../../../../src/models/User');
const WhatsappLink = require('../../../../src/models/WhatsappLink');
const WhatsappLog = require('../../../../src/models/WhatsappLog');
const NotificationJob = require('../../../../src/models/NotificationJob');
const health = require('../../../../src/services/whatsapp/health');
const state = require('../../../../src/services/whatsapp/state');
const { isGroupActive } = require('../../../../src/services/whatsapp/status');
require('../../../../src/services/notify/types');

// A rodada de sinal (whatsapp-na-vps). UC6: "conectado" sem sinal de dia vira
// "sem sinal" e pede reinício dosado. UC7: o registro das quedas. UC8: os
// avisos pela fila. UC9: o modo "só app".
const MIN = 60 * 1000;
const NOON = new Date('2026-12-18T15:00:00.000Z'); // 12h em São Paulo
const NIGHT = new Date('2026-12-19T05:00:00.000Z'); // 2h em São Paulo
const at = (base, minutes) => new Date(base.getTime() + minutes * MIN);

let evo;
let victor;
let clara;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  fixDayClock();
  evo = fakeEvolution.install();
  evo.instance = { name: 'appcasal' };
  evo.setState('open');
  victor = await User.create({ name: 'Victor', password: 'senha123', team: 'principal' });
  clara = await User.create({ name: 'Clara', password: 'senha123', team: 'principal' });
  await User.create({ name: 'Teste', password: 'senha123', team: 'teste' });
});

afterEach(async () => {
  fakeEvolution.uninstall();
  releaseClock();
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

const link = () => WhatsappLink.findOne({ team: 'principal' });
const connected = (fields = {}) =>
  WhatsappLink.create({ team: 'principal', owner: victor._id, state: 'connected', stateSince: at(NOON, -600), groupJid: '1@g.us', ...fields });

describe('UC6: sem sinal e reinício', () => {
  test('conectado e calado há mais de 30 min, de dia: sem sinal e um reinício', async () => {
    await connected({ lastSignalAt: at(NOON, -40) });
    await health.runSignalCheck(NOON);
    const l = await link();
    expect(l.outageStartedAt).toEqual(NOON);
    expect(l.lastRestartAt).toEqual(NOON);
    expect(evo.restarts).toBe(1);
    expect(await WhatsappLog.countDocuments({ kind: 'restart' })).toBe(1);
  });

  test('calado há 20 min: nada', async () => {
    await connected({ lastSignalAt: at(NOON, -20) });
    await health.runSignalCheck(NOON);
    expect((await link()).outageStartedAt).toBeNull();
    expect(evo.restarts).toBe(0);
  });

  test('de madrugada, silêncio é normal: nada', async () => {
    await connected({ lastSignalAt: at(NIGHT, -300) });
    await health.runSignalCheck(NIGHT);
    expect((await link()).outageStartedAt).toBeNull();
    expect(evo.restarts).toBe(0);
  });

  test('nunca mais de um reinício a cada 30 minutos', async () => {
    await connected({ lastSignalAt: at(NOON, -40) });
    await health.runSignalCheck(NOON);
    await health.runSignalCheck(at(NOON, 1));
    await health.runSignalCheck(at(NOON, 29));
    expect(evo.restarts).toBe(1);
    await health.runSignalCheck(at(NOON, 30));
    expect(evo.restarts).toBe(2);
  });

  test('sem ligação cadastrada ou sem as variáveis: não faz nada', async () => {
    expect(await health.runSignalCheck(NOON)).toBeNull();
    await connected({ lastSignalAt: at(NOON, -40) });
    fakeEvolution.clearEnv();
    expect(await health.runSignalCheck(NOON)).toBeNull();
    expect(evo.calls).toHaveLength(0);
  });

  test('pareamento largado (nunca funcionou): não é queda nem aviso', async () => {
    await connected({ state: 'disconnected', lastSignalAt: null, stateSince: at(NOON, -60) });
    evo.setState('close');
    await state.applyConnection('principal', { state: 'disconnected', statusReason: 408 }, at(NOON, -30));
    await health.runSignalCheck(NOON);
    expect((await link()).outageStartedAt).toBeNull();
    expect(await NotificationJob.countDocuments({})).toBe(0);
  });

  test('a Evolution fora do ar abre a queda, sem reinício', async () => {
    await connected({ lastSignalAt: at(NOON, -1) });
    evo.failNext('network');
    await health.runSignalCheck(NOON);
    const l = await link();
    expect(l.outageStartedAt).toEqual(NOON);
    expect(evo.restarts).toBe(0);
  });

  test('a Evolution diz desconectado: grava o estado e abre a queda', async () => {
    await connected({ lastSignalAt: at(NOON, -1) });
    evo.setState('close');
    await health.runSignalCheck(NOON);
    expect(await link()).toMatchObject({ state: 'disconnected', outageStartedAt: NOON });
  });
});

describe('UC7: registro de quedas', () => {
  test('queda de segundos não entra no registro', async () => {
    await connected({ lastSignalAt: NOON, outageStartedAt: at(NOON, -0.5) });
    await health.runSignalCheck(NOON);
    expect((await link()).outageStartedAt).toBeNull();
    expect(await WhatsappLog.countDocuments({ kind: 'outage' })).toBe(0);
  });

  test('queda de 2 minutos ou mais entra, com a hora em que caiu e voltou', async () => {
    await connected({ lastSignalAt: NOON, outageStartedAt: at(NOON, -3) });
    await health.runSignalCheck(NOON);
    const [entry] = await WhatsappLog.find({ kind: 'outage' });
    expect(entry).toMatchObject({ team: 'principal', startedAt: at(NOON, -3), endedAt: NOON });
  });

  test('só fecha a queda quando chega sinal depois dela', async () => {
    await connected({ lastSignalAt: at(NOON, -5), outageStartedAt: at(NOON, -3) });
    await health.runSignalCheck(NOON);
    expect((await link()).outageStartedAt).toEqual(at(NOON, -3));
  });
});

describe('UC8: avisos pela fila', () => {
  test('fora por mais de 10 minutos: um aviso só para cada pessoa; ao voltar, um aviso de volta', async () => {
    await connected({ lastSignalAt: at(NOON, -20), outageStartedAt: at(NOON, -11) });
    evo.failNext('network', { times: 3 });
    await health.runSignalCheck(NOON);
    await health.runSignalCheck(at(NOON, 1));
    await health.runSignalCheck(at(NOON, 2));
    const down = await NotificationJob.find({ type: 'G.robo-sem-sinal' });
    expect(down.map((j) => String(j.user)).sort()).toEqual([String(victor._id), String(clara._id)].sort());
    expect(down.every((j) => j.team === 'principal' && j.soundGroup === 'sistema')).toBe(true);

    await WhatsappLink.updateOne({ team: 'principal' }, { $set: { lastSignalAt: at(NOON, 4) } });
    await health.runSignalCheck(at(NOON, 4));
    const back = await NotificationJob.find({ type: 'G.robo-voltou' });
    expect(back).toHaveLength(2);
    expect(back[0].facts).toEqual({ minutes: 15 });
    expect(await NotificationJob.countDocuments({ type: 'G.robo-sem-sinal' })).toBe(2);
  });

  test('fora por menos de 10 minutos: nenhum aviso, nem de volta', async () => {
    await connected({ lastSignalAt: at(NOON, -20), outageStartedAt: at(NOON, -5) });
    evo.failNext('network');
    await health.runSignalCheck(NOON);
    await WhatsappLink.updateOne({ team: 'principal' }, { $set: { lastSignalAt: at(NOON, 1) } });
    await health.runSignalCheck(at(NOON, 1));
    expect(await NotificationJob.countDocuments({})).toBe(0);
  });

  test('o texto dos avisos', async () => {
    const { getType } = require('../../../../src/services/notify/catalog');
    const down = getType('G.robo-sem-sinal');
    expect(down.build({}, { appOnlyAuto: false }).title).toBe('Robô sem sinal');
    expect(down.build({}, { appOnlyAuto: true }).body).toMatch(/parear de novo/i);
    expect(down.isDone({ outageStartedAt: null })).toBe(true);
    expect(getType('G.robo-voltou').build({ facts: { minutes: 75 } }).body).toMatch(/1 h 15 min/);
  });
});

describe('UC9: modo "só app"', () => {
  test('desconectado de vez liga o automático; voltar o sinal desliga', async () => {
    await connected({ lastSignalAt: at(NOON, -1) });
    await state.applyConnection('principal', { state: 'disconnected', statusReason: 401 }, at(NOON, -5));
    expect(await link()).toMatchObject({ appOnlyAuto: true });
    expect(await isGroupActive('principal')).toBe(false);

    await state.applyConnection('principal', { state: 'connected' }, at(NOON, -1));
    await health.runSignalCheck(NOON);
    expect(await link()).toMatchObject({ appOnlyAuto: false, appOnlySince: null });
    expect(await isGroupActive('principal')).toBe(true);
    expect((await WhatsappLog.find({}, 'kind')).map((l) => l.kind).sort()).toEqual(['app-only-off', 'app-only-on', 'outage']);
  });

  test('forçado à mão: voltar o sinal não desliga', async () => {
    await connected({ lastSignalAt: NOON });
    await state.setAppOnly('principal', { mode: 'forced', on: true, now: NOON });
    await health.runSignalCheck(NOON);
    expect(await link()).toMatchObject({ appOnlyForced: true });
    expect(await isGroupActive('principal')).toBe(false);
    await state.setAppOnly('principal', { mode: 'forced', on: false, now: NOON });
    expect(await isGroupActive('principal')).toBe(true);
  });

  test('"o grupo está ativo?" só com grupo, conectado e sem queda', async () => {
    expect(await isGroupActive('principal')).toBe(false);
    await connected({ lastSignalAt: NOON, groupJid: '' });
    expect(await isGroupActive('principal')).toBe(false);
    await WhatsappLink.updateOne({ team: 'principal' }, { $set: { groupJid: '1@g.us', outageStartedAt: NOON } });
    expect(await isGroupActive('principal')).toBe(false);
    await WhatsappLink.updateOne({ team: 'principal' }, { $set: { outageStartedAt: null } });
    expect(await isGroupActive('principal')).toBe(true);
    expect(await isGroupActive('teste')).toBe(false);
  });
});
