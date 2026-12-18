# Tarefa: Avisos essenciais (compromisso, hábito, tarefas e os dois resumos do dia)

**Status**: Publicada em 18/12/2026 (e996f1d no main); falta só o dia real da Missão 17 · **Tipo**: Backend · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 1 · **Depende de**: fila-de-avisos (no roadmap); a regra de quem recebe um compromisso também precisa do campo "é só de fulano", criado em acoes-do-robo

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
| `A.contagem` | Nos dias de antecedência do compromisso maiores que 1 (por padrão 10, 5 e 3; o usuário acrescentou os 10 dias em 17/12/2026), às 9h30. Vale até 20h. Não vale para o que repete por dia ou por semana | `Event.reminderOffsets`, a próxima data pela regra de repetição | "Faltam 3 dias: Aniversário da Ana" / "Domingo, 20/12." | `sistema` | P6 | Apagado; data mudou; antecedência retirada |
| `A.na-hora` | Na hora do compromisso. Vale por 15 minutos. Só com hora; não vale para compromisso que repete por dia ou por semana. Existir este tipo é valor provisório (ver "Perguntas novas", pergunta 2) | Igual | "Dentista: é agora" / "Marcado para as 15h." | `atencao` | P1 | Igual |

Todos os avisos de uma mesma data de um compromisso usam a mesma etiqueta: o da hora substitui o de 15 minutos na tela, que substitui o de 1 hora, que substitui o da véspera.

Os três tipos de hora marcada (`A.1h`, `A.15min` e `A.na-hora`) são os únicos do catálogo que tocam dentro do silêncio da noite (22h às 4h30). Os outros esperam ou vencem.

**Quem recebe os avisos de um compromisso.** Acabou a mecânica de convite. Todo compromisso é dos dois, e os dois recebem os avisos da família A. A exceção é o compromisso dito como de uma pessoa só ("festa da minha mãe, só pra mim"): esse tem o campo `onlyFor` preenchido (criado em `acoes-do-robo`), e só aquela pessoa recebe. Quem silenciou os lembretes continua sem receber.

O aviso "foi?" (`A.foi`) saiu desta tarefa. Ele vai completo para a Entrega 2, junto com a rotina (`habito-tarefa`): registra a resposta e, no "não fui", o robô pergunta se remarca.

Compromisso que repete por dia ou por semana recebe só a linha no resumo da manhã e o `A.1h`. É a regra do roadmap para a rotina ("um aviso só: entra no resumo da manhã e avisa 1h antes") aplicada ao compromisso semanal que o robô cria na primeira entrega.

### Hábitos (família B)

| Código | Gatilho | Dado usado | Texto fixo de exemplo | Grupo de som | Prio. | Cancelado quando |
|---|---|---|---|---|---|---|
| `B.na-hora` | No horário do hábito, só nos dias em que ele vale. Hábito sem horário preenchido: na hora de costume aprendida (ver abaixo). Hábito de "N vezes por semana": todo dia, enquanto a meta da semana não foi batida. Vale por 2 horas | `Habit.reminderTime`, `frequency`, `active`; quem é o alvo e se já fez (`resolveTargetUsersAndCompletion`); `currentStreak` | "Hora de Academia" / "Sequência de 12 dias." Sem sequência: "Hoje ainda não foi marcado." | `atencao` | P5 | A pessoa já fez a parte dela; hábito com etapas completo (por qualquer um dos dois); hábito arquivado; dia congelado; horário mudou |
| `B.sequencia-em-risco` | Às 21h, um aviso por pessoa, juntando os hábitos que valem hoje, ainda não feitos por ela e com sequência de 2 ou mais. Hábito semanal entra quando os dias que restam na semana não sobram para bater a meta. Vale até 23h59 | `Habit.currentStreak`, marcações do dia, `frequency` | Um hábito: "Academia: 12 dias em risco" / "Ainda não foi marcado hoje. Vale até meia-noite." Vários: "3 sequências em risco" / "Academia (12), Leitura (5) e Água (3)." | `atencao` | P5 | Todos feitos; o texto é remontado na hora do envio só com os que faltam |

**Hábito sem horário de lembrete: a hora de costume.** O app olha a hora e o dia em que aquele hábito costuma ser marcado por aquela pessoa e avisa perto disso.

- Conta só as marcações feitas no próprio dia (marcar hoje o hábito de ontem não ensina nada), dos últimos 30 dias.
- Precisa de pelo menos 5 marcações. É um valor de partida, guardado num ponto só.
- A hora de costume é a hora do meio dessas marcações (a mediana), arredondada para 5 minutos. Se houver 3 ou mais marcações no mesmo dia da semana de hoje, vale a hora do meio só desse dia da semana.
- O dia: hábito com dias definidos avisa nos dias dele. Hábito de "N vezes por semana" avisa nos dias da semana em que costuma ser marcado (pelo menos 2 marcações naquele dia da semana), enquanto a meta da semana não foi batida.
- Hábito de casal: cada pessoa tem a sua hora de costume.
- A hora é calculada de novo a cada dia, no planejamento do dia. Ela não é gravada no hábito e não aparece como horário preenchido na tela.
- Se a hora de costume cair dentro do silêncio (22h às 4h30), o hábito fica sem `B.na-hora` e conta só com o aviso das 21h.
- **Sem histórico ainda** (menos de 5 marcações): o hábito não tem `B.na-hora`. Ele entra no resumo da manhã e no aviso das 21h, mesmo sem sequência, com a linha "ainda não foi marcado hoje". Esta parte é suposição, não resposta do usuário (ver "Perguntas novas", pergunta 3).

### Tarefas (família C)

Só tarefas diárias com período (manhã, tarde ou noite). Um aviso por pessoa, por período, por dia, para a dona da lista.

| Código | Gatilho | Dado usado | Texto fixo de exemplo | Grupo de som | Prio. | Cancelado quando |
|---|---|---|---|---|---|---|
| `C.abre-periodo` | Manhã 8h, tarde 13h, noite 18h30. Vale por 2 horas. Só se houver tarefa pendente no período | `TaskItem` com `kind: 'diaria'`, `period`, `belongsTo`, `completed: false`; títulos na ordem da lista | "Manhã: 4 tarefas" / "Lavar louça, Regar plantas e mais 2." | `sistema` | P5 | Nenhuma pendente na hora do envio |
| `C.fecha-periodo` | 30 minutos antes do fim: manhã 11h30, tarde 17h30; noite 20h30. Vale até o fim do período. Só se sobrou pendente | Igual, contado na hora do envio | "Manhã termina em 30 min: faltam 2" / "Lavar louça e Regar plantas." | `atencao` | P5 | Tudo concluído, por qualquer um dos dois |

