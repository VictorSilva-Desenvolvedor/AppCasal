// O que fazer com os avisos do navegador ao entrar no app (função pura, para
// testar sem navegador):
// - 'resubscribe': a permissão já foi dada; reinscreve sozinho, sem perguntar
//   (também refaz o vínculo da inscrição com quem entrou agora)
// - 'invite': a pessoa ainda não respondeu; mostra o convite discreto
// - 'none': no app Android (lá quem entrega é o Firebase), sem suporte, com
//   permissão negada ou com o convite dispensado há pouco
export const INVITE_SNOOZE_DAYS = 14;

export function decideWebPush({ native, supported, permission, dismissedAt, now = Date.now() }) {
  if (native || !supported) return 'none';
  if (permission === 'granted') return 'resubscribe';
  if (permission !== 'default') return 'none';
  const dismissed = Number(dismissedAt) || 0;
  if (dismissed && now - dismissed < INVITE_SNOOZE_DAYS * 24 * 60 * 60 * 1000) return 'none';
  return 'invite';
}
