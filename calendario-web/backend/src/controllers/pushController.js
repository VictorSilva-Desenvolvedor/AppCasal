const PushSubscription = require('../models/PushSubscription');
const DeviceToken = require('../models/DeviceToken');
const { isFcmReady } = require('../services/fcmService');
const { isPushReady } = require('../services/pushService');
// Pelo módulo (notify.deliver) para os testes poderem observar a chamada.
const notify = require('../services/notify/deliver');
const queue = require('../services/notify/queue');
const User = require('../models/User');
const { reportDeviceState } = require('../services/notify/deviceState');

function getVapidPublicKey(req, res) {
  res.json({ publicKey: process.env.VAPID_PUBLIC_KEY || null });
}

async function subscribe(req, res) {
  const { endpoint, keys } = req.body;

  if (!endpoint || !keys?.p256dh || !keys?.auth) {
    return res.status(400).json({ message: 'Assinatura de push inválida' });
  }

  await PushSubscription.findOneAndUpdate(
    { endpoint },
    { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth }, user: req.userId },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  res.status(201).json({ message: 'Inscrito para notificações push' });
}

async function unsubscribe(req, res) {
  const { endpoint } = req.body;
  if (!endpoint) {
    return res.status(400).json({ message: 'endpoint é obrigatório' });
  }

  await PushSubscription.deleteOne({ endpoint, user: req.userId });
  res.status(204).send();
}

// Versão do app: inteiro positivo, ou null (app antigo não manda).
function parseAppVersion(raw) {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

async function registerDeviceToken(req, res) {
  const { token } = req.body;
  if (!token) {
    return res.status(400).json({ message: 'token é obrigatório' });
  }

  await DeviceToken.findOneAndUpdate(
    { token },
    { token, user: req.userId, platform: 'android', appVersion: parseAppVersion(req.body.appVersion) },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  res.status(201).json({ message: 'Dispositivo registrado para notificações push' });
}

// POST /api/push/device-state { token, permission, mutedGroups } (medir-avisos):
// o app relata, a cada abertura, se as notificações estão liberadas e quais
// grupos de som a pessoa calou no Android.
async function deviceState(req, res) {
  try {
    res.json(await reportDeviceState({ userId: req.userId, ...req.body }));
  } catch (err) {
    if (!err.code || !err.status) throw err;
    res.status(err.status).json({ code: err.code, message: err.message });
  }
}

async function unregisterDeviceToken(req, res) {
  const { token } = req.body;
  if (!token) {
    return res.status(400).json({ message: 'token é obrigatório' });
  }

  await DeviceToken.deleteOne({ token, user: req.userId });
  res.status(204).send();
}

// Testa pelo caminho real (deliver): celular primeiro, navegador como reserva.
// Devolve também por onde chegou, para quem tem os dois saber onde olhar.
const TEST_MESSAGES = {
  android: 'Aviso enviado para o celular.',
  web: 'Nenhum celular recebeu; o aviso foi para o navegador.',
  'no-device': 'Nenhum aparelho registrado para esta conta. Abra o app no celular (ele se registra sozinho ao entrar) ou ative os avisos no navegador.',
  failed: 'O envio falhou. Veja o registro do servidor para o motivo.',
};

async function testPush(req, res) {
  const fcmReady = isFcmReady();
  const deviceCount = fcmReady ? await DeviceToken.countDocuments({ user: req.userId }) : 0;
  const browserCount = isPushReady() ? await PushSubscription.countDocuments({ user: req.userId }) : 0;

  const result = await notify.deliver(req.userId, {
    type: 'test',
    title: 'Teste de notificação',
    body: 'Se você está vendo isso, os avisos estão funcionando!',
    link: '/app/configuracoes',
    tag: 'test',
    soundGroup: 'atencao',
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  });

  let message = TEST_MESSAGES[result.delivered ? result.via : result.reason];
  if (!result.delivered && result.reason === 'no-device' && !fcmReady && !isPushReady()) {
    message = 'Avisos não configurados no servidor (chaves do Firebase e do push da web ausentes).';
  }

  res.json({ fcmReady, deviceCount, browserCount, sent: result.delivered, via: result.via, reason: result.reason, message });
}

// "Aviso de teste em 1 minuto": prova o caminho inteiro (fila, relógio,
// entrega). Cada toque agenda um aviso novo; a fila espaça os envios.
async function testQueuedPush(req, res) {
  const user = await User.findById(req.userId).select('team');
  if (!user) return res.status(404).json({ message: 'Usuário não encontrado' });
  const sendAt = new Date(Date.now() + 60 * 1000);
  const job = await queue.schedule({
    team: user.team,
    user: user._id,
    type: 'G.teste',
    key: `G.teste:${user._id}:${sendAt.getTime()}:${Math.random().toString(36).slice(2, 8)}`,
    sendAt,
  });
  res.status(201).json({
    id: String(job._id),
    sendAt: job.sendAt.toISOString(),
    message: 'Aviso de teste agendado para daqui a 1 minuto. Pode fechar o app.',
  });
}

module.exports = {
  getVapidPublicKey,
  subscribe,
  unsubscribe,
  registerDeviceToken,
  deviceState,
  unregisterDeviceToken,
  testPush,
  testQueuedPush,
};
