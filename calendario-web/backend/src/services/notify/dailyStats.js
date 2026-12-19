// Resumo diário dos avisos e limpeza (medir-avisos). Os avisos enviados ficam
// 90 dias com todos os detalhes (é também até onde o "listar mais" do sino
// alcança); antes de apagar, viram um resumo por pessoa, dia, tipo e hora.
const NotificationJob = require('../../models/NotificationJob');
const NotifyDailyStat = require('../../models/NotifyDailyStat');
const metrics = require('./metrics');
const { deviceStateFor } = require('./deviceState');
const { addDaysToKey, dayKeyFromDate, timeKeyFromDate, zonedDateTime } = require('../../utils/dayKey');

const KEEP_DAYS = 90;
const DAY_MS = 24 * 60 * 60 * 1000;

// Soma os avisos enviados num dia (São Paulo). Pode rodar de novo: troca as
// contas do dia pelas de agora.
async function summarizeDay({ dayKey, now = new Date() }) {
  const from = zonedDateTime(dayKey, '00:00');
  const to = zonedDateTime(addDaysToKey(dayKey, 1), '00:00');
  const jobs = await NotificationJob.find({ status: { $in: metrics.SENT }, sentAt: { $gte: from, $lt: to } }).lean();

  const states = new Map();
  const groups = new Map();
  for (const job of jobs) {
    const user = String(job.user);
    if (!states.has(user)) states.set(user, await deviceStateFor(job.user));
    const hour = Number(timeKeyFromDate(job.sentAt).slice(0, 2));
    const bodySource = job.bodySource || 'fixed';
    const k = [user, job.type, hour, bodySource].join('|');
    if (!groups.has(k)) groups.set(k, { team: job.team, user: job.user, type: job.type, hour, bodySource, jobs: [] });
    groups.get(k).jobs.push(job);
  }

  for (const g of groups.values()) {
    const counts = metrics.summarize(g.jobs, { now, ...states.get(String(g.user)) });
    await NotifyDailyStat.findOneAndUpdate(
      { user: g.user, day: dayKey, type: g.type, hour: g.hour, bodySource: g.bodySource },
      { $set: { team: g.team, ...counts } },
      { upsert: true }
    );
  }
  return groups.size;
}

// Apaga os avisos com mais de 90 dias. Os enviados entram antes no resumo.
async function cleanup({ now = new Date() } = {}) {
  const cutoff = new Date(now.getTime() - KEEP_DAYS * DAY_MS);
  const oldSent = await NotificationJob.find({ status: { $in: metrics.SENT }, sentAt: { $lt: cutoff } }).select('sentAt').lean();
  const days = [...new Set(oldSent.map((j) => dayKeyFromDate(j.sentAt)))];
  for (const dayKey of days) await summarizeDay({ dayKey, now });
  const res = await NotificationJob.deleteMany({
    $or: [{ sentAt: { $lt: cutoff } }, { sentAt: null, sendAt: { $lt: cutoff }, status: { $ne: 'pending' } }],
  });
  return { summarizedDays: days.length, deleted: res.deletedCount };
}

// O despertador da madrugada: o resumo de ontem e a limpeza.
async function nightly({ now = new Date() } = {}) {
  const yesterday = addDaysToKey(dayKeyFromDate(now), -1);
  await summarizeDay({ dayKey: yesterday, now });
  return cleanup({ now });
}

module.exports = { KEEP_DAYS, summarizeDay, cleanup, nightly };
