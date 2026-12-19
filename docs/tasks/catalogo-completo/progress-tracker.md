# Tarefa: Catálogo completo de avisos

**Status**: Feita, falta publicar · **Tipo**: Backend · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 2 · **Depende de**: avisos-essenciais, cerebro-do-robo

Caminhos relativos a `calendario-web/`. "Aviso" é a notificação que chega no celular. "Fila" é a lista de avisos a enviar, criada na tarefa `fila-de-avisos` (registro `NotificationJob`). "Catálogo" é a lista de tipos de aviso que o app sabe mandar, com a regra de cada um (`services/notify/catalog`).

## Problema

Depois de `avisos-essenciais`, o app avisa de compromisso, hábito, tarefa, do bloco de tarefas que o par fechou, e manda o resumo da manhã e o fechamento do dia. Fica de fora tudo o que envolve dinheiro, veículo, o parceiro, filmes, o robô e os placares. Hoje uma conta pode vencer sem nenhum aviso, o humor do parceiro chega sem dizer qual é, e cada lançamento do parceiro vira um aviso solto. Sem essas famílias, um dia comum não chega perto dos 28 a 30 avisos que o usuário definiu como piso.

## Como funciona hoje

Um dia da Maria, visto pelo celular do Victor:

1. Maria marca o hábito de casal "Leitura". A rota chama o empurrão (`backend/src/controllers/habitCheckinController.js:104-105`), que monta a frase fixa "já fez ... hoje. Sua vez!" (`backend/src/services/habitNudgeService.js:9-26`) e chama `notifyPartner` (`backend/src/services/notificationService.js:10-35`). Essa função grava o aviso na lista do app (linha 28), confere uma chave liga/desliga (linhas 30-31) e envia pelos dois caminhos de push (linhas 33-34).
2. Maria lança a despesa "Mercado" dividida com o Victor. O reembolso é criado em silêncio (`backend/src/controllers/financeEntryController.js:59-78` e `:143`) e sai um aviso "Nova despesa" na hora (`:159-165`). Cinco lançamentos seguidos são cinco avisos.
3. Maria registra que está cansada. O aviso diz só "Seu parceiro registrou como está se sentindo hoje" (`backend/src/controllers/emotionEntryController.js:53-59`); esconder a emoção é regra escrita no arquivo (`:5-7`).
4. Maria conclui seis tarefas da própria lista. Nenhum aviso sai, de propósito (`backend/src/controllers/taskItemController.js:271-287`); só sai "Dia completo" se ela zerar as diárias (`:217-242`).
5. A parcela da moto vence amanhã. Nada acontece: nenhum serviço lê o vencimento (`backend/src/models/VehiclePayment.js:13`) para avisar. A tela calcula "Vence amanhã" só quando alguém a abre (`frontend/src/features/veiculos/vehicleUtils.js:110-121`). O mesmo vale para as despesas do Financeiro (`frontend/src/features/financeiro/financeUtils.js:42-57`) e para a manutenção (`frontend/src/features/veiculos/vehicleUtils.js:51-64`).
6. No domingo, o resumo da semana existe só como tela (`backend/src/controllers/weeklySummaryController.js:88-102`, lida por `frontend/src/features/resumo/ResumoPage.jsx:30`).

Ao todo há 54 pontos no código que chamam `notifyPartner` direto, espalhados por 18 arquivos de rota e 1 serviço (52 nas rotas, 2 em `habitNudgeService.js`). Vários são ruído: "categoria financeira atualizada", "avaliação removida", "reação removida".

## Resultado

- Conta, parcela e manutenção avisam na véspera, no dia e quando atrasam, e o aviso some quando qualquer um dos dois paga.
- O que o parceiro fez chega agrupado ("Maria: Academia, 2 despesas e 1 filme"), em vez de um aviso por ação. O que pede resposta rápida continua chegando sozinho: empurrão, humor, reação, tarefa posta na sua lista. Tarefa concluída fica fora do agrupado: dela só sai o aviso de bloco fechado, que já existe.
- O aviso de humor diz qual foi o humor.
- Filmes, perguntas do robô, itens "confira", placar do meio-dia, prévia de amanhã e resumo semanal passam a existir como avisos.
- Em dia parado, o app completa o dia com avisos leves que têm fato novo (parcial de meta, desafio, pulso do financeiro, marcos), até perto de 28 a 30, sem repetir cobrança.
- Os 54 pontos que hoje avisam o parceiro passam por uma porta só, que decide se a ação vira aviso imediato, entra no agrupado ou fica só no registro de atividades. (Desde `avisos-essenciais` eles já não enviam direto: passam pela fila como `E.direto`. Aqui essa passagem provisória é trocada pelos tipos de verdade.)

## Decisões já tomadas

- Volume: 30 a 40 por pessoa por dia é a estimativa; o piso é perto de 28 a 30, atingido só com tipos que têm fato novo.
- Todo aviso carrega um fato novo ou uma janela de tempo. Nada de frase vazia nem do mesmo item cobrado sem nada ter mudado.
- O humor do parceiro aparece no aviso.
- "O que o parceiro fez" é agrupado, para não virar um aviso por ação.
- Canal: push do app, por pessoa. Nada disso vai para o grupo de WhatsApp.
- Prioridade quando dois caem juntos: hora marcada, dinheiro vencendo, robô, parceiro, hábito e tarefa, resumo, lazer. Neste plano: P1 a P7, nessa ordem.
- Grupos de som de `costuras.md`: `atencao` e `casal` tocam; `conversa` e `sistema` chegam em silêncio.
- O tipo de hábito "vez alternada" sai do app (tarefa `sem-vez-alternada`); o catálogo não cria aviso para ele.
- A tela Resumo sai e o resumo vira aviso semanal; o resumo deixa de ler Doces (tarefa `enxugar-modulos`).
- Todo cálculo de dia usa o horário de São Paulo, por `backend/src/utils/dayKey.js`.
- Respostas do usuário sobre a Entrega 1 (17/12/2026) que mudam este plano:
  - Tarefa concluída não avisa uma a uma: sai um aviso só quando o bloco do dia (manhã, tarde ou noite) fecha. Esse aviso é o `E.bloco-fechado`, de `avisos-essenciais`. Este plano o mantém e não cria aviso de tarefa concluída, nem dentro do agrupado.
  - Tarefa criada para o par avisa na hora (`E.tarefa-para-voce`).
  - O convite acabou; todo compromisso é dos dois, menos o dito como de uma pessoa só (`Event.onlyFor`). Não há aviso de convite.
  - O aviso "foi?" não é da Entrega 1 nem deste plano: nasce completo em `habito-tarefa`.
  - Silêncio das 22h às 4h30; só hora marcada toca dentro dele. Fechamento do dia às 21h45.
  - A pergunta do robô vale 1 hora.
  - Mensagem que o robô não entendeu não ganha resposta em texto; logo, também não ganha aviso.

## Restrições e notas

