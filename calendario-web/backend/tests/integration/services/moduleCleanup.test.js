const fs = require('fs');
const os = require('os');
const path = require('path');
const mongoose = require('mongoose');
const db = require('../../helpers/db');
const {
  collectModules,
  countModules,
  buildExport,
  writeExport,
  findLatestExport,
  readExport,
  deleteExported,
} = require('../../../src/services/moduleCleanup');

// enxugar-modulos (UC4): exportar, apagar e conferir Doces e Atualizações,
// direto nas coleções (os modelos já saíram do código). As simulações não
// são tocadas.
let dir;

beforeAll(async () => {
  await db.connect();
});

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'modulos-'));
});

afterEach(async () => {
  // As coleções aqui são cruas (sem modelo): clearDatabase não as vê.
  await mongoose.connection.db.dropDatabase();
  fs.rmSync(dir, { recursive: true, force: true });
});

afterAll(async () => {
  await db.closeDatabase();
});

const col = (name) => mongoose.connection.db.collection(name);

async function seed() {
  const maria = new mongoose.Types.ObjectId();
  await col('users').insertOne({ _id: maria, name: 'Maria', team: 'principal' });
  await col('candyentries').insertMany([
    { user: maria, durationMs: 3000, day: '2026-07-20', team: 'principal', createdAt: new Date() },
    { user: maria, durationMs: 1000, day: '2026-07-21', team: 'outro', createdAt: new Date() },
  ]);
  await col('updaterequests').insertOne({
    title: 'Botão',
    description: '',
    status: 'todo',
    creator: maria,
    team: 'principal',
    notes: [],
    createdAt: new Date(),
  });
  await col('financesimulations').insertOne({ name: 'Cenário', team: 'principal' });
  await col('activitylogs').insertOne({ module: 'doce', action: 'created', team: 'principal' });
}

test('exportar grava a cópia fiel e as planilhas; a cópia volta igual', async () => {
  await seed();
  const data = await collectModules(mongoose.connection.db);
  const exp = buildExport({ banco: 'teste', now: new Date(), data });
  const files = await writeExport(mongoose.connection.db, dir, exp);

  expect(exp.contagens).toEqual({ doces: 2, atualizacoes: 1 });
  expect(files.map((f) => path.extname(f)).sort()).toEqual(['.csv', '.csv', '.json']);
  expect(fs.readFileSync(files.find((f) => f.includes('doces')), 'utf8')).toContain('Maria');

  const back = readExport(findLatestExport(dir, 'teste'));
  expect(back.contagens).toEqual({ doces: 2, atualizacoes: 1 });
  expect(back.doces[0]._id).toBeInstanceOf(mongoose.Types.ObjectId);
  expect(String(back.doces[0]._id)).toBe(String(data.doces[0]._id));
  expect(back.doces[0].createdAt).toBeInstanceOf(Date);
});

test('a cópia mais recente do banco é a escolhida', async () => {
  const older = buildExport({ banco: 'teste', now: new Date('2026-12-18T10:00:00Z'), data: { doces: [], atualizacoes: [] } });
  const newer = buildExport({ banco: 'teste', now: new Date('2026-12-19T10:00:00Z'), data: { doces: [], atualizacoes: [] } });
  const other = buildExport({ banco: 'outro', now: new Date('2026-12-20T10:00:00Z'), data: { doces: [], atualizacoes: [] } });
  for (const e of [older, newer, other]) await writeExport(mongoose.connection.db, dir, e);

  expect(readExport(findLatestExport(dir, 'teste')).criadoEm).toEqual(newer.criadoEm);
  expect(findLatestExport(dir, 'nenhum')).toBeNull();
});

test('apagar tira só Doces e Atualizações; simulações e histórico ficam', async () => {
  await seed();
  const exp = buildExport({ banco: 'teste', now: new Date(), data: await collectModules(mongoose.connection.db) });

  const removed = await deleteExported(mongoose.connection.db, exp);

  expect(removed).toEqual({ doces: 2, atualizacoes: 1 });
  expect(await countModules(mongoose.connection.db)).toEqual({ doces: 0, atualizacoes: 0, simulacoes: 1 });
  expect(await col('activitylogs').countDocuments()).toBe(1);
  expect(await col('users').countDocuments()).toBe(1);
});

test('apagar só tira o que está na cópia', async () => {
  await seed();
  const exp = buildExport({ banco: 'teste', now: new Date(), data: await collectModules(mongoose.connection.db) });
  await col('candyentries').insertOne({ durationMs: 1, day: '2026-07-22' });

  await deleteExported(mongoose.connection.db, exp);

  expect((await countModules(mongoose.connection.db)).doces).toBe(1);
});

test('rodar de novo depois de apagar não quebra', async () => {
  await seed();
  const exp = buildExport({ banco: 'teste', now: new Date(), data: await collectModules(mongoose.connection.db) });
  await deleteExported(mongoose.connection.db, exp);

  expect(await deleteExported(mongoose.connection.db, exp)).toEqual({ doces: 0, atualizacoes: 0 });
});

test('sem as coleções, contar dá zero', async () => {
  expect(await countModules(mongoose.connection.db)).toEqual({ doces: 0, atualizacoes: 0, simulacoes: 0 });
  expect(await collectModules(mongoose.connection.db)).toEqual({ doces: [], atualizacoes: [] });
});
