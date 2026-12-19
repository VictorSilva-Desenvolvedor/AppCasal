// resumo-no-grupo: as partes puras das mensagens automáticas ao grupo
// (montagem, lista de assuntos, limites e enquete).
const { morningText, chargeText, pollFor, POLL_MAX_OPTIONS, NONE_OPTION } = require('../../../../src/services/whatsapp/groupPosts/compose');
const subjects = require('../../../../src/services/whatsapp/groupPosts/subjects');
const limits = require('../../../../src/services/whatsapp/groupPosts/limits');

const DAY = '2026-12-24'; // quinta

describe('UC2: o resumo da manhã do casal', () => {
  test('junta os compromissos em ordem de hora, sem repetir, depois os do dia todo, e as contas', () => {
    const text = morningText({
      dayKey: DAY,
      events: [
        { id: 'b', title: 'Dentista', time: '15:00' },
        { id: 'a', title: 'Café com a mãe', time: '09:30' },
        { id: 'b', title: 'Dentista', time: '15:00' },
        { id: 'c', title: 'Natal em casa', time: '' },
      ],
      bills: [{ name: 'Luz', amount: 180, dueKey: DAY }],
      hideValues: false,
    });
    expect(text).toBe(
      [
        'Hoje, Quinta-feira, 24/12:',
        '• 9h30 Café com a mãe',
        '• 15h Dentista',
        '• Natal em casa',
        'Contas:',
        '• Luz vence hoje (R$ 180,00)',
        'Para dar baixa, respondam aqui.',
      ].join('\n')
    );
  });

  test('sem conta, não há a linha de dar baixa; conta atrasada diz o dia', () => {
    expect(morningText({ dayKey: DAY, events: [{ id: 'a', title: 'Dentista', time: '15:00' }], bills: [] })).toBe('Hoje, Quinta-feira, 24/12:\n• 15h Dentista');
    const late = morningText({ dayKey: DAY, events: [], bills: [{ name: 'Internet', amount: 100, dueKey: '2026-12-22' }] });
    expect(late).toContain('• Internet venceu 22/12 (R$ 100,00)');
  });
});

describe('UC3: nada pessoal e valores escondidos', () => {
  test('a montagem não recebe hábitos nem tarefas: só compromissos e contas', () => {
    const text = morningText({ dayKey: DAY, events: [{ id: 'a', title: 'Dentista', time: '15:00' }], bills: [], habits: ['Correr'], tasks: ['Lixo'] });
    expect(text).not.toMatch(/Correr|Lixo/);
  });

  test('com "esconder valores", as contas saem sem valor', () => {
    const text = morningText({ dayKey: DAY, events: [], bills: [{ name: 'Luz', amount: 180, dueKey: DAY }], hideValues: true });
    expect(text).toContain('• Luz vence hoje');
    expect(text).not.toContain('R$');
    expect(chargeText({ bills: [{ name: 'Luz', amount: 180, dueKey: DAY }], hideValues: true })).not.toContain('R$');
  });
});

describe('UC4: dia vazio', () => {
  test('sem compromisso e sem conta, não há mensagem', () => {
    expect(morningText({ dayKey: DAY, events: [], bills: [] })).toBeNull();
  });
});

describe('UC5: lista fechada de assuntos', () => {
  test('só os assuntos do casal são aceitos; tipo pessoal é recusado', () => {
    expect(subjects.CODES).toEqual(['manha', 'tarefas', 'cobranca', 'semanal']);
    for (const code of subjects.CODES) expect(subjects.isCoupleSubject(code)).toBe(true);
    for (const code of ['H.manha', 'B.humor-parceiro', 'E.tarefa-feita', 'C.habito', 'incentivo', '']) {
      expect(subjects.isCoupleSubject(code)).toBe(false);
      expect(() => subjects.get(code)).toThrow(/assunto/);
    }
  });

  test('cada assunto tem horário e validade', () => {
    expect(subjects.get('manha').window({ morningTime: '07:00' }, DAY)).toEqual({ at: '07:00', until: '10:00' });
    expect(subjects.get('manha').window({ morningTime: '08:30' }, DAY)).toEqual({ at: '08:30', until: '11:30' });
    expect(subjects.get('cobranca').window({}, DAY)).toEqual({ at: '18:00', until: '21:00' });
    expect(subjects.get('semanal').window({}, '2026-12-27')).toEqual({ at: '19:00', until: '21:59' });
    expect(subjects.get('semanal').window({}, DAY)).toBeNull(); // só domingo
  });
});

