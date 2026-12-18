// O desfazer das ações da Entrega 2 (acoes-restantes). Mesmo molde de
// undoAction.js: cada tipo devolve a lista do que vai mudar e a função que
// aplica, ou a recusa com o motivo. "O que alguém já mexeu no app não se
// desfaz" vale em todos.
const VehiclePayment = require('../../models/VehiclePayment');
const Vehicle = require('../../models/Vehicle');
const { logActivity } = require('../activityLogger');

function buildHandlers({ touchedSince, SOMEONE_CHANGED }) {
  return {
    async payVehiclePayment(action) {
      const payment = await VehiclePayment.findById(action.itemId);
      if (!payment) return { refusal: 'A parcela já foi apagada' };
      if (touchedSince('VehiclePayment', action.after, payment)) return { refusal: SOMEONE_CHANGED.VehiclePayment };
      const before = action.before || {};
      const vehicle = await Vehicle.findById(payment.vehicle, 'name');
      const label = `${payment.description}${vehicle ? ` de ${vehicle.name}` : ''}`;
      const wasPaid = before.status === 'pago';
      const changes = wasPaid ? [] : [`a parcela ${label} volta a ficar pendente`];
      return {
        changes,
        async apply(actor) {
          payment.status = before.status || 'pendente';
          payment.paidAt = before.paidAt ? new Date(before.paidAt) : null;
          await payment.save();
          await logActivity({
            actor: actor.userId,
            action: 'updated',
            module: 'veiculo',
            item: payment,
            itemTitle: payment.description,
            details: 'Desfez: pagamento voltou a pendente',
            team: actor.team,
          });
        },
      };
    },
  };
}

module.exports = { buildHandlers };
