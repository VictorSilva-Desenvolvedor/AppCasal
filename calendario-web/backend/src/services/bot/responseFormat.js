// O formato obrigatório de resposta da IA, escrito uma vez e traduzido para o
// jeito de cada fornecedor (Gemini: responseSchema; Claude: JSON Schema em
// output_config.format). Também a conferência do que voltou: resposta fora do
// formato vira erro AI_BAD_RESPONSE, sem item inventado.
const {
  ACTION_TYPE_NAMES,
  DECISIONS,
  CONFIDENCES,
  RECURRENCES,
  TASK_KINDS,
  PERIODS,
  CATEGORIES,
  MEDIA_TYPES,
  ENTRY_TYPES,
  EMOTIONS,
  ALL_FIELDS,
  AGENT_DECISIONS,
  AGENT_ACTION_NAMES,
  TOOL_NAMES,
  QUERY_SUBJECTS,
  QUERY_RANGES,
  NOTICE_FAMILIES,
  NOTICE_LEVELS,
  TONES,
  THEME_MODES,
  COLOR_THEMES,
} = require('./actionTypes');

// Forma neutra: { kind, enum?, items?, nullable? }.
const FIELD_SPECS = {
  title: { kind: 'string' },
  date: { kind: 'string' },
  time: { kind: 'string' },
  recurrence: { kind: 'string', enum: RECURRENCES },
  daysOfWeek: { kind: 'array', items: { kind: 'integer' } },
  category: { kind: 'string', enum: CATEGORIES },
  onlyFor: { kind: 'string' },
  taskKind: { kind: 'string', enum: TASK_KINDS },
  period: { kind: 'string', enum: PERIODS },
  owner: { kind: 'string' },
  itemId: { kind: 'string' },
  person: { kind: 'string' },
  day: { kind: 'string' },
  quantity: { kind: 'number' },
  amount: { kind: 'number' },
  description: { kind: 'string' },
  paidBy: { kind: 'string' },
  mediaType: { kind: 'string', enum: MEDIA_TYPES },
  emotion: { kind: 'string', enum: EMOTIONS },
  intensity: { kind: 'integer' },
  months: { kind: 'integer' },
  financeCategory: { kind: 'string' },
  entryType: { kind: 'string', enum: ENTRY_TYPES },
  subject: { kind: 'string', enum: QUERY_SUBJECTS },
  range: { kind: 'string', enum: QUERY_RANGES },
  until: { kind: 'string' },
  odometer: { kind: 'number' },
  noticeFamily: { kind: 'string', enum: NOTICE_FAMILIES },
  enabled: { kind: 'boolean' },
  noticeLevel: { kind: 'string', enum: NOTICE_LEVELS },
  tone: { kind: 'string', enum: TONES },
  quietEnabled: { kind: 'boolean' },
  quietStart: { kind: 'string' },
  quietEnd: { kind: 'string' },
  themeMode: { kind: 'string', enum: THEME_MODES },
  colorTheme: { kind: 'string', enum: COLOR_THEMES },
};

const ACTION_SPEC = {
  kind: 'object',
  properties: {
    type: { kind: 'string', enum: ACTION_TYPE_NAMES },
    confidence: { kind: 'string', enum: CONFIDENCES },
    ...Object.fromEntries(ALL_FIELDS.map((f) => [f, { ...FIELD_SPECS[f], nullable: true }])),
  },
};

const RESULT_SPEC = {
  kind: 'object',
  properties: {
    decision: { kind: 'string', enum: DECISIONS },
    actions: { kind: 'array', items: ACTION_SPEC },
    question: { kind: 'string', nullable: true },
    missing: { kind: 'array', items: { kind: 'string' } },
    reply: { kind: 'string', nullable: true },
  },
};

