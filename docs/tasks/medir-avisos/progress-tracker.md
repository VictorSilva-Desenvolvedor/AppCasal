# Tarefa: Medir os avisos e ajustar sozinho

**Status**: Em andamento · **Tipo**: Full-stack · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 2 · **Depende de**: catalogo-completo

Caminhos relativos a `calendario-web/`. "Aviso" é a notificação que chega no celular ou no navegador. "Motor" é a rotina que, uma vez por dia, olha os números e muda horários ou troca tipos. "Código nativo" é a parte do app escrita para o Android, fora das telas, que só muda com um APK novo.

## Problema

Mandar 30 a 40 avisos por dia só vale se eles forem vistos e servirem para alguma coisa. Hoje o app manda e não sabe mais nada: se o aviso chegou, se foi tocado, se a pessoa fez o que ele pedia, ou se ela já calou aquele som no celular. Sem saber, o app repete para sempre o aviso que a pessoa ignora, no horário em que ela nunca olha, até ela bloquear tudo.

## Como funciona hoje

Caso concreto: o Victor recebe todo dia um lembrete de hábito às 18h, nunca toca nele, e marca o hábito sozinho às 21h.

1. O servidor envia o lembrete. O envio para o Android devolve só "saiu para algum aparelho ou não" (`backend/src/services/fcmService.js:32-70`); o do navegador, a mesma coisa (`backend/src/services/pushService.js:18-46`). Nada fica gravado sobre aquele aviso.
2. Se o Victor tocar no aviso no Android, o app abre a tela e não conta nada ao servidor (`frontend/src/hooks/useFcmRegistration.js:48-51`). No navegador, o toque só abre o app (`frontend/public/sw.js:24-27`).
3. Se ele arrastar o aviso para fora, ninguém fica sabendo.
4. Às 21h ele marca o hábito. O servidor grava a marcação, mas não liga uma coisa à outra: não sabe se o aviso das 18h ajudou.
5. O único "lido" que existe é o do sino dentro do app (`backend/src/models/Notification.js:5-12`, marcado em `backend/src/controllers/notificationController.js:16-33`), que guarda só os avisos do parceiro e não é o aviso do celular.
6. No dia seguinte, o mesmo lembrete sai às 18h de novo. O horário é o que a pessoa cadastrou, e os outros horários são fixos no código.
7. O canal de som do Android é um só, com som (`backend/src/services/fcmService.js:8`); se o Victor o silenciar nas configurações do celular, o app continua mandando sem saber.

O que as tarefas anteriores mudam antes desta (lido nos planos, ainda não no código):

- Cada aviso vira um registro na fila, `NotificationJob`, com as marcas "enviado", "aberto" e "respondido". Só "enviado" é preenchida pela fila; "respondido" é preenchida quando a pessoa usa um botão (planos de `fila-de-avisos` e `botoes-no-aviso`). "Aberto" existe vazia.
- O Android passa a ter quatro canais, um por grupo de som (plano de `entrega-de-avisos`).
- No Android, o aviso passa a ser desenhado por uma peça nativa do próprio app (`NoticeMessagingService`), e os botões são tratados por outra (`NoticeActionReceiver`). O plano de `botoes-no-aviso` diz que a medição da entrega parte daí.
- Os horários fixos ficam num ponto só do catálogo (plano de `avisos-essenciais`), e o planejador do dia, com piso e teto, nasce em `catalogo-completo`, que também marca quais tipos têm horário flexível.
- Os registros enviados não são apagados: o plano de `fila-de-avisos` deixou para esta tarefa decidir por quanto tempo guardar.

## Resultado

- Cada aviso enviado passa a guardar o que aconteceu com ele: chegou e foi mostrado, foi tocado, foi respondido por botão, foi dispensado, a pessoa fez o que ele pedia em até 30 minutos, ou venceu sem reação.
- O app sabe, por aparelho, se as notificações estão liberadas e se algum dos quatro grupos de som foi calado no Android.
- Uma vez por dia, o motor olha as últimas quatro semanas de cada pessoa e faz no máximo duas mudanças por semana: muda o horário de um aviso de hora flexível para perto de quando a pessoa costuma reagir, ou põe em descanso um tipo leve que ela ignora e deixa o planejador completar o dia com outro, mantendo o total.
- O motor nunca mexe em aviso de hora marcada, conta vencendo, pergunta do robô, nem no horário que a pessoa escolheu para um hábito.
- Toda mudança fica registrada com o motivo em números, é contada à pessoa na conversa com o robô e pode ser desfeita com um toque.
- A página "Avisos" ganha um bloco pequeno, "Como estão meus avisos", só com a lista do que o motor mudou e o interruptor (o usuário dispensou os números da semana em 17/12/2026).
- Cada pessoa vê só os próprios números; o parceiro não vê.

