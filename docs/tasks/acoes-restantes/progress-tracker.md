# Tarefa: As ações que faltam ao robô (parcela, gasto, filme, corrigir e apagar compromisso)

**Status**: Feita (pendente só o placar com a IA de verdade) · **Tipo**: Backend · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 2 · **Depende de**: cerebro-do-robo (e, por meio dela, acoes-do-robo e frases-de-teste)

## Problema

Depois da Entrega 1 o robô cria compromisso e tarefa, conclui tarefa e marca hábito. Para o resto ele responde "ainda não faço isso por aqui": quem escreve "parcela da moto paga", "gastei 54,90 no mercado", "anota Duna pra gente assistir", "muda o dentista para 16h" ou "cancela o dentista" ainda precisa abrir a tela certa. As regras dessas cinco coisas estão presas dentro das rotas (os endereços que as telas chamam), não têm "desfazer" e quase não têm teste.

## Como funciona hoje

Caso concreto: o Victor pagou a parcela da moto e quer registrar.

1. Ele abre Veículos, acha a parcela e toca em "pagar". A tela chama `POST /api/vehicle-payments/:id/pay`, que cai em `pay` (`calendario-web/backend/src/controllers/vehiclePaymentController.js:89-116`).
2. A função acha a parcela dentro do espaço do casal, muda o estado para "pago", grava a hora, registra no histórico de atividades e avisa o par.
3. Nada é lançado no Financeiro: o registro da parcela (`calendario-web/backend/src/models/VehiclePayment.js`) e o do lançamento (`calendario-web/backend/src/models/FinanceEntry.js`) não se conhecem. Se o casal também mantém "Parcela da moto" como despesa no Financeiro, ela continua em aberto lá.
4. Não existe rota para voltar a parcela para "pendente": as rotas de parcela são listar, criar, editar, pagar e apagar (`vehiclePaymentController.js:8-131`).
5. Se o Victor escrever "parcela da moto paga" no chat, o robô da Entrega 1 reconhece o pedido e responde que ainda não faz aquilo (plano de `cerebro-do-robo`, tabela de tipos de ação).

As outras quatro regras, cada uma dentro da sua rota:

- **Lançar gasto**: `create` em `calendario-web/backend/src/controllers/financeEntryController.js:98-166`. Exige tipo, descrição, valor e data; grava quem pagou como quem fez o pedido; avisa o par (159-165). Antes de gravar confere se o mês está aberto (`assertMonthOpen`, 48-57, que calcula o mês pelo relógio da máquina e não pelo horário de São Paulo). A divisão com o par gera reembolso por uma função que depende do pedido da tela (`syncReimbursement`, 59-78), e um lançamento ligado a um objetivo o faz avançar (`syncLinkedGoal`, 17-31).
- **Salvar filme**: `create` em `calendario-web/backend/src/controllers/watchlistItemController.js:20-64`. Exige título e tipo (filme, série ou jogo, linha 8); capa, gêneros e duração são opcionais e hoje vêm do formulário, que consulta a busca de capas (`calendario-web/backend/src/services/posterSearch.js`). Avisa o par (57-63). Nada impede dois itens com o mesmo título.
- **Corrigir compromisso**: `update` em `calendario-web/backend/src/controllers/eventController.js:93-139`. A edição **substitui todos os campos de uma vez** (104-120): o que não vier no pedido é zerado (a hora vira vazia, a cor vira nenhuma, os lembretes voltam para 5, 3 e 1). Não existe "mudar só a hora" nem "só esta ocorrência".
- **Apagar compromisso**: `remove` em `eventController.js:141-167`. Apaga o registro de verdade e os convites dele (148; o convite sai do app em `chat-inicio`, na Entrega 1, então quando esta tarefa roda já não há convites). O que acontece com os anexos guardados fora do banco: a confirmar.

Um efeito já visível da "substituição de tudo": arrastar um compromisso para outro dia no calendário manda o pedido sem hora, cor e lembretes (`calendario-web/frontend/src/features/calendar/MonthView.jsx:46-67` e `WeekView.jsx:47-68`), e o compromisso perde a hora e a cor. A correção da tela é de `calendario-enxuto`; a ação parcial desta tarefa é o que a torna simples.

Testes que existem em `calendario-web/backend/tests`:

