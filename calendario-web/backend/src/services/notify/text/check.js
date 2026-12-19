// O conferente da segunda linha escrita pela IA (texto-por-ia). Função pura,
// sem banco: a linha só pode repetir o que está na lista de permitidos do
// aviso (título, fatos e os nomes das duas pessoas). Procura algarismos,
// horas, quantidades por extenso, dias e nomes do casal; qualquer um de fora
// descarta a linha. Não entende sentido: "você já fez hoje" passa mesmo se
// for falso (as defesas contra isso estão no plano).
const MAX_LENGTH = 90;

// Sem acento e em minúsculas, para comparar.
function normalize(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

const words = (text) => normalize(text).split(/[^a-z0-9]+/).filter(Boolean);

// Números por extenso. "um" e "uma" ficam de fora: são artigos.
const UNITS = ['zero', null, 'dois', 'tres', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
const TENS = [null, null, 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
const NUMBER_WORDS = new Set([
  ...UNITS.filter(Boolean),
  'duas', 'catorze', 'cem', 'cento', 'mil', 'duzia', 'duzias', 'dezena', 'dezenas', 'centena', 'centenas',
  ...TENS.filter(Boolean),
]);

// As palavras de um número (12 -> ["doze"], 2 -> ["dois", "duas"]).
function numberWords(n) {
  if (!Number.isInteger(n) || n < 0) return [];
  if (n === 2) return ['dois', 'duas'];
  if (n === 14) return ['quatorze', 'catorze'];
  if (n < 20) return UNITS[n] ? [UNITS[n]] : [];
  if (n < 100) {
    const out = [TENS[Math.floor(n / 10)]];
    if (n % 10) out.push(...numberWords(n % 10));
    return out;
  }
  if (n === 100) return ['cem'];
  return [];
}

const DAY_WORDS = ['amanha', 'ontem', 'anteontem', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado', 'domingo'];
const HOUR_PATTERNS = [/meio-dia/, /meio dia/, /meia-noite/, /meia noite/];

// Os permitidos de um aviso: { title, facts, people }.
function allowedFrom({ title = '', facts = {}, people = [] }) {
  const texts = [title, ...people];
  const collect = (value) => {
    if (value === null || value === undefined || typeof value === 'boolean') return;
    if (Array.isArray(value)) return value.forEach(collect);
    if (typeof value === 'object') return Object.values(value).forEach(collect);
    texts.push(String(value));
  };
  collect(facts);
  const text = ` ${texts.map(normalize).join(' | ')} `;
  const numbers = new Set(text.match(/\d+/g) || []);
  const spelled = new Set();
  for (const n of numbers) numberWords(Number(n)).forEach((w) => spelled.add(w));
  for (const w of words(text)) if (NUMBER_WORDS.has(w)) spelled.add(w);
  return { text, words: new Set(words(text)), numbers, spelled };
}

// O nome aparece na linha como palavra(s) inteira(s)?
function hasPhrase(normalizedLine, phrase) {
  const p = normalize(phrase).trim();
  if (!p) return false;
  const escaped = p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`).test(normalizedLine);
}

// Devolve { ok: true } ou { ok: false, reason }. Motivos: empty, long,
// question, emoji, number, hour, quantity, day, name.
function checkLine(line, { allowed, knownNames = [], maxLength = MAX_LENGTH }) {
  const raw = String(line || '').trim();
  if (!raw) return { ok: false, reason: 'empty' };
  if (raw.length > maxLength) return { ok: false, reason: 'long' };
  if (raw.includes('?')) return { ok: false, reason: 'question' };
  if ((raw.match(/\p{Extended_Pictographic}/gu) || []).length > 1) return { ok: false, reason: 'emoji' };

  const norm = normalize(raw);
  for (const n of norm.match(/\d+/g) || []) {
    if (!allowed.numbers.has(n)) return { ok: false, reason: 'number' };
  }
  for (const pattern of HOUR_PATTERNS) {
    if (pattern.test(norm) && !pattern.test(allowed.text)) return { ok: false, reason: 'hour' };
  }
  const lineWords = words(norm);
  for (const w of lineWords) {
    if (NUMBER_WORDS.has(w) && !allowed.spelled.has(w)) return { ok: false, reason: 'quantity' };
  }
  for (const w of lineWords) {
    if (DAY_WORDS.includes(w) && !allowed.words.has(w)) return { ok: false, reason: 'day' };
  }
  for (const name of knownNames) {
    if (hasPhrase(norm, name) && !hasPhrase(allowed.text, name)) return { ok: false, reason: 'name' };
  }
  return { ok: true };
}

module.exports = { checkLine, allowedFrom, normalize, numberWords, MAX_LENGTH };