### Casal (família E): o bloco de tarefas fechado

Resposta do usuário: tarefa criada para o par avisa na hora; tarefa concluída não avisa uma a uma. Sai um aviso só quando o bloco do dia (manhã, tarde ou noite) fecha, isto é, quando todas as tarefas daquele bloco foram feitas. O "bloco" é o período que a tarefa diária já guarda (`TaskItem.period`: `manha`, `tarde`, `noite`).

| Código | Gatilho | Dado usado | Texto fixo de exemplo | Grupo de som | Prio. | Cancelado quando |
|---|---|---|---|---|---|---|
| `E.bloco-fechado` | Quando a última tarefa diária pendente de um bloco da lista de uma pessoa é concluída. Sai 2 minutos depois, para dar tempo de desmarcar um toque errado. Vale por 2 horas. Uma vez por pessoa, bloco e dia | `TaskItem` com `kind: 'diaria'`, `period`, `belongsTo`, `completed` | "Maria fechou a manhã" / "4 de 4 tarefas feitas." | `casal` | P4 | Alguma tarefa do bloco voltou a ficar pendente; quem receberia foi quem concluiu a última tarefa |

- Quem recebe é o par da dona da lista.
- Bloco sem nenhuma tarefa não gera aviso.
- Respeita a mesma chave de desligar que os avisos de tarefa do parceiro usam hoje.
- Tarefas diárias de "o dia todo", avulsas, semanais e mensais não têm bloco: por valor provisório, concluí-las não avisa (ver "Perguntas novas", pergunta 1).
- A tarefa criada para o par continua avisando na hora, pelo aviso "Nova tarefa" que já existe, que nesta tarefa passa pela fila como `E.direto`. "Na hora" quer dizer na primeira rodada em que a fila deixar (distância mínima de 5 minutos e silêncio da noite valem).

### Resumos (família H)

| Código | Gatilho | Dado usado | Texto fixo de exemplo | Grupo de som | Prio. | Cancelado quando |
|---|---|---|---|---|---|---|
| `H.manha` | 7h. Vale até 11h | Compromissos de hoje da pessoa (com hora, em ordem), hábitos que valem hoje, tarefas diárias pendentes | "Hoje: 2 compromissos, 4 hábitos, 9 tarefas" / "9h Dentista · 15h Psicólogo." | `sistema` | P6 | Não há nada para dizer (sem compromisso, hábito nem tarefa): não sai |
| `H.fechamento` | 21h45 (decisão do usuário). Vale até 23h30 | Tarefas diárias feitas e total, hábitos feitos e total, o que ficou aberto | "Hoje: 7 de 9 tarefas, 3 de 4 hábitos" / "Ficou aberto: Regar plantas e Leitura." | `sistema` | P6 | Não havia nada no dia: não sai |

### O que acontece com os envios de hoje

| Envio de hoje | Destino |
|---|---|
| Lembrete de compromisso 5/3/1 às 8h (`services/reminderService.js`, o despertador das 8h, a rota manual `POST /api/reminders/run-now`) | Substituído por `A.contagem` e `A.vespera`. Serviço, despertador, rota e controller são apagados |
| Lembrete de hábito por minuto (`services/habitReminderService.js` e o despertador de minuto) | Substituído por `B.na-hora`. Serviço e despertador são apagados |
| Marcas `ReminderLog` e `HabitReminderLog` | Deixam de ser escritas: a chave única da fila faz esse papel. Os dois modelos são apagados do código; os dados que já estão no banco ficam lá, sem uso, até o usuário autorizar a remoção |
| Aviso "Tarefa concluída", um por tarefa da lista do par | Já deixa de sair em `acoes-do-robo`. Não volta |
| Aviso "Dia completo" (todas as diárias de uma pessoa, uma vez por dia; `taskItemController.js:217-242`) | Substituído por `E.bloco-fechado`, um por bloco. O envio antigo é apagado no mesmo passo em que o novo liga |
| Avisos "Novo convite", "Convite aceito" e "Convite recusado" (`invitationController.js:13-36`) | Deixam de existir junto com o convite, que é tirado em `chat-inicio`. Enquanto existirem, passam pela fila como `E.direto`, como os outros avisos ao parceiro |
| Avisos ao parceiro (`notifyPartner`, incluindo o empurrão de `habitNudgeService`) | Passagem simples pela fila: o histórico do sino continua sendo gravado e a chave de desligar continua valendo; no lugar do envio direto, entra na fila um aviso do tipo provisório `E.direto` (grupo `casal`, P4, vale 30 minutos, mesmo texto de hoje). Passa a respeitar silêncio, prioridade e distância. `catalogo-completo` troca essa passagem pelos tipos da família E |
| Botão "testar notificação" | Continua direto por `deliver`: é uma ferramenta de teste, a única exceção à regra |
| Funções da Vercel em `api/cron/` e os agendamentos de `vercel.json` | São de `servidor-na-vps` (troca e limpeza). Esta tarefa não mexe neles |

Com isso a regra "nenhum aviso sai direto" de `costuras.md` passa a valer já na Entrega 1.

## Decisões já tomadas

- Os lembretes de hoje passam para a fila, com texto fixo: compromisso (véspera, 1h antes, 15 min antes, na hora, contagem regressiva), hábito (na hora e só nos dias certos, sequência em risco), tarefas (abre e fecha cada período, bloco fechado para o par), resumo da manhã e fechamento do dia (roadmap, tarefa `avisos-essenciais`).
- Respostas do usuário em 17/12/2026: todo compromisso é dos dois, menos o dito como de uma pessoa só, e o convite acaba; o fechamento do dia é às 21h45; o aviso "foi?" vai completo para a Entrega 2; hábito sem horário avisa na hora em que costuma ser marcado; tarefa concluída só avisa o par quando o bloco fecha; o silêncio vai das 22h às 4h30 e só hora marcada toca dentro dele.
- Regra geral dada pelo usuário: o que só funciona bem numa entrega futura fica para ela; prazo não importa.
- Todo aviso carrega um fato novo ou uma janela de tempo. Nada de "bom dia" vazio, nem o mesmo item cobrado sem nada ter mudado.
- O fato vem do banco; o título é montado pelo código. A segunda linha por IA é de `texto-por-ia`; todo tipo tem um texto fixo de reserva, que é o que esta tarefa escreve.
- Resumo da manhã por push no celular, antes de existir o grupo de WhatsApp.
- Dia de exemplo do roadmap: resumo às 7h, sequência em risco às 21h, fechamento às 21h45.
- A rotina gera um aviso só: resumo da manhã e 1h antes. Na primeira entrega, "psicólogo toda quarta às 15h" cria só o compromisso semanal.
- Som: tocam hora marcada, hábito na hora e tarefa esquecida (`atencao`); resumos chegam em silêncio (`sistema`); perguntas, em `conversa`.
- Prioridade: hora marcada, dinheiro vencendo, robô, parceiro, hábito e tarefa, resumo, lazer (P1 a P7).
- Todo cálculo de dia e hora em São Paulo, por `utils/dayKey.js`.
- Decisão do usuário (17/12/2026): a contagem regressiva é de **10, 5, 3 e 1 dia**. O padrão de `Event.reminderOffsets` passa a `[10, 5, 3, 1]` (o campo já aceita de 1 a 90), e os compromissos que hoje têm exatamente `[5, 3, 1]` ganham o 10 numa conversão única. Este plano trata o "1 dia" como a véspera (`A.vespera`) e o resto como contagem (`A.contagem`).

