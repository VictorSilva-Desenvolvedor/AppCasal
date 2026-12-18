// Fonte de veículo (catalogo-completo, família D). Vai para os dois do casal.
//
// - D.manutencao-data: 15, 7 e 1 dia antes, no dia e 1 dia depois. Antes chega
//   em silêncio; no dia e vencida, toca.
// - D.manutencao-km: quando o odômetro muda e faltam 500 km ou menos (mesmo
//   limite da tela), ou já passou. Um aviso por valor de odômetro.
// - D.odometro: 30 dias sem mudar o odômetro, havendo manutenção por km
//   pendente. É do rodízio lento (só em dia parado, planner.js).
const Vehicle = require('../../../models/Vehicle');
const VehicleMaintenance = require('../../../models/VehicleMaintenance');
const { PRIORITY, defineType } = require('../catalog');
const { addDaysToKey, daysBetweenKeys, dayKeyFromDate, zonedDateTime } = require('../../../utils/dayKey');
const { dateOnlyKey } = require('../../../utils/dateOnly');
const { TIMES, PARTNER_DELAY_MS } = require('../timetable');
const { plural } = require('../wording');

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
// Os mesmos limites da tela (frontend/src/features/veiculos/vehicleUtils.js).
const NEAR_KM = 500;
const DATE_STEPS = [15, 7, 1, 0, -1];
const ODOMETER_STALE_DAYS = 30;
const LINK = '/app/veiculos';

const km = (n) => `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} km`;
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);

async function loadMaintenance(job) {
  const item = await VehicleMaintenance.findById(job.itemId);
  if (!item) return null;
  const vehicle = await Vehicle.findById(item.vehicle);
  if (!vehicle || vehicle.archived) return null;
  return { item, vehicle };
}

// Manutenções pendentes do casal, com o veículo (sem os arquivados).
async function pendingMaintenance(team, filter) {
  const vehicles = await Vehicle.find({ team, archived: { $ne: true } });
  const byId = new Map(vehicles.map((v) => [String(v._id), v]));
  const items = await VehicleMaintenance.find({ team, status: 'pendente', vehicle: { $in: [...byId.keys()] }, ...filter });
  return items.map((item) => ({ item, vehicle: byId.get(String(item.vehicle)) }));
}

function dateLabel(days) {
  if (days === 0) return 'é hoje';
  if (days === -1) return 'venceu ontem';
  if (days === 1) return 'amanhã';
  return `em ${days} dias`;
}

defineType({
  code: 'D.manutencao-data',
  family: 'D',
  soundGroup: 'sistema',
  priority: PRIORITY.money,
  validityMs: 10 * HOUR,
  load: loadMaintenance,
  isDone: ({ item }) => item.status !== 'pendente' || !item.dueDate,
  basisOf: ({ item }) => ({ due: dateOnlyKey(item.dueDate) }),
  build: (job, { item, vehicle }) => {
    const due = dateOnlyKey(item.dueDate);
    const days = daysBetweenKeys(job.day, due);
    return {
      title: `${vehicle.name}: ${lower(item.title)} ${dateLabel(days)}`,
      body: days > 0 ? `Dia ${Number(due.slice(8, 10))}.` : 'Marque como feita quando resolver.',
      link: LINK,
      facts: { vehicle: vehicle.name, maintenance: item.title, due, days },
    };
  },
  planDay: async ({ user, dayKey }) => {
    const list = await pendingMaintenance(user.team, { dueDate: { $ne: null } });
    const entries = [];
    for (const { item } of list) {
      const due = dateOnlyKey(item.dueDate);
      const days = daysBetweenKeys(dayKey, due);
      if (!DATE_STEPS.includes(days)) continue;
      entries.push({
        key: ['D.manutencao-data', user._id, item._id, dayKey].join(':'),
        itemType: 'VehicleMaintenance',
        itemId: item._id,
        basis: { due },
        sendAt: zonedDateTime(dayKey, TIMES.maintenance),
        soundGroup: days <= 0 ? 'atencao' : 'sistema',
        tag: `D.manutencao:${item._id}`,
        link: LINK,
      });
    }
    return entries;
  },
});

