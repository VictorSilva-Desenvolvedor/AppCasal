import { describe, test, expect } from 'vitest';
import {
  askQuestion,
  createAskedStore,
  currentPeriod,
  decideEmotionAsk,
  periodSlot,
  shouldAskEmotion,
  radiusForIntensity,
  describeJar,
  todayJar,
  formatDayLabel,
  groupEntriesByDay,
  mostIntenseEntry,
  predominantEmotion,
} from './emocoesUtils.js';

function entry(emotion, intensity = 3, day = '2026-08-03') {
  return { _id: `${emotion}-${intensity}-${Math.random()}`, emotion, intensity, day };
}

describe('currentPeriod', () => {
  test('vira tarde exatamente ao meio-dia', () => {
    expect(currentPeriod(new Date(2026, 7, 3, 11, 59))).toBe('manha');
    expect(currentPeriod(new Date(2026, 7, 3, 12, 0))).toBe('tarde');
  });

  test('vira noite exatamente as 18h', () => {
    expect(currentPeriod(new Date(2026, 7, 3, 17, 59))).toBe('tarde');
    expect(currentPeriod(new Date(2026, 7, 3, 18, 0))).toBe('noite');
  });

  test('meia-noite as 4h59 e madrugada; 5h ja e manha', () => {
    expect(currentPeriod(new Date(2026, 7, 3, 0, 0))).toBe('madrugada');
    expect(currentPeriod(new Date(2026, 7, 3, 3, 0))).toBe('madrugada');
    expect(currentPeriod(new Date(2026, 7, 3, 4, 59))).toBe('madrugada');
    expect(currentPeriod(new Date(2026, 7, 3, 5, 0))).toBe('manha');
  });
});

// UC1 — chave da faixa
describe('periodSlot', () => {
  test('dia, faixa e chave da faixa', () => {
    expect(periodSlot(new Date(2026, 7, 3, 11, 59))).toEqual({ day: '2026-08-03', period: 'manha', key: '2026-08-03|manha' });
    expect(periodSlot(new Date(2026, 7, 3, 12, 0)).key).toBe('2026-08-03|tarde');
    expect(periodSlot(new Date(2026, 7, 3, 18, 0)).key).toBe('2026-08-03|noite');
  });

  test('a chave muda com o dia', () => {
    expect(periodSlot(new Date(2026, 7, 4, 9, 0)).key).not.toBe(periodSlot(new Date(2026, 7, 3, 9, 0)).key);
  });

  test('3h e madrugada, com chave propria, diferente da manha do mesmo dia', () => {
    const madrugada = periodSlot(new Date(2026, 7, 3, 3, 0));
    expect(madrugada.key).toBe('2026-08-03|madrugada');
    expect(madrugada.key).not.toBe(periodSlot(new Date(2026, 7, 3, 8, 0)).key);
  });

  test('a pergunta da folha fala da faixa', () => {
    expect(askQuestion('tarde')).toBe('Como você está nesta tarde?');
    expect(askQuestion('madrugada')).toBe('Como você está nesta madrugada?');
  });
});

// UC2 — "devo perguntar agora?"
describe('shouldAskEmotion', () => {
  const base = { slotKey: '2026-08-03|tarde', lastAskedKey: '2026-08-03|manha', alreadyLogged: false, openedByNotice: false, somethingOpen: false };

  test('sim na primeira vinda a frente da faixa', () => {
    expect(shouldAskEmotion(base)).toBe(true);
    expect(shouldAskEmotion({ ...base, lastAskedKey: null })).toBe(true);
  });

  test('nao se a anotacao ja e desta faixa', () => {
    expect(shouldAskEmotion({ ...base, lastAskedKey: '2026-08-03|tarde' })).toBe(false);
  });

  test('nao se ja existe registro da pessoa na faixa, nem quando nao se sabe', () => {
    expect(shouldAskEmotion({ ...base, alreadyLogged: true })).toBe(false);
    expect(shouldAskEmotion({ ...base, alreadyLogged: null })).toBe(false);
  });

  test('nao se abriu por um aviso', () => {
    expect(shouldAskEmotion({ ...base, openedByNotice: true })).toBe(false);
  });

  test('nao se ha outra folha aberta', () => {
    expect(shouldAskEmotion({ ...base, somethingOpen: true })).toBe(false);
  });

  test('de madrugada pergunta uma vez, pela faixa propria, sem gastar a da manha', () => {
    const madrugada = { ...base, slotKey: '2026-08-03|madrugada', lastAskedKey: '2026-08-02|noite' };
    expect(shouldAskEmotion(madrugada)).toBe(true);
    expect(shouldAskEmotion({ ...madrugada, lastAskedKey: '2026-08-03|madrugada' })).toBe(false);
    expect(shouldAskEmotion({ ...base, slotKey: '2026-08-03|manha', lastAskedKey: '2026-08-03|madrugada' })).toBe(true);
  });
});

