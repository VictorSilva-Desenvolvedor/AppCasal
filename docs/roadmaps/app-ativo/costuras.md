# Costuras do roadmap "AppCasal ativo"

O que uma tarefa entrega para a outra: nomes de registros, de funções e de rotas que mais de uma
tarefa usa. Serve para os planos das tarefas falarem a mesma língua. São nomes **propostos**: o
plano de uma tarefa pode mudar um deles, desde que mude aqui também.

O código do projeto usa nomes em inglês; os nomes abaixo seguem isso. Caminhos relativos a
`calendario-web/backend/src/`.

## Registros novos

| Nome | Para que serve | Tarefa que cria |
|---|---|---|
| `NotificationJob` | A fila de avisos. Um registro por aviso a enviar: para quem, tipo, item a que se refere, hora de enviar, validade, chave única (para não duplicar), etiqueta (para um aviso novo substituir o velho), grupo de som, estado (pendente, enviado, cancelado, vencido, respondido), título, segunda linha e de onde ela veio (texto fixo ou IA), e as marcas de medição (enviado, aberto, respondido) | fila-de-avisos |
| `BotMessage` | Toda mensagem que o robô recebeu, do app ou do grupo, com a resposta dada. Tem o identificador de origem, único, para a mesma mensagem não ser tratada duas vezes | cerebro-do-robo |
| `BotPending` | A pergunta em aberto de cada pessoa: o rascunho do que o robô ia criar, a pergunta feita e até quando vale | cerebro-do-robo |
| `BotAction` | O que cada mensagem criou ou mudou, com o valor de antes. É o que permite desfazer | acoes-do-robo |
| `AiUsage` | Contador do uso da IA por dia: espaço do casal, dia, para que foi usada, fornecedor, chamadas, texto que entrou e que saiu. Alimenta a aba "Uso da IA" | cerebro-do-robo (texto-por-ia soma nele) |
| `Routine` | A rotina conectada: a regra guardada uma vez (dias, hora, dono, semanas puladas) e as referências ao compromisso, ao hábito e à tarefa | habito-tarefa |

## Módulos novos

| Pasta | O que oferece | Tarefa que cria |
|---|---|---|
| `services/actions/` | As regras de negócio chamáveis sem uma requisição: criar compromisso, criar tarefa, concluir tarefa, marcar hábito (Entrega 1); pagar parcela, lançar gasto, salvar filme, corrigir e apagar compromisso (Entrega 2); corrigir e apagar tarefa e hábito, arquivar hábito, pausar (`pauseItem`), corrigir gasto, marcar visto, km e manutenção, avisos e aparência (Entrega 4). Cada ação devolve o resultado e o necessário para desfazer, e avisa a fila de que aquele item mudou. As rotas atuais passam a chamar essas funções | acoes-do-robo, acoes-restantes, acoes-completas |
| `services/bot/` | `receive`: a entrada única do robô (de onde veio, espaço do casal, autor, texto, identificador de origem) que devolve as ações feitas, a pergunta (se houver) e a resposta. `interpret`: a chamada à IA, igual para qualquer fornecedor. `undo`: desfaz o que uma mensagem fez | cerebro-do-robo (o `interpret` nasce em frases-de-teste) |
| `services/notify/` | `queue`: agendar um aviso, cancelar os avisos de um item, rodar uma rodada do relógio. `deliver`: o caminho único de envio (Android e web). `catalog`: a definição de cada tipo de aviso (família, grupo de som, prioridade, texto fixo, de que dado é montado) | entrega-de-avisos (`deliver`), fila-de-avisos (`queue`), avisos-essenciais e catalogo-completo (`catalog`) |

## Rotas novas

| Rota | Para que serve | Tarefa |
|---|---|---|
| `POST /api/bot/message` | Mensagem do chat do app para o robô | cerebro-do-robo |
| `GET /api/bot/conversation` | A conversa do casal | cerebro-do-robo |
| `POST /api/bot/undo/:messageId` | Desfazer. Qualquer um dos dois. Depois de 3 dias responde "precisa confirmar" com a lista do que vai mudar, e desfaz quando recebe `confirm` | cerebro-do-robo |
| `GET /api/bot/usage` | O uso da IA por dia e no mês, com o custo estimado | cerebro-do-robo |
| `GET /api/notifications/feed` | A lista do sino: todos os avisos enviados à pessoa pela fila, 30 por vez, com a marca de "tem mais" | fila-de-avisos |
| `GET /api/today` | Os dados da faixa "hoje": compromissos, hábitos e tarefas do dia, e o contador "confira" | chat-inicio |
| `POST /api/notifications/:id/action` | Ação vinda de um aviso: feito, adiar, responder | botoes-no-aviso |
| `POST /api/bot/whatsapp` | Aviso da Evolution com uma mensagem do grupo | robo-no-grupo |
| `POST /api/checklist/mark` | Marca ou desmarca um item de lista marcável (`{ kind: 'task' \| 'habit', id, done }`), sem alternar | consultas-do-robo (23/12/2026) |
| `GET /api/checklist?lista=tarefas\|habitos&periodo=` | A folha marcável aberta pelo "Ver todas" do aviso | botoes-no-aviso (23/12/2026) |

## Sessão e servidor

Acrescentado depois dos planos de `sessao-login` e `servidor-na-vps`.

| Nome | Para que serve | Tarefa |
|---|---|---|
| `POST /api/auth/refresh` | Renova a sessão sem pedir a senha | sessao-login |
| `SESSION_INVALID` | Código que o servidor manda quando recusa a sessão, para o app distinguir de "senha errada" | sessao-login |
| `services/sessionToken.js` | O único lugar que emite a sessão (hoje são três cópias) | sessao-login |
| `frontend/src/services/session.js` | Guarda e lê a sessão no app, inclusive no armazenamento nativo do Android (chave `calendario_token`), de onde os botões nativos vão ler | sessao-login |
| `services/clock.js` | O relógio de minuto: ligar, desligar e registrar o que roda a cada minuto. Desligado por padrão; ligado só na VPS pela variável `CLOCK_ENABLED` | servidor-na-vps |
| Endereço público da VPS | `srv2286044.hstgr.cloud`, o nome que a Hostinger deu à máquina (decisão do usuário); se ele não aceitar certificado, a saída é um domínio próprio. É o endereço de que o Google e a Evolution precisam para chamar o servidor. As telas continuam chamando `/api/` na Vercel, que repassa para a VPS | servidor-na-vps |

## Robô e tela inicial

Acrescentado depois dos planos de `frases-de-teste`, `acoes-do-robo`, `cerebro-do-robo` e
`chat-inicio`.

| Nome | Para que serve | Tarefa |
|---|---|---|
| `interpret` (contexto e resultado) | A forma do que vai para a IA e do que volta: lista de ações com confiança, o que falta, a pergunta. A lista de tipos de ação mora aqui e é estendida por `acoes-restantes` | frases-de-teste |
| `BOT_AI_PROVIDER`, `npm run eval:bot`, `backend/evals/` | Qual IA está ligada, e o placar das frases de teste | frases-de-teste |
| `undoAction` | Desfaz uma ação. Devolve "desfeito", "precisa confirmar" (passados 3 dias, com a lista do que vai mudar) ou a recusa. O `undo` de `services/bot/` desfaz todas as ações de uma mensagem | acoes-do-robo |
| `Event.onlyFor` | "É só de fulano". Vazio quer dizer dos dois, que é o normal. Decide quem recebe os avisos do compromisso; não esconde nada no calendário. **Substitui o convite**, que é tirado do app em `chat-inicio` | acoes-do-robo (cria), chat-inicio (formulário e retirada do convite) |
| Desfecho da mensagem em `BotMessage` | Fez, perguntou, recusou com explicação, não entendeu, erro. Os dois últimos viram um X na mensagem, sem resposta em texto | cerebro-do-robo |
| Aba "Uso da IA" | Em Configurações; lê `GET /api/bot/usage` | chat-inicio |
| `itemChanged` em `services/notify/queue.js` | **Decisão de reconciliação:** as ações chamam a fila direto por esta função quando um item muda; não existe um gancho separado `onItemChanged`. **Como ficou (18/12/2026):** `acoes-do-robo` rodou antes de `fila-de-avisos` e criou `queue.js` só com `itemChanged`, vazia. Recebe `{ team, itemType, itemId, change, source }` (`change`: `created`, `updated`, `deleted`; `source`: `app`, `bot`); as ações chamam por `services/actions/announce.js`. Contrato em `tests/integration/services/actions/itemChanged.test.js`. `fila-de-avisos` preenche a função e acrescenta o resto do `queue` no mesmo arquivo | fila-de-avisos (oferece), acoes-do-robo (chama e criou o ponto mínimo) |
| Marca "confira" | Fica dentro de `BotAction` | acoes-do-robo |
| `BotPending` | Campos: `team`, `user`, `message`, `draft`, `missing`, `question`, `guess`, `expiresAt`. A pergunta vale 1 hora | cerebro-do-robo |
| `clientId` em `POST /api/bot/message` | Identificador gerado pelo app, para o reenvio da mesma mensagem não criar item em dobro | cerebro-do-robo |
| `POST /api/bot/review/:actionId` | Confirmar um item "confira" | cerebro-do-robo |
| `sweepExpiredPending` | Fecha as perguntas vencidas gravando o palpite; registrada no relógio | cerebro-do-robo |
| `announce` | Fala iniciada pelo robô na conversa, sem mensagem de alguém antes | cerebro-do-robo |
| `toReview`, `openPendingFor`, `reviewAction` em `services/bot/conversation.js` | A contagem e a lista curta "confira" do casal, a pergunta em aberto de uma pessoa e a confirmação de um "confira" (feito em 18/12/2026) | cerebro-do-robo (oferece), chat-inicio e catalogo-completo (usam) |
| `actionTable.js` em `services/bot/` | A tabela de execução do robô (tipo de ação → conferência antes de gravar e função de `services/actions/`). Tipo da Entrega 2 sem linha aqui recebe "ainda não faço isso por aqui" | cerebro-do-robo (cria), acoes-restantes (acrescenta linhas) |
| `occurrencesBetween` em `utils/recurrence.js` | Compromissos entre dois dias de São Paulo, uma entrada por dia em que cada um cai | cerebro-do-robo (cria), chat-inicio e avisos-essenciais (podem usar) |
| `User.aliases` | Outros nomes da pessoa ("Paulo", "Clara"), que vão para a IA no contexto. Sem tela: preenchido direto no banco por ora | cerebro-do-robo |
| `BotAction.confirmedBy`, `reviewedAt`, `reviewedBy` | Quem respondeu "sim" pela outra pessoa; quem confirmou o "confira" e quando | cerebro-do-robo |
| `AiUsage` (campos) | `team`, `day` (São Paulo), `purpose` (`bot`; `texto-por-ia` usa outro), `provider`, `model`, `calls`, `failures`, `inputTokens`, `outputTokens`. Soma por `recordUsage` em `services/bot/usage.js` | cerebro-do-robo |
| `getToday` | A função por trás de `GET /api/today`; devolve também a lista curta "confira" e a pergunta em aberto de quem abriu | chat-inicio |
| `isDayExpected` | "Este hábito vale hoje?", exportada de `habitStreakService.js` (feito por `avisos-essenciais`, 18/12/2026) | chat-inicio |
| `dayKeyFromDate` | Exportada de `utils/dayKey.js` (feito por `fila-de-avisos`, 18/12/2026) | fila-de-avisos |
| `frontend/src/features/inicio/` | A pasta da tela nova | chat-inicio |

