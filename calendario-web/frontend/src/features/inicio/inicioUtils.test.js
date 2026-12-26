import { describe, expect, test } from 'vitest';
import {
  greeting,
  sourceLabel,
  buildStrip,
  mergeConversation,
  lastUndoable,
  tapAction,
  pollDelay,
  messageMark,
  usageSummary,
  onlyForFromChoice,
  choiceFromOnlyFor,
  robotAnimation,
  robotLabel,
  reviewRows,
  canUndoMessage,
  changesAppearance,
  previewMessages,
  periodAt,
  dayBands,
} from './inicioUtils.js';

const ME = 'victor';
const PAR = 'maria';

function today(overrides = {}) {
  return {
    day: '2026-12-18',
    me: ME,
    people: [
      { id: ME, name: 'Victor' },
      { id: PAR, name: 'Maria' },
    ],
    events: [],
    habits: [],
    tasks: [],
    review: { count: 0, items: [] },
    pending: null,
    ...overrides,
  };
}

const task = (o) => ({ id: o.title, kind: 'diaria', period: 'dia-todo', belongsTo: ME, completed: false, completedBy: null, ...o });
const habit = (o) => ({
  id: o.name,
  type: 'casal',
  goalType: 'binario',
  targetValue: null,
  owner: null,
  people: [
    { userId: ME, done: false, value: 0, checkinIds: [] },
    { userId: PAR, done: false, value: 0, checkinIds: [] },
  ],
  ...o,
});
const event = (o) => ({ id: o.title, day: '2026-12-18', time: '', onlyFor: null, ...o });

describe('UC6 — ordenar a faixa', () => {
  test('meus itens antes dos do par', () => {
    const strip = buildStrip(
      today({
        tasks: [task({ title: 'Lavar a louça', belongsTo: PAR }), task({ title: 'Levar o lixo' })],
        events: [event({ title: 'Festa da mãe', onlyFor: PAR }), event({ title: 'Dentista', time: '14:00' })],
      }),
      '10:00'
    );
    expect(strip.mine.map((i) => i.title)).toEqual(['Dentista', 'Levar o lixo']);
    expect(strip.partner.map((i) => i.title)).toEqual(['Festa da mãe', 'Lavar a louça']);
  });

  test('compromissos por hora, os de dia todo antes; depois hábitos e tarefas', () => {
    const strip = buildStrip(
      today({
        tasks: [task({ title: 'Levar o lixo' })],
        habits: [habit({ name: 'Academia' })],
        events: [event({ title: 'Ceia', time: '23:30' }), event({ title: 'Psicólogo', time: '09:00' }), event({ title: 'Aniversário' })],
      }),
      '08:00'
    );
    expect(strip.mine.map((i) => i.title)).toEqual(['Aniversário', 'Psicólogo', 'Ceia', 'Academia', 'Levar o lixo']);
  });

  test('feitos depois dos abertos; compromisso que passou fica esmaecido, mas não conta como feito', () => {
    const strip = buildStrip(
      today({
        tasks: [task({ title: 'Levar o lixo', completed: true, completedBy: PAR }), task({ title: 'Regar' })],
        habits: [habit({ name: 'Academia', people: [{ userId: ME, done: true, value: 0, checkinIds: ['c1'] }, { userId: PAR, done: true, value: 0, checkinIds: ['c2'] }] })],
        events: [event({ title: 'Dentista', time: '09:00' })],
      }),
      '10:00'
    );
    expect(strip.mine.map((i) => [i.title, i.done])).toEqual([
      ['Dentista', false],
      ['Regar', false],
      ['Academia', true],
      ['Levar o lixo', true],
    ]);
    expect(strip.mine[0].past).toBe(true);
    expect(strip.mine.find((i) => i.title === 'Levar o lixo').doneBy).toEqual([PAR]);
    expect(strip.mine.find((i) => i.title === 'Academia').doneBy).toEqual([ME, PAR]);
  });

  test('resumo "feitos de tantos" conta só tarefas e hábitos meus', () => {
    const strip = buildStrip(
      today({
        tasks: [task({ title: 'A', completed: true }), task({ title: 'B' }), task({ title: 'C', belongsTo: PAR, completed: true })],
        habits: [habit({ name: 'Academia' })],
        events: [event({ title: 'Dentista', time: '09:00' })],
      }),
      '10:00'
    );
    expect(strip.summary).toEqual({ done: 1, total: 3 });
  });

  test('hábito individual do par fica na parte dele; o meu na minha', () => {
    const strip = buildStrip(
      today({
        habits: [
          habit({ name: 'Água', type: 'individual', owner: PAR, people: [{ userId: PAR, done: false, value: 0, checkinIds: [] }] }),
          habit({ name: 'Ler', type: 'individual', owner: ME, people: [{ userId: ME, done: false, value: 0, checkinIds: [] }] }),
        ],
      }),
      '10:00'
    );
    expect(strip.mine.map((i) => i.title)).toEqual(['Ler']);
    expect(strip.partner.map((i) => i.title)).toEqual(['Água']);
  });

  test('sem nada no dia: listas vazias e resumo zerado', () => {
    expect(buildStrip(today(), '10:00')).toEqual({ mine: [], partner: [], summary: { done: 0, total: 0 } });
  });
});

