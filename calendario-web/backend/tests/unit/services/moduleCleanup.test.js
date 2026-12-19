const mongoose = require('mongoose');
const { toCsv, docesCsv, atualizacoesCsv, checkExport, buildExport } = require('../../../src/services/moduleCleanup');

// enxugar-modulos (UC3 e a trava do apagar): a planilha e a conferência da
// cópia, sem banco.
const id = () => new mongoose.Types.ObjectId();

describe('toCsv', () => {
  test('cabeçalho e uma linha por registro', () => {
    const csv = toCsv([{ a: 1 }, { a: 2 }], [{ header: 'A', value: (r) => r.a }]);
    expect(csv.split('\r\n')).toEqual(['A', '1', '2']);
  });

  test('vírgula, ponto e vírgula, aspas e quebra de linha não estragam as colunas', () => {
    const csv = toCsv(
      [{ t: 'a; b, "c"\nd', n: 'x' }],
      [
        { header: 'Texto', value: (r) => r.t },
        { header: 'Outro', value: (r) => r.n },
      ]
    );
    expect(csv).toBe('Texto;Outro\r\n"a; b, ""c""\nd";x');
  });

  test('vazio vira célula vazia', () => {
    expect(toCsv([{}], [{ header: 'A', value: (r) => r.a }])).toBe('A\r\n');
  });
});

describe('planilhas dos módulos', () => {
  const maria = id();
  const names = new Map([[String(maria), 'Maria']]);

  test('Doces: dia, pessoa, segundos e data no formato do Brasil', () => {
    const csv = docesCsv(
      [{ _id: id(), user: maria, durationMs: 4500, day: '2026-07-21', createdAt: new Date('2026-07-21T15:04:00Z') }],
      names
    );
    const [header, row] = csv.split('\r\n');
    expect(header).toBe('Dia;Pessoa;Segundos;Criado em');
    expect(row).toBe('21/07/2026;Maria;4,5;21/07/2026 12:04');
  });

  test('Atualizações: título, descrição, estado, quem pediu e anotações', () => {
    const csv = atualizacoesCsv(
      [
        {
          _id: id(),
          title: 'Botão novo',
          description: 'no topo',
          status: 'in_progress',
          creator: maria,
          createdAt: new Date('2026-07-21T15:04:00Z'),
          notes: [{ text: 'feito, falta cor', author: maria }],
        },
      ],
      names
    );
    const [header, row] = csv.split('\r\n');
    expect(header).toBe('Título;Descrição;Estado;Quem pediu;Criado em;Anotações');
    expect(row).toBe('Botão novo;no topo;Fazendo;Maria;21/07/2026 12:04;Maria: feito, falta cor');
  });
});

describe('checkExport', () => {
  const now = new Date('2026-12-19T12:00:00Z');
  const doce = { _id: id(), day: '2026-07-21' };
  const pedido = { _id: id(), title: 'x' };
  const current = { doces: [doce], atualizacoes: [pedido] };
  const exp = buildExport({ banco: 'calendario', now: new Date('2026-12-19T10:00:00Z'), data: current });

  test('cópia recente, do mesmo banco e com as mesmas contagens: pode apagar', () => {
    expect(checkExport(exp, { banco: 'calendario', now, current })).toEqual({ ok: true, problems: [] });
  });

  test('sem cópia: recusa', () => {
    expect(checkExport(null, { banco: 'calendario', now, current }).ok).toBe(false);
  });

  test('cópia de outro banco: recusa', () => {
    const r = checkExport(exp, { banco: 'outro', now, current });
    expect(r.ok).toBe(false);
    expect(r.problems.join(' ')).toMatch(/banco/);
  });

  test('cópia com mais de 24 horas: recusa', () => {
    const r = checkExport(exp, { banco: 'calendario', now: new Date('2026-12-20T11:00:00Z'), current });
    expect(r.ok).toBe(false);
    expect(r.problems.join(' ')).toMatch(/24 horas/);
  });

  test('contagem diferente: recusa e diz qual módulo', () => {
    const more = { doces: [doce, { _id: id() }], atualizacoes: [pedido] };
    const r = checkExport(exp, { banco: 'calendario', now, current: more });
    expect(r.ok).toBe(false);
    expect(r.problems.join(' ')).toMatch(/doces: 1 na cópia, 2 no banco/);
  });

  test('mesma contagem mas registro trocado: recusa e diz qual', () => {
    const other = { _id: id() };
    const r = checkExport(exp, { banco: 'calendario', now, current: { doces: [other], atualizacoes: [pedido] } });
    expect(r.ok).toBe(false);
    expect(r.problems.join(' ')).toContain(String(other._id));
  });
});
