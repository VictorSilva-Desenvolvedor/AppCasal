# Tarefa: Ações que o robô consegue executar

**Status**: Brainstormed · **Tipo**: Backend · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 1 · **Depende de**: nenhuma

## Problema

Hoje só dá para criar um compromisso, criar uma tarefa, concluir uma tarefa ou marcar um hábito tocando na tela certa do app. As regras de cada uma dessas quatro coisas estão escritas dentro das rotas (os endereços que o app chama), presas ao pedido que vem do aplicativo. O robô não tem como usar essas regras sem copiá-las, e nada do que é feito tem um "desfazer". Além disso, as rotas de compromisso e de hábito quase não têm teste, então mexer nelas hoje é mexer no escuro.

## Como funciona hoje

Caso concreto: o Victor marca o hábito "Academia" como feito hoje, pela tela de Hábitos.

1. A tela chama `POST /api/habit-checkins`, que cai em `create` (`calendario-web/backend/src/controllers/habitCheckinController.js:24-109`).
2. A função confere o pedido: hábito e dia obrigatórios (27-29), formato do dia (30-32), só hoje ou ontem (35-42).
3. Confere o hábito: existe, está ativo e é do mesmo espaço do casal (44-47); se é individual, só o dono marca (48-52); se é de vez alternada, só quem está na vez (53-57).
4. Trata os três jeitos de marcar: por etapa, nos hábitos colaborativos (60-69); por quantidade (70-75); simples, sem repetir no mesmo dia (76-81).
5. Grava a marcação (83-92). Se for de vez alternada, passa a vez para o outro (94-99).
6. Responde ao app (101-102) e só depois manda o "empurrãozinho" ao par (104-108), pelas funções de `calendario-web/backend/src/services/habitNudgeService.js:9-50`.

As outras três regras seguem o mesmo molde, cada uma dentro da sua rota:

- **Criar compromisso**: `create` em `calendario-web/backend/src/controllers/eventController.js:47-91`. Exige título e data (51-53), aplica os lembretes padrão de 5, 3 e 1 dia (67), registra no histórico de atividades (73-79) e avisa o par com "Novo evento" (84-90).
- **Criar tarefa**: `create` em `calendario-web/backend/src/controllers/taskItemController.js:58-119`. Confere título, tipo e dono (61-74), põe a tarefa no fim da seção (77-80), carimba o dia para ela não ser zerada na virada (92) e só avisa o par se a tarefa entrou na lista dele (109-118).
- **Concluir tarefa**: `toggle` em `taskItemController.js:244-288`. Ela **alterna**: se estava feita, desfaz; se não estava, conclui (252-253). Avisa o par se a tarefa era da lista dele (274-282) ou, uma vez por dia, quando a pessoa fecha todas as diárias (283-287 e 217-242).

Todo aviso ao par passa por `notifyPartner` (`calendario-web/backend/src/services/notificationService.js:10-35`), que grava um registro de aviso (28) e tenta enviar pelos dois caminhos de push (33-34).

Testes existentes em `calendario-web/backend/tests`:

- Tarefas: bem cobertas em `tests/integration/controllers/taskItemController.test.js` (criar, ordenar, editar, apagar). Concluir tem um caso só (linhas 129-145) e nenhum caso confere os avisos.
- Compromissos: só o horário, em `tests/integration/controllers/eventTime.test.js` (4 casos), e a repetição em `tests/unit/utils/recurrence.test.js`.
- Hábitos: só a regra de sequência, em `tests/unit/services/habitStreakService.test.js`. Nenhum teste chama a rota de marcar hábito.

## Resultado

- As quatro regras passam a existir como funções em `calendario-web/backend/src/services/actions/`, que podem ser chamadas sem um pedido do app: `createEvent`, `createTask`, `completeTask` e `checkinHabit`.
- As rotas atuais chamam essas funções e continuam respondendo exatamente igual: mesmos códigos, mesmas mensagens, mesmos avisos ao par.
- Quando quem chama é o robô, cada ação grava um registro `BotAction` com o que criou ou mudou e o valor de antes.
- Existe `undoAction`, que desfaz uma ação gravada, respeitando a regra "o que alguém já mexeu no app não se desfaz".
- Toda ação, e todo desfazer, avisa que "aquele item mudou", para a fila de avisos reagir quando ela existir.
- As rotas de compromisso e de marcar hábito ganham testes antes de qualquer mudança.

