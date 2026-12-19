// Nível e nome de cada tipo de aviso (ajustes-de-avisos).
//
// - nível: o mais leve em que o tipo aparece. Essencial < Médio < Completo:
//   quem escolheu Médio recebe os de Essencial e Médio. Os níveis NÃO usam a
//   prioridade (costuras.md): "Amanhã: Dentista" é P5 e é essencial.
// - nome: como a página Avisos mostra o tipo em "Mais opções".
//
// Um tipo pode declarar `level` e `label` na própria definição; senão vale
// esta tabela (catalog.defineType junta). Tipo novo sem nenhum dos dois cai no
// teste de tests/unit/services/notify/typeInfo.test.js.
const TYPE_INFO = {
  // A. Compromissos
  'A.vespera': ['essencial', 'Na véspera'],
  'A.1h': ['essencial', '1 hora antes'],
  'A.15min': ['essencial', '15 minutos antes'],
  'A.na-hora': ['essencial', 'Na hora'],
  'A.rotina-1h': ['essencial', 'Rotina: 1 hora antes'],
  'A.foi': ['medio', '"Foi?" depois do compromisso'],
  'A.rotina-foi': ['medio', 'Rotina: "foi?"'],
  'A.contagem': ['medio', 'Contagem de dias'],
  // B. Hábitos
  'B.na-hora': ['essencial', 'Na hora do hábito'],
  'B.sequencia-em-risco': ['medio', 'Sequência em risco'],
  'B.marco': ['completo', 'Marco de sequência'],
  'B.recorde': ['completo', 'Recorde de sequência'],
  'B.desafio': ['completo', 'Andamento do desafio'],
  'B.recuperacao': ['completo', 'Recuperação de sequência'],
  'B.parcial': ['completo', 'Parcial da meta do dia'],
  'B.parcial-semana': ['completo', 'Parcial da meta da semana'],
  // C. Tarefas
  'C.abre-periodo': ['medio', 'Abre o período'],
  'C.fecha-periodo': ['medio', 'Fecha o período'],
  'C.semanal-parada': ['medio', 'Tarefa semanal parada'],
  'C.mensal-parada': ['medio', 'Tarefa mensal parada'],
  'C.unica-parada': ['completo', 'Tarefa única esquecida'],
  // D. Dinheiro e veículo
  'D.conta-vespera': ['essencial', 'Conta vence amanhã'],
  'D.conta-hoje': ['essencial', 'Conta vence hoje'],
  'D.conta-atrasada': ['essencial', 'Conta atrasada'],
  'D.manutencao-data': ['medio', 'Manutenção pela data'],
  'D.manutencao-km': ['medio', 'Manutenção pelo km'],
  'D.reembolso-novo': ['medio', 'Reembolso novo'],
  'D.reembolso-quitado': ['medio', 'Reembolso quitado'],
  'D.contas-semana': ['completo', 'Contas da semana'],
  'D.contas-mes': ['completo', 'Contas do mês'],
  'D.mes-aberto': ['completo', 'Mês ainda aberto'],
  'D.pulso': ['completo', 'Pulso do financeiro'],
  'D.odometro': ['completo', 'Atualizar o km'],
  'D.meta-marco': ['completo', 'Marco de objetivo'],
  'D.reembolso-parado': ['completo', 'Reembolso parado'],
  'D.acerto': ['completo', 'Acerto entre vocês'],
  // E. Casal
  'E.bloco-fechado': ['medio', 'Bloco de tarefas fechado'],
  'E.tarefa-feita': ['medio', 'Tarefa concluída pelo par'],
  'E.parceiro-fez': ['medio', 'O que seu par fez'],
  'E.tarefa-para-voce': ['medio', 'Tarefa nova para você'],
  'E.apagou-da-sua-lista': ['medio', 'Tarefa tirada da sua lista'],
  'E.empurrao': ['medio', 'Empurrão'],
  'E.os-dois': ['medio', 'Hábito feito pelos dois'],
  'E.humor': ['medio', 'Humor do par'],
  'E.apoio': ['medio', 'Pedido de apoio'],
  'E.reacao': ['medio', 'Reação do par'],
  // F. Lazer
  'F.sugestao': ['completo', 'Sugestão de filme'],
  'F.falta-nota': ['completo', 'Falta a sua nota'],
  'F.notas-dos-dois': ['completo', 'Notas dos dois'],
  'F.visto-sem-nota': ['completo', 'Visto sem nota'],
  'F.em-andamento': ['completo', 'Série em andamento'],
  // G. Robô
  'G.pergunta': ['essencial', 'Pergunta do robô'],
  'G.pergunta-vencendo': ['essencial', 'Pergunta perto de vencer'],
  'G.resposta': ['essencial', 'Resposta do robô'],
  'G.teste': ['essencial', 'Aviso de teste'],
  'G.confira': ['medio', 'Item para conferir'],
  'G.confira-dia': ['medio', 'Itens para conferir no dia'],
  'G.como-esta': ['completo', '"Como você está?"'],
  // H. Resumos
  'H.manha': ['essencial', 'Resumo da manhã'],
  'H.fechamento': ['medio', 'Fechamento do dia'],
  'H.semanal': ['medio', 'Resumo da semana'],
  'H.casal-semana': ['medio', 'Semana do casal'],
  'H.placar': ['completo', 'Placar do meio-dia'],
  'H.previa': ['completo', 'Prévia de amanhã'],
};

// Tipo sem nível nem nome (ex.: os tipos de mentira dos testes): aparece no
// Completo e é mostrado pelo código.
function infoFor(def) {
  const [level, label] = TYPE_INFO[def.code] || [];
  return { level: def.level || level || 'completo', label: def.label || label || def.code };
}

module.exports = { TYPE_INFO, infoFor };