- **Vencimento é "data sem hora" gravada à meia-noite do horário universal.** Está escrito no próprio código (`frontend/src/features/financeiro/financeUtils.js:40` e `frontend/src/lib/dateOnly.js:1-11`). Lida no horário de São Paulo, essa meia-noite vira 21h do dia anterior. O catálogo precisa de uma função única que leia o dia pelos dígitos da data, e não pelo relógio. Exceção: a próxima manutenção recorrente é gravada com hora cheia (`backend/src/controllers/vehicleMaintenanceController.js:142`).
- **"Conta" tem duas fontes.** Parcela de veículo (`VehiclePayment`, `status: 'pendente'`) e despesa do Financeiro ainda não paga (`FinanceEntry`, `type: 'despesa'`, `paidAmount` menor que `amount`, sem `wishType`), que é o mesmo critério da aba "Pagar contas" (`frontend/src/features/financeiro/FinancePagarContas.jsx:12-15`).
- **As despesas fixas do mês só nascem quando alguém abre o Financeiro.** A cópia mensal roda dentro de `ensureCurrentMonth` (`backend/src/controllers/financeMonthController.js:43-62`), chamada pelas telas. A fonte de contas precisa chamá-la antes de ler, senão no dia 1 não há conta para avisar.
- **Tarefa diária não guarda histórico.** A virada do dia apaga o "feito" e a hora (`backend/src/services/taskItemResetService.js:22-28`). Por isso o resumo da semana de hoje conta a menos: ele soma tarefas com `completedAt` na semana (`backend/src/controllers/weeklySummaryController.js:80-83`), e as diárias de segunda já foram zeradas na terça. O resumo semanal e o placar precisam de um registro diário gravado antes da virada.
- **A semana tem três começos no código.** Hábito: domingo (`backend/src/utils/dayKey.js:33-35`). Tarefa: segunda (`backend/src/services/taskItemResetService.js:7-10`). Resumo da tela: domingo (`weeklySummaryController.js:90`). Um resumo enviado no domingo à noite com semana começando no domingo cobriria um dia só; o aviso semanal usa segunda a domingo.
- **Sequência só é confirmada à 00:05.** `currentStreak` sobe na avaliação noturna (`backend/src/services/habitStreakService.js:101-118`, agendada em `backend/src/server.js:37-43`). Um marco avisado na hora do check-in é "sequência confirmada até ontem mais o dia de hoje".
- **Desafio conta dias seguidos, não dias de calendário.** Ele conclui quando a sequência alcança `challengeDays` (`habitStreakService.js:106-108`). O texto diz "15 de 30 dias seguidos".
- **Defeito encontrado na leitura, já com dono:** `dayKeyFromDate` existe em `backend/src/utils/dayKey.js:37-44` mas não é exportada (linha 54), e `habitStreakService.js:10` e `:84` a usam. Um hábito quinzenal sem desafio falha na avaliação noturna, e o erro é engolido (`:230-234`). A regra de "dia esperado" (`isDayExpected`, `:79-89`) também não é exportada. As duas são exportadas na Entrega 1 (`chat-inicio`, `fila-de-avisos` ou `avisos-essenciais`, quem chegar primeiro). A missão 1 daqui só confere que isso foi feito.
- **O registro de atividades não serve de fonte para o agrupado.** Marcar hábito, quitar reembolso, fechar mês e dar nota não gravam atividade (nenhuma chamada a `logActivity` em `habitCheckinController.js`, `reimbursementController.js`, `financeMonthController.js` e `watchlistRatingController.js`).
- **O aviso agrupado precisa guardar a lista de fatos dentro dele.** O campo é `NotificationJob.facts`, registrado em `costuras.md`. Ele serve também para a regra "mesmo fato com o mesmo valor não sai duas vezes".
- **Valores em dinheiro na tela bloqueada.** Quem ligou "esconder valores" (`backend/src/models/Settings.js:23`) recebe os avisos de dinheiro sem o valor.
- **Os rótulos das emoções só existem no frontend** (`frontend/src/constants/emotions.js`), no masculino ("Cansado"), junto com a categoria (positiva, neutra, difícil). O servidor só tem as chaves sem acento (`backend/src/models/EmotionEntry.js:3-7`). A conta do usuário não tem campo de gênero (`backend/src/models/User.js`).
- **Não há data de "visto" na watchlist**, só `updatedAt`, que muda com qualquer edição (`backend/src/models/WatchlistItem.js`). O aviso "viram ontem" é agendado no momento da troca de status, em vez de lido depois.
- **Botão "Feito" em conta.** Só funciona onde existir a ação correspondente. "Pagar parcela" nasce em `acoes-restantes`; "marcar despesa como paga" hoje vive dentro da rota (`financeEntryController.js:242-279`). Sem a ação, o toque abre o item.
- **Confirmado no plano de `avisos-essenciais`:** quando esta tarefa começa, `notifyPartner` já é uma passagem simples pela fila (tipo provisório `E.direto`), não um envio direto. As missões 13 e 14 trocam essa passagem pela porta única; no fim, `E.direto` deixa de existir.
- **Nomes confirmados no plano de `cerebro-do-robo`:** `BotPending` guarda `team`, `user`, `message`, `draft`, `missing`, `question`, `guess` e `expiresAt`; a pergunta vale 1 hora. A marca "confira" fica no `BotAction`. A fala do robô sem mensagem antes existe (`announce`).
- O roadmap fala em 33 tipos. Com as fontes de dia parado, este plano soma 46 tipos novos aos 12 de `avisos-essenciais`. A seção "Ordem de corte" diz o que sai primeiro se o prazo apertar.

## O catálogo que falta

Formato do código: letra da família, ponto, nome curto, como está em `costuras.md`. "Imediato" quer dizer: entra na fila na hora e sai na rodada seguinte do relógio (até 1 minuto).

### B — Hábitos (o que falta além de "na hora" e "sequência em risco")

| Código | Gatilho | Dado usado | Texto fixo de exemplo (título / segunda linha) | Grupo | Prio. | Cancelado quando | Campo que falta |
|---|---|---|---|---|---|---|---|
| `B.marco` | Check-in que completa o dia e leva a sequência a 3, 7, 14, 21, 30, 60, 100, 200 ou 365. Hábito "vezes por semana": domingo de manhã | `Habit.currentStreak` mais o dia de hoje completo (`isPeriodComplete`), `Habit.name` | "Leitura: 7 dias seguidos" / "Com o de hoje, uma semana inteira." | `sistema` | P5 | Check-in apagado antes do envio; hábito arquivado | Não |
| `B.recorde` | Sequência passa o recorde, se o recorde era 7 ou mais | `Habit.bestStreak`, `Habit.currentStreak` | "Academia: novo recorde, 16 dias" / "O anterior era 15." | `sistema` | P5 | Igual ao marco | Não |
| `B.parcial` | 12h e 17h, hábito com meta em quantidade esperado hoje e ainda não batido. Em dia parado: também 10h, 15h e 19h | Soma de `HabitCheckin.value` do dia da pessoa, `Habit.targetValue`, `Habit.unit` | "Água: 3 de 8 copos" / "Faltam 5 até o fim do dia." | `sistema` | P5 | Meta batida; número igual ao do último parcial enviado | Não |
| `B.parcial-semana` | Quarta e sexta, 12h, hábito "vezes por semana" | Dias completos desde domingo contra `Habit.frequency.timesPerWeek` | "Academia: 1 de 3 nesta semana" / "Restam 3 dias, até sábado." | `sistema` | P5 | Meta da semana batida; número não mudou | Não |
| `B.desafio` | Metade, faltam 7, faltam 3, último dia e concluído. Em dia parado: "N de M" uma vez por dia | `Habit.durationType`, `challengeDays`, `challengeCompletedAt`, `currentStreak` | "Meditação: 15 de 30 dias seguidos" / "Metade do desafio." | `sistema` | P5 | Hábito arquivado; desafio concluído | Não |
| `B.recuperacao` | Manhã seguinte à quebra de uma sequência de 3 ou mais, e a cada dia cumprido da recuperação | `Habit.recoveryChallenge` (`active`, `brokenStreakLength`, `daysCompleted`, `restoredAmount`) | "Academia parou em 12 dias" / "3 dias seguidos e a sequência volta para 9." | `sistema` | P5 | Recuperação encerrada | Não |

### C — Tarefas (o que falta além de abrir e fechar o período)

| Código | Gatilho | Dado usado | Texto fixo de exemplo | Grupo | Prio. | Cancelado quando | Campo que falta |
|---|---|---|---|---|---|---|---|
| `C.semanal-parada` | Quinta 18h; domingo 10h só se ainda houver pendente | `TaskItem` com `kind: 'semanal'`, `completed: false`, `belongsTo` | "3 tarefas da semana abertas" / "A semana fecha no domingo: Trocar lençol, Mercado e mais 1." | `atencao` | P5 | Todas concluídas ou apagadas | Não. A tarefa não tem dia nem prazo; "fecha no domingo" vem do zeramento de segunda |
| `C.mensal-parada` | Dia 25 às 18h; último dia do mês às 10h | `TaskItem` com `kind: 'mensal'`, `completed: false` | "2 tarefas do mês abertas" / "Faltam 6 dias: Limpar filtro, Conferir extrato." | `atencao` | P5 | Todas concluídas | Não |
| `C.unica-parada` | Tarefa única aberta completa 7, 14 e 30 dias | `TaskItem` com `kind: 'unica'`, `createdAt` | "Há 7 dias na lista" / "Levar o casaco na costureira." | `sistema` | P5 | Concluída ou apagada | Não |

### D — Dinheiro e veículo

