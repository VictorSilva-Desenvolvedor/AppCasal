# Tarefa: Avisos essenciais (compromisso, hábito, tarefas e os dois resumos do dia)

**Status**: Brainstormed · **Tipo**: Backend · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 1 · **Depende de**: fila-de-avisos

## Problema

Hoje o app quase não avisa do que importa no dia. De um compromisso, a pessoa só recebe "é em 5, 3 e 1 dia", sempre às 8h, e nada no próprio dia nem perto da hora. O lembrete de hábito ignora os dias escolhidos (um hábito de segunda, quarta e sexta lembraria também na terça) e nem está agendado em produção. Tarefas não têm lembrete nenhum, e não existe um resumo de manhã nem um fechamento à noite. Esses avisos também saem cada um por um caminho, sem passar pela fila.

## Como funciona hoje

Caso concreto: na segunda o Victor marca "Dentista" para quinta às 15h, tem o hábito "Academia" (segunda, quarta e sexta, lembrete às 18h) e quatro tarefas diárias de manhã.

1. **Compromisso.** Uma vez por dia, às 8h, roda a conferência de lembretes: na Vercel pelo agendamento (`vercel.json:10`, `api/cron/event-reminders.js`) e, em servidor contínuo, pelo despertador de `calendario-web/backend/src/server.js:21-27`. Ela procura compromissos que caem em 5, 3 ou 1 dia (`backend/src/services/reminderService.js:8` e `:63-67`) e manda "é em N dias" (`:75`).
2. O "Dentista" foi criado na segunda depois das 8h. O aviso de 3 dias seria na própria segunda às 8h: já passou. Sobra só o de quarta às 8h.
3. Na quinta não chega nada. O compromisso tem hora (`backend/src/models/Event.js:36-42`), mas nenhum envio a usa; os dias de antecedência aceitam no mínimo 1 (`Event.js:53`).
4. Quem recebe: quem criou e quem aceitou convite (`reminderService.js:18-46`), menos quem silenciou (`:40`). O parceiro só recebe se foi convidado e aceitou.
5. **Hábito.** A cada minuto a conferência busca hábitos cujo horário é igual ao minuto atual (`backend/src/services/habitReminderService.js:24-26`). Ela não olha os dias do hábito: "Academia" lembraria todo dia. A regra de "este hábito vale hoje?" existe em outro arquivo (`backend/src/services/habitStreakService.js:79-89`), mas não é exportada (`:238`). Em produção essa conferência não é chamada por ninguém (`vercel.json:9-12` só tem duas entradas; `api/cron/habit-reminders.js:5-8` explica).
6. **Tarefas.** Não há lembrete. Os únicos avisos são para o parceiro, quando alguém mexe na lista do outro ou fecha o dia inteiro (`backend/src/controllers/taskItemController.js:109-118` e `:274-287`).
7. **Resumo.** Não há aviso de manhã nem de noite.
8. Para não repetir, cada lembrete grava sua marca: `ReminderLog` para compromissos (`reminderService.js:78-88`) e `HabitReminderLog` para hábitos (`habitReminderService.js:47-56`).

Outros pontos lidos:

- "Hoje" do lembrete de compromisso é calculado em horário universal (`reminderService.js:49`): das 21h à meia-noite de São Paulo, a conta de dias já anda um dia.
- A regra dos hábitos quinzenais chama uma função que existe mas não é exportada (`backend/src/utils/dayKey.js:37` contra `:54`; uso em `habitStreakService.js:84`). É um erro adormecido que aparece assim que essa regra for usada para avisos.
- O aviso de "novo evento" e os demais avisos ao parceiro saem direto de dentro das rotas, todos por `notifyPartner` (`backend/src/services/notificationService.js:10-35`): são dezenas de pontos (54, na contagem do plano de `catalogo-completo`).
- Existe uma rota para rodar os lembretes de compromisso na mão (`backend/src/routes/reminderRoutes.js`, `controllers/reminderController.js:3-6`); nenhuma tela a chama.
- As fronteiras de manhã, tarde e noite só existem nas telas: meio-dia e 18h (`frontend/src/features/emocoes/emocoesUtils.js:19-25`). O servidor não tem essa informação.
- A virada do dia zera as tarefas às 00:05 (`backend/src/services/taskItemResetService.js:30-49`), com uma segunda garantia na leitura da lista (`:60-67`).

## Resultado

