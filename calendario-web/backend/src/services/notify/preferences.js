// Preferências de aviso de cada pessoa (ajustes-de-avisos; costuras.md
// "preferences"). Tudo o que decide se um aviso chega, e como, passa por aqui.
//
// A forma gravada fica em Settings.notify (níveis, tom, famílias, tipos
// desligados, som por família, hora marcada no silêncio); silêncio e pausa
// ficam em Settings (quietEnabled, quietStart, quietEnd, pausedUntil).
const { timeKeyFromDate } = require('../../utils/dayKey');

const LEVELS = ['essencial', 'medio', 'completo'];
const TONES = ['direto', 'carinhoso', 'brincalhao'];
const SOUNDS = ['app', 'on', 'off'];
const FAMILY_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const NOTIFY_FIELDS = ['level', 'tone', 'families', 'mutedTypes', 'sound', 'timedBreaksQuiet', 'autoTune'];

const DEFAULTS = Object.freeze({
  level: 'completo',
  tone: 'carinhoso',
  timedBreaksQuiet: true,
  // "Ajustar sozinho" (medir-avisos): o motor pode mover horários e pôr
  // tipos em descanso.
  autoTune: true,
});

const allFamilies = (value) => Object.fromEntries(FAMILY_LETTERS.map((l) => [l, value]));

function defaults() {
  return {
    ...DEFAULTS,
    families: allFamilies(true),
    mutedTypes: [],
    sound: allFamilies('app'),
  };
}

const isPlainObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);

// Confere o que a tela mandou em `notify`. Devolve a mensagem do primeiro
// problema, ou null. `knownType(code)` diz se o tipo existe no catálogo.
function validatePatch(patch, knownType) {
  if (!isPlainObject(patch)) return 'notify precisa ser um objeto';
  for (const key of Object.keys(patch)) {
    if (!NOTIFY_FIELDS.includes(key)) return `campo desconhecido: ${key}`;
  }
  if (patch.level !== undefined && !LEVELS.includes(patch.level)) return 'nível desconhecido';
  if (patch.tone !== undefined && !TONES.includes(patch.tone)) return 'tom desconhecido';
  if (patch.timedBreaksQuiet !== undefined && typeof patch.timedBreaksQuiet !== 'boolean') {
    return 'timedBreaksQuiet precisa ser sim ou não';
  }
  if (patch.autoTune !== undefined && typeof patch.autoTune !== 'boolean') return 'autoTune precisa ser sim ou não';
  if (patch.families !== undefined) {
    if (!isPlainObject(patch.families)) return 'families precisa ser um objeto';
    for (const [letter, on] of Object.entries(patch.families)) {
      if (!FAMILY_LETTERS.includes(letter)) return `família desconhecida: ${letter}`;
      if (typeof on !== 'boolean') return `família ${letter} precisa ser sim ou não`;
    }
  }
  if (patch.sound !== undefined) {
    if (!isPlainObject(patch.sound)) return 'sound precisa ser um objeto';
    for (const [letter, value] of Object.entries(patch.sound)) {
      if (!FAMILY_LETTERS.includes(letter)) return `família desconhecida: ${letter}`;
      if (!SOUNDS.includes(value)) return `som desconhecido: ${value}`;
    }
  }
  if (patch.mutedTypes !== undefined) {
    if (!Array.isArray(patch.mutedTypes)) return 'mutedTypes precisa ser uma lista';
    for (const code of patch.mutedTypes) {
      if (typeof code !== 'string' || !knownType(code)) return `tipo desconhecido: ${code}`;
    }
  }
  return null;
}

// Junta o que veio da tela com o que vale hoje (sem gravar).
function applyPatch(current, patch) {
  const next = { ...current, families: { ...current.families }, sound: { ...current.sound } };
  if (patch.level !== undefined) next.level = patch.level;
  if (patch.tone !== undefined) next.tone = patch.tone;
  if (patch.timedBreaksQuiet !== undefined) next.timedBreaksQuiet = patch.timedBreaksQuiet;
  if (patch.autoTune !== undefined) next.autoTune = patch.autoTune;
  if (patch.families) Object.assign(next.families, patch.families);
  if (patch.sound) Object.assign(next.sound, patch.sound);
  if (patch.mutedTypes) next.mutedTypes = [...new Set(patch.mutedTypes)];
  return next;
}

// Os tipos de "o que o parceiro fez" que a chave antiga
// `notifyOnPartnerActivity` desligava (o empurrão tinha a chave própria).
const PARTNER_TYPES = [
  'E.parceiro-fez',
  'E.tarefa-para-voce',
  'E.apagou-da-sua-lista',
  'E.os-dois',
  'E.humor',
  'E.apoio',
  'E.reacao',
  'E.bloco-fechado',
  'E.tarefa-feita',
];

// Tradução das chaves antigas (tabela do plano). `notifyOnInvite` e
// `notificationChannel` são ignoradas: o convite saiu e ninguém lia o canal.
function fromLegacy(settings) {
  const prefs = defaults();
  if (!settings) return prefs;
  if (settings.remindersMuted === true) prefs.families.A = false;
  if (settings.habitRemindersMuted === true) prefs.families.B = false;
  if (settings.notifyOnPartnerActivity === false) prefs.mutedTypes.push(...PARTNER_TYPES);
  if (settings.notifyOnHabitNudge === false) prefs.mutedTypes.push('E.empurrao');
  return prefs;
}

