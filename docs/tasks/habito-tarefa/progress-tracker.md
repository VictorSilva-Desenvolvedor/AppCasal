# Tarefa: A rotina conectada (compromisso, hábito e tarefa ligados)

**Status**: Brainstormed · **Tipo**: Full-stack · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 2 · **Depende de**: acoes-do-robo, sem-vez-alternada, fila-de-avisos (e se apoia no que `avisos-essenciais`, `cerebro-do-robo`, `chat-inicio` e `botoes-no-aviso` tiverem entregue; a parte "não fui, remarca?" usa `updateEvent`, de `acoes-restantes`)

## Problema

"Ir no psicólogo toda quarta às 15h" é uma coisa só na cabeça da pessoa, mas no app são três: um compromisso no Calendário, um hábito em Hábitos e uma tarefa em Tarefas. Hoje cada um é criado numa tela, marcado separado, e tem a sua própria regra de dia e de semana. Marcar um não resolve os outros, faltar numa quarta quebra a sequência mesmo que a pessoa vá na sexta, e apagar o hábito leva embora todo o histórico. Na Entrega 1 o robô cria só o compromisso semanal e promete que "hábito e tarefa ligados chegam depois": esta tarefa cumpre a promessa.

## Como funciona hoje

Caso concreto: a Maria quer acompanhar "Psicólogo, toda quarta às 15h".

1. **Compromisso.** No Calendário ela cria o evento com repetição semanal (o campo fica em "Mais opções", `calendario-web/frontend/src/features/calendar/EventForm.jsx:167-241`). O servidor grava sempre os lembretes de 5, 3 e 1 dia: uma lista vazia também vira 5, 3 e 1 (`calendario-web/backend/src/controllers/eventController.js:67`), e a lista só aceita de 1 a 90 dias (`calendario-web/backend/src/models/Event.js:49-56`). Não há como dizer "sem lembrete de dias".
2. **Hábito.** Em Hábitos ela cria "Psicólogo", individual, nos dias marcados (quarta), com um horário de lembrete único (`calendario-web/backend/src/models/Habit.js:70-77` e `:88-96`). O par recebe "Novo hábito" (`calendario-web/backend/src/controllers/habitController.js:168`).
3. **Tarefa.** Em Tarefas ela cria "Psicólogo" como semanal. A tarefa semanal não tem dia nem hora (`calendario-web/backend/src/models/TaskItem.js:7-21`): fica pendente a semana inteira e volta a ficar pendente toda segunda (`calendario-web/backend/src/services/taskItemResetService.js:7-10` e `:45`).
4. **São três criações e até três avisos ao par**, um de cada rota (`eventController.js:84-90`, `habitController.js:168`, `calendario-web/backend/src/controllers/taskItemController.js:109-118`).
5. **Na quarta ela vai.** Marca o hábito na tela de Hábitos. A tarefa continua pendente até ela marcar também em Tarefas (`taskItemController.js:244-288`). O compromisso não tem "feito".
6. **Se ela esquecer de marcar e lembrar na sexta**, não dá mais: a marcação só vale para hoje ou ontem (`calendario-web/backend/src/controllers/habitCheckinController.js:34-42`).
7. **Se ela faltar na quarta e for na sexta**, a sequência quebra do mesmo jeito. À 00:05 de quinta o servidor julga a quarta (`calendario-web/backend/src/server.js:37-43`; `evaluateDayUnit`, `calendario-web/backend/src/services/habitStreakService.js:154-183`): sem marcação, gasta uma falta tolerada ou quebra a sequência. A sexta não é um dia esperado (`isDayExpected`, `:79-89`), então a marcação de sexta não conta para nada.
8. **A sequência nunca é recalculada.** O julgamento só olha "ontem" (`evaluateHabitStreaks`, `habitStreakService.js:223-236`) e não revisita dias já julgados (`:155`).
9. **Se ela viajar numa semana**, não existe "pular": a quarta sem marcação conta como falta. O que existe é "congelar o dia", que conta o dia como feito (`habitStreakService.js:16`), e não é a mesma coisa.
10. **Mudar o horário do compromisso** troca a série inteira, inclusive as quartas que já passaram: a edição substitui todos os campos de uma vez (`eventController.js:104-120`) e o compromisso não tem "só esta ocorrência" nem lista de datas de exceção (`Event.js`).
11. **Apagar o hábito de vez** apaga todas as marcações e o histórico (`habitController.js:348-350`). Arquivar mantém (`habitController.js:302-334`).
12. **Cada peça conta o tempo de um jeito.** O compromisso calcula o dia em horário universal (`calendario-web/backend/src/utils/recurrence.js:4-7`); hábito e tarefa usam São Paulo (`calendario-web/backend/src/utils/dayKey.js`). A semana do hábito começa no domingo (`weekStartKey`, em `dayKey.js`); a da tarefa, na segunda (`taskItemResetService.js:7-10`).
13. **O resumo da semana contaria a mesma ida duas vezes**: uma como hábito (`summarizeHabits`, `calendario-web/backend/src/controllers/weeklySummaryController.js:12-51`) e outra como tarefa concluída (`summarizeTasks`, `:74-86`).

Dois achados da leitura, sem execução (a confirmar com os testes da missão 1):

- `habitStreakService.js:10` usa `dayKeyFromDate`, que `utils/dayKey.js:54` não exporta. Hábito quinzenal que não é desafio falharia no julgamento (`:84`). A correção está prevista em `chat-inicio` ou `fila-de-avisos` (`costuras.md`).
- `habitStreakService.js:102` grava `currentStreakStartDay` no hábito, mas esse campo não está declarado em `Habit.js`. O início de cada sequência no histórico provavelmente se perde (`:129` usa o dia da quebra no lugar).

## Resultado

- Existe o registro `Routine` (a rotina): guarda a regra uma vez só (nome, dias da semana, hora, de quem é, semanas puladas) e aponta para o compromisso, o hábito e a tarefa que ela criou.
- Um pedido só, pelo chat ou pela rota, cria os três já ligados, e o par recebe **um** aviso.
- O "feito" verdadeiro é a marcação diária do hábito. A tarefa da rotina mostra "feita" lendo essa marcação. O compromisso continua sem "feito".
- Na faixa "hoje" a rotina aparece **uma vez** ("15:00 Psicólogo", com a sequência), e um toque marca.
- A rotina gera **um aviso só**: a linha no resumo da manhã e o aviso de 1 hora antes. O compromisso de rotina nasce sem os lembretes de 5, 3 e 1 dia, e o hábito de rotina nasce sem horário de lembrete.
- A semana é a unidade: fazer em outro dia da mesma semana conta; marcar com atraso, dentro da semana, recalcula a sequência; pular uma semana não conta nem quebra.
- Mudar o dia ou a hora da rotina não mexe no passado.
- Apagar a rotina remove o compromisso e a tarefa e arquiva o hábito, com todo o histórico.
- A rotina é de uma pessoa só. Quando o pedido é dos dois, o robô cria duas rotinas, uma de cada um (decisão do usuário em 17/12/2026).
- O resumo da semana conta a rotina uma vez.

