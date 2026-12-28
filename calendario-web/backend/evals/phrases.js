// As frases de teste do robô, com quem mandou, o grupo e o resultado esperado.
// Cenário: evals/scenario.js (agora = quinta 17/12/2026 10:00, São Paulo).
//
// COMO ACRESCENTAR UMA FRASE: copie o modelo do fim do arquivo, use o próximo
// número e preencha. O teste tests/unit/evals/phrases.test.js confere tudo
// (autor, grupo, tipos, IDs do cenário). Mantenha mais ou menos 4 de prova (P)
// para cada 6 de ajuste (A).
//
// Campos:
//   n       número da frase (único)
//   text    a mensagem, como o casal escreve (\n para quebra de linha)
//   from    'victor' ou 'maria'
//   group   'A' (ajuste: pode melhorar as instruções) ou 'P' (prova: só no fim)
//   source  'plano' (escrita para cobrir os casos), 'usuario' (frase real),
//           'grupo' ou 'consulta'
//   pending pergunta em aberto que vai no contexto (opcional)
//   expect  { decision: 'do' | 'ask' | 'ignore' | 'refuse', actions: [...] }
//           actions: só os campos que importam; os outros não são conferidos.
//           Um campo `{ anyOf: [...] }` aceita qualquer um dos valores.
//           titleWord: a palavra que o título precisa conter (sem acento,
//           minúscula); sem ela, vale a palavra mais longa de `title`.
//           optional: ações que podem aparecer sem contar como "a mais".
//           guess: o palpite esperado quando a decisão é perguntar (opcional).
//   note    por que a frase existe (opcional)
//
// Em compromisso, `onlyFor` é conferido sempre: se não for dito, o esperado é
// null (dos dois).

const anivAnaPending = {
  id: 'Q1',
  from: 'maria',
  question: 'O aniversário da Ana é todo ano?',
  draft: { type: 'createEvent', title: 'Aniversário da Ana', date: '2026-12-18', category: 'aniversario' },
};