describe('UC7 — juntar a conversa', () => {
  const server = (o) => ({ id: o.clientId, role: 'person', clientId: null, author: { id: ME }, outcome: 'done', createdAt: '2026-12-18T12:00:00Z', ...o });
  const local = (o) => ({ clientId: o.clientId, text: 'x', authorId: ME, status: 'sending', createdAt: '2026-12-18T12:05:00Z', ...o });

  test('fala em envio aparece uma vez só quando o servidor a devolve', () => {
    const list = mergeConversation([server({ clientId: 'a' })], [local({ clientId: 'a' })]);
    expect(list).toHaveLength(1);
    expect(list[0].id).toBe('a');
    expect(list[0].local).toBeUndefined();
  });

  test('fala em envio ainda não devolvida aparece como "enviando"', () => {
    const list = mergeConversation([server({ clientId: 'a' })], [local({ clientId: 'b' })]);
    expect(list.map((m) => [m.clientId, m.local && m.status])).toEqual([
      ['a', undefined],
      ['b', 'sending'],
    ]);
  });

  test('fala que falhou continua na lista com "tentar de novo"', () => {
    const list = mergeConversation([], [local({ clientId: 'b', status: 'failed' })]);
    expect(list[0]).toMatchObject({ clientId: 'b', local: true, status: 'failed' });
    expect(messageMark(list[0])).toBe('retry');
  });

  test('ordem por horário', () => {
    const list = mergeConversation(
      [server({ clientId: 'c', createdAt: '2026-12-18T12:10:00Z' }), server({ clientId: 'a', createdAt: '2026-12-18T12:00:00Z' })],
      [local({ clientId: 'b', createdAt: '2026-12-18T12:05:00Z' })]
    );
    expect(list.map((m) => m.clientId)).toEqual(['a', 'b', 'c']);
  });
});

describe('UC8 — última fala desfazível', () => {
  const msg = (o) => ({
    id: o.id,
    role: 'person',
    author: { id: ME },
    outcome: 'done',
    undoneAt: null,
    actions: [{ id: `${o.id}-a`, undoneAt: null }],
    ...o,
  });

  test('a mais recente de quem está usando, com ação ainda não desfeita', () => {
    const list = [msg({ id: '1' }), msg({ id: '2' }), msg({ id: '3', author: { id: PAR } })];
    expect(lastUndoable(list, ME).id).toBe('2');
  });

  test('pula a já desfeita, a sem ação e a fala do robô', () => {
    const list = [
      msg({ id: '1' }),
      msg({ id: '2', undoneAt: '2026-12-18T12:00:00Z' }),
      msg({ id: '3', actions: [] }),
      msg({ id: '4', role: 'bot', author: null }),
      msg({ id: '5', actions: [{ id: 'x', undoneAt: '2026-12-18T12:00:00Z' }] }),
    ];
    expect(lastUndoable(list, ME).id).toBe('1');
  });

  test('nenhuma quando não há', () => {
    expect(lastUndoable([], ME)).toBeNull();
    expect(lastUndoable([msg({ id: '1', author: { id: PAR } })], ME)).toBeNull();
  });
});