### Como cada achado do roadmap é resolvido

| Achado do roadmap | Onde está hoje | O que esta tarefa faz |
|---|---|---|
| A marcação só vale para hoje ou ontem, e a sequência é julgada à meia-noite sem recálculo | `habitCheckinController.js:34-42`, `server.js:37-43`, `habitStreakService.js:154-183` | Em hábito de rotina, vale qualquer dia da semana corrente até hoje. A sequência da rotina é **recalculada a partir das marcações** toda vez que algo muda, por uma função só; o julgamento da meia-noite deixa de julgar esse hábito pelo dia |
| A tarefa semanal não tem dia: zera na segunda e fica pendente a semana toda | `TaskItem.js:7-21`, `taskItemResetService.js:45` | A tarefa da rotina não guarda o seu próprio "feita": o estado é lido das marcações da semana. O zerar da segunda não a afeta |
| Compromisso semanal avisaria 5, 3 e 1 dia antes toda semana, e nunca no dia | `Event.js:49-56`, `eventController.js:67` | O compromisso de rotina nasce com a lista de antecedências vazia de verdade, e o aviso da rotina é o de 1 hora antes |
| Editar o compromisso troca a série inteira, inclusive o passado | `eventController.js:104-120` | Mudar a regra da rotina encerra a série antiga ontem e abre uma série nova a partir de hoje. Pular uma semana grava a data como exceção do compromisso |
| O compromisso conta o dia em horário universal; hábito e tarefa, em São Paulo. A semana do hábito começa no domingo e a da tarefa na segunda | `recurrence.js:4-7`, `dayKey.js`, `taskItemResetService.js:7-10` | Toda conta da rotina usa o dia de São Paulo. A rotina tem uma definição de semana só (pergunta 1), usada para o hábito, a tarefa e o pulo |
| Criar os três dispararia até 3 avisos ao par; o resumo semanal contaria a mesma coisa duas vezes | controllers de evento, hábito e tarefa; `weeklySummaryController.js:12-86` | A rotina é criada por uma ação só, que avisa uma vez. No resumo, a tarefa da rotina não entra na conta de tarefas |
| Apagar um hábito hoje apaga todo o histórico dele | `habitController.js:348-350` | Apagar a rotina arquiva o hábito. "Apagar de vez" um hábito que pertence a uma rotina passa a ser recusado |

## Decisões já tomadas

- Hábito e tarefa continuam sendo coisas separadas, ligadas entre si.
- Um pedido como "ir no psicólogo toda quarta às 15h" cria compromisso, hábito e tarefa conectados; marcar um resolve os outros.
- Pular uma semana não conta nem quebra a sequência; fazer em outro dia da mesma semana conta.
- A rotina gera um aviso só: entra no resumo da manhã e avisa 1h antes do horário.
- O registro `Routine` guarda a regra uma vez só e escreve no compromisso, no hábito e na tarefa. O desfazer aponta para ele.
- O "feito" verdadeiro é o registro diário do hábito; a tarefa mostra "feita" lendo esse registro; o compromisso não tem "feito".
- Na faixa "hoje" a rotina aparece uma vez só.
- O que o robô cria: tem hora marcada, vira compromisso; repete pelo menos toda semana e é algo que a pessoa faz, vira hábito; a tarefa só acompanha quando há hábito com compromisso. "Beber água todo dia" é só hábito; "aniversário da X" é só compromisso anual; "academia seg/qua/sex 7h" são os três.
- O robô pergunta só quando falta a hora ou quando não dá para saber de quem é.
- Apagar a rotina remove compromisso e tarefa e arquiva o hábito, sem perder o histórico.
- O tipo "vez alternada" já saiu (tarefa `sem-vez-alternada`).
- Fora do escopo do roadmap: rotina conectada para os hábitos de casal, na primeira versão.
- Respostas do usuário sobre a Entrega 1 (17/12/2026) que trazem trabalho para cá:
  - **O aviso "foi?" vem para esta tarefa, completo.** Ele saiu de `avisos-essenciais`. Completo quer dizer: registra a resposta; numa rotina, "Fui" marca o hábito; em qualquer compromisso, "Não fui" faz o robô perguntar se remarca.
  - **Desfazer marcação de hábito depois que o dia virou** também vem para cá: o desfazer vale 3 dias (com um toque) e depois com confirmação, e para o hábito isso depende de refazer a sequência.
  - Acabou o convite; todo compromisso é dos dois, menos o dito como de uma pessoa só (`Event.onlyFor`). O compromisso de uma rotina nasce só do dono da rotina.
  - Tarefa concluída não avisa uma a uma; só o bloco fechado avisa. A tarefa de rotina, que não é diária com período, não entra em bloco nenhum.
- De `costuras.md`: as ações moram em `services/actions/`, cada uma devolve o necessário para desfazer (`undoAction`) e avisa a fila por `itemChanged`; ação do robô não gera o aviso "novo evento" ao par; tudo novo carrega `team`; todo cálculo de dia usa `utils/dayKey.js`.

## Restrições e notas