// O formato do robô autônomo (robo-autonomo): o mesmo, mais
// - as decisões "lookup" (consultar antes de decidir) e "chat" (só responder);
// - o tipo undoMessage (desfazer o que uma mensagem da conversa fez, M1…);
// - o campo `review` da ação (palpite: grava, marca "confira" e oferece Desfazer);
// - `lookups`: as consultas pedidas (ferramentas de leitura, com filtros);
// - `remember`: o que a IA aprendeu e quer guardar na memória do casal.
// O formato antigo continua igual (as frases de teste medem o antigo também).
const AGENT_ACTION_SPEC = {
  kind: 'object',
  properties: {
    ...ACTION_SPEC.properties,
    type: { kind: 'string', enum: [...ACTION_TYPE_NAMES, ...AGENT_ACTION_NAMES] },
    review: { kind: 'boolean', nullable: true },
  },
};

const LOOKUP_SPEC = {
  kind: 'object',
  properties: {
    tool: { kind: 'string', enum: TOOL_NAMES },
    person: { kind: 'string', nullable: true },
    from: { kind: 'string', nullable: true },
    to: { kind: 'string', nullable: true },
    text: { kind: 'string', nullable: true },
    category: { kind: 'string', nullable: true },
    kind: { kind: 'string', nullable: true },
  },
};

const AGENT_RESULT_SPEC = {
  kind: 'object',
  properties: {
    decision: { kind: 'string', enum: AGENT_DECISIONS },
    lookups: { kind: 'array', items: LOOKUP_SPEC },
    actions: { kind: 'array', items: AGENT_ACTION_SPEC },
    question: { kind: 'string', nullable: true },
    missing: { kind: 'array', items: { kind: 'string' } },
    reply: { kind: 'string', nullable: true },
    remember: { kind: 'array', items: { kind: 'string' } },
  },
};

function toGemini(spec) {
  const out = { type: spec.kind.toUpperCase() };
  if (spec.enum) {
    out.format = 'enum';
    out.enum = spec.enum;
  }
  if (spec.nullable) out.nullable = true;
  if (spec.kind === 'array') out.items = toGemini(spec.items);
  if (spec.kind === 'object') {
    const keys = Object.keys(spec.properties);
    out.properties = Object.fromEntries(keys.map((k) => [k, toGemini(spec.properties[k])]));
    out.required = keys;
    out.propertyOrdering = keys;
  }
  return out;
}

function toJsonSchema(spec) {
  let out;
  if (spec.kind === 'object') {
    const keys = Object.keys(spec.properties);
    out = {
      type: 'object',
      properties: Object.fromEntries(keys.map((k) => [k, toJsonSchema(spec.properties[k])])),
      required: keys,
      additionalProperties: false,
    };
  } else if (spec.kind === 'array') {
    out = { type: 'array', items: toJsonSchema(spec.items) };
  } else {
    out = { type: spec.kind };
    if (spec.enum) out.enum = spec.enum;
  }
  return spec.nullable ? { anyOf: [out, { type: 'null' }] } : out;
}

const GEMINI_SCHEMA = toGemini(RESULT_SPEC);
const JSON_SCHEMA = toJsonSchema(RESULT_SPEC);
const AGENT_GEMINI_SCHEMA = toGemini(AGENT_RESULT_SPEC);
const AGENT_JSON_SCHEMA = toJsonSchema(AGENT_RESULT_SPEC);

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^(|([01]\d|2[0-3]):[0-5]\d)$/;

function badResponse(message) {
  const err = new Error(`Resposta da IA fora do formato: ${message}`);
  err.code = 'AI_BAD_RESPONSE';
  return err;
}

function checkValue(field, spec, value, where) {
  if (spec.kind === 'string' && typeof value !== 'string') throw badResponse(`${where}.${field} não é texto`);
  if (spec.kind === 'boolean' && typeof value !== 'boolean') throw badResponse(`${where}.${field} não é sim ou não`);
  if ((spec.kind === 'number' || spec.kind === 'integer') && typeof value !== 'number') {
    throw badResponse(`${where}.${field} não é número`);
  }
  if (spec.kind === 'integer' && !Number.isInteger(value)) throw badResponse(`${where}.${field} não é inteiro`);
  if (spec.kind === 'array' && !Array.isArray(value)) throw badResponse(`${where}.${field} não é lista`);
  if (spec.enum && !spec.enum.includes(value)) throw badResponse(`${where}.${field} desconhecido: ${value}`);
  if ((field === 'date' || field === 'day' || field === 'until') && !DAY.test(value)) {
    throw badResponse(`${where}.${field} fora do formato: ${value}`);
  }
  if (field === 'time' && !TIME.test(value)) throw badResponse(`${where}.time fora do formato: ${value}`);
  if ((field === 'quietStart' || field === 'quietEnd') && !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
    throw badResponse(`${where}.${field} fora do formato: ${value}`);
  }
  if (field === 'daysOfWeek' && !value.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)) {
    throw badResponse(`${where}.daysOfWeek fora de 0 a 6`);
  }
}

