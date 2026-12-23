// Catálogo de tipos de aviso — a casca (costuras.md, "catalog").
//
// A fila (queue.js) não conhece nenhum item: ela pergunta ao tipo. Os tipos de
// verdade entram em avisos-essenciais e catalogo-completo; aqui existe só o
// contrato e o tipo de teste `G.teste`.
//
// O que todo tipo declara:
// - code: letra da família + ponto + nome (ex.: 'A.15min')
// - family: letra da família (A..H, costuras.md "Famílias de aviso")
// - soundGroup: grupo de som (soundGroups.js)
// - priority: um valor de PRIORITY (menor sai primeiro)
// - validityMs: por quanto tempo depois da hora de enviar o aviso ainda vale
//   (obrigatório: aviso que espera demais vence)
// - timed: true só para os de hora marcada (tocam dentro do silêncio)
// (Quem desliga um tipo é a pessoa, pela família, pelo tipo ou pelo nível:
// preferences.js. A antiga "chave que desliga" de cada tipo saiu.)
// - load(job) (opcional): relê o item; null = apagado
// - isDone(item, job) (opcional): o item já foi feito (por qualquer um dos dois)
// - basisOf(item, job) (opcional): a base usada para calcular a hora; se for
//   diferente da gravada no aviso, o aviso é cancelado
// - build(job, item, now): o texto com os dados de agora -> { title, body, link? }
// - planGraceMs (opcional): até quanto tempo depois da hora de enviar o aviso
//   ainda pode ser criado pelo planejamento (padrão: a validade inteira)
// - planDay({ user, dayKey, now }) (opcional): o que esta pessoa tem para o dia
//   -> lista de parâmetros de queue.schedule (sem team/user/type, que a fila põe)
// - level, label (opcionais; senão vêm de typeInfo.js): o nível mais leve em
//   que o tipo aparece e o nome dele na página Avisos (ajustes-de-avisos)
//
// Botões no aviso (botoes-no-aviso), todos opcionais:
// - buttons(job, item, now): até três { code, label } (use BUTTONS). Códigos
//   padrão: 'done', 'snooze', 'reply'; 'open' só abre o item no aparelho e não
//   chama o servidor. 'snooze' só sai enquanto a volta cabe no limite. Tipo
//   sem `buttons` sai com "Abrir" (decisão A de 22/12/2026: todo aviso tem
//   botão). Código novo é só declarar aqui e em onAction: o aparelho manda
//   qualquer código que não seja 'open' para a rota.
// - onAction: { done({ job, item, actor }), reply({ job, item, actor, text }) }
//   -> { message } (frase curta que o aparelho mostra). O 'snooze' é da rota.
//   A chave é o código do botão (ex.: 'humor-bem' do G.como-esta). Código
//   com o id do item (23/12/2026): 'done:<id>' e 'plus1:<id>' chamam
//   onAction.done / onAction.plus1 com `arg` = o id (parseAction). Use
//   itemButtons para a lista "✓ <nome>" + "Ver todas".
// - followUp (opcional): aviso de lista; marcado um item pelo botão, se
//   sobrou item, o aviso volta em silêncio só com o que falta (answer.js).
// - snoozeUntil(job): até quando faz sentido adiar (sem isso, não adia).
//
// Segunda linha escrita pela IA (texto-por-ia). Todo tipo tem `ai`: null (só
// texto fixo; o padrão) ou:
// - facts(job, item): os fatos que a IA pode usar, num objeto simples (nomes,
//   números, horas). null = agora não (ex.: lista com vários itens). A linha
//   aprovada vale só enquanto estes fatos forem os mesmos.
// - sensitive(item, facts) (opcional): momento delicado; nunca em tom brincalhão
// - compose(line, item, job) (opcional): monta a segunda linha a partir da
//   linha aprovada (ex.: o humor acrescenta o motivo, que não vai para a IA)
// - immediate (opcional): o aviso nasce de alguém agir e sai em minutos; a
//   linha é pedida assim que ele entra na fila
// O título é sempre do código e traz o fato principal; a reserva é o `body`
// do build, em três variações que mudam por dia (wording.rotate).

// Ordem quando dois caem juntos (roadmap): hora marcada, dinheiro vencendo,
// robô, parceiro, hábito e tarefa, resumo, lazer. O teste fica por último.
const PRIORITY = {
  timed: 10,
  money: 20,
  bot: 30,
  partner: 40,
  routine: 50,
  summary: 60,
  leisure: 70,
  test: 90,
};

// Botões padrão. O rótulo é o que aparece no aviso.
const BUTTONS = {
  done: { code: 'done', label: 'Feito' },
  snooze: { code: 'snooze', label: 'Adiar 1h' },
  reply: { code: 'reply', label: 'Responder' },
  open: { code: 'open', label: 'Abrir' },
};
const MAX_BUTTONS = 3;
// "Ver todas": abre o link do aviso (a folha marcável), sem passar pelo servidor.
const SEE_ALL = { code: 'open', label: 'Ver todas' };
const LABEL_MAX = 16;
const SNOOZE_MS = 60 * 60 * 1000;
const MAX_SNOOZES = 3;

