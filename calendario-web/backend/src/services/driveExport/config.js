// Ligar o envio ao Drive (contexto-no-drive). Precisa das chaves do Google (as
// mesmas da agenda, services/google/config.js) E de DRIVE_EXPORT_ENABLED=true.
// Sem qualquer uma, nada roda: a rodada não faz nada e o cartão diz que ainda
// não foi configurado.
//
// Só um espaço de casal vai para o Drive: o principal. A equipe `teste` nunca,
// a não ser na conferência da Missão 7, pondo DRIVE_EXPORT_TEAM=teste de
// propósito (a pasta então ganha "(teste)" no nome, para não misturar).
const { googleConfig } = require('../google/config');

const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const FOLDER_NAME = 'AppCasal — robô';
const CONVERSATIONS_FOLDER = 'conversas';

function driveConfig(env = process.env) {
  if (env.DRIVE_EXPORT_ENABLED !== 'true') return null;
  const google = googleConfig(env);
  if (!google) return null;
  const team = String(env.DRIVE_EXPORT_TEAM || 'principal').trim() || 'principal';
  return {
    ...google,
    team,
    folderName: team === 'principal' ? FOLDER_NAME : `${FOLDER_NAME} (${team})`,
  };
}

function isDriveEnabled(env = process.env, team = null) {
  const config = driveConfig(env);
  if (!config) return false;
  return team ? config.team === team : true;
}

function disabledError() {
  const err = new Error('Envio ao Google Drive ainda não configurado');
  err.code = 'DRIVE_DISABLED';
  err.status = 503;
  return err;
}

module.exports = { driveConfig, isDriveEnabled, disabledError, DRIVE_SCOPE, FOLDER_NAME, CONVERSATIONS_FOLDER };