defineType({
  code: 'D.manutencao-km',
  family: 'D',
  soundGroup: 'sistema',
  priority: PRIORITY.money,
  validityMs: 6 * HOUR,
  load: loadMaintenance,
  isDone: ({ item }) => item.status !== 'pendente' || item.dueOdometer == null,
  // Odômetro corrigido para trás (ou para a frente de novo) muda a base.
  basisOf: ({ vehicle }) => ({ odometer: vehicle.currentOdometer }),
  build: (job, { item, vehicle }) => {
    const left = item.dueOdometer - vehicle.currentOdometer;
    const facts = { vehicle: vehicle.name, maintenance: item.title, left };
    if (left <= 0) {
      return { title: `${vehicle.name}: ${lower(item.title)} passou do km`, body: `Vencia aos ${km(item.dueOdometer)}.`, link: LINK, facts };
    }
    return { title: `${vehicle.name}: faltam ${km(left)} para ${lower(item.title)}`, body: `Vence aos ${km(item.dueOdometer)}.`, link: LINK, facts };
  },
  planDay: async ({ user, dayKey }) => {
    const list = await pendingMaintenance(user.team, { dueOdometer: { $ne: null } });
    const entries = [];
    for (const { item, vehicle } of list) {
      const changed = vehicle.odometerHistory?.[0]?.changedAt;
      if (!changed || dayKeyFromDate(changed) !== dayKey) continue;
      const left = item.dueOdometer - vehicle.currentOdometer;
      if (left > NEAR_KM) continue;
      entries.push({
        key: ['D.manutencao-km', user._id, item._id, vehicle.currentOdometer].join(':'),
        itemType: 'VehicleMaintenance',
        itemId: item._id,
        basis: { odometer: vehicle.currentOdometer },
        sendAt: new Date(new Date(changed).getTime() + PARTNER_DELAY_MS),
        soundGroup: left <= 0 ? 'atencao' : 'sistema',
        priority: left <= 0 ? PRIORITY.money : PRIORITY.summary,
        tag: `D.manutencao:${item._id}`,
        link: LINK,
      });
    }
    return entries;
  },
});

function lastOdometerChange(vehicle) {
  return vehicle.odometerHistory?.[0]?.changedAt || vehicle.createdAt;
}

async function staleOdometers(team, dayKey) {
  const list = await pendingMaintenance(team, { dueOdometer: { $ne: null } });
  const byVehicle = new Map();
  for (const { item, vehicle } of list) {
    const days = daysBetweenKeys(dayKeyFromDate(lastOdometerChange(vehicle)), dayKey);
    if (days < ODOMETER_STALE_DAYS) continue;
    const key = String(vehicle._id);
    if (!byVehicle.has(key)) byVehicle.set(key, { vehicle, days, items: [] });
    byVehicle.get(key).items.push(item);
  }
  return [...byVehicle.values()];
}

defineType({
  code: 'D.odometro',
  family: 'D',
  soundGroup: 'sistema',
  priority: PRIORITY.summary,
  validityMs: 10 * HOUR,
  light: 'slow',
  factRepeatDays: 7,
  load: async (job) => {
    const vehicle = await Vehicle.findById(job.itemId);
    if (!vehicle || vehicle.archived) return null;
    const [stale] = (await staleOdometers(job.team, job.day)).filter((s) => String(s.vehicle._id) === String(vehicle._id));
    return stale || { vehicle, days: 0, items: [] };
  },
  isDone: (data) => data.items.length === 0,
  build: (job, data) => ({
    title: `${data.vehicle.name}: km sem atualizar há ${data.days} dias`,
    body: `${plural(data.items.length, 'manutenção depende', 'manutenções dependem')} dele.`,
    link: LINK,
    facts: { vehicle: data.vehicle.name, odometer: data.vehicle.currentOdometer },
  }),
  // Só o planejador do dia parado chama (rodízio lento).
  lightPlan: async ({ user, dayKey }) =>
    (await staleOdometers(user.team, dayKey)).map(({ vehicle }) => ({
      key: ['D.odometro', user._id, vehicle._id, dayKey].join(':'),
      itemType: 'Vehicle',
      itemId: vehicle._id,
      tag: `D.odometro:${vehicle._id}`,
      link: LINK,
    })),
});

module.exports = { pendingMaintenance, km, DAY, addDaysToKey };
