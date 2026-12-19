// A assinatura dos fatos de um aviso (texto-por-ia): a linha da IA vale só
// enquanto os fatos forem os mesmos. Chaves em ordem, para a mesma coisa dar
// sempre a mesma assinatura.
function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    return `{${Object.keys(value).sort().map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(',')}}`;
  }
  return JSON.stringify(value === undefined ? null : value);
}

const signatureOf = (facts) => stableStringify(facts);

module.exports = { signatureOf };
