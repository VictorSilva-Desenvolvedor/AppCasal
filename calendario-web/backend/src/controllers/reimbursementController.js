const Reimbursement = require('../models/Reimbursement');
const { notifyPartner } = require('../services/notificationService');
const { appActor } = require('../services/actions/actor');
const { announceItemChanged } = require('../services/actions/announce');

// Reembolso novo e quitado viram avisos do catálogo (D.reembolso-novo e
// D.reembolso-quitado), planejados pela fila a partir daqui.
const changed = (req, item, change) => announceItemChanged(appActor(req), { itemType: 'Reimbursement', itemId: item._id, change });

const REIMBURSEMENT_POPULATE = [
  { path: 'owedBy', select: 'name' },
  { path: 'owedTo', select: 'name' },
];

async function list(req, res) {
  const reimbursements = await Reimbursement.find({ team: req.userTeam }).populate(REIMBURSEMENT_POPULATE).sort({ createdAt: -1 });
  res.json(reimbursements);
}

async function create(req, res) {
  const { owedBy, owedTo, amount, description } = req.body;

  if (!owedBy || !owedTo || !amount || !description) {
    return res.status(400).json({ message: 'Devedor, credor, valor e descrição são obrigatórios' });
  }

  const reimbursement = await Reimbursement.create({
    owedBy,
    owedTo,
    amount,
    description,
    creator: req.userId,
    team: req.userTeam,
  });
  const populated = await reimbursement.populate(REIMBURSEMENT_POPULATE);
  await changed(req, reimbursement, 'created');
  res.status(201).json(populated);
}

async function settle(req, res) {
  const reimbursement = await Reimbursement.findOneAndUpdate(
    { _id: req.params.id, team: req.userTeam },
    { status: 'quitado', settledAt: new Date(), settledBy: req.userId },
    { new: true }
  ).populate(REIMBURSEMENT_POPULATE);

  if (!reimbursement) {
    return res.status(404).json({ message: 'Reembolso não encontrado' });
  }

  await changed(req, reimbursement, 'updated');
  res.json(reimbursement);
}

async function remove(req, res) {
  const reimbursement = await Reimbursement.findOneAndDelete({ _id: req.params.id, team: req.userTeam });

  if (!reimbursement) {
    return res.status(404).json({ message: 'Reembolso não encontrado' });
  }

  res.status(204).send();

  notifyPartner({
    actorId: req.userId,
    title: 'Reembolso removido',
    body: `💰 O reembolso "${reimbursement.description}" foi removido.`,
    link: '/app/financeiro',
    category: 'reimbursement',
  }).catch((err) => console.error('Falha ao notificar remoção de reembolso:', err.message));
}

module.exports = { list, create, settle, remove };
