// Rotas /api/whatsapp/* (whatsapp-na-vps): o cartão "WhatsApp do robô" em
// Configurações. Só o espaço do casal dono do número enxerga (para qualquer
// outro, como a conta Teste, que é pública, é 404). Parear, escolher o grupo e
// dizer quem é quem: só o dono do número (quem pareou primeiro). Ver o estado,
// reiniciar e o "só app": os dois.
const User = require('../models/User');
const WhatsappLink = require('../models/WhatsappLink');
const WhatsappLog = require('../models/WhatsappLog');
const { whatsappConfig } = require('../services/whatsapp/config');
const client = require('../services/whatsapp/evolutionClient');
const state = require('../services/whatsapp/state');
const inbox = require('../services/whatsapp/inbox');
const { statusOf } = require('../services/whatsapp/status');
const { sendToGroup } = require('../services/whatsapp/sendToGroup');
const GroupPost = require('../models/GroupPost');
const { DEFAULT_MORNING } = require('../services/whatsapp/groupPosts/subjects');

const MIN = 60 * 1000;

function onlyOwnerTeam(req, res, next) {
  const config = whatsappConfig();
  if (!config || config.team !== req.userTeam) return res.status(404).json({ message: 'Não encontrado' });
  next();
}

function sendError(res, err) {
  if (err.code === 'EVOLUTION_UNREACHABLE') {
    return res.status(503).json({ message: 'A Evolution não respondeu. Confira se ela está ligada na VPS.', code: err.code });
  }
  if (err.code === 'EVOLUTION_ERROR') {
    return res.status(502).json({ message: 'A Evolution recusou o pedido. Tente de novo em instantes.', code: err.code });
  }
  if (err.status && err.status < 500) return res.status(err.status).json({ message: err.message, code: err.code });
  console.error('[whatsapp] falha numa rota do cartão:', err.message);
  return res.status(500).json({ message: 'Erro interno do servidor' });
}

const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    sendError(res, err);
  }
};

function isOwner(link, userId) {
  return !link?.owner || String(link.owner) === String(userId);
}

function requireOwner(link, req, res) {
  if (isOwner(link, req.userId)) return true;
  res.status(403).json({ message: 'Só o dono do número pode fazer isso.' });
  return false;
}

const status = handle(async (req, res) => {
  const link = await WhatsappLink.findOne({ team: req.userTeam });
  const [users, logs, lastMorning] = await Promise.all([
    User.find({ team: req.userTeam }, 'name'),
    WhatsappLog.find({ team: req.userTeam, kind: 'outage' }).sort({ startedAt: -1 }).limit(5),
    GroupPost.findOne({ team: req.userTeam, subject: 'manha', state: 'sent' }).sort({ sentAt: -1 }).select('sentAt').lean(),
  ]);
  const nameOf = (id) => users.find((u) => String(u._id) === String(id))?.name || '';
  res.json({
    status: statusOf(link),
    state: link?.state || 'disconnected',
    since: link?.stateSince || null,
    lastSignalAt: link?.lastSignalAt || null,
    outageStartedAt: link?.outageStartedAt || null,
    phone: link?.phone || '',
    isOwner: isOwner(link, req.userId),
    ownerName: link?.owner ? nameOf(link.owner) : null,
    appOnly: { auto: Boolean(link?.appOnlyAuto), forced: Boolean(link?.appOnlyForced), since: link?.appOnlySince || null },
    group: link?.groupJid ? { jid: link.groupJid, name: link.groupName } : null,
    robotName: link?.robotName || '',
    groupPosts: {
      enabled: Boolean(link?.groupPosts?.enabled),
      morningTime: link?.groupPosts?.morningTime || DEFAULT_MORNING,
      lastMorningAt: lastMorning?.sentAt || null,
    },
    members: (link?.members || []).map((m) => ({ role: m.role, name: nameOf(m.user) })),
    outages: logs.map((l) => ({
      startedAt: l.startedAt,
      endedAt: l.endedAt,
      minutes: l.endedAt ? Math.round((l.endedAt - l.startedAt) / MIN) : null,
    })),
  });
});

// Cria a ligação na Evolution (se faltar), aponta os avisos e pede o QR code
// (e o código de 8 letras, com o número). O QR não é guardado.
const pair = handle(async (req, res) => {
  const link = await state.linkFor(req.userTeam);
  if (!requireOwner(link, req, res)) return;
  if (!link.owner) {
    link.owner = req.userId;
    await link.save();
  }
  await client.ensureInstance();
  const out = await client.connect({ number: req.body?.number });
  if (out.state === 'connected' && link.state !== 'connected') {
    await state.applyConnection(req.userTeam, { state: 'connected' });
  }
  res.json(out);
});

const restart = handle(async (req, res) => {
  const now = new Date();
  const result = await client.restart();
  await WhatsappLink.updateOne({ team: req.userTeam }, { $set: { lastRestartAt: now } });
  await state.log(req.userTeam, 'restart', now, { reason: 'manual' });
  res.json({ ok: true, result });
});

// Os grupos do número: busca uma vez, a pedido, e não guarda a lista.
const groups = handle(async (req, res) => {
  const link = await WhatsappLink.findOne({ team: req.userTeam });
  if (!requireOwner(link, req, res)) return;
  res.json({ groups: await client.fetchGroups() });
});

