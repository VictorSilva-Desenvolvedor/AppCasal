// Instruções e formato de resposta da escrita dos avisos (texto-por-ia),
// iguais para os dois fornecedores. Um pedido por pessoa leva vários avisos;
// a IA devolve até três opções de segunda linha para cada um.
const { badResponse } = require('../../bot/responseFormat');

// Os três tons (ajustes-de-avisos mostra o exemplo de cada um).
const TONES = {
  direto: {
    label: 'Direto',
    how: 'direto: curto, sem enfeite, no imperativo',
    example: 'A Maria já foi. Falta você.',
  },
  carinhoso: {
    label: 'Carinhoso',
    how: 'carinhoso: próximo, com afeto, sem exagerar no diminutivo',
    example: 'A Maria já fez a parte dela. Vai lá, ela te espera na sequência.',
  },
  brincalhao: {
    label: 'Brincalhão',
    how: 'brincalhao: leve, com humor, sem ironia que machuque',
    example: 'A Maria já suou hoje. Não vai deixar ela ganhar sozinha.',
  },
};
// Resposta 1 do plano: quem não escolheu fica com o carinhoso.
const DEFAULT_TONE = 'carinhoso';
const MAX_OPTIONS = 3;

// Momento delicado (humor difícil do par) nunca sai brincalhão.
function toneFor(tone, sensitive = false) {
  const t = TONES[tone] ? tone : DEFAULT_TONE;
  return sensitive && t === 'brincalhao' ? 'carinhoso' : t;
}

const SYSTEM = [
  'Você escreve a segunda linha de avisos de celular de um app de agenda de um casal, em português do Brasil.',
  'O título de cada aviso já está pronto e traz o fato principal. Você escreve só a linha de baixo.',
  'Regras para toda linha:',
  '- até 90 caracteres, falando com a pessoa (você);',
  '- use só os fatos do aviso e do dia. Não invente nome, número, hora, dia nem quantidade; não afirme nada que não esteja nos fatos;',
  '- não repita o título; traga um fato do aviso ou do dia, nada de frase motivacional vazia;',
  '- no máximo um emoji; nenhuma pergunta; não prometa nada que o app não faz;',
  '- não comece igual às últimas linhas enviadas, nem repita a estrutura delas;',
  '- quando o aviso falar de uma pessoa pelo nome, concorde o gênero pelo nome (ex.: "Maria está cansada").',
  `Tons: ${Object.values(TONES).map((t) => t.how).join('; ')}. Use o tom pedido em cada aviso.`,
  `Para cada aviso, devolva até ${MAX_OPTIONS} opções diferentes entre si, a melhor primeiro, com o mesmo id do aviso.`,
].join('\n');

// `context`: o forAi de context.js. `notices`: [{ id, type, title, facts, tone }].
function buildWritePrompt({ context, notices }) {
  const payload = {
    day: context,
    notices: notices.map((n) => ({ id: n.id, type: n.type, title: n.title, facts: n.facts, tone: n.tone })),
  };
  return { system: SYSTEM, user: JSON.stringify(payload) };
}

const GEMINI_WRITE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    items: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: { id: { type: 'STRING' }, options: { type: 'ARRAY', items: { type: 'STRING' } } },
        required: ['id', 'options'],
      },
    },
  },
  required: ['items'],
};

const JSON_WRITE_SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: { id: { type: 'string' }, options: { type: 'array', items: { type: 'string' } } },
        required: ['id', 'options'],
        additionalProperties: false,
      },
    },
  },
  required: ['items'],
  additionalProperties: false,
};

// Texto da IA -> Map(id -> [opções]). Fora do formato: AI_BAD_RESPONSE.
function parseWriteResponse(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw badResponse('não é JSON');
  }
  if (!data || !Array.isArray(data.items)) throw badResponse('sem a lista de avisos');
  const lines = new Map();
  for (const item of data.items) {
    if (!item || typeof item.id !== 'string' || !Array.isArray(item.options)) continue;
    lines.set(item.id, item.options.filter((o) => typeof o === 'string').slice(0, MAX_OPTIONS));
  }
  return lines;
}

module.exports = { TONES, DEFAULT_TONE, toneFor, buildWritePrompt, parseWriteResponse, GEMINI_WRITE_SCHEMA, JSON_WRITE_SCHEMA, SYSTEM };