- Parcela: um caso só, "marca um pagamento como pago" (`tests/integration/controllers/vehicleController.test.js:130-131`).
- Financeiro: pagar, mover e edição cruzada (`tests/integration/controllers/financeEntryController.test.js`); criar lançamento não tem caso próprio.
- Watchlist: nenhum.
- Compromisso: o horário (`eventTime.test.js`) e os casos que `acoes-do-robo` escreve antes desta tarefa (criar, listar, editar, apagar e avisos).

## Resultado

- Cinco funções novas em `calendario-web/backend/src/services/actions/`, no mesmo molde das quatro da Entrega 1: pagar parcela, lançar gasto, salvar filme, corrigir compromisso e apagar compromisso. Cada uma pode ser chamada sem um pedido de tela, devolve o resultado e o necessário para desfazer, grava `BotAction` quando vem do robô e avisa a fila por `itemChanged`.
- As cinco rotas atuais passam a chamar essas funções e respondem exatamente igual a hoje.
- `undoAction` desfaz as cinco: a parcela volta a pendente; o gasto e o filme são apagados; a correção volta os valores de antes; o compromisso apagado é recriado.
- O robô deixa de responder "ainda não faço isso" para esses cinco pedidos: faz, pergunta quando há dúvida, e a resposta tem "Desfazer".
- Vale o que o usuário decidiu para a Entrega 1 (17/12/2026): desfazer com um toque por 3 dias e, depois, com confirmação, por qualquer um dos dois; mensagem não entendida fica só com o X, sem texto; "corrigir compromisso" aceita mudar de quem ele é ("o dentista é só meu"); as ações novas não avisam o par uma a uma.
- Corrigir pelo robô muda **só o que foi pedido**: "muda o dentista para 16h" não apaga a cor nem os lembretes.
- Apagar um compromisso que se repete sempre passa por uma pergunta antes.
- Parcela paga e Financeiro passam a conversar, conforme a pergunta 1.

## Decisões já tomadas

- Entram nesta tarefa: pagar parcela de veículo, lançar gasto, salvar filme na watchlist, corrigir e apagar compromisso pelo chat.
- O robô grava nos modelos que já existem (`VehiclePayment`, `FinanceEntry`, `WatchlistItem`, `Event`). Sem migração de banco.
- Veículos fica como tela; o robô marca a parcela paga.
- A watchlist fica enxuta; o chat cria os itens.
- Correção de compromisso: pelo chat ("muda o dentista para 16h") ou tocando nele no calendário.
- Confiança alta faz e avisa, com desfazer; média pergunta; baixa ignora. A IA não decide sozinha: o código confere tudo antes de gravar.
- Do app-familia: "o que alguém já mexeu no app não se desfaz".
- De `costuras.md`: as ações moram em `services/actions/`, com `undoAction`, e avisam a fila por `itemChanged`; a lista de tipos de ação do `interpret` é estendida por esta tarefa; ação do robô não gera o aviso direto ao par, quem avisa é a fila, uma vez só; todo cálculo de dia usa `utils/dayKey.js`.

## Restrições e notas