## Decisões já tomadas

- Quatro regras saem das rotas e viram funções que o robô chama, cada uma com seu desfazer: criar compromisso, criar tarefa, concluir tarefa, marcar hábito.
- Antes de mexer, escrever os testes das rotas de compromisso e de hábito.
- Cada ação avisa a fila, para cancelar ou criar avisos.
- Ação do robô não gera o aviso "novo evento" ao par; quem avisa é a fila, uma vez só.
- O robô grava nos modelos que já existem (`Event`, `TaskItem`, `HabitCheckin`). Sem migração de banco.
- Do app-familia: a regra "o que alguém já mexeu no app não se desfaz".
- Todo cálculo de dia usa o horário de São Paulo, por `utils/dayKey.js`.
- O tipo de hábito "vez alternada" sai do app, mas só na tarefa `sem-vez-alternada`, da Entrega 2. Aqui ele ainda existe e continua funcionando.

## Restrições e notas

- **A fila ainda não existe.** Esta tarefa não depende de `fila-de-avisos`. Por isso o "avisa a fila" vira um gancho: as ações anunciam "item mudou" e, por enquanto, ninguém escuta. A tarefa `fila-de-avisos` liga a fila nesse gancho.
- **Os avisos ao par de hoje ficam.** As chamadas a `notifyPartner` continuam para o que vem das rotas do app. Elas só migram para a fila nas tarefas de avisos.
- **Concluir não é alternar.** A rota de hoje alterna. Para o robô isso é perigoso: "levei o lixo" dito duas vezes desmarcaria a tarefa. A função nova recebe o estado desejado (concluída ou não). A rota continua alternando, calculando o estado contrário antes de chamar.
- **Avisos saem depois da resposta.** Hoje a rota responde e só então avisa o par, sem esperar. Os testes de aviso precisam aguardar o registro aparecer no banco, com um limite de tempo, em vez de conferir na hora.
- **Push não dispara nos testes.** Sem as chaves no ambiente, os dois envios devolvem "não enviado" sem erro (`pushService.js:19`, `fcmService.js:33`). Dá para testar os avisos pelo registro gravado, sem trocar nada por mentira.
- **Erros iguais aos de hoje.** As funções lançam erros com o mesmo código e o mesmo texto que as rotas devolvem hoje. O tratador geral de erros já devolve o corpo no mesmo formato (`calendario-web/backend/src/app.js:87-110`).
- **Desfazer marcação de hábito tem prazo natural.** A sequência é julgada às 00:05 do dia seguinte (`calendario-web/backend/src/server.js:37-43`) e não é recalculada. Por isso só dá para desfazer a marcação de um dia que ainda não foi julgado.
- **Marcação com reação do par.** Se o par já reagiu à marcação, ela conta como "alguém já mexeu" e não é desfeita sozinha.
- **Desfazer compromisso criado** apaga também os convites dele, como a rota de apagar já faz (`eventController.js:148`).
- **Como saber se alguém mexeu.** O `BotAction` guarda uma foto do item logo depois da ação. No desfazer, compara com o item de agora; se a data da última alteração for outra, alguém mexeu.
- **Hábitos que o robô não marca na Entrega 1**: os colaborativos (precisam dizer qual etapa) e os de vez alternada. A função continua aceitando os dois, porque a rota do app usa.
- **Achado ao ler o código, fora desta tarefa**: `habitStreakService.js:10` usa uma função `dayKeyFromDate` que `utils/dayKey.js:54` não exporta. Pela leitura, um hábito quinzenal que não seja desafio quebraria no julgamento da meia-noite. A confirmar com um teste; a correção está prevista em `chat-inicio`, que precisa dessa função.
- **Verificação "build" no backend**: não há etapa de build. "verify: build" significa `npm test` inteiro passando em `calendario-web/backend`.

## Perguntas em aberto

**1. Até quando dá para desfazer uma ação do robô?**
- (a) Só nos primeiros 5 minutos. Custo: simples e seguro, mas quem vê o erro uma hora depois precisa corrigir à mão.
- (b) Até o fim do dia (meia-noite de São Paulo), enquanto ninguém mexeu no item. Custo: nenhum a mais; casa com o prazo natural do hábito. **Recomendada.**
- (c) Sempre, enquanto ninguém mexeu no item. Custo: desfazer coisas antigas pode surpreender (um compromisso de semanas some) e complica a sequência de hábitos.
- Valor provisório: (b).