const { infoFor } = require('./typeInfo');

const REQUIRED = ['code', 'family', 'soundGroup', 'priority', 'validityMs', 'build'];

const types = new Map();

function defineType(def) {
  for (const field of REQUIRED) {
    if (def[field] === undefined || def[field] === null) {
      throw new Error(`Tipo de aviso ${def.code || '?'} sem "${field}"`);
    }
  }
  if (!/^[A-H]\.[a-z0-9-]+$/.test(def.code)) throw new Error(`Código de tipo inválido: ${def.code}`);
  if (def.ai && typeof def.ai.facts !== 'function') throw new Error(`Tipo de aviso ${def.code} aceita IA sem dizer os fatos`);
  types.set(def.code, { timed: false, ...def, ai: def.ai || null, ...infoFor(def) });
  return types.get(def.code);
}

function getType(code) {
  return types.get(code) || null;
}

function listTypes() {
  return [...types.values()];
}

// Só para os testes: tira um tipo registrado por eles.
function removeType(code) {
  types.delete(code);
}

// "Adiar 1h" cabe? Até três adiamentos por aviso, e a volta não passa do
// limite do tipo. O silêncio da noite quem confere é a rota (precisa das
// preferências da pessoa).
function canSnooze(def, job, now = new Date()) {
  if (!def.snoozeUntil) return false;
  if ((job.snoozeCount || 0) >= MAX_SNOOZES) return false;
  const limit = def.snoozeUntil(job);
  return Boolean(limit) && now.getTime() + SNOOZE_MS < new Date(limit).getTime();
}

// Os botões deste aviso agora: os do tipo, sem o "Adiar" que não cabe mais,
// no máximo três. Sem botões declarados, "Abrir".
async function buttonsFor(def, job, item, now = new Date()) {
  if (!def.buttons) return [BUTTONS.open];
  const list = (await def.buttons(job, item, now)) || [];
  return list.filter((b) => b && (b.code !== 'snooze' || canSnooze(def, job, now))).slice(0, MAX_BUTTONS);
}

// 'done:<id>' -> { name: 'done', arg: '<id>' }; 'snooze' -> { name: 'snooze', arg: null }.
function parseAction(code) {
  const text = String(code || '');
  const at = text.indexOf(':');
  return at < 0 ? { name: text, arg: null } : { name: text.slice(0, at), arg: text.slice(at + 1) };
}

// "✓ Lavar louça", cortado para caber no botão do Android.
function tickLabel(title) {
  const clean = String(title || '').replace(/\s+/g, ' ').trim();
  const room = LABEL_MAX - 2;
  return `✓ ${clean.length > room ? `${clean.slice(0, room - 1).trimEnd()}…` : clean}`;
}

// Botões de um aviso de lista (botoes-no-aviso, 23/12/2026). `items`: os que
// marcam com um toque, [{ id, title }]; `total`: quantos a lista tem (com os
// que não marcam por aqui); `snooze`: o "Adiar 1h" cabe.
// - nenhum: "Abrir"
// - um, e só ele na lista: "Feito" + "Adiar 1h" (ou "Abrir")
// - dois, e só eles: "✓ A" + "✓ B" + "Adiar 1h" (ou "Ver todas")
// - o resto: os dois primeiros (ou o único) e "Ver todas"
function itemButtons(items, { total = items.length, snooze = false } = {}) {
  if (!items.length) return [BUTTONS.open];
  const done = (i, label) => ({ code: `done:${i.id}`, label: label || tickLabel(i.title) });
  if (items.length === 1 && total === 1) return [done(items[0], 'Feito'), snooze ? BUTTONS.snooze : BUTTONS.open];
  const ticks = items.slice(0, 2).map((i) => done(i));
  if (items.length === 2 && total === 2) return [...ticks, snooze ? BUTTONS.snooze : SEE_ALL];
  return [...ticks, SEE_ALL];
}

// Tipo de teste: o botão "aviso de teste em 1 minuto" de Configurações. Prova
// o caminho inteiro (fila, relógio, entrega). Vale poucos minutos: se cair no
// silêncio, vence em vez de sair de madrugada.
defineType({
  code: 'G.teste',
  family: 'G',
  soundGroup: 'atencao',
  priority: PRIORITY.test,
  validityMs: 10 * 60 * 1000,
  timed: false,
  build: () => ({
    title: 'Aviso de teste',
    body: 'Chegou pela fila de avisos. Está tudo funcionando!',
    link: '/app/configuracoes',
  }),
});

module.exports = {
  PRIORITY,
  BUTTONS,
  MAX_BUTTONS,
  SNOOZE_MS,
  MAX_SNOOZES,
  canSnooze,
  buttonsFor,
  parseAction,
  itemButtons,
  tickLabel,
  SEE_ALL,
  defineType, getType, listTypes, removeType };

// Os tipos de verdade, depois do module.exports: eles usam defineType.
require('./types');