- **Primeiro corte entregável: missões 1 a 15.** Com elas, "psicólogo toda quarta às 15h" no chat cria a rotina; ela aparece uma vez na faixa "hoje"; marcar ali marca o hábito e a tarefa aparece feita; sai um aviso só; apagar a rotina não perde o histórico. Nesse corte a sequência ainda segue a regra antiga do dia (faltar na quarta quebra). O segundo bloco (missões 16 a 23) traz a semana: outro dia conta, atraso recalcula, pular não quebra. O terceiro (24 a 26) traz mudar a regra e os casos que completam.
- **A sequência da rotina é uma conta, não um contador.** Para hábito de rotina, uma função pura recebe a regra, as semanas puladas, as marcações e o dia de hoje, e devolve a sequência: anda pelas semanas de trás para frente; semana pulada é ignorada; semana cheia soma; semana fechada e incompleta para a contagem; a semana corrente nunca quebra. "Recalcular" é só chamar a função de novo. O resultado é gravado nos mesmos campos que a tela já lê (`currentStreak`, `bestStreak`).
- **A tela soma 1 por conta própria.** `displayStreak` (`calendario-web/frontend/src/features/habitos/habitUtils.js:108-119`) soma 1 quando hoje está completo e ainda não foi julgado. Em hábito de rotina o número do servidor já está recalculado; a tela mostra como veio.
- **Pular não é congelar.** O congelamento de dia conta como feito (`habitStreakService.js:16`). A semana pulada não conta. Por isso o pulo não usa `freezeDays`; fica em `Routine`.
- **A exceção de data no compromisso.** Para a quarta pulada sumir do calendário e não gerar aviso, o compromisso ganha uma lista de datas puladas, respeitada pela conta de repetição do servidor (`utils/recurrence.js`) e pela cópia dela nas telas (`calendario-web/frontend/src/lib/recurrence.js`). A verdade do pulo é a `Routine`; o compromisso recebe a data por escrito, como o roadmap descreve. `calendario-enxuto` pode usar a mesma lista para "apagar só este dia"; quem chegar primeiro cria.
- **Mudar a regra sem mexer no passado.** O compromisso tem uma regra só. Quando o dia ou a hora da rotina mudam, o compromisso antigo ganha data de fim (ontem) e nasce um novo a partir de hoje. A rotina aponta para o atual e lembra dos anteriores, para apagar todos quando ela for apagada. As marcações do hábito são por dia e não mudam.
- **As peças não são mexidas por fora.** Dia, hora e nome do compromisso, do hábito e da tarefa de uma rotina só mudam pela rotina. As rotas antigas recusam essas mudanças com uma mensagem que aponta a rotina. Cor, descrição e anexos do compromisso continuam livres.
- **Marcar pela tarefa é marcar o hábito.** Alternar a tarefa da rotina chama `checkinHabit` para hoje (ou remove a marcação de hoje). Não sai o aviso "tarefa concluída" além do que a marcação do hábito já gera.
- **Aviso único, na prática.** `avisos-essenciais` já deixa o compromisso semanal só com a linha do resumo da manhã e o `A.1h`. Aqui: (1) o aviso de 1 hora da rotina é um tipo próprio, provisório, `A.rotina-1h`, cujo item é a rotina, para que o botão "Feito" marque o hábito e para que o aviso seja cancelado quando a semana já está feita ou pulada; (2) o compromisso de rotina não gera `A.1h`, `A.15min` nem `A.na-hora`; (3) o hábito de rotina não gera `B.na-hora` nem `B.sequencia-em-risco`; (4) os resumos contam a rotina uma vez. Quem não marcou vê a rotina aberta na faixa "hoje" e no fechamento do dia. O "foi?" da rotina só sai se ela ainda não foi marcada uma hora depois do horário (ver o item seguinte e a pergunta 5).
- **O aviso "foi?" (`A.foi`).** Regras deste plano:
  - Sai 1 hora depois do horário do compromisso (não há hora de fim). Vale por 3 horas. Só compromisso com hora. Não toca dentro do silêncio da noite: não é aviso de hora marcada.
  - Quem recebe: os mesmos do compromisso (os dois, ou só a pessoa de `onlyFor`).
  - Compromisso comum que repete por dia ou por semana e não é rotina: não tem "foi?" (seria um por dia).
  - Botões: "Fui" (`done`) e "Não fui" (`no`). O código `no` nasce aqui; a rota de `botoes-no-aviso` já aceita código novo.
  - A resposta fica guardada por compromisso, dia e pessoa, num registro pequeno novo (nome proposto: `EventAttendance`). É o que a faixa "hoje" e o resumo da semana podem ler depois.
  - Compromisso comum: "Fui" só registra. "Não fui" registra e faz o robô perguntar na conversa "Quer remarcar?" (pergunta em aberto comum, de 1 hora, sem palpite: sem resposta, nada muda). A resposta com dia e hora chama `updateEvent`, de `acoes-restantes`; se aquela tarefa ainda não existir, o robô só registra e diz que dá para mudar pelo calendário.
  - Rotina: "Fui" marca o hábito do dia (é o mesmo que marcar pela faixa). "Não fui" não quebra nada na hora: a semana continua aberta até domingo, e o robô pergunta "Vai em outro dia desta semana ou pula a semana?".
  - Se a rotina já foi marcada antes de o aviso sair, ele é cancelado.
- **Desfazer marcação de hábito com mais de um dia.** Hoje `undoAction` recusa quando o dia já foi julgado (`acoes-do-robo`). Aqui a recusa sai: para hábito de rotina, a sequência já é uma conta refeita a cada mudança; para hábito comum, entra uma função que refaz a sequência daquele hábito a partir das marcações, chamada só quando uma marcação de dia já julgado é desfeita ou apagada. O hábito comum continua sendo julgado à meia-noite como hoje.
- **O aviso ao par, uma vez.** Enquanto `catalogo-completo` não existir, a criação da rotina chama `notifyPartner` uma vez ("Nova rotina"); depois, entrega o fato uma vez à porta única que aquela tarefa cria (`services/notify/partnerActivity`). As três criações internas não avisam ninguém.
- **Criar três registros não é uma operação só no banco.** Se a segunda ou a terceira criação falhar, a ação apaga o que já criou e devolve o erro. A confirmar se o banco de produção aceita transação; o plano não depende disso.
- **Rotina de uma pessoa**: o hábito nasce do tipo Individual, com dono; a tarefa, na lista do dono. O compromisso aparece no calendário dos dois, como todo compromisso.
- **Tolerância de faltas.** O hábito de rotina nasce com zero faltas toleradas por semana (`maxMissesPerWeek`, `Habit.js:110`); o que absorve imprevisto é "outro dia da semana" e "pular a semana".
- **Só repetição semanal.** Rotina é "pelo menos toda semana", com dias da semana. Quinzenal e mensal continuam sendo compromisso comum.
- **Desfazer.** Desfazer a criação da rotina vale pela mesma regra das outras ações (prazo e "ninguém mexeu"); se o hábito já tiver marcação, ele é arquivado em vez de apagado.
- **O robô e os hábitos sem hora.** "Beber água todo dia" (só hábito) exige uma ação de criar hábito, que hoje não existe em `services/actions/`. É a missão 26, a primeira a ser cortada se o prazo apertar.
- **Verificação "build"**: no backend não há build; "verify: build" lá é `npm test` inteiro em `calendario-web/backend`. No frontend, `npm test` e `npm run build` em `calendario-web/frontend`. Nunca rodar o servidor com o `.env` do projeto, que aponta para o banco de produção.

