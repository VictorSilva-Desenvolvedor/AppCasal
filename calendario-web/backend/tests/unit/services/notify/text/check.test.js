// O conferente da segunda linha (texto-por-ia, UC3): a linha só pode repetir
// os fatos do aviso. Número, hora, quantidade, dia ou nome de fora descarta.
const { checkLine, allowedFrom } = require('../../../../../src/services/notify/text/check');

// "Academia às 18h, agora": a Maria já fez, sequência de 12 dias.
const allowed = allowedFrom({
  title: 'Hora de Academia',
  facts: { habit: 'Academia', streak: 12, unit: 'dias', partner: 'Maria', partnerDone: true },
  people: ['Victor', 'Maria'],
});
// Tudo o que é do casal: pessoas, hábitos, compromissos e tarefas.
const knownNames = ['Victor', 'Maria', 'Academia', 'Leitura', 'Dentista', 'Lavar louça'];
const check = (line) => checkLine(line, { allowed, knownNames });

describe('aceita', () => {
  test.each([
    'A Maria já foi. Falta você.',
    'Doze dias seguidos: não deixa cair hoje.',
    '12 dias seguidos. Bora manter.',
    'A Maria já fez a parte dela. Vai lá 💪',
    'Hoje é dia de Academia, Victor.',
  ])('%s', (line) => {
    expect(check(line)).toEqual({ ok: true });
  });
});

describe('descarta', () => {
  test.each([
    ['número fora dos fatos', 'Já são 13 dias seguidos!', 'number'],
    ['hora em algarismo', 'Vai às 19h, depois do jantar.', 'number'],
    ['hora por extenso', 'Vai às oito da noite.', 'quantity'],
    ['meio-dia', 'Melhor antes do meio-dia.', 'hour'],
    ['quantidade por extenso', 'Faltam três dias para o recorde.', 'quantity'],
    ['uma dúzia', 'Já passou de uma dúzia de dias.', 'quantity'],
    ['dia: amanhã', 'Amanhã você descansa.', 'day'],
    ['dia: sexta', 'Até sexta dá para manter.', 'day'],
    ['dia: ontem', 'Ontem você foi, hoje também.', 'day'],
    ['nome de item de fora', 'Depois da Leitura, Academia.', 'name'],
    ['nome com espaço', 'Depois de lavar louça, Academia.', 'name'],
    ['linha longa', `A Maria já foi. ${'Falta você fechar a dupla hoje. '.repeat(3)}`, 'long'],
    ['dois emojis', 'Bora 💪🔥', 'emoji'],
    ['pergunta', 'Vai deixar a Maria ganhar sozinha?', 'question'],
    ['vazia', '   ', 'empty'],
  ])('%s', (_, line, reason) => {
    expect(check(line)).toEqual({ ok: false, reason });
  });
});

test('o fato de dia no aviso libera o dia', () => {
  const eve = allowedFrom({
    title: 'Amanhã: Dentista às 15h',
    facts: { item: 'Dentista', time: '15h', day: 'amanhã', weekday: 'sexta' },
    people: ['Victor', 'Maria'],
  });
  expect(checkLine('Sexta tem Dentista às 15h. Já separa os documentos.', { allowed: eve, knownNames })).toEqual({ ok: true });
  expect(checkLine('Sábado tem Dentista.', { allowed: eve, knownNames })).toEqual({ ok: false, reason: 'day' });
  expect(checkLine('Dentista às 16h amanhã.', { allowed: eve, knownNames })).toEqual({ ok: false, reason: 'number' });
});

test('acento e maiúscula não enganam o conferente', () => {
  expect(check('AMANHA você descansa.')).toEqual({ ok: false, reason: 'day' });
  expect(check('Já são TREZE dias.')).toEqual({ ok: false, reason: 'quantity' });
});