## Decisões já tomadas

- Para cada aviso se mede: foi tocado, virou "feito" em até 30 minutos, o grupo de som está silenciado.
- O motor usa isso para mover horários e trocar tipo ignorado por outro, mantendo o total.
- Decisões de 17/12/2026 que valem aqui:
  - O silêncio padrão vai das 22h às 4h30; o motor nunca move um aviso para dentro dele.
  - O hábito sem horário já tem uma "hora de costume" aprendida das marcações (`avisos-essenciais`). Para esses hábitos o motor **não** move o `B.na-hora`: quem manda é a hora de costume. O motor só move tipos de horário fixo.
  - Sem internet, o "Feito" do aviso pode chegar ao servidor minutos depois do toque (`NoticeRetryWorker`, de `botoes-no-aviso`). O "feito em até 30 minutos" conta a partir da hora do toque, que o aparelho manda junto, e não da hora em que o servidor recebeu.
  - O sino do app lista os avisos enviados (`GET /api/notifications/feed`). Os 90 dias de guarda deste plano passam a ser também o alcance do "listar mais".
  - O aviso de bloco de tarefas fechado (`E.bloco-fechado`) só informa: entra na regra dos avisos que só informam (pergunta 3).
- Volume: 30 a 40 por pessoa por dia é a estimativa; o piso fica perto de 28 a 30, atingido só com tipos que têm fato, nunca repetindo.
- Nível por pessoa: o total que o motor mantém é o do nível que a pessoa escolheu.
- Todo aviso carrega um fato novo ou uma janela de tempo: o motor troca um tipo por outro que tenha fato; não inventa aviso para fechar a conta.
- Botões nativos desde o início: o Android já tem código nativo próprio quando esta tarefa começa.
- Push do app, por pessoa: a medição e o ajuste são de cada um.

## Restrições e notas

### O que dá para medir sem código nativo novo e o que depende dele

| O que se quer saber | Como | Depende de código nativo? |
|---|---|---|
| Foi enviado | A fila já grava | Não |
| Foi respondido por botão | A rota dos botões já grava a hora (plano de `botoes-no-aviso`) | Não (o botão em si é nativo, mas já existe) |
| Virou "feito" em até 30 minutos | No servidor: quando a pessoa conclui o item, os avisos dela sobre aquele item enviados na última meia hora ganham a marca | Não |
| A pessoa abriu o app logo depois, sem tocar no aviso | No servidor: uma marca de "visto por último" por pessoa | Não |
| Foi tocado, no Android | O ponto das telas que já trata o toque (`useFcmRegistration.js:48-51`) passa a avisar o servidor. Vale enquanto o toque no aviso desenhado pelo app continuar chegando às telas, o que o plano de `botoes-no-aviso` deixou a confirmar no aparelho com o app fechado | Não, se confirmado; senão, sim |
| Foi tocado ou fechado, no navegador | O `sw.js` avisa o servidor no toque e no fechar | Não |
| Notificações bloqueadas para o app inteiro | O plugin de avisos responde isso às telas | Não |
| Grupo de som calado no Android | O plugin lista os canais; a confirmar no aparelho se a lista traz a situação depois de a pessoa mexer | A confirmar; se não trouxer, sim |
| Grupo calado dentro do app | A preferência de `ajustes-de-avisos`, que o servidor já conhece | Não |
| Chegou e foi mostrado, no Android | Só a peça nativa que desenha o aviso sabe | **Sim** |
| Foi dispensado (arrastado para fora), no Android | Só o Android avisa, e avisa o código nativo | **Sim** |
| Celular em "não perturbe" | Só o código nativo consegue perguntar | **Sim** (fora desta tarefa) |