## Perguntas em aberto

**Respostas do usuário na segunda rodada (17/12/2026).** Onde o texto deste plano disser outra coisa, vale o que está aqui.

- 1: (B) semana de segunda a domingo. 2: (A) semanas cheias seguidas. 3: (A) marcar com atraso dentro da semana atual. 5: (A) "foi?" só se não marcou. Já eram os valores do plano.
- 4: **(B) pedido dos dois cria duas rotinas, uma para cada** (antes A). O calendário mostra os dois compromissos, cada um com `onlyFor` do seu dono. Já no plano: Missão 13 (o UC13 ganha o caso "nós dois" e o desfazer das duas).
- Desfazer marcação de hábito depois que o dia virou: confirmado (até 3 dias, com o recálculo).

**1. Quando começa a semana da rotina?** Hoje o hábito conta de domingo a sábado e a tarefa, de segunda a domingo.

- **A. Domingo a sábado.** Custo: nenhum no hábito; a tarefa da rotina "vira" num dia diferente das outras tarefas semanais, e o resumo semanal (segunda a domingo, no plano de `catalogo-completo`) corta a semana no meio.
- **B. Segunda a domingo.** Custo: nenhum a mais, porque a rotina tem a sua própria conta de semana; fazer no domingo ainda salva a semana.
- **C. Sete dias a partir do dia marcado** (quarta a terça). Custo: médio; cada rotina teria a sua semana, e rotina de três dias fica sem regra clara.
- **Recomendação**: B.
- **Valor provisório**: B.

**2. O que o número da sequência conta numa rotina?**

- **A. Semanas cheias seguidas** ("Psicólogo: 12 semanas"). Custo: nenhum; numa rotina de três dias, fazer dois de três fecha a semana incompleta e zera.
- **B. Vezes feitas seguidas** ("Academia: 36 vezes"). Custo: pequeno; número maior e mais animador, mas uma semana pulada no meio fica difícil de explicar.
- **C. Semanas, aceitando uma falta por semana em rotinas de três dias ou mais.** Custo: pequeno; uma regra a mais para explicar.
- **Recomendação**: A.
- **Valor provisório**: A.

**3. Até quando dá para marcar com atraso?** O roadmap supõe "qualquer dia da semana corrente".

- **A. Qualquer dia da semana corrente, até hoje.** Custo: nenhum a mais; é a suposição do roadmap.
- **B. A semana corrente e a anterior.** Custo: pequeno; uma semana já fechada como incompleta pode "voltar a valer" dias depois, e a sequência muda para trás.
- **C. Só hoje e ontem, como hoje.** Custo: nenhum; contraria "fazer em outro dia da mesma semana conta" para quem esquece de marcar.
- **Recomendação**: A.
- **Valor provisório**: A.

**4. E quando o pedido é dos dois ("nós dois vamos na academia seg/qua/sex 7h")?** O roadmap supõe rotina de uma pessoa só nesta versão.

- **A. Cria para quem pediu e o robô diz que o par pede a dele.** Custo: nenhum; o par precisa mandar uma mensagem.
- **B. Cria duas rotinas, uma para cada.** Custo: pequeno; o calendário mostra o mesmo compromisso duas vezes.
- **C. Rotina de casal de verdade** (um compromisso, um hábito Sincronizado, uma tarefa dos dois). Custo: alto, cerca de 6 missões a mais; o roadmap deixou fora do escopo.
- **Recomendação**: A.
- **Valor provisório**: A.

**5. Uma rotina também recebe o "foi?"?** Pergunta nova (17/12/2026): o "foi?" veio para esta tarefa, e a decisão anterior era "a rotina gera um aviso só".

- **A. Sim, mas só se ela não foi marcada até 1 hora depois do horário.** "Fui" marca o hábito. Custo: 1 missão; quem não marca recebe dois avisos por rotina no dia.
- **B. Não; rotina fica só com o aviso de 1 hora antes.** Custo: nenhum; quem esquece de marcar só é lembrado no fechamento do dia.
- **C. Sim, no lugar do aviso de 1 hora antes.** Custo: 1 missão; a rotina perde o lembrete antes do horário.
- **Recomendação**: A, porque é o caso em que a resposta vira "feito" de verdade.
- **Valor provisório**: A.
## Onde cada coisa mora

- **Registro `Routine`** — novo, em `calendario-web/backend/src/models/` (nome de `costuras.md`). Campos: espaço do casal, dono, nome, dias da semana, hora, semanas puladas, compromisso atual, compromissos anteriores, hábito, tarefa, quem criou, arquivada.
- **Ligação nas três peças** — estender `Event.js`, `Habit.js` e `TaskItem.js` com a referência à rotina; `Event.js` ganha também a lista de datas puladas.
- **Criar compromisso** — reaproveitar `createEvent`, de `services/actions/`, estendendo para aceitar "sem antecedências".
- **Marcar hábito** — reaproveitar `checkinHabit`, estendendo a janela de dias para hábito de rotina.
- **Criar, mudar, apagar e pular** — novo, em `services/actions/`: `createRoutine`, `updateRoutine`, `deleteRoutine`, `skipRoutineWeek` (nomes propostos). Cada uma devolve o necessário para desfazer e chama `itemChanged` uma vez.
- **Desfazer** — estender `undoAction` com o item "rotina".
- **Estado da rotina na semana** (quantas vezes feitas, quantas esperadas, pulada ou não, feita hoje) — novo, função pura ao lado do registro; usada pela lista de tarefas, por `getToday`, pelo catálogo de avisos e pela sequência.
- **Sequência da rotina** — nova função pura; `calendario-web/backend/src/services/habitStreakService.js` é estendido para pular o julgamento por dia nos hábitos de rotina e chamar a função nova. O campo `currentStreakStartDay` passa a existir em `Habit.js`.
- **Semana** — estender `calendario-web/backend/src/utils/dayKey.js` com "início da semana na segunda" (hoje a função está escondida dentro de `taskItemResetService.js:7-10`): extrair de lá.
- **Datas de um compromisso em dia de São Paulo** — reaproveitar a função que `avisos-essenciais` extrai ao lado de `utils/recurrence.js`.
- **Repetição com datas puladas** — estender `calendario-web/backend/src/utils/recurrence.js` e `calendario-web/frontend/src/lib/recurrence.js`.
- **Tarefa que lê a marcação** — estender a leitura de tarefas (`list`, em `taskItemController.js:37-56`) e a alternância (`completeTask`, em `services/actions/`).
- **Travas nas rotas antigas** — estender `eventController.js` (editar, apagar), `habitController.js` (editar, arquivar, apagar de vez) e `taskItemController.js` (editar, apagar).
- **Rotas** — novas: `routes/routineRoutes.js` e `controllers/routineController.js`, ligadas em `calendario-web/backend/src/app.js` junto das outras.
- **Faixa "hoje"** — estender `getToday` (de `chat-inicio`) e `calendario-web/frontend/src/features/inicio/` para a linha de rotina.
- **Aviso** — estender `services/notify/catalog.js` com `A.rotina-1h` e com as exclusões das peças; estender `buildMorningSummary` para contar uma vez.
- **Robô** — estender a tabela de tipos de ação e as frases de `services/bot/`, o `interpret` e o arquivo de frases de `backend/evals/`.
- **Resumo da semana** — estender as contas da semana (hoje em `weeklySummaryController.js:12-86`; `catalogo-completo` as leva para um serviço).
- **Telas** — estender `HabitCard.jsx` e `habitUtils.js` (Hábitos), `TarefaItemRow.jsx` (Tarefas), `EventListItem.jsx` (Calendário) e `calendario-web/frontend/src/services/api.js`.