const chooseGroup = handle(async (req, res) => {
  const link = await state.linkFor(req.userTeam);
  if (!requireOwner(link, req, res)) return;
  const jid = String(req.body?.jid || '');
  const found = jid ? (await client.fetchGroups()).find((g) => g.jid === jid) : null;
  if (!found) return res.status(400).json({ message: 'Esse grupo não está na lista do número.' });
  if (link.groupJid !== found.jid) {
    link.members = [];
    link.groupSince = new Date();
  }
  link.groupJid = found.jid;
  link.groupName = found.name;
  await link.save();
  inbox.resetMemo(req.userTeam);
  res.json({ group: { jid: found.jid, name: found.name } });
});

const participants = handle(async (req, res) => {
  const link = await WhatsappLink.findOne({ team: req.userTeam });
  if (!requireOwner(link, req, res)) return;
  if (!link?.groupJid) return res.status(400).json({ message: 'Escolha o grupo primeiro.' });
  const list = await client.participants(link.groupJid);
  res.json({ participants: list.map((p) => ({ id: p.jids[0], name: p.name, phone: p.phone })) });
});

// Quem é o dono e quem é o par, tocando na lista de participantes. Grava todas
// as formas do identificador que o WhatsApp entrega para cada um.
const members = handle(async (req, res) => {
  const link = await WhatsappLink.findOne({ team: req.userTeam });
  if (!requireOwner(link, req, res)) return;
  if (!link?.groupJid) return res.status(400).json({ message: 'Escolha o grupo primeiro.' });
  const { owner, partner } = req.body || {};
  if (!owner || !partner || owner === partner) {
    return res.status(400).json({ message: 'Escolha uma pessoa diferente para cada um.' });
  }
  const list = await client.participants(link.groupJid);
  const ownerP = list.find((p) => p.jids.includes(owner));
  const partnerP = list.find((p) => p.jids.includes(partner));
  if (!ownerP || !partnerP || ownerP === partnerP) {
    return res.status(400).json({ message: 'Escolha duas pessoas diferentes que estão no grupo.' });
  }
  const ownerId = link.owner || req.userId;
  const partnerUser = await User.findOne({ team: req.userTeam, _id: { $ne: ownerId } }, 'name whatsappNumber');
  if (!partnerUser) return res.status(400).json({ message: 'O par ainda não tem conta neste espaço.' });
  const ownerUser = await User.findById(ownerId, 'name whatsappNumber');

  link.members = [
    { user: ownerUser._id, role: 'owner', jids: ownerP.jids, name: ownerP.name },
    { user: partnerUser._id, role: 'partner', jids: partnerP.jids, name: partnerP.name },
  ];
  await link.save();
  // O número de cada um, de carona, quando vier legível e ainda faltar.
  for (const [user, p] of [[ownerUser, ownerP], [partnerUser, partnerP]]) {
    if (p.phone && !user.whatsappNumber) await User.updateOne({ _id: user._id }, { $set: { whatsappNumber: p.phone } });
  }

  let confirmation = true;
  try {
    await sendToGroup({ team: req.userTeam, text: `Grupo cadastrado: ${ownerUser.name} e ${partnerUser.name}.` });
  } catch {
    confirmation = false;
  }
  res.json({ ok: true, confirmation });
});

const appOnly = handle(async (req, res) => {
  const on = Boolean(req.body?.on);
  const link = await state.setAppOnly(req.userTeam, { mode: 'forced', on, reason: 'manual' });
  // Religado à mão depois do disjuntor: a contagem recomeça.
  if (!on) require('../services/whatsapp/sendToGroup').resetCounters();
  res.json({ status: statusOf(link) });
});

// O nome do robô, depois do 🤖 nas linhas do grupo (robo-no-grupo). Qualquer
// um dos dois troca. Só letras, números e espaço (até 20): nada de emoji nem
// caractere invisível, que confundiriam a trava de reconhecer a própria fala.
const ROBOT_NAME = /^[\p{L}\p{N} .'-]{0,20}$/u;

const robotName = handle(async (req, res) => {
  const name = String(req.body?.name ?? '').trim().replace(/\s+/g, ' ');
  if (!ROBOT_NAME.test(name)) return res.status(400).json({ message: 'Use só letras, números e espaço (até 20).' });
  const link = await state.linkFor(req.userTeam);
  link.robotName = name;
  await link.save();
  res.json({ robotName: name });
});

// O estado para a rota de saúde (o vigia de fora), ou null se desligado.
async function healthSummary() {
  const config = whatsappConfig();
  if (!config) return null;
  const link = await WhatsappLink.findOne({ team: config.team }).lean();
  return { status: statusOf(link), lastSignalAt: link?.lastSignalAt || null };
}

// As mensagens automáticas no grupo (resumo-no-grupo): ligar, desligar e o
// horário do resumo da manhã (das 7h às 10h; antes das 7h é o silêncio do
// grupo). Qualquer um dos dois. Só o que vier no pedido muda.
const MORNING_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const groupPosts = handle(async (req, res) => {
  const { enabled, morningTime } = req.body || {};
  if (enabled !== undefined && typeof enabled !== 'boolean') return res.status(400).json({ message: 'Ligado ou desligado?' });
  if (morningTime !== undefined && (!MORNING_TIME.test(String(morningTime)) || morningTime < '07:00' || morningTime > '10:00')) {
    return res.status(400).json({ message: 'Escolha um horário entre 7h e 10h.' });
  }
  const link = await state.linkFor(req.userTeam);
  if (enabled !== undefined) link.set('groupPosts.enabled', enabled);
  if (morningTime !== undefined) link.set('groupPosts.morningTime', morningTime);
  await link.save();
  res.json({ enabled: Boolean(link.groupPosts?.enabled), morningTime: link.groupPosts?.morningTime || DEFAULT_MORNING });
});

module.exports = { onlyOwnerTeam, status, pair, restart, groups, chooseGroup, participants, members, appOnly, robotName, groupPosts, healthSummary };