// Lê o texto (ou o objeto) devolvido pela IA e devolve a forma comum:
// { decision, actions: [{ type, confidence, ...campos preenchidos }], question, missing, reply }.
// Campos nulos somem da ação.
// `agent` (robo-autonomo): aceita também lookup/chat, undoMessage, `review`,
// `lookups` e `remember`.
function parseResult(raw, { agent = false } = {}) {
  let data = raw;
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw);
    } catch {
      throw badResponse('não é JSON');
    }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw badResponse('não é um objeto');
  const decisions = agent ? AGENT_DECISIONS : DECISIONS;
  const types = agent ? [...ACTION_TYPE_NAMES, ...AGENT_ACTION_NAMES] : ACTION_TYPE_NAMES;
  if (!decisions.includes(data.decision)) throw badResponse(`decisão desconhecida: ${data.decision}`);
  if (!Array.isArray(data.actions)) {
    // Na consulta e na conversa a IA às vezes deixa as ações de fora.
    if (agent && data.actions == null) data.actions = [];
    else throw badResponse('actions não é lista');
  }

  const actions = data.actions.map((a, i) => {
    const where = `actions[${i}]`;
    if (!a || typeof a !== 'object') throw badResponse(`${where} não é objeto`);
    if (!types.includes(a.type)) throw badResponse(`tipo de ação desconhecido: ${a.type}`);
    if (!CONFIDENCES.includes(a.confidence)) throw badResponse(`${where}.confidence desconhecida: ${a.confidence}`);
    const action = { type: a.type, confidence: a.confidence };
    for (const field of ALL_FIELDS) {
      const value = a[field];
      if (value === null || value === undefined) continue;
      checkValue(field, FIELD_SPECS[field], value, where);
      action[field] = value;
    }
    if (agent && a.review === true) action.review = true;
    return action;
  });

  const question = typeof data.question === 'string' && data.question.trim() ? data.question : null;
  const reply = typeof data.reply === 'string' && data.reply.trim() ? data.reply : null;
  const missing = Array.isArray(data.missing) ? data.missing.filter((m) => typeof m === 'string') : [];

  const result = { decision: data.decision, actions, question, missing, reply };
  if (agent) {
    result.lookups = parseLookups(data.lookups);
    result.remember = Array.isArray(data.remember)
      ? data.remember.filter((r) => typeof r === 'string' && r.trim()).map((r) => r.trim().slice(0, 200))
      : [];
    if (result.decision === 'lookup' && !result.lookups.length) throw badResponse('lookup sem consultas');
  }
  return result;
}

const LOOKUP_FILTERS = ['person', 'from', 'to', 'text', 'category', 'kind'];

// As consultas pedidas: ferramenta conhecida e filtros de texto (datas
// AAAA-MM-DD). Filtro fora do formato some, a consulta fica.
function parseLookups(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const item of list) {
    if (!item || typeof item !== 'object' || !TOOL_NAMES.includes(item.tool)) continue;
    const lookup = { tool: item.tool };
    for (const f of LOOKUP_FILTERS) {
      const v = item[f];
      if (typeof v !== 'string' || !v.trim()) continue;
      if ((f === 'from' || f === 'to') && !DAY.test(v)) continue;
      lookup[f] = v.trim();
    }
    out.push(lookup);
  }
  return out;
}

module.exports = { GEMINI_SCHEMA, JSON_SCHEMA, AGENT_GEMINI_SCHEMA, AGENT_JSON_SCHEMA, parseResult, badResponse };
