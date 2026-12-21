// UC1 (contexto-no-drive): o `.md` do dia lista as mensagens em ordem, com hora
// de São Paulo, quem mandou, origem, resposta, desfecho e itens; só do espaço
// pedido (o casal principal; a equipe `teste` nunca entra no arquivo dele).
const mongoose = require('mongoose');
const User = require('../../../../src/models/User');
const BotMessage = require('../../../../src/models/BotMessage');
const BotAction = require('../../../../src/models/BotAction');
const Habit = require('../../../../src/models/Habit');
const db = require('../../../helpers/db');
const { buildDayMarkdown, dayRange } = require('../../../../src/services/driveExport/dayFile');

let victor;
let clara;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  victor = await User.create({ name: 'Victor', password: 'x', team: 'principal' });
  clara = await User.create({ name: 'Clara', password: 'x', team: 'principal' });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

// Grava com a hora pedida (sem o carimbo automático do mongoose).
function message(at, fields) {
  const when = new Date(at);
  return new BotMessage({ team: 'principal', createdAt: when, updatedAt: when, ...fields }).save({ timestamps: false });
}

function action(msg, fields) {
  return BotAction.create({ team: 'principal', message: msg._id, requestedBy: victor._id, itemId: new mongoose.Types.ObjectId(), ...fields });
}

test('o dia de São Paulo vai das 00h às 24h de lá', () => {
  const { start, end } = dayRange('2026-12-18');
  expect(start.toISOString()).toBe('2026-12-18T03:00:00.000Z');
  expect(end.toISOString()).toBe('2026-12-19T03:00:00.000Z');
});

test('UC1: mensagens em ordem, com hora de São Paulo, quem, origem, resposta, desfecho e itens', async () => {
  const later = await message('2026-12-18T21:30:00Z', {
    source: 'whatsapp',
    author: clara._id,
    text: 'comprei pão',
    outcome: 'done',
    reply: 'Anotei.',
    fromAudio: true,
  });
  const first = await message('2026-12-18T11:15:00Z', {
    source: 'app',
    author: victor._id,
    text: 'marca dentista amanhã 10h',
    outcome: 'done',
    reply: 'Marquei Dentista amanhã às 10h.',
  });
  await message('2026-12-18T12:00:00Z', {
    source: 'app',
    author: victor._id,
    text: 'lembra do negócio',
    outcome: 'asked',
    question: 'Que negócio?',
  });
  await message('2026-12-18T13:00:00Z', { source: 'app', author: clara._id, text: 'asdf', outcome: 'not_understood' });
  await message('2026-12-18T14:00:00Z', { role: 'bot', source: 'system', author: null, text: 'Resumo da semana: tudo em dia.', outcome: 'done' });

  await action(first, { kind: 'createEvent', itemType: 'Event', after: { title: 'Dentista' } });
  const habit = await Habit.create({ name: 'Água', type: 'individual', owner: clara._id, team: 'principal', createdBy: clara._id });
  await action(later, { kind: 'checkinHabit', itemType: 'HabitCheckin', after: { habit: habit._id }, undoneAt: new Date() });

  const md = await buildDayMarkdown({ team: 'principal', dayKey: '2026-12-18' });

  expect(md).toContain('# Conversas com o robô — 18/12/2026 (sexta-feira)');
  const order = ['08:15', '09:00', '10:00', '11:00', '18:30'].map((h) => md.indexOf(`## ${h}`));
  expect(order.every((i) => i >= 0)).toBe(true);
  expect([...order].sort((a, b) => a - b)).toEqual(order);

  expect(md).toContain('## 08:15 — Victor (app)');
  expect(md).toContain('marca dentista amanhã 10h');
  expect(md).toContain('Robô: Marquei Dentista amanhã às 10h.');
  expect(md).toContain('Desfecho: fez');
  expect(md).toContain('criou compromisso "Dentista"');

  expect(md).toContain('## 09:00 — Victor (app)');
  expect(md).toContain('Robô perguntou: Que negócio?');
  expect(md).toContain('Desfecho: perguntou');

  expect(md).toContain('Desfecho: não entendeu');
  expect(md).toContain('## 11:00 — Robô (fala do robô)');

  expect(md).toContain('## 18:30 — Clara (grupo)');
  expect(md).toContain('(áudio, transcrito)');
  expect(md).toContain('marcou hábito "Água" (desfeito depois)');
});

test('UC1: só o espaço pedido e só o dia pedido', async () => {
  await message('2026-12-18T11:00:00Z', { source: 'app', author: victor._id, text: 'do principal', outcome: 'done' });
  await message('2026-12-19T03:30:00Z', { source: 'app', author: victor._id, text: 'do dia seguinte', outcome: 'done' });
  await new BotMessage({ team: 'teste', source: 'app', text: 'da equipe teste', outcome: 'done', createdAt: new Date('2026-12-18T11:00:00Z') }).save({ timestamps: false });

  const md = await buildDayMarkdown({ team: 'principal', dayKey: '2026-12-18' });
  expect(md).toContain('do principal');
  expect(md).not.toContain('do dia seguinte');
  expect(md).not.toContain('da equipe teste');
});

test('mensagem apagada no grupo não vai para o arquivo; editada é marcada', async () => {
  await message('2026-12-18T11:00:00Z', { source: 'whatsapp', author: victor._id, text: 'segredo apagado', outcome: 'done', deletedInGroupAt: new Date() });
  await message('2026-12-18T11:05:00Z', { source: 'whatsapp', author: victor._id, text: 'texto novo', outcome: 'done', editedAt: new Date() });
  const md = await buildDayMarkdown({ team: 'principal', dayKey: '2026-12-18' });
  expect(md).not.toContain('segredo apagado');
  expect(md).toContain('(editada)');
});

test('dia sem mensagens: diz que não houve conversa', async () => {
  const md = await buildDayMarkdown({ team: 'principal', dayKey: '2026-12-18' });
  expect(md).toContain('Nenhuma mensagem neste dia.');
});

test('consultas-do-robo (UC8): consulta respondida diz "respondeu"', async () => {
  await message('2026-12-18T11:00:00Z', {
    source: 'app',
    author: victor._id,
    text: 'o que tem amanhã?',
    reply: 'Amanhã (sáb 19/12):\n- Cinema, às 20h',
    outcome: 'answered',
  });
  const md = await buildDayMarkdown({ team: 'principal', dayKey: '2026-12-18' });
  expect(md).toContain('Desfecho: respondeu');
  expect(md).toContain('Robô: Amanhã (sáb 19/12):');
});