- **Primeiro os testes, depois a extração.** As missões 1 a 4 fotografam o comportamento de hoje das rotas que vão ser mexidas. Cada extração é um commit separado e só entra com esses testes verdes.
- **Corrigir é parcial na ação e total na rota.** A função nova recebe só os campos a mudar. A rota de edição das telas continua substituindo tudo, como hoje: ela monta o conjunto completo e chama a mesma função. Assim nenhuma tela muda de comportamento nesta tarefa.
- **Compromisso que se repete.** O compromisso tem uma regra só para a série inteira. "Muda o psicólogo para quinta" muda todas as ocorrências, inclusive as passadas no calendário, e a resposta do robô diz isso com todas as letras. "Só esta semana" depende da lista de datas puladas de `habito-tarefa`; enquanto ela não existir, o robô responde que só consegue mudar a série toda.
- **Compromisso de rotina.** Se o compromisso pertence a uma rotina (`habito-tarefa`), corrigir e apagar são repassados às ações da rotina; se aquela tarefa ainda não existir, esse caso não ocorre.
- **Apagar pede cuidado em dobro.** O robô só apaga com confiança alta e um único compromisso candidato. Dois "dentistas" nos próximos dias: pergunta qual. Compromisso que se repete: sempre pergunta antes, mesmo com confiança alta.
- **Desfazer o apagar recria o registro com o mesmo identificador**, a partir da cópia guardada no `BotAction` (sem convites: eles não existem mais). O prazo é o de `acoes-do-robo`: com um toque por 3 dias; depois, com a lista do que vai mudar e confirmação. É o que o plano de `agenda-google` espera (reativar o mesmo evento, não criar outro). Se os anexos forem apagados do serviço de fotos junto com o compromisso (a confirmar ao ler `remove` na missão 4), o desfazer avisa que os anexos não voltam.
- **Qual parcela é "a parcela da moto".** O contexto que vai para a IA ganha os veículos e as parcelas pendentes (descrição e vencimento, sem valor). A regra do código: a parcela pendente mais antiga daquele veículo; se houver mais de um veículo possível ou nenhuma pendente, o robô pergunta ou diz que não achou.
- **Gasto dito no chat já está pago.** "Gastei 54,90 no mercado" vira despesa de hoje (dia de São Paulo), paga, por quem escreveu, sem divisão com o par. Como o lançamento é marcado como pago na criação: a confirmar ao ler `create` (hoje existe a rota separada `setPaid`, `financeEntryController.js:242-279`).
- **Mês fechado.** Se o mês do gasto está fechado, a ação recusa com a mesma mensagem da rota, e o robô repassa. A conferência do mês passa a usar o dia de São Paulo dentro da ação; o comportamento da rota não muda fora da virada do mês.
- **Dois gastos iguais no mesmo dia são possíveis** (duas idas ao mercado). O robô não bloqueia por conteúdo; a proteção contra envio em dobro é o identificador da mensagem, de `cerebro-do-robo`.
- **Filme repetido.** Se já existe um item com o mesmo título (sem diferenciar maiúsculas), o robô não cria outro e responde que já está na lista. Pela tela, nada muda.
- **Capa do filme.** A ação tenta preencher capa, gêneros e duração com o primeiro resultado da busca (`searchPoster` e `getDetails`, em `posterSearch.js`). Se a busca falhar, demorar ou não tiver chave configurada, o item é salvo só com o título; o aviso ao par e a resposta não esperam por isso.
- **O contexto da IA não leva valores.** O plano de `cerebro-do-robo` deixa dinheiro fora do contexto. Aqui entram só nomes: categorias do Financeiro, veículos, descrição e vencimento das parcelas.
- **Aviso ao par.** Cada ação avisa uma vez, pelo mesmo caminho que as ações da Entrega 1 estiverem usando na hora: a passagem pela fila de `avisos-essenciais` ou, se `catalogo-completo` já existir, a porta única dela (`services/notify/partnerActivity`). Nenhuma ação envia push por conta própria.
- **`itemChanged` importa aqui.** Pagar a parcela precisa cancelar os avisos de "conta vencendo"; apagar ou corrigir o compromisso precisa cancelar e refazer os avisos de hora marcada.
- **Verificação "build"**: no backend não há build; "verify: build" é `npm test` inteiro em `calendario-web/backend`. Nunca rodar o servidor com o `.env` do projeto, que aponta para o banco de produção.

## Perguntas em aberto

**Respostas do usuário na segunda rodada (17/12/2026).** Onde o texto deste plano disser outra coisa, vale o que está aqui.

- 1: (C) parcela do veículo liga com o Financeiro. Já era o valor do plano.
- 2: **(B) "cancela o psicólogo" oferece "só a próxima" ou "todas"** (antes A). Já no plano: Missão 19. Usa `Event.skippedDates`, então esta tarefa passa a depender de quem criar o campo (`habito-tarefa` ou `calendario-enxuto`); se ele ainda não existir, a Missão 19 o cria.
- 3: (B) a IA escolhe a categoria do gasto; sem certeza, sem categoria. Já era o valor do plano.

**1. Marcar a parcela do veículo como paga também mexe no Financeiro?** Vale para o robô e para o botão da tela de Veículos, que passam a usar a mesma regra.

- **A. Não; só a parcela muda, como hoje.** Custo: nenhum. O gasto com a moto não aparece no Financeiro, a menos que o casal lance à parte.
- **B. Sempre lança uma despesa nova, já paga, no Financeiro.** Custo: 2 missões. Se o casal já mantém "Parcela da moto" como despesa fixa, o gasto passa a contar em dobro.
- **C. Liga as duas coisas:** se existe no Financeiro uma despesa em aberto daquele mês com o mesmo valor, marca essa como paga; se não existe, lança uma nova. Desfazer desfaz os dois lados. Custo: 2 missões (9 e 10), mais o risco de casar com a despesa errada quando há duas de mesmo valor (nesse caso, não casa e lança nova).
- **Recomendação**: C. Resolve o achado do roadmap sem contar em dobro.
- **Valor provisório**: C. Se a resposta for A, as missões 9 e 10 saem.