## Notificações

Acrescentado depois dos planos de `entrega-de-avisos`, `fila-de-avisos`, `botoes-no-aviso` e
`avisos-essenciais`.

| Nome | Para que serve | Tarefa |
|---|---|---|
| `queue`: `schedule`, `cancelForItem`, `itemChanged`, `runTick`, `planDay` | Agendar um aviso; cancelar os de um item; avisar que um item mudou; rodar a rodada do minuto; montar os avisos do dia de uma pessoa | fila-de-avisos |
| Estados do `NotificationJob` | `pending`, `sent`, `canceled`, `expired`, `answered` | fila-de-avisos |
| `catalog` | **Ajuste:** a casca (o que é um "tipo de aviso") nasce em `fila-de-avisos`, porque a rodada precisa dela para reler o item. Os tipos de verdade entram em `avisos-essenciais` e `catalogo-completo` | fila-de-avisos |
| Campos do aviso em `deliver` | `id`, `type`, `title`, `body`, `link`, `tag`, `soundGroup`, `expiresAt` e os botões | entrega-de-avisos |
| Endereço do item | A tela + `?item=<id>`; para compromisso que repete, `&dia=<AAAA-MM-DD>` | entrega-de-avisos |
| `Settings`: `quietStart`, `quietEnd`, `pausedUntil` | Silêncio à noite (padrão 22:00 a 04:30) e pausa. Só os tipos "de hora marcada" tocam dentro do silêncio | fila-de-avisos |
| Códigos dos tipos | Formato letra da família + nome (lista final em "Avisos essenciais, como ficou no código", abaixo): `A.vespera`, `A.1h`, `A.15min`, `A.na-hora`, `A.contagem`, `B.na-hora`, `B.sequencia-em-risco`, `C.abre-periodo`, `C.fecha-periodo`, `E.bloco-fechado`, `H.manha`, `H.fechamento`. `A.1h`, `A.15min` e `A.na-hora` são os tipos "de hora marcada". `E.bloco-fechado` é definitivo: avisa o par quando todas as tarefas de um bloco (manhã, tarde ou noite) da lista de alguém foram feitas, no lugar do aviso por tarefa. `E.direto` é provisório: os avisos ao par de hoje passando pela fila até `catalogo-completo` agrupá-los. O `A.foi` saiu da Entrega 1 e nasce em `habito-tarefa` | avisos-essenciais |
| `buildMorningSummary` | O resumo da manhã em linhas separadas, reaproveitado por `resumo-no-grupo` | avisos-essenciais |
| Botões | Códigos: `done`, `snooze` e `reply`. O `no` ("não fui") nasce na Entrega 2, com o aviso "foi?" (`habito-tarefa`). `open` ("Abrir") só abre o item no aparelho, sem passar pelo servidor, e é o botão de todo tipo que não declara botões (22/12/2026). `humor-bem`, `humor-meio` e `humor-mal` são do `G.como-esta` e registram a emoção (`feliz`, `indiferente`, `triste`, intensidade 3) pela ação `createEmotionEntry`. Código novo não pede APK novo: o Android e o `sw.js` mandam qualquer código que não seja `open` para a rota. `appVersion` em `DeviceToken` decide, por aparelho, se o Android recebe o aviso no formato novo (com botões) ou no antigo. Sem internet, o aviso diz que não registrou e o celular tenta de novo sozinho (`NoticeRetryWorker`) | botoes-no-aviso |
| `POST /api/notifications/:id/action` | O `:id` é o do `NotificationJob`. A rota que já existe, `PATCH /api/notifications/:id/read`, usa o histórico antigo (`Notification`): mesmo prefixo, registros diferentes | botoes-no-aviso |

Acrescentado depois dos planos de `catalogo-completo`, `texto-por-ia`, `ajustes-de-avisos` e
`medir-avisos` (Entrega 2):

| Nome | Para que serve | Tarefa |
|---|---|---|
| `NotificationJob.facts` | Os fatos do aviso (nomes, números, horas vindos do banco). É contra eles que a linha da IA é conferida. Com `factKey` (tipo + fatos): o mesmo fato com o mesmo valor não sai duas vezes no dia | catalogo-completo |
| `partnerDid(fact)` em `services/notify/partnerActivity.js` | A porta única: `{ actorId, kind, name, itemType, itemId, ... }`. A tabela `KINDS` decide agrupado, imediato ou só registro; `withdraw` tira um fato desfeito | catalogo-completo |
| Linha da IA, fatos usados, motivo do descarte | Guardados no `NotificationJob`. **Como ficou (19/12/2026):** `aiLine`, `aiFactsKey` (assinatura dos fatos de `def.ai.facts`), `aiTone`, `aiReason` (`stale`, `check:<motivo>`, `repeat`, `no-line`, `timeout`...), `aiWrittenAt`; a origem continua em `bodySource` (`fixed` ou `ai`) | texto-por-ia |
| `def.ai` no catálogo | Todo tipo tem `ai`: `null` (só texto fixo) ou `{ facts(job, item), sensitive?, compose?, immediate? }`. Aceitam hoje: `A.vespera`, `A.1h`, `A.15min`, `A.na-hora`, `A.contagem`, `B.na-hora`, `B.sequencia-em-risco` (um hábito só) , `E.bloco-fechado`, `E.humor`. A reserva é o `body` do `build`, em três variações por `wording.rotate(dia, opções)` | texto-por-ia |
| `services/notify/text/` | `check` (conferente), `repeat` (filtro de repetição), `context` (contexto do dia), `prompt` (instruções, tons, formato), `write` (a chamada de escrita: `writeLines({ prompt, provider?, timeoutMs? })`, nunca lança), `guard` (chave, teto, cota dividida, falhas), `batch` (`writeForUser`, `writeForAll`, `writeSoon`), `signature` | texto-por-ia |
| IA dos avisos: variáveis | `NOTIFY_AI_ENABLED=false` desliga; `NOTIFY_AI_DAILY_CALLS` (padrão 40 por casal por dia); `NOTIFY_AI_SHARED_STOP` (padrão 250: total do dia no Gemini, somando robô e avisos de todos, a partir do qual os avisos param); `NOTIFY_AI_PROVIDER` (padrão: o do robô) | texto-por-ia |
| `AiUsage.purpose = 'notify'` e `NotifyTextRun` | Cada chamada dos avisos soma no `AiUsage` com o motivo `notify` (a aba "Uso da IA" mostra quantas foram dos avisos); o detalhe de cada chamada (tempo, tokens, avisos, aceitos, descartes por motivo) fica em `NotifyTextRun`, apagado em 90 dias | texto-por-ia |
| `npm run eval:notify` | Placar da IA dos avisos em `docs/tasks/texto-por-ia/placar.md`; `--dry` usa IA de mentira | texto-por-ia |
| Marcas de medição | Mostrado, dispensado, feito depois, app aberto depois, e o aparelho que relatou. **Como ficou (18/12/2026):** campos `shownAt`, `openedAt` (tocado), `dismissedAt`, `doneAfterAt`, `appOpenedAt`, `withAppOpen`, `reportedFrom`, e o que o envio grava: `tracked`, `canReportShown`, `sentGroup`. Gravadas uma vez só por `services/notify/marks.js` (`mark`, `markDoneAfter`, `appSeen`, `sendMarks`) | medir-avisos |
| `POST /api/notifications/:id/event` | O aparelho relata `shown`, `opened` e `dismissed` (`{ event, at?, from? }`; a hora do aparelho vale entre o envio e agora). A rota `/action` fica só para os botões e passou a aceitar `at` (hora do toque, para o "feito em 30 minutos" e a validade) | medir-avisos |
| "Visto por último" | `User.lastSeenAt`, gravado pelo porteiro no máximo uma vez por minuto quando o pedido traz o cabeçalho `X-App-Visible: 1` (as telas mandam só com o app na tela) | medir-avisos |
| Estado do aparelho | `POST /api/push/device-state { token, permission, mutedGroups }`; campos `notifyPermission`, `mutedGroups`, `stateAt` em `DeviceToken`; leitura por pessoa em `services/notify/deviceState.js` (`deviceStateFor`) e em `GET /api/settings` → `deviceState` | medir-avisos |
| Motor dos avisos | `services/notify/tuning.js`: números das travas em `TUNING`, janelas dos tipos flexíveis em `timetable.FLEX_WINDOWS`, `activeFor` (horários movidos e tipos em descanso), `preferences.allows` responde `resting`. Rotas `GET /api/settings/notify/adjustments` e `POST /api/settings/notify/adjustments/:id/undo`; `Settings.notify.autoTune` ("Ajustar sozinho"); chave geral `NOTIFY_TUNING=off`; `GET /api/health` → `notifyTuning` | medir-avisos |
| Módulos em `services/notify/` | `sources`, `planner`, `partnerActivity` (catalogo-completo); `text` (texto-por-ia); `preferences` (ajustes-de-avisos); `metrics`, `tuning` (medir-avisos) | — |
| Registros novos | `DailyScore` (placar do dia), `NotifyDayPlan` (a conta do dia de cada pessoa: previsão, dia parado, o que o planejador ligou ou cortou), `NotifyDailyStat` e `NotifyAdjustment` (medição e ajustes feitos pelo motor) | catalogo-completo, medir-avisos |
| `Settings.notify` | `level`, `tone`, `families`, `mutedTypes`, `sound`, `timedBreaksQuiet` e `savedAt` (nulo: valem as chaves antigas traduzidas). Silêncio ligado ou não: `Settings.quietEnabled`. O campo antigo `notificationChannel` é aposentado | ajustes-de-avisos |
| "Pode receber agora?" | `preferences.canReceive(def, settings, now)`: a fila consulta ao planejar (`allows`, não cria) e antes de enviar (cancela ou segura). Motivos: `family-off`, `type-off`, `level`, `quiet`, `pause` | ajustes-de-avisos |
| Nível por tipo | Cada tipo do catálogo diz o nível mais leve em que aparece (`essencial`, `medio`, `completo`) e o nome para a tela, na tabela `services/notify/typeInfo.js`. **Os níveis não usam a prioridade** | ajustes-de-avisos |
| Página Avisos | `/app/configuracoes/avisos`; `GET /api/settings` traz `notifyCatalog` (famílias, tipos, estimativa por nível). O `PUT` aceita `pauseMinutes` (a hora da pausa é do servidor) | ajustes-de-avisos |
| "O que toca" | Como o Android não deixa o app mudar o som de um grupo já criado, a escolha é em que grupo cada família sai: como o app sugere, sempre com som, sempre em silêncio | ajustes-de-avisos |

