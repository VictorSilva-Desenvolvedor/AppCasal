// Regras puras da lista marcável (consultas-do-robo e botoes-no-aviso,
// 23/12/2026). A resposta do robô a "quais minhas tarefas?" e a folha do
// "Ver todas" do aviso usam as mesmas.

// O texto da fala do robô sem as listas que viram caixinhas: cada resposta
// de consulta com lista dá lugar ao título dela (que o componente mostra).
export function replyWithoutLists(reply, checklists = []) {
  let text = String(reply || '');
  for (const list of checklists) {
    if (list?.text) text = text.replace(list.text, '');
  }
  return text.replace(/\n{3,}/g, '\n\n').trim();
}

// Pode marcar por aqui? O item precisa ser de um toque; o hábito, de quem
// está usando (marcar o do par marcaria a parte de quem toca).
export function canMarkItem(item, list, me) {
  if (!item?.checkable) return false;
  if (item.kind === 'habit') return String(list?.personId || '') === String(me || '');
  return true;
}

// "2 de 5 feitas" (tarefas) ou "2 de 5 feitos" (hábitos).
export function doneCount(list) {
  const items = list?.items || [];
  const done = items.filter((i) => i.done).length;
  const word = list?.list === 'habits' ? 'feitos' : 'feitas';
  return `${done} de ${items.length} ${word}`;
}

// A marca do endereço que abre a folha (aviso com tarefas): `?marcar=tarefas`,
// `?marcar=tarefas-manha` ou `?marcar=habitos`. Sem marca válida: null.
export const MARK_PARAM = 'marcar';
const PERIODS = ['manha', 'tarde', 'noite'];

export function listFromSearch(search = '') {
  const raw = new URLSearchParams(search).get(MARK_PARAM);
  if (!raw) return null;
  if (raw === 'habitos') return { lista: 'habitos' };
  if (raw === 'tarefas') return { lista: 'tarefas' };
  const [lista, periodo] = raw.split('-');
  if (lista === 'tarefas' && PERIODS.includes(periodo)) return { lista, periodo };
  return null;
}