| Código | Gatilho | Dado usado | Texto fixo de exemplo | Grupo | Prio. | Cancelado quando | Campo que falta |
|---|---|---|---|---|---|---|---|
| `D.conta-vespera` | 18h da véspera. Duas ou mais viram um aviso só | `VehiclePayment` (`status`, `dueDate`, `amount`, `description`) e `FinanceEntry` (`type`, `date`, `amount`, `paidAmount`, `wishType`, `description`) | "Amanhã vence: Parcela da moto" / "R$ 450,00." | `atencao` | P2 | Paga por qualquer um; apagada; data mudou (reagenda) | Não |
| `D.conta-hoje` | 9h do dia. Três ou mais viram um aviso só | Os mesmos | "Vence hoje: Internet" / "R$ 99,00." | `atencao` | P2 | Os mesmos | Não |
| `D.conta-atrasada` | 10h do dia seguinte e do quinto dia | Os mesmos, com data anterior a hoje | "Venceu ontem: Internet" / "R$ 99,00 ainda em aberto." | `atencao` | P2 | Os mesmos | Não |
| `D.contas-semana` | Segunda, 9h | Contas dos próximos 7 dias | "Esta semana: 3 contas" / "R$ 640,00; a primeira vence quarta." | `sistema` | P6 | Nenhuma conta na semana | Não |
| `D.contas-mes` | Dia 1, 9h, depois de garantir a cópia das fixas | `FinanceEntry.nature` (`fixa`, `a_decidir`), `recurringRootId`; `FinanceMonth.generatedSeries` | "Dezembro abriu com 6 contas fixas" / "R$ 1.840,00; a primeira vence dia 5." | `sistema` | P6 | Nenhuma fixa no mês | Não |
| `D.manutencao-data` | 15, 7 e 1 dia antes, no dia e 1 dia depois | `VehicleMaintenance` (`status`, `dueDate`, `title`), `Vehicle.name`, `Vehicle.archived` | "Twister: troca de óleo em 7 dias" / "Dia 24." | `sistema` antes; `atencao` no dia e vencida | P2 | Concluída; apagada; data mudou; veículo arquivado | Não |
| `D.manutencao-km` | Quando o odômetro muda e faltam 500 km ou menos (mesmo limite da tela) ou já passou | `VehicleMaintenance.dueOdometer`, `Vehicle.currentOdometer` | "Twister: faltam 300 km para a troca de óleo" / "Vence aos 30.500 km." | `sistema`; vencida `atencao` | P6; vencida P2 | Concluída; odômetro corrigido para trás | Não |
| `D.odometro` | 30 dias sem mudança de odômetro, havendo manutenção por km pendente | `Vehicle.odometerHistory[0].changedAt` ou `Vehicle.createdAt` | "Twister: km sem atualizar há 34 dias" / "2 manutenções dependem dele." | `sistema` | P6 | Odômetro atualizado | Não |
| `D.meta-marco` | Objetivo cruza 25, 50, 75 ou 100%; parcelamento: parcela nova paga | `FinanceGoal` (`currentAmount`, `targetAmount`, `paidInstallments`, `totalInstallments`, `status`, `archivedUntil`) | "Viagem: metade do caminho" / "R$ 2.500,00 de R$ 5.000,00." | `sistema` | P6 | Objetivo apagado ou arquivado; valor voltou abaixo do marco | Não |
| `D.reembolso-novo` | Reembolso criado, à mão ou pela divisão de uma despesa. Vai para quem deve | `Reimbursement` (`owedBy`, `owedTo`, `amount`, `description`) | "Você deve R$ 45,00 à Maria" / "Divisão de "Mercado"." | `casal` | P4 | Quitado ou apagado antes do envio | Não |
| `D.reembolso-quitado` | Reembolso quitado. Vai para quem não clicou | `Reimbursement.status`, `settledAt` | "Maria quitou R$ 45,00" / "Divisão de "Mercado"." | `casal` | P4 | Nenhum | Não |
| `D.reembolso-parado` | 7 e 30 dias em aberto. Vai para quem deve | `Reimbursement.createdAt`, `status: 'pendente'` | "Reembolso aberto há 7 dias" / "R$ 45,00 à Maria." | `sistema` | P6 | Quitado | Não |
| `D.acerto` | Sexta, 18h, se o saldo entre os dois não é zero e mudou desde o último envio | Soma de `Reimbursement.amount` pendentes, por direção | "Entre vocês: Maria te deve R$ 120,00" / "3 reembolsos em aberto." | `sistema` | P6 | Saldo zerado | Não |
| `D.mes-aberto` | Dias 3 e 10, 19h, se o mês anterior continua aberto | `FinanceMonth` (`status`, `month`, `year`) | "Novembro ainda está aberto" / "2 contas sem pagar." | `sistema` | P6 | Mês fechado por qualquer um | Não |
| `D.pulso` | 13h30 (horário flexível), em dia com lançamento novo desde o último pulso; ou segunda | Totais do mês (`computeMonthTotals`), contagem de `FinanceEntry.createdAt` de ontem | "Dezembro: R$ 2.340,00 gastos" / "62% do que entrou; ontem, 2 lançamentos." | `sistema` | P6 | Sem lançamento novo | Não. Com "esconder valores" ligado, sai só a porcentagem |

### E — Casal

| Código | Gatilho | Dado usado | Texto fixo de exemplo | Grupo | Prio. | Cancelado quando | Campo que falta |
|---|---|---|---|---|---|---|---|
| `E.parceiro-fez` | Ações do parceiro acumuladas, menos concluir tarefa (essa só avisa pelo bloco fechado). Dia cheio: janela de 30 minutos a partir da primeira, fecha antes com 5 ações, até 8 avisos por dia. Dia parado: um por ação, com 10 minutos entre eles | Lista de fatos guardada no aviso: quem, o quê e o nome do item (`Habit.name`, `FinanceEntry.description`, `Event.title`, `WatchlistItem.title`) | "Maria: Academia, 2 despesas e 1 filme" / "Na última meia hora." | `casal` | P4 | Ação desfeita antes do envio sai da lista; lista vazia cancela | Campo `facts` do `NotificationJob` |
| `E.empurrao` | Parceiro marcou hábito de casal ou espelhado e você ainda não. Colaborativo: parceiro concluiu uma etapa e faltam outras | `HabitCheckin` do parceiro no dia e ausência do seu; `Habit.subtasks` | "Maria já fez Leitura hoje" / "Falta você." | `casal` | P4 | Você marcou; check-in do parceiro apagado. Um por hábito por dia | Não |
| `E.os-dois` | A segunda pessoa completa um hábito de casal. Vai para quem fez primeiro | `HabitCheckin` dos dois no dia | "Vocês dois fizeram Leitura hoje" / "Os dois fios cruzados." | `casal` | P4 | Um dos check-ins apagado | Não |
| `E.humor` | Parceiro registra como está | `EmotionEntry` (`emotion`, os motivos, `period`, `user`; a nota escrita nunca entra) | Frase escrita pela IA, concordando o gênero pelo nome ("Maria está cansada" / "Motivo: trabalho"); reserva sem IA: "Humor da Maria nesta tarde" / "😴 Cansado · trabalho". Registro da faixa "de madrugada" não gera este aviso | `casal` | P4 | Registro apagado antes do envio. Emoção trocada: sai um novo no lugar, com a mesma etiqueta | **Sim:** rótulo e categoria das emoções no servidor; gênero na conta (pergunta 1) |
| `E.apoio` | Parceiro escreve "o que pode ajudar" no seu registro | `EmotionEntry.helpText`, `helpTextBy` | "Maria deixou uma ideia para o seu dia" / primeiros 80 caracteres do texto | `casal` | P4 | Texto apagado | Não |
| `E.reacao` | Parceiro reage ao seu check-in | `HabitCheckin.reactions` (`emoji`, `user`), `Habit.name` | "Maria reagiu 🔥 ao seu Academia" / "Hoje." | `casal` | P4 | Reação removida antes do envio; reação nova troca a anterior | Não |
| `E.tarefa-para-voce` | Parceiro põe tarefa na sua lista. Várias em 10 minutos viram um aviso | `TaskItem` com `createdBy` diferente de `belongsTo`; `title`, `period` | "Maria pôs na sua lista" / "Comprar ração, à tarde." | `casal` | P4 | Tarefa apagada antes do envio | Não |
| `E.apagou-da-sua-lista` | Parceiro apaga um item da sua lista | `TaskItem.belongsTo`, o título guardado antes de apagar | "Maria tirou uma tarefa da sua lista" / "Lavar louça." | `casal` | P4 | Nenhum | Não |

Fica como está, vindo de `avisos-essenciais`: `E.bloco-fechado` (o par fechou a manhã, a tarde ou a noite). Não existem mais: o aviso de tarefa concluída uma a uma, o "dia completo" (trocado pelo bloco fechado) e o aviso de convite (o convite saiu do app em `chat-inicio`).

### F — Lazer

| Código | Gatilho | Dado usado | Texto fixo de exemplo | Grupo | Prio. | Cancelado quando | Campo que falta |
|---|---|---|---|---|---|---|---|
| `F.sugestao` | Sexta e sábado, 19h. Em dia parado, qualquer dia às 19h. Só se não houver compromisso com hora depois das 18h | `WatchlistItem` com `status: 'quero_ver'`: `title`, `type`, `duration`, `createdAt` | "Hoje dá tempo: Duna 2" / "2h46, na lista desde outubro." | `sistema` | P7 | Item visto ou apagado. O mesmo item não volta em 30 dias | Não |
| `F.falta-nota` | 1 hora depois da nota do parceiro num item visto, se a sua não existe | `WatchlistRating` do parceiro, ausência da sua; `WatchlistItem.title` | "Falta a sua nota para Duna 2" / "Maria já deu a dela." | `sistema` | P7 | Você avaliou; item apagado | Não |
| `F.notas-dos-dois` | A segunda nota chega. Vai para quem avaliou primeiro | `WatchlistRating.hearts` dos dois | "Duna 2: você 4, Maria 5 corações" / "As duas notas estão lá." | `sistema` | P7 | Nota apagada | Não |
| `F.visto-sem-nota` | 20h do dia seguinte a marcar "visto", sem nenhuma nota | `WatchlistItem.status` | "Vocês viram Duna 2" / "Qual a sua nota?" | `sistema` | P7 | Alguém avaliou | Não há data de "visto"; o aviso é agendado na troca de status |
| `F.em-andamento` | Item "em andamento" sem mudança há 14 dias | `WatchlistItem.updatedAt` | "Dark está em andamento há 2 semanas" / "Continuar hoje?" | `sistema` | P7 | Status mudou | Dado impreciso: `updatedAt` muda com qualquer edição |