**2. Quando o robô cria ou conclui uma tarefa na lista do par ("Victor, leva o carro na revisão"), o par recebe aviso já na Entrega 1?**
- (a) Sim, o mesmo aviso que o app manda hoje nesses casos. Custo: nenhum; depois migra para a fila junto com os outros. **Recomendada.**
- (b) Não; aparece só na conversa do casal. Custo: o par pode não ver que ganhou uma tarefa.
- (c) Esperar a fila ficar pronta. Custo: esta tarefa passaria a depender de `fila-de-avisos`.
- Valor provisório: (a). Só o aviso "Novo evento" é cortado para o robô, como está em `costuras.md`.

**3. O empurrãozinho de hábito ("Victor já fez Academia hoje. Sua vez!") sai também quando a marcação veio do robô?**
- (a) Sim, igual a marcar pelo app. Custo: nenhum. **Recomendada**, porque o par não sabe por onde o outro marcou.
- (b) Não, até a fila existir. Custo: marcar pelo robô fica mais "mudo" do que marcar pelo app.
- (c) Só nos hábitos de casal, não nos colaborativos. Custo: uma regra a mais para explicar.
- Valor provisório: (a).

## Onde cada coisa mora

- **Criar compromisso** — extrair de `eventController.js:47-91` para `services/actions/`. A rota fica só com ler o pedido, chamar a função e responder.
- **Criar tarefa** — extrair de `taskItemController.js:58-119`, junto com a regra de período (`normalizePeriod`, linhas 14-17).
- **Concluir tarefa** — extrair de `taskItemController.js:244-288`, junto com o aviso de "dia completo" (217-242), que hoje depende do pedido do app e passa a receber quem agiu e o espaço do casal.
- **Marcar hábito** — extrair de `habitCheckinController.js:24-109`.
- **Histórico de atividades** — reaproveitar `logActivity` de `calendario-web/backend/src/services/activityLogger.js:34-48`, chamado de dentro das funções.
- **Avisos ao par** — reaproveitar `notifyPartner` (`services/notificationService.js`) e os empurrões (`services/habitNudgeService.js`), chamados de dentro das funções conforme a origem (app ou robô).
- **Zerar tarefas na virada** — reaproveitar `calendario-web/backend/src/services/taskItemResetService.js`, sem mudança.
- **Dia de São Paulo** — reaproveitar `todayKeyInTimezone` e `addDaysToKey` de `utils/dayKey.js`.
- **`BotAction`** — novo, em `calendario-web/backend/src/models/`. Guarda: espaço do casal, mensagem do robô que originou, quem pediu, tipo de ação, tipo e identificador do item, valor de antes, foto de depois, quando e por quem foi desfeita, e a marca "confira".
- **`undoAction`** — novo, em `services/actions/`.
- **Gancho "item mudou"** — novo, em `services/actions/`: `onItemChanged` para quem quer escutar. Começa sem ninguém escutando.
- **Ajuda de teste para aguardar aviso** — nova, em `calendario-web/backend/tests/helpers/`, ao lado de `db.js` e `authToken.js`.

## Plano de testes

Testes novos, com jest, banco de mentira em memória e chamadas reais às rotas (o mesmo jeito de `taskItemController.test.js`):

