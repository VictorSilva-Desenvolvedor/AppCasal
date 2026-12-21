// consultas-do-robo, UC2: o formato aceita a consulta (`query`) com assunto,
// período, dia e pessoa; o que foge da lista é AI_BAD_RESPONSE.
const { parseResult } = require('../../../../src/services/bot/responseFormat');
const { checkAgainstContext } = require('../../../../src/services/bot/contextCheck');
const { QUERY_SUBJECTS, QUERY_RANGES, ACTION_TYPES } = require('../../../../src/services/bot/actionTypes');

function result(action) {
  return { decision: 'do', actions: [{ type: 'query', confidence: 'high', ...action }], question: null, missing: [], reply: null };
}

const context = {
  now: '2026-12-17T10:00',
  sender: 'victor',
  couple: [
    { id: 'victor', name: 'Victor' },
    { id: 'maria', name: 'Maria' },
  ],
};

test('o tipo query existe com os campos da consulta', () => {
  expect(ACTION_TYPES.query.fields).toEqual(['subject', 'range', 'date', 'person']);
  expect(QUERY_SUBJECTS).toEqual(['events', 'tasks', 'bills', 'spending', 'habits', 'watchlist', 'other']);
  expect(QUERY_RANGES).toEqual(['today', 'tomorrow', 'day', 'this_week', 'next_week', 'this_month', 'next_month']);
});

test('aceita assunto, período, dia e pessoa', () => {
  const out = parseResult(result({ subject: 'events', range: 'day', date: '2026-12-24', person: 'maria' }));
  expect(out.actions[0]).toEqual({ type: 'query', confidence: 'high', subject: 'events', range: 'day', date: '2026-12-24', person: 'maria' });
});

test('assunto ou período fora da lista é recusado', () => {
  expect(() => parseResult(result({ subject: 'weather' }))).toThrow(expect.objectContaining({ code: 'AI_BAD_RESPONSE' }));
  expect(() => parseResult(result({ subject: 'events', range: 'yesterday' }))).toThrow(expect.objectContaining({ code: 'AI_BAD_RESPONSE' }));
});

test('pessoa de fora do casal é AI_BAD_RESPONSE', () => {
  const out = parseResult(result({ subject: 'tasks', person: 'ana' }));
  expect(() => checkAgainstContext(out, context, 'e as da ana?')).toThrow(expect.objectContaining({ code: 'AI_BAD_RESPONSE' }));
  const ok = parseResult(result({ subject: 'tasks', person: 'maria' }));
  expect(() => checkAgainstContext(ok, context, 'e as da clara?')).not.toThrow();
});
