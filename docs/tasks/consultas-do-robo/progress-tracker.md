# Tarefa: O robô responde perguntas (consultas)

**Status**: Pronta (falta deploy e conferência na conta Teste) · **Tipo**: Backend (com um toque no frontend) · **Criada**: 2026-12-21 · **Roadmap**: app-ativo · **Entrega**: 4 (pedidos do uso real) · **Depende de**: acoes-restantes, robo-no-grupo (e, por meio delas, cerebro-do-robo e frases-de-teste)

## Problema

Em 21/12/2026 o Victor escreveu no chat do app: "Quais eventos dessa semana?". O robô respondeu só com o X de "não entendi". O registro da mensagem ficou com desfecho `not_understood` e motivo "a IA não viu nada para anotar".

O robô só sabe agir: criar, corrigir, marcar, apagar. Responder perguntas ficou fora do escopo em `acoes-restantes` ("Responder consultas"). Quem quer saber o que tem na semana, quanto gastou ou o que falta ver precisa abrir a tela certa. E o "não entendi" seco não diz à pessoa o que o robô sabe fazer.

## Como funciona hoje

Caso concreto: "Quais eventos dessa semana?", do Victor, no app.

1. A tela manda `POST /api/bot/message`; cai em `receive` (`calendario-web/backend/src/services/bot/receive.js:404-467`), que grava o `BotMessage` e chama `handle` (250-389).
2. `handle` monta o contexto (`buildContext.js`) e faz a única chamada à IA (`callAi`, 221-242; Gemini `gemini-3.5-flash-lite`, cota grátis de 500 chamadas por dia, dividida com os textos dos avisos).
3. As instruções mandam ignorar perguntas sobre a agenda. Em `instructions.js:21`, a decisão "ignore" lista, com todas as letras, "perguntas sobre a agenda ('o que tem na sexta?')". A IA obedece e devolve `decision: 'ignore'` sem `reply`.
4. `handle` cai em `receive.js:273-275`: ignore sem `reply` vira `notUnderstood('a IA não viu nada para anotar')`.
5. `finish` (56-69) grava `outcome: 'not_understood'` e `reply: null`. É a decisão do usuário de 17/12/2026 em `cerebro-do-robo`: mensagem não entendida fica só com o X, sem texto.
6. Na tela, `Conversa.jsx:46-66` põe o sapo com a cara de "não entendi" e o texto "Não entendi."; `inicioUtils.js:183` marca o X.
7. No grupo do WhatsApp, `respond` (`services/whatsapp/groupInbox.js`) só escreve quando houve ação, pergunta ou recusa com texto. "Não entendeu" fica em silêncio (decisão 5 de `robo-no-grupo`).

O placar das frases já espera esse comportamento: a frase 35, "o que tem pra amanhã?", tem `decision: 'ignore'` com a nota "consulta; responder consultas fica fora da Entrega 1" (`calendario-web/backend/evals/phrases.js:223-226`).

### O que o código já tem e serve para responder

- **Compromissos**: `occurrencesBetween(events, de, até)` em `utils/recurrence.js` (uma entrada por dia, respeita repetição e `skippedDates`). `getToday` (`services/today.js`) já monta compromissos, hábitos e tarefas de um dia.
- **Tarefas**: `TaskItem` com `belongsTo` (dono da lista, obrigatório) e `completed`.
- **Hábitos**: `Habit` com `type`, `owner`, `currentStreak`, `bestStreak`; `isDayExpected` em `habitStreakService.js`; marcações em `HabitCheckin`.
- **Gastos do mês**: `computeMonthTotals(month, year, paidBy, team)` e o relatório (`report`, com `porCategoria`) em `controllers/financeEntryController.js:213-300`. Presos ao controller, e o mês é calculado pelo relógio da máquina (`new Date(ano, mês - 1, 1)`), não pelo dia de São Paulo.
- **Contas e parcelas**: `FinanceEntry` em aberto com `nature` `fixa` ou `com_prazo` (o mesmo filtro de `buildContext.js`, "Contas em aberto") e `VehiclePayment` com `status: 'pendente'`.
- **Watchlist**: `WatchlistItem.status` (`quero_ver`, `em_andamento`, `visto_ouvido`).
- **Datas**: `utils/dayKey.js` (`dayKeyFromDate`, `addDaysToKey`, `dayOfWeekFromKey`); frases prontas em `services/bot/replies.js` (`dayLabel`, `whenLabel`, `money`).

### Quem vê o quê (conferido no código)