Dependências acrescentadas a `medir-avisos`: `ajustes-de-avisos` (página onde o bloco aparece) e
`botoes-no-aviso` (peças nativas). O bloco de tom de `ajustes-de-avisos` só aparece depois de
`texto-por-ia`.

Dependências acrescentadas a `botoes-no-aviso`: `acoes-do-robo` (o "Feito" chama as ações) e
`avisos-essenciais` (precisa de tipos reais).

## Rotina, ações restantes e telas enxutas

Acrescentado depois dos planos de `sem-vez-alternada`, `habito-tarefa`, `acoes-restantes`,
`watchlist-enxuta`, `calendario-enxuto`, `emocoes-popup` e `enxugar-modulos`.

| Nome | Para que serve | Tarefa |
|---|---|---|
| Rotas `/api/routines` | Criar, listar, mudar e apagar rotina; `POST /api/routines/:id/skip` pula uma semana, e há a rota que desfaz o pulo | habito-tarefa |
| `createRoutine`, `updateRoutine`, `deleteRoutine`, `skipRoutineWeek` | Ações da rotina em `services/actions/`. **Ajuste:** a lista de tipos de ação do `interpret` é estendida por `acoes-restantes` e também por `habito-tarefa` | habito-tarefa |
| Referência à rotina | Campo em `Event`, `Habit` e `TaskItem` apontando para a `Routine` | habito-tarefa |
| `Event.skippedDates` | **Decisão de reconciliação:** a `Routine` guarda as semanas puladas; o compromisso guarda as datas puladas numa lista própria, que é o que o Google Agenda lê. Quem rodar primeiro entre `habito-tarefa` e `calendario-enxuto` cria o campo | habito-tarefa ou calendario-enxuto |
| `A.rotina-1h` | O aviso único da rotina, 1h antes. As peças de uma rotina ficam fora dos tipos A e B comuns | habito-tarefa |
| `A.foi` e o botão `no` | O aviso "foi?" completo: registra a resposta e, no "não fui", o robô pergunta se remarca. Veio da Entrega 1 por decisão do usuário | habito-tarefa |
| `E.tarefa-feita` | Aviso ao par quando alguém conclui uma tarefa sem bloco ("o dia todo", avulsa, semanal, mensal). As de bloco seguem só com `E.bloco-fechado` | avisos-essenciais |
| `replyTo` em `receive` | Liga uma resposta a uma pergunta do robô; é o que deixa o par responder a pergunta do outro (no app, tocando nela; no grupo, citando) | cerebro-do-robo (cria), chat-inicio e robo-no-grupo (usam) |
| Contagem regressiva | Padrão de `Event.reminderOffsets`: 10, 5, 3 e 1 dia | avisos-essenciais |
| `GoogleLink` por pessoa | Cada um conecta a própria conta Google; `GoogleEventLink` é por compromisso e por pessoa. Compromisso com `onlyFor` vai só para a agenda do dono | agenda-google |
| Nome do robô | Campo em Configurações, guardado no registro da ligação do WhatsApp; aparece depois do 🤖 no grupo | robo-no-grupo |
| Enquete de tarefas | Mensagem de enquete no grupo em que votar numa opção marca a tarefa como feita; depende da pesquisa na Evolution | resumo-no-grupo |
| Faixa "de madrugada" | Quarta faixa do registro de humor (meia-noite às 5h), só dentro do app, sem aviso | emocoes-popup |
| `EventAttendance` | Registro da resposta ao "foi?": compromisso, dia, pessoa e "fui" ou "não fui" | habito-tarefa |
| `E.apagou-da-sua-lista` | Aviso ao dono quando o par apaga uma tarefa da lista dele. Entra no lugar dos tipos retirados `E.fez-por-voce`, `E.dia-completo` e `E.convite` | catalogo-completo |
| Semana da rotina | Começa na segunda; "início da semana" e "estado da rotina na semana" em `utils/dayKey.js` | habito-tarefa |
| `payVehiclePayment`, `createFinanceEntry`, `saveWatchlistItem`, `updateEvent`, `deleteEvent` | As cinco ações restantes | acoes-restantes |
| `PATCH /api/events/:id` | Mudança parcial de compromisso. Hoje a edição substitui tudo, e arrastar no calendário apaga a hora e a cor | calendario-enxuto |
| Sinal "o app abriu por um aviso" | Para o popup de emoções não aparecer nesse caso. Ponto único `noticeSignal` em `frontend/src/lib/noticeOpen.js` (feito por `emocoes-popup`, 19/12/2026): Android pelo ouvinte do toque, navegador pela marca `de=aviso` que o `sw.js` põe no endereço; vale até o app sair da tela | entrega-de-avisos, emocoes-popup |
| `/app/configuracoes/atividades` | Novo endereço dentro de Configurações. O de Convites não existe mais: o convite sai do app em `chat-inicio` | enxugar-modulos |

Peças usadas por mais de uma tarefa da Entrega 2, que só a última a rodar pode apagar:
`useEmotionJarPhysics.js` e `useDeviceTilt.js` (Doces e o pote de emoções), `MoveControls.jsx`
(Atualizações e Watchlist), e os estilos `update-*`, que Convites também usava (o convite sai em `chat-inicio`, que deixa esses estilos onde estão).
Situação em 19/12/2026 (`enxugar-modulos`): `MoveControls.jsx` e os estilos `update-*` foram apagados; `useEmotionJarPhysics.js` e `useDeviceTilt.js` ficam (o pote continua).

Comandos avulsos do servidor ficam em `calendario-web/backend/src/`, ao lado de `seed.js`, não leem o `.env` (endereço em `--banco=`) e gravam cópias em `backups/` (fora do git): `migrateAlternado.js` (`sem-vez-alternada`) e `limparModulos.js` (`enxugar-modulos`: `exportar`, `apagar`, `conferir` de Doces e Atualizações).

## Google e WhatsApp

Acrescentado depois dos planos de `agenda-google`, `whatsapp-na-vps`, `robo-no-grupo` e
`resumo-no-grupo`.

| Nome | Para que serve | Tarefa |
|---|---|---|
| `services/google/` (`auth`, `calendarClient`, `eventMapper`, `sync`), `GoogleLink`, `GoogleEventLink`, rotas `/api/google/*` | A conexão da conta, a tradução do compromisso do app para o Google e o reenvio | agenda-google |
| `services/whatsapp/` (`evolutionClient`, `filter`, `health`, `sendToGroup`, `groupInbox`, `groupPosts`), `WhatsappLink`, `WhatsappLog`, rotas `/api/whatsapp/*` | A ligação com a Evolution, o filtro que só deixa passar o grupo cadastrado, e a checagem de sinal | whatsapp-na-vps |
| `POST /api/bot/whatsapp` | **Ajuste:** nasce em `whatsapp-na-vps` (segredo, filtro, sinal); `robo-no-grupo` acrescenta o tratamento das mensagens | whatsapp-na-vps |
| `GroupPost` | **Exceção à regra "tudo passa pela fila":** a mensagem automática ao grupo tem registro e limites próprios, porque a fila é por pessoa e o resumo sairia em dobro. Os avisos às pessoas continuam na fila | resumo-no-grupo |
| `G.robo-sem-sinal`, `G.robo-voltou` | Avisos de estado do robô | whatsapp-na-vps |
| Entradas opcionais de `receive` | A hora em que a mensagem foi enviada e "em resposta a qual mensagem" | robo-no-grupo |
| Assunto de cada linha de `buildMorningSummary` | Para o resumo do grupo tirar o que é pessoal | avisos-essenciais (pedido de resumo-no-grupo) |

Dependências acrescentadas a `whatsapp-na-vps`: `fila-de-avisos` e `avisos-essenciais` (o aviso
"robô sem sinal").

**Ponto ainda sem acordo entre planos:** em `cerebro-do-robo` só o dono da pergunta responde; em
`robo-no-grupo`, a resposta que cita a pergunta do robô vale de quem vier. Decidir antes de
executar `robo-no-grupo`.

## Regras que valem para todas as tarefas