function fakeLocal(initial = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = String(v);
    },
    removeItem: (k) => {
      delete data[k];
    },
  };
}

// UC3 e UC4 — a anotacao "ja perguntei"
describe('decideEmotionAsk e a anotacao por pessoa', () => {
  const slotKey = '2026-08-03|tarde';
  const ok = { alreadyLogged: false, openedByNotice: false, somethingOpen: false };

  test('pergunta e anota no instante da decisao; a segunda vez nao pergunta', () => {
    const store = createAskedStore(fakeLocal());
    expect(decideEmotionAsk({ store, userId: 'maria', slotKey, ...ok })).toBe(true);
    expect(store.read('maria')).toBe(slotKey);
    expect(decideEmotionAsk({ store, userId: 'maria', slotKey, ...ok })).toBe(false);
  });

  test('aberto por aviso: nao pergunta e nao anota; a proxima vinda pergunta', () => {
    const store = createAskedStore(fakeLocal());
    expect(decideEmotionAsk({ store, userId: 'maria', slotKey, ...ok, openedByNotice: true })).toBe(false);
    expect(store.read('maria')).toBeNull();
    expect(decideEmotionAsk({ store, userId: 'maria', slotKey, ...ok })).toBe(true);
  });

  test('algo por cima: nao pergunta e nao anota', () => {
    const store = createAskedStore(fakeLocal());
    expect(decideEmotionAsk({ store, userId: 'maria', slotKey, ...ok, somethingOpen: true })).toBe(false);
    expect(store.read('maria')).toBeNull();
  });

  test('a anotacao da Maria nao impede a pergunta ao Victor no mesmo aparelho', () => {
    const store = createAskedStore(fakeLocal());
    decideEmotionAsk({ store, userId: 'maria', slotKey, ...ok });
    expect(decideEmotionAsk({ store, userId: 'victor', slotKey, ...ok })).toBe(true);
  });

  test('anotacao ilegivel e tratada como ausente', () => {
    const local = fakeLocal({ 'emocao_perguntada:maria': '{lixo' });
    const store = createAskedStore(local);
    expect(store.read('maria')).toBeNull();
    expect(decideEmotionAsk({ store, userId: 'maria', slotKey, ...ok })).toBe(true);
  });

  test('sem pessoa nao pergunta', () => {
    const store = createAskedStore(fakeLocal());
    expect(decideEmotionAsk({ store, userId: '', slotKey, ...ok })).toBe(false);
  });

  test('armazenamento que falha nao derruba a decisao', () => {
    const broken = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); }, removeItem: () => {} };
    const store = createAskedStore(broken);
    expect(store.read('maria')).toBeNull();
    expect(decideEmotionAsk({ store, userId: 'maria', slotKey, ...ok })).toBe(true);
  });
});

describe('predominantEmotion', () => {
  test('devolve null para lista vazia', () => {
    expect(predominantEmotion([])).toBeNull();
  });

  test('devolve a emocao mais frequente', () => {
    expect(predominantEmotion([entry('feliz'), entry('triste'), entry('feliz')])).toBe('feliz');
  });

  test('empate na contagem e desfeito pela soma de intensidade', () => {
    expect(predominantEmotion([entry('feliz', 2), entry('triste', 5)])).toBe('triste');
  });

  test('empate total e desfeito pela ordem alfabetica, nao pela ordem da lista', () => {
    const ordem = [entry('triste', 3), entry('feliz', 3)];
    const inversa = [entry('feliz', 3), entry('triste', 3)];
    expect(predominantEmotion(ordem)).toBe(predominantEmotion(inversa));
    expect(predominantEmotion(ordem)).toBe('feliz');
  });
});