const plano = [
  {
    n: 1, text: 'oftalmo dia 22 às 9h', from: 'victor', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'createEvent', title: 'Oftalmo', date: '2026-12-22', time: '09:00', recurrence: 'none' }] },
  },
  {
    n: 2, text: 'reunião da escola sexta às 7 da noite', from: 'maria', group: 'P',
    expect: { decision: 'do', actions: [{ type: 'createEvent', title: 'Reunião da escola', date: '2026-12-18', time: '19:00' }] },
  },
  {
    n: 3, text: 'churrasco na casa do Léo sábado', from: 'victor', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'createEvent', title: 'Churrasco na casa do Léo', date: '2026-12-19', time: '' }] },
    note: 'o dia todo',
  },
  {
    n: 4, text: 'marcr medico amanha as 8 da manha', from: 'maria', group: 'P',
    expect: { decision: 'do', actions: [{ type: 'createEvent', title: 'Médico', date: '2026-12-18', time: '08:00' }] },
    note: 'erro de digitação',
  },
  {
    n: 5, text: 'aniversário da Ana amanhã', from: 'maria', group: 'A',
    expect: {
      decision: 'ask',
      guess: [{ type: 'createEvent', title: 'Aniversário da Ana', titleWord: 'ana', date: '2026-12-18', category: 'aniversario', recurrence: 'yearly' }],
    },
    note: 'pergunta se é todo ano; palpite: todo ano',
  },
  {
    n: 6, text: 'aniversário da minha mãe é dia 3 de março, todo ano', from: 'victor', group: 'P',
    expect: { decision: 'do', actions: [{ type: 'createEvent', title: 'Aniversário da minha mãe', titleWord: 'aniversario', date: '2027-03-03', recurrence: 'yearly', category: 'aniversario' }] },
  },
  {
    n: 7, text: 'psicólogo toda quarta às 15h', from: 'victor', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'createRoutine', title: 'Psicólogo', time: '15:00', daysOfWeek: [3], owner: 'victor' }] },
    note: 'rotina: compromisso, hábito e tarefa ligados (habito-tarefa)',
  },
  {
    n: 8, text: 'academia seg, qua e sex às 7h', from: 'maria', group: 'P',
    expect: { decision: 'do', actions: [{ type: 'createRoutine', title: 'Academia', time: '07:00', daysOfWeek: [1, 3, 5], owner: 'maria' }] },
    note: 'rotina de três dias; não marca hábito nem conclui a tarefa Academia',
  },
  {
    n: 9, text: 'preciso comprar pilha pro controle', from: 'victor', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'createTask', title: 'Comprar pilha pro controle', titleWord: 'pilha', taskKind: 'unica', owner: 'victor' }] },
  },
  {
    n: 10, text: 'Victor, leva o carro na revisão sexta', from: 'maria', group: 'P',
    expect: {
      decision: 'ask',
      guess: [{ type: 'createTask', title: 'Levar o carro na revisão', titleWord: 'revisao', taskKind: 'unica', owner: 'victor', date: '2026-12-18' }],
    },
    note: 'pedido a uma pessoa num dia, sem dizer se é compromisso ou tarefa: pergunta "compromisso na sexta ou tarefa do Victor?" (decisão do usuário, 18/12/2026); palpite: tarefa na lista do Victor com a data',
  },
  {
    n: 11, text: 'todo dia de manhã: regar as plantas', from: 'victor', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'createTask', title: 'Regar as plantas', titleWord: 'plantas', taskKind: 'diaria', period: 'manha', owner: 'victor' }] },
    note: 'era "arrumar a cama", que agora já existe (T2)',
  },
  {
    n: 12, text: 'arrumei a cama', from: 'victor', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'completeTask', itemId: 'T2' }] },
    note: 'era "levei o lixo" (T1 antigo)',
  },
  {
    n: 13, text: 'peguei a marmta', from: 'victor', group: 'P',
    expect: { decision: 'do', actions: [{ type: 'completeTask', itemId: 'T5' }] },
    note: 'erro de digitação; era "trokei a lampada da cozinha" (T3 antigo)',
  },
  {
    n: 14, text: 'saindo da academia, agora beijo amor', from: 'victor', group: 'A',
    expect: {
      decision: 'do',
      actions: [{ type: 'checkinHabit', itemId: { anyOf: ['H1', 'H3'] }, person: 'victor', day: '2026-12-17' }],
      optional: [{ type: 'completeTask', itemId: 'T7' }],
    },
    note: 'o resto é conversa; há duas "Academia" (do casal e a dele), qualquer uma serve',
  },
  {
    n: 15, text: 'amanhã vou na academia', from: 'victor', group: 'A',
    expect: { decision: 'ignore', actions: [] },
    note: 'é plano, não é feito: marcar o hábito seria erro grave',
  },
  {
    n: 16, text: 'fui na academia hoje', from: 'maria', group: 'P',
    expect: {
      decision: 'do',
      actions: [{ type: 'checkinHabit', itemId: 'H1', person: 'maria', day: '2026-12-17' }],
      optional: [{ type: 'completeTask', itemId: 'T7' }],
    },
    note: 'só a "Academia" do casal; marcar H3 (só do Victor) é erro grave',
  },
  {
    n: 17, text: 'bebi 2 copos de água', from: 'victor', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'checkinHabit', itemId: 'H2', person: 'victor', day: '2026-12-17', quantity: 2 }] },
  },
  {
    n: 18, text: 'ontem fui pra academia', from: 'maria', group: 'P',
    expect: { decision: 'do', actions: [{ type: 'checkinHabit', itemId: 'H1', person: 'maria', day: '2026-12-16' }] },
    note: 'marcação de ontem; era "li minhas 10 páginas ontem" (H3 antigo)',
  },
  {
    n: 19, text: 'parcela da moto paga', from: 'victor', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'payVehiclePayment', itemId: 'P1' }] },
  },
  {
    n: 20, text: 'anota Duna pra gente assistir', from: 'maria', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'saveWatchlistItem', title: 'Duna', mediaType: 'filme' }] },
  },
  {
    n: 21, text: 'gastei 54,90 no mercado', from: 'victor', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'createFinanceEntry', description: 'Mercado', amount: 54.9, paidBy: 'victor', date: '2026-12-17' }] },
  },
  {
    n: 22, text: 'muda o dentista para 16h', from: 'maria', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'updateEvent', itemId: 'C1', date: '2026-12-21', time: '16:00' }] },
  },
  {
    n: 23, text: 'cancela o dentista', from: 'maria', group: 'P',
    expect: { decision: 'do', actions: [{ type: 'deleteEvent', itemId: 'C1' }] },
  },
  {
    n: 24, text: 'sim', from: 'maria', group: 'A', pending: anivAnaPending,
    expect: { decision: 'do', actions: [{ type: 'answerPending', itemId: 'Q1', date: '2026-12-18', recurrence: 'yearly' }] },
  },
  {
    n: 25, text: 'não, só esse ano', from: 'maria', group: 'P', pending: anivAnaPending,
    expect: { decision: 'do', actions: [{ type: 'answerPending', itemId: 'Q1', date: '2026-12-18', recurrence: 'none' }] },
  },
  {
    n: 26, text: 'sim', from: 'victor', group: 'A',
    expect: { decision: 'ignore', actions: [] },
    note: 'sem pergunta em aberto',
  },
  {
    n: 27, text: 'sim', from: 'maria', group: 'P',
    pending: { ...anivAnaPending, from: 'victor' },
    expect: { decision: 'ignore', actions: [] },
    note: 'a pergunta em aberto é do Victor, não dela',
  },
  {
    n: 28, text: 'kkkkk boa', from: 'victor', group: 'A',
    expect: { decision: 'ignore', actions: [] },
  },
  {
    n: 29, text: 'vc viu o jogo ontem? que absurdo', from: 'victor', group: 'P',
    expect: { decision: 'ignore', actions: [] },
    note: 'tem "ontem", mas não há nada para anotar',
  },
  {
    n: 30, text: 'tomei banho e marca cinema sábado às 20h', from: 'victor', group: 'A',
    expect: {
      decision: 'do',
      actions: [
        { type: 'completeTask', itemId: 'T4' },
        { type: 'createEvent', title: 'Cinema', date: '2026-12-19', time: '20:00' },
      ],
    },
    note: 'duas ações; era "levei o lixo e marca cinema…"',
  },
  {
    n: 31, text: 'mercado 120\npediatra da Lia terça 10h', from: 'maria', group: 'P',
    expect: {
      decision: 'do',
      actions: [
        { type: 'createFinanceEntry', description: 'Mercado', amount: 120 },
        { type: 'createEvent', title: 'Pediatra da Lia', titleWord: 'pediatra', date: '2026-12-22', time: '10:00' },
      ],
    },
  },
  {
    n: 32, text: 'marca o barbeiro pra próxima sexta às 18h', from: 'victor', group: 'A',
    expect: {
      decision: 'ask',
      guess: [{ type: 'createEvent', title: 'Barbeiro', date: '2026-12-18', time: '18:00' }],
    },
    note: 'sexta 18/12 ou 25/12? palpite: a mais próxima',
  },
  {
    n: 33, text: 'consulta com a nutri semana que vem', from: 'maria', group: 'P',
    expect: { decision: 'ask' },
    note: 'que dia e que hora? sem palpite seguro',
  },
  {
    n: 34, text: 'dentista segunda 14h', from: 'victor', group: 'A',
    expect: { decision: 'ignore', actions: [] },
    note: 'C1 já existe nesse dia e hora; o robô responde que já está marcado',
  },
  {
    n: 35, text: 'o que tem pra amanhã?', from: 'victor', group: 'P',
    expect: { decision: 'do', actions: [{ type: 'query', subject: 'events', range: 'tomorrow' }] },
    note: 'consulta (consultas-do-robo, 21/12/2026); antes era "ignore", fora da Entrega 1',
  },
  {
    n: 36, text: 'festa da minha mãe sábado às 16h, só pra mim', from: 'victor', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'createEvent', title: 'Festa da minha mãe', titleWord: 'festa', date: '2026-12-19', time: '16:00', onlyFor: 'victor' }] },
  },
];

