// Endereço do item no aviso (costuras.md, "Endereço do item"): a tela +
// `?item=<id>` e, para compromisso, `&dia=<AAAA-MM-DD>` (o dia da ocorrência,
// que é o que importa quando o compromisso repete). O app lê esse endereço em
// frontend/src/lib/itemLink.js para abrir e destacar o item.
const SCREENS = {
  event: '/app/calendario',
  habit: '/app/habitos',
  task: '/app/tarefas',
};

function itemLink(kind, id, day) {
  const screen = SCREENS[kind];
  if (!screen) throw new Error(`Tipo de item sem tela: ${kind}`);
  const params = new URLSearchParams({ item: String(id) });
  if (day) params.set('dia', day);
  return `${screen}?${params.toString()}`;
}

module.exports = { itemLink };
