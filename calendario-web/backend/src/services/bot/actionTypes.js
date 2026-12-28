// Os tipos de ação que a IA pode devolver no `interpret`. Os nomes são os mesmos
// das funções de services/actions/ (costuras.md). `delivery: 2` marca as que a
// IA já reconhece, mas o robô ainda não executa (responde que ainda não faz).
//
// `fields` lista os campos que importam em cada tipo. Todo campo de item do
// contexto (`itemId`) usa o identificador curto que o contexto deu (H1, T3, C1…).
const ACTION_TYPES = {
  createEvent: {
    label: 'criar compromisso',
    fields: ['title', 'date', 'time', 'recurrence', 'daysOfWeek', 'category', 'onlyFor'],
  },
  createTask: {
    label: 'criar tarefa',
    fields: ['title', 'taskKind', 'period', 'owner', 'date'],
  },
  completeTask: { label: 'concluir tarefa', fields: ['itemId'] },
  checkinHabit: { label: 'marcar hábito', fields: ['itemId', 'person', 'day', 'quantity'] },
  answerPending: {
    label: 'responder pergunta em aberto',
    fields: ['itemId', 'title', 'date', 'time', 'recurrence', 'daysOfWeek', 'category', 'onlyFor'],
  },
  // Entrega 2 (acoes-restantes): o robô já faz.
  // itemId: a parcela (P1) ou o veículo (V1); o código paga a pendente mais
  // antiga daquele veículo.
  payVehiclePayment: { label: 'pagar parcela', fields: ['itemId'] },
  saveWatchlistItem: { label: 'salvar filme', fields: ['title', 'mediaType'] },
  createFinanceEntry: {
    label: 'lançar gasto',
    // entryType: "despesa" (gasto, o padrão) ou "receita" (ganho: salário,
    // pix recebido). Pedido do usuário de 27/12/2026.
    fields: ['description', 'amount', 'paidBy', 'date', 'financeCategory', 'entryType'],
  },
  // onlyFor: a pessoa ("é só meu") ou "casal" ("é dos dois").
  updateEvent: { label: 'corrigir compromisso', fields: ['itemId', 'title', 'date', 'time', 'onlyFor'] },
  deleteEvent: { label: 'apagar compromisso', fields: ['itemId'] },
  // Pedido do usuário de 18/12/2026 ("pagar vps 25 por mes prox 12 meses").
  createRecurringBill: {
    label: 'criar conta que se repete',
    fields: ['description', 'amount', 'date', 'months', 'financeCategory'],
  },
  // itemId: a conta (B1); o código marca a mais antiga em aberto da série.
  payFinanceEntry: { label: 'pagar conta', fields: ['itemId'] },
  // Rotina conectada (habito-tarefa): compromisso semanal, hábito e tarefa
  // ligados. owner: a pessoa, ou "casal" ("nós dois"), que cria uma para cada.
  createRoutine: { label: 'criar rotina', fields: ['title', 'daysOfWeek', 'time', 'owner'] },
  // Hábito sem hora ("beber água todo dia"): só o hábito. owner: a pessoa ou
  // "casal"; daysOfWeek vazio = todo dia.
  createHabit: { label: 'criar hábito', fields: ['title', 'daysOfWeek', 'owner'] },
  // itemId: a rotina (R1); date: um dia da semana a pular (hoje, se não disser).
  skipRoutineWeek: { label: 'pular a semana da rotina', fields: ['itemId', 'date'] },
  // Registrar como a pessoa está (EmotionEntry). Pedido do usuário na revisão
  // das frases (18/12/2026, frase 41). A faixa é conferida pelo código
  // (actionTable.js): sem faixa, ou com faixa que ainda não chegou, vale a de
  // agora, inclusive a madrugada.
  createEmotionEntry: {
    label: 'registrar sentimento',
    fields: ['emotion', 'intensity', 'person', 'day', 'period'],
  },
  // Consulta (consultas-do-robo): a IA diz o assunto e o período; o código
  // busca no banco e responde com frase pronta. Não muda nada, não tem
  // "Desfazer". date: só com range "day". person: de quem (tarefas).
  query: { label: 'consultar', fields: ['subject', 'range', 'date', 'person'] },

  // Corrigir, apagar, pausar e configurar (acoes-completas). Apagar é na hora,
  // com "Desfazer" (decisão do usuário de 26/12/2026).
  // updateTask: só os campos que mudam; owner = para a lista de quem vai.
  updateTask: { label: 'corrigir tarefa', fields: ['itemId', 'title', 'taskKind', 'period', 'owner'] },
  deleteTask: { label: 'apagar tarefa', fields: ['itemId'] },
  // daysOfWeek: os dias novos (vazio = todo dia); quantity: a meta nova.
  updateHabit: { label: 'corrigir hábito', fields: ['itemId', 'title', 'daysOfWeek', 'quantity'] },
  archiveHabit: { label: 'arquivar hábito', fields: ['itemId'] },
  deleteHabit: { label: 'apagar hábito', fields: ['itemId'] },
  // "Sem academia essa semana": itemId (hábito, tarefa ou rotina), date (o
  // primeiro dia; hoje, se não disser) e until (o último; o domingo desta
  // semana, se não disser). Volta sozinho depois de until.
  pauseItem: { label: 'pausar', fields: ['itemId', 'date', 'until'] },
  // itemId: um dos últimos gastos (G1…) ou uma conta (B1…).
  updateFinanceEntry: {
    label: 'corrigir gasto',
    fields: ['itemId', 'description', 'amount', 'date', 'financeCategory', 'paidBy'],
  },
  markWatched: { label: 'marcar como visto', fields: ['itemId'] },
  updateOdometer: { label: 'atualizar o km', fields: ['itemId', 'odometer'] },
  // amount: quanto custou; odometer: o km em que foi feita; date: o dia.
  registerMaintenance: { label: 'anotar manutenção', fields: ['itemId', 'title', 'amount', 'odometer', 'date'] },
  // Só avisos e aparência; Google, Drive e WhatsApp, nunca.
  updateNoticeSettings: {
    label: 'mudar os avisos',
    fields: ['noticeFamily', 'enabled', 'noticeLevel', 'tone', 'quietEnabled', 'quietStart', 'quietEnd'],
  },
  updateAppearance: { label: 'mudar a aparência', fields: ['themeMode', 'colorTheme'] },
};