### G — Robô

| Código | Gatilho | Dado usado | Texto fixo de exemplo | Grupo | Prio. | Cancelado quando | Campo que falta |
|---|---|---|---|---|---|---|---|
| `G.pergunta` | O robô pergunta e a pessoa não está com o app aberto | `BotPending.question` e `expiresAt` | "O aniversário da Ana é todo ano?" / "Responda por aqui." | `conversa` | P3 | Respondida; vencida | Não |
| `G.pergunta-vencendo` | 30 minutos antes de a pergunta vencer (ela vale 1 hora) | `BotPending.expiresAt` e `guess` | "Em 30 min eu gravo o palpite" / "Aniversário da Ana, todo ano." | `conversa` | P3 | Respondida; pergunta sem palpite seguro não gera este aviso | Não |
| `G.confira` | O robô gravou o palpite de uma pergunta sem resposta | Item criado e a marca "confira" do `BotAction` | "Gravei "Aniversário da Ana" como todo ano" / "Confira." | `conversa` | P3 | Item conferido ou desfeito | Não |
| `G.confira-dia` | 20h, se o número de itens "confira" é maior que zero e mudou desde ontem | O contador que `getToday` devolve | "3 itens para conferir" / "Dentista, Ana e mais 1." | `conversa` | P3 | Contador zerado | Não |
| `G.como-esta` | Início de cada faixa do dia (8h30, 13h, 19h30), se a pessoa não registrou humor naquela faixa | Ausência de `EmotionEntry` com aquele `user`, `day` e `period` | "Como você está nesta tarde?" / "Um toque e pronto." | `conversa` | P5 | Humor registrado na faixa | Não. Tipo novo, fora da lista do roadmap (pergunta 3) |
| `G.resposta` | Resposta do robô com o app fechado. Só quando há resposta em texto: mensagem não entendida ou com erro fica só com o X na conversa e não gera aviso | `BotMessage` | "Marquei Dentista, quarta às 15h" / "Desfazer está na conversa." | `conversa` | P3 | Não se aplica | Quem cria é `cerebro-do-robo` ou `robo-no-grupo`; aqui só fica a definição do tipo |

### H — Resumos (o que falta além de manhã e fechamento)

| Código | Gatilho | Dado usado | Texto fixo de exemplo | Grupo | Prio. | Cancelado quando | Campo que falta |
|---|---|---|---|---|---|---|---|
| `H.placar` | 12h30 (horário flexível entre 11h30 e 13h30) | Diárias feitas e totais de cada um (`TaskItem`), hábitos esperados hoje e completos | "Meio do dia: você 4 de 9, Maria 6 de 10" / "Faltam Academia e 2 da tarde." | `sistema` | P6 | Nada planejado para hoje | Não |
| `H.previa` | 20h30 | Compromissos de amanhã (`Event` e a regra de repetição), contas de amanhã, hábitos esperados amanhã, tarefas da manhã | "Amanhã: Dentista às 9h e mais 1" / "5 tarefas de manhã; Internet vence." | `sistema` | P6 | Linha já dita por outro aviso hoje sai; sem linha, o aviso não sai | Não |
| `H.semanal` | Domingo, 19h, cobrindo segunda a domingo | Dias completos por hábito, sequências, saldo do mês, contagem de humor e tarefas feitas na semana | "Semana: 23 de 28 hábitos, 41 tarefas" / "Melhor dia: quarta." | `sistema` | P6 | Nenhum | **Sim:** registro diário do placar (não existe) |
| `H.casal-semana` | Quarta, 20h | Parcial da semana dos dois | "Até quarta: você 14, Maria 17" / "Pontos bordados na semana." | `sistema` | P6 | Sem dados na semana | **Sim:** registro diário do placar |

### Para onde vai cada envio direto de hoje

| O que o parceiro fez | Hoje | Passa a ser |
|---|---|---|
| Concluiu tarefa (da própria lista ou da sua) | Sem aviso, desde `acoes-do-robo` | Continua sem aviso por tarefa; o bloco fechado avisa (`E.bloco-fechado`) |
| Pôs tarefa na sua lista | Um aviso por tarefa | `E.tarefa-para-voce`, na hora |
| Marcou hábito individual | Sem aviso | Entra no agrupado |
| Marcou hábito de casal | Empurrão na hora | `E.empurrao`; se você já fez, `E.os-dois` |
| Lançou despesa ou receita; marcou conta paga; pagou parcela; concluiu manutenção | Um aviso por ação | Entra no agrupado. Pagar também cancela os avisos da conta para os dois |
| Criou, mudou ou apagou compromisso (pela tela ou pelo robô) | Um aviso por ação | Entra no agrupado, uma vez só. Compromisso só de quem criou (`onlyFor`) não entra |
| Pôs item na watchlist; marcou visto; deu nota | Um aviso por ação | Entra no agrupado; a nota também agenda `F.falta-nota` |
| Criou objetivo; fechou ou reabriu o mês; importou planilha | Um aviso por ação | Entra no agrupado, uma linha |
| Criou hábito | Um aviso | Entra no agrupado |
| Editou ou removeu categoria; atualizou ou arquivou hábito; removeu avaliação; removeu reação; removeu check-in; usou congelador; cadastrou veículo; mudou ou removeu registro de humor | Um aviso por ação | Só no registro de atividades, sem aviso |
| Pedidos de atualização (4 envios) | Um aviso por ação | Somem com o módulo (tarefa `enxugar-modulos`) |

### A regra do dia parado

"Dia parado" é o dia em que a conta de avisos prevista fica abaixo do piso do nível da pessoa.

1. **Conta da manhã.** Às 6h45, para cada pessoa, o planejador conta os avisos de hora certa já na fila para hoje (compromissos, hábitos, períodos de tarefa, contas, resumos) e soma uma previsão dos avisos que dependem de alguém agir (parceiro, humor, robô): a média dos últimos 7 dias dessa pessoa ou, sem histórico, 6.
2. **Acima do teto (40):** corta de baixo para cima na prioridade. Primeiro lazer, depois o rodízio lento, depois os parciais extras; por fim alarga a janela do agrupado.
3. **Abaixo do piso (28):** liga as fontes leves nesta ordem, parando ao chegar no piso, e só as que têm fato hoje:
   1. desagrupar o "parceiro fez" (um aviso por ação, 10 minutos entre eles);
   2. fatos do dia: `B.desafio` em "N de M", `B.parcial-semana`, `D.pulso`, `F.sugestao`, `G.como-esta`;
   3. rodízio lento, um fato por vez: `D.meta-marco` como parcial, `D.manutencao-data`, `D.reembolso-parado`, `C.unica-parada`, `D.odometro`, `F.em-andamento`, `H.casal-semana`;
   4. pontos extras de `B.parcial` (10h, 15h, 19h), cada um só se o número mudou.
4. **Reconta ao meio-dia e às 17h** com o que já aconteceu, e repete os passos 2 e 3 para o resto do dia.
5. **Espalha.** Cada aviso leve vai para o maior intervalo sem aviso entre o fim do silêncio e o começo dele, respeitando a distância mínima da fila.
6. **O que nunca faz:** cobrar o mesmo item sem que nada tenha mudado; mandar o mesmo fato com o mesmo valor duas vezes no dia; mandar um fato do rodízio lento com o mesmo valor em menos de 7 dias; criar aviso sem dado do banco. Se os fatos acabarem antes do piso, o dia fica abaixo do piso e isso é registrado (ver pergunta 4).

### A conta de um dia

Casal de exemplo, para mostrar a conta; não são dados reais. A pessoa tem 9 tarefas diárias em três períodos e 4 hábitos: Meditação (desafio de 30 dias, 7h30), Academia (segunda, quarta e sexta, 18h), Leitura de casal (21h30) e Água (8 copos). As linhas de `avisos-essenciais` são estimativa a partir do plano daquela tarefa, já com as respostas do usuário: os compromissos chegam para os dois, existe o aviso na hora e não existe o "foi?" (que entra na conta quando `habito-tarefa` o criar).

