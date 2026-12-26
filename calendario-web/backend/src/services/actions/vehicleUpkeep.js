const Vehicle = require('../../models/Vehicle');
const VehicleMaintenance = require('../../models/VehicleMaintenance');
const { logActivity } = require('../activityLogger');
const { partnerDid } = require('../notify/partnerActivity');
const { actionError } = require('./errors');
const { recordBotAction } = require('./botActionLog');
const { announceItemChanged } = require('./announce');
const { dayKeyFromDate } = require('../../utils/dayKey');

// Km e manutenção do veículo pelo robô (acoes-completas). Mesmas regras das
// telas: o odômetro guarda o valor anterior no histórico (até 15) a cada
// mudança (vehicleController.update); concluir uma manutenção com km sobe o
// odômetro se o km for maior e, se ela repete, já cria a próxima
// (vehicleMaintenanceController.complete).
const ODOMETER_HISTORY_LIMIT = 15;
const DAY_MS = 24 * 60 * 60 * 1000;

async function findVehicleInTeam(vehicleId, team) {
  const vehicle = require('mongoose').isValidObjectId(vehicleId) ? await Vehicle.findOne({ _id: vehicleId, team }) : null;
  if (!vehicle) throw actionError(404, 'Veículo não encontrado');
  return vehicle;
}

function setOdometer(vehicle, km) {
  vehicle.odometerHistory.unshift({ value: vehicle.currentOdometer, changedAt: new Date() });
  vehicle.odometerHistory = vehicle.odometerHistory.slice(0, ODOMETER_HISTORY_LIMIT);
  vehicle.currentOdometer = km;
}

function validKm(km) {
  const value = Number(km);
  if (!Number.isFinite(value) || value < 0) throw actionError(400, 'Km inválido');
  return Math.round(value);
}

async function updateOdometer(actor, { vehicleId, km } = {}) {
  const vehicle = await findVehicleInTeam(vehicleId, actor.team);
  const value = validKm(km);
  if (value === vehicle.currentOdometer) throw actionError(400, `${vehicle.name} já está com ${value} km`);

  const before = { currentOdometer: vehicle.currentOdometer };
  setOdometer(vehicle, value);
  await vehicle.save();

  await logActivity({
    actor: actor.userId,
    action: 'updated',
    module: 'veiculo',
    item: vehicle,
    itemTitle: vehicle.name,
    details: `Km atualizado para ${value}`,
    team: actor.team,
  });
  const botAction = await recordBotAction(actor, { kind: 'updateOdometer', itemType: 'Vehicle', item: vehicle, before });
  // Odômetro novo: a fila replaneja os avisos de manutenção por km.
  await announceItemChanged(actor, { itemType: 'Vehicle', itemId: vehicle._id, change: 'updated' });
  return { vehicle, before, botAction };
}

// Categoria pela palavra do título ("troca de óleo" = oleo).
const CATEGORY_WORDS = [
  ['oleo', /\boleo\b/],
  ['revisao', /\brevis/],
  ['pneus', /\bpneu/],
  ['freios', /\bfreio|\bpastilha/],
];

function normalize(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function categoryOf(title) {
  const t = normalize(title);
  const found = CATEGORY_WORDS.find(([, re]) => re.test(t));
  return found ? found[0] : 'outros';
}

function sameMaintenance(item, title, category) {
  const a = normalize(item.title);
  const b = normalize(title);
  if (a && b && (a === b || a.includes(b) || b.includes(a))) return true;
  return category !== 'outros' && item.category === category;
}

// "Troquei o óleo hoje com 45 mil km, 250 reais": conclui a manutenção
// pendente parecida do veículo (pelo título ou pela categoria); sem nenhuma,
// registra uma já feita. `day`: o dia em que foi feita (hoje, se não disser).
async function registerMaintenance(actor, { vehicleId, title, cost = null, km = null, day = null } = {}, { now = new Date() } = {}) {
  const vehicle = await findVehicleInTeam(vehicleId, actor.team);
  const name = String(title || '').trim();
  if (!name) throw actionError(400, 'Diga qual manutenção foi feita');
  const odometer = km === null || km === undefined ? null : validKm(km);
  const amount = cost === null || cost === undefined ? null : Number(cost);
  if (amount !== null && !(amount >= 0)) throw actionError(400, 'Valor inválido');
  const doneDay = day || dayKeyFromDate(now);
  const completedAt = doneDay === dayKeyFromDate(now) ? now : new Date(`${doneDay}T15:00:00.000Z`);
  const category = categoryOf(name);

  const pending = await VehicleMaintenance.find({ vehicle: vehicle._id, team: actor.team, status: 'pendente' }).sort({ dueDate: 1, createdAt: 1 });
  let item = pending.find((m) => sameMaintenance(m, name, category)) || null;
  const before = { mode: item ? 'completed' : 'created', odometer: null, nextId: null };

  if (item) {
    before.previous = {
      status: item.status,
      completedAt: item.completedAt,
      completedOdometer: item.completedOdometer,
      cost: item.cost,
    };
    item.status = 'concluido';
    item.completedAt = completedAt;
    item.completedOdometer = odometer;
    if (amount !== null) item.cost = amount;
    await item.save();
    // Repete: a próxima já nasce pendente, como na tela.
    if (item.recurrenceDays != null || item.recurrenceKm != null) {
      const base = odometer ?? vehicle.currentOdometer ?? 0;
      const next = await VehicleMaintenance.create({
        vehicle: item.vehicle,
        title: item.title,
        category: item.category,
        notes: item.notes,
        dueDate: item.recurrenceDays != null ? new Date(completedAt.getTime() + item.recurrenceDays * DAY_MS) : null,
        dueOdometer: item.recurrenceKm != null ? base + item.recurrenceKm : null,
        recurrenceDays: item.recurrenceDays,
        recurrenceKm: item.recurrenceKm,
        creator: actor.userId,
        team: actor.team,
      });
      before.nextId = String(next._id);
    }
  } else {
    item = await VehicleMaintenance.create({
      vehicle: vehicle._id,
      title: name.slice(0, 100),
      category,
      status: 'concluido',
      completedAt,
      completedOdometer: odometer,
      cost: amount,
      creator: actor.userId,
      team: actor.team,
    });
  }

  if (odometer !== null && odometer > vehicle.currentOdometer) {
    before.odometer = { from: vehicle.currentOdometer, to: odometer };
    setOdometer(vehicle, odometer);
    await vehicle.save();
  }

  await logActivity({
    actor: actor.userId,
    action: before.mode === 'created' ? 'created' : 'updated',
    module: 'veiculo',
    item,
    itemTitle: item.title,
    details: 'Manutenção concluída',
    team: actor.team,
  });
  await partnerDid({ actorId: actor.userId, kind: 'maintenance-done', name: item.title, itemType: 'VehicleMaintenance', itemId: item._id, link: '/app/veiculos' });

  const botAction = await recordBotAction(actor, { kind: 'registerMaintenance', itemType: 'VehicleMaintenance', item, before });
  await announceItemChanged(actor, { itemType: 'VehicleMaintenance', itemId: item._id, change: before.mode === 'created' ? 'created' : 'updated' });
  if (before.odometer) await announceItemChanged(actor, { itemType: 'Vehicle', itemId: vehicle._id, change: 'updated' });
  return { maintenance: item, vehicle, completedExisting: before.mode === 'completed', before, botAction };
}

module.exports = { updateOdometer, registerMaintenance, categoryOf, ODOMETER_HISTORY_LIMIT };