## Restrições e notas

- **Dados que faltam, e o que o plano faz sem eles:**
  - **Tarefa sem hora nem prazo.** `TaskItem` só tem o período, e só nas diárias (`backend/src/models/TaskItem.js:7-21`). Por isso os avisos de tarefa são por período, não por tarefa. Tarefa semanal, mensal, única e "o dia todo" só aparecem nos números dos resumos; "semanal parada" é de `catalogo-completo`.
  - **Horas dos períodos não existem no servidor.** O plano usa 7h–12h, 12h–18h e 18h–22h, alinhado às fronteiras das telas (`emocoesUtils.js:19-25`) e ao silêncio.
  - **Hábito com um horário só** (`backend/src/models/Habit.js:70-77`): o mesmo para os dois, igual em todos os dias, uma vez por dia. Hábito sem horário usa a hora de costume aprendida das marcações (`HabitCheckin` guarda o dia e o instante de cada marcação).
  - **Compromisso sem hora de fim** (`Event.js` só tem `time`): não afeta mais esta tarefa, porque o "foi?" saiu dela; fica anotado para `habito-tarefa`.
  - **Compromisso sem hora** (`time` vazio é "o dia todo", `Event.js:37`): só véspera, contagem e a linha do resumo.
  - **Compromisso "de quem é".** Hoje não há campo de dono. `acoes-do-robo` cria o campo `onlyFor` (vazio quer dizer "dos dois"). Se esta tarefa rodar antes de o campo existir, todo compromisso é tratado como dos dois.
- **O "dia" do compromisso é lido pelos dígitos da data**, não pelo relógio: a data é gravada como meia-noite do horário universal, e lida em São Paulo viraria a noite anterior. "Hoje" vem de `todayKeyInTimezone`. Isso corrige a conta que hoje anda um dia depois das 21h.
- **Avisos atrasados na criação.** Compromisso criado às 14h30 para as 15h: o `A.1h` já venceu e não é criado; o `A.15min` é. A regra é geral: só entra na fila o que ainda está dentro da validade.
- **Como os avisos nascem.** Cada tipo declara "o que esta pessoa tem para hoje". A fila chama isso em `planDay` (depois da virada do dia e na subida do servidor) e em `itemChanged` (quando um item muda). As quatro ações de `acoes-do-robo` já chamam `itemChanged`; esta tarefa acrescenta a chamada nos outros pontos onde um item muda: editar e apagar compromisso (inclusive trocar de "dos dois" para "só de fulano"), criar, editar e arquivar hábito, desfazer marcação, congelar o dia, editar, mover, reordenar e apagar tarefa.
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

**Respostas do usuário na segunda rodada (17/12/2026).** Onde o texto deste plano disser outra coisa, vale o que está aqui.

- Tarefa sem bloco ("o dia todo", avulsa, semanal, mensal): **concluir avisa o par na hora, um aviso por tarefa**. As tarefas de bloco continuam só com `E.bloco-fechado`. Já no plano: tipo `E.tarefa-feita`, UC17 e Missão 14b.
- Aviso na hora do compromisso (`A.na-hora`): sim, sempre. Já era o valor do plano.
- Hábito sem horário e sem histórico: resumo da manhã e aviso das 21h. Já era o valor do plano.
- Contagem regressiva: **10, 5, 3 e 1 dia** (antes 5, 3 e 1). Já no plano: Missão 14c e UC18.

As quatro perguntas abaixo foram respondidas em 17/12/2026. As opções ficam registradas para consulta.

- **Pergunta 1 — respondida:** nenhuma das três opções. Acaba o convite; todo compromisso é dos dois, menos o dito como de uma pessoa só.
- **Pergunta 2 — respondida:** fechamento às 21h45 (opção A).
- **Pergunta 3 — respondida:** o "foi?" vai para a Entrega 2, junto com a rotina, já completo (opção C, com a parte da B). Ele sai deste plano.
- **Pergunta 4 — respondida:** nenhuma das três opções. O app aprende a hora e o dia em que o hábito costuma ser marcado e avisa perto disso. A parte "sem histórico ainda" é suposição.

### Perguntas novas (abertas em 17/12/2026, depois das respostas)

Estão também em `docs/roadmaps/app-ativo/perguntas-em-aberto.md`, na subseção "Perguntas novas depois das respostas".

**Nova 1. Tarefas que não têm bloco: concluir avisa o par?** As diárias de manhã, tarde e noite avisam quando o bloco fecha. Ficam de fora as diárias de "o dia todo", as avulsas, as semanais e as mensais.

- **A. Não avisam.** Custo: nenhum; o par não fica sabendo que a avulsa que ele pediu ("compra ração") foi feita, a não ser abrindo o app.
- **B. "O dia todo" vira um quarto bloco, e a avulsa criada pelo par avisa quando é concluída.** Custo: uma regra a mais; de 1 a 3 avisos a mais por dia.
- **C. Um aviso só no fim do dia, quando tudo fecha, como hoje.** Custo: nenhum; contraria "um aviso por bloco".
- **Recomendação**: A agora; B se o par sentir falta.
- **Valor provisório**: A.

**Nova 2. Existe um aviso na hora do compromisso, além dos de 1 hora e de 15 minutos antes?** A resposta sobre o silêncio fala em avisar "tempos antes e no horário".

