// Lista única dos módulos do app: usada na folha "A casa" da tela inicial e na navegação da
// barra lateral, para as duas nunca saírem de sincronia.
// Emoções não entra (emocoes-popup): a folha da tela inicial pergunta, e a
// tela /app/emocoes continua, aberta pelo link "Ver meu histórico" da folha.
// Resumo, Doces, Galeria, Atividades e Atualizações saíram (enxugar-modulos);
// o registro de atividades mora em Configurações.
export const APP_MODULES = [
  { to: '/app/calendario', icon: 'calendar', label: 'Calendário' },
  { to: '/app/financeiro', icon: 'wallet', label: 'Financeiro' },
  { to: '/app/habitos', icon: 'repeat', label: 'Hábitos' },
  { to: '/app/watchlist', icon: 'film', label: 'Watchlist a Dois' },
  { to: '/app/tarefas', icon: 'check-circle', label: 'Tarefas' },
  { to: '/app/veiculos', icon: 'moto', label: 'Veículos' },
  { to: '/app/configuracoes', icon: 'settings', label: 'Configurações' },
];