Os lembretes passam a existir como tipos do catálogo, saem todos pela fila, com texto fixo, e os envios antigos são desligados. Formato do código de cada tipo: letra da família, ponto, nome curto (o mesmo proposto no plano de `catalogo-completo`). Horários em São Paulo; os horários fixos são valores provisórios, guardados num ponto só.

### Compromissos (família A)

| Código | Gatilho | Dado usado | Texto fixo de exemplo (título / segunda linha) | Grupo de som | Prio. | Cancelado quando |
|---|---|---|---|---|---|---|
| `A.vespera` | Véspera, às 19h. Vale até 21h30. Só compromisso que não repete, ou que repete por mês ou por ano | `Event.date`, `time`, `title`, regra de repetição | "Amanhã: Dentista às 15h" / "Sexta-feira, 18/12." Sem hora: "Amanhã: Folga" / "O dia todo." | `atencao` | P5 | Compromisso apagado; dia ou hora mudou (replaneja) |
| `A.1h` | 60 minutos antes. Vale até 20 minutos antes. Só com hora | `Event.date` + `Event.time` | "Dentista em 1 hora" / "Começa às 15h." | `atencao` | P1 | Apagado; dia ou hora mudou |
| `A.15min` | 15 minutos antes. Vale até a hora do compromisso. Só com hora; não vale para compromisso que repete por dia ou por semana | Igual | "Dentista em 15 minutos" / "Começa às 15h." | `atencao` | P1 | Igual |
| `A.contagem` | Nos dias de antecedência do compromisso maiores que 1 (por padrão 5 e 3), às 9h30. Vale até 20h. Não vale para o que repete por dia ou por semana | `Event.reminderOffsets`, a próxima data pela regra de repetição | "Faltam 3 dias: Aniversário da Ana" / "Domingo, 20/12." | `sistema` | P6 | Apagado; data mudou; antecedência retirada |
| `A.foi` | 1h30 depois da hora de início. Vale até 21h30 do mesmo dia. Só com hora; não vale para aniversário | `Event.time`, `Event.category` | "Dentista: foi?" / "Era às 15h." | `conversa` | P5 | Apagado; hora mudou; já respondido |

Todos os avisos de uma mesma data de um compromisso usam a mesma etiqueta: o de 15 minutos substitui o de 1 hora na tela, que substitui o da véspera.

Compromisso que repete por dia ou por semana recebe só a linha no resumo da manhã e o `A.1h`. É a regra do roadmap para a rotina ("um aviso só: entra no resumo da manhã e avisa 1h antes") aplicada ao compromisso semanal que o robô cria na primeira entrega.

### Hábitos (família B)

| Código | Gatilho | Dado usado | Texto fixo de exemplo | Grupo de som | Prio. | Cancelado quando |
|---|---|---|---|---|---|---|
| `B.na-hora` | No horário do hábito, só nos dias em que ele vale. Hábito de "N vezes por semana": todo dia, enquanto a meta da semana não foi batida. Vale por 2 horas | `Habit.reminderTime`, `frequency`, `active`; quem é o alvo e se já fez (`resolveTargetUsersAndCompletion`); `currentStreak` | "Hora de Academia" / "Sequência de 12 dias." Sem sequência: "Hoje ainda não foi marcado." | `atencao` | P5 | A pessoa já fez a parte dela; hábito com etapas completo (por qualquer um dos dois); hábito arquivado; dia congelado; horário mudou |
| `B.sequencia-em-risco` | Às 21h, um aviso por pessoa, juntando os hábitos que valem hoje, ainda não feitos por ela e com sequência de 2 ou mais. Hábito semanal entra quando os dias que restam na semana não sobram para bater a meta. Vale até 23h59 | `Habit.currentStreak`, marcações do dia, `frequency` | Um hábito: "Academia: 12 dias em risco" / "Ainda não foi marcado hoje. Vale até meia-noite." Vários: "3 sequências em risco" / "Academia (12), Leitura (5) e Água (3)." | `atencao` | P5 | Todos feitos; o texto é remontado na hora do envio só com os que faltam |

### Tarefas (família C)

Só tarefas diárias com período (manhã, tarde ou noite). Um aviso por pessoa, por período, por dia, para a dona da lista.

