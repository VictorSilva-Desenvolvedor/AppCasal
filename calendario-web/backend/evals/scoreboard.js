// Placar: junta as notas de cada rodada (evals/scorer.js) por fornecedor e
// calcula acerto, constância, preço e demora; aplica a regra de escolha e
// escreve o placar em markdown. Funções puras.

const MIN_FULL_OK_RATE = 0.85;
const MIN_FULL_OK_LEAD = 2;
const MIN_COST_GAP_BRL = 5;
const DAYS_PER_MONTH = 30;

function priceFor(model, prices) {
  return prices.models.find((p) => String(model || '').startsWith(p.match)) || null;
}

function costUsd(usage, price) {
  if (!usage || !price) return 0;
  return ((usage.inputTokens || 0) * price.inputPerMTok + (usage.outputTokens || 0) * price.outputPerMTok) / 1e6;
}

function median(values) {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

// Posto mais próximo: o menor valor que pelo menos p% das chamadas não passam.
function percentile(values, p) {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const rank = Math.ceil((p / 100) * s.length);
  return s[Math.max(0, rank - 1)];
}

// Maioria das rodadas: 2 de 3, 2 de 2, 1 de 1.
function majority(rounds) {
  return Math.floor(rounds / 2) + 1;
}

function countPhrases(perPhrase, ns) {
  const out = { phrases: 0, fullOk: 0, decisionOk: 0, grave: 0 };
  for (const n of ns) {
    const p = perPhrase[n];
    if (!p) continue;
    out.phrases += 1;
    const need = majority(p.rounds);
    if (p.fullOk >= need) out.fullOk += 1;
    if (p.decisionOk >= need) out.decisionOk += 1;
    if (p.grave >= need) out.grave += 1;
  }
  return out;
}

// `runs`: [{ provider, model, n, round, ms, usage, signature, timedOut?, score }]
// de um fornecedor só. `phrases`: as frases avaliadas (para o grupo).
function summarizeProvider(runs, phrases, prices, { messagesPerDay = 60 } = {}) {
  const perPhrase = {};
  for (const r of runs) {
    const p = (perPhrase[r.n] ||= { rounds: 0, fullOk: 0, decisionOk: 0, grave: 0, failed: 0, signatures: [] });
    p.rounds += 1;
    if (r.score.fullOk) p.fullOk += 1;
    if (r.score.decisionOk) p.decisionOk += 1;
    if (r.score.grave) p.grave += 1;
    if (r.score.failed) p.failed += 1;
    p.signatures.push(r.signature ?? null);
  }

  const ns = phrases.map((p) => p.n).filter((n) => perPhrase[n]);
  const groups = {};
  for (const g of ['A', 'P']) groups[g] = countPhrases(perPhrase, phrases.filter((p) => p.group === g).map((p) => p.n));

  const answered = runs.filter((r) => !r.score.failed);
  const withUsage = runs.filter((r) => r.usage && r.usage.inputTokens != null);
  const costs = withUsage.map((r) => costUsd(r.usage, priceFor(r.model, prices)));
  const costPerMessageUsd = costs.length ? costs.reduce((a, b) => a + b, 0) / costs.length : 0;
  const durations = answered.map((r) => r.ms).filter((ms) => typeof ms === 'number');

  return {
    provider: runs[0]?.provider || null,
    models: [...new Set(runs.map((r) => r.model).filter(Boolean))],
    perPhrase,
    all: countPhrases(perPhrase, ns),
    groups,
    gravePhrases: ns.filter((n) => perPhrase[n].grave >= majority(perPhrase[n].rounds)),
    // robo-no-grupo: frases em que o robô devia ficar quieto e não ficou.
    spokeWhenQuiet: phrases
      .filter((p) => p.expect?.decision === 'ignore' && perPhrase[p.n])
      .filter((p) => perPhrase[p.n].decisionOk < majority(perPhrase[p.n].rounds))
      .map((p) => p.n),
    consistent: ns.filter((n) => {
      const sigs = perPhrase[n].signatures;
      return sigs[0] !== null && sigs.every((s) => s === sigs[0]);
    }).length,
    calls: runs.length,
    failures: runs.filter((r) => r.score.failed).length,
    timeouts: runs.filter((r) => r.timedOut).length,
    inputTokensAvg: withUsage.length ? withUsage.reduce((a, r) => a + r.usage.inputTokens, 0) / withUsage.length : null,
    outputTokensAvg: withUsage.length ? withUsage.reduce((a, r) => a + (r.usage.outputTokens || 0), 0) / withUsage.length : null,
    costPerMessageUsd,
    costPerMonthBrl: costPerMessageUsd * messagesPerDay * DAYS_PER_MONTH * prices.usdToBrl,
    medianMs: median(durations),
    p90Ms: percentile(durations, 90),
  };
}

function passes(s) {
  return s.all.grave === 0 && s.all.phrases > 0 && s.all.fullOk / s.all.phrases >= MIN_FULL_OK_RATE;
}

// A regra de escolha do plano, na ordem.
function chooseProvider(summaries) {
  const provisional = summaries.length < 2;
  const staying = summaries.filter(passes);

  if (!staying.length) {
    return {
      winner: null,
      step: 2,
      provisional,
      reason: 'nenhum fornecedor passou do mínimo (sem erro grave e 85% de acerto total): ajustar as instruções com o grupo de ajuste e repetir',
    };
  }
  if (staying.length === 1) {
    const out = summaries.length > 1 ? 'o outro saiu da disputa' : 'só ele foi avaliado';
    return { winner: staying[0].provider, step: 1, provisional, reason: `único sem erro grave e com 85% ou mais de acerto total (${out})` };
  }

  const [a, b] = [...staying].sort((x, y) => y.all.fullOk - x.all.fullOk);
  if (a.all.fullOk - b.all.fullOk >= MIN_FULL_OK_LEAD) {
    return { winner: a.provider, step: 3, provisional, reason: `acertou ${a.all.fullOk - b.all.fullOk} frases a mais` };
  }
  const gap = Math.abs(a.costPerMonthBrl - b.costPerMonthBrl);
  if (gap > MIN_COST_GAP_BRL) {
    const cheaper = a.costPerMonthBrl < b.costPerMonthBrl ? a : b;
    return { winner: cheaper.provider, step: 4, provisional, reason: `empate no acerto; R$ ${gap.toFixed(2)} mais barato por mês` };
  }
  if (a.p90Ms !== b.p90Ms && a.p90Ms != null && b.p90Ms != null) {
    const faster = a.p90Ms < b.p90Ms ? a : b;
    return { winner: faster.provider, step: 5, provisional, reason: 'empate no acerto e no preço; menor p90' };
  }
  return { winner: 'gemini', step: 6, provisional, reason: 'empate em tudo; fica o Gemini, que já está configurado' };
}

function pct(part, total) {
  return total ? `${Math.round((100 * part) / total)}%` : '—';
}

function brl(v) {
  return `R$ ${v.toFixed(2).replace('.', ',')}`;
}

function usd(v) {
  return `US$ ${v.toFixed(6)}`;
}

function sec(ms) {
  return ms == null ? '—' : `${(ms / 1000).toFixed(2)} s`;
}

function groupRow(label, s, g) {
  return `| ${label} | ${s.provider} | ${g.fullOk}/${g.phrases} (${pct(g.fullOk, g.phrases)}) | ${g.decisionOk}/${g.phrases} | ${g.grave} |`;
}

function renderScoreboard({ date, rounds, prices, summaries, choice, phrases, notes = [] }) {
  const lines = [
    '# Placar das frases de teste',
    '',
    `Rodado em ${date}, ${rounds} rodada(s) por frase. Gerado por \`npm run eval:bot\` (calendario-web/backend).`,
    `Preços consultados em ${prices.checkedAt}; dólar a ${brl(prices.usdToBrl)}. Mês = 60 mensagens por dia, 30 dias.`,
    '',
    '## Resumo por fornecedor',
    '',
    '| Fornecedor | Modelo | Acerto total | Decisão certa | Erros graves | Constância | Preço por mensagem | Preço por mês | Mediana | p90 | Falhas | Estouros de tempo |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|',
  ];
  for (const s of summaries) {
    lines.push(
      `| ${s.provider} | ${s.models.join(', ')} | ${s.all.fullOk}/${s.all.phrases} (${pct(s.all.fullOk, s.all.phrases)}) | ${s.all.decisionOk}/${s.all.phrases} | ${s.all.grave} | ${s.consistent}/${s.all.phrases} | ${usd(s.costPerMessageUsd)} | ${brl(s.costPerMonthBrl)} | ${sec(s.medianMs)} | ${sec(s.p90Ms)} | ${s.failures}/${s.calls} | ${s.timeouts} |`
    );
  }

  lines.push('', '## Falou quando devia ficar quieto', '');
  for (const s of summaries) lines.push(`- ${s.provider}: ${s.spokeWhenQuiet.length ? `frases ${s.spokeWhenQuiet.join(', ')}` : 'nenhuma'}`);
  lines.push('', '## Grupo de ajuste e grupo de prova', '', '| Grupo | Fornecedor | Acerto total | Decisão certa | Erros graves |', '|---|---|---|---|---|');
  for (const s of summaries) lines.push(groupRow('Grupo de ajuste (A)', s, s.groups.A));
  for (const s of summaries) lines.push(groupRow('Grupo de prova (P)', s, s.groups.P));

  lines.push('', '## Frase a frase', '', `| Nº | Grupo | Frase | ${summaries.map((s) => s.provider).join(' | ')} |`, `|---|---|---|${summaries.map(() => '---').join('|')}|`);
  for (const p of phrases) {
    const cells = summaries.map((s) => {
      const r = s.perPhrase[p.n];
      if (!r) return '—';
      const grave = r.grave ? ` (grave ${r.grave})` : '';
      const failed = r.failed ? ` (falhou ${r.failed})` : '';
      return `${r.fullOk}/${r.rounds}${grave}${failed}`;
    });
    const text = String(p.text || '').replace(/\n/g, ' / ').replace(/\|/g, '\\|');
    lines.push(`| ${p.n} | ${p.group} | ${text} | ${cells.join(' | ')} |`);
  }

  if (notes.length) lines.push('', '## Observações', '', ...notes.map((n) => `- ${n}`));

  lines.push('', '## Escolha', '');
  if (choice.winner) {
    lines.push(`Escolhido: ${choice.winner}${choice.provisional ? ' (provisório)' : ''}, pelo passo ${choice.step} da regra de escolha: ${choice.reason}.`);
  } else {
    lines.push(`Nenhum escolhido (passo ${choice.step}): ${choice.reason}.`);
  }
  return `${lines.join('\n')}\n`;
}

module.exports = {
  priceFor,
  costUsd,
  median,
  percentile,
  majority,
  summarizeProvider,
  chooseProvider,
  renderScoreboard,
  MIN_FULL_OK_RATE,
};