**2. "Cancela o psicólogo", quando o compromisso se repete: o que o robô faz?**

- **A. Pergunta "apago todas as vezes?" e, com o "sim", apaga a série.** Custo: nenhum a mais.
- **B. Oferece "só a próxima" ou "todas".** Custo: depende da lista de datas puladas de `habito-tarefa`; sem ela, não dá para fazer.
- **C. Não apaga série pelo chat; manda abrir o calendário.** Custo: nenhum; o pedido mais comum ("essa semana não tem") fica sem resposta.
- **Recomendação**: A agora; B quando a lista de datas puladas existir.
- **Valor provisório**: A.

**3. Gasto dito no chat: em que categoria entra?**

- **A. Sem categoria.** Custo: nenhum; os relatórios por categoria ficam com um bloco "sem categoria" crescendo. (A confirmar se o lançamento aceita ficar sem categoria.)
- **B. A IA escolhe entre as categorias que o casal já tem; sem certeza, fica sem categoria.** Custo: pequeno; às vezes a categoria vem errada e precisa de correção na tela.
- **C. O robô sempre pergunta a categoria.** Custo: uma pergunta a cada gasto, que cansa.
- **Recomendação**: B.
- **Valor provisório**: B.

## Onde cada coisa mora

- **Pagar parcela** — extrair de `vehiclePaymentController.js:89-116` para `services/actions/` (nome proposto: `payVehiclePayment`). A rota fica só com ler o pedido, chamar e responder.
- **Voltar a parcela para pendente** — novo, dentro de `services/actions/`, usado só pelo desfazer.
- **Lançar gasto** — extrair de `financeEntryController.js:98-166` (nome proposto: `createFinanceEntry`), junto com `assertMonthOpen`, `syncLinkedGoal` e `syncReimbursement`, que passam a receber a pessoa e o espaço do casal em vez do pedido da tela.
- **Ligação parcela e Financeiro** — novo, em `services/actions/`: uma referência da parcela ao lançamento que ela pagou ou criou (campo novo em `VehiclePayment.js`).
- **Salvar filme** — extrair de `watchlistItemController.js:20-64` (nome proposto: `saveWatchlistItem`); reaproveitar `searchPoster` e `getDetails` de `services/posterSearch.js`.
- **Corrigir compromisso** — extrair de `eventController.js:93-139` (nome proposto: `updateEvent`), como mudança parcial.
- **Apagar compromisso** — extrair de `eventController.js:141-167` (nome proposto: `deleteEvent`).
- **Desfazer** — estender `undoAction`, em `services/actions/`, com os cinco tipos; reaproveitar a regra "alguém mexeu" e o prazo que `acoes-do-robo` definiu.
- **`BotAction`** — reaproveitar; para o apagar, a "foto de antes" guarda o compromisso inteiro, inclusive `onlyFor`.
- **Tipos de ação, conferência e frases** — estender a tabela de tipos de ação, a conferência do que a IA devolveu e o arquivo de frases de `services/bot/` (de `cerebro-do-robo`); estender a lista de tipos e o contexto do `interpret` (de `frases-de-teste`).
- **Contexto do casal** — estender o montador de contexto de `services/bot/` com veículos, parcelas pendentes e nomes de categorias.
- **Histórico de atividades** — reaproveitar `logActivity`, de `calendario-web/backend/src/services/activityLogger.js`.
- **Avisar a fila** — reaproveitar `itemChanged`, de `services/notify/queue.js`.
- **Dia de São Paulo** — reaproveitar `todayKeyInTimezone`, de `utils/dayKey.js`.
- **Frases de teste** — reaproveitar as linhas marcadas E2 do arquivo de `backend/evals/` (frases 19 a 23 e 31) e o comando `npm run eval:bot`.

## Plano de testes

Todos no backend (jest, banco de mentira em memória, chamadas reais às rotas; a IA trocada por uma resposta de mentira nos testes do robô):