- **UC1** — rotas de compromisso: criar com os padrões (lembretes 5, 3 e 1; marca de repetição a partir da regra); recusa sem título ou sem data; listar só os do próprio espaço; editar e apagar recusam o que é de outro espaço; apagar leva os convites; sem login, recusa. `tests/integration/controllers/eventController.test.js`. Missão 1.
- **UC2** — criar, editar e apagar compromisso gravam o aviso ao par (categoria `event`), e não gravam aviso para quem agiu. Mesmo arquivo. Missão 2.
- **UC3** — marcar hábito simples: grava; repetir no mesmo dia é recusado; dia futuro e dia anterior a ontem são recusados; hábito arquivado ou de outro espaço não é encontrado; hábito individual de outra pessoa é recusado. `tests/integration/controllers/habitCheckinController.test.js`. Missão 3.
- **UC4** — os outros jeitos de marcar: por quantidade (exige valor, aceita vários no dia); por etapa (etapa inválida, etapa repetida); vez alternada (fora da vez é recusado; depois de marcar, a vez passa). Mesmo arquivo. Missão 4.
- **UC5** — empurrão ao par: sai quando o par ainda não fez; não sai quando já fez; apagar a própria marcação funciona e a do outro é recusada. Mesmo arquivo. Missão 5.
- **UC6** — concluir tarefa: avisa o dono quando quem concluiu foi o par; avisa "dia completo" uma vez só no dia, mesmo desmarcando e marcando de novo; criar na lista do par avisa, na própria não. `tests/integration/controllers/taskItemNotifications.test.js`. Missão 6.
- **UC7** — a função de concluir, chamada duas vezes seguidas pedindo "concluída", deixa a tarefa concluída (não alterna). `tests/integration/services/actions/completeTask.test.js`. Missão 9.
- **UC8** — ação com origem "robô" grava um `BotAction` com o valor de antes e a foto de depois; ação com origem "app" não grava. `tests/integration/services/actions/botAction.test.js`. Missão 11.
- **UC9** — desfazer "criar compromisso" e "criar tarefa" apaga o item (e os convites do compromisso). `tests/integration/services/actions/undo.test.js`. Missão 12.
- **UC10** — desfazer "concluir tarefa" volta a tarefa para pendente; desfazer "marcar hábito" apaga a marcação e, na vez alternada, devolve a vez. Mesmo arquivo. Missão 13.
- **UC11** — desfazer é recusado, com mensagem clara, quando: alguém editou o item depois; a tarefa criada já foi concluída; a marcação tem reação do par; o dia do hábito já foi julgado; passou o prazo; a ação já tinha sido desfeita. Mesmo arquivo. Missão 14.
- **UC12** — origem "robô" não grava o aviso "Novo evento"; toda ação e todo desfazer anunciam "item mudou" com o tipo e o identificador certos. `tests/integration/services/actions/itemChanged.test.js`. Missão 15.

Testes que já existem e precisam continuar passando sem alteração:

- `tests/integration/controllers/taskItemController.test.js` (todos os casos, em especial o de alternar, linhas 129-145).
- `tests/integration/controllers/taskItemResetOnRead.test.js` e `tests/integration/services/taskItemResetService.test.js`.
- `tests/integration/controllers/eventTime.test.js`.
- `tests/integration/controllers/weeklySummaryController.test.js` (lê hábitos e tarefas).
- `tests/unit/services/habitStreakService.test.js`, `tests/unit/utils/recurrence.test.js`, `tests/unit/utils/dayKey.test.js`.
- O resto da pasta `tests`, que não toca nessas regras.

## Missões

- [ ] Missão 1: Testes — cobrir as rotas de compromisso como são hoje: criar, listar, editar, apagar e recusas — verify: test (UC1)
- [ ] Missão 2: Testes — cobrir o aviso ao par nas rotas de compromisso, com a ajuda de teste que aguarda o registro do aviso — verify: test (UC2)
- [ ] Missão 3: Testes — cobrir a rota de marcar hábito simples e suas recusas — verify: test (UC3)
- [ ] Missão 4: Testes — cobrir marcar por quantidade, por etapa e na vez alternada — verify: test (UC4)
- [ ] Missão 5: Testes — cobrir o empurrão ao par e a remoção de marcação — verify: test (UC5)
- [ ] Missão 6: Testes — cobrir os avisos de criar e concluir tarefa, incluindo "dia completo" uma vez só — verify: test (UC6)
- [ ] Missão 7: Extração — levar "criar compromisso" para `services/actions/` e fazer a rota chamar a função — verify: test (UC1, UC2)
- [ ] Missão 8: Extração — levar "criar tarefa" para `services/actions/` e fazer a rota chamar a função — verify: test (UC6)
- [ ] Missão 9: Extração — levar "concluir tarefa" para `services/actions/` recebendo o estado desejado; a rota segue alternando — verify: test (UC6, UC7)
- [ ] Missão 10: Extração — levar "marcar hábito" para `services/actions/` e fazer a rota chamar a função — verify: test (UC3, UC4, UC5)
- [ ] Missão 11: Backend — criar o registro `BotAction` e gravá-lo quando a ação vem do robô — verify: test (UC8)
- [ ] Missão 12: Backend — desfazer "criar compromisso" e "criar tarefa" — verify: test (UC9)
- [ ] Missão 13: Backend — desfazer "concluir tarefa" e "marcar hábito" — verify: test (UC10)
- [ ] Missão 14: Backend — recusar o desfazer quando alguém já mexeu, quando passou o prazo ou quando já foi desfeito — verify: test (UC11)
- [ ] Missão 15: Backend — cortar o "Novo evento" para ações do robô e anunciar "item mudou" em toda ação e todo desfazer — verify: test (UC12)
- [ ] Missão 16: Backend — conferência final com a bateria inteira de testes — verify: build