| Fonte | Dia cheio (quarta, 2 compromissos com hora, 1 conta hoje, 1 amanhã) | Dia parado (domingo, sem compromisso nem conta, 4 tarefas em 2 períodos) |
|---|---|---|
| Resumo da manhã e fechamento (essenciais) | 2 | 2 |
| Compromissos: 1h antes, 15 min antes, na hora, véspera, contagem (essenciais) | 8 | 1 |
| Tarefas: abre e fecha período (essenciais) | 6 | 4 |
| Hábito na hora e sequência em risco (essenciais) | 4 | 3 |
| Bloco de tarefas fechado pelo par (essenciais) | 2 | 1 |
| **Subtotal de `avisos-essenciais`** | **22** | **11** |
| B: parcial, parcial da semana, marco, desafio | 2 | 5 |
| C: semanal parada (domingo) | 0 | 1 |
| D: contas | 2 | 0 |
| D: pulso e rodízio lento | 0 | 2 |
| E: parceiro fez, sem as tarefas | 3 (agrupado) | 2 (um por ação) |
| E: humor, empurrão, reação | 4 | 3 |
| F: sugestão de filme | 0 (cortado pelo teto) | 1 |
| G: pergunta, "confira", como você está | 3 | 3 |
| H: placar, prévia, semanal | 2 | 3 |
| **Total** | **38** | **31** |

O dia parado fica entre 28 e 33 conforme o parceiro age e a pessoa bebe água (os parciais só saem quando o número muda). Um casal com pouco cadastrado (sem meta em quantidade, sem desafio, sem objetivo financeiro, watchlist vazia) fica perto de 16 a 20 num dia parado; a regra não inventa aviso para fechar a diferença.

### Ordem de corte

Se o prazo apertar, saem nesta ordem, sem quebrar o resto: `F.em-andamento`, `D.odometro`, `C.unica-parada`, `D.acerto`, `H.casal-semana`, `B.recuperacao`, `D.contas-mes`, `F.notas-dos-dois`. As famílias pedidas no roadmap (contas, manutenção, meta, reembolso, mês aberto, parceiro agrupado, empurrão, humor, reação, sugestão, falta nota, pergunta, "confira", placar, semanal) não entram no corte.

## Perguntas em aberto

**Respostas do usuário na segunda rodada (17/12/2026).** Onde o texto deste plano disser outra coisa, vale o que está aqui.

- 1: **(c) a IA concorda o gênero pelo nome** (antes b). O fato vem do banco; a IA só escreve a frase; se falhar, sai a frase neutra. Já no plano: Missão 15.
- 2: **(b) o aviso mostra a emoção e o motivo** (antes a, só emoção e intensidade). A nota escrita não aparece.
- 3: (a) pergunta de humor em aviso nas três faixas. 4: (a) abaixo do piso, manda menos e registra. 5: (a) resumo da semana na conversa. Já eram os valores do plano.
- A pergunta de humor "de madrugada" (ver `emocoes-popup`) **não gera aviso nenhum**, nem o aviso de humor ao par.
- Contagem regressiva: **10, 5, 3 e 1 dia**.

1. **Como o aviso fala do humor, se a conta não guarda gênero?**
   - (a) Criar o campo "como tratar" (ele ou ela) na conta, preenchido em Configurações. Custo: um campo e uma linha de tela; as frases ficam naturais ("Maria está cansada").
   - (b) Frase neutra, sem concordância: "Humor da Maria nesta tarde: 😴 Cansado". Custo: nenhum; soa menos natural.
   - (c) Deixar a IA concordar pelo nome. Custo: nenhum; pode errar, e contraria "o fato vem do banco".
   - Recomendação: (a). **Valor provisório: (b).**
2. **O que do registro de humor aparece no aviso, que pode ser lido na tela bloqueada?**
   - (a) Só a emoção e a intensidade. Custo: nenhum.
   - (b) Emoção e motivo (trabalho, família, namorado...). Custo: nenhum; o motivo "namorado" na tela bloqueada pode constranger.
   - (c) Emoção, motivo e a nota escrita. Custo: nenhum; expõe texto livre.
   - Recomendação: (a). **Valor provisório: (a).**
3. **A pergunta de humor por faixa do dia vira aviso ("Como você está nesta tarde?"), até 3 por dia?** Ela não está na lista do roadmap, mas alimenta o aviso de humor do parceiro.
   - (a) Sim, nas três faixas. Custo: uma missão.
   - (b) Só à noite. Custo: o mesmo; menos avisos em dia parado.
   - (c) Não; fica só o popup ao abrir o app. Custo: nenhum; o dia parado perde até 3 avisos.
   - Recomendação: (a). **Valor provisório: (a).**
4. **Quando os fatos acabam antes do piso, o que o app faz?**
   - (a) Fica abaixo do piso e registra o dia. Custo: nenhum; em casal com pouco cadastrado o piso não é atingido.
   - (b) Desagrupa mais: cada linha do resumo da manhã e da prévia vira um aviso. Custo: uma missão; mais avisos com os mesmos fatos, cada um dito uma vez.
   - (c) Completa com frases da IA sem fato. Custo: baixo; contraria a decisão já tomada.
   - Recomendação: (a), com (b) como passo seguinte se os números reais mostrarem falta. **Valor provisório: (a).**
5. **Onde a pessoa lê o resumo da semana inteiro, já que a tela Resumo sai?**
   - (a) Como mensagem do robô na conversa; o aviso abre a conversa. Custo: pequeno; a conversa já aceita fala iniciada pelo robô (`announce`, de `cerebro-do-robo`).
   - (b) Só no aviso, em texto expandido. Custo: nenhum; cabe pouco.
   - (c) Manter uma página simples de resumo. Custo: contraria "a tela sai".
   - Recomendação: (a). **Valor provisório: (a)**, agora que `announce` existe (antes era (b), por não se saber se a conversa aceitaria).

## Onde cada coisa mora

| Capacidade | O que fazer |
|---|---|
| Agendar, cancelar e enviar avisos | **Reaproveitar** `services/notify/queue` e `services/notify/deliver` (Entrega 1) |
| Definição de cada tipo | **Estender** `services/notify/catalog` com as famílias B (resto), C (resto), D, E, F, G e H |
| Fatos e assinatura do fato dentro do aviso | **Estender** `NotificationJob` com o campo `facts` (nome de `costuras.md`) |
| Ler o banco e propor avisos, por família | **Novo** `services/notify/sources/` (está em `costuras.md`) |
| Conta do dia, piso, teto e dia parado | **Novo** `services/notify/planner` (está em `costuras.md`) |
| Porta única do "parceiro fez" | **Extrair** os pontos que chamam `notifyPartner` para `services/notify/partnerActivity` (está em `costuras.md`). `backend/src/services/notificationService.js` e `habitNudgeService.js` deixam de agendar o `E.direto`, que some |
| Dia de São Paulo, soma de dias, dia da semana | **Reaproveitar** `backend/src/utils/dayKey.js`, com `dayKeyFromDate` já exportada na Entrega 1 |
| Dia de uma data sem hora | **Novo** utilitário pequeno ao lado de `dayKey.js`, espelho de `frontend/src/lib/dateOnly.js` |
| Hábito completo no dia; quem é o alvo | **Reaproveitar** `isPeriodComplete` e `resolveTargetUsersAndCompletion` (`backend/src/services/habitStreakService.js:15-38` e `:56-77`) |
| Hábito esperado no dia | **Reaproveitar** `isDayExpected`, já exportada na Entrega 1 |
| Quem recebe um compromisso; próximas datas em dia de São Paulo; resumo da manhã em linhas | **Reaproveitar** as funções de `avisos-essenciais` (inclui `buildMorningSummary`, que aqui ganha a linha de contas) |
| Hoje de uma pessoa (compromissos, hábitos, tarefas, "confira") | **Reaproveitar** `getToday`, de `chat-inicio`, no placar e na prévia |
| Ocorrências de compromisso num intervalo | **Reaproveitar** `getOccurrencesInRange` de `backend/src/utils/recurrence.js` |
| Mês corrente com as fixas copiadas; totais do mês | **Reaproveitar** `ensureCurrentMonth` (`financeMonthController.js:43-62`) e `computeMonthTotals` (`financeEntryController.js:342-359`). Moram em arquivos de rota; extrair só se atrapalhar |
| Contas da semana do resumo (hábitos, finanças, tarefas, humor) | **Extrair** as quatro funções privadas de `weeklySummaryController.js:12-86` para um serviço, usado pela rota enquanto a tela existir e pelo aviso semanal |
| Rótulo e categoria das emoções | **Extrair** para constantes do servidor, espelhando `frontend/src/constants/emotions.js` |
| Placar diário por pessoa | **Novo** registro pequeno, `DailyScore` (está em `costuras.md`), gravado antes do zeramento em `taskItemResetService.js` |
| Limite de 500 km e 15 dias da manutenção | **Reaproveitar** os valores de `frontend/src/features/veiculos/vehicleUtils.js:63-64`, copiados para o servidor |

## Plano de testes

Backend, com `npm test` (jest) em `calendario-web/backend`. Os testes usam banco em memória (`tests/helpers/db.js`), não o de produção.

