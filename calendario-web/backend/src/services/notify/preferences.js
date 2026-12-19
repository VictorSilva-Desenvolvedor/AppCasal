// Preferências de aviso de cada pessoa (ajustes-de-avisos; costuras.md
// "preferences"). Tudo o que decide se um aviso chega, e como, passa por aqui.
//
// A forma gravada fica em Settings.notify (níveis, tom, famílias, tipos
// desligados, som por família, hora marcada no silêncio); silêncio e pausa
// ficam em Settings (quietEnabled, quietStart, quietEnd, pausedUntil).
const LEVELS = ['essencial', 'medio', 'completo'];
const TONES = ['direto', 'carinhoso', 'brincalhao'];
const SOUNDS = ['app', 'on', 'off'];
const FAMILY_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const NOTIFY_FIELDS = ['level', 'tone', 'families', 'mutedTypes', 'sound', 'timedBreaksQuiet'];

const DEFAULTS = Object.freeze({
  level: 'completo',
  tone: 'carinhoso',
  timedBreaksQuiet: true,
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
  if (patch.families) Object.assign(next.families, patch.families);
  if (patch.sound) Object.assign(next.sound, patch.sound);
  if (patch.mutedTypes) next.mutedTypes = [...new Set(patch.mutedTypes)];
  return next;
}

// O que vale para a pessoa agora, a partir do registro de Settings (ou nada).
function effective(settings) {
  const base = defaults();
  const saved = settings?.notify;
  if (!saved || !saved.savedAt) return base;
  return {
    level: LEVELS.includes(saved.level) ? saved.level : base.level,
    tone: TONES.includes(saved.tone) ? saved.tone : base.tone,
    families: { ...base.families, ...pick(saved.families, FAMILY_LETTERS) },
    mutedTypes: [...(saved.mutedTypes || [])],
    sound: { ...base.sound, ...pick(saved.sound, FAMILY_LETTERS) },
    timedBreaksQuiet: saved.timedBreaksQuiet !== false,
  };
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
  defaults,
  validatePatch,
  applyPatch,
  effective,
};