describe('UC9 — o que um toque faz', () => {
  const strip = (o) => buildStrip(today(o), '10:00');

  test('tarefa inverte, minha ou do par', () => {
    const s = strip({ tasks: [task({ title: 'A' }), task({ title: 'B', belongsTo: PAR })] });
    expect(tapAction(s.mine[0], ME)).toEqual({ type: 'toggleTask', id: 'A' });
    expect(tapAction(s.partner[0], ME)).toEqual({ type: 'toggleTask', id: 'B' });
  });

  test('hábito de sim ou não cria o registro, ou apaga o meu', () => {
    const open = strip({ habits: [habit({ name: 'Academia' })] }).mine[0];
    expect(tapAction(open, ME)).toEqual({ type: 'checkin', habitId: 'Academia' });
    const done = strip({
      habits: [habit({ name: 'Academia', people: [{ userId: ME, done: true, value: 0, checkinIds: ['c1'] }, { userId: PAR, done: false, value: 0, checkinIds: [] }] })],
    }).mine[0];
    expect(tapAction(done, ME)).toEqual({ type: 'uncheck', checkinId: 'c1' });
  });

  test('hábito de quantidade pede o formulário', () => {
    const item = strip({ habits: [habit({ name: 'Água', goalType: 'quantitativo', targetValue: 8 })] }).mine[0];
    expect(tapAction(item, ME)).toEqual({ type: 'quantityForm', habitId: 'Água' });
  });

  test('colaborativo leva para Hábitos; Sincronizado (o antigo alternado) marca com um toque; individual do par só se vê', () => {
    const s = strip({
      habits: [
        habit({ name: 'Faxina', type: 'colaborativo' }),
        habit({ name: 'Lixo', type: 'casal' }),
        habit({ name: 'Água', type: 'individual', owner: PAR, people: [{ userId: PAR, done: false, value: 0, checkinIds: [] }] }),
      ],
    });
    expect(tapAction(s.mine.find((i) => i.title === 'Faxina'), ME)).toEqual({ type: 'openHabits' });
    expect(tapAction(s.mine.find((i) => i.title === 'Lixo'), ME)).toEqual({ type: 'checkin', habitId: 'Lixo' });
    expect(tapAction(s.partner[0], ME)).toEqual({ type: 'none' });
  });

  test('compromisso abre o Calendário já na edição dele, no dia (calendario-enxuto)', () => {
    const item = strip({ events: [event({ title: 'Dentista', time: '14:00' })] }).mine[0];
    expect(tapAction(item, ME)).toEqual({ type: 'openCalendar', day: '2026-12-18', id: item.id });
  });
});

describe('UC10 — intervalo da consulta da conversa', () => {
  test('10 segundos com a tela visível', () => {
    expect(pollDelay({ visible: true })).toBe(10000);
  });
  test('parada com a tela escondida', () => {
    expect(pollDelay({ visible: false })).toBeNull();
  });
  test('imediata ao voltar', () => {
    expect(pollDelay({ visible: true, cameBack: true })).toBe(0);
  });
});

describe('UC12 — marca de cada fala', () => {
  test.each([
    ['not_understood', 'x'],
    ['error', 'x-retry'],
    ['done', 'none'],
    ['asked', 'none'],
    ['refused', 'none'],
    ['processing', 'none'],
    ['answered', 'none'],
  ])('desfecho %s → %s', (outcome, mark) => {
    expect(messageMark({ role: 'person', outcome })).toBe(mark);
  });

  test('fala do robô nunca leva X', () => {
    expect(messageMark({ role: 'bot', outcome: 'error' })).toBe('none');
  });
});