- **No app, os dois veem tudo do espaço do casal.** `Event.onlyFor` não esconde nada: só decide quem recebe os avisos (`models/Event.js:62-65`, e `costuras.md`). As listas de tarefas, hábitos, Financeiro e watchlist filtram só por `team`. Então, no app, a resposta pode mostrar o mesmo que as telas mostram. Não há vazamento novo.
- **No grupo, só o que é do casal ou de quem perguntou.** O padrão já existe: o resumo da manhã no grupo lê só `Event.find({ team, routine: null, onlyFor: null })` (`services/whatsapp/groupPosts/round.js:43-47`) e deixa o humor de fora (`weeklyLines({ withEmotions })`). As consultas no grupo seguem o mesmo padrão.

## Resultado

- "Quais eventos dessa semana?", no app, responde com a lista: "Esta semana (seg 21/12 a dom 27/12): Dentista, ter 22/12 às 15h; Aniversário da Ana, sex 25/12." Sem segunda chamada à IA.
- A IA ganha um tipo de saída novo, `query`, com o assunto e o período. O código busca os dados no banco e monta a resposta com frases prontas. A IA não recebe dado nenhum a mais e não escreve a resposta, então não inventa números nem gasta cota extra.
- Assuntos, em ordem de valor: compromissos; tarefas pendentes; contas e parcelas a vencer; gastos do mês (total e por categoria); hábitos (feitos hoje e sequência); watchlist (o que falta ver).
- Pergunta que o robô não sabe responder ("vai chover amanhã?") recebe a lista do que ele sabe consultar, nunca o X seco.
- Já na Missão 1: no app, a pergunta ou o pedido que o robô não entende passa a ganhar uma frase de ajuda (o que ele anota e, em breve, o que consulta). Conversa solta ("kkk") continua só com o X (ver Pergunta 1).
- No grupo do WhatsApp, as mesmas consultas, respondidas no grupo citando a pergunta, só com o que é do casal ou de quem perguntou.
- Uma pergunta pode vir junto de um pedido: "marca dentista sexta 10h e me diz o que mais tem sexta" cria o compromisso e responde.

## Decisões já tomadas

- Desenho do orquestrador (21/12/2026), conferido contra o código e mantido:
  1. Saída nova `query` (assunto + período). O código busca e responde com texto fixo, sem segunda chamada à IA.
  2. Assuntos da primeira leva: compromissos, tarefas, hábitos, gastos do mês, contas e parcelas, watchlist.
  3. Pergunta que não dá para responder: diz o que o robô sabe consultar.
  4. Na Missão 1, o "não entendi" genérico passa a dizer o que o robô sabe fazer.
  5. Frases novas nas evals e testes no molde dos que existem.
  6. No grupo, as mesmas consultas, só com o que é do casal ou de quem perguntou.
- **`query` entra como tipo de ação, não como decisão nova.** Motivo: assim uma mensagem mistura pedido e pergunta numa lista só, e o formato, a conferência e o placar das frases já sabem lidar com tipos de ação. A decisão da IA fica `do`.
- **O período vem como palavra fechada (`range`), não como datas.** A IA escolhe entre `today`, `tomorrow`, `day`, `this_week`, `next_week`, `this_month`, `next_month`; só `day` leva `date`. O código calcula as datas pelo dia de São Paulo. Motivo: "esta semana" calculado pela IA erra; pelo código, não.
- **Desfecho novo `answered` em `BotMessage`.** Motivo: `done` sem ação faz o grupo ficar calado e mistura as métricas de "fez" com "respondeu". É só um valor a mais na lista do modelo, sem conversão de banco.
- **Do código, a partir do roadmap**: todo cálculo de dia usa `utils/dayKey.js`; a IA não recebe valores em reais no contexto (`cerebro-do-robo`); `services/bot/` é o lugar do robô (`costuras.md`).

- **Respostas do dono (21/12/2026)**: 1 B, 2 A, 3 C (ver "Perguntas para o dono").

## Notas da execução

- Missão 1: "parece pergunta ou pedido" = tem "?" ou começa com quais, quanto, o que, quando, tem, falta, me diz, mostra… (`replies.looksLikeRequest`). Recusa no app ganha a ajuda sempre; no grupo, a recusa segue sem ajuda.