## Especificação de tela

A rotina não ganha uma tela de módulo; ela aparece dentro das telas que já existem. **Antes das missões de tela (14, 15 e 21) existe um protótipo descartável, que o dono do projeto precisa aprovar**, com os dados de mentira "Psicólogo, quarta 15h" e "Academia, seg/qua/sex 7h", nos tokens reais, claro e escuro, em 390 px. A escolha fica anotada neste arquivo.

Comum às variações: na faixa "hoje", uma linha só, "15:00 Psicólogo", com a sequência e o ponto-cruz na cor do dono quando feita; um selo discreto "rotina" no cartão do hábito, na linha da tarefa e no compromisso do calendário; a semana desenhada com os dias da rotina destacados e a marcação feita em outro dia aparecendo como válida.

- **Variação A — tudo no cartão do hábito.** O cartão de Hábitos da rotina mostra a semana, deixa tocar em qualquer dia até hoje para marcar, e tem um menu com "Pular esta semana", "Mudar dia ou hora" e "Apagar rotina". Vale mostrar porque não cria nada novo: o hábito é o dono do "feito".
- **Variação B — uma folha da rotina.** Tocar na rotina em qualquer lugar (faixa, hábito, tarefa, calendário) abre a mesma folha de baixo, com a semana, a sequência e as três ações. Vale mostrar porque a pessoa não precisa saber em qual módulo a rotina "mora".
- **Variação C — telas só mostram; quem muda é o chat.** As telas mostram o selo e deixam marcar; pular, mudar e apagar são pedidos ao robô ("essa semana não vou no psicólogo"). Vale mostrar porque é a mais barata e combina com a direção do app.

O protótipo precisa responder: como fica a semana pulada (sem parecer falha); como a tarefa da rotina mostra "2 de 3"; o que aparece ao tentar apagar o hábito de uma rotina; e o texto que explica que apagar a rotina guarda o histórico.

## Plano de testes

Backend (jest, banco de mentira em memória, hora "agora" passada como parâmetro):