- **Relógio**: roda dentro do servidor, na VPS, a cada minuto, e chama a rodada da fila.
- **Dia e hora**: todo cálculo de "hoje", "amanhã" e "faltam X dias" usa o horário de São Paulo,
  pelo utilitário de dia que já existe (`utils/dayKey.js`). Nada novo usa horário universal.
- **Nenhum aviso sai direto**: tudo passa pela fila. Os envios diretos de hoje
  (`reminderService`, `habitReminderService`, `habitNudgeService`, `notifyPartner`) migram para
  ela nas tarefas de avisos.
- **Ação do robô não gera o aviso "novo evento" ao par**; quem avisa é a fila, uma vez só.
- **Espaço do casal**: tudo novo carrega `team`, como o resto do banco.

## Famílias de aviso

| Letra | Família | Exemplos |
|---|---|---|
| A | Compromissos | véspera, 1h antes, 15 min antes, na hora, contagem regressiva; "foi?" na Entrega 2 |
| B | Hábitos | na hora, sequência em risco, marco, parcial de meta |
| C | Tarefas | abre o período, fecha o período, semanal parada |
| D | Dinheiro e veículo | conta vencendo, manutenção, meta, reembolso, mês aberto |
| E | Casal | bloco de tarefas fechado, o que o parceiro fez, empurrão, humor do parceiro, reação |
| F | Lazer | sugestão de filme, falta a sua nota |
| G | Robô | pergunta pendente, itens "confira", respostas do chat |
| H | Resumos | manhã, placar do meio-dia, fechamento, semanal |

## Grupos de som (canais no Android)

| Grupo | Padrão | O que entra |
|---|---|---|
| `atencao` | com som | hora marcada, hábito na hora, tarefa esquecida, conta vencendo |
| `casal` | com som | o parceiro marcou ou fez algo, empurrão, humor |
| `conversa` | sem som | respostas e perguntas do robô |
| `sistema` | sem som | resumos, placar, sugestões, incentivo, avisos simples de uso |

Cada pessoa pode trocar o que toca e o que não toca em Configurações (tarefa ajustes-de-avisos).

## Sessão, como ficou no código (sessao-login, 18/12/2026)

| Nome | O que é | Onde |
|---|---|---|
| `issueToken(user)` | Único lugar que emite o passe; validade de `JWT_EXPIRES_IN` ou 90 dias | `backend/src/services/sessionToken.js` |
| `SESSION_INVALID` | Código que o porteiro manda em toda recusa | `backend/src/services/sessionToken.js` e `frontend/src/services/session.js` |
| `POST /api/auth/refresh` | Troca um passe válido por um novo e devolve a pessoa | `backend/src/routes/authRoutes.js` |
| `createSessionStore`, `needsRefresh`, `createRefresher`, `returnPathFrom` | Sessão no aparelho e regras puras | `frontend/src/services/session.js` |
| `createRequest` | Função de chamadas; trata a recusa sozinha | `frontend/src/services/http.js` |
| `api.onSessionExpired`, `api.refreshSession` | Aviso de sessão encerrada e renovação | `frontend/src/services/api.js` |

## Avisos, como ficou no código (entrega-de-avisos, 18/12/2026)

| Nome | O que é | Onde |
|---|---|---|
| `deliver(userId, notice)` | Caminho único de envio. Celular primeiro; navegador só se nenhum celular recebeu. Recusa o vencido. Devolve `{ delivered, via, reason }` (`via`: `android`, `web` ou nulo; `reason`: `expired`, `no-device`, `failed` ou nulo). Não grava sino, não olha preferências | `backend/src/services/notify/deliver.js` |
| Campos do aviso | `id`, `type`, `title`, `body`, `link`, `tag`, `soundGroup`, `expiresAt` e `buttons` (até três `{ code, label }`, de `catalog.buttonsFor`; feito em `botoes-no-aviso`, 18/12/2026). Sem grupo, sai em `atencao` | `notify/deliver.js` (`normalizeNotice`) |
| Grupos de som | `SOUND_GROUPS`, `DEFAULT_SOUND_GROUP`, `resolveSoundGroup`, `hasSound`. O canal Android tem o mesmo nome do grupo | `backend/src/services/notify/soundGroups.js` e `frontend/src/lib/notifyChannels.js` (os dois precisam bater) |
| `itemLink(kind, id, day)` | Monta o endereço do item (`event`, `habit`, `task`) | `backend/src/services/notify/itemLink.js` |
| `readItemLink`, `withoutItemLink` | Lê e tira o item do endereço no app | `frontend/src/lib/itemLink.js` |
| `useItemHighlight(kind, ready)` | Tela que destaca o item vindo do aviso (elemento com `data-item-id`) | `frontend/src/hooks/useItemHighlight.js` |
| `DeviceNotifications` | Registro do aparelho, ouvinte do toque e convite do navegador, na raiz das telas protegidas | `frontend/src/components/layout/DeviceNotifications.jsx` (dentro de `ProtectedRoute`) |
| Sinal "o app abriu por um aviso" | No Android, `location.state.fromNotice === true` na tela aberta pelo toque; ponto único `noticeSignal.active()` (emocoes-popup) | `frontend/src/hooks/useFcmRegistration.js`, `frontend/src/lib/noticeOpen.js` |
| `forgetThisDevice` | Desregistra celular e navegador ao sair da conta | `frontend/src/services/deviceRegistration.js` |
| Payload do navegador | `sw.js` lê `title`, `body`, `link`, `tag`, `silent` (e guarda `id`) | `frontend/public/sw.js` |

## Fila, como ficou no código (fila-de-avisos, 18/12/2026)

| Nome | O que é | Onde |
|---|---|---|
| `NotificationJob` | Campos além dos de cima: `team`, `user`, `type`, `itemType`, `itemId`, `basis` (base da hora), `day`, `sendAt`, `expiresAt`, `key` (única), `tag`, `soundGroup`, `priority`, `link`, `status`, `reason` (motivo de cancelado/vencido: `done`, `deleted`, `changed`, `muted`, `no-device`, `item-<change>`, `expired`), `claimedAt` (reserva), `attempts`, `lastError`, `title`, `body`, `bodySource` (`fixed`/`ai`), `via`, `notification` (registro do sino antigo correspondente), `sentAt`, `openedAt`, `answeredAt`, `seenAt` (visto no sino) | `backend/src/models/NotificationJob.js` |
| `schedule(params)` | Agenda; mesma `key`: pendente é atualizado, cancelado volta a pendente, enviado/vencido/respondido fica. Sem `key`, monta tipo+pessoa+item+hora. Validade padrão = `sendAt` + `validityMs` do tipo | `services/notify/queue.js` |
| `cancelForItem({ itemType, itemId, reason, user? })` | Cancela os pendentes do item; devolve quantos | `queue.js` |
| `itemChanged(...)` | Cancela os pendentes do item (`reason: item-<change>`) e roda `planDayForAll({ filter: { team } })` para hoje | `queue.js` |
| `planDay({ user, dayKey, now })`, `planDayForAll({ dayKey, now, filter })` | Pergunta a cada tipo com `planDay` e agenda (põe `team`, `user`, `type`, `day`). Tipo que falha não para os outros | `queue.js` |
| `runTick({ now })`, `queueStatus()` | A rodada (um aviso por pessoa, prioridade, 5 min de distância, silêncio, pausa, chaves, releitura, reserva) e o estado para a rota de saúde (`lastTickAt`, `lastTickMs`, `pending`) | `queue.js` |
| `MIN_GAP_MS`, `isQuiet(now, settings)` | Distância mínima (5 min) e o teste de silêncio | `queue.js` |
| Contrato do tipo | `code`, `family`, `soundGroup`, `priority`, `validityMs`, `build(job, item, now)` obrigatórios; `timed`, `offSwitch: { field, offWhen }`, `load(job)`, `isDone(item, job)`, `basisOf(item, job)`, `planDay({ user, dayKey, now })` opcionais. `build` devolve `{ title, body, link?, bodySource? }` | `services/notify/catalog.js` |
| `PRIORITY` | `timed` 10, `money` 20, `bot` 30, `partner` 40, `routine` 50, `summary` 60, `leisure` 70, `test` 90 (menor sai primeiro) | `catalog.js` |
| `defineType`, `getType`, `listTypes`, `removeType`, `isMutedBy` | Registro dos tipos (`removeType` é para testes) | `catalog.js` |
| `G.teste` | Tipo de teste: `atencao`, prioridade `test`, vale 10 min | `catalog.js` |
| Relógio | Despertadores novos: `fila-de-avisos` (`* * * * *`) e `planejar-o-dia` (`10 0 * * *`, depois da virada das tarefas às 00:05). Na subida, `recoverMissedWork` planeja o dia e roda uma rodada | `services/clock.js` |
| `GET /api/health` → `notifyQueue` | `{ lastTickAt, lastTickMs, pending }` (ou `{ error }` se o banco não responder em 2 s) | `backend/src/app.js` |
| `GET /api/notifications/feed?before=<cursor>` | `{ items, hasMore, nextCursor }`; linha: `{ id, source ('queue'/'history'), type, title, body, link, at, read }`. Cursor `<ISO>|<id>` | `controllers/notificationController.js` |
| `PATCH /api/notifications/feed/seen` | Marca os avisos da fila como vistos (abrir o sino). `read-all` também marca; `unread-count` soma os dois registros | `controllers/notificationController.js` |
| `POST /api/push/test-queued` | Agenda `G.teste` para daqui a 1 minuto (chave nova a cada toque) | `controllers/pushController.js` |
| `timeKeyFromDate`, `currentTimeInTimezone`, `zonedDateTime(dayKey, 'HH:MM')`, `dayKeyFromDate` | Hora de São Paulo num lugar só | `backend/src/utils/dayKey.js` |
| `appendFeedPage`, `feedTimeLabel` | Regras puras da lista do sino | `frontend/src/lib/notificationFeed.js` |
| `api.getNotificationFeed(before)`, `api.markNotificationFeedSeen()`, `api.testQueuedPush()` | Chamadas novas | `frontend/src/services/api.js` |

## Avisos essenciais, como ficou no código (avisos-essenciais, 18/12/2026)

