import { describe, test, expect } from 'vitest';
import {
  SECTIONS,
  groupRatingsByItem,
  groupIntoSections,
  nextStatus,
  needsMyRating,
  filterByType,
  locateItem,
} from './watchlistUtils.js';
import { readItemLink } from '../../lib/itemLink.js';

const ME = 'u1';
const PAR = 'u2';

function item(id, status, createdAt, type = 'filme') {
  return { _id: id, title: id, status, type, createdAt };
}

function rating(itemId, userId) {
  return { _id: `${itemId}-${userId}`, item: itemId, user: { _id: userId }, hearts: 4 };
}

describe('UC1 — separar em seções', () => {
  test('cada item cai na seção do seu estado, mais recentes primeiro', () => {
    const items = [
      item('a', 'quero_ver', '2026-12-01T10:00:00Z'),
      item('b', 'quero_ver', '2026-12-10T10:00:00Z'),
      item('c', 'em_andamento', '2026-12-05T10:00:00Z'),
      item('d', 'visto_ouvido', '2026-11-01T10:00:00Z'),
    ];
    const sections = groupIntoSections(items, new Map(), ME);

    expect(SECTIONS.map((s) => s.key)).toEqual(['paraVer', 'vendo', 'vistos']);
    expect(sections.paraVer.map((i) => i._id)).toEqual(['b', 'a']);
    expect(sections.vendo.map((i) => i._id)).toEqual(['c']);
    expect(sections.vistos.map((i) => i._id)).toEqual(['d']);
  });

  test('em "Vistos", os que faltam a minha nota vêm antes', () => {
    const items = [
      item('novo', 'visto_ouvido', '2026-12-10T10:00:00Z'),
      item('velho', 'visto_ouvido', '2026-11-01T10:00:00Z'),
      item('meio', 'visto_ouvido', '2026-11-20T10:00:00Z'),
    ];
    const ratings = groupRatingsByItem([rating('novo', ME), rating('meio', PAR)]);
    const sections = groupIntoSections(items, ratings, ME);

    expect(sections.vistos.map((i) => i._id)).toEqual(['meio', 'velho', 'novo']);
  });

  test('estado desconhecido não some: vai para "Para ver"', () => {
    const sections = groupIntoSections([item('x', 'outro', '2026-12-01T10:00:00Z')], new Map(), ME);
    expect(sections.paraVer.map((i) => i._id)).toEqual(['x']);
  });
});

describe('UC2 — próximo estado com um toque', () => {
  test('"para ver" começa ou vai direto a visto', () => {
    expect(nextStatus('quero_ver', 'start')).toBe('em_andamento');
    expect(nextStatus('quero_ver', 'watched')).toBe('visto_ouvido');
  });

  test('"em andamento" só vai a visto', () => {
    expect(nextStatus('em_andamento', 'watched')).toBe('visto_ouvido');
    expect(nextStatus('em_andamento', 'start')).toBeNull();
  });

  test('"visto" não tem próximo', () => {
    expect(nextStatus('visto_ouvido', 'watched')).toBeNull();
    expect(nextStatus('visto_ouvido', 'start')).toBeNull();
  });
});

describe('UC3 — falta a sua nota e filtro por tipo', () => {
  test('verdadeiro só para item visto sem a minha nota', () => {
    const visto = item('v', 'visto_ouvido', '2026-12-01T10:00:00Z');
    const pendente = item('p', 'quero_ver', '2026-12-01T10:00:00Z');

    expect(needsMyRating(visto, [], ME)).toBe(true);
    expect(needsMyRating(visto, [rating('v', PAR)], ME)).toBe(true);
    expect(needsMyRating(visto, [rating('v', ME)], ME)).toBe(false);
    expect(needsMyRating(pendente, [], ME)).toBe(false);
  });

  test('sem pessoa conhecida, não pede nota', () => {
    expect(needsMyRating(item('v', 'visto_ouvido', '2026-12-01'), [], undefined)).toBe(false);
  });

  test('filtro por tipo combina com as seções', () => {
    const items = [
      item('f', 'quero_ver', '2026-12-01T10:00:00Z', 'filme'),
      item('s', 'em_andamento', '2026-12-01T10:00:00Z', 'serie'),
      item('j', 'quero_ver', '2026-12-01T10:00:00Z', 'jogo'),
    ];
    expect(filterByType(items, '').map((i) => i._id)).toEqual(['f', 's', 'j']);

    const sections = groupIntoSections(filterByType(items, 'serie'), new Map(), ME);
    expect(sections.paraVer).toEqual([]);
    expect(sections.vendo.map((i) => i._id)).toEqual(['s']);
  });
});

describe('UC4 — abrir pelo endereço', () => {
  const items = [
    item('a', 'quero_ver', '2026-12-01T10:00:00Z'),
    item('v', 'visto_ouvido', '2026-12-01T10:00:00Z'),
  ];

  test('o endereço da watchlist é lido como item da watchlist', () => {
    expect(readItemLink('/app/watchlist', '?item=v')).toEqual({ kind: 'watchlist', id: 'v', day: null });
  });

  test('item existente devolve a seção e o item a destacar', () => {
    const found = locateItem(items, 'v', new Map(), ME);
    expect(found.section).toBe('vistos');
    expect(found.item._id).toBe('v');
    expect(found.needsRating).toBe(true);
  });

  test('item com a minha nota não pede nota', () => {
    const found = locateItem(items, 'v', groupRatingsByItem([rating('v', ME)]), ME);
    expect(found.needsRating).toBe(false);
  });

  test('identificador desconhecido ou vazio não quebra', () => {
    expect(locateItem(items, 'nada', new Map(), ME)).toBeNull();
    expect(locateItem(items, null, new Map(), ME)).toBeNull();
    expect(locateItem([], 'a', new Map(), ME)).toBeNull();
  });
});