- Missão 5: as frases 54 a 65 ficam numa lista nova (`consulta`) no fim de `phrases.js`, porque os números precisam seguir a ordem do arquivo; a 54 fica com `source: 'usuario'`. Errar numa consulta nunca é erro grave no corretor (não grava nada). `range` aceita `null` nas frases 58 e 60 (sem período dito).
- Missão 7: a frase 63 usa "manicure" no lugar de "dentista", porque o cenário já tem "Dentista" (C1) e a frase virava correção. Consulta com confiança média também responde (não há o que perguntar). Pedido e pergunta juntos: desfecho `done` (tem "Desfazer" do que foi criado), com a resposta depois. Resposta em linhas: título do período e um item por linha ("- …").
- Missão 8: a quebra de linha já aparecia (`.inicio-msg-text` tem `whitespace-pre-wrap`); sem mudança de CSS. "Desfazer" virou `canUndoMessage` em `inicioUtils.js` para ter teste. Consulta respondida toca a animação "feito".
- Missão 9: o resultado de `receive` ganhou `answers` (as respostas de consulta à parte), e o grupo manda essas respostas numa mensagem só, citando a pergunta, sem reação. Pedido e pergunta juntos no grupo: ✅ com a linha do que fez e, depois, a resposta.
- Missão 10: tarefa de rotina fica de fora da consulta (o "feita" dela vem do hábito da rotina e o item nunca fecha). A consulta não chama a virada das tarefas (`ensureTaskItemsReset`): lê `completed` como está, igual ao contexto da IA.
- Missão 12: o dia do lançamento é gravado como data pura (meia-noite UTC). Por isso o mês do Financeiro passou a ir da meia-noite UTC do dia 1 à do dia 1 seguinte (`monthBounds`), e não pelo relógio da máquina: na VPS (UTC) nada muda; fora de UTC, o dia 1 e o último dia caíam no mês errado (o teste mostrou isso neste computador). A lista do mês (`list`) usa a mesma conta. "Este mês" da consulta sai do dia de São Paulo. "Pagos" = soma do `paidAmount` das despesas do mês (até o valor de cada uma). `month.js` e `weeklySummary.js` passaram a chamar o serviço.
- Missão 13: a consulta não tem campo para citar um hábito; a sequência vai ao lado de cada um ("Academia: feito (sequência de 5)"). Hábito de rotina fica de fora, como na tela inicial. No grupo, `person` é ignorado: sempre os hábitos de quem perguntou.
- Missão 15: placar parcial em `docs/tasks/frases-de-teste/placar.md` (seção "Consultas do robô"). 1ª passada: 12/14, 0 grave (35 com `day` no lugar de `tomorrow`; 65 consultava). Ajuste nas instruções e no código (`day` de hoje/amanhã vira `today`/`tomorrow`). 2ª passada: 35, 48, 63, 64, 65 em 3/3. 57 chamadas no total, nenhum 429. O `--write` do `eval:bot` reescreve o placar inteiro, então a rodada foi feita por um script de uso único e a seção foi escrita à mão.
- Missão 16: backend `npm test` 185 suítes, 2446 testes passando; frontend 343 testes passando e `npm run build` ok. `costuras.md` trocou a seção planejada por "como ficou no código". Falta (fora desta execução): deploy e os passos 3 a 5 de "Como saber que ficou pronto" na conta Teste e no grupo de teste.

## Restrições e notas

- **Uma chamada à IA por mensagem, como hoje.** A consulta não gasta nada a mais: é a mesma chamada que já acontece para qualquer mensagem. O formato ganha dois campos (`subject`, `range`), poucos tokens a mais por chamada.
- **A IA não vê os dados da resposta.** O contexto continua igual (14 dias de compromissos, tarefas abertas, etc.). A busca da resposta é feita pelo código no banco, com o período inteiro, mesmo além dos 14 dias.
- **Semanas.** "Esta semana" = de hoje até domingo (o que já passou não interessa a quem pergunta). "Semana que vem" = segunda a domingo seguintes. "Este mês" = de hoje ao fim do mês, nos compromissos e contas; do dia 1 ao fim, nos gastos. Na Missão 3 isso vira tabela testada.
- **Período padrão quando a pergunta não diz.** Compromissos: próximos 7 dias. Tarefas: as abertas agora. Contas e parcelas: próximos 30 dias e as atrasadas. Gastos: este mês. Hábitos: hoje. Watchlist: sem período.
- **De quem, quando a pergunta não diz.** Tarefas: a lista de quem perguntou ("e as da Clara?" muda a pessoa, pelo campo `person`). Hábitos: os do casal e os de quem perguntou.
- **Quem vê.** Cada consulta recebe `audience`: `{ where: 'app' }` ou `{ where: 'group', askerId }`. No app, tudo do espaço do casal, como as telas. No grupo:
  - compromissos: `onlyFor` vazio ou igual a quem perguntou;
  - tarefas: só a lista de quem perguntou ("as tarefas da Clara eu mostro só no app");
  - hábitos: os do casal e os individuais de quem perguntou;
  - gastos, contas e parcelas: os do espaço do casal, só totais e nomes (o Financeiro é dos dois); sem descrição de lançamento um a um nos gastos;
  - watchlist: tudo (é dos dois);
  - humor: fora, sempre (não é assunto desta tarefa).
