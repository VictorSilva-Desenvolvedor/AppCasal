// As chaves do Google Agenda vêm do ambiente (nunca de arquivo versionado).
// Sem qualquer uma delas, a função fica desligada: a rodada não faz nada e o
// cartão diz que ainda não foi configurada.
const REQUIRED = ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REDIRECT_URI', 'GOOGLE_TOKEN_KEY'];

const CALENDAR_SCOPE = 'https://www.googleapis.com/auth/calendar.app.created';
const SCOPES = ['openid', 'email', CALENDAR_SCOPE];

function googleConfig(env = process.env) {
  if (REQUIRED.some((key) => !env[key])) return null;
  return {
    clientId: env.GOOGLE_CLIENT_ID,
    clientSecret: env.GOOGLE_CLIENT_SECRET,
    redirectUri: env.GOOGLE_REDIRECT_URI,
    tokenKey: env.GOOGLE_TOKEN_KEY,
    // Espaços de casal que podem conectar (a conta de teste pública não gasta
    // a cota). Padrão: só o casal principal.
    teams: (env.GOOGLE_TEAMS || 'principal').split(',').map((t) => t.trim()).filter(Boolean),
  };
}

// Ligada (e, com `team`, liberada para aquele espaço de casal)?
function isGoogleEnabled(env = process.env, team = null) {
  const config = googleConfig(env);
  if (!config) return false;
  return team ? config.teams.includes(team) : true;
}

function disabledError() {
  const err = new Error('Google Agenda ainda não configurado');
  err.code = 'GOOGLE_DISABLED';
  err.status = 503;
  return err;
}

function requireConfig(env = process.env) {
  const config = googleConfig(env);
  if (!config) throw disabledError();
  return config;
}

module.exports = { googleConfig, isGoogleEnabled, requireConfig, disabledError, SCOPES, CALENDAR_SCOPE };
