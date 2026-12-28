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

  // habito-tarefa: a rotina chegou; o aviso "chegam numa próxima versão" saiu.
  test('rotina criada: de quem mandou, do par e dos dois', () => {
    expect(replies.weeklyNote).toBeUndefined();
    expect(replies.done.createRoutine({ title: 'Psicólogo', daysOfWeek: [3], time: '15:00' })).toBe(
      'Criei a rotina Psicólogo: toda quarta às 15h, com compromisso, hábito e tarefa ligados.'
    );
    expect(replies.done.createRoutine({ title: 'Corrida', daysOfWeek: [6], time: '08:00', ownerName: 'Maria' })).toBe(
      'Criei a rotina Corrida de Maria: todo sábado às 8h, com compromisso, hábito e tarefa ligados.'
    );
    expect(replies.done.createRoutine({ title: 'Academia', daysOfWeek: [5, 1, 3], time: '07:00', both: true })).toBe(
      'Criei a rotina Academia para cada um de vocês: toda segunda, quarta e sexta às 7h, com compromisso, hábito e tarefa ligados.'
    );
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

// UC17 (acoes-restantes): cada ação, pergunta e recusa nova tem frase pronta,
// com valor em reais e data no formato do Brasil.
describe('frases das ações da Entrega 2', () => {
  test('pagar parcela, com cada lado do Financeiro', () => {
    const base = { label: 'Parcela 7/24', vehicleName: 'Moto', dueDate: '2026-12-20', amount: 612 };
    expect(replies.done.payVehiclePayment({ ...base, finance: 'lancou' })).toBe(
      'Marquei como paga a parcela Parcela 7/24 de Moto (R$ 612,00, vencimento 20/12). No Financeiro, lancei o gasto.'
    );
    expect(replies.done.payVehiclePayment({ ...base, finance: 'marcou', financeName: 'Parcela da moto' })).toMatch(
      /marquei como paga a despesa Parcela da moto\.$/
    );
    expect(replies.done.payVehiclePayment({ ...base, finance: 'fechado' })).toMatch(/O mês está fechado no Financeiro/);
  });

  test('lançar gasto, hoje ou em outra data, por quem pagou', () => {
    expect(replies.done.createFinanceEntry({ description: 'Mercado', amount: 54.9, date: '2026-12-17', today: '2026-12-17' })).toBe(
      'Anotei o gasto Mercado: R$ 54,90, hoje, pago por você.'
    );
    expect(
      replies.done.createFinanceEntry({ description: 'Mercado', amount: 1234.5, date: '2026-12-15', today: '2026-12-17', payerName: 'Maria' })
    ).toBe('Anotei o gasto Mercado: R$ 1.234,50, em 15/12, pago por Maria.');
  });

  test('salvar filme e "já está na lista"', () => {
    expect(replies.done.saveWatchlistItem({ title: 'Duna', mediaType: 'filme' })).toBe('Anotei Duna na lista para ver (filme).');
    expect(replies.done.saveWatchlistItem({ title: 'The Bear', mediaType: 'serie' })).toBe('Anotei The Bear na lista para ver (série).');
    expect(replies.refusal.alreadyInList('Duna')).toBe('Duna já está na lista.');
  });

  test('corrigir compromisso, simples e que se repete', () => {
    expect(replies.done.updateEvent({ title: 'Dentista', date: '2026-12-21', time: '16:00' })).toBe('Mudei Dentista para segunda, 21/12, às 16h.');
    expect(replies.done.updateEvent({ title: 'Psicólogo', date: '2026-12-22', time: '16:30', recurring: true })).toBe(
      'Mudei Psicólogo em todas as vezes, inclusive as que já passaram: agora às 16h30.'
    );
    expect(replies.done.updateEvent({ title: 'Futebol', date: '2026-12-19', time: '', recurring: true, weekdayChanged: true })).toBe(
      'Mudei Futebol em todas as vezes, inclusive as que já passaram: agora todo sábado o dia todo.'
    );
  });

  test('apagar, apagar a série e pular um dia', () => {
    expect(replies.done.deleteEvent({ title: 'Dentista', date: '2026-12-21', time: '14:00' })).toBe('Apaguei Dentista de segunda, 21/12, às 14h.');
    expect(replies.done.deleteEvent({ title: 'Psicólogo', series: true })).toBe('Apaguei Psicólogo, todas as vezes.');
    expect(replies.done.skipEventDate({ title: 'Psicólogo', day: '2026-12-22' })).toBe(
      'Tirei só Psicólogo de terça, 22/12; as outras vezes continuam.'
    );
  });

  test('conta que se repete e pagar conta', () => {
    expect(
      replies.done.createRecurringBill({ description: 'VPS', amount: 25, months: 12, firstDay: '2026-12-18', lastDay: '2027-11-18' })
    ).toBe('Criei a conta VPS: R$ 25,00 por mês, 12 meses, de 18/12/2026 a 18/11/2027.');
    expect(replies.done.createRecurringBill({ description: 'Curso', amount: 99.9, months: 1, firstDay: '2027-01-05', lastDay: '2027-01-05' })).toBe(
      'Criei a conta Curso: R$ 99,90 por mês, 1 mês, em 05/01/2027.'
    );
    expect(replies.done.payFinanceEntry({ description: 'VPS', date: '2026-12-18', amount: 25 })).toBe('Marquei como paga: VPS de 18/12 (R$ 25,00).');
  });

  test('perguntas', () => {
    expect(replies.ask.deleteConfirm({ title: 'Dentista', date: '2026-12-21', time: '14:00' })).toBe('Apago Dentista de segunda, 21/12, às 14h?');
    expect(replies.ask.deleteScope({ title: 'Psicólogo', day: '2026-12-22' })).toBe(
      'Psicólogo se repete. Apago só a próxima (terça, 22/12) ou todas?'
    );
    expect(replies.ask.which({ title: 'Dentista', options: [{ day: '2026-12-21', time: '14:00' }, { day: '2026-12-23', time: '' }] })).toBe(
      'Qual Dentista: segunda, 21/12, às 14h ou quarta, 23/12?'
    );
    expect(replies.ask.whichVehicle(['Moto', 'Carro'])).toBe('De qual veículo é a parcela: Moto ou Carro?');
  });

  test('recusas', () => {
    expect(replies.refusal.noPendingPayment('Moto')).toBe('Não achei parcela pendente de Moto.');
    expect(replies.refusal.noPendingPayment(null)).toBe('Não achei parcela pendente.');
    expect(replies.refusal.noOpenBill('VPS')).toBe('A conta VPS não tem nenhum mês em aberto.');
    expect(replies.refusal.recurringDay('Remédio')).toBe(
      'Remédio se repete; por aqui eu só mudo a hora de todas as vezes. Para mudar o dia, use o Calendário.'
    );
    expect(replies.refusal.nothingToChange('Dentista')).toBe('Não vi o que mudar em Dentista.');
  });
});

describe('registro de emoção', () => {
  const today = '2026-12-17';
  test('quem fala no feminino: "Calma", "Amada"; "Feliz" não muda', () => {
    expect(replies.done.createEmotionEntry({ emotion: 'calmo', day: today, period: 'manha', today, feminine: true })).toBe(
      'Anotei como você está nesta manhã: 😌 Calma.'
    );
    expect(replies.done.createEmotionEntry({ emotion: 'solitario', day: today, period: 'manha', today, feminine: true })).toMatch(/Solitária\.$/);
    expect(replies.done.createEmotionEntry({ emotion: 'feliz', day: today, period: 'manha', today, feminine: true })).toMatch(/Feliz\.$/);
  });

  test('a faixa e o dia, com a emoção pelo rótulo das telas', () => {
    expect(replies.done.createEmotionEntry({ emotion: 'cansado', day: today, period: 'manha', today })).toBe(
      'Anotei como você está nesta manhã: 😴 Cansado.'
    );
    expect(replies.done.createEmotionEntry({ emotion: 'esperancoso', day: today, period: 'madrugada', today })).toBe(
      'Anotei como você está nesta madrugada: 🌱 Esperançoso.'
    );
    expect(replies.done.createEmotionEntry({ emotion: 'triste', day: '2026-12-16', period: 'tarde', today })).toBe(
      'Anotei como você está ontem à tarde: 😢 Triste.'
    );
    expect(replies.done.createEmotionEntry({ emotion: 'calmo', day: '2026-12-14', period: 'manha', today })).toMatch(
      /^Anotei como você está em 14\/12, na manhã: .+ Calmo\.$/
    );
  });

  test('pergunta e recusa', () => {
    expect(replies.question({ draft: { type: 'createEmotionEntry', emotion: 'ansioso' } })).toBe('Anoto que você está assim: 😰 Ansioso?');
    expect(replies.refusal.emotionOnlySelf('Maria')).toBe('Como Maria está, só Maria anota; o registro de emoção é de cada um.');
  });
});

describe('ajuda no "não entendi" (consultas-do-robo, UC1)', () => {
  test('a frase de ajuda diz o que o robô anota e dá um exemplo de pergunta', () => {
    expect(replies.help()).toMatch(/^Por aqui eu anoto /);
    expect(replies.help()).toContain('o que tem amanhã?');
  });

  test.each([
    ['Quais eventos dessa semana?', true],
    ['quanto gastamos', true],
    ['o que falta ver', true],
    ['tem dentista amanhã', true],
    ['vai chover?', true],
    ['kkkkk boa', false],
    ['te amo', false],
    ['tô chegando', false],
  ])('"%s" parece pergunta ou pedido: %s', (text, expected) => {
    expect(replies.looksLikeRequest(text)).toBe(expected);
  });
});