| Nome | O que é | Onde |
|---|---|---|
| Tipos registrados | `A.1h`, `A.15min`, `A.na-hora` (os três `timed`), `A.vespera`, `A.contagem`, `B.na-hora`, `B.sequencia-em-risco`, `C.abre-periodo`, `C.fecha-periodo`, `H.manha`, `H.fechamento`, `E.direto` (provisório), `E.bloco-fechado`, `E.tarefa-feita`. Um arquivo por família; `catalog.js` carrega `types/` no fim | `backend/src/services/notify/types/` (`events`, `habits`, `tasks`, `summaries`, `couple`) |
| `planGraceMs` | Campo opcional do tipo: até quanto tempo depois da hora o planejamento ainda cria o aviso (padrão: a validade). `planDay` da fila descarta o que já venceu | `notify/catalog.js`, `notify/queue.js` |
| `load` sem item | A releitura vale para qualquer tipo com `load`, mesmo sem `itemId` (relê pela pessoa e pelo dia) | `notify/queue.js` |
| `itemChanged({ ..., now })` | `now` opcional (testes); `itemType` ganhou `'Habit'`; `itemId` pode faltar (só replaneja) | `notify/queue.js` |
| `isEventForUser(event, userId)`, `eventRecipients(event)` | Quem recebe um compromisso: os dois, ou só a pessoa de `onlyFor`; sem quem silenciou lembretes | `notify/eventRecipients.js` |
| `eventDayKey`, `occurrenceDays(event, de, até)`, `occursOn(event, dia)`, `occurrenceInstant(event, dia)` | Datas de um compromisso em dia de São Paulo (lidas pelos dígitos) e o instante da hora marcada | `backend/src/utils/recurrence.js` |
| `isDayExpected` | Exportada (feito aqui, antes de `chat-inicio`) | `services/habitStreakService.js` |
| `habitStateFor`, `habitsForUserOnDay` | Hábitos que valem para a pessoa no dia, com "já fez?" e o andamento da semana | `notify/habitDay.js` |
| `learnUsualSchedule(marcações, dia)`, `USUAL` | Hora e dias de costume de um hábito sem horário (função pura) e os valores de partida | `notify/habitUsualTime.js` |
| `buildMorningSummary`, `buildNightSummary` | `{ counts, lines: [{ subject, text }], title, body }` ou null; `subject`: `events`, `habits`, `tasks`, `open` | `notify/summaries.js` |
| `TIMES`, `PERIODS`, `PERIOD_KEYS`, `PARTNER_DELAY_MS` | Grade de horários e horas dos períodos, num ponto só | `notify/timetable.js` |
| `plural`, `joinList`, `hourLabel`, `weekdayDate`, `inLabel` | Pedaços dos textos fixos | `notify/wording.js` |
| `TaskItem.completedBy` | Quem concluiu (interno) | `models/TaskItem.js` |
| `Event.DEFAULT_REMINDER_OFFSETS` | `[10, 5, 3, 1]`; `convertReminderOffsets()` e `npm run migrate:offsets` (conversão única de `[5, 3, 1]`) | `models/Event.js`, `services/reminderOffsets.js`, `src/migrateReminderOffsets.js` |
| Saíram | `reminderService`, `habitReminderService`, `ReminderLog`, `HabitReminderLog`, `POST /api/reminders/run-now`, os despertadores `lembretes-de-compromisso` e `lembretes-de-habito`, `api/cron/event-reminders.js` e `api/cron/habit-reminders.js`, o aviso "Dia completo" | — |

## Robô, como ficou no código (frases-de-teste, 18/12/2026)

| Nome | O que é | Onde |
|---|---|---|
| `interpret({ message, context, provider?, timeoutMs? })` | A chamada à IA, igual para qualquer fornecedor. Devolve `{ decision, actions, question, missing, reply, provider, model, usage: { inputTokens, outputTokens }, ms, raw }`. Erros: `AI_NOT_CONFIGURED`, `AI_BAD_RESPONSE`, `AI_UNKNOWN_PROVIDER` (com `provider`, `ms`, e `raw`/`usage` quando houver) | `backend/src/services/bot/interpret.js` |
| Forma do contexto | `{ now: 'AAAA-MM-DDTHH:MM' (São Paulo), sender, couple: [{ id, name, aliases? }], habits: [{ id, name, owner, mode }], tasks: [{ id, title, kind, period, owner }], events: [{ id, title, date, time }], vehicles: [{ id, name, payments: [{ id, label, dueDate, amount }] }], watchlist, pending: null \| { id, from, question, draft } }`. IDs curtos (H1, T1, C1, P1, Q1); `owner: null` = do casal. **`aliases`**: nomes alternativos de cada pessoa ("Maria Clara", "Clara"; "Victor Paulo", "Paulo"); `cerebro-do-robo` monta o mesmo campo a partir do banco | `services/bot/context.js` (`nowFromDate`) |
| Decisões | `do`, `ask`, `ignore`, `refuse` (entendeu, mas não há tipo de ação: "recusou com explicação") | `services/bot/actionTypes.js` |
| Tipos de ação | `createEvent`, `createTask`, `completeTask`, `checkinHabit`, `answerPending`; Entrega 2: `payVehiclePayment`, `saveWatchlistItem`, `createFinanceEntry`, `updateEvent`, `deleteEvent`, **`createEmotionEntry`** (registrar sentimento; a ação tem dona e está feita: `services/actions/createEmotionEntry.js`, 19/12/2026) | `services/bot/actionTypes.js` |
| Campos da ação | `type`, `confidence` (`high`/`medium`/`low`) e, conforme o tipo: `title`, `date`, `time`, `recurrence`, `daysOfWeek`, `category`, `onlyFor`, `taskKind`, `period`, `owner`, `itemId`, `person`, `day`, `quantity`, `amount`, `description`, `paidBy`, `mediaType`, `emotion`, `intensity` | `services/bot/responseFormat.js` |
| Reserva e conferência | `interpret` tenta de novo no modelo de reserva quando a resposta vem inválida ou com confiança baixa (devolve também `fallbackUsed` e `attempts`); `checkAgainstContext` recusa item de tipo errado ou ausente, pessoa de fora do casal e hábito em dia futuro, como `AI_BAD_RESPONSE`. O Gemini tenta de novo sozinho em 503 | `services/bot/interpret.js`, `services/bot/contextCheck.js`, `services/bot/providers/gemini.js` |
| `SYSTEM`, `buildPrompt(message, context)` | As instruções (parte fixa) e a parte com o contexto e a mensagem | `services/bot/instructions.js` |
| `callGemini({ system, user, schema, model?, signal?, parse? })` | A chamada única ao Gemini; devolve `{ json, text, usage, model }` | `services/aiService.js` |
| Tabela de preços | `checkedAt`, `usdToBrl`, `models: [{ match, inputPerMTok, outputPerMTok }]`; a aba "Uso da IA" usa a mesma | `services/bot/prices.js` |
| `BOT_AI_PROVIDER` (`gemini`), `BOT_GEMINI_MODEL` (padrão `gemini-3.5-flash-lite`, escolha do usuário em 18/12/2026), `BOT_GEMINI_FALLBACK_MODEL` (padrão `gemini-3.8-flash`; `off` desliga); `ANTHROPIC_API_KEY` e `BOT_CLAUDE_MODEL` ficam previstas, sem uso (o robô ficou só com o Gemini) | Variáveis novas; `servidor-na-vps` leva para a VPS | `.env.example` |
| `npm run eval:bot`, `evals/` | Cenário, frases (`phrases.js`, com modelo para frase nova), corretor (`scoreRun`), placar (`summarizeProvider`, `chooseProvider`, `renderScoreboard`), lote de avisos (`measureNotices`) | `backend/evals/` |

## Ações restantes, como ficou no código (acoes-restantes, 18/12/2026)

| Nome | O que é | Onde |
|---|---|---|
| `payVehiclePayment(actor, { paymentId })` | Pagar parcela; a parcela pendente que fica paga marca a despesa do mês no Financeiro (uma só, mesmo valor, em aberto) ou lança uma nova, já paga. Desfazer volta os dois lados | `services/actions/payVehiclePayment.js`, `vehicleFinance.js` |
| `VehiclePayment.financeEntry`, `financeLink` | O lançamento que a parcela marcou (`marcou`) ou lançou (`lancou`) | `models/VehiclePayment.js` |
| `createFinanceEntry(actor, input)`, `expenseFromChat(...)` | Lançar receita ou despesa; a forma do chat é despesa de hoje (São Paulo), paga, por quem escreveu | `services/actions/createFinanceEntry.js` |
| `assertMonthOpen`, `isMonthClosed`, `syncLinkedGoal`, `unsyncLinkedGoal`, `syncReimbursement`, `brl` | Regras do Financeiro sem pedido de tela | `services/actions/financeRules.js` |
| `saveWatchlistItem(actor, input, { skipSameTitle, lookup })` | Salvar item; na forma do robô não repete título e busca a capa depois | `services/actions/saveWatchlistItem.js` |
| `updateEvent(actor, { eventId, changes })` | Corrigir compromisso, só os campos recebidos; a rota PUT manda o conjunto inteiro | `services/actions/updateEvent.js` |
| `deleteEvent(actor, { eventId })` | Apagar; o desfazer recria com o mesmo identificador | `services/actions/deleteEvent.js` |
| `Event.skippedDates`, `skipEventDate(actor, { eventId, day })` | Dias (AAAA-MM-DD) em que a série não acontece. Respeitados por `occurrenceDays` (servidor) e `isSkippedDay` (tela) | `models/Event.js`, `services/actions/skipEventDate.js`, `utils/recurrence.js`, `frontend/src/lib/recurrence.js` |
| `createRecurringBill(actor, { description, amount, firstDay, months, category })`, `payFinanceEntry(actor, { entryId })`, `oldestOpenInSeries(entry)` | Conta que se repete por meses (série "com prazo" no Financeiro) e pagar a mais antiga em aberto | `services/actions/recurringBill.js` |
| Tipos de ação novos | `createRecurringBill`, `payFinanceEntry`; campos novos `months`, `financeCategory`; `updateEvent.onlyFor` aceita `casal` | `services/bot/actionTypes.js`, `responseFormat.js` |
| Contexto novo | `bills: [{ id: 'B1', label, dueDate }]` (contas em aberto, sem valor) e `financeCategories: [nome]` | `services/bot/buildContext.js`, `context.js` |
| `actionTableRestantes.js` | As linhas da tabela de execução das ações da Entrega 2 | `services/bot/` |
| `NEVER_BY_GUESS`, `parseScope` | Apagar nunca vai por palpite; "só a próxima"/"todas" lidos pelo código | `services/bot/receive.js` |