describe('UC13 — aba "Uso da IA"', () => {
  const usage = {
    month: '2026-12',
    usdToBrl: 5,
    days: [
      { day: '2026-12-17', calls: 10, failures: 1, costUsd: 0.004 },
      { day: '2026-12-18', calls: 3, notifyCalls: 2, failures: 0, costUsd: 0.0015 },
    ],
    total: { calls: 13, failures: 1, costUsd: 0.0055, costBrl: 0.0275 },
  };

  test('soma de hoje e do mês a partir da lista por dia', () => {
    const s = usageSummary(usage, '2026-12-18');
    expect(s.empty).toBe(false);
    // Das 3 chamadas de hoje, 2 foram da IA dos avisos (texto-por-ia).
    expect(s.today).toEqual({ calls: 3, notifyCalls: 2, audioCalls: 0, brl: 'R$ 0,01' });
    expect(s.month).toEqual({ calls: 13, brl: 'R$ 0,03' });
    expect(s.days.map((d) => [d.day, d.calls, d.brl])).toEqual([
      ['2026-12-18', 3, 'R$ 0,01'],
      ['2026-12-17', 10, 'R$ 0,02'],
    ]);
  });

  test('hoje sem chamadas ainda dá zero', () => {
    expect(usageSummary(usage, '2026-12-19').today).toEqual({ calls: 0, notifyCalls: 0, audioCalls: 0, brl: 'R$ 0,00' });
  });

  test('lista vazia vira estado vazio', () => {
    const s = usageSummary({ month: '2026-12', usdToBrl: 5, days: [], total: { calls: 0, costUsd: 0 } }, '2026-12-18');
    expect(s.empty).toBe(true);
  });
});

describe('UC14 — "de quem é" o compromisso', () => {
  test('o formulário manda onlyFor vazio, a própria pessoa ou o par', () => {
    expect(onlyForFromChoice('both', ME, PAR)).toBe('');
    expect(onlyForFromChoice('me', ME, PAR)).toBe(ME);
    expect(onlyForFromChoice('partner', ME, PAR)).toBe(PAR);
  });

  test('sem par, "só do par" cai para "dos dois"', () => {
    expect(onlyForFromChoice('partner', ME, null)).toBe('');
  });

  test('ao editar, mostra a opção certa para quem está editando', () => {
    expect(choiceFromOnlyFor(null, ME)).toBe('both');
    expect(choiceFromOnlyFor('', ME)).toBe('both');
    expect(choiceFromOnlyFor(ME, ME)).toBe('me');
    expect(choiceFromOnlyFor(PAR, ME)).toBe('partner');
    expect(choiceFromOnlyFor({ _id: PAR }, ME)).toBe('partner');
  });
});

describe('Missão 12b — a animação do robô conforme a situação', () => {
  test('mensagem acabou de sair: lendo; passando de 1,5 s: pensando', () => {
    expect(robotAnimation({ sendingSince: 1000, now: 1500 })).toBe('lendo');
    expect(robotAnimation({ sendingSince: 1000, now: 2600 })).toBe('pensando');
  });

  test('o desfecho que acabou de chegar escolhe a animação de uma vez', () => {
    expect(robotAnimation({ event: 'done' })).toBe('feito');
    expect(robotAnimation({ event: 'not_understood' })).toBe('nao-entendi');
    expect(robotAnimation({ event: 'error' })).toBe('erro');
    expect(robotAnimation({ event: 'undone' })).toBe('desfez');
    expect(robotAnimation({ event: 'asked' })).toBe('perguntando');
    expect(robotAnimation({ event: 'refused' })).toBe('parado');
    // consultas-do-robo: consulta respondida.
    expect(robotAnimation({ event: 'answered' })).toBe('feito');
  });

  test('sem nada acontecendo: perguntando se há pergunta em aberto, senão parado', () => {
    expect(robotAnimation({ openQuestion: true })).toBe('perguntando');
    expect(robotAnimation({})).toBe('parado');
  });

  test('o texto do leitor de tela diz a situação', () => {
    expect(robotLabel('pensando')).toBe('Robô pensando');
    expect(robotLabel('nao-entendi')).toBe('Robô não entendeu');
    expect(robotLabel('qualquer')).toBe('Robô');
  });
});

