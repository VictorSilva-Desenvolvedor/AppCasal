// UC2 (contexto-no-drive): o `contexto.md` traz o casal, hábitos, tarefas,
// compromissos de 14 dias, preferências de aviso e perguntas abertas; nada de
// senha, código de convite ou chave. E o `LEIA-ME.md` explica a pasta.
const User = require('../../../../src/models/User');
const Habit = require('../../../../src/models/Habit');
const TaskItem = require('../../../../src/models/TaskItem');
const Event = require('../../../../src/models/Event');
const Settings = require('../../../../src/models/Settings');
const BotPending = require('../../../../src/models/BotPending');
const BotMessage = require('../../../../src/models/BotMessage');
const db = require('../../../helpers/db');
const { buildContextMarkdown, buildReadmeMarkdown } = require('../../../../src/services/driveExport/contextFile');

// 12h de São Paulo de uma sexta.
const NOW = new Date('2026-12-18T15:00:00Z');
let victor;
let clara;

beforeAll(async () => {
  await db.connect();
});

beforeEach(async () => {
  victor = await User.create({ name: 'Victor', password: 'senha-secreta-123', team: 'principal', aliases: ['Paulo'] });
  clara = await User.create({ name: 'Clara', password: 'outra-senha-456', team: 'principal' });
});

afterEach(async () => {
  await db.clearDatabase();
});

afterAll(async () => {
  await db.closeDatabase();
});

test('UC2: casal, hábitos com dias e hora, tarefas, compromissos de 14 dias, preferências e perguntas abertas', async () => {
  await Habit.create({ name: 'Academia', type: 'individual', owner: victor._id, team: 'principal', createdBy: victor._id, frequency: { kind: 'dias_semana', daysOfWeek: [1, 3, 5] }, reminderTime: '07:00' });
  await Habit.create({ name: 'Água', type: 'casal', team: 'principal', createdBy: clara._id });
  await Habit.create({ name: 'Parado', type: 'casal', team: 'principal', createdBy: clara._id, active: false });
  await TaskItem.create({ title: 'Lavar louça', kind: 'diaria', period: 'noite', belongsTo: clara._id, createdBy: clara._id, team: 'principal' });
  await TaskItem.create({ title: 'Já feita', kind: 'unica', belongsTo: clara._id, createdBy: clara._id, team: 'principal', completed: true });
  await Event.create({ title: 'Dentista', date: new Date('2026-12-21T00:00:00Z'), time: '10:00', creator: victor._id, team: 'principal' });
  await Event.create({ title: 'Viagem longe', date: new Date('2027-01-20T00:00:00Z'), creator: victor._id, team: 'principal' });
  await Event.create({ title: 'Do outro casal', date: new Date('2026-12-21T00:00:00Z'), creator: victor._id, team: 'teste' });
  await Settings.create({ user: victor._id, quietEnabled: true, quietStart: '22:30', quietEnd: '06:00', pausedUntil: new Date('2026-12-18T18:00:00Z') });
  const msg = await BotMessage.create({ team: 'principal', author: clara._id, text: 'lembra da festa', outcome: 'asked' });
  await BotPending.create({ team: 'principal', user: clara._id, message: msg._id, question: 'Que dia é a festa?', expiresAt: new Date('2026-12-18T16:00:00Z') });
  await BotPending.create({ team: 'principal', user: victor._id, message: msg._id, question: 'Pergunta vencida?', expiresAt: new Date('2026-12-18T14:00:00Z') });

  const md = await buildContextMarkdown({ team: 'principal', now: NOW });

  expect(md).toContain('Atualizado em 18/12/2026 às 12:00');
  expect(md).toContain('Victor (também chamado de Paulo)');
  expect(md).toContain('Clara');

  expect(md).toContain('Academia — de Victor — segunda, quarta, sexta — às 07:00');
  expect(md).toContain('Água — dos dois — todo dia');
  expect(md).not.toContain('Parado');

  expect(md).toContain('Lavar louça — de Clara — diária, noite');
  expect(md).not.toContain('Já feita');

  expect(md).toContain('21/12/2026 (segunda-feira) 10:00 — Dentista');
  expect(md).not.toContain('Viagem longe');
  expect(md).not.toContain('Do outro casal');

  expect(md).toContain('Victor: silêncio das 22:30 às 06:00; avisos pausados até 18/12/2026 às 15:00');
  expect(md).toContain('Clara: silêncio das 22:00 às 04:30');

  expect(md).toContain('Clara: Que dia é a festa?');
  expect(md).not.toContain('Pergunta vencida?');
});

test('UC2: nada de senha, código ou chave', async () => {
  process.env.GOOGLE_CLIENT_SECRET = 'segredo-que-nao-pode-vazar';
  try {
    const md = await buildContextMarkdown({ team: 'principal', now: NOW });
    expect(md).not.toMatch(/senha-secreta|outra-senha|\$2[aby]\$/);
    expect(md).not.toContain('segredo-que-nao-pode-vazar');
    expect(md).not.toMatch(/token|password/i);
  } finally {
    delete process.env.GOOGLE_CLIENT_SECRET;
  }
});

test('sem nada cadastrado, diz que está vazio em vez de sumir com a seção', async () => {
  const md = await buildContextMarkdown({ team: 'principal', now: NOW });
  expect(md).toContain('## Hábitos ativos');
  expect(md).toContain('Nenhum hábito ativo.');
  expect(md).toContain('Nenhum compromisso nos próximos 14 dias.');
  expect(md).toContain('Nenhuma pergunta em aberto.');
});

test('LEIA-ME explica cada arquivo da pasta', () => {
  const md = buildReadmeMarkdown();
  expect(md).toContain('contexto.md');
  expect(md).toContain('conversas/AAAA-MM-DD.md');
  expect(md).toMatch(/só escreve/);
});
