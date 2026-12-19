const Settings = require('../models/Settings');
const catalog = require('../services/notify/catalog');
const preferences = require('../services/notify/preferences');
const queue = require('../services/notify/queue');
const preferencesView = require('../services/notify/preferencesView');
const { deviceStateFor } = require('../services/notify/deviceState');

const MAX_PAUSE_MINUTES = 24 * 60;

async function getSettingsDoc(userId) {
  let settings = await Settings.findOne({ user: userId });
  if (!settings) {
    settings = await Settings.create({ user: userId });
  }
  return settings;
}

// O que a tela recebe: o registro, com as preferências de aviso que valem
// agora (traduzidas das chaves antigas enquanto a pessoa não salvou).
// Junto, a lista de famílias e tipos e a estimativa por nível (página Avisos).
async function present(settings) {
  const out = settings.toObject();
  out.notifyCatalog = await preferencesView.describeFor(settings.user, out);
  out.notify = preferences.effective(out);
  // O que os aparelhos da pessoa relataram (medir-avisos): bloqueado e
  // grupos calados no Android.
  out.deviceState = await deviceStateFor(settings.user);
  return out;
}

async function get(req, res) {
  const settings = await getSettingsDoc(req.userId);
  res.json(await present(settings));
}

async function update(req, res) {
  const {
    theme,
    colorTheme,
    background,
    sidebarCollapsed,
    notificationChannel,
    remindersMuted,
    notifyOnInvite,
    habitRemindersMuted,
    notifyOnHabitNudge,
    notifyOnPartnerActivity,
    hidePastEventsByDefault,
    financeDefaultScope,
    activityLogLimit,
    hideFinanceValues,
    quietStart,
    quietEnd,
    quietEnabled,
    pausedUntil,
    pauseMinutes,
    notify,
  } = req.body;

  if (notify !== undefined) {
    const problem = preferences.validatePatch(notify, (code) => Boolean(catalog.getType(code)));
    if (problem) return res.status(400).json({ message: problem });
  }
  // "Pausar por N minutos": a hora é do servidor, para o relógio errado de um
  // celular não esticar a pausa. 0 = retomar agora.
  if (pauseMinutes !== undefined && !(Number.isInteger(pauseMinutes) && pauseMinutes >= 0 && pauseMinutes <= MAX_PAUSE_MINUTES)) {
    return res.status(400).json({ message: `pauseMinutes precisa ser um inteiro de 0 a ${MAX_PAUSE_MINUTES}` });
  }
  if (quietEnabled !== undefined && typeof quietEnabled !== 'boolean') {
    return res.status(400).json({ message: 'quietEnabled precisa ser sim ou não' });
  }

  const settings = await getSettingsDoc(req.userId);

  if (theme !== undefined) settings.theme = theme;
  if (colorTheme !== undefined) settings.colorTheme = colorTheme;
  if (background !== undefined) settings.background = background;
  if (sidebarCollapsed !== undefined) settings.sidebarCollapsed = sidebarCollapsed;
  if (notificationChannel !== undefined) settings.notificationChannel = notificationChannel;
  if (remindersMuted !== undefined) settings.remindersMuted = remindersMuted;
  if (notifyOnInvite !== undefined) settings.notifyOnInvite = notifyOnInvite;
  if (habitRemindersMuted !== undefined) settings.habitRemindersMuted = habitRemindersMuted;
  if (notifyOnHabitNudge !== undefined) settings.notifyOnHabitNudge = notifyOnHabitNudge;
  if (notifyOnPartnerActivity !== undefined) settings.notifyOnPartnerActivity = notifyOnPartnerActivity;
  if (hidePastEventsByDefault !== undefined) settings.hidePastEventsByDefault = hidePastEventsByDefault;
  if (financeDefaultScope !== undefined) settings.financeDefaultScope = financeDefaultScope;
  if (activityLogLimit !== undefined) settings.activityLogLimit = activityLogLimit;
  if (hideFinanceValues !== undefined) settings.hideFinanceValues = hideFinanceValues;
  if (quietStart !== undefined) settings.quietStart = quietStart;
  if (quietEnd !== undefined) settings.quietEnd = quietEnd;
  if (quietEnabled !== undefined) settings.quietEnabled = quietEnabled;
  if (pausedUntil !== undefined) settings.pausedUntil = pausedUntil;
  if (pauseMinutes !== undefined) {
    settings.pausedUntil = pauseMinutes === 0 ? null : new Date(Date.now() + pauseMinutes * 60 * 1000);
  }

  if (notify !== undefined) {
    // O primeiro salvamento parte do que valia (inclusive a tradução das
    // chaves antigas) e grava o formato novo inteiro.
    const next = preferences.applyPatch(preferences.effective(settings.toObject()), notify);
    settings.notify = { ...next, savedAt: new Date() };
  }

  await settings.save();
  // Vale na hora, também para o que já estava na fila (o silêncio mexe na
  // hora dos resumos do dia).
  if (notify !== undefined || quietStart !== undefined || quietEnd !== undefined || quietEnabled !== undefined) {
    try {
      await queue.preferencesChanged({ user: req.userId });
    } catch (err) {
      console.error('[avisos] aplicar preferências na fila falhou:', err.message);
    }
  }
  res.json(await present(settings));
}

// GET /api/settings/notify/adjustments (medir-avisos): o que o motor mudou
// nos avisos da pessoa, para a página Avisos. Só os da própria pessoa.
async function adjustments(req, res) {
  res.json(await require('../services/notify/tuning').listFor(req.userId));
}

// POST /api/settings/notify/adjustments/:id/undo: desfaz uma mudança do motor.
async function undoAdjustment(req, res) {
  try {
    res.json(await require('../services/notify/tuning').undo({ userId: req.userId, id: req.params.id }));
  } catch (err) {
    if (!err.code || !err.status) throw err;
    res.status(err.status).json({ code: err.code, message: err.message });
  }
}

module.exports = { get, update, adjustments, undoAdjustment };