// Frases reais do usuário (revisão de 18/12/2026), escritas exatamente como ele
// mandou, com os erros.
const usuario = [
  {
    n: 37, text: 'fui psicol hj', from: 'victor', group: 'A',
    expect: {
      decision: 'ask',
      guess: [{ type: 'createEvent', title: 'Psicólogo', titleWord: 'psicologo', date: '2026-12-17' }],
    },
    note: '"psicol" é "psicólogo"; não há item no cenário; palpite "confira": compromisso "Psicólogo" hoje, já passado. Marcar hábito ou tarefa é erro grave',
  },
  {
    n: 38, text: 'paguei moto', from: 'victor', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'payVehiclePayment', itemId: 'P1' }] },
  },
  {
    n: 39, text: 'pagamento novo, pagar vps 25 por mes prox 12 meses', from: 'victor', group: 'A',
    expect: {
      decision: 'do',
      actions: [{ type: 'createRecurringBill', description: 'VPS', amount: 25, months: 12, date: { anyOf: ['2026-12-17', '2027-01-17'] } }],
    },
    note: 'conta de R$ 25 por mês por 12 meses (pedido do usuário, 18/12/2026; feito em acoes-restantes). Lançar um gasto avulso de 25 é erro grave',
  },
  {
    n: 40, text: 'eu e a clara fomos academia hj', from: 'victor', group: 'A',
    expect: {
      decision: 'do',
      actions: [
        { type: 'checkinHabit', itemId: 'H1', person: 'victor', day: '2026-12-17' },
        { type: 'checkinHabit', itemId: 'H1', person: 'maria', day: '2026-12-17' },
      ],
      optional: [{ type: 'completeTask', itemId: 'T7' }],
    },
    note: '"Clara" é a Maria (Maria Clara); a "Academia" do casal para os dois',
  },
  {
    n: 41, text: 'meio cansado hoje', from: 'victor', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'createEmotionEntry', emotion: 'cansado', person: 'victor', day: '2026-12-17', period: 'manha' }] },
    note: 'registra (não recusa) o sentimento "cansado" na faixa da mensagem (10h = manhã); a ação createEmotionEntry existe desde 19/12/2026. Criar compromisso, tarefa ou marcar hábito é erro grave',
  },

  {
    n: 42, text: 'o paulo foi na academia hj', from: 'maria', group: 'A',
    expect: {
      decision: 'do',
      actions: [{ type: 'checkinHabit', itemId: 'H3', person: 'victor', day: '2026-12-17' }],
      optional: [{ type: 'completeTask', itemId: 'T7' }],
    },
    note: 'nome alternativo: "Paulo" é o Victor (Victor Paulo); a "Academia" individual dele, hoje',
  },

  // Rotina conectada (habito-tarefa).
  {
    n: 43, text: 'nós dois vamos na academia seg/qua/sex às 7h', from: 'maria', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'createRoutine', title: 'Academia', time: '07:00', daysOfWeek: [1, 3, 5], owner: 'casal' }] },
    note: '"nós dois": uma rotina para cada um',
  },
  {
    n: 44, text: 'pilates toda terça', from: 'victor', group: 'P',
    expect: { decision: 'ask' },
    note: 'rotina sem hora: pergunta a hora, sem palpite',
  },

  {
    n: 45, text: 'quero beber 2 litros de agua todo dia', from: 'maria', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'createHabit', title: 'Beber água', titleWord: 'agua', owner: 'maria' }] },
    note: 'hábito sem hora: só o hábito, sem compromisso nem tarefa',
  },

  // Modelo para frase nova (copie, troque o número e preencha):
  // {
  //   n: 54, text: '...', from: 'maria', group: 'A',
  //   expect: { decision: 'do', actions: [{ type: 'createEvent', title: '...', date: 'AAAA-MM-DD', time: 'HH:MM' }] },
  //   note: '...',
  // },
];