- **APK novo para a parte nativa.** "Mostrado" e "dispensado" no Android exigem mexer nas duas peças nativas de `botoes-no-aviso` e gerar outro APK. O número de versão do app, guardado por aparelho (`appVersion` em `DeviceToken`), sobe, e o servidor passa a saber quais aparelhos contam essas duas marcas. Aparelho que não conta fica com as marcas vazias: **vazio quer dizer "não sei", nunca "ignorou"**.
- **Não tocar não é ignorar.** Um resumo pode ser lido inteiro na tela bloqueada. Por isso "reagiu" é qualquer um destes: tocou; respondeu por botão; fez o que o aviso pedia em 30 minutos; ou abriu o app em até 10 minutos. "Ignorou" é nenhum deles, com o aviso vencido. Para aviso que não pede ação (placar, parcial, sugestão), a regra é a mesma, e a pergunta 3 decide se ela basta.
- **Aviso que chega com o app aberto** não conta nem como reação nem como ignorado: a pessoa já estava vendo o app.
- **Grupo calado muda a leitura, não o envio.** Se a pessoa calou um grupo no Android, os avisos daquele grupo saem da conta do motor (ele não pode concluir que o horário é ruim). Se bloqueou o app inteiro, o motor para para ela e o app mostra uma faixa quando for aberto. O servidor continua enviando igual.
- **O que o motor pode mover.** Só os tipos marcados como de horário flexível: os de `catalogo-completo` (`D.pulso`, `H.placar`, `H.previa`, `F.sugestao`, parciais) e, da grade de `avisos-essenciais`, a véspera, a contagem de dias e a sequência em risco. Cada um declara no catálogo a janela em que pode andar. Passos de 30 minutos, na direção da hora em que a pessoa mais reage.
- **O que o motor pode pôr em descanso.** Só tipos leves, dos grupos silenciosos, que não cobram nada com prazo. Descanso de 14 dias; na volta, se for ignorado de novo, 28; depois 56. No máximo três tipos em descanso por pessoa.
- **"Mantendo o total".** Para cada aviso que o descanso tira do dia, o planejador liga a próxima fonte leve que tenha fato, na ordem da regra do dia parado de `catalogo-completo`. Sem fato disponível, o dia fica menor e isso é registrado.
- **Travas.** O motor só olha um tipo com pelo menos 10 envios em 28 dias; só age depois de 14 dias de uso; faz no máximo uma mudança por tipo por semana e duas por pessoa por semana; "ignorado" para descanso é 80% ou mais dos envios; não age para quem está com o app bloqueado; tem uma chave por pessoa e uma geral para desligar.
- **Dois usuários dão poucos números.** Com 10 envios, uma semana atípica muda a conta. Por isso as travas são conservadoras e toda mudança é desfazível. Os números das travas ficam num ponto só, para calibrar depois de um mês de uso.
- **Os relatos do app podem não chegar.** Celular sem rede ou com bateria restrita perde o aviso ao servidor. A rota aceita relato atrasado e repetido, e o motor trata marca vazia como "não sei".
- **O `sw.js` não tem teste.** Ele fica em `frontend/public/` e o vitest do projeto só cobre funções puras. A parte dele é conferida à mão, no navegador.
- **Quanto tempo guardar.** Os avisos enviados ficam 90 dias com todos os detalhes. Antes de apagar, vira um resumo por pessoa, dia, tipo e hora, que fica guardado. São cerca de 80 registros por dia para o casal; 90 dias dão perto de 7 mil.
- **A página "Avisos" é de `ajustes-de-avisos`.** O roadmap põe esta tarefa dependendo só de `catalogo-completo`. Se a página ainda não existir, as Missões 15 e 16 esperam por ela; a medição e o motor não dependem dela, porque a pessoa é avisada pela conversa.
- **Avisar a mudança é uma fala do robô, não um aviso a mais na conta.** Usa o `announce` de `cerebro-do-robo`, no máximo uma fala por semana, juntando as mudanças.
- **Texto por IA entra na conta.** Se `texto-por-ia` já existir, o resumo separa os avisos pela origem da segunda linha, para comparar IA e texto fixo.
- **"verify: build"** no backend quer dizer `npm test` inteiro passando; no Android, `./gradlew assembleDebug`, como no plano de `botoes-no-aviso`.

### Vale a pena uma tela "como estão meus avisos"?

Vale, pequena. Uma tela própria com gráficos não se paga para duas pessoas. Mas um motor que muda horários sem mostrar o que fez parece defeito ("cadê o placar do meio-dia?"). O mínimo que sustenta a confiança é um bloco dentro da página "Avisos" com três coisas: quantos avisos chegaram e a quantos a pessoa reagiu nesta semana; a lista do que o motor mudou, com o motivo e "Desfazer"; e o interruptor "Ajustar sozinho". Se o prazo apertar, sai o primeiro item e ficam os outros dois.

