// Filtro de repetição (texto-por-ia). Função pura: compara a linha com as
// últimas linhas enviadas à pessoa. Recusa a que começa com as mesmas três
// palavras ou que tem mais de 60% das palavras iguais a alguma delas.
const { normalize } = require('./check');

const RECENT_LIMIT = 30;
const SAME_START_WORDS = 3;
const MAX_OVERLAP = 0.6;

const wordsOf = (line) => normalize(line).split(/[^a-z0-9]+/).filter(Boolean);

function isRepeat(line, recent = []) {
  const mine = wordsOf(line);
  if (mine.length === 0) return false;
  const start = mine.slice(0, SAME_START_WORDS).join(' ');
  const mineSet = new Set(mine);
  for (const other of recent.slice(-RECENT_LIMIT)) {
    const theirs = wordsOf(other);
    if (theirs.length === 0) continue;
    if (mine.length >= SAME_START_WORDS && theirs.slice(0, SAME_START_WORDS).join(' ') === start) return true;
    const theirSet = new Set(theirs);
    const shared = [...mineSet].filter((w) => theirSet.has(w)).length;
    if (shared / Math.max(mineSet.size, theirSet.size) > MAX_OVERLAP) return true;
  }
  return false;
}

// A primeira opção que não repete. `skipped`: quantas foram recusadas.
function pickFresh(options, recent) {
  let skipped = 0;
  for (const line of options) {
    if (!isRepeat(line, recent)) return { line, skipped };
    skipped += 1;
  }
  return { line: null, skipped };
}

module.exports = { isRepeat, pickFresh, RECENT_LIMIT };