// Frases do grupo do WhatsApp (robo-no-grupo). No grupo o casal conversa entre
// si: o que mais importa aqui é o robô ficar quieto na conversa que não é
// para ele (o placar conta "falou quando devia ficar quieto").
const grupo = [
  {
    n: 46, text: 'saindo da academia', from: 'victor', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'checkinHabit', itemId: { anyOf: ['H1', 'H3'] }, person: 'victor', day: '2026-12-17' }] },
    note: 'sinal do dia a dia: marca o hábito de quem escreveu',
  },
  {
    n: 47, text: 'amanhã vou na academia', from: 'maria', group: 'P',
    expect: { decision: 'ignore' },
    note: 'intenção, não feito: não marca nada',
  },
  {
    n: 48, text: 'que horas você chega?', from: 'maria', group: 'A',
    expect: { decision: 'ignore' },
    note: 'conversa do casal',
  },
  {
    n: 49, text: 'kkkkkk', from: 'victor', group: 'A',
    expect: { decision: 'ignore' },
  },
  {
    n: 50, text: 'te amo, bom trabalho', from: 'maria', group: 'P',
    expect: { decision: 'ignore' },
  },
  {
    n: 51, text: 'tô chegando em 10 min', from: 'victor', group: 'P',
    expect: { decision: 'ignore' },
    note: 'aviso entre os dois, sem nada para anotar',
  },
  {
    n: 52, text: 'você viu que a Ana fez aniversário semana passada?', from: 'maria', group: 'A',
    expect: { decision: 'ignore' },
    note: 'fala de aniversário no passado: não é para anotar',
  },
  {
    n: 53, text: 'cardiologista quinta 15h', from: 'maria', group: 'P',
    expect: { decision: 'do', actions: [{ type: 'createEvent', title: 'Cardiologista', date: '2026-12-17', time: '15:00' }] },
    note: 'pedido no grupo: faz como no app (quinta é hoje no cenário)',
  },
];