- **Resposta curta.** No máximo 8 linhas; o resto vira "e mais N (veja no Calendário)". No grupo, uma mensagem só por consulta: conta uma vez no disjuntor de `sendToGroup` (10 por minuto, 40 por hora).
- **Lista vazia responde também.** "Nada marcado esta semana." e não silêncio.
- **Sem `BotAction`.** Consulta não muda nada, então não tem "Desfazer" nem "confira".
- **"Gastos do mês" sai do controller.** `computeMonthTotals` vai para um serviço (`services/finance/monthTotals.js`, nome proposto) com o mês de São Paulo. O relatório da tela passa a chamar o serviço e responde igual (teste antes, como nas extrações de `acoes-restantes`).
- **Verificação "build"**: no backend não há build; "verify: build" é `npm test` inteiro em `calendario-web/backend`, mais `npm run build` e `npm test` em `calendario-web/frontend`. Nunca rodar o servidor com o `.env` do projeto, que aponta para o banco de produção. Teste no app de verdade, só com a conta Teste.

## Perguntas para o dono

Respondidas pelo dono em 21/12/2026.

**1. No app, o que o robô escreve quando não entende uma mensagem?** Em 17/12/2026 você decidiu: só o X, sem texto. Agora a ideia é ajudar quem perguntou algo.

- **A. Continua só o X, sempre.** Custo: nenhum. Quem pergunta algo que o robô não sabe fica sem saber o que pode pedir.
- **B. X com uma frase de ajuda só quando a mensagem parece pedido ou pergunta** (tem "?", começa com "quais", "quanto", "o que", "tem", ou a IA recusou). Conversa solta ("kkk", "te amo") continua só com o X. Custo: parte da Missão 1; às vezes uma conversa solta com "?" ganha a frase de ajuda sem precisar.
- **C. Frase de ajuda em todo "não entendi".** Custo: o mesmo da B, sem a conferência; a ajuda aparece também em "kkk" e cansa.
- **Recomendação**: B.
- **Resposta (21/12/2026)**: B. X com frase de ajuda só quando parece pedido ou pergunta; conversa solta continua só o X. No grupo nada muda: "não entendeu" segue em silêncio.

**2. No grupo do WhatsApp, o robô responde qualquer pergunta sobre o app ou só quando é chamado?** No grupo vocês conversam entre si: "o que tem amanhã?" pode ser para a outra pessoa.

- **A. Responde toda pergunta clara sobre os dados do app** ("o que tem amanhã?", "quanto gastamos?"). Pergunta de um para o outro ("que horas você chega?") continua ignorada. Custo: nenhum a mais; às vezes o robô responde algo que era para a outra pessoa.
- **B. Só quando a mensagem chama o robô** (pelo nome dele no grupo, por "robô" ou começando com 🤖). Custo: meia missão (a 9); quem esquece de chamar fica sem resposta.
- **C. Consulta só no app; no grupo, nunca.** Custo: tira a Missão 9; o grupo perde o recurso.
- **Recomendação**: A. A IA já separa pergunta sobre a agenda de conversa entre vocês, e uma resposta a mais no grupo incomoda pouco. Se incomodar no uso, troca para B sem mexer no resto.
- **Resposta (21/12/2026)**: A. Responde toda pergunta clara sobre os dados do app; pergunta de um para o outro continua ignorada.

**3. "Quanto gastamos este mês?": o que entra na conta?**

- **A. Só o que já foi pago no mês.** Custo: nenhum a mais. Contas fixas ainda em aberto não aparecem, e o número parece menor que o da tela do Financeiro.
- **B. Tudo o que está lançado como despesa no mês, pago ou não** (igual ao total da tela do Financeiro, sem os itens de "Comodidades"). Custo: nenhum a mais. Bate com a tela; não diz quanto já saiu de fato.
- **C. Os dois numa linha: "R$ 2.300 pagos de R$ 3.100 lançados"**, e as 3 categorias maiores. Custo: um pouco mais de frase e de teste na Missão 12.
- **Recomendação**: C.
- **Resposta (21/12/2026)**: C. "R$ X pagos de R$ Y lançados" e as 3 maiores categorias.

## Onde cada coisa mora

