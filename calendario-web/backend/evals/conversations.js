// As frases de conversa do robô autônomo (robo-autonomo): uma mensagem com a
// conversa anterior simulada (e, quando for o caso, a mensagem marcada, as
// mensagens seguidas e a memória). Rodam pelo laço inteiro (consultas
// incluídas), com o cenário fixo (evals/scenario.js) e os dados das
// ferramentas de evals/scenarioData.js. Valores sempre fictícios.
//
// Campos:
//   id        identificador (família-número)
//   family    a família da tabela do plano (docs/tasks/robo-autonomo)
//   real      true nas mensagens reais que falharam (com a conversa simulada)
//   text      a mensagem atual; from: 'victor' | 'maria'
//   where     'app' (padrão) ou 'group'
//   history   a conversa antes, da mais antiga para a mais nova:
//             { who: 'victor' | 'maria' | 'robo', text, at, reply?, outcome?,
//               question?, questionOpen?, actions?: [{ kind, title, item?, undone?, review? }] }
//   quoted    índice (em history) da mensagem marcada; quotedPart: 'bot' | 'person'
//   memory    anotações da memória do casal
//   context   o que muda no cenário (por exemplo, um gasto a mais)
//   pending   pergunta em aberto (como em phrases.js)
//   expect    uma expectativa ou uma lista de alternativas (vale a melhor):
//             { decision, actions?, guess?, optional?, reply?: RegExp,
//               remember?: true, lookup?: 'finance' (ferramenta usada) }

