// O catálogo completo (catalogo-completo, UC4): todo tipo tem família, grupo
// de som válido, prioridade, validade e texto fixo; os tipos do plano existem
// com o grupo e a prioridade da tabela. As três variações de texto por tipo
// ficam para `texto-por-ia`.
const catalog = require('../../../../src/services/notify/catalog');
const { SOUND_GROUPS } = require('../../../../src/services/notify/soundGroups');

const { PRIORITY } = catalog;
const P = { P2: PRIORITY.money, P3: PRIORITY.bot, P4: PRIORITY.partner, P5: PRIORITY.routine, P6: PRIORITY.summary, P7: PRIORITY.leisure };

// Código -> [grupo de som, prioridade], como nas tabelas do plano.
const PLAN = {
  'B.marco': ['sistema', P.P5],
  'B.recorde': ['sistema', P.P5],
  'B.parcial': ['sistema', P.P5],
  'B.parcial-semana': ['sistema', P.P5],
  'B.desafio': ['sistema', P.P5],
  'B.recuperacao': ['sistema', P.P5],
  'C.semanal-parada': ['atencao', P.P5],
  'C.mensal-parada': ['atencao', P.P5],
  'C.unica-parada': ['sistema', P.P5],
  'D.conta-vespera': ['atencao', P.P2],
  'D.conta-hoje': ['atencao', P.P2],
  'D.conta-atrasada': ['atencao', P.P2],
  'D.contas-semana': ['sistema', P.P6],
  'D.contas-mes': ['sistema', P.P6],
  'D.manutencao-data': ['sistema', null],
  'D.manutencao-km': ['sistema', null],
  'D.odometro': ['sistema', P.P6],
  'D.meta-marco': ['sistema', P.P6],
  'D.reembolso-novo': ['casal', P.P4],
  'D.reembolso-quitado': ['casal', P.P4],
  'D.reembolso-parado': ['sistema', P.P6],
  'D.acerto': ['sistema', P.P6],
  'D.mes-aberto': ['sistema', P.P6],
  'D.pulso': ['sistema', P.P6],
  'E.parceiro-fez': ['casal', P.P4],
  'E.empurrao': ['casal', P.P4],
  'E.os-dois': ['casal', P.P4],
  'E.humor': ['casal', P.P4],
  'E.apoio': ['casal', P.P4],
  'E.reacao': ['casal', P.P4],
  'E.tarefa-para-voce': ['casal', P.P4],
  'E.apagou-da-sua-lista': ['casal', P.P4],
  'F.sugestao': ['sistema', P.P7],
  'F.falta-nota': ['sistema', P.P7],
  'F.notas-dos-dois': ['sistema', P.P7],
  'F.visto-sem-nota': ['sistema', P.P7],
  'F.em-andamento': ['sistema', P.P7],
  'G.pergunta': ['conversa', P.P3],
  'G.pergunta-vencendo': ['conversa', P.P3],
  'G.confira': ['conversa', P.P3],
  'G.confira-dia': ['conversa', P.P3],
  'G.como-esta': ['conversa', P.P5],
  'G.resposta': ['conversa', P.P3],
  'H.placar': ['sistema', P.P6],
  'H.previa': ['sistema', P.P6],
  'H.semanal': ['sistema', P.P6],
  'H.casal-semana': ['sistema', P.P6],
};

const LIGHT_LEVELS = ['facts', 'slow', 'extra'];

describe('todo tipo do catálogo (UC4)', () => {
  test.each(catalog.listTypes().map((t) => [t.code, t]))('%s tem família, grupo, prioridade, validade e texto', (code, def) => {
    expect(code.charAt(0)).toBe(def.family);
    expect(Object.keys(SOUND_GROUPS)).toContain(def.soundGroup);
    expect(Object.values(PRIORITY)).toContain(def.priority);
    expect(def.validityMs).toBeGreaterThan(0);
    expect(typeof def.build).toBe('function');
    if (def.light) {
      expect(LIGHT_LEVELS).toContain(def.light);
      expect(typeof def.lightPlan).toBe('function');
    }
  });
});

describe('os tipos do plano (UC4)', () => {
  test.each(Object.entries(PLAN))('%s existe com o grupo e a prioridade da tabela', (code, [group, priority]) => {
    const def = catalog.getType(code);
    expect(def).not.toBeNull();
    expect(def.soundGroup).toBe(group);
    if (priority !== null) expect(def.priority).toBe(priority);
  });

  test('o tipo provisório E.direto não existe mais', () => {
    expect(catalog.getType('E.direto')).toBeNull();
  });

  test('só a hora marcada toca dentro do silêncio', () => {
    const timed = catalog.listTypes().filter((t) => t.timed).map((t) => t.code);
    expect(timed.every((c) => c.startsWith('A.'))).toBe(true);
  });
});