describe('UC6, UC7, UC8: limites', () => {
  const base = { at: '07:00', until: '10:00', jitter: 0, sentToday: [], package: false };

  test('na hora: envia; antes: espera; depois da validade: vence', () => {
    expect(limits.decide({ ...base, time: '07:00' })).toBe('send');
    expect(limits.decide({ ...base, time: '06:59' })).toBe('wait');
    expect(limits.decide({ ...base, time: '10:00' })).toBe('expire');
    expect(limits.decide({ ...base, time: '11:00' })).toBe('expire');
  });

  test('a variação de minuto adia o envio', () => {
    expect(limits.decide({ ...base, jitter: 4, time: '07:03' })).toBe('wait');
    expect(limits.decide({ ...base, jitter: 4, time: '07:04' })).toBe('send');
  });

  test('silêncio da noite: nada entre 22h e 7h', () => {
    expect(limits.isQuiet('22:00')).toBe(true);
    expect(limits.isQuiet('04:30')).toBe(true);
    expect(limits.isQuiet('06:59')).toBe(true);
    expect(limits.isQuiet('07:00')).toBe(false);
    expect(limits.isQuiet('21:59')).toBe(false);
    expect(limits.decide({ at: '21:00', until: '23:59', jitter: 0, sentToday: [], time: '22:10' })).toBe('wait');
  });

  test('teto do dia: a que passa é descartada', () => {
    const sentToday = Array.from({ length: limits.LIMITS.perDay }, (_, i) => ({ sentAt: new Date(Date.UTC(2026, 11, 24, 10 + i)) }));
    expect(limits.decide({ ...base, time: '18:00', at: '18:00', until: '21:00', sentToday, now: new Date(Date.UTC(2026, 11, 24, 21)) })).toBe('skip');
  });

  test('distância mínima de 30 minutos, menos no pacote da manhã', () => {
    const now = new Date(Date.UTC(2026, 11, 24, 21, 10));
    const sentToday = [{ sentAt: new Date(now.getTime() - 10 * 60 * 1000) }];
    expect(limits.decide({ ...base, at: '18:00', until: '21:00', time: '18:10', sentToday, now })).toBe('wait');
    expect(limits.decide({ ...base, at: '18:00', until: '21:00', time: '18:10', sentToday, now, package: true })).toBe('send');
  });

  test('UC8: o minuto varia por dia, de 0 a 6, e é o mesmo se repetir', () => {
    const values = new Set();
    for (let d = 1; d <= 28; d += 1) {
      const day = `2027-02-${String(d).padStart(2, '0')}`;
      const j = limits.jitterMinutes('principal', day);
      expect(j).toBe(limits.jitterMinutes('principal', day));
      expect(j).toBeGreaterThanOrEqual(0);
      expect(j).toBeLessThanOrEqual(6);
      values.add(j);
    }
    expect(values.size).toBeGreaterThan(2);
  });
});

describe('UC17: as opções da enquete de tarefas', () => {
  const task = (id, title) => ({ _id: id, title });

  test('cada opção ligada a uma tarefa; títulos iguais ganham número', () => {
    const poll = pollFor({ personName: 'Maria', tasks: [task('1', 'Lixo'), task('2', 'Louça'), task('3', 'Lixo')] });
    expect(poll.name).toBe('Tarefas de hoje: Maria');
    expect(poll.options).toEqual([
      { name: 'Lixo', task: '1' },
      { name: 'Louça', task: '2' },
      { name: 'Lixo (2)', task: '3' },
    ]);
  });

  test('uma tarefa só: a segunda opção é "Ainda nenhuma", sem tarefa', () => {
    const poll = pollFor({ personName: 'Maria', tasks: [task('1', 'Lixo')] });
    expect(poll.options).toEqual([
      { name: 'Lixo', task: '1' },
      { name: NONE_OPTION, task: null },
    ]);
  });

  test('acima de 10, corta e diz quantas ficaram no app', () => {
    const tasks = Array.from({ length: 13 }, (_, i) => task(String(i), `Tarefa ${i + 1}`));
    const poll = pollFor({ personName: 'Victor', tasks });
    expect(POLL_MAX_OPTIONS).toBe(10);
    expect(poll.options).toHaveLength(10);
    expect(poll.name).toBe('Tarefas de hoje: Victor (+3 no app)');
  });

  test('sem tarefa, sem enquete; título longo é cortado', () => {
    expect(pollFor({ personName: 'Maria', tasks: [] })).toBeNull();
    const poll = pollFor({ personName: 'Maria', tasks: [task('1', 'x'.repeat(120)), task('2', 'y')] });
    expect(poll.options[0].name.length).toBeLessThanOrEqual(60);
  });
});