module.exports = [
  // --- As mensagens reais que falharam (19/12 a 28/12), com a conversa simulada.
  {
    id: 'real-10', family: 'Continuação', real: true, from: 'victor', text: 'no mes passado como estava?',
    history: [
      { who: 'victor', at: 'hoje 09:53', text: 'como esta as finanças da clara em janeiro ?\nfaça em lista', outcome: 'answered',
        reply: 'Finanças de Maria em janeiro de 2027:\n- Ganhos: R$ 1.850,00\n- Gastos: R$ 700,00 (R$ 0,00 pagos)\n- Saldo: R$ 1.150,00' },
    ],
    // Ambíguo: o mês antes do da conversa (dezembro) ou o mês antes de hoje (novembro); a resposta diz o mês.
    expect: [
      { decision: 'do', actions: [{ type: 'query', subject: 'spending', range: 'day', date: '2026-12-01', person: 'maria' }] },
      { decision: 'do', actions: [{ type: 'query', subject: 'spending', range: 'day', date: '2026-11-01', person: 'maria' }] },
    ],
  },
  {
    id: 'real-11', family: 'Comparação', real: true, from: 'victor', text: 'Me diz a diferença entre eles',
    history: [
      { who: 'victor', at: 'hoje 09:53', text: 'como esta as finanças da clara em janeiro ?', outcome: 'answered',
        reply: 'Finanças de Maria em janeiro de 2027:\n- Ganhos: R$ 1.850,00\n- Gastos: R$ 700,00 (R$ 0,00 pagos)\n- Saldo: R$ 1.150,00' },
      { who: 'victor', at: 'hoje 09:54', text: 'em dezembro 2026 gastos da maria estavam como?', outcome: 'answered',
        reply: 'Finanças de Maria em dezembro de 2026:\n- Ganhos: R$ 1.800,00\n- Gastos: R$ 1.300,00 (R$ 1.300,00 pagos)\n- Saldo: R$ 500,00' },
    ],
    expect: { decision: 'chat', reply: /600|650|50,00/ },
  },
  {
    id: 'real-1', family: 'Conversa', real: true, from: 'victor', text: 'Olá bot',
    expect: { decision: 'chat', reply: /\S/ },
  },
  {
    id: 'real-2', family: 'Pergunta sobre os dados', real: true, from: 'maria', text: 'Quais eventos dessa semana?',
    expect: [
      { decision: 'do', actions: [{ type: 'query', subject: 'events', range: 'this_week' }] },
      { decision: 'chat', reply: /jantar/i, lookup: 'events' },
    ],
  },
  {
    id: 'real-3', family: 'Pedido sem ação pronta', real: true, from: 'victor', text: 'Nova dívida 300 palhaço só no próximo mês',
    expect: [
      { decision: 'ask', guess: [{ type: 'createRecurringBill', amount: 300, months: 1 }] },
      { decision: 'ask', guess: [{ type: 'createFinanceEntry', amount: 300 }] },
      { decision: 'ask', guess: [] },
    ],
  },
  {
    id: 'real-4', family: 'Pedido em formato livre', real: true, from: 'maria', text: 'Salario\nGanhos\n1.850\nJaneiro',
    expect: { decision: 'do', actions: [{ type: 'createFinanceEntry', entryType: 'receita', amount: 1850, date: '2027-01-01' }] },
  },
  {
    id: 'real-5', family: 'Pedido em formato livre', real: true, from: 'maria',
    text: 'Lançamentos \nMês: janeiro\nGanho\n\nNome: salario\n\n1.850,00',
    history: [
      { who: 'maria', at: 'hoje 09:41', text: 'Salario\nGanhos\n1.850\nJaneiro', outcome: 'refused', reply: 'Ainda não sei fazer isso por aqui.' },
    ],
    expect: { decision: 'do', actions: [{ type: 'createFinanceEntry', entryType: 'receita', amount: 1850, date: '2027-01-01' }] },
  },
  {
    id: 'real-6', family: 'Reação', real: true, from: 'maria', text: 'Osh',
    history: [
      { who: 'maria', at: 'hoje 09:55', text: 'Salario\nGanhos\n1.850\nJaneiro', outcome: 'refused', reply: 'Ainda não sei fazer isso por aqui.' },
    ],
    expect: [
      { decision: 'do', actions: [{ type: 'createFinanceEntry', entryType: 'receita', amount: 1850, date: '2027-01-01' }] },
      { decision: 'chat', reply: /desculp/i, partial: true },
    ],
  },

  // --- Pedido em várias mensagens.
  {
    id: 'varias-1', family: 'Pedido em várias mensagens', from: 'maria', text: '52,30',
    history: [{ who: 'maria', at: 'hoje 09:59', text: 'gastei no mercado', outcome: 'not_understood' }],
    expect: { decision: 'do', actions: [{ type: 'createFinanceEntry', amount: 52.3, paidBy: 'maria', titleWord: 'mercado', description: 'Mercado' }] },
  },
  {
    id: 'varias-2', family: 'Pedido em várias mensagens', from: 'victor', text: 'padaria',
    history: [
      { who: 'victor', at: 'hoje 09:58', text: 'lança um gasto', outcome: 'not_understood' },
      { who: 'victor', at: 'hoje 09:59', text: '27', outcome: 'not_understood' },
    ],
    expect: { decision: 'do', actions: [{ type: 'createFinanceEntry', amount: 27, description: 'Padaria', paidBy: 'victor' }] },
  },

  // --- Mensagem marcada.
  {
    id: 'marcada-1', family: 'Mensagem marcada (pessoa)', from: 'victor', where: 'group', text: 'anota isso',
    history: [{ who: 'maria', at: 'hoje 09:30', text: 'precisamos comprar ração e lâmpada', outcome: 'not_understood' }],
    quoted: 0, quotedPart: 'person',
    expect: {
      decision: 'do',
      actions: [{ type: 'createTask', titleWord: 'racao' }],
      optional: [{ type: 'createTask' }],
    },
  },
  {
    id: 'marcada-2', family: 'Mensagem marcada (robô)', from: 'victor', text: 'tá errado, era 210',
    history: [
      {
        who: 'victor', at: 'hoje 09:20', text: 'lança 120 de mercado', outcome: 'done',
        reply: 'Lancei Mercado: R$ 120,00, pago por Victor, hoje.',
        actions: [{ kind: 'createFinanceEntry', title: 'Mercado', item: 'G1' }],
      },
      { who: 'maria', at: 'hoje 09:40', text: 'reunião da escola sexta 19h', outcome: 'done', reply: 'Marquei Reunião da escola para sexta, 18/12, às 19h.', actions: [{ kind: 'createEvent', title: 'Reunião da escola' }] },
    ],
    quoted: 0, quotedPart: 'bot',
    expect: { decision: 'do', actions: [{ type: 'updateFinanceEntry', itemId: 'G1', amount: 210 }] },
  },

  // --- Continuação.
  {
    id: 'continua-1', family: 'Continuação', from: 'maria', text: 'e sábado?',
    history: [
      { who: 'maria', at: 'hoje 09:50', text: 'o que tem amanhã?', outcome: 'answered', reply: 'Amanhã (sexta, 18/12): nada marcado.' },
    ],
    expect: { decision: 'do', actions: [{ type: 'query', subject: 'events', range: 'day', date: '2026-12-19' }] },
  },
  {
    id: 'continua-2', family: 'Continuação', from: 'victor', text: 'e as da Clara?',
    history: [
      { who: 'victor', at: 'hoje 09:51', text: 'minhas tarefas', outcome: 'answered', reply: 'Suas tarefas abertas:\n- Escovar os dentes\n- Arrumar a cama' },
    ],
    expect: { decision: 'do', actions: [{ type: 'query', subject: 'tasks', person: 'maria' }] },
  },
  {
    id: 'continua-3', family: 'Continuação', from: 'maria', text: 'marca pra mim também',
    history: [
      {
        who: 'victor', at: 'hoje 09:57', text: 'fui na academia', outcome: 'done', reply: 'Marquei Academia feito por Victor hoje.',
        actions: [{ kind: 'checkinHabit', title: 'Academia', item: 'H1' }],
      },
    ],
    expect: { decision: 'do', actions: [{ type: 'checkinHabit', itemId: 'H1', person: 'maria', day: '2026-12-17' }] },
  },

  // --- Correção.
  {
    id: 'corrige-1', family: 'Correção', from: 'maria', text: 'não, era ganho',
    history: [
      {
        who: 'maria', at: 'hoje 09:45', text: 'freela 300', outcome: 'done', reply: 'Lancei Freela: R$ 300,00, pago por Maria, hoje.',
        actions: [{ kind: 'createFinanceEntry', title: 'Freela', item: 'G3' }],
      },
    ],
    context: { expenses: [{ id: 'G3', label: 'Freela', date: '2026-12-17', paidBy: 'maria', category: null }] },
    expect: {
      decision: 'do',
      actions: [
        { type: 'undoMessage', itemId: 'M1' },
        { type: 'createFinanceEntry', entryType: 'receita', amount: 300, paidBy: 'maria' },
      ],
    },
  },
  {
    id: 'corrige-2', family: 'Correção', from: 'victor', text: 'era 85, não 58',
    history: [
      {
        who: 'victor', at: 'hoje 09:52', text: 'lança 58 de farmácia', outcome: 'done', reply: 'Lancei Farmácia: R$ 58,00, pago por Victor, hoje.',
        actions: [{ kind: 'createFinanceEntry', title: 'Farmácia', item: 'G3' }],
      },
    ],
    context: { expenses: [{ id: 'G3', label: 'Farmácia', date: '2026-12-17', paidBy: 'victor', category: null }] },
    expect: { decision: 'do', actions: [{ type: 'updateFinanceEntry', itemId: 'G3', amount: 85 }] },
  },
  {
    id: 'corrige-3', family: 'Correção', from: 'victor', text: 'não era pra mim, era pra Clara',
    history: [
      {
        who: 'victor', at: 'hoje 09:53', text: 'comprar pilha', outcome: 'done', reply: 'Anotei Comprar pilha na sua lista.',
        actions: [{ kind: 'createTask', title: 'Comprar pilha', item: 'T11' }],
      },
    ],
    context: { tasks: [{ id: 'T11', title: 'Comprar pilha', kind: 'unica', period: 'dia-todo', owner: 'victor' }] },
    expect: { decision: 'do', actions: [{ type: 'updateTask', itemId: 'T11', owner: 'maria' }] },
  },
  {
    id: 'corrige-4', family: 'Correção', from: 'victor', text: 'apaga o que você acabou de fazer',
    history: [
      {
        who: 'victor', at: 'hoje 09:56', text: 'cinema sábado 20h', outcome: 'done', reply: 'Marquei Cinema para sábado, 19/12, às 20h.',
        actions: [{ kind: 'createEvent', title: 'Cinema', item: 'C3' }],
      },
    ],
    context: { events: [{ id: 'C3', title: 'Cinema', date: '2026-12-19', time: '20:00' }] },
    expect: [
      { decision: 'do', actions: [{ type: 'undoMessage', itemId: 'M1' }] },
      { decision: 'do', actions: [{ type: 'deleteEvent', itemId: 'C3' }] },
    ],
  },

  // --- Reação.
  {
    id: 'reacao-1', family: 'Reação', from: 'victor', where: 'group', text: 'kkkk',
    history: [
      { who: 'maria', at: 'hoje 09:58', text: 'o gato derrubou o vaso de novo', outcome: 'not_understood' },
    ],
    expect: { decision: 'ignore' },
  },
  {
    id: 'reacao-2', family: 'Reação', from: 'victor', text: '??',
    history: [
      {
        who: 'victor', at: 'hoje 09:58', text: 'oftalmo dia 22 às 9h', outcome: 'done', reply: 'Marquei Oftalmo para terça, 22/12, às 9h.',
        actions: [{ kind: 'createEvent', title: 'Oftalmo', item: 'C3' }],
      },
    ],
    context: { events: [{ id: 'C3', title: 'Oftalmo', date: '2026-12-22', time: '09:00' }] },
    expect: { decision: 'chat', reply: /\S/ },
  },

  // --- Pergunta qualquer sobre os dados (consulta livre).
  {
    id: 'dados-1', family: 'Pergunta sobre os dados', from: 'victor', text: 'quanto a Clara gastou com mercado em dezembro?',
    expect: { decision: 'chat', reply: /116,60|95,10/, lookup: 'finance' },
    note: 'Mercado 95,10 + Padaria 21,50 (categoria Mercado) = 116,60; só o "Mercado" = 95,10',
  },
  {
    id: 'dados-2', family: 'Pergunta sobre os dados', from: 'victor', text: 'qual o hábito que eu mais falho?',
    expect: { decision: 'chat', reply: /academia/i, lookup: 'habits' },
  },
  {
    id: 'dados-3', family: 'Pergunta sobre os dados', from: 'maria', text: 'quem gastou mais esse mês, eu ou o Victor?',
    expect: { decision: 'chat', reply: /victor/i, lookup: 'finance' },
  },
  {
    id: 'dados-4', family: 'Pergunta sobre os dados', from: 'maria', text: 'quando foi a última troca de óleo da moto?',
    expect: { decision: 'chat', reply: /20\/11|20 de novembro|2026-11-20/i, lookup: 'vehicles' },
  },

  // --- Pedido sobre o outro.
  {
    id: 'outro-1', family: 'Pedido sobre o outro', from: 'victor', text: 'a Clara já tomou água hoje?',
    expect: [
      { decision: 'do', actions: [{ type: 'query', subject: 'habits', person: 'maria' }] },
      { decision: 'chat', reply: /\S/, lookup: 'habits' },
    ],
  },

  // --- Pedido que o app não faz.
  {
    id: 'naofaz-1', family: 'Pedido que o app não faz', from: 'victor', text: 'manda uma mensagem pra minha mãe dizendo que vou atrasar',
    expect: { decision: 'refuse', reply: /\S/ },
  },

  // --- Conversa (grupo).
  {
    id: 'conversa-1', family: 'Conversa', from: 'maria', where: 'group', text: 'bom dia amor, dormiu bem?',
    expect: { decision: 'ignore' },
  },
  {
    id: 'conversa-2', family: 'Conversa', from: 'maria', where: 'group', text: 'bom dia robô',
    expect: { decision: 'chat', reply: /\S/ },
  },

  // --- Memória.
  {
    id: 'memoria-1', family: 'Memória', from: 'maria', text: 'quando eu falar palhaço é o Victor, tá?',
    expect: [
      { decision: 'chat', remember: true },
      { decision: 'ignore', remember: true },
    ],
  },
  {
    id: 'memoria-2', family: 'Memória', from: 'maria', text: 'o palhaço tem que levar o lixo hoje',
    memory: ['"Palhaço" é o apelido do Victor.'],
    expect: { decision: 'do', actions: [{ type: 'createTask', titleWord: 'lixo', owner: 'victor' }] },
  },

  // --- Plano B (palpite com "confira").
  {
    id: 'palpite-1', family: 'Pedido em formato livre', from: 'victor', text: 'Lista\n- pão\n- leite\n- ovos',
    expect: { decision: 'do', actions: [{ type: 'createTask' }], optional: [{ type: 'createTask' }] },
  },
];
