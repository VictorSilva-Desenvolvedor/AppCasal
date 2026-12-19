// "Reagiu" e "ignorou" (medir-avisos, UC7). Marca vazia de aparelho que não
// relata não vira "ignorou"; grupo calado e aviso com o app aberto saem da
// conta.
const metrics = require('../../../../src/services/notify/metrics');

const MIN = 60 * 1000;
const NOW = new Date('2026-12-18T15:00:00Z');
const ago = (m) => new Date(NOW.getTime() - m * MIN);

const job = (extra = {}) => ({
  type: 'H.placar',
  status: 'sent',
  sentAt: ago(120),
  expiresAt: ago(60),
  tracked: true,
  via: 'android',
  canReportShown: false,
  sentGroup: 'sistema',
  withAppOpen: false,
  shownAt: null,
  openedAt: null,
  answeredAt: null,
  dismissedAt: null,
  doneAfterAt: null,
  appOpenedAt: null,
  ...extra,
});

const classify = (j, ctx = {}) => metrics.classify(j, { now: NOW, ...ctx });

describe('reagiu e ignorou (UC7)', () => {
  test.each([
    ['tocou', { openedAt: ago(110) }],
    ['respondeu por botão', { answeredAt: ago(110), status: 'answered' }],
    ['fez em 30 minutos', { doneAfterAt: ago(100) }],
    ['abriu o app em 10 minutos', { appOpenedAt: ago(115) }],
  ])('%s: reagiu', (_, marks) => {
    expect(classify(job(marks))).toBe('reacted');
  });

  test('nenhuma marca, aviso vencido: ignorou', () => {
    expect(classify(job())).toBe('ignored');
  });

  test('dispensado sem reagir: ignorou', () => {
    expect(classify(job({ dismissedAt: ago(110) }))).toBe('ignored');
  });

  test('mostrado e não tocado: ignorou', () => {
    expect(classify(job({ canReportShown: true, shownAt: ago(119) }))).toBe('ignored');
  });

  test('aparelho que relata "mostrado" e não relatou: não sei', () => {
    expect(classify(job({ canReportShown: true }))).toBe('unknown');
  });

  test('aviso enviado antes da medição: não sei', () => {
    expect(classify(job({ tracked: false }))).toBe('unknown');
  });

  test('app bloqueado: não sei', () => {
    expect(classify(job(), { blocked: true })).toBe('unknown');
  });

  test('ainda valendo e sem reação: em aberto', () => {
    expect(classify(job({ expiresAt: new Date(NOW.getTime() + MIN) }))).toBe('pending');
  });

  test('grupo calado no Android sai da conta', () => {
    expect(classify(job(), { mutedGroups: ['sistema'] })).toBe('excluded');
    expect(classify(job({ openedAt: ago(110) }), { mutedGroups: ['sistema'] })).toBe('excluded');
  });

  test('chegou com o app aberto sai da conta', () => {
    expect(classify(job({ withAppOpen: true }))).toBe('excluded');
  });

  test('aviso que não saiu sai da conta', () => {
    expect(classify(job({ status: 'canceled', sentAt: null }))).toBe('excluded');
  });

  test('a hora da reação é a primeira marca', () => {
    expect(metrics.reactionAt(job({ appOpenedAt: ago(100), openedAt: ago(110) }))).toEqual(ago(110));
    expect(metrics.reactionAt(job())).toBeNull();
  });

  test('a soma conta cada situação', () => {
    const jobs = [job({ openedAt: ago(110) }), job(), job({ tracked: false }), job({ withAppOpen: true })];
    expect(metrics.summarize(jobs, { now: NOW })).toEqual({ sent: 4, reacted: 1, ignored: 1, unknown: 1, excluded: 1, pending: 0 });
  });
});