| UC | Caso | Onde | Missão |
|---|---|---|---|
| UC1 | Hábito quinzenal sem desafio é avaliado sem erro e "dia esperado" responde certo (o teste já existe desde a Entrega 1; aqui só precisa estar passando) | `tests/unit/services/habitStreakService.test.js` | 1 |
| UC2 | Conta com data à meia-noite universal é "hoje" no dia certo em São Paulo, inclusive entre 21h e meia-noite | `tests/unit/utils/` | 2 |
| UC3 | O mesmo fato com o mesmo valor não gera segundo aviso no dia; valor novo gera | `tests/integration/services/notify/` | 3 |
| UC4 | Todo tipo do catálogo tem família, grupo de som válido, prioridade e texto fixo | `tests/unit/services/notify/` | 4 |
| UC5 | Parcela e despesa geram véspera, hoje e atrasada; duas na véspera viram um aviso; pagar por qualquer um cancela; mudar a data reagenda | `tests/integration/services/notify/` | 5, 6 |
| UC6 | Manutenção por data nos dias certos; por km só quando o odômetro muda e dentro de 500 km | `tests/integration/services/notify/` | 7 |
| UC7 | Meta avisa ao cruzar 25, 50, 75 e 100% uma vez só; reembolso novo vai para quem deve; quitado vai para o outro | `tests/integration/services/notify/` | 8 |
| UC8 | Mês anterior aberto avisa nos dias 3 e 10 e some ao fechar; pulso sem valores para quem esconde valores | `tests/integration/services/notify/` | 9, 10 |
| UC9 | A porta única classifica cada ação: imediata, agrupada ou só registro; ação do robô entra uma vez; concluir tarefa não gera aviso nem entra no agrupado; compromisso só de quem criou não entra | `tests/unit/services/notify/` | 11 |
| UC10 | Cinco ações em 30 minutos viram um aviso; a sexta abre outro; ação desfeita sai da lista; lista vazia cancela | `tests/integration/services/notify/` | 12 |
| UC11 | Nenhuma rota agenda mais o `E.direto`; cada rota entrega o fato à porta única; o `E.bloco-fechado` continua saindo como antes | `tests/integration/controllers/` | 13, 14 |
| UC12 | Aviso de humor traz a emoção; trocar a emoção troca o aviso; apagar cancela; empurrão some se a pessoa marca antes | `tests/integration/services/notify/` | 15, 16 |
| UC13 | Marco sai nos números certos e uma vez; parcial só quando o número muda; desafio conta dias seguidos | `tests/integration/services/notify/` | 17, 18 |
| UC14 | Tarefa semanal parada sai quinta e só repete no domingo se ainda houver pendente | `tests/integration/services/notify/` | 19 |
| UC15 | Sugestão de filme não repete o item em 30 dias e não sai com compromisso à noite; "falta a sua nota" some quando a pessoa avalia | `tests/integration/services/notify/` | 20 |
| UC16 | Pergunta pendente cancela ao ser respondida; "como você está" não sai se já há registro na faixa | `tests/integration/services/notify/` | 21 |
| UC17 | O placar diário é gravado antes do zeramento e guarda feitas e totais por pessoa | `tests/integration/services/` | 22 |
| UC18 | Prévia de amanhã tira a linha já avisada hoje e não sai sem linha; resumo semanal cobre segunda a domingo | `tests/integration/services/notify/` | 23, 24 |
| UC19 | Dia abaixo do piso liga as fontes leves na ordem e para no piso; dia acima do teto corta de baixo; nunca repete fato | `tests/unit/services/notify/` | 25 |
| UC20 | Uma rodada do relógio às 9h com conta vencendo hoje gera um aviso só por pessoa | `tests/integration/services/notify/` | 26 |

## Missões

- [x] Missão 1: Backend — conferir que a Entrega 1 exportou a leitura de "dia de uma data" e a regra de "hábito esperado no dia" e que o hábito quinzenal é avaliado sem erro; corrigir só se faltar — verify: test (UC1)
- [x] Missão 2: Backend — função única para ler o dia de um vencimento gravado sem hora, no horário de São Paulo — verify: test (UC2)
- [x] Missão 3: Backend — o aviso da fila guarda seus fatos e a assinatura do fato; mesmo fato com o mesmo valor não sai duas vezes — verify: test (UC3)
- [x] Missão 4: Backend — definir no catálogo os tipos novos das famílias B, C, D, E, F, G e H, cada um com grupo de som, prioridade e três variações de texto fixo — verify: test (UC4)
- [x] Missão 5: Backend — fonte de contas: véspera, hoje e atrasada, lendo parcela de veículo e despesa do Financeiro, com agrupamento — verify: test (UC5)
- [x] Missão 6: Backend — pagar, apagar ou mudar a data de uma conta cancela ou reagenda os avisos dela para os dois — verify: test (UC5)
- [x] Missão 7: Backend — fonte de veículo: manutenção por data, manutenção por km quando o odômetro muda, e odômetro parado — verify: test (UC6)
- [x] Missão 8: Backend — fonte de metas e reembolsos: marco de objetivo, reembolso novo, quitado, parado e acerto da semana — verify: test (UC7)
- [x] Missão 9: Backend — fonte do mês: mês anterior aberto, contas fixas do mês novo e contas da semana — verify: test (UC8)
- [x] Missão 10: Backend — pulso do financeiro, sem valores para quem esconde valores — verify: test (UC8)
- [x] Missão 11: Backend — porta única do "parceiro fez": recebe o fato e decide entre imediato, agrupado ou só registro — verify: test (UC9)
- [x] Missão 12: Backend — aviso agrupado do parceiro: janela, limite por dia e atualização do aviso ainda não enviado — verify: test (UC10)
- [x] Missão 13: Backend — rotas de hábito, tarefa e humor passam a entregar o fato à porta única, no lugar da passagem provisória `E.direto` — verify: test (UC11)
- [x] Missão 14: Backend — rotas de financeiro, veículo, watchlist e compromisso passam pela porta única; o tipo provisório `E.direto` é apagado — verify: test (UC11)
- [x] Missão 15: Backend — aviso de humor do parceiro com a emoção e o motivo (sem a nota escrita), a frase concordando o gênero pelo nome via `texto-por-ia` e a frase neutra como reserva; troca quando a emoção muda e cancela quando o registro é apagado; registro da faixa "de madrugada" não gera aviso; aviso de sugestão de apoio — verify: test (UC12)
- [x] Missão 16: Backend — empurrão, "vocês dois fizeram", reação, tarefa posta na sua lista e tarefa apagada da sua lista, com cancelamento; o bloco fechado de `avisos-essenciais` fica como está — verify: test (UC12)
- [x] Missão 17: Backend — marco de sequência, recorde, desafio e recuperação — verify: test (UC13)
- [x] Missão 18: Backend — parcial de meta em quantidade e parcial da semana, só quando o número muda — verify: test (UC13)
- [x] Missão 19: Backend — tarefas semanal, mensal e única paradas — verify: test (UC14)
- [x] Missão 20: Backend — lazer: sugestão de filme, falta a sua nota, notas dos dois, visto sem nota e série parada — verify: test (UC15)
- [x] Missão 21: Backend — robô: pergunta pendente, pergunta vencendo, "confira", contador do dia e pergunta de humor por faixa — verify: test (UC16)
- [x] Missão 22: Backend — registro diário do placar por pessoa, gravado antes de as tarefas diárias serem zeradas — verify: test (UC17)
- [x] Missão 23: Backend — placar do meio-dia e prévia de amanhã, sem repetir linha já avisada — verify: test (UC18)
- [x] Missão 24: Backend — resumo semanal e parcial do casal, de segunda a domingo, a partir das contas extraídas do resumo atual — verify: test (UC18)
- [x] Missão 25: Backend — planejador do dia: conta da manhã, piso e teto, regra do dia parado e recontagem ao meio-dia e às 17h — verify: test (UC19)
- [x] Missão 26: Backend — ligar as fontes de hora certa ao relógio de minuto e as fontes de reação às ações — verify: test (UC20)

## Notas da execução

- Missão 1: nada a corrigir. `dayKeyFromDate` e `isDayExpected` já são exportadas, e o teste do quinzenal passa.
- Missão 2: `src/utils/dateOnly.js` (`dateOnlyKey`). Meia-noite universal exata é lida pelos dígitos; qualquer outra hora (a manutenção recorrente) é lida no horário de São Paulo. Uma função só, sem parâmetro de exceção.
- Missão 3: `NotificationJob.facts` e `factKey`. O tipo devolve `facts` junto do texto em `build`; a rodada cancela com motivo `same-fact` se o mesmo tipo com os mesmos fatos já saiu para a pessoa naquele dia de São Paulo. Tipo de rodízio lento declara `factRepeatDays` (7). `schedule` também aceita `facts` (o agrupado do parceiro guarda a lista ali).