## Calendário enxuto, como ficou no código (calendario-enxuto, 18/12/2026)

| Nome | O que é | Onde |
|---|---|---|
| `PATCH /api/events/:id` | Mudança parcial: só os campos de `EDITABLE` que vierem; aceita `onlyFor` (vazio = dos dois). Usada pela edição simples, pelo formulário completo e pelo arrastar. O `PUT` continua substituindo tudo | `controllers/eventController.js` (`patch`) |
| `POST /api/events/:id/occurrence` | `{ day, scope: 'one' \| 'following', remove?, changes? }`: "só este dia" ou "este e os próximos", para mudar ou apagar. Devolve `{ event, created }`. Recusa compromisso de rotina (409) e dia em que ele não cai (400) | `controllers/eventController.js` (`occurrence`) |
| `changeOccurrence(actor, { eventId, day, scope, remove, changes })` | A ação por trás da rota. `one` + apagar = `skipEventDate`; `one` + mudar = pula a data e cria um avulso; `following` = série antiga com `endDate` na véspera e série nova a partir do dia (dias da semana deslocados junto, contagem de vezes continuada); na primeira vez, vale para a série inteira | `services/actions/eventOccurrence.js` |
| `Event.seriesOf` | A série original de onde veio um avulso de "só este dia" ou uma série nova de "este e os próximos". `agenda-google` pode usar para tratar os dois como a mesma série | `models/Event.js` |
| `eventOccurrences(event, início, fim)` | A conta das telas sem os dias pulados | `frontend/src/lib/recurrence.js` |
| `quickEdit.js` | `quickFormFrom`, `changedFields`, `needsScope`, `recurrenceInWords`, `itemToOpen` | `frontend/src/features/calendar/` |
| `QuickEditPanel.jsx` | A edição simples por toque (título, dia, hora, Salvar, Apagar, Mais detalhes; rotina: Apagar rotina) | `frontend/src/features/calendar/` |
| Toque no compromisso da faixa "hoje" | Navega para `/app/calendario?item=<id>&dia=<dia>`, como o aviso (`tapAction` devolve `id`) | `frontend/src/features/inicio/` |

## Rotina, como ficou no código (habito-tarefa, 18/12/2026)

| Nome | O que é | Onde |
|---|---|---|
| `Routine` | Nome, dono, `daysOfWeek`, `time`, `startDay`, `skippedWeeks` (segundas), `event`, `pastEvents`, `habit`, `task`, `archived` | `models/Routine.js` |
| `Event.routine`, `Habit.routine`, `TaskItem.routine` | A rotina de que a peça faz parte (`null` nas comuns). Nome, dia e hora só mudam pela rotina (409) | `models/`, `services/actions/routineLock.js` |
| `GET/POST /api/routines`, `PUT/DELETE /api/routines/:id`, `POST /api/routines/:id/skip` (`{ day? }`), `POST /api/routines/:id/unskip` (`{ week }`) | Rotas da rotina | `routes/routineRoutes.js`, `controllers/routineController.js` |
| `createRoutine`, `updateRoutine`, `deleteRoutine`, `skipRoutineWeek`, `unskipRoutineWeek` | Ações da rotina; `createRoutine` aceita `fromEvent` | `services/actions/routine.js` |
| `createHabit` | Criar hábito (o robô usa quando o pedido não tem hora) | `services/actions/createHabit.js` |
| `mondayStartKey`, `routineWeekState` | Segunda-feira da semana; estado da rotina na semana | `utils/dayKey.js`, `utils/routineWeek.js` |
| `routineStreak`, `recalcRoutineStreak`, `recomputeHabitStreak` | Sequência por semanas cheias, refeita das marcações; refazer a sequência de hábito comum | `services/routineStreak.js`, `routineStreakRecalc.js`, `habitStreakService.js` |
| `withRoutineState`, `weekStates` | A tarefa da rotina "feita" lendo o hábito | `services/routineState.js` |
| `today.routines` | `[{ id, name, time, owner, habitId, taskId, eventId, streak, done, checkinId, week }]` na faixa "hoje"; as peças ficam fora de `events`/`habits`/`tasks` | `services/today.js` |
| `A.rotina-1h`, `A.rotina-foi` | Aviso 1 hora antes (botão Feito) e "foi?" 1 hora depois se não marcou (Fui/Não fui). Provisórios | `services/notify/types/routines.js` |
| `A.foi`, `EventAttendance` | "Foi?" do compromisso comum; resposta por compromisso, dia e pessoa (`fui`/`nao-fui`) | `services/notify/types/attendance.js`, `models/EventAttendance.js`, `services/attendance.js` |
| Tipos de ação do robô | `createRoutine` (`owner: 'casal'` faz duas), `skipRoutineWeek`, `createHabit`; contexto ganha `routines: [{ id: 'R1', ... }]` | `services/bot/actionTypes.js`, `buildContext.js` |


## Catálogo completo, como ficou no código (catalogo-completo, 18/12/2026)

| Nome | O que é | Onde |
|---|---|---|
| `DailyScore` | Placar do dia por pessoa: `team`, `user`, `day`, `tasksDone`, `tasksTotal`, `habitsDone`, `habitsTotal` (rotina conta como hábito). Gravado pela virada antes de zerar as diárias | `models/DailyScore.js` |
| `scoreFor(user, dia)`, `recordScoresBeforeReset(hoje)` | A conta do dia de agora (com o que falta) e a gravação de ontem, chamada por `resetTaskItems` | `services/dailyScore.js` |
| `summarizeHabits`, `summarizeFinance`, `summarizeEmotions`, `summarizeTasks` | As contas da semana, fora da rota da tela Resumo (para `enxugar-modulos`) | `services/weeklySummary.js` |
| `weekScore(user, dia)`, `postWeeklyToConversation`, `postWeeklyForAllTeams` | A semana de segunda até o dia; o resumo inteiro como fala do robô, uma vez por semana | `services/notify/sources/weekly.js` |
| `H.placar`, `H.previa`, `H.semanal`, `H.casal-semana` | 12h30, 20h30, domingo 19h, quarta 20h; `buildPreview` tira a linha que a véspera já disse | `services/notify/sources/scores.js`, `weekly.js` |
| `countDay`, `balanceDay`, `balanceDayForAll`, `FLOOR` (28), `CEILING` (40), `dayPlanFor` | O planejador do dia. Tipo leve declara `light` (`facts`, `slow`, `extra`) e `lightPlan`; rodízio lento declara `factRepeatDays` | `services/notify/planner.js` |
| `NotifyDayPlan.cut` com `E.parceiro-fez` | Dia acima do teto mesmo com cortes: o agrupado do parceiro junta em 1 hora | `services/notify/partnerActivity.js` |
| Despertadores novos | `contar-o-dia` (`45 6 * * *`), `recontar-o-dia` (`0 12,17 * * *`), `resumo-da-semana` (`0 19 * * 0`); na subida depois das 6h45 a conta roda de novo | `services/clock.js` |

## Feito em emocoes-popup (19/12/2026)

| Nome | O que é | Onde |
|---|---|---|
| `noticeSignal`, `openedByNoticeFrom`, `withNoticeMark`, marca `de=aviso` | "O app abriu por um aviso", um ponto só; o `sw.js` tem uma cópia de `withNoticeMark` | `frontend/src/lib/noticeOpen.js`, `frontend/public/sw.js` |
| `/app?emocao=1` | Endereço que abre a folha de emoções direto na tela inicial; é o destino de `G.como-esta` | `frontend/src/lib/noticeOpen.js` (`wantsEmotionSheet`), `backend/src/services/notify/sources/bot.js` |
| Anotação `emocao_perguntada:<id da pessoa>` | "Já perguntei nesta faixa" (`dia\|faixa`), no aparelho; `ajustes-de-avisos` pode usar para uma chave de desligar a folha | `frontend/src/features/emocoes/emocoesUtils.js` (`createAskedStore`) |
| `backStack.size()` | Quantas peças estão abertas por cima da tela | `frontend/src/hooks/backStack.js` |
| `readItemLink` tipo `emotion` | `/app/emocoes?item=<id>` abre o detalhe do registro | `frontend/src/lib/itemLink.js`, `features/emocoes/EmocoesPage.jsx` |
| `EmotionEntry.period` `madrugada` | Quarta faixa aceita pelo registro; a ação não avisa o par nela | `backend/src/models/EmotionEntry.js` |

## Registro de emoção pelo robô (19/12/2026)

| Nome | O que é | Onde |
|---|---|---|
| `createEmotionEntry(actor, { day, period, emotion, intensity, note?, reasons?, reasonOther? }, { now? })` | Registrar como a pessoa está. A rota `POST /api/emotion-entries` chama a mesma ação. Devolve `{ entry, botAction }`. Avisa a fila (`itemChanged`, `EmotionEntry`, antes do aviso, porque `itemChanged` cancela os pendentes do item) e o par por `partnerDid` (`kind: 'emotion'`, `E.humor`), nunca na faixa `madrugada` | `backend/src/services/actions/createEmotionEntry.js` |
| `periodAt(date)` | A faixa de um instante pela hora de São Paulo, mesma regra de `currentPeriod` da tela | `backend/src/services/actions/createEmotionEntry.js` |
| Robô: `createEmotionEntry` | Só de quem manda (a do par vira recusa explicada); faixa sem dizer, ou que ainda não chegou, é a de agora (de madrugada, `madrugada`); intensidade 3 quando não dita; emoção fora da lista e dia futuro são descartados | `backend/src/services/bot/actionTable.js`, `validate.js`, `replies.js` |
| Desfazer `createEmotionEntry` | Apaga o registro; só quem registrou desfaz; recusa se alguém mexeu (ideia de apoio, emoção trocada). `BotAction` ganhou o tipo `createEmotionEntry` e o item `EmotionEntry` | `backend/src/services/actions/undoRestantes.js`, `undoAction.js` |

