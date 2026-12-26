// Cenário fixo das frases de teste. Nada aqui vem do banco na hora de rodar:
// é um retrato escrito à mão, com IDs curtos, na forma do contexto do
// `interpret` (services/bot/context.js). Hábitos e tarefas são os reais do
// casal em 18/12/2026; compromissos, veículo e parcela são os do plano.
//
// "owner: null" quer dizer "do casal" (dos dois). `aliases`: outros nomes
// pelos quais a pessoa é chamada nas mensagens (opcional).
// acoes-completas (26/12/2026): km da moto, o que falta ver e os últimos
// gastos (G1 = o mais novo), para as frases de corrigir, marcar visto e km.
module.exports = {
  now: '2026-12-17T10:00', // quinta-feira, horário de São Paulo
  couple: [
    { id: 'victor', name: 'Victor', aliases: ['Victor Paulo', 'Paulo'] },
    { id: 'maria', name: 'Maria', aliases: ['Maria Clara', 'Clara'] },
  ],
  habits: [
    { id: 'H1', name: 'Academia', owner: null, mode: 'check' },
    { id: 'H2', name: 'Água', owner: null, mode: 'quantity' },
    { id: 'H3', name: 'Academia', owner: 'victor', mode: 'check' },
  ],
  tasks: [
    { id: 'T1', title: 'Escovar os dentes', kind: 'diaria', period: 'manha', owner: null },
    { id: 'T2', title: 'Arrumar a cama', kind: 'diaria', period: 'manha', owner: null },
    { id: 'T3', title: 'Tomar café da manhã', kind: 'diaria', period: 'manha', owner: null },
    { id: 'T4', title: 'Tomar banho', kind: 'diaria', period: 'manha', owner: null },
    { id: 'T5', title: 'Pegar marmita', kind: 'diaria', period: 'manha', owner: null },
    { id: 'T6', title: 'Levar blusa de frio', kind: 'diaria', period: 'manha', owner: null },
    { id: 'T7', title: 'Academia', kind: 'diaria', period: 'tarde', owner: null },
    { id: 'T8', title: 'Não comer doce de segunda a sexta', kind: 'diaria', period: 'dia-todo', owner: null },
    { id: 'T9', title: 'Escovar os dentes', kind: 'diaria', period: 'noite', owner: null },
    { id: 'T10', title: 'Ir dormir', kind: 'diaria', period: 'noite', owner: null },
  ],
  events: [
    { id: 'C1', title: 'Dentista', date: '2026-12-21', time: '14:00' },
    { id: 'C2', title: 'Jantar com os pais da Maria', date: '2026-12-19', time: '20:00' },
  ],
  vehicles: [
    {
      id: 'V1',
      name: 'Moto',
      odometer: 31000,
      payments: [{ id: 'P1', label: 'Parcela 7/24', dueDate: '2026-12-20', amount: 612 }],
    },
  ],
  watchlist: [
    { id: 'W1', title: 'Interestelar', mediaType: 'filme' },
    { id: 'W2', title: 'Round 6', mediaType: 'serie' },
  ],
  expenses: [
    { id: 'G1', label: 'Mercado', date: '2026-12-16', paidBy: 'victor', category: null },
    { id: 'G2', label: 'Farmácia', date: '2026-12-15', paidBy: 'victor', category: null },
  ],
};