- **UC1** — rota de pagar parcela como é hoje: paga e grava a hora; parcela de outro espaço não é encontrada; o par recebe o aviso; pagar duas vezes não quebra. `tests/integration/controllers/vehiclePaymentController.test.js`. Missões 1 e 5.
- **UC2** — rota de criar lançamento como é hoje: recusa sem tipo, descrição, valor ou data; mês fechado é recusado; divisão gera reembolso; lançamento ligado a objetivo o faz avançar; o par recebe o aviso. `tests/integration/controllers/financeEntryCreate.test.js`. Missões 2 e 7.
- **UC3** — rota de criar item da watchlist como é hoje: recusa sem título ou com tipo fora da lista; grava os campos opcionais; o par recebe o aviso. `tests/integration/controllers/watchlistItemController.test.js`. Missões 3 e 11.
- **UC4** — rotas de compromisso como são hoje, completando o que `acoes-do-robo` escreveu: editar sem mandar a hora apaga a hora; editar sem lembretes volta para 5, 3 e 1; editar sem mandar `onlyFor` não muda de quem é. `tests/integration/controllers/eventController.test.js`. Missões 4, 13 e 15.
- **UC5** — desfazer "pagar parcela" volta para pendente e limpa a hora. `tests/integration/services/actions/undoRestantes.test.js`. Missão 6.
- **UC6** — gasto vindo do robô: despesa de hoje pelo dia de São Paulo (às 22h não cai amanhã), paga, por quem escreveu, sem divisão; grava `BotAction`. `tests/integration/services/actions/financeEntry.test.js`. Missão 7.
- **UC7** — desfazer o gasto apaga o lançamento e devolve o objetivo ligado, se houver. `undoRestantes.test.js`. Missão 8.
- **UC8** — parcela e Financeiro: com despesa em aberto de mesmo valor no mês, essa é marcada como paga; sem, uma nova é lançada; com duas de mesmo valor, lança nova; mês fechado paga a parcela e não mexe no Financeiro; desfazer desfaz os dois lados. `tests/integration/services/actions/vehiclePaymentFinance.test.js`. Missões 9 e 10.
- **UC9** — salvar filme pelo robô: cria como "quero ver"; título que já existe não cria outro; busca de capa fora do ar salva só o título. `tests/integration/services/actions/watchlist.test.js`. Missão 11.
- **UC10** — desfazer salvar filme apaga o item; se já tem nota ou mudou de coluna, é recusado. `undoRestantes.test.js`. Missão 12.
- **UC11** — corrigir pela ação muda só o campo pedido: trocar a hora mantém cor, lembretes, repetição e anexos. `tests/integration/services/actions/updateEvent.test.js`. Missão 13.
- **UC12** — desfazer a correção volta exatamente os valores de antes. `undoRestantes.test.js`. Missão 14.
- **UC13** — desfazer o apagar recria o compromisso com o mesmo identificador e o mesmo `onlyFor`; depois de 3 dias, pede confirmação antes. `undoRestantes.test.js`. Missão 16.
- **UC14** — o desfazer é recusado, com mensagem clara, quando alguém mexeu no item depois, quando passou o prazo e quando já foi desfeito, nas cinco ações. `undoRestantes.test.js`. Missão 17.
- **UC15** — os cinco tipos saem de "ainda não faço" e passam a executar; o contexto traz parcelas pendentes e categorias só do espaço do casal, sem valores. `tests/integration/services/bot/restantes.test.js`. Missão 18.
- **UC16** — conferência e perguntas: parcela de veículo que não existe não grava; dois compromissos candidatos viram pergunta; apagar compromisso que se repete sempre pergunta; compromisso de outro espaço é descartado. Mesmo arquivo. Missão 19.
- **UC17** — cada ação, cada pergunta e cada recusa nova tem frase pronta, com valor em reais e data no formato do Brasil. `tests/unit/services/bot/replies.test.js` (de `cerebro-do-robo`). Missão 20.
- **UC18** — as frases E2 do arquivo de frases, com a IA de mentira devolvendo o esperado, produzem no banco o que a tabela diz. `tests/integration/services/bot/phrases.test.js` (de `cerebro-do-robo`). Missão 21.
- **UC19** — cada ação chama `itemChanged` com o tipo e o identificador certos e gera um aviso ao par, não dois; origem "robô" não dispara envio direto. `tests/integration/services/actions/itemChangedRestantes.test.js`. Missão 22.

Testes que já existem e precisam continuar passando sem alteração: `tests/integration/controllers/vehicleController.test.js` (em especial o caso das linhas 130-131), `vehicleMaintenanceRecurrence.test.js`, `vehicleOdometerHistory.test.js`, `financeEntryController.test.js`, `tests/integration/services/recurringFixedExpenses.test.js`, `tests/unit/financeGoalUtils` (nome exato a confirmar), `eventTime.test.js`, `tests/unit/utils/recurrence.test.js`, e todos os testes de `acoes-do-robo`, `cerebro-do-robo` e `frases-de-teste`. O caso de `cerebro-do-robo` que espera "ainda não faço isso por aqui" para esses cinco tipos (UC10 de lá) é trocado na missão 18.

