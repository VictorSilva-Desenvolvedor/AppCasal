// Resumo da manhã e fechamento presos ao silêncio da pessoa (ajustes-de-avisos, UC9).
const { summaryTimesFor } = require('../../../../src/services/notify/timetable');

test('no padrão (22h às 4h30), 7h e 21h45', () => {
  expect(summaryTimesFor(null)).toEqual({ morning: '07:00', morningUntil: '11:00', night: '21:45', nightUntil: '23:30' });
});

test('silêncio até 8h empurra o resumo da manhã para 8h', () => {
  expect(summaryTimesFor({ quietStart: '22:00', quietEnd: '08:00' })).toMatchObject({ morning: '08:00', morningUntil: '11:00' });
});

test('silêncio a partir de 21h puxa o fechamento para 20h45, valendo até o silêncio', () => {
  expect(summaryTimesFor({ quietStart: '21:00', quietEnd: '04:30' })).toMatchObject({ night: '20:45', nightUntil: '21:00' });
});

test('silêncio desligado não mexe em nada', () => {
  expect(summaryTimesFor({ quietEnabled: false, quietStart: '21:00', quietEnd: '09:00' })).toMatchObject({ morning: '07:00', night: '21:45' });
});

test('silêncio que começa depois da meia-noite não puxa o fechamento', () => {
  expect(summaryTimesFor({ quietStart: '00:30', quietEnd: '06:00' })).toMatchObject({ night: '21:45', nightUntil: '23:30' });
});

test('silêncio que acaba tarde ainda deixa uma hora para o resumo', () => {
  expect(summaryTimesFor({ quietStart: '23:00', quietEnd: '11:30' })).toMatchObject({ morning: '11:30', morningUntil: '12:30' });
});