- **Tipo `query`** — novo em `services/bot/actionTypes.js` (`query: { label: 'consultar', fields: ['subject', 'range', 'date', 'person'] }`); listas fechadas novas `QUERY_SUBJECTS` (`events`, `tasks`, `bills`, `spending`, `habits`, `watchlist`, `other`) e `QUERY_RANGES`. Campos novos `subject` e `range` em `ALL_FIELDS` e em `responseFormat.js` (`FIELD_SPECS`).
- **Conferência** — `contextCheck.js` (pessoa do casal em `person`) e `validate.js` (`date` só com `range: 'day'`; período fora da lista é descartado).
- **Instruções** — `instructions.js` (`SYSTEM`): tirar "perguntas sobre a agenda" do "ignore"; explicar `query`; manter pergunta de um para o outro como "ignore".
- **Consultas** — pasta nova `services/bot/queries/`: `period.js` (`rangeToDays`), um arquivo por assunto (`events.js`, `tasks.js`, `bills.js`, `spending.js`, `habits.js`, `watchlist.js`), todos com a mesma forma `({ team, askerId, person, from, to, audience, now }) → { items, total? }`, e `index.js` (`answerQuery`, que escolhe o assunto, aplica o padrão e chama as frases).
- **Frases** — `replies.js` ganha `answer` (uma frase por assunto, com lista vazia incluída) e `help` (o que o robô anota e o que consulta, montada a partir dos assuntos já prontos).
- **Motor** — `receive.js`: ação `query` não passa por `executeAction`; vai para `answerQuery`, soma linhas ao estado e marca `answered`. `finish` ganha o desfecho `answered`.
- **Desfecho** — `models/BotMessage.js` (`OUTCOMES` ganha `answered`); `services/driveExport/dayFile.js` ganha o rótulo "respondeu".
- **Gastos** — extrair `computeMonthTotals` de `controllers/financeEntryController.js` para `services/finance/monthTotals.js` (nome proposto), com o mês de São Paulo.
- **Grupo** — `services/whatsapp/groupInbox.js` (`respond`): `answered` escreve a resposta citando a mensagem. `handleText` passa `audience` de grupo para o motor (pelo `group` que já vai para `receive`).
- **Tela** — `frontend/src/features/inicio/Conversa.jsx`, `InicioPage.jsx` e `inicioUtils.js`: `answered` mostra a fala do robô sem X e sem "Desfazer". Se a quebra de linha da resposta não aparecer, ajuste de CSS no mesmo lugar (a confirmar na missão).
- **Frases de teste** — `calendario-web/backend/evals/phrases.js` (frases novas a partir da 54 e a 35 trocada), `evals/scenario.js` (sem mudança prevista), `tests/unit/evals/phrases.test.js`.

## Plano de testes

Todos no backend (jest, banco de mentira em memória, IA trocada por resposta de mentira), salvo o UC8:

