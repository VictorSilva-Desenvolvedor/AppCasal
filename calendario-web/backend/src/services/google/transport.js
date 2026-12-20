// O único caminho de rede até o Google (agenda-google). Todo pedido passa por
// `send`; os testes trocam o transporte por um Google de mentira
// (tests/helpers/fakeGoogle.js). Sem biblioteca do Google: fetch, como a
// chamada da IA (services/aiService.js).
//
// Pedido: { method, url, headers?, form? (corpo x-www-form-urlencoded), json?,
// raw? (texto puro; o tipo vai em headers, como o conteúdo de um arquivo do Drive) }
// Resposta: { status, body } (body já lido como JSON, ou null).
const TIMEOUT_MS = 15000;

async function fetchTransport({ method = 'GET', url, headers = {}, form, json, raw }) {
  const init = { method, headers: { ...headers }, signal: AbortSignal.timeout(TIMEOUT_MS) };
  if (form) {
    init.headers['Content-Type'] = 'application/x-www-form-urlencoded';
    init.body = new URLSearchParams(form).toString();
  } else if (json) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(json);
  } else if (raw !== undefined) {
    init.body = raw;
  }
  const response = await fetch(url, init);
  const text = await response.text().catch(() => '');
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = { raw: text.slice(0, 500) };
  }
  return { status: response.status, body };
}

let current = fetchTransport;

function send(req) {
  return current(req);
}

function useTransport(fn) {
  current = fn;
}

function resetTransport() {
  current = fetchTransport;
}

module.exports = { send, useTransport, resetTransport };