- MissÃµes 5 e 6: os tipos de dinheiro moram em `services/notify/sources/` (`bills.js`), registrados no catalog pelo `types/index.js`. Cada aviso de conta relÃª a conta na hora de enviar: paga (por qualquer um), apagada ou com a data mudada, Ã© cancelado. VÃ©spera agrupa com 2 ou mais no mesmo vencimento; hoje, com 3 ou mais; abaixo disso, um aviso por conta. Atrasada sai um por conta (dia seguinte e quinto dia). O "Paguei" no aviso sÃ³ existe na parcela (`payVehiclePayment`); na despesa, o botÃ£o abre o item.
- **DiferenÃ§a do plano:** a cÃ³pia das fixas do mÃªs (`ensureCurrentMonth`) nÃ£o Ã© chamada a cada leitura de contas, porque o replanejamento de qualquer aÃ§Ã£o criaria o mÃªs do Financeiro como efeito colateral. O relÃ³gio garante o mÃªs de cada casal antes de planejar o dia (`clock.js`, `planTheDay`), Ã s 00:10 e no boot.
- As rotas de parcela (criar, mudar, apagar) e de lanÃ§amento (mudar, marcar pago, apagar) passam a avisar a fila (`announceItemChanged`), para uma conta nova ou com data nova ser planejada no mesmo dia.

- MissÃ£o 7: `sources/vehicle.js`. A manutenÃ§Ã£o por km Ã© planejada quando o odÃ´metro muda (a rota do veÃ­culo passa a avisar a fila), uma vez por valor de odÃ´metro. Um aviso pode trocar o grupo de som e a prioridade do tipo (`schedule` aceita `soundGroup` e `priority`): a manutenÃ§Ã£o que vence hoje toca, a de 7 dias antes chega em silÃªncio. As rotas de manutenÃ§Ã£o tambÃ©m avisam a fila. O `D.odometro` Ã© do rodÃ­zio lento: declara `light: 'slow'` e `lightPlan` (sem hora), que sÃ³ o planejador chama.

- MissÃ£o 8: `sources/goals.js`. O marco do objetivo Ã© planejado no dia em que o objetivo muda (a rota de objetivo avisa a fila), com chave sem dia: cada marco sai uma vez na vida do objetivo. Avisos de reaÃ§Ã£o (marco, reembolso novo, quitado) saem 2 minutos depois do fato, nunca antes das 8h. **Campo novo:** `Reimbursement.settledBy` (quem quitou), para o quitado ir ao outro; reembolsos quitados antes disso nÃ£o tÃªm o campo e nÃ£o geram aviso. A rota de reembolso deixou de chamar `notifyPartner` ao criar e ao quitar (os tipos novos substituem). `D.reembolso-parado` segue a tabela (7 e 30 dias, Ã s 18h), nÃ£o o rodÃ­zio lento. `D.acerto` usa `factRepeatDays: 90` para o mesmo saldo nÃ£o voltar.

- MissÃµes 9 e 10: `sources/month.js`. `D.contas-mes` lÃª as fixas (`nature` fixa ou a decidir) com vencimento no mÃªs; nÃ£o usa `generatedSeries`, porque a cÃ³pia jÃ¡ foi feita pelo relÃ³gio antes. O pulso Ã© tipo de horÃ¡rio fixo (nÃ£o sÃ³ de dia parado): sai Ã s 13h30 se houve lanÃ§amento ontem, ou na segunda; "desde o Ãºltimo pulso" ficou como "desde ontem". Os totais vÃªm de `computeMonthTotals`, que fica na rota.

- MissÃµes 11 e 12: `services/notify/partnerActivity.js` (`partnerDid`, `classify`, `withdraw`) e os tipos da famÃ­lia E em `sources/couple.js`. A tabela `KINDS` diz para onde vai cada fato; o que nÃ£o estÃ¡ nela fica sÃ³ no registro de atividades. O agrupado guarda a lista em `facts` e, na hora de enviar, tira os fatos cujo item nÃ£o existe mais (aÃ§Ã£o desfeita); `withdraw` tira na hora (pagamento desfeito). A mesma aÃ§Ã£o com o mesmo item entra uma vez (app e robÃ´). **Registro novo:** `NotifyDayPlan` (pessoa, dia, previsÃ£o, `ungroup`, o que foi ligado ou cortado, `belowFloor`), onde o planejador grava a decisÃ£o do dia; o agrupado lÃª dali se o dia estÃ¡ parado. NÃ£o estava em `costuras.md`; acrescentado lÃ¡.
- Os rÃ³tulos e categorias das emoÃ§Ãµes foram copiados para `src/constants/emotions.js` (espelho do frontend, com os motivos).

- Missões 17 a 20 (`sources/habits.js`, `sources/tasks.js`, `sources/leisure.js`):
  - O marco de hábito "vezes por semana" no domingo de manhã não foi feito: o marco sai pelo check-in que completa o dia. Fica para a próxima passada.
  - `C.unica-parada` (7, 14 e 30 dias) e `D.reembolso-parado` são de horário fixo (18h), não do rodízio lento do planejador.
  - `B.parcial` não marca o ponto (12h, 17h ou extra) que fica a até 1h do lembrete do próprio hábito: o lembrete na hora já cobre, e os dois têm a mesma prioridade.
  - `F.visto-sem-nota`: o item não guarda a data de "visto", então o aviso é agendado na rota que troca o status (`watchedNow`), para as 20h do dia seguinte. A criação de nota chama `announceItemChanged`, que replaneja `F.falta-nota` e `F.notas-dos-dois`.

- Missões 13 a 16 (troca dos 54 pontos de aviso):
  - Todos os `notifyPartner` viraram `partnerDid` ou saíram; `services/notificationService.js` e o tipo `E.direto` foram apagados. O sino antigo (`Notification`) não recebe mais avisos do par.
  - As guardas `isBot` em volta dos avisos saíram: a ação do robô entra uma vez no agrupado, como as outras.
  - As rotas avisam o par depois de responder; os testes de rota esperam o fato com espera curta (`tests/helpers/waitFor.js`).
  - `E.humor` sai com a frase neutra ("Humor da {nome} nesta tarde"). A concordância de gênero pelo nome fica para quando `texto-por-ia` existir.
  - `habitNudgeService`: o empurrão vira `E.empurrao` ou `E.os-dois`; o check-in de hábito individual entra no agrupado, e o de rotina não (a rotina avisa uma vez).

- Missão 21 (`sources/bot.js`):
  - Não há sinal de "app aberto". `G.pergunta` sai 2 minutos depois da pergunta: se a pessoa responde no app antes, a pergunta fecha e o aviso some. O botão "Responder" do aviso repassa o texto a `receive`, ligado à pergunta.
  - O agendamento fica em `openPending` (vale também para a pergunta de `attendance`) e em `executeAction` com `needsReview` (vale para o palpite gravado e para a ação marcada "confira").
  - `G.confira-dia` vai para os dois do casal (o contador de `getToday` é do casal). Só é planejado se há item para conferir; um "confira" novo antes das 20h agenda o do dia. Não sai se o número é o mesmo do último aviso.
  - `G.como-esta` é fonte leve (fatos do dia), como diz o planejador: só entra quando o planejador (Missão 25) chamar.
  - `G.confira` diz só o nome do item ("Gravei "Dentista"" / "Confira."); o detalhe "como todo ano" fica para `texto-por-ia`.
  - Os avisos de lazer e o contador do robô vão para todas as pessoas do casal, como `planDayForAll`.