## Missões

- [x] Missão 1: Testes — cobrir a rota de pagar parcela como é hoje, com aviso ao par — verify: test (UC1)
- [x] Missão 2: Testes — cobrir a rota de criar lançamento como é hoje: recusas, mês fechado, divisão, objetivo e aviso — verify: test (UC2)
- [x] Missão 3: Testes — cobrir a rota de criar item da watchlist como é hoje — verify: test (UC3)
- [x] Missão 4: Testes — completar a cobertura de editar e apagar compromisso (substituição total, "de quem é") — verify: test (UC4)
- [x] Missão 5: Extração — levar "pagar parcela" para `services/actions/` e fazer a rota chamar a função — verify: test (UC1)
- [x] Missão 6: Backend — desfazer "pagar parcela" — verify: test (UC5)
- [x] Missão 7: Extração — levar "lançar gasto" para `services/actions/`, com a forma do robô (hoje, pago, por quem escreveu) — verify: test (UC2, UC6)
- [x] Missão 8: Backend — desfazer "lançar gasto" — verify: test (UC7)
- [x] Missão 9: Backend — parcela paga conversa com o Financeiro: marca a despesa correspondente ou lança uma nova — verify: test (UC8)
- [x] Missão 10: Backend — desfazer a parcela desfaz também o lado do Financeiro — verify: test (UC8)
- [x] Missão 11: Extração — levar "salvar filme" para `services/actions/`, sem repetir título e com a capa quando a busca responde — verify: test (UC3, UC9)
- [x] Missão 12: Backend — desfazer "salvar filme" — verify: test (UC10)
- [x] Missão 13: Extração — levar "corrigir compromisso" para `services/actions/` como mudança parcial; a rota segue substituindo tudo — verify: test (UC4, UC11)
- [x] Missão 14: Backend — desfazer a correção de compromisso — verify: test (UC12)
- [x] Missão 15: Extração — levar "apagar compromisso" para `services/actions/` e fazer a rota chamar a função — verify: test (UC4)
- [x] Missão 16: Backend — desfazer o apagar, recriando o compromisso como era — verify: test (UC13)
- [x] Missão 17: Backend — recusas do desfazer nas cinco ações — verify: test (UC14)
- [x] Missão 18: Backend — os cinco tipos passam a executar no robô, com parcelas e categorias no contexto — verify: test (UC15)
- [x] Missão 19: Backend — conferência pelo código e perguntas: qual parcela, qual compromisso, e, antes de apagar um compromisso que se repete, a pergunta "só a próxima ou todas?" ("só a próxima" grava a data em `Event.skippedDates`; "todas" apaga a série; os dois se desfazem) — verify: test (UC16)
- [x] Missão 20: Backend — frases de resposta, de pergunta e de recusa das cinco ações — verify: test (UC17)
- [x] Missão 21 (parte do motor; o placar com a IA de verdade ficou pendente, ver abaixo): Backend — passar as frases E2 pelo motor inteiro e rodar o placar de novo — verify: test (UC18)
- [x] Missão 22: Backend — `itemChanged` e um aviso só ao par em cada ação — verify: test (UC19)
- [x] Missão 23: Backend — conferência final com a bateria inteira de testes — verify: build

## Execução (18/12/2026)

O que ficou no código, além do que as missões dizem:

