// Os quatro grupos de som como canais do Android (costuras.md, "Grupos de
// som"). Os ids precisam bater com o backend (services/notify/soundGroups.js),
// que manda cada aviso no canal do seu grupo.
//
// Importância no Android: 4 (alta) toca e aparece por cima da tela; 2 (baixa)
// chega na gaveta em silêncio. Depois de criado, o app não consegue mudar o
// som de um canal: só a pessoa, nas configurações do sistema.
export const NOTIFY_CHANNELS = [
  {
    id: 'atencao',
    name: 'Atenção',
    description: 'Compromissos, hábitos e tarefas na hora certa',
    importance: 4,
  },
  {
    id: 'casal',
    name: 'Casal',
    description: 'O que seu par marcou ou fez',
    importance: 4,
  },
  {
    id: 'conversa',
    name: 'Conversa',
    description: 'Respostas e perguntas do robô, em silêncio',
    importance: 2,
  },
  {
    id: 'sistema',
    name: 'Sistema',
    description: 'Resumos, sugestões e avisos simples, em silêncio',
    importance: 2,
  },
];

// Canal antigo, mantido para avisos que ainda chegam sem grupo.
export const LEGACY_CHANNEL = {
  id: 'appcasal_default',
  name: 'AppCasal',
  description: 'Notificações de atividade do parceiro',
  importance: 4,
};

// As opções completas de PushNotifications.createChannel para cada canal.
export function channelOptions() {
  return [LEGACY_CHANNEL, ...NOTIFY_CHANNELS].map((channel) => ({
    ...channel,
    visibility: 1, // pública (mostra na tela de bloqueio)
    vibration: channel.importance >= 4,
  }));
}

// Estado do aparelho (medir-avisos). Os grupos que a pessoa calou nas
// configurações do Android: canal com importância 0 ("nenhuma").
export function mutedGroupsFrom(channels) {
  const ids = new Set(NOTIFY_CHANNELS.map((c) => c.id));
  return (channels || []).filter((c) => ids.has(c.id) && c.importance === 0).map((c) => c.id);
}

// A permissão do plugin (ou do navegador) no código que o servidor aceita.
export function permissionCode(value) {
  if (value === 'granted' || value === 'denied') return value;
  return 'prompt';
}
