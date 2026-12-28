// Os dados que as ferramentas de leitura devolvem nas frases de conversa
// (evals/conversations.js), no lugar do banco. Na forma das linhas de
// services/bot/tools/fetch.js. Valores fictícios (nunca os do casal).
// Cenário: agora = quinta 17/12/2026 10:00 (evals/scenario.js).
module.exports = {
  finance: [
    { id: 'G2', description: 'Farmácia', amount: 62.9, paidAmount: 62.9, day: '2026-12-15', type: 'despesa', person: 'victor', category: 'Saúde' },
    { id: 'G1', description: 'Mercado', amount: 180.4, paidAmount: 180.4, day: '2026-12-16', type: 'despesa', person: 'victor', category: 'Mercado' },
    { description: 'Mercado', amount: 95.1, paidAmount: 95.1, day: '2026-12-08', type: 'despesa', person: 'maria', category: 'Mercado' },
    { description: 'Uber', amount: 32, paidAmount: 32, day: '2026-12-10', type: 'despesa', person: 'maria', category: 'Transporte' },
    { description: 'Padaria', amount: 21.5, paidAmount: 21.5, day: '2026-12-03', type: 'despesa', person: 'maria', category: 'Mercado' },
    { description: 'Salário', amount: 3100, paidAmount: 3100, day: '2026-12-05', type: 'receita', person: 'maria', category: null },
    { description: 'Freela', amount: 450, paidAmount: 450, day: '2026-12-11', type: 'receita', person: 'victor', category: null },
    { description: 'Mercado', amount: 140, paidAmount: 140, day: '2026-11-21', type: 'despesa', person: 'maria', category: 'Mercado' },
    { description: 'Restaurante', amount: 88, paidAmount: 88, day: '2026-11-14', type: 'despesa', person: 'victor', category: 'Lazer' },
  ],
  habits: [
    { id: 'H1', habit: 'Academia', owner: null, person: 'victor', expected: 30, done: 21, streak: 3, lastDone: '2026-12-16' },
    { id: 'H1', habit: 'Academia', owner: null, person: 'maria', expected: 30, done: 25, streak: 6, lastDone: '2026-12-17' },
    { id: 'H2', habit: 'Água', owner: null, person: 'victor', expected: 30, done: 24, streak: 2, lastDone: '2026-12-16' },
    { id: 'H2', habit: 'Água', owner: null, person: 'maria', expected: 30, done: 12, streak: 0, lastDone: '2026-12-15' },
    { id: 'H3', habit: 'Academia', owner: 'victor', person: 'victor', expected: 30, done: 9, streak: 0, lastDone: '2026-12-12' },
  ],
  events: [
    { id: 'C2', title: 'Jantar com os pais da Maria', day: '2026-12-19', time: '20:00', onlyFor: null },
    { id: 'C1', title: 'Dentista', day: '2026-12-21', time: '14:00', onlyFor: null },
    { title: 'Viagem para a praia', day: '2027-01-09', time: '', onlyFor: null },
  ],
  bills: [
    { description: 'Internet', day: '2026-12-20', amount: 99.9 },
    { description: 'Parcela 7/24 de Moto', day: '2026-12-20', amount: 612 },
  ],
  watchlist: [
    { id: 'W1', title: 'Interestelar', mediaType: 'filme', status: 'pendente' },
    { id: 'W2', title: 'Round 6', mediaType: 'serie', status: 'pendente' },
    { title: 'Duna', mediaType: 'filme', status: 'visto', rating: 'victor 5/5, maria 4/5' },
  ],
  vehicles: [
    { id: 'V1', vehicle: 'Moto', kind: 'veiculo', odometer: 31000 },
    { vehicle: 'Moto', kind: 'manutencao', title: 'Troca de óleo', day: '2026-11-20', status: 'feita', amount: 120, odometer: 30500 },
    { vehicle: 'Moto', kind: 'parcela', title: 'Parcela 7/24', day: '2026-12-20', status: 'pendente', amount: 612 },
  ],
  emotions: [
    { person: 'maria', day: '2026-12-15', period: 'noite', emotion: 'cansado', intensity: 4, reasons: ['trabalho'] },
    { person: 'maria', day: '2026-12-16', period: 'tarde', emotion: 'feliz', intensity: 3, reasons: [] },
    { person: 'victor', day: '2026-12-16', period: 'manha', emotion: 'ansioso', intensity: 2, reasons: ['dinheiro'] },
  ],
  messages: [
    { day: '2026-12-10', time: '19:02', who: 'maria', text: 'lança 32 de uber', reply: 'Lancei Uber: R$ 32,00, pago por Maria, hoje.' },
  ],
};