- **UC1** — rede de segurança da sequência de hoje: hábito de dias marcados completo soma, falta tolerada não soma nem quebra, falta além da tolerância quebra, dia não esperado é ignorado; hábito quinzenal não falha. `tests/unit/services/habitStreakService.test.js` e `tests/integration/services/habitStreakEvaluation.test.js`. Missão 1.
- **UC2** — arquivar mantém as marcações; apagar de vez leva tudo (como é hoje). `tests/integration/controllers/habitController.test.js`. Missão 2.
- **UC3** — `Routine`: exige espaço do casal, dono, dias e hora; as três peças aceitam a referência. `tests/integration/models/routine.test.js`. Missão 3.
- **UC4** — criar compromisso com lista vazia de antecedências grava vazia; sem informar, continua 5, 3 e 1. `tests/integration/controllers/eventController.test.js` (de `acoes-do-robo`). Missão 4.
- **UC5** — `createRoutine` cria compromisso semanal, hábito Individual nos mesmos dias e tarefa semanal na lista do dono, todos ligados e no dia certo de São Paulo (pedido feito às 22h não cai no dia seguinte); falha no meio não deixa peça solta. `tests/integration/services/actions/routine.test.js`. Missão 5.
- **UC6** — criar a rotina grava um aviso ao par, não três; chama `itemChanged` uma vez; vinda do robô grava um `BotAction` de rotina e nenhum "Novo evento". Mesmo arquivo. Missão 6.
- **UC7** — marcar o hábito faz a tarefa da rotina aparecer feita na leitura; alternar a tarefa cria ou remove a marcação de hoje; a virada de segunda não muda o estado lido. `tests/integration/services/actions/routineCheckin.test.js`. Missão 7.
- **UC8** — `deleteRoutine` apaga compromissos e tarefa, arquiva o hábito e mantém todas as marcações; apagar de vez o hábito de uma rotina é recusado; mudar dia ou hora de uma peça por fora é recusado. `tests/integration/services/actions/routine.test.js`. Missão 8.
- **UC9** — desfazer a criação: sem marcação, as três peças somem; com marcação, o hábito fica arquivado; depois que alguém mexeu, é recusado. `tests/integration/services/actions/undo.test.js`. Missão 9.
- **UC10** — rotas: criar, listar e apagar; sem login é recusado; um casal não vê nem apaga rotina de outro. `tests/integration/controllers/routineController.test.js`. Missão 10.
- **UC11** — `getToday` numa quarta: a rotina aparece uma vez, com hora e sequência; o compromisso, o hábito e a tarefa dela não aparecem soltos; na quinta não aparece. `tests/integration/services/today.test.js` (de `chat-inicio`). Missão 11.
- **UC12** — avisos: a rotina planeja um `A.rotina-1h` no instante certo; o compromisso dela não planeja `A.1h`, `A.15min` nem `A.na-hora`; o hábito dela não planeja avisos da família B; semana já feita ou pulada cancela; o resumo da manhã conta uma linha. `tests/integration/services/notify/routine.test.js`. Missão 12.
- **UC13** — robô: "psicólogo toda quarta às 15h" cria rotina; sem hora, pergunta a hora; sem dar para saber de quem é, pergunta; "nós dois vamos na academia seg/qua/sex às 7h" cria duas rotinas, uma de cada um, numa ação só, e o desfazer apaga as duas; "aniversário da Ana" continua só compromisso anual. `tests/integration/services/bot/routine.test.js`, com a IA de mentira. Missão 13.
- **UC14** — sequência por semana (função pura): semana cheia soma; semana pulada não soma nem quebra; semana fechada incompleta zera; semana corrente incompleta não zera; rotina de três dias com as três em dias trocados conta. `tests/unit/services/routineStreak.test.js`. Missão 16.
- **UC15** — marcar hábito de rotina: aceita segunda desta semana numa sexta; recusa dia futuro e dia da semana passada; hábito comum continua só hoje e ontem. `tests/integration/controllers/habitCheckinController.test.js`. Missão 17.
- **UC16** — recálculo: marcar na sexta a quarta esquecida muda a sequência na hora; desmarcar desfaz; o julgamento da meia-noite não quebra a rotina numa quinta sem marcação na quarta. `tests/integration/services/routineStreakRecalc.test.js`. Missão 18.
- **UC17** — pular a semana: grava a semana, a data some da repetição do compromisso, o aviso pendente é cancelado, a sequência não muda; desfazer o pulo devolve tudo. `tests/integration/services/actions/routineSkip.test.js` e `tests/unit/utils/recurrence.test.js`. Missão 19.
- **UC20** — robô: "essa semana não vou no psicólogo" pula a semana; "fui no psicólogo ontem" marca ontem. `tests/integration/services/bot/routine.test.js`. Missão 22.
- **UC21** — resumo da semana: a ida da rotina aparece nos hábitos e não nas tarefas. `tests/integration/controllers/weeklySummaryController.test.js` (ou o teste do serviço que `catalogo-completo` criar). Missão 23.
- **UC22** — mudar a hora: a série antiga termina ontem, a nova começa hoje, as quartas passadas continuam às 15h, hábito e tarefa acompanham o nome e os dias. `tests/integration/services/actions/routineUpdate.test.js`. Missão 24.
- **UC23** — um compromisso semanal que já existe vira rotina sem duplicar o compromisso. Mesmo arquivo de `routine.test.js`. Missão 25.
- **UC24** — "beber água todo dia" cria só o hábito. `tests/integration/services/bot/routine.test.js`. Missão 26.
- **UC25** — `A.foi` de compromisso comum: sai 1 hora depois do horário, para os dois ou só para a pessoa de `onlyFor`; não sai para compromisso sem hora nem para o que repete por dia ou por semana; compromisso apagado ou com a hora mudada cancela ou replaneja; não sai dentro do silêncio. `tests/integration/services/notify/attendance.test.js`. Missão 27.
- **UC26** — resposta: "Fui" e "Não fui" gravam o registro por compromisso, dia e pessoa, uma vez só; responder de novo troca a resposta; ninguém responde por outro casal. Mesmo arquivo. Missão 28.
- **UC27** — "Não fui" num compromisso comum abre a pergunta "Quer remarcar?" para quem respondeu; a resposta com dia e hora muda o compromisso; sem resposta em 1 hora, nada muda e nada é gravado por palpite. `tests/integration/services/bot/attendance.test.js`. Missão 29.
- **UC28** — rotina: o "foi?" só sai se a rotina não foi marcada até 1 hora depois do horário; "Fui" marca o hábito do dia e a tarefa aparece feita; "Não fui" não quebra a semana e abre a pergunta de outro dia ou pular. `tests/integration/services/notify/routine.test.js`. Missão 30.
- **UC29** — desfazer marcação de hábito de dois dias atrás: a marcação some e a sequência é refeita, em hábito de rotina e em hábito comum; com mais de 3 dias, pede confirmação antes; marcação com reação do par continua recusada. `tests/integration/services/actions/undo.test.js` (arquivo de `acoes-do-robo`). Missão 31.

Frontend (vitest, funções puras):

- **UC18** — a repetição da tela pula as datas marcadas como puladas. `calendario-web/frontend/src/lib/recurrence.test.js`. Missão 20.
- **UC19** — `displayStreak` não soma 1 em hábito de rotina; a semana de uma rotina marca como válido o dia trocado. `calendario-web/frontend/src/features/habitos/habitUtils.test.js`. Missão 21.

Testes que já existem e precisam continuar passando: `tests/unit/services/habitStreakService.test.js`, `tests/unit/utils/recurrence.test.js`, `tests/unit/utils/dayKey.test.js`, `tests/integration/controllers/taskItemController.test.js`, `taskItemResetOnRead.test.js`, `tests/integration/services/taskItemResetService.test.js`, `eventTime.test.js`, `weeklySummaryController.test.js`; os testes de `acoes-do-robo` (rotas de compromisso e de hábito, ações, desfazer), de `cerebro-do-robo`, de `chat-inicio` (`today.test.js`), da fila e de `avisos-essenciais`; no frontend, `lib/recurrence.test.js`, `features/habitos/habitUtils.test.js`, `features/tarefas/tarefasUtils.test.js` e os demais.

## Missões

Primeiro corte (a rotina existe e funciona no dia):

- [x] Missão 1: Testes — cobrir a avaliação de sequência de hoje para hábito de dias marcados e o caso quinzenal — verify: test (UC1)
- [x] Missão 2: Testes — cobrir arquivar e apagar hábito como são hoje — verify: test (UC2)
- [x] Missão 3: Backend — registro `Routine` e a referência à rotina no compromisso, no hábito e na tarefa — verify: test (UC3)
- [x] Missão 4: Backend — `createEvent` aceita criar compromisso sem os lembretes de 5, 3 e 1 dia — verify: test (UC4)
- [x] Missão 5: Backend — `createRoutine`: cria os três ligados, de uma pessoa, no dia de São Paulo, sem deixar peça solta se falhar — verify: test (UC5)
- [x] Missão 6: Backend — a criação da rotina avisa o par uma vez, chama `itemChanged` uma vez e grava o `BotAction` quando vem do robô — verify: test (UC6)
- [x] Missão 7: Backend — a tarefa da rotina mostra "feita" lendo a marcação do hábito, e alternar a tarefa marca ou desmarca o hábito — verify: test (UC7)
- [x] Missão 8: Backend — `deleteRoutine` (compromisso e tarefa saem, hábito é arquivado com o histórico) e as travas nas rotas antigas — verify: test (UC8)
- [x] Missão 9: Backend — desfazer a criação de uma rotina por `undoAction` — verify: test (UC9)
- [x] Missão 10: Backend — rotas de criar, listar e apagar rotina, atrás do login e separadas por casal — verify: test (UC10)
- [x] Missão 11: Backend — `getToday` mostra a rotina uma vez e esconde as três peças — verify: test (UC11)
- [x] Missão 12: Backend — aviso único: tipo `A.rotina-1h`, peças da rotina sem outros avisos e resumo da manhã contando uma vez — verify: test (UC12)
- [x] Missão 13: Backend — o robô cria a rotina: tipo de ação novo, perguntas de hora e de dono, e frases de teste novas; quando o pedido é dos dois ("nós dois vamos..."), cria duas rotinas, uma de cada um, numa ação só, e o desfazer apaga as duas — verify: test (UC13)
- [x] Missão 14: Frontend — protótipo aprovado e linha da rotina na faixa "hoje", marcável com um toque — verify: build
- [x] Missão 15: Frontend — selo "rotina" no cartão do hábito, na linha da tarefa e no compromisso, com "Apagar rotina" — verify: build

