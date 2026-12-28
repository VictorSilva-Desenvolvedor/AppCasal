// UC6: o arquivo de frases é válido contra o cenário fixo.
const phrases = require('../../../evals/phrases');
const scenario = require('../../../evals/scenario');
const {
  ACTION_TYPES,
  DECISIONS,
  RECURRENCES,
  TASK_KINDS,
  PERIODS,
  CATEGORIES,
  MEDIA_TYPES,
  EMOTIONS,
  QUERY_SUBJECTS,
  QUERY_RANGES,
  NOTICE_FAMILIES,
  NOTICE_LEVELS,
  TONES,
  THEME_MODES,
  COLOR_THEMES,
} = require('../../../src/services/bot/actionTypes');
const EmotionEntry = require('../../../src/models/EmotionEntry');

const people = scenario.couple.map((p) => p.id);
const itemIds = new Set([
  ...scenario.habits.map((h) => h.id),
  ...scenario.tasks.map((t) => t.id),
  ...scenario.events.map((e) => e.id),
  ...scenario.vehicles.flatMap((v) => [v.id, ...v.payments.map((p) => p.id)]),
  ...scenario.watchlist.map((w) => w.id),
  ...scenario.expenses.map((e) => e.id),
]);

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^(|([01]\d|2[0-3]):[0-5]\d)$/;

function values(v) {
  return v && typeof v === 'object' && Array.isArray(v.anyOf) ? v.anyOf : [v];
}

function fieldOk(field, value, phrase) {
  switch (field) {
    case 'itemId':
      return itemIds.has(value) || Boolean(phrase.pending && value === phrase.pending.id);
    case 'owner':
      // "casal": rotina dos dois, uma para cada (habito-tarefa).
      return people.includes(value) || value === 'casal';
    case 'person':
    case 'paidBy':
      return people.includes(value);
    case 'onlyFor':
      return value === null || people.includes(value);
    case 'date':
    case 'day':
      return DAY.test(value);
    case 'time':
      return TIME.test(value);
    case 'recurrence':
      return RECURRENCES.includes(value);
    case 'daysOfWeek':
      return Array.isArray(value) && value.every((d) => Number.isInteger(d) && d >= 0 && d <= 6);
    case 'entryType':
      return ['despesa', 'receita'].includes(value);
    case 'taskKind':
      return TASK_KINDS.includes(value);
    case 'period':
      return PERIODS.includes(value);
    case 'category':
      return CATEGORIES.includes(value);
    case 'mediaType':
      return MEDIA_TYPES.includes(value);
    case 'emotion':
      return EMOTIONS.includes(value);
    case 'intensity':
      return Number.isInteger(value) && value >= 1 && value <= 5;
    case 'months':
      return Number.isInteger(value) && value > 0;
    case 'financeCategory':
      return typeof value === 'string' && value.trim().length > 0;
    case 'quantity':
    case 'amount':
      return typeof value === 'number' && value > 0;
    case 'subject':
      return QUERY_SUBJECTS.includes(value);
    case 'range':
      return value === null || QUERY_RANGES.includes(value);
    case 'title':
    case 'description':
      return typeof value === 'string' && value.trim().length > 0;
    case 'until':
      return DAY.test(value);
    case 'odometer':
      return typeof value === 'number' && value >= 0;
    case 'enabled':
    case 'quietEnabled':
      return typeof value === 'boolean';
    case 'noticeFamily':
      return NOTICE_FAMILIES.includes(value);
    case 'noticeLevel':
      return NOTICE_LEVELS.includes(value);
    case 'tone':
      return TONES.includes(value);
    case 'themeMode':
      return THEME_MODES.includes(value);
    case 'colorTheme':
      return COLOR_THEMES.includes(value);
    case 'quietStart':
    case 'quietEnd':
      return TIME.test(value) && value !== '';
    default:
      return false;
  }
}

function checkAction(action, phrase) {
  const where = `frase ${phrase.n} (${action.type})`;
  const spec = ACTION_TYPES[action.type];
  expect({ where, known: Boolean(spec) }).toEqual({ where, known: true });

  for (const [field, raw] of Object.entries(action)) {
    // paidAmount: o que o código grava (receita futura fica a receber), não um campo da IA.
    if (field === 'type' || field === 'titleWord' || field === 'paidAmount') continue;
    expect({ where, field, allowed: spec.fields.includes(field) }).toEqual({ where, field, allowed: true });
    for (const value of values(raw)) {
      expect({ where, field, value, ok: fieldOk(field, value, phrase) }).toEqual({ where, field, value, ok: true });
    }
  }
}