- **UC1** — no app, "Quais eventos dessa semana?" com a IA devolvendo `ignore` (o comportamento de hoje) passa a ter resposta com a frase de ajuda; "kkk" com `ignore` continua `not_understood` sem texto; `refuse` ganha a ajuda; no grupo, os dois continuam em silêncio. `tests/integration/services/bot/receive.test.js` e `tests/unit/services/bot/replies.test.js`. Missão 1.
- **UC2** — o formato aceita `query` com `subject`, `range`, `date`, `person`; recusa assunto ou período fora da lista; `person` de fora do casal é `AI_BAD_RESPONSE`; `range: 'day'` sem `date` é descartado. `tests/unit/services/bot/validate.test.js`, `tests/unit/services/bot/queryFormat.test.js`. Missão 2.
- **UC3** — `rangeToDays`: numa segunda, numa quinta e num domingo; "esta semana" vai de hoje a domingo; "semana que vem" de segunda a domingo; virada de mês e de ano; 23h em São Paulo não pula para amanhã. `tests/unit/services/bot/queryPeriod.test.js`. Missão 3.
- **UC4** — as instruções não têm mais "perguntas sobre a agenda" no "ignore"; descrevem `query` com os assuntos e períodos; nenhum exemplo repete uma frase de teste. `tests/unit/services/bot/instructions.test.js`. Missão 4.
- **UC5** — as frases novas usam assuntos e períodos válidos; a 35 espera `query`; a 48 ("que horas você chega?") continua `ignore`; o corretor confere `subject` e `range`. `tests/unit/evals/phrases.test.js`, `tests/unit/evals/scorer.test.js`. Missão 5.
- **UC6** — compromissos: série semanal aparece uma vez por dia; dia pulado (`skippedDates`) não aparece; compromisso de rotina aparece; ordem por dia e hora; no app aparece o "só da Clara" para o Victor; no grupo, o "só da Clara" não aparece quando o Victor pergunta e aparece quando ela pergunta; outro espaço nunca aparece. `tests/integration/services/bot/queries.test.js`. Missão 6.
- **UC7** — o motor: `query` gera `answered` com a resposta e sem `BotAction`; lista vazia responde "nada marcado"; mais de 8 itens vira "e mais N"; pedido e pergunta na mesma mensagem criam e respondem; `subject: 'other'` responde o que o robô sabe consultar; a mesma mensagem reenviada devolve a resposta guardada. `queries.test.js`. Missão 7.
- **UC8** — tela: mensagem `answered` mostra a fala do robô, sem X, sem "Desfazer" e com quebra de linha; arquivo do Drive escreve "respondeu". `frontend/src/features/inicio/inicioUtils.test.js` e `tests/integration/services/driveExport/` (arquivo existente do dia). Missão 8.
- **UC9** — grupo: consulta respondida no grupo citando a mensagem, com uma mensagem só; com o grupo em "só app", nada sai; os filtros do grupo valem nos compromissos. `tests/integration/services/whatsapp/groupInbox.test.js`. Missão 9.
- **UC10** — tarefas: as abertas da lista de quem perguntou; "e as da Clara?" no app mostra as dela; no grupo recusa com a frase "só no app"; tarefa diária já feita hoje não aparece. `queries.test.js`. Missão 10.
- **UC11** — contas e parcelas: contas em aberto e parcelas pendentes no período, atrasadas primeiro, com valor; série de conta mostra só a próxima em aberto. `queries.test.js`. Missão 11.
- **UC12** — gastos: a rota do relatório responde igual depois da extração (teste antes); o total do mês usa o mês de São Paulo (dia 1 às 0h30 conta no mês novo); itens de "Comodidades" ficam fora; a resposta segue a Pergunta 3; as 3 categorias maiores. `tests/integration/controllers/financeEntryReport.test.js` (novo) e `queries.test.js`. Missão 12.
- **UC13** — hábitos: feitos hoje e os que faltam (só os que valem hoje, por `isDayExpected`); sequência de um hábito citado; no grupo, hábito individual do par não aparece. `queries.test.js`. Missão 13.
- **UC14** — watchlist: só `quero_ver`, filmes e séries separados, mais novos primeiro. `queries.test.js`. Missão 14.

Testes que já existem e precisam continuar passando: toda a pasta `tests/integration/services/bot/` (em especial `receive.test.js`, cujo caso de `ignore` sem texto continua valendo para conversa solta), `tests/integration/services/whatsapp/groupInbox.test.js` (silêncio no "não entendeu"), `tests/unit/evals/*`, `financeEntryController.test.js` e `today.test.js`.

## Missões

- [x] Missão 1: Backend — no app, pergunta ou pedido que o robô ignora ou recusa ganha a frase de ajuda (`replies.help`: o que ele anota e "em breve, respondo perguntas como 'o que tem amanhã?'"); conversa solta segue só com o X; grupo não muda — verify: test (UC1)
- [x] Missão 2: Backend — formato: tipo `query` com `subject`, `range`, `date` e `person`, e a conferência em `contextCheck`/`validate` — verify: test (UC2)
- [x] Missão 3: Backend — `services/bot/queries/period.js`: período de cada `range` pelo dia de São Paulo, com o padrão de cada assunto — verify: test (UC3)
- [x] Missão 4: Backend — instruções da IA: consulta deixa de ser "ignore" e vira `query`; pergunta de um para o outro continua "ignore" — verify: test (UC4)
- [x] Missão 5: Evals — frases novas (a 54 é "Quais eventos dessa semana?") e a 35 passa a esperar `query`; o corretor confere `subject` e `range` — verify: test (UC5)
- [x] Missão 6: Backend — consulta de compromissos, com a regra de quem vê no app e no grupo — verify: test (UC6)
- [x] Missão 7: Backend — o motor responde: `answerQuery` no `receive`, desfecho `answered`, lista curta, pedido e pergunta juntos, e "isso eu ainda não consulto; consulto: …" para `subject: 'other'`; a frase de ajuda passa a listar o que já consulta — verify: test (UC7)
- [x] Missão 8: Frontend — a conversa mostra a resposta sem X e sem "Desfazer"; o arquivo do dia no Drive diz "respondeu" — verify: test + build (UC8)
- [x] Missão 9: Backend — grupo: a resposta sai no grupo citando a pergunta, só com o que é do casal ou de quem perguntou (conforme a Pergunta 2) — verify: test (UC9)
- [x] Missão 10: Backend — consulta de tarefas pendentes — verify: test (UC10)
- [x] Missão 11: Backend — consulta de contas e parcelas a vencer — verify: test (UC11)
- [x] Missão 12: Backend — gastos do mês: teste da rota do relatório, extração de `computeMonthTotals` com o mês de São Paulo, e a consulta (total e por categoria, conforme a Pergunta 3) — verify: test (UC12)
- [x] Missão 13: Backend — consulta de hábitos: feitos hoje, os que faltam e a sequência — verify: test (UC13)
- [x] Missão 14: Backend — consulta da watchlist: o que falta ver — verify: test (UC14)
- [x] Missão 15: Evals — placar com a IA de verdade só nas frases novas e nas 35 e 48 (`npm run eval:bot -- --only …`, 3 rodadas, fora de horário de muito uso da cota); ajustar as instruções se alguma frase A errar — verify: manual (placar em `docs/tasks/frases-de-teste/placar.md`)
- [x] Missão 16: Conferência final com a bateria inteira e registro do que ficou em `costuras.md` — verify: build

