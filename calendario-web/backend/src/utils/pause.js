// Pausa temporária de um hábito ou de uma tarefa (acoes-completas): "sem
// academia essa semana". A pausa é um trecho de dias, `from` e `to` em
// AAAA-MM-DD (dia de São Paulo), os dois inclusive. Pausar não é apagar: o
// item continua no banco e volta sozinho quando o trecho acaba, porque tudo
// aqui compara com o dia pedido, sem nenhum relógio para "despausar".
//
// Num dia pausado o item não aparece no Meu dia nem nas listas do dia, não
// gera aviso e não conta na sequência nem nos resumos.

function isPausedOn(doc, dayKey) {
  return (doc?.pauses || []).some((p) => p.from <= dayKey && dayKey <= p.to);
}

// O último dia da pausa que cobre `dayKey`, ou null.
function pausedUntil(doc, dayKey) {
  const covering = (doc?.pauses || []).filter((p) => p.from <= dayKey && dayKey <= p.to);
  if (!covering.length) return null;
  return covering.map((p) => p.to).sort().pop();
}

// Algum dia entre `from` e `to` (inclusive) está pausado?
function hasPauseBetween(doc, from, to) {
  return (doc?.pauses || []).some((p) => p.from <= to && from <= p.to);
}

// Filtro do banco: só o que não está pausado no dia. Documento sem `pauses`
// passa.
function notPausedOn(dayKey) {
  return { pauses: { $not: { $elemMatch: { from: { $lte: dayKey }, to: { $gte: dayKey } } } } };
}

module.exports = { isPausedOn, pausedUntil, hasPauseBetween, notPausedOn };
