// As chaves do WhatsApp do robô vêm do ambiente (whatsapp-na-vps). Sem
// qualquer uma das obrigatórias, tudo fica desligado: a rodada de sinal não
// faz nada, a rota dos avisos responde 404 e o cartão não aparece.
const REQUIRED = ['EVOLUTION_URL', 'EVOLUTION_API_KEY', 'WHATSAPP_WEBHOOK_SECRET'];

function whatsappConfig(env = process.env) {
  if (REQUIRED.some((key) => !env[key])) return null;
  return {
    // Onde o servidor fala com a Evolution (só dentro da VPS).
    url: env.EVOLUTION_URL.replace(/\/+$/, ''),
    apiKey: env.EVOLUTION_API_KEY,
    instance: env.EVOLUTION_INSTANCE || 'appcasal',
    // O segredo que a Evolution manda em todo aviso (cabeçalho).
    webhookSecret: env.WHATSAPP_WEBHOOK_SECRET,
    // Onde a Evolution, de dentro do contêiner, chama o servidor (o portão da
    // rede dos contêineres, deploy/evolution/docker-compose.yml).
    webhookUrl: env.WHATSAPP_WEBHOOK_URL || 'http://172.31.240.1:3000/api/bot/whatsapp',
    // O único espaço de casal dono do número. Para qualquer outro, o
    // WhatsApp não existe (a conta Teste é pública).
    team: env.WHATSAPP_TEAM || 'principal',
  };
}

function isWhatsappEnabled(env = process.env, team = null) {
  const config = whatsappConfig(env);
  if (!config) return false;
  return team ? config.team === team : true;
}

module.exports = { whatsappConfig, isWhatsappEnabled, WEBHOOK_SECRET_HEADER: 'x-appcasal-secret' };
