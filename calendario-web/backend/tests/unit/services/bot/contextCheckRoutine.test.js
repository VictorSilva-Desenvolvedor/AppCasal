// A conferência contra o contexto aceita as ações da rotina (habito-tarefa).
const { checkAgainstContext } = require('../../../../src/services/bot/contextCheck');

const context = {
  now: '2026-12-17T10:00',
  sender: 'victor',
  couple: [{ id: 'victor' }, { id: 'maria' }],
  habits: [{ id: 'H1', routine: 'R1' }],
  routines: [{ id: 'R1' }],
};

test('rotina "dos dois" passa com owner "casal"', () => {
  const result = { actions: [{ type: 'createRoutine', title: 'Academia', daysOfWeek: [1], time: '07:00', owner: 'casal' }] };
  expect(checkAgainstContext(result, context)).toBe(result);
});

test('pular semana só de rotina que está no contexto', () => {
  expect(() => checkAgainstContext({ actions: [{ type: 'skipRoutineWeek', itemId: 'R1' }] }, context)).not.toThrow();
  expect(() => checkAgainstContext({ actions: [{ type: 'skipRoutineWeek', itemId: 'R9' }] }, context)).toThrow(/não existe no contexto/);
});