## Perguntas em aberto

**Respostas do usuário na segunda rodada (17/12/2026).** Onde o texto deste plano disser outra coisa, vale o que está aqui.

- 1: (a) o motor muda sozinho, conta na conversa e deixa desfazer. 3: (a) ignorado = não tocou, não abriu em 10 min, não fez nada ligado. Já eram os valores do plano.
- 2: **(b) só a lista de mudanças e o interruptor, sem números** (antes a). Já no plano: a missão dos números da semana saiu (17 → 16 missões).

1. **O motor muda sozinho ou pergunta antes?**
   - (a) Muda sozinho, conta na conversa e deixa desfazer. Custo: às vezes muda algo de que a pessoa gostava; um toque desfaz.
   - (b) Pergunta antes ("Posso parar de mandar o placar?"). Custo: mais uma pergunta por semana, e quem ignora avisos tende a ignorar a pergunta; o motor fica parado.
   - (c) Só sugere, na página "Avisos". Custo: quase ninguém abre a página; na prática nada muda.
   - Recomendação: (a). **Valor provisório: (a).**
2. **O bloco "Como estão meus avisos" entra?**
   - (a) Bloco pequeno na página "Avisos": números da semana, mudanças do motor e interruptor. Custo: duas missões de tela.
   - (b) Só a lista de mudanças e o interruptor, sem números. Custo: uma missão; a pessoa não vê por que o motor agiu além da frase do motivo.
   - (c) Tela própria com gráficos por tipo e por hora. Custo: quatro ou cinco missões e um protótipo.
   - Recomendação: (a). **Valor provisório: (a), com corte previsto para (b).**
3. **Num aviso que só informa (placar, parcial, sugestão de filme), o que conta como "ignorado"?**
   - (a) Não tocou, não abriu o app em 10 minutos e não fez nada ligado a ele. Custo: quem lê na tela bloqueada e segue a vida aparece como "ignorou".
   - (b) Só "não tocou". Custo: o motor fica agressivo e põe em descanso avisos que eram lidos.
   - (c) Esses tipos nunca entram em descanso; só mudam de horário. Custo: o tipo que ninguém quer continua chegando até a pessoa desligá-lo à mão.
   - Recomendação: (a), com o descanso sempre contado na conversa. **Valor provisório: (a).**

## Onde cada coisa mora

| Capacidade | O que fazer |
|---|---|
| Marcas de cada aviso | **Estender** `NotificationJob` (plano de `fila-de-avisos`): além de enviado, aberto e respondido, entram mostrado, dispensado, feito depois, app aberto depois e de qual aparelho veio o relato. Os nomes dos três campos que já existem ficam a confirmar no código da fila |
| Receber o relato do app | **Novo**: rota ao lado de `POST /api/notifications/:id/action` (nome proposto: `POST /api/notifications/:id/event`, com os códigos `shown`, `opened`, `dismissed`; falta em `costuras.md`). A rota dos botões não serve, porque ela trata resposta e marca o aviso como respondido |
| "Feito em até 30 minutos" | **Estender** `itemChanged` em `services/notify/queue.js`, que as ações já chamam quando um item é concluído |
| "Abriu o app logo depois" | **Novo**: marca de "visto por último" por pessoa, atualizada no máximo uma vez por minuto na conferência de sessão que toda rota protegida já faz (a confirmar o arquivo depois de `sessao-login`) |
| Toque no Android | **Estender** `frontend/src/hooks/useFcmRegistration.js:48-51`, que já recebe o toque e só navega |
| Toque e fechar no navegador | **Estender** `frontend/public/sw.js:24-27`, usando a cópia da sessão que `botoes-no-aviso` deixa legível para ele (`frontend/src/services/session.js`) |
| Mostrado e dispensado no Android | **Estender** `NoticeMessagingService` e `NoticeActionReceiver` (plano de `botoes-no-aviso`), em `frontend/android/app/src/main/java/com/appcasal/mobile/` |
| Estado do aparelho | **Estender** `DeviceToken` (permissão, situação de cada grupo, quando foi relatado) e a rota de registro do aparelho (a confirmar o nome depois de `entrega-de-avisos`); as telas mandam o estado no mesmo ponto em que já registram o aparelho |
| Resumo diário e limpeza | **Novo** registro (nome proposto: `NotifyDailyStat`; falta em `costuras.md`) e uma rotina no relógio (`services/clock.js`) |
| "Reagiu" e "ignorou" por tipo | **Novo**, função pura em `services/notify/` (nome proposto: `metrics`); o catálogo diz, por tipo, se há item para concluir |
| Motor | **Novo** (nome proposto: `services/notify/tuning`; falta em `costuras.md`), com um registro por mudança (nome proposto: `NotifyAdjustment`): pessoa, tipo, o que mudou, de quanto para quanto, o motivo em números, quando, e se foi desfeita |
| Aplicar a mudança | **Estender** o planejador de `catalogo-completo` (`services/notify/planner`): ao montar o dia, pergunta ao motor a hora daquele tipo para aquela pessoa e se o tipo está em descanso |
| Janela de cada tipo flexível | **Estender** `services/notify/catalog`: a marca de horário flexível já vem de `catalogo-completo`; entram a hora mais cedo e a mais tarde |
| Contar a mudança à pessoa | **Reaproveitar** `announce` (`cerebro-do-robo`) |
| "Pode receber agora?" com o motivo | **Reaproveitar** `services/notify/preferences` (`ajustes-de-avisos`), acrescentando o motivo "em descanso" |
| Bloco na página "Avisos" | **Estender** a página de `ajustes-de-avisos` em `frontend/src/features/settings/`, com as frases em funções puras testadas |
| Saúde | **Estender** a rota de saúde que a fila criou, com a hora da última passada do motor |