- **Ações** em `backend/src/services/actions/`: `payVehiclePayment`, `createFinanceEntry` (com `expenseFromChat`, a forma do gasto dito no chat), `saveWatchlistItem`, `updateEvent` (parcial), `deleteEvent`, `skipEventDate` (novo, "só a próxima"), `createRecurringBill` e `payFinanceEntry` (novos, pedido da VPS). Regras do Financeiro saíram do controller para `financeRules.js`; a ligação parcela–Financeiro mora em `vehicleFinance.js`; o desfazer das ações novas mora em `undoRestantes.js`, ligado ao `undoAction`.
- **Pergunta 1 (C)**: a despesa casada é procurada no mês do **vencimento** da parcela, com o mesmo valor, em aberto, uma só. Sem ela (ou com duas), lança "Veículo: descrição" já paga, na data do vencimento. A rota da tela usa a mesma regra. Campos novos em `VehiclePayment`: `financeEntry` e `financeLink` (`marcou`/`lancou`), com padrão vazio, então não há conversão de banco.
- **Pergunta 2 (B)**: `Event.skippedDates` foi criado aqui (nem `habito-tarefa` nem `calendario-enxuto` tinham rodado). Os dias pulados saem das contas de ocorrência do servidor (`utils/recurrence.js`, `occurrenceDays`) e do calendário da tela (`lib/recurrence.js` → `isSkippedDay`, usado em `calendarUtils.js`). "Só a próxima"/"todas" são lidos pelo código, sem IA; "sim" sozinho pergunta de novo.
- **Apagar** nunca vai por palpite: pergunta vencida ou substituída não apaga nada (`NEVER_BY_GUESS` em `receive.js` e `closeWithGuess`).
- **"Qual?"**: dois compromissos de título parecido viram pergunta; a resposta volta como a ação com o item escolhido e fecha a pergunta. Mesmo esquema para "de qual veículo?".
- **Corrigir compromisso que se repete pelo robô**: a hora muda em todas as vezes; o dia só muda no semanal de um dia por semana (a série anda junto); nos outros, a resposta manda usar o Calendário.
- **Conta que se repete (pedido de 18/12/2026)**: vira no Financeiro uma série de despesas "com prazo", uma por mês, em aberto, ligadas pela primeira (`recurringRootId`); dia 31 cai no último dia dos meses curtos. "Paguei a vps" marca a mais antiga em aberto da série. O contexto da IA ganhou "Contas em aberto" (B1…, nome e vencimento, sem valor) e "Categorias de despesa". A frase 39 de `evals/phrases.js` passou de `refuse` para `createRecurringBill`.
- **Valores no contexto**: as contas e categorias novas vão sem valor. As parcelas de veículo continuam com o valor que `frases-de-teste`/`cerebro-do-robo` já mandavam (o teste delas espera o valor); tirar fica para quando alguém decidir.
- **Watchlist**: título repetido pelo robô responde "já está na lista"; a capa é buscada depois de salvar, com limite de 5 s.

- **Registrar emoção (19/12/2026, pedido do usuário, frase 41)**: `createEmotionEntry` em `services/actions/`, no mesmo molde: a rota `POST /api/emotion-entries` chama a ação; o robô registra "meio cansado hoje" para quem mandou, na faixa de agora (madrugada inclusive, sem aviso ao par); o desfazer apaga o registro (só quem registrou); a fila recebe `itemChanged` e o par, o `E.humor` pela porta única. Testes em `tests/integration/services/bot/emotion.test.js`.

Conferência final (missão 23): backend 87 suítes, 1134 testes passando; frontend 19 arquivos, 206 testes; build do frontend ok.

Pendente:

- **Placar com a IA de verdade (missão 21)**: a cota do Gemini acabou hoje. Rodar `cd calendario-web/backend && npm run eval:bot` quando a cota voltar e conferir as frases 19 a 23, 31, 38 e 39.
- **Aviso de cada vencimento da conta (VPS)**: as ações já avisam a fila (`itemChanged` com `FinanceEntry`), mas o tipo de aviso "conta vencendo" é de `catalogo-completo`, que ainda não rodou.
- **Produção**: nada a converter (campos novos com padrão). As conferências 2 a 6 de "Como saber que ficou pronto" estão cobertas pelos testes automáticos; no app de verdade, só com a conta Teste, depois do deploy.

## Como saber que ficou pronto

1. Em `calendario-web/backend`, rodar `npm test`: tudo passa, e os testes antigos de veículo, financeiro e compromisso não foram alterados.
2. Num ambiente de teste (nunca com o banco de produção), escrever no chat "parcela da moto paga": o robô diz qual parcela marcou; em Veículos ela aparece paga e, no Financeiro, o gasto aparece conforme a resposta da pergunta 1. Tocar em "Desfazer": os dois lados voltam.
3. Escrever "gastei 54,90 no mercado": o lançamento aparece no Financeiro, de hoje, pago por quem escreveu.
4. Escrever "anota Duna pra gente assistir" duas vezes: a lista tem um "Duna" só, e a segunda resposta diz que já estava lá.
5. Escrever "muda o dentista para 16h": no Calendário, o compromisso está às 16h, com a mesma cor e os mesmos lembretes de antes.
6. Escrever "cancela o dentista" e depois tocar em "Desfazer": o compromisso some e volta, igual ao que era.