## Google Agenda, como ficou no código (agenda-google, 19/12/2026)

| Nome | O que é | Onde |
|---|---|---|
| `GoogleLink` | A conexão de uma pessoa: `status` (`disconnected`, `connected`, `needs-reconnect`), e-mail, tokens cifrados, `calendarId` da agenda "AppCasal", última ida e último erro | `backend/src/models/GoogleLink.js` |
| `GoogleEventLink` | Um compromisso enviado à agenda de uma pessoa (`event`, `user`, `googleId` = `_id` do compromisso, `sentHash`, `pending` `upsert`/`delete`, tentativas). Sobrevive ao apagar; é a fila de reenvio | `backend/src/models/GoogleEventLink.js` |
| `services/google/transport.send` | O único caminho de rede até o Google; os testes trocam por `tests/helpers/fakeGoogle.js` | `backend/src/services/google/transport.js` |
| `toGoogleEvent(event)` | Compromisso → evento do Google (fim 1 hora depois, dia inteiro, repetição, `Event.skippedDates` como `EXDATE`); null = série sem datas | `backend/src/services/google/eventMapper.js` |
| `sync.runRound()` / `sync.requestRound()` | A rodada (confere e envia um lote; despertador `agenda-google`, a cada minuto) e o empurrão. O empurrão sai de `actions/announce.js` para todo `itemType: 'Event'` e só roda onde o relógio está ligado | `backend/src/services/google/sync.js` |
| `G.google-reconectar` | Aviso "Google Agenda desconectado", só para a pessoa cuja autorização caiu, uma vez por queda | `backend/src/services/notify/types/google.js` |
| `/api/google/status`, `connect`, `callback`, `disconnect`, `resend` | Da pessoa logada; `callback` vem do Google sem sessão e lê a pessoa da marca assinada (`state`) | `backend/src/routes/googleRoutes.js` |
| Variáveis | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `GOOGLE_TOKEN_KEY`, `GOOGLE_TEAMS` (opcional). Sem as quatro primeiras, tudo desligado | `backend/src/services/google/config.js` |

## WhatsApp do robô, como ficou no código

Acrescentado por `whatsapp-na-vps` (19/12/2026). Caminhos relativos a `calendario-web/backend/src/`.

| Nome | Para que serve | Onde |
|---|---|---|
| `POST /api/bot/whatsapp` | **Nasce em `whatsapp-na-vps`** (não em `robo-no-grupo`): segredo no cabeçalho `x-appcasal-secret`, filtro antes de tudo, sinal, estado da ligação. Montada antes do leitor geral de JSON; nunca registra o corpo. `robo-no-grupo` liga o tratamento em `inbox.onGroupMessage(fn)`, que recebe `{ team, event, data, at }` só das mensagens do grupo cadastrado | `routes/whatsappWebhookRoutes.js`, `services/whatsapp/inbox.js` |
| `WhatsappLink` | Uma por espaço: `owner`, `state` (`disconnected`, `connecting`, `connected`), `stateSince`, `lastStatusReason`, `phone`, `lastSignalAt`, `lastRestartAt`, `outageStartedAt`, `outageNotifiedAt`, `appOnlyAuto`, `appOnlyForced`, `appOnlySince`, `groupJid`, `groupName`, `members` (`user`, `role` `owner`/`partner`, `jids`, `name`), `sentIds` (últimos 50) | `models/WhatsappLink.js` |
| `WhatsappLog` | Quedas (`outage`, com `startedAt` e `endedAt`), `restart`, `app-only-on`, `app-only-off`; apagado em 90 dias | `models/WhatsappLog.js` |
| `services/whatsapp/` | `evolutionClient` (único caminho até a Evolution; testes usam `tests/helpers/fakeEvolution.js`), `filter` (`classify`), `inbox`, `state` (`applyConnection`, `setAppOnly`), `health` (`runSignalCheck`, despertador `sinal-do-whatsapp`), `status` (`statusOf`, `isGroupActive`), `sendToGroup` (`sendToGroup({ team, text, to? })`, `MARK` = U+2063, `PREFIX` = `🤖 `) | `services/whatsapp/` |
| `/api/whatsapp/*` | `status`, `pair`, `restart`, `groups`, `group`, `participants`, `members`, `app-only`. Só o espaço `WHATSAPP_TEAM` (os outros: 404); parear, grupo e quem é quem só o dono do número | `routes/whatsappRoutes.js` |
| `G.robo-sem-sinal`, `G.robo-voltou` | Grupo `sistema`, nível essencial, um por queda para cada pessoa; o de volta leva `facts.minutes` | `services/notify/types/whatsapp.js` |
| Variáveis | `EVOLUTION_URL`, `EVOLUTION_API_KEY`, `WHATSAPP_WEBHOOK_SECRET` (sem as três, tudo desligado), `EVOLUTION_INSTANCE`, `WHATSAPP_WEBHOOK_URL`, `WHATSAPP_TEAM` | `services/whatsapp/config.js` |
| Instalação | `deploy/evolution/` (não `infra/whatsapp/`): Evolution `v2.3.8` sem Redis, Postgres, `instalar.sh`, `conferir.sh`, `ROTEIRO.md` | `deploy/evolution/` |

## Robô no grupo, como ficou no código

Acrescentado por `robo-no-grupo` (19/12/2026). Caminhos relativos a `calendario-web/backend/src/`.

| Nome | Para que serve | Onde |
|---|---|---|
| `receive({ ..., sentAt?, group? })` | `sentAt`: hora em que a mensagem foi escrita; "hoje" e "amanhã" contam dela (nunca no futuro). `group: { questionsAllowed }`: no grupo, dúvida sem dado faltando vira palpite com "confira", e passado o teto de perguntas nem a obrigatória sai. `replyTo` continua o de `cerebro-do-robo` | `services/bot/receive.js` |
| `readGroupMessage(event, data)` | Lê o aviso do grupo: `text`, `audio`, `vote` (para `resumo-no-grupo`), `edit`, `delete`, `drop`; desembrulha temporária e "ver uma vez" | `services/whatsapp/filter.js` |
| `groupInbox` | `start()` (ligado em `server.js`), fila em memória por espaço, três travas, autor, idade (6 h e cadastro do grupo), resposta no grupo, "desfaz", edição, apagar, áudio, `announceIfFromGroup` (pergunta vencida do grupo também sai no grupo), `QUESTIONS_PER_HOUR` = 4 | `services/whatsapp/groupInbox.js` |
| `sendToGroup({ team, text, to?, quote? })`, `reactInGroup({ team, key, emoji })` | Citar e reagir, com o prefixo `🤖 Nome: `. **Disjuntor** (`LIMITS`: 10 por minuto, 40 por hora, textos e reações somados, valem também para `resumo-no-grupo`): passou, liga "só app" forçado e avisa o dono (`G.robo-pausado`) | `services/whatsapp/sendToGroup.js` |
| `shortLine(items)` | A linha curta: "Dentista, qui 24/12 às 15h", até duas ações e "e mais N" | `services/whatsapp/groupLine.js` |
| `services/whatsapp/audio` | Limites (2 min, 3 MB), baixar (`evolutionClient.getMediaBase64`, a mensagem inteira no corpo), transcrever (`aiService.transcribeAudio`, Gemini), uso em `AiUsage` com `purpose: 'audio'` (`audioCalls` em `readUsage`) | `services/whatsapp/audio.js` |
| `WhatsappLink.groupSince`, `WhatsappLink.robotName` | Quando o grupo foi cadastrado; o nome depois do 🤖 (`POST /api/whatsapp/robot-name`, qualquer um dos dois) | `models/WhatsappLink.js` |
| `BotMessage.groupReplyIds`, `deletedInGroupAt`, `editedAt`, `fromAudio` | As linhas que o robô mandou por esta mensagem (citar a pergunta leva de volta a ela) e as marcas da conversa (`GET /api/bot/conversation` devolve as três últimas) | `models/BotMessage.js` |

## Resumo no grupo, como ficou no código

Acrescentado por `resumo-no-grupo` (19/12/2026). Caminhos relativos a `calendario-web/backend/src/`.

| Nome | Para que serve | Onde |
|---|---|---|
| `GroupPost` | Uma mensagem automática ao grupo: `subject` (`manha`, `tarefas`, `cobranca`, `semanal`), `day`, `person` (enquete), `key` única, `state` (`sending`, `sent`, `skipped`, `expired`, `failed`, `empty`), `messageId`; na enquete, `options` (nome → tarefa), `votes` (escolha inteira de cada pessoa) e `marked` (o que a enquete marcou). **Não passa pela fila** (a fila é por pessoa) | `models/GroupPost.js` |
| `services/whatsapp/groupPosts/` | `subjects` (lista FECHADA de assuntos e janelas), `limits` (`LIMITS`: 5 por dia, 30 min, silêncio 22h às 7h, 0 a 6 min de variação; `decide`), `compose` (textos fixos e `pollFor`, até 10 opções), `round.runRound` (despertador `resumo-no-grupo`, a cada minuto), `votes.handleVote` | `services/whatsapp/groupPosts/` |
| `sendPollToGroup({ team, name, values })`, `tripBreaker(link, { now, reason })` | Enquete com as travas de `sendToGroup`; abrir o disjuntor ("só app" forçado e `G.robo-pausado`), usado também por três falhas seguidas do resumo | `services/whatsapp/sendToGroup.js` |
| `evolutionClient.sendPoll(number, { name, values, selectableCount })` | `POST /message/sendPoll` (2 a 10 opções na 2.3.8) | `services/whatsapp/evolutionClient.js` |
| `readGroupMessage` → `vote.selected` | Os nomes escolhidos (a escolha inteira); null se a Evolution não abriu o voto | `services/whatsapp/filter.js` |
| `WhatsappLink.groupPosts` (`enabled`, `morningTime`) | Liga/desliga (começa desligado) e horário do resumo (7h a 10h); `POST /api/whatsapp/group-posts`, e `groupPosts` (com `lastMorningAt`) no `GET /api/whatsapp/status` | `models/WhatsappLink.js`, `controllers/whatsappController.js` |
| `weeklyLines({ team, dayKey, withEmotions })` | As linhas do resumo da semana, para a conversa e (sem humor) para o grupo | `services/notify/sources/weekly.js` |