// O que vale para a pessoa agora, a partir do registro de Settings (ou nada).
// Enquanto ela não salvou a página Avisos, vale a tradução das chaves antigas.
function effective(settings) {
  const base = defaults();
  const saved = settings?.notify;
  if (!saved || !saved.savedAt) return fromLegacy(settings);
  return {
    level: LEVELS.includes(saved.level) ? saved.level : base.level,
    tone: TONES.includes(saved.tone) ? saved.tone : base.tone,
    families: { ...base.families, ...pick(saved.families, FAMILY_LETTERS) },
    mutedTypes: [...(saved.mutedTypes || [])],
    sound: { ...base.sound, ...pick(saved.sound, FAMILY_LETTERS) },
    timedBreaksQuiet: saved.timedBreaksQuiet !== false,
    autoTune: saved.autoTune !== false,
  };
}

// ---------------------------------------------------------------------------
// "Pode receber agora?" — a pergunta única. A fila pergunta ao planejar o dia
// (não cria o aviso) e na hora de enviar (cancela ou segura).

const DEFAULT_QUIET = { quietStart: '22:00', quietEnd: '04:30' };
// Aviso que passa sempre: o botão de teste de Configurações.
const ALWAYS = new Set(['G.teste']);

const levelRank = (level) => {
  const i = LEVELS.indexOf(level);
  return i === -1 ? LEVELS.length - 1 : i;
};

// Silêncio de quietStart (inclusive) a quietEnd (exclusive), em hora de São
// Paulo. Desligado (`quietEnabled: false`) nunca é silêncio.
function isQuiet(now, settings) {
  if (settings?.quietEnabled === false) return false;
  const start = settings?.quietStart || DEFAULT_QUIET.quietStart;
  const end = settings?.quietEnd || DEFAULT_QUIET.quietEnd;
  if (start === end) return false;
  const t = timeKeyFromDate(now);
  return start < end ? t >= start && t < end : t >= start || t < end;
}

function isPaused(now, settings) {
  return Boolean(settings?.pausedUntil && new Date(settings.pausedUntil).getTime() > now.getTime());
}

// O que as preferências dizem deste tipo, sem olhar a hora.
// -> { ok: true } ou { ok: false, reason: 'family-off' | 'type-off' | 'level' | 'resting' }
// `prefs.resting`: os tipos que o motor pôs em descanso (medir-avisos,
// tuning.withResting); fora do Settings, entram só quando alguém junta.
function allows(def, prefs) {
  if (ALWAYS.has(def.code)) return { ok: true };
  if (prefs.families[def.family] === false) return { ok: false, reason: 'family-off' };
  if (prefs.mutedTypes.includes(def.code)) return { ok: false, reason: 'type-off' };
  if (levelRank(def.level) > levelRank(prefs.level)) return { ok: false, reason: 'level' };
  if (prefs.resting && prefs.resting.includes(def.code)) return { ok: false, reason: 'resting' };
  return { ok: true };
}

// A pergunta inteira, para a hora `now`.
// -> { ok: true, silent } ou { ok: false, reason, hold }
// `hold: true` (silêncio, pausa): o aviso espera. `hold: false` (família,
// tipo ou nível): a pessoa não quer, o aviso é cancelado.
// `silent: true`: sai, mas sem som (hora marcada durante a pausa).
function canReceive(def, settings, now = new Date(), prefs = effective(settings)) {
  const allowed = allows(def, prefs);
  if (!allowed.ok) return { ...allowed, hold: false };
  if (isPaused(now, settings)) {
    return def.timed ? { ok: true, silent: true } : { ok: false, reason: 'pause', hold: true };
  }
  if (isQuiet(now, settings) && !(def.timed && prefs.timedBreaksQuiet)) {
    return { ok: false, reason: 'quiet', hold: true };
  }
  return { ok: true, silent: false };
}

// "O que toca": o app não muda o som de um canal do Android depois de criado,
// então a escolha decide em que grupo o aviso sai.
// - 'app': o grupo que o catálogo (ou o próprio aviso) escolheu
// - 'on': atencao (Casal sai em casal)
// - 'off': sistema (Robô sai em conversa)
function soundGroupFor(family, group, prefs) {
  const choice = prefs?.sound?.[family] || 'app';
  if (choice === 'on') return family === 'E' ? 'casal' : 'atencao';
  if (choice === 'off') return family === 'G' ? 'conversa' : 'sistema';
  return group;
}

function pick(obj, keys) {
  const out = {};
  if (!obj) return out;
  for (const k of keys) if (obj[k] !== undefined && obj[k] !== null) out[k] = obj[k];
  return out;
}

module.exports = {
  LEVELS,
  TONES,
  SOUNDS,
  FAMILY_LETTERS,
  PARTNER_TYPES,
  defaults,
  fromLegacy,
  validatePatch,
  isQuiet,
  isPaused,
  allows,
  canReceive,
  soundGroupFor,
  applyPatch,
  effective,
};