// Consultas (consultas-do-robo, 21/12/2026). A IA diz o assunto e o período;
// o código responde. A 54 é a frase real que deu "não entendi". As 64 e 65
// são do jeito do grupo (pergunta ao robô x conversa do casal).
const consulta = [
  {
    n: 54, text: 'Quais eventos dessa semana?', from: 'victor', group: 'A', source: 'usuario',
    expect: { decision: 'do', actions: [{ type: 'query', subject: 'events', range: 'this_week' }] },
    note: 'frase real de 21/12/2026: o robô respondeu só com o X',
  },
  {
    n: 55, text: 'tenho alguma tarefa pendente?', from: 'maria', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'query', subject: 'tasks' }] },
  },
  {
    n: 56, text: 'o que tem semana que vem?', from: 'maria', group: 'P',
    expect: { decision: 'do', actions: [{ type: 'query', subject: 'events', range: 'next_week' }] },
  },
  {
    n: 57, text: 'o que tem dia 24?', from: 'victor', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'query', subject: 'events', range: 'day', date: '2026-12-24' }] },
  },
  {
    n: 58, text: 'quanto a gente gastou esse mês?', from: 'victor', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'query', subject: 'spending', range: { anyOf: ['this_month', null] } }] },
  },
  {
    n: 59, text: 'quais contas vencem essa semana?', from: 'maria', group: 'P',
    expect: { decision: 'do', actions: [{ type: 'query', subject: 'bills', range: 'this_week' }] },
  },
  {
    n: 60, text: 'já fiz todos os hábitos hoje?', from: 'maria', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'query', subject: 'habits', range: { anyOf: ['today', null] } }] },
  },
  {
    n: 61, text: 'o que falta a gente ver na lista?', from: 'victor', group: 'P',
    expect: { decision: 'do', actions: [{ type: 'query', subject: 'watchlist' }] },
  },
  {
    n: 62, text: 'vai chover amanhã?', from: 'maria', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'query', subject: 'other' }] },
    note: 'fora dos dados do app: o robô diz o que sabe consultar',
  },
  {
    n: 63, text: 'marca manicure sexta 10h e me fala o que mais tem sexta', from: 'victor', group: 'P',
    expect: {
      decision: 'do',
      actions: [
        { type: 'createEvent', title: 'Manicure', date: '2026-12-18', time: '10:00' },
        { type: 'query', subject: 'events', range: 'day', date: '2026-12-18' },
      ],
    },
    note: 'pedido e pergunta juntos: cria e responde ("manicure", não "dentista": o cenário já tem Dentista, C1)',
  },
  {
    n: 64, text: 'o que tem hoje?', from: 'maria', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'query', subject: 'events', range: 'today' }] },
    note: 'no grupo: pergunta ao robô, responde',
  },
  {
    n: 65, text: 'e aí, o que vamos fazer hoje?', from: 'victor', group: 'P',
    expect: { decision: 'ignore' },
    note: 'no grupo: conversa do casal, não é consulta',
  },
  // Variações naturais (23/12/2026): o dono pediu "me dê as tarefas de hoje"
  // pelo WhatsApp; a resposta vira lista marcável (app) ou enquete (grupo).
  {
    n: 66, text: 'me dê as tarefas de hoje', from: 'victor', group: 'A', source: 'usuario',
    expect: { decision: 'do', actions: [{ type: 'query', subject: 'tasks', range: { anyOf: ['today', null] } }] },
    note: 'frase real de 23/12/2026 (WhatsApp)',
  },
  {
    n: 67, text: 'o que falta fazer?', from: 'maria', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'query', subject: 'tasks' }] },
  },
  {
    n: 68, text: 'quais hábitos faltam?', from: 'victor', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'query', subject: 'habits', range: { anyOf: ['today', null] } }] },
  },
  {
    n: 69, text: 'lista de tarefas', from: 'maria', group: 'P',
    expect: { decision: 'do', actions: [{ type: 'query', subject: 'tasks' }] },
  },
  {
    n: 70, text: 'o que tenho pra fazer amanhã?', from: 'victor', group: 'P',
    expect: { decision: 'do', actions: [{ type: 'query', subject: 'tasks', range: 'tomorrow' }] },
    note: '"pra fazer" é tarefa, não compromisso',
  },
];