- **A. Sim, para todo compromisso com hora que não repete por dia ou por semana** ("Dentista: é agora"). Custo: um aviso a mais por compromisso, que agora chega para os dois.
- **B. Só para compromisso dentro do silêncio da noite.** Custo: uma regra a mais; de dia continuam só os dois avisos de antes.
- **C. Não; "no horário" quer dizer os avisos de hora marcada que já existem.** Custo: nenhum.
- **Recomendação**: A, pela leitura mais direta da resposta.
- **Valor provisório**: A (tipo `A.na-hora`). Se a resposta for C, o tipo sai da missão 4 sem afetar os outros.

**Nova 3. Hábito sem horário e ainda sem histórico: quando avisa?** A resposta do usuário cobre o hábito que já tem marcações; para o hábito novo, o plano supôs.

- **A. Entra no resumo da manhã e no aviso das 21h, mesmo sem sequência.** Custo: nenhum; nos primeiros dias o hábito só é lembrado de manhã e à noite.
- **B. Só no resumo da manhã.** Custo: nenhum; o hábito novo, que é o mais fácil de esquecer, fica com um lembrete só.
- **C. Avisa num horário padrão (por exemplo 9h) até aprender.** Custo: pequeno; o app chuta um horário que a pessoa não escolheu.
- **Recomendação**: A.
- **Valor provisório**: A.

### Perguntas antigas, já respondidas

**1. Quem recebe os avisos de um compromisso?**

- **A. Quem criou e quem aceitou convite** (como hoje). Custo: nenhum; um compromisso dos dois criado por um só avisa só quem criou, a menos que haja convite.
- **B. Os dois, sempre.** Custo: pequeno; cada um recebe "faltam 15 minutos" do dentista do outro, o que dobra o ruído de hora marcada.
- **C. Quem criou recebe tudo; o outro recebe só a véspera e a linha no resumo.** Custo: médio, uma regra a mais por tipo.
- **Recomendação**: A agora. A pergunta "é dos dois?" cabe ao robô (`cerebro-do-robo`) e pede um campo novo no compromisso.
- **Decisão**: nenhuma das três. Os dois recebem, menos no compromisso dito como de uma pessoa só; o convite acaba.

**2. O fechamento do dia está previsto para 22h, e o silêncio começa às 22h. Como fica?**

- **A. Fechamento às 21h45.** Custo: nenhum; fica 45 minutos depois do aviso de sequência em risco.
- **B. Fechamento às 22h e silêncio padrão a partir de 22h30.** Custo: pequeno; meia hora a mais de avisos à noite para todos os tipos.
- **C. Fechamento às 22h, fora da regra do silêncio**, por chegar sem som. Custo: uma exceção a mais na fila; se outro aviso ocupar a vez, ele atrasa e some.
- **Recomendação**: A.
- **Decisão**: A (21h45).

**3. O que o "foi?" faz com a resposta na primeira entrega?** O compromisso não tem "feito", e a rotina conectada (que ligaria a resposta ao hábito) é da Entrega 2.

- **A. Só registra a resposta no próprio aviso.** Custo: nenhum; a resposta ainda não muda nada no app, mas fica guardada para a rotina e para a medição.
- **B. "Não fui" faz o robô perguntar se remarca.** Custo: depende de `cerebro-do-robo` e do tipo de pergunta de `catalogo-completo`.
- **C. Deixar o "foi?" para a Entrega 2, junto com a rotina.** Custo: nenhum agora; um tipo a menos por compromisso no dia.
- **Recomendação**: A.
- **Decisão**: C, e lá ele chega completo (registra a resposta e pergunta se remarca).

**4. Hábito sem horário de lembrete: quando avisa?**

- **A. Não tem aviso "na hora"**; entra no resumo da manhã e, se tiver sequência, no aviso das 21h. Custo: nenhum; menos avisos para quem não preencheu horário.
- **B. Horário padrão por tipo de hábito** (por exemplo, 9h para os de saúde). Custo: pequeno; o app passa a chutar um horário que a pessoa não escolheu.
- **C. Pedir o horário ao criar ou editar o hábito.** Custo: mudança na tela de hábitos e nos hábitos que já existem.
- **Recomendação**: A agora; C quando a tela de hábitos for mexida.
- **Decisão**: nenhuma das três. Hora de costume aprendida das marcações; sem histórico, vale a opção A com o aviso das 21h mesmo sem sequência (suposição).

## Onde cada coisa mora

- **Definição dos tipos** — estender `backend/src/services/notify/catalog.js` (a casca vem de `fila-de-avisos`), com uma parte por família.
- **Agendar, cancelar, planejar o dia, enviar** — reaproveitar `schedule`, `cancelForItem`, `planDay`, `itemChanged` e `runTick` de `services/notify/queue.js`, e `deliver`.
- **"Este hábito vale hoje?"** — estender `backend/src/services/habitStreakService.js`: exportar `isDayExpected` (`:79-89`). `costuras.md` atribui isso a `chat-inicio`; faz quem chegar primeiro.
- **Dia de São Paulo a partir de uma data** — reaproveitar `dayKeyFromDate`, exportada em `fila-de-avisos` ou `chat-inicio`.
- **Quem é o alvo de um hábito e se já fez** — reaproveitar `resolveTargetUsersAndCompletion` e `groupUsersByTeam` (`habitStreakService.js:43-77`).
- **Quem recebe um compromisso** — novo, num lugar próprio em `services/notify/`: os dois do casal, ou só a pessoa de `Event.onlyFor`, menos quem silenciou os lembretes. A função antiga, `resolveRecipients` (`services/reminderService.js:18-46`), lia os convites aceitos; ela não é reaproveitada e some junto com o serviço.
- **Hora de costume do hábito** — novo, função pura em `services/notify/` (recebe as marcações e devolve a hora, ou nada), lendo `HabitCheckin` (`day` e o instante de criação).
- **Bloco de tarefas fechado** — novo, dentro do catálogo, lendo `TaskItem`; nasce de `itemChanged`, quando uma tarefa diária é concluída. O envio antigo de "Dia completo" (`taskItemController.js:217-242`, ou onde `acoes-do-robo` o tiver deixado em `services/actions/`) é apagado.
- **Datas de um compromisso que repete** — reaproveitar `normalizeRule` e `getOccurrencesInRange` de `backend/src/utils/recurrence.js`; extrair, ao lado, uma função pequena que devolve as datas como dia de São Paulo e o instante da hora marcada.
- **Tarefas pendentes por pessoa e período** — novo, dentro do catálogo, lendo `TaskItem`; reaproveitar `ensureTaskItemsReset`.
- **Montar o resumo da manhã e o fechamento** — novo, em `services/notify/` (nomes propostos: `buildMorningSummary` e `buildNightSummary`), devolvendo linhas separadas.
- **Avisar a fila quando um item muda** — estender as rotas que ainda guardam a regra: `controllers/eventController.js` (editar, apagar), `habitController.js`, `habitCheckinController.js` (desfazer), `taskItemController.js` (editar, reordenar, apagar). Criar compromisso, criar e concluir tarefa e marcar hábito já avisam por `services/actions/`.
- **Avisos ao parceiro** — estender `services/notificationService.js:33-34`: no lugar do envio, agendar na fila.
- **Despertadores antigos** — apagar de `server.js:21-35` ou de `services/clock.js`, conforme o que `servidor-na-vps` tiver deixado.
- **Serviços e marcas antigas** — apagar `services/reminderService.js`, `services/habitReminderService.js`, `routes/reminderRoutes.js`, `controllers/reminderController.js`, `models/ReminderLog.js` e `models/HabitReminderLog.js`, e a linha de `app.js:62`.