## Frases novas previstas (Missão 5)

Cenário das frases: quinta 17/12/2026, 10h. Grupos A (ajuste) e P (prova), mantendo a proporção do arquivo.

| n | Texto | De | Grupo | Esperado |
|---|---|---|---|---|
| 35 | o que tem pra amanhã? | victor | P | `query` events, `tomorrow` (antes: `ignore`) |
| 54 | Quais eventos dessa semana? | victor | A | `query` events, `this_week` (frase real, 21/12/2026) |
| 55 | tenho alguma tarefa pendente? | maria | A | `query` tasks |
| 56 | o que tem semana que vem? | maria | P | `query` events, `next_week` |
| 57 | o que tem dia 24? | victor | A | `query` events, `day`, 2026-12-24 |
| 58 | quanto a gente gastou esse mês? | victor | A | `query` spending, `this_month` |
| 59 | quais contas vencem essa semana? | maria | P | `query` bills, `this_week` |
| 60 | já fiz todos os hábitos hoje? | maria | A | `query` habits, `today` |
| 61 | o que falta a gente ver na lista? | victor | P | `query` watchlist |
| 62 | vai chover amanhã? | maria | A | `query` other |
| 63 | marca manicure sexta 10h e me fala o que mais tem sexta | victor | P | `createEvent` + `query` events, `day`, 2026-12-18 |
| 64 | o que tem hoje? | maria | A | `query` events, `today` (seção do grupo) |
| 65 | e aí, o que vamos fazer hoje? | victor | P | `ignore` (conversa do casal; seção do grupo) |

## Como saber que ficou pronto

1. Em `calendario-web/backend`, `npm test` passa inteiro; em `calendario-web/frontend`, `npm test` e `npm run build` passam.
2. O placar da Missão 15 acerta a 54 e a 35 nas 3 rodadas, e a 48 e a 65 continuam "ignore".
3. Na conta Teste, depois do deploy: "Quais eventos dessa semana?" responde com a lista da semana, sem X e sem "Desfazer"; "quanto gastamos esse mês?" responde com o total; "vai chover amanhã?" responde o que o robô sabe consultar.
4. No grupo de teste (se houver; senão, pelos testes automáticos): "o que tem amanhã?" recebe a resposta citando a pergunta, sem compromisso "só da outra pessoa".
5. Em Configurações, aba "Uso da IA": uma chamada por pergunta, nenhuma a mais.

## Riscos

- **A IA confunde pergunta com pedido** ("tem dentista amanhã?" vira criar dentista). Corte: as instruções e as frases 54 a 65 cobrem o caso; criar continua precisando de pedido claro. Se ainda errar, `query` com confiança média vira resposta (não há o que perguntar), e criar com "?" no fim passa a perguntar antes.
- **No grupo, o robô responde pergunta que era para a outra pessoa.** Corte: Pergunta 2, opção B (só quando chamado), sem mexer no resto.
- **Resposta mostra no grupo algo "só de fulano".** Corte: o filtro do grupo é do código, testado por assunto (UC6, UC9, UC10, UC13); a IA não escolhe o que aparece.
- **A cota grátis do Gemini acaba no meio do dia** (500 chamadas, divididas com os avisos). A consulta não gasta mais que uma mensagem comum, mas o casal pode perguntar mais. Corte: se o uso subir, as consultas mais comuns ("o que tem hoje/amanhã/esta semana?") passam a ser reconhecidas pelo código, sem IA, como o "sim" e o "não" (missão extra, fora desta tarefa).
- **O total de gastos não bate com a tela.** Corte: a extração da Missão 12 vem com teste da rota antes; a resposta diz de que mês é. A diferença de mês (relógio da máquina na VPS em UTC) é corrigida para os dois lados ao mesmo tempo.
- **A tarefa é grande (16 missões).** Corte, nesta ordem: watchlist (14); hábitos (13); gastos (12) fica para quando a Pergunta 3 for respondida. Compromissos, tarefas, contas e o grupo ficam.