// Listas fechadas das configurações (acoes-completas).
const NOTICE_FAMILIES = ['compromissos', 'habitos', 'tarefas', 'dinheiro', 'casal', 'lazer', 'robo', 'resumos'];
const NOTICE_LEVELS = ['essencial', 'medio', 'completo'];
const TONES = ['direto', 'carinhoso', 'brincalhao'];
const THEME_MODES = ['claro', 'escuro'];
// Mesma lista de models/Settings.js (colorTheme).
const COLOR_THEMES = ['indigo', 'rose', 'blue', 'green', 'orange', 'red', 'teal', 'amber', 'miku', 'black-green'];

// Assuntos e períodos das consultas, em listas fechadas.
const QUERY_SUBJECTS = ['events', 'tasks', 'bills', 'spending', 'habits', 'watchlist', 'other'];
const QUERY_RANGES = ['today', 'tomorrow', 'day', 'this_week', 'next_week', 'this_month', 'next_month'];

// do: fazer; ask: perguntar; ignore: conversa, nada a anotar; refuse: entendeu
// o pedido, mas não há tipo de ação para ele ("ainda não sei criar pagamento").
const DECISIONS = ['do', 'ask', 'ignore', 'refuse'];
// Robô autônomo (robo-autonomo): "lookup" pede consultas antes de decidir;
// "chat" só responde (conversa, reação, resposta escrita com os dados).
const AGENT_DECISIONS = [...DECISIONS, 'lookup', 'chat'];
// Ações que só o robô autônomo usa: desfazer o que uma mensagem da conversa
// fez (itemId = M1…), pelo mesmo desfazer do botão.
const AGENT_ACTION_TYPES = {
  undoMessage: { label: 'desfazer', fields: ['itemId'] },
};
// As ferramentas de leitura (services/bot/tools): só leem, nunca gravam.
const TOOL_NAMES = ['tasks', 'habits', 'events', 'finance', 'bills', 'watchlist', 'vehicles', 'emotions', 'messages'];
const CONFIDENCES = ['high', 'medium', 'low'];
const RECURRENCES = ['none', 'daily', 'weekly', 'monthly', 'yearly'];
const TASK_KINDS = ['diaria', 'semanal', 'mensal', 'unica'];
const PERIODS = ['manha', 'tarde', 'noite', 'dia-todo'];
const CATEGORIES = ['trabalho', 'pessoal', 'saude', 'aniversario', 'financeiro', 'outro'];
const MEDIA_TYPES = ['filme', 'serie', 'jogo'];
const ENTRY_TYPES = ['despesa', 'receita'];
// Mesma lista de models/EmotionEntry.js (copiada para o formato da IA não
// precisar carregar o mongoose; o teste de frases confere que batem).
const EMOTIONS = [
  'feliz', 'animado', 'alegre', 'grato', 'motivado', 'calmo', 'confiante', 'esperancoso', 'amado', 'eros', 'orgulhoso',
  'pensativo', 'cansado', 'confuso', 'indiferente', 'surpreso', 'curioso', 'nostalgico', 'saudade',
  'triste', 'ansioso', 'estressado', 'irritado', 'frustrado', 'solitario', 'preocupado', 'desanimado', 'sobrecarregado',
];

// Todos os campos possíveis de uma ação, na ordem em que aparecem no formato.
const ALL_FIELDS = [
  'title',
  'date',
  'time',
  'recurrence',
  'daysOfWeek',
  'category',
  'onlyFor',
  'taskKind',
  'period',
  'owner',
  'itemId',
  'person',
  'day',
  'quantity',
  'amount',
  'description',
  'paidBy',
  'mediaType',
  'emotion',
  'intensity',
  'months',
  'financeCategory',
  'entryType',
  'subject',
  'range',
  'until',
  'odometer',
  'noticeFamily',
  'enabled',
  'noticeLevel',
  'tone',
  'quietEnabled',
  'quietStart',
  'quietEnd',
  'themeMode',
  'colorTheme',
];

module.exports = {
  ACTION_TYPES,
  ACTION_TYPE_NAMES: Object.keys(ACTION_TYPES),
  DECISIONS,
  AGENT_DECISIONS,
  AGENT_ACTION_TYPES,
  AGENT_ACTION_NAMES: Object.keys(AGENT_ACTION_TYPES),
  TOOL_NAMES,
  CONFIDENCES,
  RECURRENCES,
  TASK_KINDS,
  PERIODS,
  CATEGORIES,
  MEDIA_TYPES,
  ENTRY_TYPES,
  EMOTIONS,
  ALL_FIELDS,
  QUERY_SUBJECTS,
  QUERY_RANGES,
  NOTICE_FAMILIES,
  NOTICE_LEVELS,
  TONES,
  THEME_MODES,
  COLOR_THEMES,
};