describe('Missão 16 — lista "confira"', () => {
  test('cada item traz o nome e o que dá para fazer', () => {
    const items = reviewRows({ count: 2, items: [
      { id: 'a1', title: 'Oftalmo', kind: 'createEvent', messageId: 'm1' },
      { id: 'a2', title: null, kind: 'checkinHabit', messageId: null },
    ] });
    expect(items).toEqual([
      { id: 'a1', label: 'Compromisso: Oftalmo', messageId: 'm1', canUndo: true },
      { id: 'a2', label: 'Hábito marcado', messageId: null, canUndo: false },
    ]);
  });
});

// habito-tarefa (missão 14): a rotina aparece uma vez na faixa e marca com um toque.
describe('rotina na faixa "hoje"', () => {
  const routine = (o) => ({
    id: 'r1',
    name: 'Psicólogo',
    time: '15:00',
    owner: ME,
    habitId: 'h1',
    taskId: 't1',
    eventId: 'e1',
    streak: 2,
    done: false,
    checkinId: null,
    week: { done: 0, expected: 1 },
    ...o,
  });
  const strip = (o) => buildStrip(today(o), '10:00');

  test('uma linha com a hora e a sequência, entre os meus itens', () => {
    const s = strip({ routines: [routine()], tasks: [task({ title: 'Lixo' })] });
    expect(s.mine.map((i) => i.title)).toEqual(['Psicólogo', 'Lixo']);
    expect(s.mine[0]).toMatchObject({ key: 'routine:r1', kind: 'routine', time: '15:00', streak: 2, done: false, markable: true });
    expect(s.summary).toEqual({ done: 0, total: 2 });
  });

  test('a do par vai para o dia do par', () => {
    const s = strip({ routines: [routine({ owner: PAR })] });
    expect(s.mine).toEqual([]);
    expect(s.partner.map((i) => i.title)).toEqual(['Psicólogo']);
    expect(tapAction(s.partner[0], ME)).toEqual({ type: 'none' });
  });

  test('o toque marca o hábito da rotina, ou desmarca a marcação de hoje', () => {
    expect(tapAction(strip({ routines: [routine()] }).mine[0], ME)).toEqual({ type: 'checkin', habitId: 'h1' });
    const done = strip({ routines: [routine({ done: true, checkinId: 'c9' })] }).mine[0];
    expect(tapAction(done, ME)).toEqual({ type: 'uncheck', checkinId: 'c9' });
  });

  test('sem a lista (servidor antigo), nada quebra', () => {
    expect(strip({}).mine).toEqual([]);
  });
});

describe('sourceLabel (robo-no-grupo, UC20)', () => {
  test('fala do app: sem rótulo', () => {
    expect(sourceLabel({ role: 'person', source: 'app' })).toBe('');
    expect(sourceLabel({ role: 'bot', source: 'system' })).toBe('');
  });

  test('fala do grupo, de áudio, editada e apagada', () => {
    expect(sourceLabel({ role: 'person', source: 'whatsapp' })).toBe('do grupo');
    expect(sourceLabel({ role: 'person', source: 'whatsapp', fromAudio: true })).toBe('do grupo · de áudio');
    expect(sourceLabel({ role: 'person', source: 'whatsapp', editedAt: '2026-12-18T15:00:00Z' })).toBe('do grupo · editada');
    expect(sourceLabel({ role: 'person', source: 'whatsapp', deletedInGroupAt: '2026-12-18T15:00:00Z', editedAt: 'x' })).toBe('apagada no grupo · editada');
  });
});