## Entrega para as próximas

Conferido com `docs/roadmaps/app-ativo/costuras.md` (os nomes novos estão lá, na seção "Consultas do robô"):

- `query` na lista de tipos do `interpret`, com `subject` e `range`. Quem acrescentar um assunto acrescenta na lista fechada e um arquivo em `services/bot/queries/`.
- `answerQuery` serve também a quem quiser responder por outro caminho (botão rápido "O que tem hoje?" na tela inicial, ou o Hermes lendo pelo WhatsApp, na ideia do roadmap).
- Desfecho `answered` em `BotMessage`: o arquivo do Drive e a aba de uso passam a contar consultas à parte.
- `services/finance/monthTotals.js`: o relatório do Financeiro e o resumo semanal podem usar o mesmo cálculo.

## Fora do escopo

- Consultar humor e emoções (são de cada um; o grupo nunca mostra).
- Perguntas abertas de opinião ou conselho ("o que a gente faz no fim de semana?"), clima, notícias, qualquer coisa fora do banco do app.
- Comparações e análises ("gastamos mais que mês passado?", "qual o mês mais caro?") e gráficos.
- Consultar veículos além das parcelas (manutenção, quilometragem).
- Uma segunda chamada à IA para escrever a resposta de forma livre.
- Reconhecer consultas pelo código, sem IA (fica como corte de cota, nos riscos).
- Mudar a aparência da conversa além de tirar o X e o "Desfazer" da resposta.

## 23/12/2026: respostas marcáveis e frases naturais

Pedido do dono: "me dê as tarefas de hoje" (pelo WhatsApp) veio em texto. Devia vir como lista para já marcar o que fez.

- **App (chat do Início e conversa em tela cheia).** Consulta de tarefas abertas ou de hábitos do dia vem com caixinhas (`ListaMarcavel`). Marcar conclui a tarefa ou faz o check-in do hábito pelas ações da tela; desmarcar desfaz (tarefa: `completeTask` com `completed: false`; hábito: `uncheckHabitDay`, ação nova que a rota de apagar marcação também usa). Nenhum dos dois alterna: tocar duas vezes no mesmo estado não muda nada. Hábito de quantidade ou de etapas aparece sem caixinha ("marque em Hábitos"); hábito do par aparece, mas só quem é dono marca (marcar marcaria a parte de quem toca). Hábitos de outro dia: lista sem marcar. A conversa relê o estado a cada leitura (o que foi marcado na tela, no aviso ou no grupo aparece marcado).
- **Dados.** `answerQuery` devolve `{ text, checklist }`; o resultado de `receive` leva `checklists` (com `answerIndex`) e o `BotMessage.result` guarda. O texto da resposta continua inteiro (`reply`); a tela troca a parte da lista pelo título.
- **WhatsApp.** Só existe o grupo (a porta descarta conversa direta, `inbox.js`). No grupo, a consulta com item aberto vira enquete de múltipla escolha ("Tarefas abertas na sua lista. Marque o que já fez."), pelo mesmo mecanismo da enquete de tarefas (`GroupPost`, `handleVote`, `sendPollToGroup`, com o disjuntor). Até 10 opções (`POLL_MAX_OPTIONS`); passou, as primeiras e "Mais N no app.". Hábito: só o voto de quem perguntou marca. Sem item aberto, ou enquete recusada: o texto de antes.
- **Frases.** As instruções ganharam a regra geral (pedido de lista no imperativo e sem "?" também é consulta; "tem que fazer" é tarefa), sem copiar frase de teste (o teste das instruções barra cópia). Frases 66 a 70 em `evals/phrases.js`: "me dê as tarefas de hoje", "o que falta fazer?", "quais hábitos faltam?", "lista de tarefas", "o que tenho pra fazer amanhã?".
- **Placar com IA de verdade (só as frases novas, 3 rodadas, Gemini 3.5 Flash-Lite, sem 429):** 66 3/3, 67 3/3, 68 3/3, 69 3/3, 70 3/3. Acerto total 5/5, nenhum erro grave, mediana 2,35 s.
- **Captura.** `docs/tasks/redesenho/capturas/chat-lista-green-light.png`.
- **Testes.** `tests/integration/services/bot/queries.test.js`, `conversation.test.js`, `tests/integration/controllers/checklistController.test.js`, `tests/integration/services/whatsapp/groupInbox.test.js`, `groupVotes.test.js`; na tela, `features/inicio/listaMarcavel.test.js`.
