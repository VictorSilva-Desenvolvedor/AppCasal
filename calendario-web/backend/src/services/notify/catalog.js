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
// - offSwitch (opcional): { field, offWhen } — a chave de Settings que desliga
//   o tipo (ex.: { field: 'habitRemindersMuted', offWhen: true })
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
//   chama o servidor. 'snooze' só sai enquanto a volta cabe no limite.
// - onAction: { done({ job, item, actor }), reply({ job, item, actor, text }) }
//   -> { message } (frase curta que o aparelho mostra). O 'snooze' é da rota.
// - snoozeUntil(job): até quando faz sentido adiar (sem isso, não adia).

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
  types.set(def.code, { timed: false, ...def, ...infoFor(def) });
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

function isMutedBy(def, settings) {
  if (!def.offSwitch || !settings) return false;
  return settings[def.offSwitch.field] === def.offSwitch.offWhen;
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
// no máximo três.
async function buttonsFor(def, job, item, now = new Date()) {
  if (!def.buttons) return [];
  const list = (await def.buttons(job, item, now)) || [];
  return list.filter((b) => b && (b.code !== 'snooze' || canSnooze(def, job, now))).slice(0, MAX_BUTTONS);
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
  defineType, getType, listTypes, removeType, isMutedBy };

// Os tipos de verdade, depois do module.exports: eles usam defineType.
require('./types');