## Plano de testes

Backend, com `npm test` (jest) em `calendario-web/backend`, banco em memória (`tests/helpers/db.js`) e a hora "agora" passada como parâmetro. Frontend, com `npm test` (vitest) em `calendario-web/frontend`, só funções puras.

| UC | Caso | Onde | Missão |
|---|---|---|---|
| UC1 | O aviso guarda cada marca uma vez só; marca repetida não muda a hora da primeira | `tests/integration/services/notify/` | 1 |
| UC2 | A rota de relato aceita mostrado, tocado e dispensado só do destinatário; aceita relato de aviso já vencido; recusa código desconhecido e aviso de outra pessoa | `tests/integration/controllers/` | 2 |
| UC3 | Tarefa concluída 20 minutos depois do aviso marca "feito depois"; 40 minutos depois, não; concluída pelo parceiro, não marca para quem recebeu | `tests/integration/services/notify/` | 3 |
| UC4 | Pessoa que abriu o app 5 minutos depois ganha "app aberto depois"; aviso que chegou com o app aberto fica fora da conta | `tests/integration/services/notify/` | 4 |
| UC5 | O aparelho relata permissão e grupos; aparelho com o app bloqueado e grupo calado aparecem na leitura por pessoa | `tests/integration/controllers/` | 6 |
| UC6 | O resumo diário soma por pessoa, tipo e hora, separando a origem do texto; aviso com mais de 90 dias some depois de entrar no resumo | `tests/integration/services/notify/` | 9 |
| UC7 | "Reagiu" e "ignorou": cada combinação de marcas; marca vazia de aparelho que não relata não vira "ignorou"; grupo calado sai da conta | `tests/unit/services/notify/` | 10 |
| UC8 | Tipo flexível com reação baixa anda 30 minutos na direção da hora boa, dentro da janela; tipo de hora marcada nunca anda; com menos de 10 envios, nada muda | `tests/unit/services/notify/` | 11 |
| UC9 | Tipo leve ignorado em 80% dos envios entra em descanso por 14 dias; o planejador completa o dia com outra fonte e o total se mantém; sem fato disponível, o dia fica menor e isso é registrado; na volta, ignorado de novo, descansa 28 | `tests/integration/services/notify/` | 12 |
| UC10 | Travas: no máximo duas mudanças por pessoa por semana; nada nos primeiros 14 dias; nada para quem bloqueou o app; chave desligada não muda nada | `tests/unit/services/notify/` | 13 |
| UC11 | Desfazer devolve a hora anterior ou tira o tipo do descanso, e o motor não refaz a mesma mudança por 28 dias; a passada diária junta as mudanças numa fala só por semana | `tests/integration/services/notify/` | 14 |
| UC12 | Frases do bloco: "31 avisos, você reagiu a 12", "Placar mudou de 12h30 para 13h", semana sem dados | `frontend/src/features/settings/` | 15 |

Já existem e precisam continuar passando: os testes da fila, dos botões e do planejador (planos de `fila-de-avisos`, `botoes-no-aviso` e `catalogo-completo`).

