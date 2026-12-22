// Rotas /api/google/* (agenda-google): sempre da pessoa logada. O retorno do
// Google (`callback`) não traz a sessão do app: a pessoa vem da marca
// assinada (`state`) que foi junto no pedido de conexão.
const User = require('../models/User');
const GoogleLink = require('../models/GoogleLink');
const GoogleEventLink = require('../models/GoogleEventLink');
const auth = require('../services/google/auth');
const sync = require('../services/google/sync');
const { googleConfig, isGoogleEnabled } = require('../services/google/config');

function view(link) {
  if (!link) return { status: 'disconnected', email: '', lastSyncAt: null, lastError: '', calendar: false };
  return {
    status: link.status,
    email: link.email,
    lastSyncAt: link.lastSyncAt,
    lastError: link.lastError,
    calendar: Boolean(link.calendarId),
  };
}

async function status(req, res) {
  const [link, partner] = await Promise.all([
    GoogleLink.findOne({ user: req.userId }),
    User.findOne({ team: req.userTeam, _id: { $ne: req.userId } }, 'name'),
  ]);
  const [pending, failing] = await Promise.all([
    GoogleEventLink.countDocuments({ user: req.userId, pending: { $ne: null } }),
    GoogleEventLink.countDocuments({ user: req.userId, pending: { $ne: null }, attempts: { $gt: 0 } }),
  ]);
  const partnerLink = partner ? await GoogleLink.findOne({ user: partner._id }, 'status') : null;
  res.json({
    enabled: isGoogleEnabled(process.env, req.userTeam),
    me: { ...view(link), pending, failing },
    // Do par, só para ver: o nome e se já conectou.
    partner: partner ? { name: partner.name, status: partnerLink?.status || 'disconnected' } : null,
  });
}

async function connect(req, res) {
  try {
    res.json({ url: auth.consentUrl({ userId: req.userId, team: req.userTeam }) });
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message, code: err.code });
  }
}

function backToSettings(result, param = 'google') {
  const config = googleConfig();
  const origin = config ? new URL(config.redirectUri).origin : '';
  return `${origin}/app/configuracoes?${param}=${result}`;
}

async function callback(req, res) {
  const { code, state, error } = req.query;
  // O mesmo retorno serve ao Drive (contexto-no-drive): a marca diz qual é.
  if (auth.statePurpose(state) === require('../services/driveExport/auth').STATE_PURPOSE) {
    return require('./driveController').callback(req, res, (result) => backToSettings(result, 'drive'));
  }
  try {
    const who = auth.readState(state);
    if (error) return res.redirect(backToSettings('cancelado'));
    const user = await User.findById(who.userId, 'team');
    if (!user || user.team !== who.team || !code) throw new Error('pessoa ou código inválido');
    await auth.exchangeCode({ code: String(code), userId: user._id, team: user.team });
    sync.requestRound();
    return res.redirect(backToSettings('ok'));
  } catch (err) {
    console.error('[google] retorno recusado:', err.message);
    return res.redirect(backToSettings(err.code === 'GOOGLE_SCOPE_MISSING' ? 'sem-permissao' : 'erro'));
  }
}

async function disconnect(req, res) {
  await auth.disconnect(req.userId);
  res.json({ ok: true });
}

// Reenviar tudo: tudo o que já foi para a agenda desta pessoa vai de novo.
async function resend(req, res) {
  await GoogleEventLink.updateMany(
    { user: req.userId, pending: { $ne: 'delete' } },
    { $set: { pending: 'upsert', attempts: 0, nextAttemptAt: null, lastError: '' } }
  );
  sync.requestRound();
  res.json({ ok: true });
}

module.exports = { status, connect, callback, disconnect, resend };