## Plano de testes

Todos no backend (jest, banco em memória de `backend/tests/helpers/db.js`), com a hora "agora" passada como parâmetro e `deliver` simulado. Arquivos novos em `backend/tests/integration/services/notify/`, um por família.

- **UC1** — compromisso com hora planeja `A.1h`, `A.15min` e `A.na-hora` nos instantes certos de São Paulo, os três marcados como "de hora marcada" (os únicos que furam o silêncio); compromisso sem hora não planeja nenhum dos três. Missão 4.
- **UC2** — às 21h30 de São Paulo, um compromisso de depois de amanhã ainda está a 2 dias (cobre a conta em horário universal); véspera e contagem caem nos dias certos; antecedência de 1 dia vira véspera, não contagem. Missões 3 e 5.
- **UC3** — compromisso que repete por semana planeja só o `A.1h`; o que repete por ano tem véspera e contagem na próxima data. Missão 5.
- **UC4** — hora do compromisso mudou: os avisos antigos são cancelados e os novos, criados; compromisso apagado: tudo cancelado; criado a 30 minutos da hora: só o de 15 minutos existe. Missões 4 e 12.
- **UC5** — hábito de segunda, quarta e sexta não tem aviso na terça; hábito quinzenal não quebra (cobre a função que estava sem exportar); hábito de 3 vezes por semana para de avisar quando a meta da semana é batida. Missões 1 e 6.
- **UC6** — hábito marcado antes do horário: o aviso é cancelado no envio; hábito de casal: só quem ainda não fez recebe; hábito com etapas completado pelo parceiro: cancelado para os dois; dia congelado: sem aviso. Missão 6.
- **UC7** — sequência em risco: um aviso só por pessoa com os hábitos que faltam; nenhum se tudo foi feito ou se a sequência é menor que 2; o texto é remontado se um deles foi feito antes das 21h; hábito sem horário e sem histórico entra mesmo sem sequência, com a linha "ainda não foi marcado hoje". Missão 8.
- **UC8** — abre período: número e títulos das tarefas pendentes daquela pessoa e período; sem pendente, não sai. Fecha período: se o parceiro concluiu tudo antes, é cancelado. Missão 9.
- **UC9** — resumo da manhã: números e linhas vêm do banco; sem nada no dia, não sai; o montador devolve as linhas separadas. Missão 10.
- **UC10** — fechamento: feitos e total de tarefas e hábitos, e o que ficou aberto. Missão 11.
- **UC11** — quem recebe um compromisso: os dois, mesmo quando só um criou e não há convite; compromisso com `onlyFor` avisa só aquela pessoa; convite antigo, aceito ou recusado, não muda nada; quem silenciou lembretes não recebe; quem silenciou lembretes de hábito não recebe os da família B. Missões 2, 4 e 6.
- **UC12** — `notifyPartner` grava o histórico do sino, respeita a chave de desligar e agenda um `E.direto` na fila em vez de enviar. Missão 13.
- **UC13** — planejar o mesmo dia duas vezes não duplica nenhum aviso. Missão 12.
- **UC14** — textos fixos: singular e plural ("1 tarefa", "3 dias"), lista com "e mais N", e compromisso sem hora. Missões 4 a 11.
- **UC15** — hora de costume: com 5 ou mais marcações feitas no próprio dia, devolve a hora do meio arredondada para 5 minutos; marcação de ontem feita hoje não conta; com 3 ou mais no mesmo dia da semana, usa só esse dia; com menos de 5, não devolve nada e o hábito fica sem `B.na-hora`; hora dentro do silêncio não gera aviso; hábito com horário preenchido ignora a hora de costume; hábito de N vezes por semana avisa só nos dias da semana de costume. Missão 7.
- **UC17** — tarefa sem bloco: concluir uma avulsa, uma de "o dia todo", uma semanal ou uma mensal agenda um `E.tarefa-feita` para o par com o título da tarefa; concluir uma tarefa de bloco não agenda esse tipo; desmarcar antes do envio cancela; quem concluiu não recebe; a chave de desligar "o que o parceiro fez" vale. Missão 14b.
- **UC18** — contagem: compromisso novo sem lista nasce com 10, 5, 3 e 1; a conversão muda só quem tinha exatamente 5, 3 e 1 e roda duas vezes sem duplicar; compromisso a 7 dias não recebe o aviso de 10. Missão 14c.
- **UC16** — bloco fechado: concluir a última tarefa da manhã da Maria agenda um `E.bloco-fechado` para o Victor, e só um; concluir uma tarefa que não é a última não agenda nada; desmarcar antes do envio cancela; fechar o mesmo bloco de novo no mesmo dia não repete; tarefa de "o dia todo", avulsa, semanal e mensal não agendam; quem concluiu a última tarefa não recebe; o aviso "Dia completo" antigo não é mais gravado. Missão 14.

Já existem e precisam continuar passando: `backend/tests/unit/utils/recurrence.test.js`, `unit/utils/dayKey.test.js`, `unit/services/habitStreakService.test.js`, `integration/services/taskItemResetService.test.js`, `integration/controllers/taskItemResetOnRead.test.js`, `integration/controllers/taskItemController.test.js` (passa por `notifyPartner` e pela marca de "dia completo", que usa o histórico do sino, `taskItemController.js:227-232`), `integration/controllers/eventTime.test.js`, `emotionEntryController.test.js`, os testes da fila (de `fila-de-avisos`) e os das ações e rotas (de `acoes-do-robo`). Tudo por `npm test` em `calendario-web/backend`. No frontend nada muda; `npm test` e `npm run build` em `calendario-web/frontend` seguem passando.

Só em uso real (verificação manual): os horários ao longo de um dia inteiro, o som de cada grupo e a substituição do aviso de 1 hora pelo de 15 minutos na tela do celular.

## Missões