Só à mão, no aparelho: relato de mostrado e dispensado com o app fechado e com a tela bloqueada; a lista de canais depois de calar um grupo no Android; o toque e o fechar no navegador.

## Missões

- [x] Missão 1: Backend — o aviso passa a guardar mostrado, dispensado, feito depois, app aberto depois e o aparelho que relatou — verify: test (UC1)
- [x] Missão 2: Backend — rota para o app relatar que o aviso foi mostrado, tocado ou dispensado, só pelo destinatário e sem efeito ao repetir — verify: test (UC2)
- [x] Missão 3: Backend — "feito em até 30 minutos": concluir o item marca os avisos da própria pessoa sobre ele enviados na última meia hora — verify: test (UC3)
- [x] Missão 4: Backend — "abriu o app logo depois": marca de visto por último por pessoa e o sinal de 10 minutos — verify: test (UC4)
- [x] Missão 5: Frontend — o toque no aviso, no Android e no navegador, e o fechar no navegador passam a ser relatados ao servidor — verify: build
- [x] Missão 6: Backend — o registro do aparelho guarda se as notificações estão liberadas e a situação de cada grupo de som — verify: test (UC5)
- [x] Missão 7: Frontend — o app relata o estado do aparelho a cada abertura e mostra uma faixa quando as notificações estão bloqueadas — verify: build
- [~] Missão 8 (código feito; falta gerar o APK, sem Android nesta máquina): Android nativo — as peças nativas relatam "mostrado" e "dispensado", e a versão do app sobe — verify: build
- [x] Missão 9: Backend — resumo diário por pessoa, tipo e hora, e limpeza dos avisos com mais de 90 dias — verify: test (UC6)
- [x] Missão 10: Backend — a regra do que conta como "reagiu" e "ignorou" para cada tipo, tratando marca vazia como "não sei" — verify: test (UC7)
- [x] Missão 11: Backend — motor, parte 1: mover o horário dos tipos flexíveis para perto da hora em que a pessoa reage — verify: test (UC8)
- [x] Missão 12: Backend — motor, parte 2: descanso do tipo leve ignorado e reposição pelo planejador, mantendo o total — verify: test (UC9)
- [x] Missão 13: Backend — travas do motor: amostra mínima, limite de mudanças por semana, parar para quem bloqueou o app e chaves de desligar — verify: test (UC10)
- [x] Missão 14: Backend — passada diária no relógio, registro de cada mudança com desfazer, e a fala semanal do robô contando o que mudou — verify: test (UC11)
- [x] Missão 15: Frontend — bloco "Como estão meus avisos", sem números (decisão do usuário): só as mudanças do motor com "Desfazer" e o interruptor "Ajustar sozinho" — verify: test (UC12)
- [ ] Missão 16 (pendente: precisa de duas semanas de uso com os dois celulares e do APK novo): Verificação em uso — duas semanas com os dois celulares, pelo roteiro de "Como saber que ficou pronto" — verify: build

## Como ficou no código (18/12/2026)

Onde o plano estava defasado, valeu o código de hoje:

