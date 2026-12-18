// Tabela de preços das IAs, com a data da consulta. Usada pelo placar das
// frases de teste (evals/) e, depois, pela estimativa de gasto da aba "Uso da
// IA" (cerebro-do-robo). Preço em dólar por milhão de tokens.
//
// Conferir na página de preços de cada fornecedor no dia da avaliação e
// atualizar `checkedAt`.
module.exports = {
  checkedAt: '2026-12-18',
  // Cotação usada para mostrar em reais. A confirmar no dia da avaliação.
  usdToBrl: 5.5,
  models: [
    // https://platform.claude.com/docs/en/about-claude/pricing (tabela de 2026-11-03)
    { match: 'claude-haiku-4-5', provider: 'claude', inputPerMTok: 1.0, outputPerMTok: 5.0, confirmed: true },
    // Gemini no plano pago, preços de agregadores (a confirmar na página do
    // Google). No plano gratuito o custo é zero, mas as mensagens podem ser
    // usadas para treino (ponto a confirmar). A ordem importa: o primeiro
    // `match` que for começo do nome do modelo vale.
    { match: 'gemini-3.1-flash-lite', provider: 'gemini', inputPerMTok: 0.25, outputPerMTok: 1.5, confirmed: false },
    { match: 'gemini-3.5-flash-lite', provider: 'gemini', inputPerMTok: 0.3, outputPerMTok: 2.5, confirmed: false },
    { match: 'gemini-3.8-flash', provider: 'gemini', inputPerMTok: 0.75, outputPerMTok: 3.75, confirmed: false },
    { match: 'gemini', provider: 'gemini', inputPerMTok: 0.3, outputPerMTok: 2.5, confirmed: false },
  ],
};