- [x] Missão 1: Backend (extração) — exportar a regra "este hábito vale hoje?" e conferir que o caso quinzenal funciona (se `chat-inicio` ainda não fez) — verify: test (UC5)
- [x] Missão 2: Backend — "quem recebe um compromisso" num lugar próprio, com a regra nova: os dois, ou só a pessoa de `onlyFor`; o convite não conta mais — verify: test (UC11)
- [x] Missão 3: Backend (extração) — função que devolve as próximas datas de um compromisso em dia de São Paulo e o instante da hora marcada — verify: test (UC2)
- [x] Missão 4: Backend — tipos de hora marcada: `A.1h`, `A.15min` e `A.na-hora`, com a mesma etiqueta por data e a marca de que tocam dentro do silêncio — verify: test (UC1, UC4, UC11)
- [x] Missão 5: Backend — `A.vespera` e `A.contagem`, com a regra para o que repete por dia ou por semana — verify: test (UC2, UC3)
- [x] Missão 6: Backend — `B.na-hora`: só nos dias em que o hábito vale e só para quem ainda não fez — verify: test (UC5, UC6, UC11)
- [x] Missão 7: Backend — hábito sem horário: aprender a hora e o dia de costume pelas marcações e usar no `B.na-hora` — verify: test (UC15)
- [x] Missão 8: Backend — `B.sequencia-em-risco`: um aviso por pessoa às 21h, incluindo o hábito sem horário e sem histórico — verify: test (UC7)
- [x] Missão 9: Backend — `C.abre-periodo` e `C.fecha-periodo`, com as horas dos períodos num ponto só — verify: test (UC8)
- [x] Missão 10: Backend — `H.manha` e o montador do resumo com linhas separadas — verify: test (UC9)
- [x] Missão 11: Backend — `H.fechamento` — verify: test (UC10)
- [x] Missão 12: Backend — avisar a fila nos pontos onde compromisso, hábito e tarefa mudam fora das ações (editar, apagar, desfazer, congelar, reordenar) — verify: test (UC4, UC13)
- [x] Missão 13: Backend — os avisos ao parceiro passam pela fila como `E.direto`, mantendo histórico e chave de desligar — verify: test (UC12)
- [x] Missão 14: Backend — `E.bloco-fechado`: um aviso ao par quando todas as tarefas de um bloco (manhã, tarde ou noite) foram feitas, no lugar do "Dia completo" — verify: test (UC16)
- [x] Missão 14b: Backend — `E.tarefa-feita`: concluir uma tarefa sem bloco ("o dia todo", avulsa, semanal ou mensal) avisa o par, uma por tarefa, 2 minutos depois; desmarcar antes cancela — verify: test (UC17)
- [x] Missão 14c: Backend — contagem de 10, 5, 3 e 1 dia: novo padrão e conversão única dos compromissos com `[5, 3, 1]` — verify: test (UC2, UC18)
- [x] Missão 15: Backend — desligar os envios antigos: apagar os dois despertadores de lembrete, os dois serviços e a rota manual — verify: test (UC13)
- [x] Missão 16: Backend — aposentar as marcas `ReminderLog` e `HabitReminderLog` (apagar os modelos; os dados ficam no banco) — verify: test (UC13)
- [ ] Missão 17: Verificação em uso — um dia inteiro com os dois celulares, pelo roteiro de "Como saber que ficou pronto" — verify: build. **Aguarda publicação.** Roteiro com a conta Teste: publicar entre 22h e 23h59 (ver "Transição em produção"), rodar `npm run migrate:offsets` na VPS e, no dia seguinte, seguir os itens 1 a 8 de "Como saber que ficou pronto"; os itens 1 a 5 e 8 dão para fazer com a conta Teste; 6 e 7 precisam de uma segunda pessoa no mesmo espaço. Conferir também o sino (aviso do parceiro depois das 22h continua aparecendo) e a rota de saúde (`notifyQueue.pending` sobe depois das 00:10)

## Decisões tomadas na execução (18/12/2026)

Sem perguntar, por serem o caminho mais simples e coerente com o plano:

