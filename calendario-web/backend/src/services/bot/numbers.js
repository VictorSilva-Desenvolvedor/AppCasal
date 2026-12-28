// "Os números saem sempre das ferramentas" (robo-autonomo): confere se cada
// número da resposta escrita pela IA aparece nos dados que ela viu (contexto,
// conversa, mensagem e resultados das consultas). Função pura.
//
// Só contam números que podem ser valor: com casas decimais ou maiores que 31
// (dias, horas e meses pequenos passam). "2.450,00", "2450", "2,450.00" e
// "R$ 2.450" valem todos 2450.
const TOKEN = /\d[\d.,]*\d|\d/g;

function candidates(token) {
  const out = new Set();
  const plain = Number(token.replace(/[.,]/g, ''));
  if (Number.isFinite(plain)) out.add(plain);
  // Jeito brasileiro: ponto de milhar e vírgula decimal.
  const br = Number(token.replace(/\./g, '').replace(',', '.'));
  if (Number.isFinite(br)) out.add(br);
  // Jeito americano: vírgula de milhar e ponto decimal.
  const us = Number(token.replace(/,/g, ''));
  if (Number.isFinite(us)) out.add(us);
  // "2,450,00" (como o casal escreve às vezes): o último grupo é centavos.
  const parts = token.split(/[.,]/);
  if (parts.length > 2 && parts[parts.length - 1].length === 2) {
    const v = Number(`${parts.slice(0, -1).join('')}.${parts[parts.length - 1]}`);
    if (Number.isFinite(v)) out.add(v);
  }
  return [...out].map((v) => Math.round(v * 100) / 100);
}

function numbersIn(text) {
  return String(text || '').match(TOKEN) || [];
}

function matters(token) {
  return /[.,]\d{1,2}$/.test(token) || candidates(token).some((v) => v > 31);
}

// Devolve os números da resposta que não aparecem em nenhuma fonte.
function unbackedNumbers(reply, sources) {
  const known = new Set();
  for (const source of sources) for (const token of numbersIn(source)) for (const v of candidates(token)) known.add(v);
  return numbersIn(reply).filter((token) => matters(token) && !candidates(token).some((v) => known.has(v)));
}

module.exports = { unbackedNumbers, candidates };