- **Ordem**: a Missão 10 (regra de "reagiu" e "ignorou") foi feita antes da 9, porque o resumo diário usa a regra.
- **Marcas** (Missão 1): campos novos em `NotificationJob` (`shownAt`, `dismissedAt`, `doneAfterAt`, `appOpenedAt`, `withAppOpen`, `reportedFrom`); `openedAt` é o "tocado". O envio grava também `tracked` (aviso medido; os de antes ficam "não sei"), `canReportShown` (algum aparelho com versão 3 ou maior) e `sentGroup` (o grupo de som em que saiu de fato). Quem grava é `services/notify/marks.js` (módulo novo, fora da lista do plano).
- **Rota de relato** (Missão 2): `POST /api/notifications/:id/event { event, at?, from? }`. A hora do aparelho vale se estiver entre o envio e agora.
- **"Feito em até 30 minutos"** (Missão 3): `itemChanged` não sabe quem agiu, então a marca é feita nas ações que concluem: `completeTask` (tarefa e o aviso do período dela), `checkinHabit` (hábito e rotina) e `payVehiclePayment`. A rota dos botões passou a aceitar `at` (hora do toque): vale para a validade, para `answeredAt` e para o "feito depois", como decidido em 17/12.
- **"Abriu o app logo depois"** (Missão 4): `User.lastSeenAt`, gravado pelo porteiro só quando o pedido traz `X-App-Visible: 1`. As telas mandam o cabeçalho só com o app na tela, porque o sino consulta o servidor a cada minuto e uma aba esquecida no computador contaria como "app aberto". Aviso que sai até 2 minutos depois do último "visto" fica `withAppOpen` (fora da conta).
- **Estado do aparelho** (Missões 6 e 7): rota própria `POST /api/push/device-state`, e não a de registro (com as notificações bloqueadas o app não registra o aparelho). Grupo calado = canal com importância 0 na lista do plugin (`listChannels`); a confirmar no aparelho se a lista reflete o que a pessoa mudou. A página Avisos mostra os grupos calados no Android; a faixa de "avisos bloqueados" aparece em qualquer tela ao abrir o app.
- **Android** (Missão 8): `Notices.show` relata "mostrado"; o aviso ganhou `setDeleteIntent` e o `NoticeActionReceiver` relata "dispensado"; o botão e o `NoticeRetryWorker` mandam a hora do toque. Versão 3 (`versionCode 3`, `1.2`). O "tocado" continua pelas telas (`useFcmRegistration`); se no aparelho, com o app fechado, o toque não chegar às telas, passa para a peça nativa (risco já previsto). **Não deu para gerar o APK nesta máquina (sem Android/Java)**: falta rodar `./gradlew assembleDebug` ou o fluxo `build-android.yml` no GitHub.
- **Resumo e limpeza** (Missão 9): `NotifyDailyStat` e `services/notify/dailyStats.js`; despertador `resumo-dos-avisos` às 3h30 (resumo de ontem e limpeza dos avisos com mais de 90 dias, que entram no resumo antes de sair).
- **Janelas** (Missão 11): ficam numa tabela só, `timetable.FLEX_WINDOWS`, e não espalhadas pelos tipos. Além dos marcados `flexible` em `catalogo-completo`, entram `D.pulso`, `A.vespera`, `A.contagem` e `B.sequencia-em-risco`. O deslocamento é por tipo (o `B.parcial`, com várias horas, anda inteiro).
- **Motor** (Missões 11 a 14): `services/notify/tuning.js` e `NotifyAdjustment`. Para um tipo flexível, o motor tenta primeiro mudar a hora; sem hora melhor, o descanso. Depois de uma mudança, só contam os avisos que saíram depois dela (e depois da volta do descanso). Pode descansar: tipo em silêncio (`sistema`), fora de A e G, fora de conta vencendo e do nível Essencial.
- **Mantendo o total** (Missão 12): o planejador conta, uma vez por dia, quantos avisos os tipos em descanso dariam (`NotifyDayPlan.restGap`) e repõe com as fontes leves com fato (`restAdded`); o que faltar fica em `restShort`. Valem para qualquer nível; o desagrupar do parceiro só conta para o piso.
- **Fala do robô** (Missão 14): despertadores `ajustar-avisos` (0h, antes do planejamento das 0h10) e `contar-ajustes` (10h). A conversa é do casal, então a fala diz o que mudou e para quem, **sem números**; os números ficam na página de cada um. Ver pergunta 4.
- **Desfazer**: `POST /api/settings/notify/adjustments/:id/undo` replaneja o dia na hora.
- **Tela** (Missão 15): só o funcional. As capturas "antes/depois" da seção Aparência não foram feitas (redesign depois).

### Pergunta 4 (nova, 18/12/2026): a fala do robô na conversa do casal

A conversa com o robô é uma só para o casal, e o plano diz que cada pessoa vê só os próprios números.

- (a) A fala diz o que mudou, com o nome da pessoa e sem números ("Victor, ajustei seus avisos: ..."). Custo: o par fica sabendo que o placar dele mudou de hora.
- (b) Sem fala; a pessoa só vê na página Avisos. Custo: a mudança parece defeito ("cadê o placar?").
- (c) A fala só aparece para a pessoa (precisa de mensagem com destinatário na conversa). Custo: mexer no modelo da conversa e na tela.
- Recomendação: (a). **Valor provisório: (a), já no código.**

## Como saber que ficou pronto

1. Receber um aviso de tarefa, não tocar, e concluir a tarefa pelo app 10 minutos depois: na lista de avisos do dia, ele aparece como "feito depois".
2. Tocar num aviso no Android com o app fechado e em outro no navegador: os dois aparecem como "tocado". Arrastar um terceiro para fora no Android: aparece como "dispensado".
3. Calar o grupo "sistema" nas configurações do Android e abrir o app: a página "Avisos" mostra que aquele grupo está calado no celular.
4. Depois de duas semanas sem reagir ao placar do meio-dia, encontrar na conversa a fala do robô contando a mudança, e na página "Avisos" a linha correspondente com o motivo em números.
5. Tocar em "Desfazer" nessa linha: no dia seguinte o placar volta ao horário antigo e o motor não repete a mudança.
6. Contar os avisos de um dia em que um tipo está em descanso: o total fica dentro da faixa do nível, com outro tipo no lugar.