## Como saber que ficou pronto

1. Em `calendario-web/backend`, rodar `npm test`: tudo passa, os testes antigos sem nenhuma alteração.
2. No app (ambiente de teste, nunca com o banco de produção), criar um compromisso, criar uma tarefa na lista do par, concluir uma tarefa e marcar um hábito: tudo se comporta como antes.
3. Conferir no sino de avisos do par que chegaram os mesmos avisos de antes ("Novo evento", "Nova tarefa", "Empurrãozinho").
4. Abrir os quatro arquivos de rota e ver que cada função ficou curta: lê o pedido, chama a ação, responde.
5. Rodar só os testes de desfazer e ler os nomes dos casos: cada regra desta tarefa aparece como um caso com nome em português.

## Riscos

- **A extração muda um detalhe de comportamento que ninguém percebe** (um texto de erro, a ordem de um aviso). Corte: as missões 1 a 6 vêm antes; cada extração é um commit separado e só entra com esses testes verdes. Se uma extração não fechar, ela é desfeita sozinha, sem afetar as outras.
- **Testes de aviso instáveis**, porque o aviso sai depois da resposta. Corte: a ajuda de teste aguarda com limite de tempo. Se ainda assim oscilar, os testes passam a chamar a função da ação direto (que pode esperar o aviso), deixando a rota só com o caminho principal.
- **O desfazer do hábito conflita com a sequência.** Corte: só se desfaz marcação de dia ainda não julgado. O recálculo de sequência fica para `habito-tarefa`.
- **A vez alternada complica o desfazer.** Corte: se devolver a vez der trabalho além do previsto, o desfazer de marcação em hábito de vez alternada passa a ser recusado com mensagem, já que o tipo sai na Entrega 2.
- **Ninguém escuta o gancho "item mudou" e ele apodrece.** Corte: o UC12 fixa o que ele anuncia; `fila-de-avisos` usa esse teste como contrato.

## Entrega para as próximas

Conferido com `docs/roadmaps/app-ativo/costuras.md`:

- Pasta `services/actions/` — está em `costuras.md`. Entrega `createEvent`, `createTask`, `completeTask` e `checkinHabit`. Cada uma recebe quem age (pessoa, espaço do casal, origem "app" ou "robô", mensagem do robô quando houver) e devolve o resultado e o necessário para desfazer. Usadas por `cerebro-do-robo`; `acoes-restantes` acrescenta as outras na mesma pasta e no mesmo molde.
- `BotAction` — está em `costuras.md`, criado por esta tarefa. Usado por `cerebro-do-robo` (desfazer por mensagem, marca "confira") e `chat-inicio` (contador "confira").
- `undoAction` — não está em `costuras.md` com esse nome. `costuras.md` põe `undo` em `services/bot/`; a proposta é: `undoAction` aqui desfaz uma ação, e o `undo` de `services/bot/` (tarefa `cerebro-do-robo`) desfaz todas as ações de uma mensagem chamando esta.
- `onItemChanged` (gancho "item mudou") — não está em `costuras.md`. É como esta tarefa cumpre "cada ação avisa a fila" sem depender da fila. `fila-de-avisos` se liga aqui para cancelar ou criar avisos.
- Campo "confira" no `BotAction` — não está em `costuras.md`. Esta tarefa cria o campo; `cerebro-do-robo` o preenche; `chat-inicio` o conta.
- Os testes das rotas de compromisso e de hábito — base para `habito-tarefa`, `calendario-enxuto` e `sem-vez-alternada` mexerem nessas rotas com segurança.

## Fora do escopo

- O motor que decide qual ação chamar (é `cerebro-do-robo`).
- Pagar parcela, lançar gasto, salvar filme, corrigir e apagar compromisso pelo chat (é `acoes-restantes`).
- A fila de avisos e a migração dos avisos ao par para ela.
- Tirar o tipo "vez alternada" (é `sem-vez-alternada`).
- Recalcular a sequência do hábito quando uma marcação é desfeita ou feita com atraso (é `habito-tarefa`).
- Dar data ou prazo à tarefa.
- Mudar qualquer tela do app.