test('usageSummary conta as transcrições de áudio de hoje', () => {
  const usage = { usdToBrl: 5, days: [{ day: '2026-12-18', calls: 3, notifyCalls: 1, audioCalls: 2, failures: 0, costUsd: 0.001 }] };
  expect(usageSummary(usage, '2026-12-18').today).toMatchObject({ calls: 3, notifyCalls: 1, audioCalls: 2 });
});

describe('Saudação do topo', () => {
  test('manhã, tarde, noite e madrugada', () => {
    expect(greeting('05:00')).toBe('Bom dia!');
    expect(greeting('11:59')).toBe('Bom dia!');
    expect(greeting('12:00')).toBe('Boa tarde!');
    expect(greeting('17:59')).toBe('Boa tarde!');
    expect(greeting('18:00')).toBe('Boa noite!');
    expect(greeting('02:30')).toBe('Boa noite!');
  });

  test('sem hora, só "Olá!"', () => {
    expect(greeting('')).toBe('Olá!');
    expect(greeting(undefined)).toBe('Olá!');
  });
});

describe('consultas-do-robo (UC8) — resposta de consulta', () => {
  const answered = {
    id: 'm1',
    role: 'person',
    author: { id: ME },
    outcome: 'answered',
    reply: 'Esta semana (seg 21/12 a dom 27/12):\n- Dentista, ter 22/12, às 15h',
    actions: [],
  };

  test('sem X e sem "Desfazer"', () => {
    expect(messageMark(answered)).toBe('none');
    expect(canUndoMessage(answered, ME)).toBe(false);
  });

  test('mensagem com ação ainda aberta tem "Desfazer"', () => {
    expect(canUndoMessage({ ...answered, outcome: 'done', actions: [{ id: 'a1' }] }, ME)).toBe(true);
    expect(canUndoMessage({ ...answered, outcome: 'done', actions: [{ id: 'a1', undoneAt: 'x' }] }, ME)).toBe(false);
  });
});

describe('previewMessages — conversa no próprio Início', () => {
  const msgs = (n) => Array.from({ length: n }, (_, i) => ({ id: `m${i}`, role: 'person' }));

  test('mostra as 2 últimas falas e conta as de fora', () => {
    const { shown, hidden } = previewMessages(msgs(5));
    expect(shown.map((m) => m.id)).toEqual(['m3', 'm4']);
    expect(hidden).toBe(3);
  });

  test('com poucas falas mostra todas', () => {
    expect(previewMessages(msgs(2))).toEqual({ shown: msgs(2), hidden: 0 });
    expect(previewMessages([])).toEqual({ shown: [], hidden: 0 });
  });

  test('pergunta aberta mais atrás não some: o recorte começa nela', () => {
    const list = msgs(6);
    list[1] = { ...list[1], question: 'Que horas?', questionOpen: true };
    const { shown, hidden } = previewMessages(list);
    expect(shown[0].id).toBe('m1');
    expect(hidden).toBe(1);
  });

  test('pergunta já respondida não puxa o recorte', () => {
    const list = msgs(6);
    list[1] = { ...list[1], question: 'Que horas?', questionOpen: false };
    expect(previewMessages(list).hidden).toBe(4);
  });
});