| Código | Gatilho | Dado usado | Texto fixo de exemplo | Grupo de som | Prio. | Cancelado quando |
|---|---|---|---|---|---|---|
| `C.abre-periodo` | Manhã 8h, tarde 13h, noite 18h30. Vale por 2 horas. Só se houver tarefa pendente no período | `TaskItem` com `kind: 'diaria'`, `period`, `belongsTo`, `completed: false`; títulos na ordem da lista | "Manhã: 4 tarefas" / "Lavar louça, Regar plantas e mais 2." | `sistema` | P5 | Nenhuma pendente na hora do envio |
| `C.fecha-periodo` | 30 minutos antes do fim: manhã 11h30, tarde 17h30; noite 20h30. Vale até o fim do período. Só se sobrou pendente | Igual, contado na hora do envio | "Manhã termina em 30 min: faltam 2" / "Lavar louça e Regar plantas." | `atencao` | P5 | Tudo concluído, por qualquer um dos dois |

### Resumos (família H)

| Código | Gatilho | Dado usado | Texto fixo de exemplo | Grupo de som | Prio. | Cancelado quando |
|---|---|---|---|---|---|---|
| `H.manha` | 7h. Vale até 11h | Compromissos de hoje da pessoa (com hora, em ordem), hábitos que valem hoje, tarefas diárias pendentes | "Hoje: 2 compromissos, 4 hábitos, 9 tarefas" / "9h Dentista · 15h Psicólogo." | `sistema` | P6 | Não há nada para dizer (sem compromisso, hábito nem tarefa): não sai |
| `H.fechamento` | 21h45 (valor provisório, ver pergunta 2). Vale até 23h30 | Tarefas diárias feitas e total, hábitos feitos e total, o que ficou aberto | "Hoje: 7 de 9 tarefas, 3 de 4 hábitos" / "Ficou aberto: Regar plantas e Leitura." | `sistema` | P6 | Não havia nada no dia: não sai |

### O que acontece com os envios de hoje

| Envio de hoje | Destino |
|---|---|
| Lembrete de compromisso 5/3/1 às 8h (`services/reminderService.js`, o despertador das 8h, a rota manual `POST /api/reminders/run-now`) | Substituído por `A.contagem` e `A.vespera`. Serviço, despertador, rota e controller são apagados |
| Lembrete de hábito por minuto (`services/habitReminderService.js` e o despertador de minuto) | Substituído por `B.na-hora`. Serviço e despertador são apagados |
| Marcas `ReminderLog` e `HabitReminderLog` | Deixam de ser escritas: a chave única da fila faz esse papel. Os dois modelos são apagados do código; os dados que já estão no banco ficam lá, sem uso, até o usuário autorizar a remoção |
| Avisos ao parceiro (`notifyPartner`, incluindo o empurrão de `habitNudgeService`) | Passagem simples pela fila: o histórico do sino continua sendo gravado e a chave de desligar continua valendo; no lugar do envio direto, entra na fila um aviso do tipo provisório `E.direto` (grupo `casal`, P4, vale 30 minutos, mesmo texto de hoje). Passa a respeitar silêncio, prioridade e distância. `catalogo-completo` troca essa passagem pelos tipos da família E |
| Botão "testar notificação" | Continua direto por `deliver`: é uma ferramenta de teste, a única exceção à regra |
| Funções da Vercel em `api/cron/` e os agendamentos de `vercel.json` | São de `servidor-na-vps` (troca e limpeza). Esta tarefa não mexe neles |

Com isso a regra "nenhum aviso sai direto" de `costuras.md` passa a valer já na Entrega 1.

## Decisões já tomadas

- Os lembretes de hoje passam para a fila, com texto fixo: compromisso (véspera, 1h antes, 15 min antes, contagem regressiva, "foi?"), hábito (na hora e só nos dias certos, sequência em risco), tarefas (abre e fecha cada período), resumo da manhã e fechamento do dia (roadmap, tarefa `avisos-essenciais`).
- Todo aviso carrega um fato novo ou uma janela de tempo. Nada de "bom dia" vazio, nem o mesmo item cobrado sem nada ter mudado.
- O fato vem do banco; o título é montado pelo código. A segunda linha por IA é de `texto-por-ia`; todo tipo tem um texto fixo de reserva, que é o que esta tarefa escreve.
- Resumo da manhã por push no celular, antes de existir o grupo de WhatsApp.
- Dia de exemplo do roadmap: resumo às 7h, sequência em risco às 21h, fechamento às 22h.
- A rotina gera um aviso só: resumo da manhã e 1h antes. Na primeira entrega, "psicólogo toda quarta às 15h" cria só o compromisso semanal.
- Som: tocam hora marcada, hábito na hora e tarefa esquecida (`atencao`); resumos chegam em silêncio (`sistema`); perguntas, em `conversa`.
- Prioridade: hora marcada, dinheiro vencendo, robô, parceiro, hábito e tarefa, resumo, lazer (P1 a P7).
- Todo cálculo de dia e hora em São Paulo, por `utils/dayKey.js`.
- Suposição do roadmap ainda a confirmar com o usuário: "a contagem regressiva usa os mesmos 5, 3 e 1 dia". Este plano trata o "1 dia" como a véspera (`A.vespera`) e o resto como contagem (`A.contagem`).

