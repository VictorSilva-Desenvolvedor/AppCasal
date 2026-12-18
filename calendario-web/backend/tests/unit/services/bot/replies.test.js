// UC15: as frases prontas do robô, com dia da semana, data e hora do Brasil.
const replies = require('../../../../src/services/bot/replies');

describe('datas e horas', () => {
  test('dia da semana e data', () => {
    expect(replies.dayLabel('2026-12-22')).toBe('terça, 22/12');
    expect(replies.dayLabel('2026-12-20')).toBe('domingo, 20/12');
  });

  test('hora cheia e quebrada', () => {
    expect(replies.timeLabel('09:00')).toBe('9h');
    expect(replies.timeLabel('15:30')).toBe('15h30');
    expect(replies.timeLabel('')).toBe('');
  });

  test('quando: com e sem hora', () => {
    expect(replies.whenLabel('2026-12-22', '09:00')).toBe('terça, 22/12, às 9h');
    expect(replies.whenLabel('2026-12-19', '')).toBe('sábado, 19/12');
  });
});

describe('o que foi feito', () => {
  test('compromisso dos dois', () => {
    expect(replies.done.createEvent({ title: 'Oftalmo', date: '2026-12-22', time: '09:00' })).toBe(
      'Marquei Oftalmo para terça, 22/12, às 9h.'
    );
  });

  test('compromisso só de quem mandou e só do par', () => {
    const event = { title: 'Festa da minha mãe', date: '2026-12-19', time: '16:00' };
    expect(replies.done.createEvent({ ...event, onlyForName: null, onlyForSelf: true })).toBe(
      'Marquei só para você: Festa da minha mãe, sábado, 19/12, às 16h.'
    );
    expect(replies.done.createEvent({ ...event, onlyForName: 'Maria' })).toBe(
      'Marquei só para Maria: Festa da minha mãe, sábado, 19/12, às 16h.'
    );
  });

  test('compromisso que repete', () => {
    expect(
      replies.done.createEvent({ title: 'Psicólogo', date: '2026-12-23', time: '15:00', recurrence: 'weekly', daysOfWeek: [3] })
    ).toBe('Marquei Psicólogo toda quarta às 15h, a partir de quarta, 23/12.');
    expect(
      replies.done.createEvent({ title: 'Academia', date: '2026-12-18', time: '07:00', recurrence: 'weekly', daysOfWeek: [1, 3, 5] })
    ).toBe('Marquei Academia toda segunda, quarta e sexta às 7h, a partir de sexta, 18/12.');
    expect(replies.done.createEvent({ title: 'Aniversário da Ana', date: '2026-12-18', time: '', recurrence: 'yearly' })).toBe(
      'Marquei Aniversário da Ana para sexta, 18/12, todo ano.'
    );
  });

  test('aviso da rotina semanal', () => {
    expect(replies.weeklyNote).toMatch(/hábito e tarefa/i);
  });

  test('tarefa na própria lista e na do par', () => {
    expect(replies.done.createTask({ title: 'Comprar pilha', ownerName: null })).toBe('Anotei a tarefa Comprar pilha na sua lista.');
    expect(replies.done.createTask({ title: 'Levar o carro', ownerName: 'Victor' })).toBe(
      'Anotei a tarefa Levar o carro na lista de Victor.'
    );
  });

  test('tarefa concluída', () => {
    expect(replies.done.completeTask({ title: 'Arrumar a cama' })).toBe('Marquei como feita: Arrumar a cama.');
  });

  test('hábito: de quem mandou, do par, ontem e por quantidade', () => {
    expect(replies.done.checkinHabit({ name: 'Academia', personName: null, when: 'hoje' })).toBe(
      'Marquei o hábito Academia para você hoje.'
    );
    expect(replies.done.checkinHabit({ name: 'Academia', personName: 'Maria', when: 'ontem' })).toBe(
      'Marquei o hábito Academia para Maria ontem.'
    );
    expect(replies.done.checkinHabit({ name: 'Água', personName: null, when: 'hoje', quantity: 2 })).toBe(
      'Marquei o hábito Água para você hoje (+2).'
    );
  });
});

