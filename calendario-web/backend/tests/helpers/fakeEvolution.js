// Uma Evolution de mentira (whatsapp-na-vps): troca o transporte de
// services/whatsapp/evolutionClient.js por uma memória com a instância, os
// grupos e as mensagens enviadas. Nenhum teste fala com o WhatsApp.
//
// Uso:
//   const evo = fakeEvolution.install();   // em beforeEach (liga as variáveis)
//   evo.setState('open');                   // open | connecting | close
//   evo.addGroup({ id: '1203...@g.us', subject: 'Nós dois', participants: [...] });
//   evo.failNext(500) / evo.failNext('network')
//   fakeEvolution.uninstall();              // em afterEach
const client = require('../../src/services/whatsapp/evolutionClient');

const TEST_ENV = {
  EVOLUTION_URL: 'http://evolution.teste:8080',
  EVOLUTION_API_KEY: 'chave-evolution-teste',
  EVOLUTION_INSTANCE: 'appcasal',
  WHATSAPP_WEBHOOK_SECRET: 'segredo-dos-avisos',
  WHATSAPP_WEBHOOK_URL: 'http://172.31.240.1:3000/api/bot/whatsapp',
  WHATSAPP_TEAM: 'principal',
};

function setEnv() {
  Object.assign(process.env, TEST_ENV);
}

function clearEnv() {
  for (const key of Object.keys(TEST_ENV)) delete process.env[key];
}

function createFake() {
  let seq = 0;
  const failures = [];
  const api = {
    calls: [],
    instance: null, // { name, settings, webhook }
    state: 'close',
    groups: [],
    sent: [], // { number, text, id }
    reactions: [],
    // Enquetes enviadas (resumo-no-grupo): { number, name, values, selectableCount, id }.
    polls: [],
    // Áudio de mentira devolvido por getBase64FromMediaMessage (robo-no-grupo).
    media: { base64: Buffer.from('audio de mentira').toString('base64'), mimetype: 'audio/ogg; codecs=opus' },
    restarts: 0,
    pairingCode: 'ABCD1234',
    setState(state) {
      api.state = state;
    },
    addGroup(group) {
      api.groups.push({ size: (group.participants || []).length, ...group });
    },
    failNext(status, { match = '', times = 1 } = {}) {
      for (let i = 0; i < times; i += 1) failures.push({ status, match });
    },
    handle,
  };

  const json = (status, body) => ({ status, body });

  function handle(req) {
    api.calls.push(req);
    const fail = failures.findIndex((f) => req.path.includes(f.match));
    if (fail >= 0) {
      const [f] = failures.splice(fail, 1);
      if (f.status === 'network') {
        const err = new Error('fetch failed');
        err.cause = { code: 'ECONNREFUSED' };
        throw err;
      }
      return json(f.status, { status: f.status, error: 'falha de mentira' });
    }
    if (req.headers?.apikey !== TEST_ENV.EVOLUTION_API_KEY) return json(401, { error: 'Unauthorized' });

    const [, area, action, name] = req.path.split('/');
    if (area === 'instance' && action === 'fetchInstances') {
      return json(200, api.instance ? [{ name: api.instance.name, connectionStatus: api.state }] : []);
    }
    if (area === 'instance' && action === 'create') {
      if (api.instance) return json(403, { error: 'This name is already in use.' });
      api.instance = { name: req.json.instanceName, create: req.json, settings: null, webhook: null };
      return json(201, { instance: { instanceName: req.json.instanceName, status: 'close' } });
    }
    if (!api.instance || name !== api.instance.name) return json(404, { error: 'instance does not exist' });

    if (area === 'settings' && action === 'set') {
      api.instance.settings = req.json;
      return json(201, { settings: req.json });
    }
    if (area === 'webhook' && action === 'set') {
      api.instance.webhook = req.json.webhook;
      return json(201, req.json.webhook);
    }
    if (area === 'instance' && action === 'connectionState') {
      return json(200, { instance: { instanceName: name, state: api.state } });
    }
    if (area === 'instance' && action === 'connect') {
      if (api.state === 'open') return json(200, { instance: { instanceName: name, state: 'open' } });
      api.state = 'connecting';
      const number = req.query?.number || null;
      return json(200, { pairingCode: number ? api.pairingCode : null, code: '2@qr', base64: 'data:image/png;base64,QRQR', count: 1 });
    }
    if (area === 'instance' && action === 'restart') {
      if (api.state === 'close') return json(400, { error: `The "${name}" instance is not connected` });
      api.restarts += 1;
      return json(200, { instance: { instanceName: name, status: api.state } });
    }
    if (area === 'instance' && action === 'logout') {
      api.state = 'close';
      return json(200, { status: 'SUCCESS' });
    }
    if (area === 'group' && action === 'fetchAllGroups') {
      if (req.query?.getParticipants === undefined) return json(400, { error: 'getParticipants obrigatório' });
      return json(200, api.groups.map(({ participants, ...g }) => g));
    }
    if (area === 'group' && action === 'participants') {
      const group = api.groups.find((g) => g.id === req.query?.groupJid);
      if (!group) return json(404, { error: 'group not found' });
      return json(200, { participants: group.participants || [] });
    }
    if (area === 'message' && action === 'sendText') {
      seq += 1;
      const id = `ROBO${seq}`;
      api.sent.push({ number: req.json.number, text: req.json.text, id });
      return json(201, { key: { remoteJid: req.json.number, fromMe: true, id }, status: 'PENDING' });
    }
    if (area === 'message' && action === 'sendPoll') {
      // A validação da 2.3.8: de 2 a 10 opções, sem repetir.
      const values = req.json?.values;
      if (!Array.isArray(values) || values.length < 2 || values.length > 10 || new Set(values).size !== values.length) {
        return json(400, { error: 'values inválido' });
      }
      seq += 1;
      const id = `POLL${seq}`;
      api.polls.push({ number: req.json.number, name: req.json.name, values, selectableCount: req.json.selectableCount, id });
      return json(201, { key: { remoteJid: req.json.number, fromMe: true, id }, status: 'PENDING' });
    }
    if (area === 'message' && action === 'sendReaction') {
      api.reactions.push(req.json);
      return json(201, { key: { id: `R${seq}` } });
    }
    if (area === 'chat' && action === 'getBase64FromMediaMessage') {
      if (!req.json?.message?.message) return json(400, { error: 'mensagem obrigatória (sem banco na Evolution)' });
      return json(201, { mediaType: 'audioMessage', mimetype: api.media.mimetype, base64: api.media.base64 });
    }
    return json(404, { error: 'rota de mentira desconhecida' });
  }

  return api;
}

function install({ env = true } = {}) {
  if (env) setEnv();
  const fake = createFake();
  client.useTransport(async (req) => fake.handle(req));
  return fake;
}

function uninstall() {
  client.resetTransport();
  clearEnv();
}

module.exports = { install, uninstall, setEnv, clearEnv, TEST_ENV };