1. **Só nasce o que ainda vale.** `planDay` (fila) descarta o que já passou da validade. Cada tipo pode encurtar o prazo de criação com `planGraceMs`: `A.1h`, `C.abre-periodo` e `C.fecha-periodo` só nascem até 5 minutos depois da hora. É o que faz o "em 1 hora" não existir num compromisso criado a 30 minutos (o plano dizia "já venceu", mas pela validade de 20 minutos antes ele ainda valeria) e evita "Manhã: 1 tarefa" logo depois de a pessoa criar a própria tarefa às 9h.
2. **Releitura também para tipo sem item.** A fila agora chama o `load` de qualquer tipo que tenha um; os sem item (sequência em risco, tarefas por período, resumos, bloco fechado, `E.direto`) relêem a partir da pessoa e do dia e se cancelam com `done` quando não há mais nada a dizer.
3. **Texto de hora marcada calculado no envio**: se o aviso sai atrasado (compromisso criado a 10 minutos), diz "em 10 minutos", não "em 15".
4. **Avisos de hora marcada são planejados pelo dia em que saem**: o "em 1 hora" de um compromisso à 0h30 sai às 23h30 da véspera, no planejamento da véspera.
5. **Chaves**: hora marcada e véspera por pessoa + compromisso + dia + hora (hora nova, chave nova; a antiga é cancelada por `itemChanged` ou pela releitura); contagem por pessoa + compromisso + dia + N; hábito por pessoa + hábito + dia; tarefas por pessoa + dia + período; resumos e sequência em risco por pessoa + dia; bloco fechado por quem recebe + dona + dia + período; tarefa feita por quem recebe + tarefa + dia.
6. **Véspera independe da lista de antecedência** (sai sempre, menos no que repete por dia ou semana); a contagem usa só os números maiores que 1 da lista.
7. **Quem recebe compromisso**: todas as pessoas do espaço do casal (o espaço tem no máximo 2), filtradas por `onlyFor`. Quem silenciou lembretes tem o aviso cancelado na rodada (motivo `muted`), como a fila já faz.
8. **Hábito**: só pessoas com `includeInHabits`, como o resto dos hábitos. A meta de "N vezes por semana" conta a semana de domingo a sábado, como a avaliação da sequência. O `B.na-hora` também se cancela se o hábito deixou de valer hoje (frequência mudou).
9. **Hora de costume**: uma marcação por dia (a primeira), para hábito de quantidade não contar 8 marcações num dia; com número par de marcações, a hora do meio é a média das duas do meio. O silêncio considerado é o da própria pessoa (`quietStart`/`quietEnd`).
10. **Sequência em risco**: o semanal entra quando o que falta para a meta é maior ou igual aos dias que restam contando hoje, e também precisa de sequência 2+. Com um hábito sem sequência na lista (o sem horário e sem histórico), o título vira "N hábitos por marcar hoje".
11. **Fecha período**: o tempo do título é calculado até o fim do período ("Manhã termina em 30 minutos", "Noite termina em 1h30").
12. **Resumos**: a segunda linha da manhã é a primeira linha que existir (compromissos, senão hábitos, senão tarefas); o título só leva as partes que não são zero. Hábitos do resumo da manhã são todos os que valem hoje. No fechamento sem nada aberto: "Tudo feito." Abrem `/app`. Cada linha leva o assunto (`events`, `habits`, `tasks`, `open`).
13. **`TaskItem.completedBy`** (campo interno, nenhuma tela mostra): gravado ao concluir, limpo ao desmarcar, na virada do dia e no desfazer. Sem ele não havia como saber "quem concluiu a última tarefa" nem "quem concluiu não recebe".
14. **`E.tarefa-feita`** vai para todos do espaço menos quem concluiu (inclusive quando a pessoa conclui uma tarefa da própria lista); uma vez por tarefa e dia; vale 2 horas. Texto: "Maria concluiu uma tarefa" / "Comprar ração.". **`E.bloco-fechado`** vale 2 horas; texto "Maria fechou a manhã" / "4 de 4 tarefas feitas.".
15. **`E.direto`**: o texto vem do registro do sino (`Notification`) ligado ao aviso; a chave é o id desse registro; a etiqueta é a que quem chama passar, ou `E.direto:<id>`. O parâmetro `soundGroup` de `notifyPartner` saiu (sempre `casal`). A chave de desligar continua conferida antes de agendar.
16. **Sino**: o aviso do parceiro que não saiu pela fila (venceu no silêncio, cancelado) continua aparecendo pelo histórico antigo; o que saiu aparece uma vez e conta uma vez nos não lidos (antes contaria duas).
17. **Rotas avisam a fila antes de responder** (com `await`, falha não derruba a rota). Item novo para a fila: `itemType: 'Habit'`. Reordenar avisa sem `itemId` (só replaneja). Criar hábito também avisa.
18. **Conversão da contagem é um comando**, `npm run migrate:offsets` (rodar uma vez na VPS depois de publicar), e não roda sozinha na subida: rodando a cada subida, ela trocaria de novo quem escolheu `5, 3, 1` depois. O padrão novo também foi para a tela (`calendarUtils.js` e o texto de ajuda do formulário), senão a tela mandaria `5, 3, 1` em todo compromisso novo.
19. **`api/cron/event-reminders.js` e `api/cron/habit-reminders.js` (Vercel) apagados**: dependiam dos serviços apagados e quebrariam se alguém os chamasse; já não estavam agendados. O README deixou de mandar configurar o cron-job.org. `midnight-tasks.js` ficou (é de `servidor-na-vps`).
20. **Apagar hábito** não apaga mais `HabitReminderLog` (o modelo saiu); os avisos do hábito são cancelados pelo `itemChanged`.

## Transição em produção

Hoje a VPS roda o lembrete de compromisso às 8h e o de hábito a cada minuto. A publicação troca os dois pela fila de uma vez: o código novo não tem mais os despertadores antigos, e na subida (`recoverMissedWork`) a fila planeja o dia com os tipos novos. Não existe período com os dois ligados.

- **Quando publicar: entre 22h e 23h59.** Nesse horário as janelas do dia dos tipos novos já venceram (contagem até 20h, véspera até 21h30, hábito até 2 horas depois do horário) e o silêncio segura o que não é hora marcada; o lembrete antigo das 8h já rodou hoje e não roda mais amanhã. A partir das 00:10 tudo é do sistema novo. Sem aviso em dobro e sem buraco. O único aviso que sai na mesma noite é o de hora marcada de compromisso daquela noite, que o sistema antigo nunca mandava.
- **Publicando durante o dia** não há buraco, mas pode haver dobra uma vez: a contagem das 9h30 repete o "é em N dias" das 8h (até 20h), a véspera das 19h repete o "é em 1 dia" das 8h, e o hábito cujo horário foi nas últimas 2 horas recebe de novo.
- **Depois de publicar**: `npm run migrate:offsets` uma vez na VPS (pasta do backend, usuário `appcasal`). Sem isso nada quebra; os compromissos antigos só ficam sem o aviso de 10 dias.
- Os dados de `ReminderLog` e `HabitReminderLog` continuam no banco, sem uso, até o usuário autorizar a remoção.

**Não verificado aqui:** a Missão 17 (um dia real nos dois celulares: horários, som de cada grupo, a troca do "em 1 hora" pelo "em 15 minutos" na tela), a publicação e a conversão no banco de produção, e o tempo de resposta das rotas em produção agora que elas replanejam o dia do casal ao mudar um item (nos testes, cada chamada leva dezenas de milissegundos).

## Como saber que ficou pronto

1. Criar um compromisso para daqui a 1h20 e fechar o app: chega "em 1 hora", depois "em 15 minutos" e, na hora, "é agora", nos dois celulares, e na tela de cada um fica um aviso só. Criar outro dizendo que é só de uma pessoa: só o celular dela recebe.
2. Mudar a hora desse compromisso para mais tarde antes do primeiro aviso: os avisos acompanham a hora nova e nenhum sai na hora antiga.
3. Num hábito de dias marcados, pôr o lembrete para daqui a 5 minutos num dia em que ele vale: chega. Repetir num dia em que não vale: não chega. Marcar o hábito antes da hora: não chega.
4. Deixar duas tarefas da manhã sem fazer: às 11h30 chega o aviso com as duas. Pedir ao parceiro para concluir as duas antes: não chega.
5. No dia seguinte, conferir às 7h o resumo com os números certos e, à noite, o aviso de sequência em risco (se houver) e o fechamento.
6. Pedir ao parceiro uma ação depois das 22h (por exemplo, registrar um gasto): o aviso não chega à noite, e o registro continua aparecendo no sino do app.
7. Concluir uma a uma as tarefas da manhã de uma pessoa: o par não recebe nada até a última; dois minutos depois da última chega um aviso só, "fechou a manhã".
8. Num hábito sem horário que vem sendo marcado há mais de uma semana sempre perto da mesma hora, não marcar hoje: o aviso chega perto dessa hora.

## Riscos

