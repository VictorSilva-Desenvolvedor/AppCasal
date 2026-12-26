// acoes-completas: o formato aceita os campos novos (sim/não, horas e o fim da
// pausa), a conferência contra o contexto só aceita item do tipo certo e a
// conferência por código completa o que falta (a pausa vai até domingo).
const { parseResult, GEMINI_SCHEMA, JSON_SCHEMA } = require('../../../../src/services/bot/responseFormat');
const { checkAgainstContext } = require('../../../../src/services/bot/contextCheck');
const { validateAction } = require('../../../../src/services/bot/validate');

const context = {
  now: '2026-12-17T10:00',
  sender: 'victor',
  couple: [{ id: 'victor' }, { id: 'maria' }],
  habits: [{ id: 'H1' }],
  tasks: [{ id: 'T1' }],
  routines: [{ id: 'R1' }],
  vehicles: [{ id: 'V1', payments: [] }],
  watchlist: [{ id: 'W1' }],
  expenses: [{ id: 'G1' }],
  bills: [{ id: 'B1' }],
};

const refs = {
  sender: 'u-victor',
  people: { victor: 'u-victor', maria: 'u-maria' },
  items: {
    H1: { model: 'Habit', id: 'h1', name: 'Academia', habitType: 'individual', owner: 'u-victor', routineId: null },
    T1: { model: 'TaskItem', id: 't1', title: 'Louça', routineId: null },
    R1: { model: 'Routine', id: 'r1', name: 'Terapia' },
    V1: { model: 'Vehicle', id: 'v1', name: 'Moto', hasPending: false },
    W1: { model: 'WatchlistItem', id: 'w1', title: 'Duna' },
    G1: { model: 'FinanceEntry', id: 'g1', label: 'Mercado' },
  },
  categories: { mercado: 'cat1' },
  pending: {},
};
const today = '2026-12-17';

const check = (action) => validateAction({ confidence: 'high', ...action }, { refs, today });

describe('formato', () => {
  test('sim/não e horas do silêncio passam; texto no lugar de sim/não não', () => {
    const out = parseResult({
      decision: 'do',
      actions: [{ type: 'updateNoticeSettings', confidence: 'high', noticeFamily: 'habitos', enabled: false, quietStart: '23:00' }],
    });
    expect(out.actions[0]).toMatchObject({ enabled: false, quietStart: '23:00' });
    expect(() => parseResult({ decision: 'do', actions: [{ type: 'updateNoticeSettings', confidence: 'high', enabled: 'não' }] })).toThrow(/sim ou não/);
    expect(() => parseResult({ decision: 'do', actions: [{ type: 'updateNoticeSettings', confidence: 'high', quietStart: '23h' }] })).toThrow(/fora do formato/);
    expect(() => parseResult({ decision: 'do', actions: [{ type: 'pauseItem', confidence: 'high', itemId: 'H1', until: 'domingo' }] })).toThrow(/fora do formato/);
  });

  test('os dois fornecedores recebem os campos novos', () => {
    const gemini = GEMINI_SCHEMA.properties.actions.items.properties;
    expect(gemini.enabled.type).toBe('BOOLEAN');
    expect(gemini.colorTheme.enum).toContain('black-green');
    const claude = JSON_SCHEMA.properties.actions.items.properties;
    expect(claude.until).toEqual({ anyOf: [{ type: 'string' }, { type: 'null' }] });
  });
});

