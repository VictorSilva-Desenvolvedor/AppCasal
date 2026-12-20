// O `contexto.md` e o `LEIA-ME.md` da pasta do robô no Drive (contexto-no-drive).
// O contexto reaproveita o montador do robô (services/bot/buildContext.js):
// o casal, as rotinas, as tarefas em aberto e os compromissos dos próximos 14
// dias. Soma os hábitos com dias e hora, as preferências de aviso e as
// perguntas do robô em aberto. Sem dinheiro, senha, código de convite ou chave.
const User = require('../../models/User');
const Habit = require('../../models/Habit');
const Settings = require('../../models/Settings');
const BotPending = require('../../models/BotPending');
const { buildContext, EVENT_DAYS } = require('../bot/buildContext');
const { dayKeyFromDate, timeKeyFromDate, dayOfWeekFromKey } = require('../../utils/dayKey');

const WEEKDAYS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const SHORT_DAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const TASK_KINDS = { diaria: 'diária', semanal: 'semanal', mensal: 'mensal', unica: 'avulsa' };
const PERIODS = { manha: 'manhã', tarde: 'tarde', noite: 'noite', 'dia-todo': 'o dia todo' };
const QUIET_DEFAULT = { start: '22:00', end: '04:30' };

function brDate(dayKey) {
  const [y, m, d] = dayKey.split('-');
  return `${d}/${m}/${y}`;
}

function brInstant(date) {
  return `${brDate(dayKeyFromDate(date))} às ${timeKeyFromDate(date)}`;
}

function oneLine(text) {
  return String(text || '').replace(/\s*\n\s*/g, ' / ').trim();
}

function daysText(days) {
  return [...days].sort((a, b) => a - b).map((d) => SHORT_DAYS[d]).join(', ');
}

function habitFrequency(h) {
  const f = h.frequency || {};
  if (f.kind === 'dias_semana' && f.daysOfWeek?.length) return daysText(f.daysOfWeek);
  if (f.kind === 'vezes_por_semana' && f.timesPerWeek) return `${f.timesPerWeek} vez(es) por semana`;
  if (f.kind === 'quinzenal') return 'a cada 15 dias';
  return 'todo dia';
}

function section(title, items, empty) {
  return [`## ${title}`, '', ...(items.length ? items.map((i) => `- ${i}`) : [empty]), ''];
}

async function buildContextMarkdown({ team, now = new Date() }) {
  const { context } = await buildContext({ team, senderId: null, now, pending: null });
  const nameById = Object.fromEntries(context.couple.map((p) => [p.id, p.name]));
  const users = await User.find({ team }, 'name').sort({ createdAt: 1 }).lean();
  const nameOf = (id) => users.find((u) => String(u._id) === String(id))?.name || 'alguém';

  const couple = context.couple.map((p) => (p.aliases?.length ? `${p.name} (também chamado de ${p.aliases.join(', ')})` : p.name));

  const habitDocs = await Habit.find({ team, active: true }).sort({ createdAt: 1 }).lean();
  const habits = habitDocs.map((h) => {
    const owner = h.type === 'individual' && h.owner ? `de ${nameOf(h.owner)}` : 'dos dois';
    const time = h.reminderTime ? ` — às ${h.reminderTime}` : '';
    return `${oneLine(h.name)} — ${owner} — ${habitFrequency(h)}${time}`;
  });

  const routines = context.routines.map(
    (r) => `${oneLine(r.name)} — de ${nameById[r.owner] || 'alguém'} — ${daysText(r.daysOfWeek || [])} — às ${r.time}`
  );

  const tasks = context.tasks.map((t) => {
    const kind = TASK_KINDS[t.kind] || t.kind;
    const period = t.kind === 'diaria' ? `, ${PERIODS[t.period] || t.period}` : '';
    return `${oneLine(t.title)} — de ${nameById[t.owner] || 'alguém'} — ${kind}${period}`;
  });

  const events = [...context.events]
    .sort((a, b) => `${a.date} ${a.time || ''}`.localeCompare(`${b.date} ${b.time || ''}`))
    .map((e) => `${brDate(e.date)} (${WEEKDAYS[dayOfWeekFromKey(e.date)]})${e.time ? ` ${e.time}` : ''} — ${oneLine(e.title)}`);

  const settings = await Settings.find({ user: { $in: users.map((u) => u._id) } }).lean();
  const preferences = users.map((u) => {
    const s = settings.find((x) => String(x.user) === String(u._id)) || {};
    const parts = [];
    if (s.quietEnabled === false) parts.push('sem silêncio à noite');
    else parts.push(`silêncio das ${s.quietStart || QUIET_DEFAULT.start} às ${s.quietEnd || QUIET_DEFAULT.end}`);
    if (s.pausedUntil && new Date(s.pausedUntil) > now) parts.push(`avisos pausados até ${brInstant(new Date(s.pausedUntil))}`);
    return `${u.name}: ${parts.join('; ')}`;
  });

  const open = await BotPending.find({ team, expiresAt: { $gt: now } }).sort({ createdAt: 1 }).lean();
  const questions = open.map((p) => `${nameOf(p.user)}: ${oneLine(p.question)}`);

  return [
    '# Contexto do casal',
    '',
    `Atualizado em ${brInstant(now)} (horário de São Paulo).`,
    '',
    ...section('Quem é o casal', couple, 'Ninguém cadastrado.'),
    ...section('Hábitos ativos', habits, 'Nenhum hábito ativo.'),
    ...section('Rotinas', routines, 'Nenhuma rotina.'),
    ...section('Tarefas em aberto', tasks, 'Nenhuma tarefa em aberto.'),
    ...section(`Compromissos dos próximos ${EVENT_DAYS} dias`, events, `Nenhum compromisso nos próximos ${EVENT_DAYS} dias.`),
    ...section('Preferências de aviso', preferences, 'Sem preferências salvas.'),
    ...section('Perguntas do robô em aberto', questions, 'Nenhuma pergunta em aberto.'),
  ].join('\n');
}

function buildReadmeMarkdown() {
  return [
    '# AppCasal — robô',
    '',
    'Esta pasta é escrita pelo AppCasal, o app de agenda do casal. Serve para outro assistente',
    '(ou uma pessoa) saber o que o casal conversou com o robô do app e o que está acontecendo agora.',
    '',
    '## Arquivos',
    '',
    '- `contexto.md` — a foto de agora: quem é o casal, hábitos ativos (dias e horários), rotinas,',
    '  tarefas em aberto, compromissos dos próximos 14 dias, preferências de aviso e perguntas do',
    '  robô ainda sem resposta. Reescrito toda madrugada; a data da última atualização está no topo.',
    '- `conversas/AAAA-MM-DD.md` — um arquivo por dia (horário de São Paulo). Cada mensagem enviada ao',
    '  robô, pelo app ou pelo grupo do WhatsApp, com a hora, quem mandou, o texto (áudio entra como a',
    '  transcrição), a resposta do robô, o desfecho (fez, perguntou, recusou, não entendeu, erro) e o',
    '  que foi criado ou mudado. As mensagens chegam aqui com até 10 minutos de atraso.',
    '',
    '## Como ler',
    '',
    '- O app só escreve: o que for mudado à mão aqui não volta para o app e pode ser sobrescrito.',
    '- "Desfeito depois" quer dizer que alguém desfez o que a mensagem fez.',
    '- Não há senhas, códigos de convite nem valores de dinheiro nestes arquivos.',
    '',
  ].join('\n');
}

module.exports = { buildContextMarkdown, buildReadmeMarkdown };