## Restrições e notas

- **Dados que faltam, e o que o plano faz sem eles:**
  - **Tarefa sem hora nem prazo.** `TaskItem` só tem o período, e só nas diárias (`backend/src/models/TaskItem.js:7-21`). Por isso os avisos de tarefa são por período, não por tarefa. Tarefa semanal, mensal, única e "o dia todo" só aparecem nos números dos resumos; "semanal parada" é de `catalogo-completo`.
  - **Horas dos períodos não existem no servidor.** O plano usa 7h–12h, 12h–18h e 18h–22h, alinhado às fronteiras das telas (`emocoesUtils.js:19-25`) e ao silêncio.
  - **Hábito com um horário só** (`backend/src/models/Habit.js:70-77`): o mesmo para os dois, igual em todos os dias, uma vez por dia. Hábito sem horário não tem `B.na-hora` (ver pergunta 4).
  - **Compromisso sem hora de fim** (`Event.js` só tem `time`): o "foi?" supõe 1h30 depois do início.
  - **Compromisso sem hora** (`time` vazio é "o dia todo", `Event.js:37`): só véspera, contagem e a linha do resumo.
  - **Compromisso sem "de quem é".** Não há campo de dono; quem recebe segue a regra de hoje (ver pergunta 1).
- **O "dia" do compromisso é lido pelos dígitos da data**, não pelo relógio: a data é gravada como meia-noite do horário universal, e lida em São Paulo viraria a noite anterior. "Hoje" vem de `todayKeyInTimezone`. Isso corrige a conta que hoje anda um dia depois das 21h.
- **Avisos atrasados na criação.** Compromisso criado às 14h30 para as 15h: o `A.1h` já venceu e não é criado; o `A.15min` é. A regra é geral: só entra na fila o que ainda está dentro da validade.
- **Como os avisos nascem.** Cada tipo declara "o que esta pessoa tem para hoje". A fila chama isso em `planDay` (depois da virada do dia e na subida do servidor) e em `itemChanged` (quando um item muda). As quatro ações de `acoes-do-robo` já chamam `itemChanged`; esta tarefa acrescenta a chamada nos outros pontos onde um item muda: editar e apagar compromisso, aceitar convite, criar, editar e arquivar hábito, desfazer marcação, congelar o dia, editar, mover, reordenar e apagar tarefa.
- **A releitura na hora do envio é a garantia.** Se alguma rota esquecer de avisar a fila, o aviso ainda é conferido antes de sair. `itemChanged` serve para criar logo o aviso certo quando a hora muda.
- **Contar tarefas depende da virada do dia.** Antes de contar, os tipos de tarefa e os resumos chamam a garantia que já existe (`ensureTaskItemsReset`, `taskItemResetService.js:60-67`); senão, um servidor que passou a meia-noite fora do ar diria "0 tarefas".
- **Hábito feito por qualquer um dos dois**: de casal e espelhado, cada um responde pela sua parte; com etapas, vale para os dois quando todas as etapas estão feitas. É o que `resolveTargetUsersAndCompletion` já devolve (`habitStreakService.js:56-77`). Dia congelado conta como feito (`:16`).
- **"Vez alternada"** ainda existe quando esta tarefa roda (sai em `sem-vez-alternada`, Entrega 2): o aviso vai para quem está na vez, como a função acima já resolve.
- **A sequência só é confirmada à 00:05** (`backend/src/server.js:37-43`). "12 dias" no texto é a sequência até ontem.
- **Chaves de desligar que já existem**: família A respeita "silenciar lembretes" (`Settings.remindersMuted`); família B, "silenciar lembretes de hábito" (`habitRemindersMuted`); `E.direto` respeita as mesmas chaves de hoje. Tarefas e resumos não têm chave até `ajustes-de-avisos`.
- **Horários fixos provisórios** (num ponto só do catálogo, para `medir-avisos` e `ajustes-de-avisos` mexerem depois): 7h resumo; 8h, 13h e 18h30 abre período; 9h30 contagem; 11h30, 17h30 e 20h30 fecha período; 19h véspera; 21h sequência em risco; 21h45 fechamento.
- **Volume esperado**: cerca de 20 avisos num dia cheio e 10 num dia parado (conta do plano de `catalogo-completo`, compatível com este catálogo). O piso de 28 a 30 só é atingido na Entrega 2.
- **Resumo sem dinheiro.** "Contas vencendo" no resumo da manhã depende das fontes de dinheiro de `catalogo-completo`. O montador do resumo já devolve linhas separadas, para aquela tarefa acrescentar a dela e para `resumo-no-grupo` reaproveitar.
- **O dia da troca.** O lembrete antigo das 8h e a contagem nova das 9h30 podem coincidir uma vez. Corte: ligar o novo e desligar o antigo no mesmo envio, publicado depois das 9h30.
- **Onde estão os despertadores.** Hoje em `server.js:21-35`; o plano de `servidor-na-vps` os leva para `services/clock.js`. Esta tarefa apaga os dois despertadores de lembrete de onde estiverem.
- **O sino do app** continua lendo os "próximos lembretes" por uma rota própria (`eventController.js:14-45`, usada em `frontend/src/components/layout/NotificationBell.jsx:33`), que tem a mesma conta em horário universal (`:15`). Não é envio; fica como está.

