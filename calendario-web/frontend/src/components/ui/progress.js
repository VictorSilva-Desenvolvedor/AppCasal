// A conta da barra de quantidade ("3/8 copos"): quanto da meta já foi, o
// texto curto à vista e o texto lido pelo leitor de tela. Passar da meta
// enche a barra, mas o número continua o real.
export function progressInfo({ value, max, unit = '' }) {
  const v = Number.isFinite(Number(value)) ? Number(value) : 0;
  const m = Number(max) > 0 ? Number(max) : null;
  const suffix = unit ? ` ${unit}` : '';
  const percent = m ? Math.min(100, Math.round((v / m) * 1000) / 10) : 0;
  return {
    value: v,
    max: m,
    percent,
    text: `${v}/${m ?? '?'}${suffix}`,
    valueText: m ? `${v} de ${m}${suffix}` : `${v}${suffix}`,
    complete: Boolean(m) && v >= m,
  };
}