describe('Meu dia por faixa (22/12/2026)', () => {
  const tasks = (period, n, extra = {}) =>
    Array.from({ length: n }, (_, i) => task({ title: `${period}-${i}`, period, ...extra }));
  const bandsAt = (data, nowTime) => dayBands(buildStrip(today(data), nowTime).mine, nowTime);
  const titles = (items) => items.map((i) => i.title);

  test('faixa pela hora de São Paulo, nos mesmos cortes dos avisos', () => {
    expect(periodAt('06:30')).toBe('manha');
    expect(periodAt('11:59')).toBe('manha');
    expect(periodAt('12:00')).toBe('tarde');
    expect(periodAt('17:59')).toBe('tarde');
    expect(periodAt('18:00')).toBe('noite');
    expect(periodAt('23:30')).toBe('noite');
  });

  test('de manhã com 5 coisas: mostra as 5', () => {
    const bands = bandsAt({ tasks: [...tasks('manha', 5), ...tasks('tarde', 3)] }, '09:00');
    expect(bands.current).toBe('manha');
    expect(bands.label).toBe('Manhã');
    expect(bands.now).toHaveLength(5);
    expect(bands.later).toEqual([{ period: 'tarde', label: 'Tarde', items: expect.any(Array) }]);
    expect(bands.later[0].items).toHaveLength(3);
  });

  test('à tarde com 3 + 2 da manhã não feitas: mostra 5, as da manhã marcadas', () => {
    const manha = [...tasks('manha', 2), ...tasks('manha', 3, { completed: true, completedBy: ME }).map((t, i) => ({ ...t, id: `f${i}`, title: `feita-${i}` }))];
    const bands = bandsAt({ tasks: [...manha, ...tasks('tarde', 3)] }, '14:00');
    expect(bands.current).toBe('tarde');
    expect(bands.now).toHaveLength(5);
    expect(bands.now.filter((i) => i.carriedFrom === 'manha')).toHaveLength(2);
    // As que sobraram vêm primeiro.
    expect(titles(bands.now.slice(0, 2))).toEqual(['manha-0', 'manha-1']);
  });

  test('feito da manhã não volta à tarde', () => {
    const bands = bandsAt({ tasks: [task({ title: 'Café', period: 'manha', completed: true, completedBy: ME })] }, '13:00');
    expect(bands.now).toHaveLength(0);
    expect(bands.later).toHaveLength(0);
  });

  test('feito da faixa atual continua à vista', () => {
    const bands = bandsAt({ tasks: [task({ title: 'Almoço', period: 'tarde', completed: true, completedBy: ME })] }, '13:00');
    expect(titles(bands.now)).toEqual(['Almoço']);
    expect(bands.now[0].done).toBe(true);
  });

  test('à noite mostra as sobras da manhã e da tarde', () => {
    const bands = bandsAt({ tasks: [...tasks('manha', 1), ...tasks('tarde', 2), ...tasks('noite', 1)] }, '19:00');
    expect(bands.now).toHaveLength(4);
    expect(bands.now.map((i) => i.carriedFrom || null)).toEqual(['manha', 'tarde', 'tarde', null]);
    expect(bands.later).toEqual([]);
  });

  test('item com hora entra na faixa da hora; sem faixa nem hora fica na atual', () => {
    const bands = bandsAt(
      {
        events: [event({ title: 'Dentista', time: '19:30' }), event({ title: 'Aniversário' })],
        habits: [habit({ name: 'Ler', reminderTime: '21:00' }), habit({ name: 'Água' })],
        tasks: [task({ title: 'Lixo' })],
      },
      '10:00'
    );
    expect(titles(bands.now).sort()).toEqual(['Aniversário', 'Lixo', 'Água'].sort());
    expect(bands.later).toHaveLength(1);
    expect(bands.later[0].period).toBe('noite');
    expect(titles(bands.later[0].items).sort()).toEqual(['Dentista', 'Ler']);
  });

  test('compromisso que já passou não vira sobra', () => {
    const bands = bandsAt({ events: [event({ title: 'Reunião', time: '09:00' })] }, '15:00');
    expect(bands.now).toHaveLength(0);
  });

  test('rotina pela hora dela', () => {
    const bands = bandsAt({ routines: [{ id: 'r1', name: 'Academia', time: '07:30', owner: ME, habitId: 'h', streak: 0, done: false }] }, '13:00');
    expect(bands.now[0].carriedFrom).toBe('manha');
  });
});

describe('changesAppearance (acoes-completas)', () => {
  test('só a ação de aparência faz a tela reler as configurações', () => {
    expect(changesAppearance([{ kind: 'updateAppearance' }])).toBe(true);
    expect(changesAppearance([{ kind: 'createTask' }, { kind: 'updateNoticeSettings' }])).toBe(false);
    expect(changesAppearance(undefined)).toBe(false);
  });
});
