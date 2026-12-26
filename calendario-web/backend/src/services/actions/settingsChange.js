const Settings = require('../../models/Settings');
const preferences = require('../notify/preferences');
const { actionError } = require('./errors');
const { recordBotAction } = require('./botActionLog');

// Mudar configurações pelo robô (acoes-completas). Só avisos e aparência, e
// só as da própria pessoa (cada um tem o seu registro de Settings). Google,
// Drive e WhatsApp ficam de fora de propósito: o robô não mexe em conexão.
//
// Avisos: ligar ou desligar uma família inteira, a quantidade (nível), o tom
// ("como fala") e o silêncio à noite (ligado e horários). As mesmas regras da
// página Avisos (settingsController.update): o primeiro salvamento parte do
// que valia, e a fila aplica na hora.
// Aparência: claro ou escuro e a cor do tema. O app lê do servidor ao abrir.

const FAMILY_BY_NAME = {
  compromissos: 'A',
  habitos: 'B',
  tarefas: 'C',
  dinheiro: 'D',
  casal: 'E',
  lazer: 'F',
  robo: 'G',
  resumos: 'H',
};
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const THEMES = ['light', 'dark'];
const COLOR_THEMES = Settings.schema.path('colorTheme').enumValues;

async function settingsOf(userId) {
  return (await Settings.findOne({ user: userId })) || Settings.create({ user: userId });
}

// O que vale hoje nos campos que o robô muda, para o desfazer pôr de volta.
function noticeSnapshot(settings) {
  const raw = settings.toObject();
  return {
    notify: preferences.effective(raw),
    notifySaved: Boolean(raw.notify && raw.notify.savedAt),
    quietEnabled: raw.quietEnabled !== false,
    quietStart: raw.quietStart,
    quietEnd: raw.quietEnd,
  };
}

async function applyToQueue(userId) {
  try {
    await require('../notify/queue').preferencesChanged({ user: userId });
  } catch (err) {
    console.error('[avisos] aplicar preferências na fila falhou:', err.message);
  }
}

// `changes`: { family: 'habitos', enabled: false, level, tone, quietEnabled,
// quietStart, quietEnd }. Devolve também a lista do que mudou, para a resposta.
async function updateNoticeSettings(actor, changes = {}) {
  const patch = {};
  if (changes.family !== undefined) {
    const letter = FAMILY_BY_NAME[changes.family];
    if (!letter) throw actionError(400, 'Tipo de aviso desconhecido');
    if (typeof changes.enabled !== 'boolean') throw actionError(400, 'Diga se liga ou desliga');
    patch.families = { [letter]: changes.enabled };
  }
  if (changes.level !== undefined) patch.level = changes.level;
  if (changes.tone !== undefined) patch.tone = changes.tone;
  const problem = Object.keys(patch).length ? preferences.validatePatch(patch, () => true) : null;
  if (problem) throw actionError(400, problem);
  for (const key of ['quietStart', 'quietEnd']) {
    if (changes[key] !== undefined && !TIME.test(changes[key])) throw actionError(400, 'Hora inválida (HH:MM)');
  }
  if (changes.quietEnabled !== undefined && typeof changes.quietEnabled !== 'boolean') throw actionError(400, 'Diga se liga ou desliga o silêncio');

  const settings = await settingsOf(actor.userId);
  const before = noticeSnapshot(settings);
  const changed = [];

  if (Object.keys(patch).length) {
    const next = preferences.applyPatch(before.notify, patch);
    if (patch.families) {
      const [letter, on] = Object.entries(patch.families)[0];
      if (before.notify.families[letter] !== on) changed.push({ what: 'family', family: changes.family, on });
    }
    if (patch.level && patch.level !== before.notify.level) changed.push({ what: 'level', level: patch.level });
    if (patch.tone && patch.tone !== before.notify.tone) changed.push({ what: 'tone', tone: patch.tone });
    settings.notify = { ...next, savedAt: new Date() };
  }
  if (changes.quietEnabled !== undefined && changes.quietEnabled !== before.quietEnabled) {
    settings.quietEnabled = changes.quietEnabled;
    changed.push({ what: 'quiet', on: changes.quietEnabled });
  }
  for (const key of ['quietStart', 'quietEnd']) {
    if (changes[key] !== undefined && changes[key] !== before[key]) {
      settings[key] = changes[key];
      changed.push({ what: key, time: changes[key] });
    }
  }
  if (!changed.length) throw actionError(400, 'Já está assim');

  await settings.save();
  await applyToQueue(actor.userId);
  const botAction = await recordBotAction(actor, { kind: 'updateNoticeSettings', itemType: 'Settings', item: settings, before });
  return { settings, changed, botAction };
}

// O desfazer dos avisos: volta o que era, inclusive "nunca salvou a página".
async function restoreNoticeSettings(userId, before) {
  const settings = await settingsOf(userId);
  settings.notify = before.notifySaved ? { ...before.notify, savedAt: new Date() } : { savedAt: null };
  settings.quietEnabled = before.quietEnabled;
  settings.quietStart = before.quietStart;
  settings.quietEnd = before.quietEnd;
  await settings.save();
  await applyToQueue(userId);
  return settings;
}

// `changes`: { theme: 'light' | 'dark', colorTheme }.
async function updateAppearance(actor, changes = {}) {
  if (changes.theme !== undefined && !THEMES.includes(changes.theme)) throw actionError(400, 'Tema desconhecido');
  if (changes.colorTheme !== undefined && !COLOR_THEMES.includes(changes.colorTheme)) throw actionError(400, 'Cor desconhecida');
  const settings = await settingsOf(actor.userId);
  const before = {};
  for (const key of ['theme', 'colorTheme']) {
    if (changes[key] !== undefined && changes[key] !== settings[key]) {
      before[key] = settings[key];
      settings[key] = changes[key];
    }
  }
  if (!Object.keys(before).length) throw actionError(400, 'Já está assim');
  await settings.save();
  const botAction = await recordBotAction(actor, { kind: 'updateAppearance', itemType: 'Settings', item: settings, before });
  return { settings, before, botAction };
}

module.exports = { updateNoticeSettings, restoreNoticeSettings, updateAppearance, FAMILY_BY_NAME, COLOR_THEMES };
