// Rótulos do registro de atividades. Ficam também os dos módulos que saíram
// (Convites, Doces): as linhas antigas continuam no registro.
export const ACTIVITY_MODULE_LABELS = {
  evento: 'Calendário',
  financeiro: 'Financeiro',
  habito: 'Hábitos',
  emocao: 'Emoções',
  watchlist: 'Watchlist',
  convite: 'Convites',
  tarefa: 'Tarefas',
  veiculo: 'Veículos',
  doce: 'Doces',
};

export function activityModuleLabel(key) {
  return ACTIVITY_MODULE_LABELS[key] || key;
}