## Riscos

| Risco | Corte previsto |
|---|---|
| Poucos números fazem o motor mudar por acaso | Travas conservadoras, desfazer e a regra de não repetir mudança desfeita por 28 dias. Se ainda assim errar, o motor fica só em "mover horário" e o descanso sai |
| O Android mata o app e o relato de "mostrado" não chega | Marca vazia é "não sei"; o motor trabalha com tocado, respondido e feito depois, que não dependem disso |
| A lista de canais não mostra o que a pessoa mudou no Android | Fica só o bloqueio do app inteiro e a preferência dentro do app; o resto vai para uma tarefa nativa futura |
| O toque no aviso desenhado pelo app não chega às telas com o app fechado | O relato de "tocado" passa para a peça nativa, dentro da Missão 8 |
| Descanso tira o aviso de que a pessoa gostava de ler sem tocar | Pergunta 3; a fala do robô avisa e um toque desfaz |
| O motor empilha avisos na mesma hora "boa" | A distância mínima da fila continua valendo; a janela de cada tipo limita o quanto anda |
| Mais um APK para instalar à mão nos dois celulares | A Missão 8 pode ir por último; tudo o que não é nativo funciona sem ela |
| Dezesseis missões | Cortar nesta ordem: Missão 4 (app aberto depois), Missão 8 (nativo). A missão dos números já saiu |

## Entrega para as próximas

- **`resumo-no-grupo`** (Entrega 3): o resumo diário por pessoa, de onde sai uma linha como "esta semana vocês reagiram a 60% dos avisos", se aquela tarefa quiser.
- **`ajustes-de-avisos`**: o bloco "Como estão meus avisos" e o interruptor "Ajustar sozinho" dentro da página "Avisos"; o motivo "em descanso" na pergunta "pode receber agora?".
- **`texto-por-ia`**: a comparação de reação entre avisos com segunda linha da IA e com texto fixo, por tom.
- **`catalogo-completo`**: os dias abaixo do piso passam a ficar contados; é o dado que a pergunta 4 daquele plano pedia.
- **Nomes a acrescentar em `costuras.md`**: as marcas novas do `NotificationJob` (mostrado, dispensado, feito depois, app aberto depois); `POST /api/notifications/:id/event` com `shown`, `opened` e `dismissed`; `NotifyDailyStat`; `NotifyAdjustment`; `services/notify/metrics` e `services/notify/tuning`; os campos de estado em `DeviceToken`; a janela de horário de cada tipo flexível no catálogo.
- **O que contraria `costuras.md`**: nada é desfeito. As marcas de medição lá são três (enviado, aberto, respondido) e aqui passam a ser sete; a rota de ação fica só para os botões, e o relato ganha rota própria.

## Aparência

Segue a ordem de [visual.md](../../roadmaps/app-ativo/visual.md): capturas "antes", protótipo, construção, movimento, acabamento e revisão final. Skills além do padrão nesta tarefa: só as do padrão. A tarefa só fica pronta com as capturas "depois" e sem achado que bloqueie.

## Fora do escopo

- Ler o modo "não perturbe" do celular.
- Tela própria com gráficos por tipo e por hora.
- O motor mexer em hora marcada, em conta vencendo, em pergunta do robô ou no horário que a pessoa pôs num hábito.
- O motor mudar o nível, o som ou o silêncio da pessoa; ele só mexe em horário e em descanso de tipo.
- Mostrar os números de uma pessoa para a outra.
- Retirar da tela do celular um aviso que perdeu o sentido (o plano de `botoes-no-aviso` cita como possível; não é medição).
- Usar IA para decidir o que enviar.
- Medir as mensagens do grupo de WhatsApp.

## Publicação (18/12/2026)

Publicada no main às 23h, deploy ok, saúde ok. APK versão 3 compilado no GitHub (assinado com a chave fixa) e entregue ao dono para instalar nos dois celulares. Pergunta 4 (fala do motor na conversa do casal): fica a opção (a) que já está no código até o dono dizer outra coisa.
