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
    // Gemini Flash no plano pago. A confirmar: o apelido "gemini-flash-latest"
    // muda de versão e o preço muda com ela. No plano gratuito o custo é zero,
    // mas as mensagens podem ser usadas para treino (ponto a confirmar).
    { match: 'gemini', provider: 'gemini', inputPerMTok: 0.3, outputPerMTok: 2.5, confirmed: false },
  ],
};