describe('conferência contra o contexto', () => {
  const ok = (action) => () => checkAgainstContext({ actions: [action] }, context);

  test('cada tipo só aceita o item do tipo certo', () => {
    expect(ok({ type: 'deleteTask', itemId: 'T1' })).not.toThrow();
    expect(ok({ type: 'deleteTask', itemId: 'H1' })).toThrow(/não existe no contexto/);
    expect(ok({ type: 'archiveHabit', itemId: 'H1' })).not.toThrow();
    expect(ok({ type: 'pauseItem', itemId: 'R1' })).not.toThrow();
    expect(ok({ type: 'pauseItem', itemId: 'V1' })).toThrow(/não existe no contexto/);
    expect(ok({ type: 'updateFinanceEntry', itemId: 'G1' })).not.toThrow();
    expect(ok({ type: 'updateFinanceEntry', itemId: 'B1' })).not.toThrow();
    expect(ok({ type: 'markWatched', itemId: 'W1' })).not.toThrow();
    expect(ok({ type: 'updateOdometer', itemId: 'V1' })).not.toThrow();
    expect(ok({ type: 'updateTask', itemId: 'T1', owner: 'fulano' })).toThrow(/não é do casal/);
  });
});

describe('conferência por código', () => {
  test('pausa sem fim vai até o domingo; sem começo, começa hoje', () => {
    const out = check({ type: 'pauseItem', itemId: 'H1' });
    expect(out.action).toMatchObject({ date: '2026-12-17', until: '2026-12-20' });
    expect(out.action.ids).toMatchObject({ itemId: 'h1', model: 'Habit' });
  });

  test('pausa no passado começa hoje; fim antes do começo é recusado', () => {
    expect(check({ type: 'pauseItem', itemId: 'T1', date: '2026-12-10', until: '2026-12-18' }).action.date).toBe('2026-12-17');
    expect(check({ type: 'pauseItem', itemId: 'T1', date: '2026-12-19', until: '2026-12-18' })).toMatchObject({ ok: false });
  });

  test('o veículo é o próprio item no km e na manutenção', () => {
    const out = check({ type: 'updateOdometer', itemId: 'V1', odometer: 32000 });
    expect(out.action.ids).toMatchObject({ itemId: 'v1', vehicleName: 'Moto' });
    expect(check({ type: 'updateOdometer', itemId: 'V1' })).toMatchObject({ ok: false });
    expect(check({ type: 'registerMaintenance', itemId: 'V1' })).toMatchObject({ ok: false });
    expect(check({ type: 'registerMaintenance', itemId: 'V1', title: 'Óleo', date: '2026-12-20' })).toMatchObject({ ok: false });
  });

  test('gasto: categoria pelo nome, quem pagou pela pessoa; sem nada para mudar é recusado', () => {
    const out = check({ type: 'updateFinanceEntry', itemId: 'G1', financeCategory: 'Mercado', paidBy: 'maria' });
    expect(out.action.ids).toMatchObject({ itemId: 'g1', categoryId: 'cat1', paidByUserId: 'u-maria' });
    expect(check({ type: 'updateFinanceEntry', itemId: 'G1', financeCategory: 'Viagem' })).toMatchObject({ ok: false });
    expect(check({ type: 'updateFinanceEntry', itemId: 'G1', amount: -3 })).toMatchObject({ ok: false });
  });

  test('tarefa e hábito sem nada para mudar são recusados; o dono novo é traduzido', () => {
    expect(check({ type: 'updateTask', itemId: 'T1' })).toMatchObject({ ok: false });
    expect(check({ type: 'updateTask', itemId: 'T1', owner: 'maria' }).action.ids.ownerUserId).toBe('u-maria');
    expect(check({ type: 'updateHabit', itemId: 'H1' })).toMatchObject({ ok: false });
    expect(check({ type: 'updateHabit', itemId: 'H1', daysOfWeek: [] })).toMatchObject({ ok: true });
  });

  test('configurações: família sem dizer liga ou desliga é recusada; aparência vazia também', () => {
    expect(check({ type: 'updateNoticeSettings', noticeFamily: 'habitos' })).toMatchObject({ ok: false });
    expect(check({ type: 'updateNoticeSettings', noticeLevel: 'medio' })).toMatchObject({ ok: true });
    expect(check({ type: 'updateAppearance' })).toMatchObject({ ok: false });
  });
});
