// UC9: as instruções montadas trazem o contexto inteiro; o formato de resposta
// é o mesmo para os dois fornecedores.
const { buildPrompt, SYSTEM } = require('../../../../src/services/bot/instructions');
const { nowFromDate } = require('../../../../src/services/bot/context');
const { GEMINI_SCHEMA, JSON_SCHEMA } = require('../../../../src/services/bot/responseFormat');
const { ACTION_TYPE_NAMES, ALL_FIELDS } = require('../../../../src/services/bot/actionTypes');
const scenario = require('../../../../evals/scenario');
const phrases = require('../../../../evals/phrases');

function ctx(extra = {}) {
  return { ...scenario, sender: 'maria', pending: null, ...extra };
}

describe('buildPrompt', () => {
  test('data e hora de São Paulo, com o dia da semana e os próximos dias', () => {
    const { user } = buildPrompt('oi', ctx());
    expect(user).toContain('quinta-feira, 17/12/2026, 10:00 (horário de São Paulo)');
    expect(user).toContain('Hoje = 2026-12-17');
    expect(user).toContain('amanhã, sexta-feira 18/12/2026 = 2026-12-18');
    expect(user).toContain('quarta-feira 23/12/2026 = 2026-12-23');
  });

  test('quem mandou, nomes do casal e nomes alternativos', () => {
    const { user } = buildPrompt('oi', ctx());
    expect(user).toContain('Quem mandou: Maria (id maria)');
    expect(user).toContain('victor = Victor (também chamado de: Victor Paulo, Paulo)');
    expect(user).toContain('maria = Maria (também chamado de: Maria Clara, Clara)');
  });

  test('hábitos, tarefas, compromissos e parcela com os IDs curtos', () => {
    const { user } = buildPrompt('oi', ctx());
    expect(user).toContain('H1 "Academia" — do casal, de marcar feito');
    expect(user).toContain('H2 "Água" — do casal, por quantidade');
    expect(user).toContain('H3 "Academia" — só de Victor, de marcar feito');
    expect(user).toContain('T2 "Arrumar a cama" — diária, manhã, do casal');
    expect(user).toContain('T7 "Academia" — diária, tarde, do casal');
    expect(user).toContain('C1 "Dentista" — segunda-feira 2026-12-21 às 14:00');
    expect(user).toContain('P1 "Parcela 7/24" de Moto — vence 2026-12-20, R$ 612,00, pendente');
    expect(user).toContain('Lista de filmes e séries:\n- W1 "Interestelar" (filme)');
    expect(user).toContain('Veículos:\n- V1 "Moto" — 31000 km');
    expect(user).toContain('Últimos gastos (G1 = o mais novo):\n- G1 "Mercado" — 2026-12-16, pago por Victor');
  });

  test('pergunta em aberto só aparece quando existe', () => {
    expect(buildPrompt('sim', ctx()).user).toContain('Pergunta em aberto:\n- nenhuma');
    const pending = { id: 'Q1', from: 'maria', question: 'É todo ano?', draft: { type: 'createEvent', title: 'X' } };
    const { user } = buildPrompt('sim', ctx({ pending }));
    expect(user).toContain('Q1, feita para Maria (id maria): "É todo ano?"');
    expect(user).toContain('"title":"X"');
  });

  test('a mensagem vai no fim, como veio', () => {
    const { user } = buildPrompt('mercado 120\npediatra terça', ctx());
    expect(user.endsWith('"""\nmercado 120\npediatra terça\n"""')).toBe(true);
  });

  test('a parte fixa não muda com o contexto', () => {
    expect(buildPrompt('a', ctx()).system).toBe(buildPrompt('b', ctx({ sender: 'victor' })).system);
  });

  test('as instruções citam todos os tipos de ação', () => {
    for (const type of ACTION_TYPE_NAMES) expect(SYSTEM).toContain(type);
  });

  test('as instruções não copiam nenhuma frase de teste', () => {
    const lower = SYSTEM.toLowerCase();
    for (const p of phrases) {
      if (p.text.length < 6) continue; // "sim"
      expect({ n: p.n, copied: lower.includes(p.text.toLowerCase()) }).toEqual({ n: p.n, copied: false });
    }
  });
});

test('nowFromDate usa o relógio de São Paulo', () => {
  expect(nowFromDate(new Date('2026-12-17T13:00:00Z'))).toBe('2026-12-17T10:00');
  expect(nowFromDate(new Date('2026-12-18T02:30:00Z'))).toBe('2026-12-17T23:30');
});

describe('formato de resposta', () => {
  test('Gemini: todos os campos, nulos onde podem faltar', () => {
    const action = GEMINI_SCHEMA.properties.actions.items;
    expect(GEMINI_SCHEMA.required).toEqual(['decision', 'actions', 'question', 'missing', 'reply']);
    expect(action.properties.type.enum).toEqual(ACTION_TYPE_NAMES);
    for (const f of ALL_FIELDS) expect(action.properties[f].nullable).toBe(true);
    expect(action.properties.daysOfWeek.items.type).toBe('INTEGER');
  });

  test('Claude: JSON Schema estrito, com null por anyOf', () => {
    const action = JSON_SCHEMA.properties.actions.items;
    expect(JSON_SCHEMA.additionalProperties).toBe(false);
    expect(action.additionalProperties).toBe(false);
    expect(action.required).toEqual(['type', 'confidence', ...ALL_FIELDS]);
    expect(action.properties.title).toEqual({ anyOf: [{ type: 'string' }, { type: 'null' }] });
    expect(action.properties.type).toEqual({ type: 'string', enum: ACTION_TYPE_NAMES });
  });
});

describe('consultas (consultas-do-robo, UC4)', () => {
  test('pergunta sobre a agenda deixa de ser "ignore"', () => {
    expect(SYSTEM).not.toContain('perguntas sobre a agenda');
  });

  test('descreve query com todos os assuntos e períodos', () => {
    const { QUERY_SUBJECTS, QUERY_RANGES } = require('../../../../src/services/bot/actionTypes');
    for (const s of QUERY_SUBJECTS) expect(SYSTEM).toContain(`"${s}"`);
    for (const r of QUERY_RANGES) expect(SYSTEM).toContain(`"${r}"`);
  });

  test('pergunta de um para o outro continua "ignore"', () => {
    expect(SYSTEM).toMatch(/pergunta de uma pessoa para a outra/i);
  });
});