test('números únicos e em sequência', () => {
  const ns = phrases.map((p) => p.n);
  expect(new Set(ns).size).toBe(ns.length);
  expect(ns).toEqual(ns.map((_, i) => i + 1));
});

test('as 36 frases do plano estão lá, mais as do usuário', () => {
  expect(phrases.filter((p) => p.source === 'plano')).toHaveLength(36);
  expect(phrases.filter((p) => p.source === 'usuario').length).toBeGreaterThanOrEqual(5);
});

test('robo-no-grupo (UC18): frases do grupo com sinais do dia a dia e conversa a ignorar', () => {
  const grupo = phrases.filter((p) => p.source === 'grupo');
  expect(grupo.length).toBeGreaterThanOrEqual(8);
  expect(grupo.find((p) => p.text === 'saindo da academia').expect.actions[0]).toMatchObject({ type: 'checkinHabit', person: 'victor' });
  expect(grupo.find((p) => p.text === 'amanhã vou na academia').expect.decision).toBe('ignore');
  expect(grupo.filter((p) => p.expect.decision === 'ignore').length).toBeGreaterThanOrEqual(5);
});

test('consultas-do-robo (UC5): a 35 e a 54 esperam query; a 48 e a 65 continuam "ignore"', () => {
  const byN = (n) => phrases.find((p) => p.n === n);
  expect(byN(35).expect.actions).toEqual([{ type: 'query', subject: 'events', range: 'tomorrow' }]);
  expect(byN(54)).toMatchObject({ text: 'Quais eventos dessa semana?', source: 'usuario' });
  expect(byN(54).expect.actions[0]).toMatchObject({ type: 'query', subject: 'events', range: 'this_week' });
  expect(byN(48).expect.decision).toBe('ignore');
  expect(byN(65).expect.decision).toBe('ignore');
  expect(phrases.filter((p) => p.n >= 54 && p.n <= 70).length).toBe(17);
});

test('há frases nos dois grupos', () => {
  expect(phrases.filter((p) => p.group === 'A').length).toBeGreaterThan(0);
  expect(phrases.filter((p) => p.group === 'P').length).toBeGreaterThan(0);
});

test('a lista de emoções da IA é a mesma do registro', () => {
  expect(EMOTIONS).toEqual(EmotionEntry.EMOTIONS);
});

test('apelidos do cenário não colidem com nomes', () => {
  const names = scenario.couple.flatMap((p) => [p.name, ...(p.aliases || [])].map((s) => s.toLowerCase()));
  expect(new Set(names).size).toBe(names.length);
});

describe.each(phrases.map((p) => [p.n, p]))('frase %i', (_n, phrase) => {
  test('autor, grupo, texto e decisão válidos', () => {
    expect(people).toContain(phrase.from);
    expect(['A', 'P']).toContain(phrase.group);
    expect(['plano', 'usuario', 'grupo', 'consulta', 'completas']).toContain(phrase.source);
    expect(typeof phrase.text).toBe('string');
    expect(phrase.text.trim()).not.toBe('');
    expect(DECISIONS).toContain(phrase.expect.decision);
  });

  test('ações coerentes com a decisão', () => {
    const { decision, actions = [] } = phrase.expect;
    if (decision === 'do') expect(actions.length).toBeGreaterThan(0);
    if (decision === 'ignore' || decision === 'refuse') expect(actions).toHaveLength(0);
    if (decision !== 'ask') expect(phrase.expect.guess).toBeUndefined();
  });

  test('toda ação tem tipo conhecido e aponta para o cenário', () => {
    const { actions = [], optional = [], guess = [] } = phrase.expect;
    for (const action of [...actions, ...optional, ...guess]) checkAction(action, phrase);
  });

  test('pergunta em aberto, se houver, é de uma pessoa do casal', () => {
    if (!phrase.pending) return;
    expect(people).toContain(phrase.pending.from);
    expect(phrase.pending.question).toBeTruthy();
    expect(ACTION_TYPES[phrase.pending.draft.type]).toBeDefined();
  });
});