## Conversas no Drive, como ficou no código

Acrescentado por `contexto-no-drive` (19/12/2026). Caminhos relativos a `calendario-web/backend/src/`.

| Nome | Para que serve | Onde |
|---|---|---|
| `DriveLink` | A conexão do espaço do casal com o Drive: **uma por espaço** (não por pessoa), com o dono (`user`, quem conectou), os tokens cifrados, os ids da pasta, da subpasta `conversas` e dos arquivos (`files`), o marcador `sentUntil` (até onde as mensagens já foram), `readmeWrittenAt`, `contextWrittenAt`, `lastSentAt`, `lastError`, `failures`. Separado do `GoogleLink`: quem só usa a agenda nunca dá acesso ao Drive | `models/DriveLink.js` |
| `services/driveExport/` | `config` (`driveConfig`, `isDriveEnabled`, `DRIVE_SCOPE`, nome da pasta), `dayFile.buildDayMarkdown({ team, dayKey })`, `contextFile.buildContextMarkdown({ team, now })` e `buildReadmeMarkdown()`, `driveClient` (`ensureFolders`, `writeFile`), `auth` (conectar, renovar, desconectar), `round` (`runRound`, `writeContext`) | `services/driveExport/` |
| Despertadores `drive-conversas` e `drive-contexto` | A cada 10 minutos, só com mensagem nova (reescreve o arquivo do dia dela e o `contexto.md`); `contexto.md` de novo às 00h30 | `services/clock.js` |
| Rotas `/api/google/drive/status`, `/connect`, `/disconnect` | O cartão "Conversas no Drive" em Configurações. O retorno do Google é o mesmo da agenda (`/api/google/callback`); a marca (`state`) com `purpose: 'drive-connect'` manda para o Drive e volta com `?drive=ok|cancelado|erro|sem-permissao` | `controllers/driveController.js` |
| `buildConsentUrl`, `signState`, `statePurpose`, `readState(state, purpose)`, `tokenRequest`, `readIdToken` | Exportados de `services/google/auth.js` para o Drive reaproveitar o mesmo app do Google | `services/google/auth.js` |
| `transport.send({ raw })` | Corpo em texto puro (o conteúdo do `.md`), com o tipo nos cabeçalhos | `services/google/transport.js` |
| Drive de mentira | No mesmo `tests/helpers/fakeGoogle.js`: `addAccount({ scope: DRIVE_GRANT })`, `driveFiles()`, `driveFile(nome)`, `trashDriveFile(id)`, `failNext(503, { match: '/drive/' })` | `tests/helpers/fakeGoogle.js` |
| Variáveis | `DRIVE_EXPORT_ENABLED=true` (sem ela, desligado) e as quatro do Google Agenda. `DRIVE_EXPORT_TEAM` (opcional, padrão `principal`; `teste` só na conferência, e a pasta ganha "(teste)") | `services/driveExport/config.js` |

## Botões por item nos avisos (botoes-no-aviso, 23/12/2026)

| Nome | Para que serve | Onde |
|---|---|---|
| Códigos `done:<id>` e `plus1:<id>` | Botão com o id do item. `parseAction(code)` -> `{ name, arg }`; a rota chama `onAction[name]({ ..., arg })`. Só código que o aviso mostrou | `services/notify/catalog.js`, `answer.js` |
| `itemButtons(items, { total, snooze })` | Os botões de um aviso de lista: "Feito" + "Adiar 1h"/"Abrir" com um item; "✓ A" + "✓ B" + "Adiar 1h"/"Ver todas" com dois; os dois primeiros + "Ver todas" com mais. `SEE_ALL` é o `open` com o rótulo "Ver todas" | `services/notify/catalog.js` |
| `followUp` (no tipo e em `NotificationJob`) | Tipo de lista: marcado um item pelo botão, se sobrou item, o aviso volta sem som, sem esperar a distância mínima, só com o que falta | `catalog.js`, `answer.js`, `queue.js`, `models/NotificationJob.js` |
| Links `/app?marcar=tarefas-<período>`, `/app?marcar=tarefas`, `/app?marcar=habitos` | A tela inicial abre a folha marcável (`FolhaLista`); a marca sai do endereço junto com as outras (`withoutOpenParams`) | `frontend/src/features/inicio/FolhaLista.jsx`, `listaMarcavel.js` (`listFromSearch`), `frontend/src/lib/noticeOpen.js` |
| `summary.taskItems` | O resumo da manhã devolve as tarefas abertas com o id (os botões do `H.manha`) | `services/notify/summaries.js` |

## Consultas do robô (consultas-do-robo, 21/12/2026)

Como ficou no código. Caminhos relativos a `calendario-web/backend/src/`.

| Nome | Para que serve | Onde |
|---|---|---|
| Tipo de ação `query` | A IA diz que a mensagem é uma pergunta: `subject` (`events`, `tasks`, `bills`, `spending`, `habits`, `watchlist`, `other`), `range` (`today`, `tomorrow`, `day`, `this_week`, `next_week`, `this_month`, `next_month`), `date` (só com `day`) e `person`. Decisão da IA fica `do`; a IA não recebe dado a mais nem escreve a resposta. `validate.js` descarta `day` sem data e troca `day` de hoje/amanhã por `today`/`tomorrow` | `services/bot/actionTypes.js` (`QUERY_SUBJECTS`, `QUERY_RANGES`), `responseFormat.js`, `validate.js` |
| `answerQuery({ action, team, askerId, today, audience, now })` | Recebe a `query` conferida, busca no banco e devolve a frase pronta. `audience`: `{ where: 'app' }` (tudo do espaço do casal, como as telas) ou `{ where: 'group', askerId }` (só o que é do casal ou de quem perguntou). Assunto novo: a palavra na lista, um arquivo na pasta e a frase em `replies.answer` (registro em `SUBJECTS`). `readySubjects()` dá os rótulos para a ajuda | `services/bot/queries/index.js`, um arquivo por assunto (`events.js`, `tasks.js`, `bills.js`, `spending.js`, `habits.js`, `watchlist.js`) |
| `rangeToDays({ range, date, today, subject })` | O período pelo dia de São Paulo; "esta semana" é de hoje a domingo; padrão de cada assunto quando a pergunta não diz | `services/bot/queries/period.js` |
| Desfecho `answered` | A mensagem foi só consulta e teve resposta. Sem `BotAction`, sem "Desfazer". Pedido e pergunta juntos ficam `done`, com a resposta depois. O resultado de `receive` traz `answers` à parte; no grupo, elas saem numa mensagem só citando a pergunta | `models/BotMessage.js`, `services/bot/receive.js`, `services/whatsapp/groupInbox.js` |
| `replies.answer`, `replies.help`, `replies.looksLikeRequest` | As frases de cada consulta (lista vazia incluída, até 8 linhas e "e mais N") e a ajuda do "não entendi" no app quando a mensagem parece pedido ou pergunta | `services/bot/replies.js` |
| `computeMonthTotals`, `byCategory`, `monthBounds` | O total do mês do Financeiro, fora do controller. O mês vai da meia-noite UTC do dia 1 à do dia 1 seguinte (o lançamento é data pura), em qualquer fuso da máquina. Relatório, lista do mês, aviso do mês, resumo semanal e a consulta usam o mesmo | `services/finance/monthTotals.js` |
| `canUndoMessage` (tela) | "Desfazer" só com ação aberta; resposta de consulta nunca tem | `frontend/src/features/inicio/inicioUtils.js` |

### Respostas marcáveis (23/12/2026)

| Nome | Para que serve | Onde |
|---|---|---|
| `answerQuery` agora devolve `{ text, checklist }` | Consulta de tarefas abertas ou hábitos do dia traz a lista marcável: `{ list: 'tasks' \| 'habits', title, text, day, personId, items: [{ kind, id, title, note, done, checkable }] }`. Lista vazia ou bloqueada: `checklist: null` | `services/bot/queries/index.js` (`checklistFor`) |
| `result.checklists` | O resultado de `receive` (e `BotMessage.result`) leva as listas, cada uma com `answerIndex` (qual resposta de `answers` ela substitui). `listConversation` devolve `checklists` em cada mensagem, relidas com o estado de agora | `services/bot/receive.js`, `services/bot/conversation.js` |
| `services/checklist.js` | `markItem(actor, { kind, id, done })` (tarefa: `completeTask` sem alternar; hábito de um toque: `checkinHabit` / `uncheckHabitDay`, só hoje), `refreshChecklist`, `noticeChecklist({ user, lista, periodo })`, `isOneTapHabit` | `services/checklist.js` |
| `uncheckHabitDay`, `removeHabitCheckin` | Desmarcar hábito fora da rota (a rota `DELETE /api/habit-checkins/:id` usa a mesma regra) | `services/actions/uncheckHabit.js` |
| Enquete de consulta (`GroupPost.subject = 'consulta'`) | No grupo, a consulta com item aberto sai como enquete (`sendQueryPoll`), até `POLL_MAX_OPTIONS` opções e "Mais N no app."; o voto marca pelo `handleVote` (tarefa: qualquer um; hábito: só o voto de quem perguntou). Opção com `task` ou `habit`; `marked` idem. Sem item aberto ou enquete recusada: texto | `services/whatsapp/groupPosts/queryPoll.js`, `compose.js` (`pollOptions`, `checklistPoll`), `votes.js`, `models/GroupPost.js` |
| `ListaMarcavel`, `listaMarcavel.js` (tela) | O componente com caixinhas (chat do Início, conversa em tela cheia e a folha do aviso) e as regras puras (`replyWithoutLists`, `canMarkItem`, `doneCount`, `listFromSearch`) | `frontend/src/features/inicio/` |