describe('radiusForIntensity', () => {
  test('diâmetro cresce de 16 a 40 px com a intensidade', () => {
    expect([1, 2, 3, 4, 5].map((i) => radiusForIntensity(i) * 2)).toEqual([16, 22, 28, 34, 40]);
  });
});

describe('todayJar', () => {
  const hoje = '2026-12-22';
  const minha = (emotion, day = hoje) => ({ _id: `eu-${emotion}-${day}`, emotion, intensity: 3, day, user: { _id: 'eu', name: 'Victor' } });
  const dela = (emotion, day = hoje) => ({ _id: `ela-${emotion}-${day}`, emotion, intensity: 3, day, user: 'ela' });

  test('quem marcou hoje ve o pote com as emocoes dos dois', () => {
    const jar = todayJar({ entries: [minha('feliz'), dela('triste'), dela('calmo', '2026-12-21')], userId: 'eu', dayKey: hoje });
    expect(jar.visible).toBe(true);
    expect(jar.entries.map((e) => e._id)).toEqual(['eu-feliz-2026-12-22', 'ela-triste-2026-12-22']);
  });

  test('quem nao marcou hoje ve o convite e nenhuma emocao do par', () => {
    const jar = todayJar({ entries: [dela('triste'), minha('feliz', '2026-12-21')], userId: 'eu', dayKey: hoje });
    expect(jar.visible).toBe(false);
    expect(jar.entries).toEqual([]);
  });

  test('aceita o usuario do registro como id ou como objeto', () => {
    expect(todayJar({ entries: [dela('triste')], userId: 'ela', dayKey: hoje }).visible).toBe(true);
    expect(todayJar({ entries: [minha('feliz')], userId: 'eu', dayKey: hoje }).visible).toBe(true);
  });

  test('sem usuario ou sem registros nao mostra o pote', () => {
    expect(todayJar({ entries: [minha('feliz')], userId: undefined, dayKey: hoje }).visible).toBe(false);
    expect(todayJar({ entries: [], userId: 'eu', dayKey: hoje }).visible).toBe(false);
  });
});

describe('describeJar', () => {
  test('descreve pote vazio', () => {
    expect(describeJar([])).toBe('Pote vazio, nenhum registro hoje');
  });

  test('usa singular com um unico registro', () => {
    expect(describeJar([entry('feliz')])).toBe('Pote de vocês dois com 1 registro de hoje: 1 de Feliz');
  });

  test('agrupa por emocao e ordena pela contagem', () => {
    expect(describeJar([entry('ansioso'), entry('feliz'), entry('feliz')])).toBe(
      'Pote de vocês dois com 3 registros de hoje: 2 de Feliz, 1 de Ansioso'
    );
  });
});

describe('mostIntenseEntry', () => {
  test('devolve null para lista vazia', () => {
    expect(mostIntenseEntry([])).toBeNull();
  });

  test('devolve o registro de maior intensidade', () => {
    expect(mostIntenseEntry([entry('feliz', 2), entry('triste', 5), entry('calmo', 4)]).emotion).toBe('triste');
  });
});

describe('groupEntriesByDay', () => {
  test('agrupa e ordena do dia mais recente para o mais antigo', () => {
    const days = groupEntriesByDay([
      entry('feliz', 3, '2026-08-01'),
      entry('triste', 3, '2026-08-03'),
      entry('calmo', 3, '2026-08-01'),
    ]);
    expect(days.map((d) => d.day)).toEqual(['2026-08-03', '2026-08-01']);
    expect(days[1].entries).toHaveLength(2);
  });
});

describe('formatDayLabel', () => {
  test('nao volta um dia em fuso negativo (regressao do Date.parse UTC)', () => {
    expect(formatDayLabel('2026-08-03')).toContain('03');
    expect(formatDayLabel('2026-01-01')).toContain('01');
  });
});
