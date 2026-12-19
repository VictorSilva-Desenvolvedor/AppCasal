// Áudio do grupo (robo-no-grupo): limites, baixar pela Evolution e transcrever
// pela IA (Gemini, a mesma conta do robô). O arquivo fica só na memória e é
// jogado fora depois da transcrição. Cada transcrição soma em AiUsage com o
// motivo "audio" (aba "Uso da IA").
const client = require('./evolutionClient');
const aiService = require('../aiService');
const { recordUsage } = require('../bot/usage');

// Valores de partida (plano): até 2 minutos e 3 MB.
const LIMITS = { maxSeconds: 120, maxBytes: 3 * 1024 * 1024 };
const TIMEOUT_MS = 30000;

function audioModel() {
  return process.env.BOT_AUDIO_MODEL || require('../bot/providers/gemini').geminiModel();
}

// Decide antes de baixar: sem duração conhecida ou acima do limite, não baixa.
function withinLimits(audio) {
  const seconds = Number(audio?.seconds) || 0;
  const bytes = Number(audio?.bytes) || 0;
  return seconds > 0 && seconds <= LIMITS.maxSeconds && bytes <= LIMITS.maxBytes;
}

// O texto do áudio, ou null (vazio, grande demais ou falha). Nunca registra o
// conteúdo.
async function transcribeGroupAudio({ team, msg, now = new Date() }) {
  if (!withinLimits(msg.audio)) return null;
  let media = await client.getMediaBase64(msg.raw);
  if (!media.base64 || Buffer.byteLength(media.base64, 'base64') > LIMITS.maxBytes) return null;
  const mimetype = (media.mimetype || msg.audio.mimetype || 'audio/ogg').split(';')[0].trim();
  const model = audioModel();
  let out;
  try {
    out = await aiService.transcribeAudio({ base64: media.base64, mimetype, model, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (err) {
    await recordUsage({ team, purpose: 'audio', provider: 'gemini', model, failed: true, now }).catch(() => {});
    console.error(`[whatsapp] falha ao transcrever um áudio (${err.code || err.name || 'erro'})`);
    return null;
  } finally {
    media = null;
  }
  await recordUsage({ team, purpose: 'audio', provider: 'gemini', attempts: [{ model: out.model || model, usage: out.usage, error: null }], now }).catch(
    () => {}
  );
  const text = String(out.text || '').trim();
  return text || null;
}

module.exports = { transcribeGroupAudio, withinLimits, LIMITS };
