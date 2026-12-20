// Rotas /api/google/drive/* (contexto-no-drive): o cartão "Conversas no Drive"
// em Configurações. Uma conexão por espaço de casal; só quem conectou (o dono)
// desconecta ou troca. O retorno do Google é o mesmo da agenda
// (googleController.callback), que separa os dois pela marca.
const User = require('../models/User');
const DriveLink = require('../models/DriveLink');
const driveAuth = require('../services/driveExport/auth');
const { driveConfig, isDriveEnabled } = require('../services/driveExport/config');

function sendError(res, err) {
  if (err.status && err.status < 600) return res.status(err.status).json({ message: err.message, code: err.code });
  console.error('[drive] falha numa rota do cartão:', err.message);
  return res.status(500).json({ message: 'Erro interno do servidor' });
}

async function status(req, res) {
  const enabled = isDriveEnabled(process.env, req.userTeam);
  if (!enabled) return res.json({ enabled: false, status: 'disconnected', canManage: false });
  const link = await DriveLink.findOne({ team: req.userTeam });
  const owner = link && link.status !== 'disconnected' ? await User.findById(link.user, 'name') : null;
  res.json({
    enabled: true,
    status: link?.status || 'disconnected',
    email: link && link.status !== 'disconnected' ? link.email : '',
    ownerName: owner?.name || null,
    canManage: !driveAuth.ownedByOther(link, req.userId),
    folderName: driveConfig().folderName,
    lastSentAt: link?.lastSentAt || null,
    lastError: link?.lastError || '',
    failures: link?.failures || 0,
  });
}

async function connect(req, res) {
  try {
    res.json({ url: await driveAuth.consentUrl({ userId: req.userId, team: req.userTeam }) });
  } catch (err) {
    sendError(res, err);
  }
}

async function disconnect(req, res) {
  try {
    await driveAuth.disconnect({ team: req.userTeam, userId: req.userId });
    res.json({ ok: true });
  } catch (err) {
    sendError(res, err);
  }
}

// A volta do Google com a marca do Drive. `back(resultado)` leva de volta a
// Configurações. Na VPS (relógio ligado), a primeira ida sai logo.
async function callback(req, res, back) {
  const { code, state, error } = req.query;
  try {
    const who = driveAuth.readState(state);
    if (error) return res.redirect(back('cancelado'));
    const user = await User.findById(who.userId, 'team');
    if (!user || user.team !== who.team || !code) throw new Error('pessoa ou código inválido');
    await driveAuth.exchangeCode({ code: String(code), userId: user._id, team: user.team });
    if (require('../services/clock').isClockEnabled()) {
      setImmediate(() => require('../services/driveExport/round').runRound().catch(() => null));
    }
    return res.redirect(back('ok'));
  } catch (err) {
    console.error('[drive] retorno recusado:', err.message);
    return res.redirect(back(err.code === 'DRIVE_SCOPE_MISSING' ? 'sem-permissao' : 'erro'));
  }
}

module.exports = { status, connect, disconnect, callback };