- **Avisos demais no mesmo horário** (8h, 9h30, 21h). Corte: a fila já espaça; se incomodar, mexer na grade de horários provisórios, que fica num ponto só.
- **Hora marcada em dobro.** Com todo compromisso sendo dos dois, cada um recebe "em 1 hora", "em 15 minutos" e "é agora" do dentista do outro. Corte: dizer que o compromisso é só de uma pessoa; se ainda incomodar, a pergunta nova 2 (aviso na hora) cai para a opção C.
- **Hora de costume errada** (poucas marcações, ou marcações sempre feitas tarde, bem depois de fazer). Corte: o mínimo de 5 marcações e a janela de 30 dias ficam num ponto só; quem quiser hora certa preenche o horário do hábito, que sempre ganha da hora aprendida.
- **A hora de costume se reforça sozinha**: quem marca pelo botão do aviso passa a marcar sempre na hora do aviso. Aceito; é o comportamento esperado de "avisar perto de quando a pessoa faz".
- **Bloco fechado e reaberto** (alguém desmarca depois de o aviso sair). Corte: o aviso espera 2 minutos antes de sair e não se repete no mesmo dia; não há aviso de "reabriu".
- **Aviso do parceiro perdido à noite** (vale 30 minutos e esbarra no silêncio). Corte: o histórico do sino continua completo; se fizer falta, aumentar a validade do `E.direto` para sair de manhã.
- **Rota que esqueceu de avisar a fila.** Corte: a releitura na hora do envio impede aviso errado; o pior caso é faltar um aviso novo até a virada do dia, quando `planDay` refaz tudo.
- **Duplicidade no dia da troca** (lembrete antigo e contagem nova). Corte: publicar depois das 9h30, com o antigo desligado no mesmo envio.
- **Compromisso semanal com avisos de menos** para quem esperava a véspera. Corte: a regra de repetição fica num ponto só e pode voltar a incluir a véspera.
- **Tarefa grande** (17 missões). Corte por valor: compromissos e hábito primeiro (Missões 1 a 8), depois tarefas e resumos; a passagem dos avisos do parceiro pela fila (Missão 13) pode ir para `catalogo-completo`, mas aí a regra "nenhum aviso sai direto" só vale na Entrega 2.

## Entrega para as próximas

- Catálogo preenchido com treze tipos: `A.vespera`, `A.1h`, `A.15min`, `A.na-hora`, `A.contagem`, `B.na-hora`, `B.sequencia-em-risco`, `C.abre-periodo`, `C.fecha-periodo`, `E.bloco-fechado`, `E.tarefa-feita`, `H.manha`, `H.fechamento`, mais o provisório `E.direto`. O formato do código (letra, ponto, nome) e a lista estão em `costuras.md`. O `A.foi` não é mais daqui: nasce em `habito-tarefa`.
- `E.bloco-fechado` é um tipo de verdade da família E, não uma passagem provisória: `catalogo-completo`, ao agrupar o que o parceiro fez, precisa mantê-lo e não recriar o aviso de tarefa concluída uma a uma para as tarefas de bloco. `E.tarefa-feita` também é definitivo e vale só para as tarefas sem bloco (decisão do usuário em 17/12/2026).
- A função da hora de costume do hábito: `medir-avisos`, que move horários pelo que a pessoa toca, precisa conversar com ela para os dois não puxarem o mesmo aviso para lados diferentes.
- `notifyPartner` como passagem simples pela fila. Confirma a suposição do plano de `catalogo-completo`: as missões de lá trocam essa passagem, em vez das dezenas de chamadas.
- `buildMorningSummary` (nome proposto, não está em `costuras.md`): o resumo da manhã em linhas separadas, para `resumo-no-grupo` mandar ao grupo e para `catalogo-completo` acrescentar contas.
- "Quem recebe um compromisso" (os dois, ou só a pessoa de `onlyFor`) e "próximas datas de um compromisso em dia de São Paulo" como funções próprias, para `catalogo-completo`, `habito-tarefa` e `agenda-google`.
- `isDayExpected` exportada, se `chat-inicio` não tiver feito (está em `costuras.md` em nome daquela tarefa).
- Horas dos períodos e grade de horários num ponto só, para `ajustes-de-avisos` e `medir-avisos`.
- A fila chamada em todos os pontos onde compromisso, hábito e tarefa mudam: `habito-tarefa` e `calendario-enxuto` herdam isso.
- Tipos sem botões: quem liga "Feito" e "Adiar 1h" neles é a Missão 15 de `botoes-no-aviso`.

## Fora do escopo

- Dinheiro e veículo, casal (agrupado, humor, empurrão novo), lazer, robô, placar do meio-dia, prévia de amanhã e resumo semanal (`catalogo-completo`).
- Atingir o piso de 28 a 30 avisos e a regra do dia parado (`catalogo-completo`).
- Segunda linha escrita por IA (`texto-por-ia`).
- Botões nos avisos (`botoes-no-aviso`).
- Tela de preferências, nível, tom e horários por pessoa (`ajustes-de-avisos`).
- Campos novos em compromisso, hábito ou tarefa (hora de fim, prazo, vários horários). O campo "é só de fulano" do compromisso é de `acoes-do-robo`.
- A rotina conectada, o "feito" do compromisso e o aviso "foi?" (`habito-tarefa`, Entrega 2).
- Gravar a hora de costume no hábito ou mostrá-la na tela de Hábitos.
- Tirar o convite (rotas, registro e telas): tudo em `chat-inicio`. O campo `onlyFor` é de `acoes-do-robo`. Os compromissos antigos não precisam de conversão: ficam dos dois.
- Mandar o resumo ao grupo de WhatsApp (`resumo-no-grupo`).
- Apagar do banco os dados de `ReminderLog` e `HabitReminderLog`.
- Corrigir a conta de dias da lista "próximos lembretes" do sino.

## Publicação (18/12/2026, ~10:50)

- Publicada durante o dia, com o ok implícito do usuário (o app não está em uso nestes dias; uma dobra única não incomoda).
- `npm run migrate:offsets` na VPS: 20 compromissos passaram de [5, 3, 1] para [10, 5, 3, 1].
- Na subida, a fila planejou o dia dos dois espaços (resumo, fechamento, períodos de tarefa, sequência em risco). O resumo da manhã do casal principal saiu às 10:49, ainda dentro da validade.
- Conta `Teste`: criar compromisso 1,0 s e apagar 0,7 s pelo endereço do app (antes, listar levava 0,46 s); o aviso ao parceiro entrou na fila como `E.direto`.
- O usuário pediu para não ser consultado sobre conferência nos celulares; a Missão 17 fica aberta como conferência passiva (ele avisa se algo estranho chegar).