## Perguntas em aberto

**1. Quem recebe os avisos de um compromisso?**

- **A. Quem criou e quem aceitou convite** (como hoje). Custo: nenhum; um compromisso dos dois criado por um só avisa só quem criou, a menos que haja convite.
- **B. Os dois, sempre.** Custo: pequeno; cada um recebe "faltam 15 minutos" do dentista do outro, o que dobra o ruído de hora marcada.
- **C. Quem criou recebe tudo; o outro recebe só a véspera e a linha no resumo.** Custo: médio, uma regra a mais por tipo.
- **Recomendação**: A agora. A pergunta "é dos dois?" cabe ao robô (`cerebro-do-robo`) e pede um campo novo no compromisso.
- **Valor provisório**: A.

**2. O fechamento do dia está previsto para 22h, e o silêncio começa às 22h. Como fica?**

- **A. Fechamento às 21h45.** Custo: nenhum; fica 45 minutos depois do aviso de sequência em risco.
- **B. Fechamento às 22h e silêncio padrão a partir de 22h30.** Custo: pequeno; meia hora a mais de avisos à noite para todos os tipos.
- **C. Fechamento às 22h, fora da regra do silêncio**, por chegar sem som. Custo: uma exceção a mais na fila; se outro aviso ocupar a vez, ele atrasa e some.
- **Recomendação**: A.
- **Valor provisório**: A (21h45).

**3. O que o "foi?" faz com a resposta na primeira entrega?** O compromisso não tem "feito", e a rotina conectada (que ligaria a resposta ao hábito) é da Entrega 2.

- **A. Só registra a resposta no próprio aviso.** Custo: nenhum; a resposta ainda não muda nada no app, mas fica guardada para a rotina e para a medição.
- **B. "Não fui" faz o robô perguntar se remarca.** Custo: depende de `cerebro-do-robo` e do tipo de pergunta de `catalogo-completo`.
- **C. Deixar o "foi?" para a Entrega 2, junto com a rotina.** Custo: nenhum agora; um tipo a menos por compromisso no dia.
- **Recomendação**: A.
- **Valor provisório**: A.

**4. Hábito sem horário de lembrete: quando avisa?**

- **A. Não tem aviso "na hora"**; entra no resumo da manhã e, se tiver sequência, no aviso das 21h. Custo: nenhum; menos avisos para quem não preencheu horário.
- **B. Horário padrão por tipo de hábito** (por exemplo, 9h para os de saúde). Custo: pequeno; o app passa a chutar um horário que a pessoa não escolheu.
- **C. Pedir o horário ao criar ou editar o hábito.** Custo: mudança na tela de hábitos e nos hábitos que já existem.
- **Recomendação**: A agora; C quando a tela de hábitos for mexida.
- **Valor provisório**: A.

## Onde cada coisa mora

