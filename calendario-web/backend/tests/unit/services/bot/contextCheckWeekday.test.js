// O dia da semana de hoje dito sozinho ("cardiologista quinta 15h", numa
// quinta): é hoje se a hora ainda não passou (ou sem hora); se já passou, é o
// da semana que vem. Decisão do dono, 19/12/2026 (frase 53).
const { checkAgainstContext } = require('../../../../src/services/bot/contextCheck');

const context = {
  now: '2026-12-17T10:00', // quinta-feira
  sender: 'maria',
  couple: [{ id: 'victor' }, { id: 'maria' }],
};

function event(date, time = '15:00') {
  return { actions: [{ type: 'createEvent', title: 'Cardiologista', date, time }] };
}

test('quinta dita numa quinta, hora ainda à frente: a IA pôs na semana que vem, fica hoje', () => {
  const out = checkAgainstContext(event('2026-12-24'), context, 'cardiologista quinta 15h');
  expect(out.actions[0].date).toBe('2026-12-17');
});

test('sem hora: hoje', () => {
  const out = checkAgainstContext(event('2026-12-24', ''), context, 'churrasco quinta');
  expect(out.actions[0].date).toBe('2026-12-17');
});

test('hora que já passou: a IA pôs hoje, vai para a semana que vem', () => {
  const out = checkAgainstContext(event('2026-12-17', '08:00'), context, 'dentista quinta 8h');
  expect(out.actions[0].date).toBe('2026-12-24');
});

test('"quinta que vem" e "próxima quinta" não mudam', () => {
  expect(checkAgainstContext(event('2026-12-24'), context, 'cardiologista quinta que vem 15h').actions[0].date).toBe('2026-12-24');
  expect(checkAgainstContext(event('2026-12-24'), context, 'cardiologista próxima quinta 15h').actions[0].date).toBe('2026-12-24');
});

test('outro dia da semana ou data longe não mudam', () => {
  expect(checkAgainstContext(event('2026-12-18'), context, 'cardiologista sexta 15h').actions[0].date).toBe('2026-12-18');
  expect(checkAgainstContext(event('2026-12-31'), context, 'cardiologista quinta 15h').actions[0].date).toBe('2026-12-31');
});

test('dois dias da semana na mesma mensagem: não mexe', () => {
  const out = checkAgainstContext(event('2026-12-24'), context, 'quinta ou sexta 15h cardiologista');
  expect(out.actions[0].date).toBe('2026-12-24');
});

test('vale para tarefa com dia', () => {
  const result = { actions: [{ type: 'createTask', title: 'Buscar encomenda', taskKind: 'unica', date: '2026-12-24' }] };
  expect(checkAgainstContext(result, context, 'buscar encomenda quinta').actions[0].date).toBe('2026-12-17');
});
