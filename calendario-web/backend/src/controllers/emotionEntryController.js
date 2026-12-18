const EmotionEntry = require('../models/EmotionEntry');
const { partnerDid } = require('../services/notify/partnerActivity');
const { logActivity } = require('../services/activityLogger');

// Título genérico: este controller nunca expõe a emoção/nota em texto compartilhado
// (o aviso ao par diz a emoção e o motivo, montado pelo tipo E.humor).
const GENERIC_ITEM_TITLE = 'um registro de emoção';

const ENTRY_POPULATE = { path: 'user', select: 'name' };

async function list(req, res) {
  const { user, day, period } = req.query;
  const filter = { team: req.userTeam };
  if (user) filter.user = user;
  if (day) filter.day = day;
  if (period) filter.period = period;

  const entries = await EmotionEntry.find(filter).populate(ENTRY_POPULATE).sort({ createdAt: 1 });
  res.json(entries);
}

async function create(req, res) {
  const { day, period, emotion, intensity, note, reasons, reasonOther } = req.body;

  if (!day || !period || !emotion || !intensity) {
    return res.status(400).json({ message: 'Dia, período, emoção e intensidade são obrigatórios' });
  }

  const entry = await EmotionEntry.create({
    day,
    period,
    emotion,
    intensity,
    note: note || '',
    reasons: reasons || [],
    reasonOther: reasonOther || '',
    user: req.userId,
    team: req.userTeam,
  });
  const populated = await entry.populate(ENTRY_POPULATE);

  await logActivity({
    actor: req.userId,
    action: 'created',
    module: 'emocao',
    item: entry,
    itemTitle: GENERIC_ITEM_TITLE,
    team: req.userTeam,
  });

  res.status(201).json(populated);

  if (entry.period !== 'madrugada') {
    await partnerDid({ actorId: req.userId, kind: 'emotion', itemType: 'EmotionEntry', itemId: entry._id, key: `${entry._id}:${entry.emotion}`, tag: `E.humor:${entry._id}`, basis: { emotion: entry.emotion }, link: `/app/emocoes?item=${entry._id}` });
  }
}

async function update(req, res) {
  const entry = await EmotionEntry.findById(req.params.id);
  if (!entry || String(entry.team) !== req.userTeam) return res.status(404).json({ message: 'Registro não encontrado' });

  const isOwner = String(entry.user) === req.userId;
  const patch = {};

  if (isOwner) {
    const { emotion, intensity, note, reasons, reasonOther } = req.body;
    if (emotion !== undefined) patch.emotion = emotion;
    if (intensity !== undefined) patch.intensity = intensity;
    if (note !== undefined) patch.note = note;
    if (reasons !== undefined) patch.reasons = reasons;
    if (reasonOther !== undefined) patch.reasonOther = reasonOther;
  }

  // "O que pode ajudar" pode ser escrito por qualquer um dos 2 usuários do
  // app (o dono do registro respondendo a si mesmo depois, ou o parceiro
  // sugerindo algo) — por isso não entra no bloco isOwner acima.
  if (req.body.helpText !== undefined) {
    patch.helpText = req.body.helpText;
    patch.helpTextBy = req.userId;
    patch.helpTextAt = new Date();
  }

  if (!Object.keys(patch).length) {
    const err = new Error('Você só pode editar seus próprios registros de emoção');
    err.status = 403;
    throw err;
  }

  const updated = await EmotionEntry.findByIdAndUpdate(req.params.id, patch, {
    new: true,
    runValidators: true,
  }).populate(ENTRY_POPULATE);

  const isHelpTextOnly = req.body.helpText !== undefined && !isOwner;

  await logActivity({
    actor: req.userId,
    action: 'updated',
    module: 'emocao',
    item: updated,
    itemTitle: GENERIC_ITEM_TITLE,
    details: isHelpTextOnly ? 'Sugestão de apoio adicionada' : 'Registro de emoção atualizado',
    team: req.userTeam,
  });

  res.json(updated);

  if (isHelpTextOnly && updated.helpText) {
    await partnerDid({ actorId: req.userId, recipientId: updated.user._id || updated.user, kind: 'help-text', itemType: 'EmotionEntry', itemId: updated._id, key: `${updated._id}:${new Date(updated.helpTextAt || Date.now()).getTime()}`, tag: `E.apoio:${updated._id}`, link: `/app/emocoes?item=${updated._id}` });
  } else if (!isHelpTextOnly && updated.period !== 'madrugada') {
    // Emoção trocada: sai um aviso novo no lugar, com a mesma etiqueta; o
    // resto da edição só fica no registro.
    await partnerDid({ actorId: req.userId, kind: 'emotion', itemType: 'EmotionEntry', itemId: updated._id, key: `${updated._id}:${updated.emotion}`, tag: `E.humor:${updated._id}`, basis: { emotion: updated.emotion }, link: `/app/emocoes?item=${updated._id}` });
  }
}

async function remove(req, res) {
  const entry = await EmotionEntry.findById(req.params.id);
  if (!entry || String(entry.team) !== req.userTeam) return res.status(404).json({ message: 'Registro não encontrado' });
  if (String(entry.user) !== req.userId) {
    const err = new Error('Você só pode excluir seus próprios registros de emoção');
    err.status = 403;
    throw err;
  }

  await EmotionEntry.findByIdAndDelete(entry._id);

  await logActivity({
    actor: req.userId,
    action: 'deleted',
    module: 'emocao',
    itemTitle: GENERIC_ITEM_TITLE,
    team: req.userTeam,
  });

  res.status(204).send();
}

module.exports = { list, create, update, remove };