- **Definição dos tipos** — estender `backend/src/services/notify/catalog.js` (a casca vem de `fila-de-avisos`), com uma parte por família.
- **Agendar, cancelar, planejar o dia, enviar** — reaproveitar `schedule`, `cancelForItem`, `planDay`, `itemChanged` e `runTick` de `services/notify/queue.js`, e `deliver`.
- **"Este hábito vale hoje?"** — estender `backend/src/services/habitStreakService.js`: exportar `isDayExpected` (`:79-89`). `costuras.md` atribui isso a `chat-inicio`; faz quem chegar primeiro.
- **Dia de São Paulo a partir de uma data** — reaproveitar `dayKeyFromDate`, exportada em `fila-de-avisos` ou `chat-inicio`.
- **Quem é o alvo de um hábito e se já fez** — reaproveitar `resolveTargetUsersAndCompletion` e `groupUsersByTeam` (`habitStreakService.js:43-77`).
- **Quem recebe um compromisso** — extrair `resolveRecipients` de `services/reminderService.js:18-46` para um lugar próprio antes de apagar o serviço.
- **Datas de um compromisso que repete** — reaproveitar `normalizeRule` e `getOccurrencesInRange` de `backend/src/utils/recurrence.js`; extrair, ao lado, uma função pequena que devolve as datas como dia de São Paulo e o instante da hora marcada.
- **Tarefas pendentes por pessoa e período** — novo, dentro do catálogo, lendo `TaskItem`; reaproveitar `ensureTaskItemsReset`.
- **Montar o resumo da manhã e o fechamento** — novo, em `services/notify/` (nomes propostos: `buildMorningSummary` e `buildNightSummary`), devolvendo linhas separadas.
- **Avisar a fila quando um item muda** — estender as rotas que ainda guardam a regra: `controllers/eventController.js` (editar, apagar), `invitationController.js`, `habitController.js`, `habitCheckinController.js` (desfazer), `taskItemController.js` (editar, reordenar, apagar). Criar compromisso, criar e concluir tarefa e marcar hábito já avisam por `services/actions/`.
- **Avisos ao parceiro** — estender `services/notificationService.js:33-34`: no lugar do envio, agendar na fila.
- **Despertadores antigos** — apagar de `server.js:21-35` ou de `services/clock.js`, conforme o que `servidor-na-vps` tiver deixado.
- **Serviços e marcas antigas** — apagar `services/reminderService.js`, `services/habitReminderService.js`, `routes/reminderRoutes.js`, `controllers/reminderController.js`, `models/ReminderLog.js` e `models/HabitReminderLog.js`, e a linha de `app.js:62`.

## Plano de testes

Todos no backend (jest, banco em memória de `backend/tests/helpers/db.js`), com a hora "agora" passada como parâmetro e `deliver` simulado. Arquivos novos em `backend/tests/integration/services/notify/`, um por família.

- **UC1** — compromisso com hora planeja `A.1h` e `A.15min` nos instantes certos de São Paulo e o `A.foi` 1h30 depois; compromisso sem hora não planeja nenhum dos três. Missões 4 e 6.
- **UC2** — às 21h30 de São Paulo, um compromisso de depois de amanhã ainda está a 2 dias (cobre a conta em horário universal); véspera e contagem caem nos dias certos; antecedência de 1 dia vira véspera, não contagem. Missões 3 e 5.
- **UC3** — compromisso que repete por semana planeja só o `A.1h`; o que repete por ano tem véspera e contagem na próxima data. Missão 5.
- **UC4** — hora do compromisso mudou: os avisos antigos são cancelados e os novos, criados; compromisso apagado: tudo cancelado; criado a 30 minutos da hora: só o de 15 minutos existe. Missões 4 e 12.
- **UC5** — hábito de segunda, quarta e sexta não tem aviso na terça; hábito quinzenal não quebra (cobre a função que estava sem exportar); hábito de 3 vezes por semana para de avisar quando a meta da semana é batida. Missões 1 e 7.
- **UC6** — hábito marcado antes do horário: o aviso é cancelado no envio; hábito de casal: só quem ainda não fez recebe; hábito com etapas completado pelo parceiro: cancelado para os dois; dia congelado: sem aviso. Missão 7.
- **UC7** — sequência em risco: um aviso só por pessoa com os hábitos que faltam; nenhum se tudo foi feito ou se a sequência é menor que 2; o texto é remontado se um deles foi feito antes das 21h. Missão 8.
- **UC8** — abre período: número e títulos das tarefas pendentes daquela pessoa e período; sem pendente, não sai. Fecha período: se o parceiro concluiu tudo antes, é cancelado. Missão 9.
- **UC9** — resumo da manhã: números e linhas vêm do banco; sem nada no dia, não sai; o montador devolve as linhas separadas. Missão 10.
- **UC10** — fechamento: feitos e total de tarefas e hábitos, e o que ficou aberto. Missão 11.
- **UC11** — quem recebe um compromisso: quem criou e quem aceitou convite; quem silenciou lembretes não recebe; quem silenciou lembretes de hábito não recebe os da família B. Missões 2, 4 e 7.
- **UC12** — `notifyPartner` grava o histórico do sino, respeita a chave de desligar e agenda um `E.direto` na fila em vez de enviar. Missão 13.
- **UC13** — planejar o mesmo dia duas vezes não duplica nenhum aviso. Missão 12.
- **UC14** — textos fixos: singular e plural ("1 tarefa", "3 dias"), lista com "e mais N", e compromisso sem hora. Missões 4 a 11.