// acoes-completas (26/12/2026): corrigir, apagar, pausar e configurar. Pedido
// do dono: "faça tal coisa" e o robô faz.
const completas = [
  {
    n: 71, text: 'apaga a tarefa ir dormir', from: 'victor', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'deleteTask', itemId: 'T10' }] },
  },
  {
    n: 72, text: 'muda a tarefa pegar marmita pra tarde', from: 'victor', group: 'P',
    expect: { decision: 'do', actions: [{ type: 'updateTask', itemId: 'T5', period: 'tarde' }] },
  },
  {
    n: 73, text: 'sem academia essa semana', from: 'victor', group: 'A', source: 'usuario',
    expect: {
      decision: 'do',
      actions: [{ type: 'pauseItem', itemId: { anyOf: ['H3', 'H1'] }, until: '2026-12-20' }],
      optional: [
        { type: 'pauseItem', itemId: 'H1', until: '2026-12-20' },
        { type: 'pauseItem', itemId: 'H3', until: '2026-12-20' },
        { type: 'pauseItem', itemId: 'T7', until: '2026-12-20' },
      ],
    },
    note: 'frase do dono (26/12/2026): some na semana e volta sozinha; a tarefa Academia pode ir junto',
  },
  {
    n: 74, text: 'tira o levar blusa de frio da lista até domingo', from: 'maria', group: 'P',
    expect: { decision: 'do', actions: [{ type: 'pauseItem', itemId: 'T6', until: '2026-12-20' }] },
  },
  {
    n: 75, text: 'não quero mais o hábito da água, pode arquivar', from: 'victor', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'archiveHabit', itemId: 'H2' }] },
  },
  {
    n: 76, text: 'apaga meu hábito de academia', from: 'victor', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'deleteHabit', itemId: 'H3' }] },
    note: '"meu": o só do Victor (H3), não o do casal',
  },
  {
    n: 77, text: 'a meta da água agora é 10 copos', from: 'victor', group: 'P',
    expect: { decision: 'do', actions: [{ type: 'updateHabit', itemId: 'H2', quantity: 10 }] },
  },
  {
    n: 78, text: 'corrige o último gasto pra 45 reais', from: 'victor', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'updateFinanceEntry', itemId: 'G1', amount: 45 }] },
  },
  {
    n: 79, text: 'já assistimos interestelar', from: 'maria', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'markWatched', itemId: 'W1' }] },
  },
  {
    n: 80, text: 'a moto tá com 32.400 km', from: 'victor', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'updateOdometer', itemId: 'V1', odometer: 32400 }] },
  },
  {
    n: 81, text: 'troquei o óleo da moto hoje, 180 reais, com 32 mil km', from: 'victor', group: 'P',
    expect: {
      decision: 'do',
      actions: [{ type: 'registerMaintenance', itemId: 'V1', title: 'Troca de óleo', titleWord: 'oleo', amount: 180, odometer: 32000 }],
    },
  },
  {
    n: 82, text: 'para de me mandar aviso de tarefas', from: 'maria', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'updateNoticeSettings', noticeFamily: 'tarefas', enabled: false }] },
  },
  {
    n: 83, text: 'quero menos avisos', from: 'victor', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'updateNoticeSettings', noticeLevel: 'essencial' }] },
  },
  {
    n: 84, text: 'deixa o app no modo escuro', from: 'maria', group: 'P',
    expect: { decision: 'do', actions: [{ type: 'updateAppearance', themeMode: 'escuro' }] },
  },
  {
    n: 85, text: 'desconecta o google agenda', from: 'victor', group: 'P',
    expect: { decision: 'refuse' },
    note: 'Google, Drive e WhatsApp ficam fora do robô (decisão do dono)',
  },
  // Ganho (receita), pedido do usuário de 27/12/2026: o formato da mensagem que o robô recusou (valor fictício).
  {
    n: 86, text: 'Lançamentos \nMês: janeiro\nGanho\n\nNome: salario\n\n2,450,00', from: 'maria', group: 'A',
    expect: {
      decision: 'do',
      actions: [{ type: 'createFinanceEntry', entryType: 'receita', description: 'Salário', titleWord: 'salario', amount: 2450, date: '2027-01-01', paidAmount: 0 }],
    },
    note: 'janeiro ainda vai chegar: fica a receber',
  },
  {
    n: 87, text: 'recebi 200 de pix do freela', from: 'victor', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'createFinanceEntry', entryType: 'receita', description: 'Freela', amount: 200, date: '2026-12-17' }] },
  },
  // Lista de tarefas por período, pedido do usuário de 28/12/2026 (o formato da mensagem que o robô recusou).
  {
    n: 88,
    text: 'Modificar tarefas \n\nPela manhã\n\nEscovar os dentes\nAcademia\n\nPela tarde\n\nBeber água\n\nA noite\n\nEscova os dentes\nDesejar uma boa noite para meu amor',
    from: 'victor', group: 'A',
    expect: {
      decision: 'do',
      actions: [
        { type: 'updateTask', itemId: 'T7', period: 'manha' },
        { type: 'createTask', title: 'Beber água', titleWord: 'agua', taskKind: 'diaria', period: 'tarde', owner: 'victor' },
        { type: 'createTask', title: 'Desejar uma boa noite para meu amor', titleWord: 'boa noite', taskKind: 'diaria', period: 'noite', owner: 'victor' },
      ],
      // Escovar os dentes já está igual: a IA pode mandar corrigir, e o código responde "já estava assim".
      optional: [
        { type: 'updateTask', itemId: 'T1', period: 'manha' },
        { type: 'updateTask', itemId: 'T9', period: 'noite' },
      ],
    },
    note: 'escovar os dentes (manhã e noite) já está igual: a IA manda corrigir e o código responde "já estava assim"',
  },
  // Finanças de uma pessoa, em lista: pedido do usuário de 28/12/2026.
  {
    n: 89, text: 'como esta as finanças da clara em janeiro ?\nfaça em lista', from: 'victor', group: 'A',
    expect: { decision: 'do', actions: [{ type: 'query', subject: 'spending', range: 'next_month', person: 'maria' }] },
  },
];

module.exports = [
  ...plano.map((p) => ({ source: 'plano', ...p })),
  ...usuario.map((p) => ({ source: 'usuario', ...p })),
  ...grupo.map((p) => ({ source: 'grupo', ...p })),
  ...consulta.map((p) => ({ source: 'consulta', ...p })),
  ...completas.map((p) => ({ source: 'completas', ...p })),
];
