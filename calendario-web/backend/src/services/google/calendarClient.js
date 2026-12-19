// Falar com o Google Agenda (agenda-google): criar a agenda "AppCasal" na
// conta de uma pessoa e criar, corrigir e apagar eventos nela, sempre com a
// autorização daquela pessoa. Nada é compartilhado e ninguém é convidado
// (sendUpdates=none). Todo pedido passa por transport.send.
const GoogleLink = require('../../models/GoogleLink');
const transport = require('./transport');
const auth = require('./auth');
const { TIMEZONE } = require('../../utils/dayKey');

const BASE = 'https://www.googleapis.com/calendar/v3';
const CALENDAR_NAME = 'AppCasal';
const RETRY_REASONS = ['rateLimitExceeded', 'userRateLimitExceeded'];

function googleError(status, body) {
  const reason = body?.error?.errors?.[0]?.reason || '';
  const message = body?.error?.message || body?.error || `HTTP ${status}`;
  const err = new Error(`Google respondeu ${status}: ${message}`);
  err.status = status;
  err.reason = reason;
  // Passageiras: fora do ar, limite de uso, rede. As outras (pedido recusado)
  // não melhoram tentando de novo logo.
  err.retryable = status >= 500 || status === 429 || (status === 403 && RETRY_REASONS.includes(reason));
  return err;
}

// Um pedido com a autorização da pessoa. Acesso recusado (401) no meio do
// caminho: força a renovação e repete uma vez.
async function call(userId, { method, path, json }) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const token = await auth.accessTokenFor(userId);
    let res;
    try {
      res = await transport.send({ method, url: `${BASE}${path}`, headers: { Authorization: `Bearer ${token}` }, json });
    } catch (err) {
      const netErr = new Error(`Sem resposta do Google: ${err.message}`);
      netErr.retryable = true;
      netErr.status = 0;
      throw netErr;
    }
    if (res.status === 401 && attempt === 0) {
      await GoogleLink.updateOne({ user: userId }, { $set: { accessExpiresAt: new Date(0) } });
      continue;
    }
    if (res.status >= 200 && res.status < 300) return res;
    throw googleError(res.status, res.body);
  }
  throw googleError(401, null);
}

// A agenda do app na conta da pessoa; cria na primeira vez.
async function ensureCalendar(userId) {
  const link = await GoogleLink.findOne({ user: userId });
  if (link?.calendarId) return link.calendarId;
  const { body } = await call(userId, { method: 'POST', path: '/calendars', json: { summary: CALENDAR_NAME, timeZone: TIMEZONE } });
  await GoogleLink.updateOne({ user: userId }, { $set: { calendarId: body.id } });
  return body.id;
}

const eventsPath = (calendarId, eventId = '') =>
  `/calendars/${encodeURIComponent(calendarId)}/events${eventId ? `/${encodeURIComponent(eventId)}` : ''}?sendUpdates=none`;

// Cria; se o identificador já existe (resposta perdida, ou um apagado que o
// desfazer recriou), corrige o existente, o que também o reativa. Com
// `known` (já foi enviado antes), corrige direto e só cria se o Google não o
// tiver mais.
async function upsertEvent(userId, calendarId, event, { known = false } = {}) {
  if (known) {
    try {
      return (await call(userId, { method: 'PUT', path: eventsPath(calendarId, event.id), json: event })).body;
    } catch (err) {
      if (err.status !== 404) throw err;
    }
  }
  try {
    return (await call(userId, { method: 'POST', path: eventsPath(calendarId), json: event })).body;
  } catch (err) {
    if (err.status !== 409) throw err;
  }
  return (await call(userId, { method: 'PUT', path: eventsPath(calendarId, event.id), json: event })).body;
}

// Apaga. Já apagado (410) ou inexistente (404) conta como apagado: 'gone'.
async function removeEvent(userId, calendarId, eventId) {
  try {
    await call(userId, { method: 'DELETE', path: eventsPath(calendarId, eventId) });
    return 'deleted';
  } catch (err) {
    if (err.status === 404 || err.status === 410) return 'gone';
    throw err;
  }
}

module.exports = { ensureCalendar, upsertEvent, removeEvent, CALENDAR_NAME };