Já existem e precisam continuar passando: `backend/tests/unit/utils/recurrence.test.js`, `unit/utils/dayKey.test.js`, `unit/services/habitStreakService.test.js`, `integration/services/taskItemResetService.test.js`, `integration/controllers/taskItemResetOnRead.test.js`, `integration/controllers/taskItemController.test.js` (passa por `notifyPartner` e pela marca de "dia completo", que usa o histórico do sino, `taskItemController.js:227-232`), `integration/controllers/eventTime.test.js`, `emotionEntryController.test.js`, os testes da fila (de `fila-de-avisos`) e os das ações e rotas (de `acoes-do-robo`). Tudo por `npm test` em `calendario-web/backend`. No frontend nada muda; `npm test` e `npm run build` em `calendario-web/frontend` seguem passando.

Só em uso real (verificação manual): os horários ao longo de um dia inteiro, o som de cada grupo e a substituição do aviso de 1 hora pelo de 15 minutos na tela do celular.

## Missões

- [ ] Missão 1: Backend (extração) — exportar a regra "este hábito vale hoje?" e conferir que o caso quinzenal funciona (se `chat-inicio` ainda não fez) — verify: test (UC5)
- [ ] Missão 2: Backend (extração) — tirar "quem recebe um compromisso" de dentro do serviço de lembretes para um lugar próprio — verify: test (UC11)
- [ ] Missão 3: Backend (extração) — função que devolve as próximas datas de um compromisso em dia de São Paulo e o instante da hora marcada — verify: test (UC2)
- [ ] Missão 4: Backend — tipos de hora marcada: `A.1h` e `A.15min`, com a mesma etiqueta por data — verify: test (UC1, UC4, UC11)
- [ ] Missão 5: Backend — `A.vespera` e `A.contagem`, com a regra para o que repete por dia ou por semana — verify: test (UC2, UC3)
- [ ] Missão 6: Backend — `A.foi`, com a resposta guardada no próprio aviso — verify: test (UC1)
- [ ] Missão 7: Backend — `B.na-hora`: só nos dias em que o hábito vale e só para quem ainda não fez — verify: test (UC5, UC6, UC11)
- [ ] Missão 8: Backend — `B.sequencia-em-risco`: um aviso por pessoa às 21h — verify: test (UC7)
- [ ] Missão 9: Backend — `C.abre-periodo` e `C.fecha-periodo`, com as horas dos períodos num ponto só — verify: test (UC8)
- [ ] Missão 10: Backend — `H.manha` e o montador do resumo com linhas separadas — verify: test (UC9)
- [ ] Missão 11: Backend — `H.fechamento` — verify: test (UC10)
- [ ] Missão 12: Backend — avisar a fila nos pontos onde compromisso, hábito e tarefa mudam fora das ações (editar, apagar, convite, desfazer, congelar, reordenar) — verify: test (UC4, UC13)
- [ ] Missão 13: Backend — os avisos ao parceiro passam pela fila como `E.direto`, mantendo histórico e chave de desligar — verify: test (UC12)
- [ ] Missão 14: Backend — desligar os envios antigos: apagar os dois despertadores de lembrete, os dois serviços e a rota manual — verify: test (UC13)
- [ ] Missão 15: Backend — aposentar as marcas `ReminderLog` e `HabitReminderLog` (apagar os modelos; os dados ficam no banco) — verify: test (UC13)
- [ ] Missão 16: Verificação em uso — um dia inteiro com os dois celulares, pelo roteiro de "Como saber que ficou pronto" — verify: build

## Como saber que ficou pronto

