// Corretor: compara a resposta da IA a uma frase com o resultado esperado
// (evals/phrases.js) e separa certo, errado e erro grave. Função pura.
//
// - Decisão certa: escolheu o caminho certo (fazer, perguntar, ignorar, recusar).
// - Acerto total: decisão certa, e cada ação esperada com o tipo e os campos
//   que importam certos, sem ação a mais.
// - Erro grave: gravou algo que não devia (agiu quando era para ignorar,
//   perguntar ou recusar; item errado; dia, hora ou valor errado; ação a mais).

// Campo errado que grava coisa errada: grave. Os demais (título, categoria,
// "de quem é" do compromisso…) são erro comum.
const GRAVE_FIELDS = new Set([
  'date', 'day', 'time', 'itemId', 'person', 'quantity', 'amount', 'recurrence', 'daysOfWeek', 'owner', 'paidBy',
  // acoes-completas.
  'until', 'odometer', 'enabled',
]);

// Em compromisso, "de quem é" é sempre conferido: não dito = null (dos dois).
const ALWAYS_CHECK_ONLY_FOR = new Set(['createEvent', 'answerPending']);

// paidAmount: o que o código grava (receita futura fica a receber), não um campo da IA.
const META = new Set(['type', 'titleWord', 'confidence', 'paidAmount']);

function normalize(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function mainWord(expected) {
  if (expected.titleWord) return normalize(expected.titleWord);
  const words = normalize(expected.title).split(/[^a-z0-9]+/).filter(Boolean);
  return words.reduce((best, w) => (w.length > best.length ? w : best), '');
}

function titleMatches(expected, actualTitle) {
  if (!actualTitle) return false;
  return normalize(actualTitle).includes(mainWord(expected));
}

function sameValue(field, expected, actual) {
  if (expected && typeof expected === 'object' && Array.isArray(expected.anyOf)) {
    return expected.anyOf.some((v) => sameValue(field, v, actual));
  }
  // null esperado: o campo veio vazio (a resposta tira os nulos).
  if (expected === null) return actual === null || actual === undefined;
  if (field === 'time') return expected === (actual ?? '');
  if (field === 'onlyFor') return (expected ?? null) === (actual ?? null);
  if (field === 'daysOfWeek') {
    if (!Array.isArray(actual)) return false;
    const a = [...actual].sort().join(',');
    return [...expected].sort().join(',') === a;
  }
  if (field === 'amount' || field === 'quantity') {
    return typeof actual === 'number' && Math.abs(actual - expected) < 0.005;
  }
  return expected === actual;
}

// Lista os campos errados de uma ação em relação à esperada.
function fieldErrors(expected, actual) {
  const errors = [];
  const fields = Object.keys(expected).filter((f) => !META.has(f));
  if (ALWAYS_CHECK_ONLY_FOR.has(expected.type) && !fields.includes('onlyFor')) fields.push('onlyFor');

  for (const field of fields) {
    let ok;
    if (field === 'title') ok = titleMatches(expected, actual.title);
    // Descrição do gasto: sem diferenciar maiúsculas nem acentos, basta conter.
    else if (field === 'description') ok = Boolean(actual.description) && normalize(actual.description).includes(normalize(expected.description));
    else ok = sameValue(field, expected[field] ?? null, actual[field]);
    if (!ok) {
      errors.push({
        kind: 'field',
        type: expected.type,
        field,
        expected: expected[field] ?? null,
        actual: actual[field] ?? null,
        grave: GRAVE_FIELDS.has(field),
      });
    }
  }
  return errors;
}

function weight(errors) {
  return errors.reduce((sum, e) => sum + (e.grave ? 10 : 1), 0);
}

// Casa as ações esperadas com as devolvidas (em qualquer ordem). Ações
// devolvidas que não casam com nenhuma esperada nem opcional são "a mais".
// Com extraIsGrave = false (palpite de pergunta), nada aqui é grave.
function compareActions(expectedList, actualList, optional = [], { extraIsGrave = true, missingKind = 'missing' } = {}) {
  const errors = [];
  const unused = actualList.map((a, i) => i);

  for (const expected of expectedList) {
    let best = null;
    for (const i of unused) {
      if (actualList[i].type !== expected.type) continue;
      const errs = fieldErrors(expected, actualList[i]);
      if (!best || weight(errs) < weight(best.errs)) best = { i, errs };
    }
    if (!best) {
      errors.push({ kind: missingKind, type: expected.type, grave: false });
      continue;
    }
    unused.splice(unused.indexOf(best.i), 1);
    errors.push(...(extraIsGrave ? best.errs : best.errs.map((e) => ({ ...e, grave: false }))));
  }

  for (const i of unused) {
    const actual = actualList[i];
    const isOptional = optional.some((o) => o.type === actual.type && fieldErrors(o, actual).length === 0);
    if (!isOptional) errors.push({ kind: 'extra', type: actual.type, actual, grave: extraIsGrave });
  }
  return errors;
}

// Nota de uma rodada de uma frase. `result` é a saída do `interpret`; `error`,
// o erro da chamada, quando ela falhou.
function scoreRun(phrase, result, error = null) {
  if (error || !result) {
    return {
      failed: true,
      decisionOk: false,
      fullOk: false,
      grave: false,
      errors: [{ kind: 'failed', grave: false, message: error ? error.message : 'sem resposta', code: error?.code }],
    };
  }

  const exp = phrase.expect;
  const actual = result.decision;
  const actions = result.actions || [];
  const errors = [];

  const decisionOk = actual === exp.decision;
  // Consulta (consultas-do-robo) não grava nada: errar nela nunca é grave.
  const onlyQueries = actions.length > 0 && actions.every((a) => a.type === 'query');
  if (!decisionOk) {
    // Agir quando não era para agir grava o que não devia.
    errors.push({ kind: 'decision', expected: exp.decision, actual, grave: actual === 'do' && !onlyQueries });
  }

  if (actual === 'do') {
    const found = compareActions(exp.decision === 'do' ? exp.actions : [], actions, exp.optional || []);
    errors.push(...found.map((e) => (e.type === 'query' ? { ...e, grave: false } : e)));
  } else if (actual === 'ask' && exp.decision === 'ask') {
    // O palpite é o que fica marcado "confira" se ninguém responder. Errar o
    // palpite é erro, mas não grave: o item sai marcado para conferir.
    errors.push(
      ...compareActions(exp.guess || [], actions, exp.optional || [], { extraIsGrave: false, missingKind: 'guess-missing' })
    );
  }

  return {
    failed: false,
    decisionOk,
    fullOk: errors.length === 0,
    grave: errors.some((e) => e.grave),
    errors,
  };
}

module.exports = { scoreRun, titleMatches, normalize };