- Parada em ponto limpo depois da Missão 21 (18/12/2026). Faltam: Missão 22 (`DailyScore` gravado antes da virada em `taskItemResetService`), 23 (`H.placar` 12h30 e `H.previa` 20h30), 24 (`H.semanal` e `H.casal-semana`, com as contas extraídas de `weeklySummaryController.js`), 25 (planejador: conta das 6h45, piso 28, teto 40, níveis ungroup/facts/slow/extra, recontagem às 12h e 17h, `NotifyDayPlan`) e 26 (relógio). A Missão 4 (teste do catálogo) fica para o fim; as três variações de texto por tipo ficam para `texto-por-ia`.
- Missão 22: `models/DailyScore.js` e `services/dailyScore.js` (`scoreFor`, `recordScoresBeforeReset`). A virada grava o placar de ontem de quem ainda tem diária por zerar (e de quem não tem diária, pelos hábitos), antes de zerar; rodar de novo não troca por zeros. Rotina conta como hábito. Tarefa de rotina fica fora das diárias.
- Missão 23: `sources/scores.js`. `H.placar` (12h30, vale até 13h30) soma tarefas diárias e hábitos (rotina conta como hábito) de cada um e diz o que falta. `H.previa` (20h30, vale até 21h40) monta compromissos, tarefas da manhã, hábitos e contas de amanhã; tira o compromisso cuja `A.vespera` saiu hoje e a conta cuja `D.conta-vespera` saiu hoje (a agrupada tira todas). `eventsOfDay` passou a ser exportada de `summaries.js`.
- Missão 24: as quatro contas da tela Resumo foram para `services/weeklySummary.js` (a rota usa de lá). `sources/weekly.js`: `weekScore` soma o placar gravado de segunda até ontem, o dia de hoje contado na hora e as tarefas não diárias concluídas na semana. `H.semanal` (domingo 19h) e `H.casal-semana` (quarta 20h, pontos = tarefas + hábitos). O resumo inteiro do casal vai para a conversa por `announce` (`postWeeklyToConversation`, uma vez por semana; sem valores se alguém esconde valores); quem chama é o relógio (Missão 26). `H.casal-semana` ficou de horário fixo, como na tabela, e não no rodízio lento.
- Missão 25: `planner.js` (`countDay`, `balanceDay`, `balanceDayForAll`; `FLOOR` 28, `CEILING` 40). A conta soma os avisos do dia na fila (pendentes que ainda valem, enviados e respondidos) e a média de avisos de reação dos 7 dias antes (família E menos o bloco fechado, pergunta, "confira", resposta, marcos, recorde, reembolso novo e quitado, falta nota, notas dos dois); sem aviso nenhum nesses dias, 6. Na recontagem a previsão de reação cai na proporção do que falta até as 22h. Desagrupar o parceiro conta como 2 avisos a mais (estimativa). Rodízio lento: um item por tipo por dia, e não o item que saiu há menos de `factRepeatDays`. Acima do teto corta lazer, lento e parciais extras (motivo `ceiling`); se ainda passar, o agrupado do parceiro usa janela de 1 hora (`cut` com `E.parceiro-fez`). Aviso leve sem hora vai para o meio do maior intervalo entre 8h e 21h30. `stillPlannable` passou a ser exportada da fila.
- Missão 26: despertadores novos em `clock.js`: `contar-o-dia` (6h45), `recontar-o-dia` (12h e 17h) e `resumo-da-semana` (domingo 19h, a fala na conversa). Na subida, depois das 6h45, a conta do dia roda de novo (`countTheDayIfLate`). O placar entra pela virada das 00:05 e os tipos de horário fixo (placar, prévia, semanal, parcial do casal) pelo `planejar-o-dia`. As fontes de reação já estavam ligadas às rotas desde as Missões 5 a 21. Prova em `tests/integration/services/notify/clockWiring.test.js`: conta que vence hoje dá um aviso só por pessoa às 9h; a receita lançada pela Maria pela rota chega ao Victor pela rodada do relógio, agrupada 30 minutos depois (sem o planejador) e um por ação 2 minutos depois (dia parado, depois da conta das 6h45).
- Missão 4: `tests/unit/services/notify/catalog.test.js` confere todo tipo registrado (família pelo código, grupo de som, prioridade de `PRIORITY`, validade, texto fixo, nível leve com `lightPlan`) e os 47 códigos das tabelas do plano com o grupo e a prioridade de cada um; só tipos `A.` tocam no silêncio. As três variações de texto fixo por tipo ficam para `texto-por-ia`.
- Fim da execução (18/12/2026): as 26 missões feitas; suíte do backend com 119 arquivos e 1501 testes passando. Nenhum dado de produção precisa de conversão (`DailyScore` nasce vazio e começa a ser gravado na primeira virada depois de publicar; o resumo da primeira semana conta só os dias desde então). Pendentes: o marco de hábito "vezes por semana" no domingo de manhã; as três variações de texto por tipo e a concordância de gênero do humor (`texto-por-ia`); conferir na produção, com a conta Teste, os passos de "Como saber que ficou pronto".
- A suíte completa do backend fica estável com `--maxWorkers=3`; com o padrão, sob carga, arquivos longos estouram o tempo e falham sem erro de lógica.

## Como saber que ficou pronto

1. Com duas contas de teste do mesmo casal, cadastrar uma parcela que vence amanhã. Às 18h os dois recebem "Amanhã vence"; um marca como paga e o aviso de "vence hoje" não chega para nenhum dos dois.
2. Numa conta, marcar um hábito individual, lançar duas despesas e pôr um filme na lista em poucos minutos. A outra conta recebe um aviso só, com as três coisas. Concluir tarefas no meio disso não muda o aviso; fechar o bloco da manhã gera o aviso próprio do bloco.
3. Registrar um humor numa conta. A outra recebe o aviso dizendo qual é. Trocar a emoção: o aviso é substituído, não empilhado.
4. Num dia sem compromisso, conferir na lista de avisos enviados que o total da pessoa ficou perto de 28 a 30 e que nenhum fato se repete com o mesmo valor.
5. Num dia com dois compromissos e conta vencendo, conferir que o total não passa de 40 e que a sugestão de filme não saiu.
6. No domingo às 19h, o resumo da semana chega e o número de tarefas bate com o que foi feito de segunda a domingo.

## Riscos

| Risco | Corte previsto |
|---|---|
| A tarefa é grande (26 missões, 46 tipos) | Entregar por família, na ordem D, E, H, B, F, G, C. A "Ordem de corte" diz o que sai primeiro |
| Trocar 54 pontos de aviso quebra algum sem ninguém notar | Missões 13 e 14 separadas por grupo de rotas, com teste que falha se sobrar passagem pelo `E.direto` |
| O piso não é atingido em casal com pouco cadastrado | A regra não inventa; `medir-avisos` mostra os dias abaixo do piso; pergunta 4 decide o passo seguinte |
| Conta avisada no dia errado por causa do fuso | Missão 2 antes de qualquer fonte de dinheiro; teste no intervalo das 21h à meia-noite |
| Aviso de humor expõe algo que a pessoa não queria na tela bloqueada | Decisão do usuário (17/12/2026): o aviso mostra a emoção e o motivo, sabendo que o motivo aparece na tela bloqueada; a nota escrita não aparece; a família Casal pode ser desligada em `ajustes-de-avisos` |
| `NotificationJob` chega da Entrega 1 sem campo para os fatos | Missão 3 o acrescenta; o nome já está em `costuras.md` |
| Dia cheio estoura o teto mesmo com cortes | O agrupado alarga a janela e o que sobra vence pela validade, sem atraso |
| Dependência de `cerebro-do-robo` atrasa a família G | A família G fica por último; o resto não depende dela |

## Entrega para as próximas

- **`medir-avisos`**: todos os tipos com código, família, grupo e prioridade; o campo de fatos; o planejador com piso e teto, que é onde entram "mover horário" e "trocar tipo ignorado"; a marca de quais tipos têm horário flexível (`D.pulso`, `H.placar`, `H.previa`, `F.sugestao`, parciais).
- **`texto-por-ia`**: os fatos de cada aviso em formato lido por máquina (base da validação) e três variações de texto fixo por tipo.
- **`ajustes-de-avisos`**: a lista de famílias e de tipos para a tela. Os níveis **não** usam a prioridade (decisão em `costuras.md`): cada tipo diz o nível mais leve em que aparece.
- **`habito-tarefa`**: a regra "um aviso só por rotina" usa a porta única; uma rotina entra no agrupado uma vez. O aviso "foi?" (`A.foi`) é daquela tarefa.
- **`acoes-restantes`**: cada ação nova (pagar parcela, lançar gasto, salvar filme) entrega o fato à porta única, em vez de avisar por conta própria.
- **`enxugar-modulos`**: as contas do resumo semanal já extraídas do arquivo da tela, sem a parte de Doces no aviso.
- **`resumo-no-grupo`**: os textos de `H.semanal` e `H.previa` prontos para também irem ao grupo.
- **Nomes em `costuras.md`**: `services/notify/sources`, `services/notify/planner`, `services/notify/partnerActivity`, `NotificationJob.facts`, `DailyScore` e o formato do código de tipo já estão lá.

## Fora do escopo

- A segunda linha escrita por IA (`texto-por-ia`).
- A tela para ligar e desligar famílias, níveis e sons (`ajustes-de-avisos`); aqui o nível padrão vale para todos.
- Medição e ajuste automático de horários (`medir-avisos`).
- Os botões no aviso (`botoes-no-aviso`) e as ações "pagar parcela" e "lançar gasto" (`acoes-restantes`).
- Avisos no grupo de WhatsApp e o aviso "robô sem sinal" (Entrega 3).
- A rotina conectada e o aviso único por rotina (`habito-tarefa`).
- Campo de hora ou prazo na tarefa.
- Lançar a parcela paga no Financeiro (achado do roadmap, tarefa `acoes-restantes`).
- O popup de emoções em si (`emocoes-popup`); aqui só o aviso que convida.
- O aviso "foi?" depois do compromisso (`habito-tarefa`).
- Aviso de tarefa concluída uma a uma, ou dentro do agrupado (decisão do usuário: só o bloco fechado avisa).
- Aviso de convite (o convite saiu do app).

## Publicação (18/12/2026)

Publicada no main por volta das 21h40, deploy na VPS ok, saúde ok e sem erro no log. Fila na hora: 4 H.fechamento das 21h45 (casal e Teste). A H.previa de hoje saiu às 21h40, atrasada, porque o código entrou no ar depois das 20h30. Falta: conferir com a conta Teste os passos de "Como saber que ficou pronto" ao longo de um dia.