1. Criar um compromisso para daqui a 1h20 e fechar o app: chega "em 1 hora" e depois "em 15 minutos", e na tela do celular fica um aviso só. Uma hora e meia depois do início chega "foi?".
2. Mudar a hora desse compromisso para mais tarde antes do primeiro aviso: os avisos acompanham a hora nova e nenhum sai na hora antiga.
3. Num hábito de dias marcados, pôr o lembrete para daqui a 5 minutos num dia em que ele vale: chega. Repetir num dia em que não vale: não chega. Marcar o hábito antes da hora: não chega.
4. Deixar duas tarefas da manhã sem fazer: às 11h30 chega o aviso com as duas. Pedir ao parceiro para concluir as duas antes: não chega.
5. No dia seguinte, conferir às 7h o resumo com os números certos e, à noite, o aviso de sequência em risco (se houver) e o fechamento.
6. Pedir ao parceiro uma ação depois das 22h (por exemplo, registrar um gasto): o aviso não chega à noite, e o registro continua aparecendo no sino do app.

## Riscos

- **Avisos demais no mesmo horário** (8h, 9h30, 21h). Corte: a fila já espaça; se incomodar, mexer na grade de horários provisórios, que fica num ponto só.
- **"Foi?" sem serventia** enquanto a resposta não muda nada. Corte: opção C da pergunta 3; o tipo sai sem afetar os outros.
- **Aviso do parceiro perdido à noite** (vale 30 minutos e esbarra no silêncio). Corte: o histórico do sino continua completo; se fizer falta, aumentar a validade do `E.direto` para sair de manhã.
- **Rota que esqueceu de avisar a fila.** Corte: a releitura na hora do envio impede aviso errado; o pior caso é faltar um aviso novo até a virada do dia, quando `planDay` refaz tudo.
- **Duplicidade no dia da troca** (lembrete antigo e contagem nova). Corte: publicar depois das 9h30, com o antigo desligado no mesmo envio.
- **Compromisso semanal com avisos de menos** para quem esperava a véspera. Corte: a regra de repetição fica num ponto só e pode voltar a incluir a véspera.
- **Tarefa grande** (16 missões). Corte por valor: compromissos e hábito primeiro (Missões 1 a 8), depois tarefas e resumos; a passagem dos avisos do parceiro pela fila (Missão 13) pode ir para `catalogo-completo`, mas aí a regra "nenhum aviso sai direto" só vale na Entrega 2.

## Entrega para as próximas

- Catálogo preenchido com onze tipos: `A.vespera`, `A.1h`, `A.15min`, `A.contagem`, `A.foi`, `B.na-hora`, `B.sequencia-em-risco`, `C.abre-periodo`, `C.fecha-periodo`, `H.manha`, `H.fechamento`, mais o provisório `E.direto`. O formato do código (letra, ponto, nome) é o do plano de `catalogo-completo`; `costuras.md` não define formato nem lista os códigos.
- `notifyPartner` como passagem simples pela fila. Confirma a suposição do plano de `catalogo-completo`: as missões de lá trocam essa passagem, em vez das dezenas de chamadas.
- `buildMorningSummary` (nome proposto, não está em `costuras.md`): o resumo da manhã em linhas separadas, para `resumo-no-grupo` mandar ao grupo e para `catalogo-completo` acrescentar contas.
- "Quem recebe um compromisso" e "próximas datas de um compromisso em dia de São Paulo" como funções próprias, para `catalogo-completo`, `habito-tarefa` e `agenda-google`.
- `isDayExpected` exportada, se `chat-inicio` não tiver feito (está em `costuras.md` em nome daquela tarefa).
- Horas dos períodos e grade de horários num ponto só, para `ajustes-de-avisos` e `medir-avisos`.
- A fila chamada em todos os pontos onde compromisso, hábito e tarefa mudam: `habito-tarefa` e `calendario-enxuto` herdam isso.
- Tipos sem botões: quem liga "Feito", "Adiar 1h", "Fui" e "Não fui" neles é a Missão 14 de `botoes-no-aviso`.

## Fora do escopo

- Dinheiro e veículo, casal (agrupado, humor, empurrão novo), lazer, robô, placar do meio-dia, prévia de amanhã e resumo semanal (`catalogo-completo`).
- Atingir o piso de 28 a 30 avisos e a regra do dia parado (`catalogo-completo`).
- Segunda linha escrita por IA (`texto-por-ia`).
- Botões nos avisos (`botoes-no-aviso`).
- Tela de preferências, nível, tom e horários por pessoa (`ajustes-de-avisos`).
- Campos novos em compromisso, hábito ou tarefa (hora de fim, dono, prazo, vários horários).
- A rotina conectada e o "feito" do compromisso (`habito-tarefa`).
- Mandar o resumo ao grupo de WhatsApp (`resumo-no-grupo`).
- Apagar do banco os dados de `ReminderLog` e `HabitReminderLog`.
- Corrigir a conta de dias da lista "próximos lembretes" do sino.