Segundo bloco (a semana):

- [x] Missão 16: Backend — função da sequência por semana: cheia soma, pulada não conta nem quebra, corrente não quebra — verify: test (UC14)
- [x] Missão 17: Backend — marcar qualquer dia da semana corrente em hábito de rotina — verify: test (UC15)
- [x] Missão 18: Backend — recalcular a sequência ao marcar, desmarcar e na virada do dia; o julgamento da meia-noite deixa de julgar a rotina pelo dia — verify: test (UC16)
- [x] Missão 19: Backend — `skipRoutineWeek` e o desfazer do pulo, com a data fora da repetição do compromisso e o aviso cancelado — verify: test (UC17)
- [x] Missão 20: Frontend — a repetição das telas respeita as datas puladas — verify: test (UC18)
- [x] Missão 21: Frontend — semana da rotina no cartão do hábito, com marcar outro dia e "Pular esta semana", e a sequência sem a soma da tela — verify: test (UC19)
- [x] Missão 22: Backend — o robô pula a semana e marca um dia que passou, dentro da semana — verify: test (UC20)
- [x] Missão 23: Backend — o resumo da semana conta a rotina uma vez — verify: test (UC21)

Terceiro bloco (mudar e completar):

- [x] Missão 24: Backend — `updateRoutine`: mudar dia, hora ou nome sem mexer no passado — verify: test (UC22)
- [x] Missão 25: Backend — transformar em rotina um compromisso semanal que já existe — verify: test (UC23)
- [x] Missão 26: Backend — o robô cria só o hábito quando o pedido não tem hora — verify: test (UC24)
- [x] Missão 27: Backend — tipo `A.foi` para compromisso comum com hora: 1 hora depois, para quem recebe o compromisso — verify: test (UC25)
- [x] Missão 28: Backend — registro da resposta do "foi?" por compromisso, dia e pessoa, e os botões "Fui" e "Não fui" (código `no`) — verify: test (UC26)
- [x] Missão 29: Backend — "Não fui" faz o robô perguntar se remarca, e a resposta muda o compromisso — verify: test (UC27)
- [x] Missão 30: Backend — "foi?" da rotina: só se não foi marcada; "Fui" marca o hábito; "Não fui" pergunta outro dia ou pular — verify: test (UC28)
- [x] Missão 31: Backend — desfazer marcação de hábito de dia já julgado, refazendo a sequência (rotina e hábito comum) — verify: test (UC29)
- [x] Missão 32: Full-stack — conferência final: testes do backend, testes do frontend e build — verify: build

## Como saber que ficou pronto

1. No chat, escrever "psicólogo toda quarta às 15h". O robô responde uma vez; aparecem um compromisso no Calendário, um hábito em Hábitos e uma tarefa em Tarefas, os três com o selo "rotina", e o par recebe um aviso só.
2. Numa quarta, abrir o app: a faixa "hoje" mostra "15:00 Psicólogo" uma vez. Tocar: fica feito; em Hábitos e em Tarefas também aparece feito. Às 14h chegou um aviso; não chegou "5 dias antes" nem lembrete de hábito.
3. Numa semana, não marcar na quarta e marcar na sexta: a sequência continua. Na semana seguinte, esquecer de marcar e marcar no sábado, escolhendo a quarta: a sequência é corrigida na hora.
4. Pular uma semana: a quarta some do Calendário, não chega aviso, e na semana seguinte a sequência continua de onde estava.
5. Mudar a rotina para quinta às 16h: as quartas passadas continuam no Calendário às 15h; as próximas aparecem na quinta.
6. Apagar a rotina: compromisso e tarefa somem; o hábito vai para os arquivados com todas as marcações.

## Riscos

- **A tarefa é a mais cara do roadmap (27 missões).** Corte, nesta ordem: missão 26 (só hábito pelo chat); missão 25 (converter compromisso que já existe); missão 24 (mudar a regra: enquanto não existir, apaga-se e cria-se de novo, e o hábito antigo fica arquivado); missões 20 a 22 (pular e marcar outro dia só pela rota, sem tela nem robô). O primeiro corte (1 a 15) não é reduzido.
- **A sequência recalculada dá um número diferente do que a pessoa via.** Corte: só hábitos de rotina usam a conta nova; hábitos comuns ficam exatamente como hoje, protegidos pelos testes da missão 1.
- **Três registros para uma coisa só saem do compasso** (alguém apaga a tarefa por fora, por exemplo). Corte: as travas da missão 8; e o estado da rotina é sempre lido do hábito, então uma peça faltando não mente sobre o "feito".
- **A exceção de data mexe na conta de repetição, usada pelo calendário inteiro.** Corte: a lista vazia não muda nada (os testes de repetição que já existem provam); se der problema nas telas, a data pulada fica só sem aviso e continua aparecendo no calendário com a marca "pulada".
- **O aviso da rotina e os avisos de compromisso se duplicam** se a exclusão falhar. Corte: o UC12 fixa as exclusões; no pior caso sai um `A.1h` a mais, com a mesma etiqueta, que substitui o outro na tela.
- **A IA confunde rotina com compromisso comum.** Corte: as frases novas entram no placar de `frases-de-teste`; abaixo do corte de confiança o robô pergunta "quer que eu acompanhe como rotina?".
- **A tarefa cresceu (32 missões) com o "foi?" e o desfazer.** Corte: as missões 27 a 31 são o último bloco e não seguram a rotina; dentro dele, sai primeiro a 29 (remarcar pelo robô), ficando o "Não fui" só registrado.
- **Dois avisos por rotina** (1 hora antes e, se não marcou, o "foi?"), contra a decisão "um aviso só". Corte: a pergunta 5; na opção de não ter "foi?" em rotina, a Missão 30 sai.
- **`catalogo-completo` ainda não existe quando esta tarefa roda.** Corte: o aviso ao par usa `notifyPartner` uma vez; a troca pela porta única é uma linha.

