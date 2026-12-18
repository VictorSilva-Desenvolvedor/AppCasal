const VehiclePayment = require('../../models/VehiclePayment');
const { logActivity } = require('../activityLogger');
const { notifyPartner } = require('../notificationService');
const { actionError } = require('./errors');
const { recordBotAction } = require('./botActionLog');
const { announceItemChanged } = require('./announce');
const { isBot } = require('./actor');
const { settleInFinance } = require('./vehicleFinance');

async function findPaymentInTeam(paymentId, team) {
  const item = await VehiclePayment.findOne({ _id: paymentId, team });
  if (!item) throw actionError(404, 'Pagamento não encontrado');
  return item;
}

// Pagar parcela de veículo. Mesmas regras da rota POST
// /api/vehicle-payments/:id/pay: estado "pago", hora do pagamento, histórico
// e aviso "Pagamento de veículo quitado" ao par (só pelo app: ação do robô não
// avisa o par direto, quem avisa é a fila).
//
// A mais que antes: a parcela pendente que fica paga conversa com o Financeiro
// (vehicleFinance.js). Pagar de novo uma parcela já paga não mexe lá.
async function payVehiclePayment(actor, { paymentId, now = new Date() } = {}) {
  const item = await findPaymentInTeam(paymentId, actor.team);
  const before = {
    status: item.status,
    paidAt: item.paidAt || null,
    financeEntry: item.financeEntry || null,
    financeLink: item.financeLink || null,
    finance: null,
  };

  if (item.status !== 'pago') {
    const finance = await settleInFinance(item, { userId: actor.userId, team: actor.team, now });
    before.finance = finance;
    item.financeEntry = finance.entryId;
    item.financeLink = finance.link;
  }
  item.status = 'pago';
  item.paidAt = now;
  await item.save();

  await logActivity({
    actor: actor.userId,
    action: 'updated',
    module: 'veiculo',
    item,
    itemTitle: item.description,
    details: 'Pagamento marcado como pago',
    team: actor.team,
  });

  if (!isBot(actor)) {
    notifyPartner({
      actorId: actor.userId,
      title: 'Pagamento de veículo quitado',
      body: `✅ "${item.description}" foi marcado como pago.`,
      link: '/app/veiculos',
      category: 'veiculos',
    }).catch((err) => console.error('Falha ao notificar pagamento quitado:', err.message));
  }

  const botAction = await recordBotAction(actor, { kind: 'payVehiclePayment', itemType: 'VehiclePayment', item, before });
  await announceItemChanged(actor, { itemType: 'VehiclePayment', itemId: item._id, change: 'updated' });

  return { payment: item, before, botAction };
}

module.exports = { payVehiclePayment, findPaymentInTeam };