## Riscos

- **Uma extração muda um detalhe que ninguém percebe.** Corte: as missões 1 a 4 vêm antes; cada extração é um commit que pode ser desfeito sozinho.
- **O robô apaga o compromisso errado.** Corte: só com um candidato único e confiança alta; série sempre pergunta; todo apagar tem desfazer. Se ainda assim errar em uso real, apagar passa a sempre perguntar antes.
- **A ligação com o Financeiro casa a despesa errada.** Corte: só casa com uma única despesa em aberto de mesmo valor no mesmo mês; qualquer dúvida, lança nova. Se der confusão, a pergunta 1 volta para A e as missões 9 e 10 são desfeitas sem tocar no resto.
- **Recriar um compromisso apagado com o mesmo identificador falha** (por exemplo, por causa de anexos). Corte: o desfazer recria com identificador novo e avisa; `agenda-google` trata como compromisso novo.
- **A busca de capa atrasa a resposta do robô.** Corte: limite de tempo curto e, estourando, salva só o título.
- **A tarefa é grande (23 missões).** Corte, nesta ordem: missões 9 e 10 (Financeiro); missão 16 (desfazer o apagar vira "não dá para desfazer, recrie pelo chat"); salvar filme inteiro (11 e 12) pode ir junto com `watchlist-enxuta`.
- **`cerebro-do-robo` entregou a tabela de tipos com outro formato.** Corte: só a missão 18 conhece a tabela.

## Entrega para as próximas

Conferido com `docs/roadmaps/app-ativo/costuras.md`:

- As cinco ações em `services/actions/` — estão em `costuras.md` como capacidades (pagar parcela, lançar gasto, salvar filme, corrigir e apagar compromisso), com devolução do necessário para desfazer e aviso à fila. Os nomes das funções não estão lá; os propostos aqui são `payVehiclePayment`, `createFinanceEntry`, `saveWatchlistItem`, `updateEvent` e `deleteEvent`.
- `undoAction` e `itemChanged` — usados com os nomes de `costuras.md`.
- A lista de tipos de ação do `interpret` estendida por esta tarefa — como `costuras.md` diz.
- Faltam em `costuras.md`: os nomes das cinco funções; a referência da parcela ao lançamento do Financeiro; e o que entra a mais no contexto do `interpret` (veículos, parcelas pendentes, nomes de categorias).
- Para `watchlist-enxuta`: `saveWatchlistItem` cria o item completo (com capa quando há), de modo que a tela pode perder o formulário grande.
- Para `calendario-enxuto`: `updateEvent` parcial é a base da edição simples por toque e da correção do arrastar; `deleteEvent` é o apagar.
- Para `botoes-no-aviso` e `catalogo-completo`: `payVehiclePayment` é a ação do botão "Paguei" nos avisos de conta.
- Para `habito-tarefa` e `agenda-google`: corrigir e apagar compromisso passam por um lugar só, onde cabe o repasse à rotina e o empurrão para o Google.

## Fora do escopo

- Mudar qualquer tela (são `watchlist-enxuta` e `calendario-enxuto`).
- "Só esta ocorrência" de um compromisso que se repete.
- Marcar uma despesa comum do Financeiro como paga pelo chat, criar receita, dividir gasto com o par ou lançar gasto em outra data pelo chat (pode entrar depois, na mesma ação).
- Dar nota a filme, mover item de coluna ou apagar item da watchlist pelo chat.
- Criar veículo, parcela ou manutenção pelo chat.
- Responder consultas ("quanto gastei este mês?").
- Os avisos de conta vencendo (`catalogo-completo`).

## Pedido do usuário (18/12/2026)

Na revisão das frases reais, o usuário confirmou que "pagamento novo, pagar vps 25 por mes prox 12 meses" deve **criar** um pagamento "VPS" de R$ 25,00 por mês pelos próximos 12 meses (com aviso de cada vencimento). Hoje não existe ação nem registro para conta recorrente fora de Veículos; em `frases-de-teste` essa frase espera `refuse` só até esta tarefa existir. Ao planejar as missões desta tarefa, incluir: criar conta a pagar recorrente (descrição, valor, dia, quantidade de meses), marcar uma ocorrência como paga ("paguei a vps"), e trocar o esperado da frase em `calendario-web/backend/evals/phrases.js` de `refuse` para a ação nova.