## Entrega para as próximas

Conferido com `docs/roadmaps/app-ativo/costuras.md`:

- `Routine` — está em `costuras.md`, com o mesmo conteúdo (dias, hora, dono, semanas puladas e as referências).
- `services/actions/`, `undoAction` e `itemChanged` — usados com os nomes de lá.
- Tipo de aviso `A.rotina-1h` — segue o formato de código de `costuras.md` (letra da família, ponto, nome), mas o código em si não está lá. É provisório: `catalogo-completo` e `botoes-no-aviso` podem absorver ou renomear.
- Faltam em `costuras.md`:
  - as rotas da rotina: `POST /api/routines`, `GET /api/routines`, `PUT /api/routines/:id`, `DELETE /api/routines/:id`, `POST /api/routines/:id/skip` e a rota que desfaz o pulo;
  - as ações `createRoutine`, `updateRoutine`, `deleteRoutine` e `skipRoutineWeek`;
  - o campo de referência à rotina em `Event`, `Habit` e `TaskItem`;
  - a lista de datas puladas no compromisso (nome proposto: `Event.skippedDates`);
  - a função "estado da rotina na semana" e o "início da semana na segunda" em `utils/dayKey.js`.
- Ponto que diverge de `costuras.md`: lá, a lista de tipos de ação do `interpret` "é estendida por `acoes-restantes`". Este plano também a estende (criar rotina, pular semana, apagar rotina, criar hábito).
- Ponto que diverge do plano de `agenda-google`: ele supõe que as datas puladas ficam só na `Routine`. Aqui a `Routine` guarda as semanas puladas e o compromisso recebe as datas; `agenda-google` pode ler direto do compromisso, que é o que ele envia.
- Para `agenda-google`: a rotina gera um compromisso só; mudar a regra gera um compromisso novo e encerra o antigo (dois eventos no Google, um terminado).
- Para `calendario-enxuto`: o compromisso com selo "rotina" abre a rotina, não a edição simples; a lista de datas puladas serve para "apagar só este dia".
- Para `catalogo-completo` e `medir-avisos`: a rotina entra uma vez no "o que o parceiro fez" e uma vez nos placares.

## Notas da execução (18/12/2026)

Onde o código pediu outra coisa que o plano, valeu o código; o que mudou:

- `routineWeekState` ficou em `utils/routineWeek.js` (não em `utils/dayKey.js`); `mondayStartKey` foi para `utils/dayKey.js` (saiu a cópia de `taskItemResetService.js`).
- O aviso `A.rotina-1h` é de hora marcada (toca mesmo dentro do silêncio, como o `A.1h`). Os resumos da manhã e da noite contam a rotina em `counts.routines`.
- A marcação no hábito da rotina aceita qualquer dia da semana corrente e também ontem (para o domingo marcado na segunda não ficar de fora).
- `createRoutine` grava as três peças direto (não chama `createEvent`/`createHabit`/`createTask`), com desfazer próprio; `deleteRoutine` e `updateRoutine` não gravam ação do robô (só o app chama). `createRoutine` aceita `fromEvent` (o compromisso semanal que vira rotina).
- Rota que desfaz o pulo: `POST /api/routines/:id/unskip` com `{ week }` (a segunda-feira).
- Ação nova `createHabit` (o pedido sem hora cria só o hábito); `checkinHabit` aceita `{ now }`.
- "Foi?": `A.foi` (compromisso comum com hora, que não repete por dia ou semana) e `A.rotina-foi` (rotina não marcada), os dois 1 hora depois, grupo de som `sistema`, sem tocar no silêncio. A resposta do compromisso fica em `EventAttendance`. O "Não fui" abre uma pergunta no chat sem palpite: no compromisso, a resposta com dia e hora corrige o compromisso; na rotina, "pula" pula a semana e uma resposta com dia só fecha a pergunta (a pessoa marca quando for).
- O desfazer da marcação de dia já julgado refaz a sequência: rotina pela conta da semana; hábito comum por `recomputeHabitStreak` (repete o julgamento da meia-noite desde o dia da criação até o último dia julgado).
- Telas: o protótipo das três variações foi pulado (pedido do usuário: telas só funcionais, visual refeito depois). Ficou perto da variação A: a semana da rotina no cartão do hábito (tocar no dia marca ou desmarca, "Pular esta semana"/"Desfazer o pulo", "Apagar rotina" no lugar de arquivar); selo "rotina" no hábito, na tarefa e no compromisso; tarefa e compromisso da rotina têm "Apagar rotina". Mudar dia ou hora da rotina pela tela ficou para depois (pelo chat ou pela rota `PUT`).
- Missão 20 já estava feita por `acoes-restantes` (`isSkippedDay` em `frontend/src/lib/recurrence.js`).
- Nenhuma conversão de dados de produção: os campos novos têm valor padrão.

## Aparência

Segue a ordem de [visual.md](../../roadmaps/app-ativo/visual.md): capturas "antes", protótipo, construção, movimento, acabamento e revisão final. Skills além do padrão nesta tarefa: `motion-design` (ponto-cruz do "feito"). A tarefa só fica pronta com as capturas "depois" e sem achado que bloqueie.

## Fora do escopo

- Rotina de casal (um hábito Sincronizado ligado a um compromisso).
- Rotina quinzenal ou mensal.
- Dar "feito" ao compromisso na tela. O que existe é a resposta ao aviso "foi?", guardada à parte; mostrá-la na faixa "hoje" ou no calendário fica para depois.
- Dar dia ou hora às tarefas comuns, ou mudar a regra das tarefas semanais que não são de rotina.
- Ampliar a janela de marcação dos hábitos comuns. A sequência deles só é refeita no caso do desfazer (Missão 31); o julgamento diário continua como hoje.
- Enviar a rotina ao Google Agenda (`agenda-google`).
- Hora de fim do compromisso.
- Uma tela de módulo só para rotinas.

## Publicação (18/12/2026)

Publicada no main (7630332), deploy na VPS ok. Conferência só de leitura na produção: refazer a sequência dos 5 hábitos ativos não muda nenhuma sequência atual (3 teriam a melhor sequência maior, hoje zerada). Rotas /routines, /today e /habits respondem 200 na conta Teste. Falta: os 6 passos no celular com a conta Teste.