describe('perguntas', () => {
  test('falta o dia', () => {
    expect(replies.question({ missing: ['dia'], draft: { title: 'Nutri' } })).toBe('Qual o dia de Nutri?');
    expect(replies.question({ missing: ['dia'], draft: {} })).toBe('Qual o dia?');
  });

  test('aniversário: é todo ano?', () => {
    expect(replies.question({ missing: ['recurrence'], draft: { title: 'Aniversário da Ana' } })).toBe(
      'Aniversário da Ana é todo ano?'
    );
  });

  test('de quem é', () => {
    expect(replies.question({ missing: ['owner'], draft: { title: 'Regar as plantas' } })).toBe(
      'De quem é a tarefa Regar as plantas?'
    );
  });

  test('sem frase pronta para o que falta, usa a pergunta da IA; sem ela, uma genérica', () => {
    expect(replies.question({ missing: [], draft: {}, aiQuestion: 'Coloco como compromisso ou tarefa?' })).toBe(
      'Coloco como compromisso ou tarefa?'
    );
    expect(replies.question({ missing: [], draft: { title: 'Barbeiro' } })).toBe('Confirma Barbeiro?');
  });
});

describe('recusas', () => {
  test('ação da Entrega 2', () => {
    expect(replies.refusal.notYet('pagar parcela')).toBe('Ainda não faço isso por aqui (pagar parcela).');
  });

  test('pedido sem tipo de ação', () => {
    expect(replies.refusal.unknown).toBe('Ainda não sei fazer isso por aqui.');
  });

  test('hábito que o robô não marca', () => {
    expect(replies.refusal.habitScreen('Louça')).toBe('O hábito Louça eu ainda não marco por aqui; marque na tela de Hábitos.');
  });

  test('compromisso que já existe', () => {
    expect(replies.refusal.alreadyExists({ title: 'Dentista', date: '2026-12-21', time: '14:00' })).toBe(
      'Dentista já está marcado para segunda, 21/12, às 14h.'
    );
    expect(replies.refusal.alreadyHandled).toBe('Isso já está anotado.');
  });

  test('ação recusada pelo app', () => {
    expect(replies.refusal.failed('marcar hábito', 'Você já fez check-in nesse dia')).toBe(
      'Não deu para marcar hábito: você já fez check-in nesse dia.'
    );
  });
});

describe('pergunta em aberto e desfazer', () => {
  test('"não" cancela', () => {
    expect(replies.pending.cancelled('Barbeiro')).toBe('Tudo bem, não anotei Barbeiro.');
    expect(replies.pending.cancelled(null)).toBe('Tudo bem, não anotei nada.');
  });

  test('"sim" a uma pergunta sem palpite repete a pergunta', () => {
    expect(replies.pending.needsMore('Qual o dia?')).toBe('Preciso de mais um detalhe: Qual o dia?');
  });

  test('vencida com e sem palpite', () => {
    expect(replies.pending.expiredWithGuess('Marquei Barbeiro para sexta, 18/12, às 18h.')).toBe(
      'Ninguém respondeu, então anotei pelo meu palpite: Marquei Barbeiro para sexta, 18/12, às 18h. Confira.'
    );
    expect(replies.pending.expiredWithoutGuess('Qual o dia de Nutri?')).toBe(
      'Ninguém respondeu a "Qual o dia de Nutri?", então não anotei nada.'
    );
  });

  test('pergunta antiga trocada por uma nova', () => {
    expect(replies.pending.replacedWithGuess('Marquei Barbeiro para sexta, 18/12, às 18h.')).toBe(
      'Sobre a pergunta anterior, anotei pelo meu palpite: Marquei Barbeiro para sexta, 18/12, às 18h. Confira.'
    );
    expect(replies.pending.replacedWithoutGuess('Qual o dia?')).toBe('Deixei de lado a pergunta anterior ("Qual o dia?").');
  });

  test('desfeito', () => {
    expect(replies.undone(['apaga o compromisso Dentista de 22/12', 'apaga a tarefa Pão'])).toBe(
      'Desfeito: apaga o compromisso Dentista de 22/12; apaga a tarefa Pão.'
    );
  });
});
