# Tarefa: O motor do robô (só texto)

**Status**: Brainstormed · **Tipo**: Backend · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 1 · **Depende de**: frases-de-teste, acoes-do-robo

## Problema

Hoje, para anotar qualquer coisa, a pessoa precisa abrir a tela certa e preencher um formulário. Não existe nenhum lugar do app que receba uma frase como "aniversário da Ana amanhã" e faça algo com ela. Depois das tarefas `frases-de-teste` e `acoes-do-robo` vão existir as duas pontas soltas: uma função que entende a frase e quatro funções que executam. Falta o meio: quem recebe a mensagem, decide entre fazer, perguntar e ignorar, lembra da pergunta que ficou no ar, registra o que fez e evita fazer a mesma coisa duas vezes.

## Como funciona hoje

Caso concreto: a Maria quer anotar "aniversário da Ana amanhã, todo ano".

1. Ela abre o Calendário, toca no dia e preenche o formulário. Ao salvar, a tela monta o pedido em `calendario-web/frontend/src/features/calendar/EventForm.jsx:56-93`.
2. A repetição anual fica em "Mais opções", recolhido por padrão (`EventForm.jsx:167-168`; o campo de repetição está em `EventForm.jsx:203`). Se ela esquecer de abrir, o aniversário fica só neste ano e ninguém pergunta nada.
3. O pedido chega em `POST /api/events` e é tratado por `create` (`calendario-web/backend/src/controllers/eventController.js:47-91`), que grava e avisa o par.
4. Não existe nenhum endereço de robô: a lista de rotas do servidor (`calendario-web/backend/src/app.js:54-83`) não tem nada em `/api/bot`.
5. Não existe nenhum registro de mensagem, de pergunta em aberto ou de "o que foi feito e como desfazer" em `calendario-web/backend/src/models/`.
6. A única IA ligada serve para redigir pedidos de atualização e resumir sinopses (`calendario-web/backend/src/services/aiService.js:13-104`).
7. O que dá para aproveitar já existe espalhado: os nomes do casal (`models/User.js`, campo `team`), os hábitos ativos (`models/Habit.js`), as tarefas (`models/TaskItem.js`), a conta de quando um compromisso repetido cai (`utils/recurrence.js:97-109`) e o dia de São Paulo (`todayKeyInTimezone`, em `utils/dayKey.js:6`).

## Resultado

- Existe uma entrada única, `receive`, em `services/bot/`. Ela recebe de onde veio a mensagem, o espaço do casal, quem escreveu, o texto e um identificador da mensagem. Devolve as ações feitas, a pergunta (se houver) e a resposta em texto.
- Com confiança alta o robô faz e responde o que fez, com a possibilidade de desfazer. Com dúvida, pergunta e guarda a pergunta. Sem nada para anotar, não grava nada.
- Cada pessoa tem no máximo uma pergunta em aberto, com prazo. Um "sim" só vale para a pergunta daquela pessoa, enquanto ela estiver válida.
- Pergunta sem resposta até o prazo: o robô grava o palpite e marca o item como "confira". Quando não há palpite seguro, não grava nada e avisa na conversa.
- A mesma mensagem enviada duas vezes (rede ruim, toque duplo, reenvio) é tratada uma vez só. Pedir de novo um compromisso que já existe não cria outro.
- A conversa do casal fica guardada e pode ser lida pelos dois.
- Dá para desfazer tudo o que uma mensagem fez.
- Tudo isso funciona só com texto, e é testado com uma IA de mentira, sem gastar chamadas.

## Decisões já tomadas

- O motor fica em `calendario-web/backend/src/services/bot/`.
- Uma entrada só, usada pelo chat do app e, depois, pelo WhatsApp.
- Grava nos modelos que já existem; três registros novos: a mensagem recebida, a pergunta em aberto e o que cada mensagem criou ou mudou.
- Confiança alta faz e avisa; média pergunta; baixa ignora.
- Um "sim" só responde a uma pergunta ainda válida; pergunta velha não é respondida por conversa de outro assunto.
- Pergunta sem resposta: depois de um prazo, o robô grava o palpite e marca o item "confira".
- Há uma conversa só, do casal. Os dois veem a mesma.
- "Psicólogo toda quarta às 15h": na Entrega 1 cria só o compromisso semanal, e o robô avisa que hábito e tarefa ligados chegam depois.
- Ele pergunta só quando falta a hora ou quando não dá para saber de quem é (e no caso combinado do aniversário: "é todo ano?").
- Ação do robô não gera o aviso "novo evento" ao par.
- Todo cálculo de dia usa o horário de São Paulo.
- Segurança mínima: cada casal vê só o seu espaço; chaves fora do app.
- A IA usada é a que a tarefa `frases-de-teste` escolher.

## Restrições e notas

- **A IA não decide sozinha.** O que ela devolve é conferido pelo código antes de qualquer gravação: o tipo precisa ser conhecido; o item citado precisa existir e ser do espaço do casal; a pessoa citada precisa ser uma das duas; a data precisa ser válida; um hábito individual só é marcado pelo dono. O que não passa na conferência vira pergunta ou é descartado.
- **Faixas de confiança, valores de partida**: 0,8 ou mais faz; entre 0,5 e 0,8 pergunta; abaixo de 0,5 ignora. O placar de `frases-de-teste` pode mover esses números; eles ficam num lugar só.
- **Pergunta obrigatória mesmo com confiança alta**: compromisso de aniversário sem dizer se repete; compromisso sem dia; tarefa ou hábito sem dar para saber de quem é.
- **"Sim" e "não" não gastam IA.** Quando a pessoa tem uma pergunta válida e responde com uma palavra curta de sim ou de não, o código resolve sozinho. Resposta mais longa ("dia 20 às 15h") passa pela IA junto com a pergunta.
- **Uma pergunta por pessoa.** Se chega outra dúvida enquanto há uma em aberto, a antiga é fechada na hora pelo palpite (com "confira") e a nova toma o lugar. Mensagem de outro assunto não mexe na pergunta em aberto.
- **Duas coisas na mesma mensagem**: o que está claro é feito; se sobrar uma dúvida, ela vira a pergunta; se sobrarem duas, a segunda é gravada pelo palpite com "confira".
- **Sem relógio nesta tarefa.** Ela não depende de `servidor-na-vps`. O vencimento das perguntas é conferido "de passagem": ao chegar qualquer mensagem do casal e ao ler a conversa. Fica pronta também uma função de varredura para o relógio de minuto (`services/clock.js`) chamar quando existir.
- **O prazo conversa com os avisos.** A tarefa `catalogo-completo` prevê um aviso 30 minutos antes de a pergunta vencer. O prazo precisa ser maior que isso.
- **Não gravar duas vezes, em duas camadas.** (1) O identificador da mensagem é único por origem e espaço: a segunda chegada devolve o resultado guardado. No chat do app, o identificador é gerado pela tela a cada envio e reenviado igual em caso de falha de rede. (2) Antes de criar um compromisso, o motor confere se já existe um com o mesmo dia, a mesma hora e título parecido.
- **Mensagem que falhou no meio** (IA fora do ar, demora demais, resposta inválida): nada é gravado, a mensagem fica marcada como falha e a resposta diz para tentar de novo. Reenviar a mesma mensagem é permitido enquanto ela não tiver feito nenhuma ação.
- **As respostas são frases prontas do código**, preenchidas com os dados do banco ("Marquei Oftalmo para terça, 22/12, às 9h."). A IA não escreve a resposta. As perguntas mais comuns também são frases prontas, escolhidas pelo que falta.
- **Ações da Entrega 2** (pagar parcela, salvar filme, lançar gasto, corrigir e apagar compromisso): a IA já as reconhece. Nesta entrega o motor responde que ainda não faz aquilo por aqui e não grava nada. Os tipos ficam numa tabela só, que a tarefa `acoes-restantes` completa.
- **Hábitos que o robô não marca nesta entrega**: os colaborativos (precisam dizer qual etapa) e os de vez alternada. Ele responde indicando a tela de Hábitos.
- **O contexto que vai para a IA** tem a forma definida em `frases-de-teste`: agora (dia, hora e dia da semana de São Paulo), quem mandou, os nomes do casal, os hábitos ativos com o dono, as tarefas abertas com o dono, os compromissos dos próximos 14 dias, a pergunta em aberto de quem mandou e as últimas 6 linhas da conversa. Nada de senha, dinheiro ou humor.
- **Compromissos próximos não podem repetir o erro do fuso.** O lembrete atual calcula "hoje" em horário universal (`calendario-web/backend/src/services/reminderService.js:49`), o que o roadmap já apontou. Aqui o "hoje" sai de `todayKeyInTimezone`.
- **Tamanho e abuso**: texto limitado a 1.000 caracteres; chamada à IA com limite de 12 segundos.
- **A conversa aceita fala iniciada pelo robô** (sem mensagem de alguém antes). É usada aqui para avisar do palpite gravado e fica disponível para `catalogo-completo`, que perguntou por isso.
- **Sem push nesta tarefa.** O par vê a conversa quando abre o app. Os avisos de pergunta, de "confira" e de resposta são da tarefa `catalogo-completo`, pela fila.
- **Nomes dos campos** (pedidos por `catalogo-completo`): `BotPending` guarda `team`, `user` (único), `message`, `draft` (o rascunho), `missing` (o que falta), `question`, `guess` (o palpite) e `expiresAt`. A marca "confira" fica no `BotAction` (campo criado em `acoes-do-robo`), não no compromisso nem na tarefa.
- **Verificação "build" no backend**: não há etapa de build. "verify: build" significa `npm test` inteiro passando em `calendario-web/backend`.

## Perguntas em aberto

**1. Quanto tempo o robô espera a resposta de uma pergunta antes de gravar o palpite?**
- (a) 15 minutos. Custo: quem saiu do app por um instante volta e já encontra o palpite gravado; e não cabe o aviso de "vou gravar em 30 min".
- (b) 1 hora. Custo: nenhum a mais; dá tempo de responder e o item ainda entra no mesmo dia. **Recomendada.**
- (c) Até o fim do dia. Custo: um compromisso de hoje à tarde pode ficar sem ser marcado a tempo.
- Valor provisório: (b), num número fácil de trocar.

**2. No chat do app, o que o robô faz com uma mensagem que não entendeu ou que não é para ele ("kkk", "sim" solto)?**
- (a) Fica em silêncio. Custo: nenhum; mas no chat, onde a pessoa fala direto com o robô, parece que travou.
- (b) Responde uma linha curta, do tipo "Não anotei nada disso". No grupo de WhatsApp, quando chegar, continua em silêncio. Custo: uma regra por origem. **Recomendada.**
- (c) Pergunta de volta "o que você quis dizer?". Custo: gasta a única pergunta em aberto da pessoa com conversa fiada.
- Valor provisório: (b).

**3. Quem pode desfazer o que o robô fez a partir de uma mensagem?**
- (a) Só quem mandou a mensagem. Custo: se o Victor marcou errado algo da Maria, ela precisa pedir a ele ou corrigir à mão.
- (b) Qualquer um dos dois. Custo: nenhum; é a regra que as tarefas já seguem (qualquer um do casal marca e desmarca). **Recomendada.**
- (c) Quem mandou e o dono do item. Custo: uma regra a mais para explicar e testar.
- Valor provisório: (b).

## Onde cada coisa mora

- **Entender a frase** — reaproveitar `interpret`, de `services/bot/` (tarefa `frases-de-teste`).
- **Executar** — reaproveitar `createEvent`, `createTask`, `completeTask` e `checkinHabit`, de `services/actions/` (tarefa `acoes-do-robo`).
- **Desfazer uma ação** — reaproveitar `undoAction`, de `services/actions/`.
- **`receive`** — novo, em `services/bot/`.
- **`undo` de uma mensagem** — novo, em `services/bot/`: chama `undoAction` para cada ação da mensagem, da última para a primeira.
- **Montar o contexto a partir do banco** — novo, em `services/bot/`. Usa os modelos `User`, `Habit`, `TaskItem` e `Event`.
- **Compromissos entre dois dias** — estender: hoje a conta "quais compromissos caem neste intervalo" está repetida dentro de `eventController.js:14-45` e de `reminderService.js:48-67`, sempre em horário universal. Nasce uma função única, em horário de São Paulo, ao lado de `utils/recurrence.js`. As duas cópias antigas não são mexidas aqui.
- **Situação do hábito no dia** — reaproveitar `resolveTargetUsersAndCompletion`, de `calendario-web/backend/src/services/habitStreakService.js:56-77`.
- **Conferência do que a IA devolveu** — nova, em `services/bot/`, função pura (sem banco) para ser fácil de testar.
- **Tabela de tipos de ação** (qual tipo chama qual função, o que é obrigatório, qual pergunta fazer) — nova, em `services/bot/`. A tarefa `acoes-restantes` acrescenta linhas.
- **Frases de resposta e de pergunta** — novas, em `services/bot/`, num arquivo só.
- **`BotMessage` e `BotPending`** — novos, em `calendario-web/backend/src/models/`.
- **`BotAction`** — reaproveitar (tarefa `acoes-do-robo`); aqui só se preenche a marca "confira".
- **Rotas** — novas: um arquivo em `routes/` e um em `controllers/`, ligados em `app.js` ao lado das outras, atrás do porteiro de login que já existe (`calendario-web/backend/src/middleware/auth.js`).
- **Dia e hora de São Paulo** — reaproveitar `utils/dayKey.js`.
- **Varredura de perguntas vencidas** — nova, em `services/bot/`; chamada de passagem aqui e registrável no relógio (`services/clock.js`, tarefa `servidor-na-vps`).

## Plano de testes

Todos com jest, banco de mentira em memória e a IA trocada por uma resposta de mentira (o teste diz o que a IA "entendeu"). Nenhum teste chama IA de verdade.

- **UC1** — a mesma mensagem (mesmo identificador, origem e espaço) recebida duas vezes grava uma vez só e devolve a mesma resposta; cada pessoa tem no máximo uma pergunta em aberto. `tests/integration/services/bot/dedupe.test.js`. Missões 1 e 4.
- **UC2** — o contexto montado do banco traz só dados do espaço do casal: nomes, hábitos ativos, tarefas abertas, compromissos dos próximos 14 dias pelo dia de São Paulo, pergunta em aberto de quem mandou. `tests/integration/services/bot/context.test.js`. Missão 3.
- **UC3** — confiança alta: "oftalmo dia 22 às 9h" cria o compromisso, grava a ação ligada à mensagem e responde com o que fez. `tests/integration/services/bot/receive.test.js`. Missão 5.
- **UC4** — conferência pelo código: item que não existe, item de outro espaço, pessoa desconhecida, data inválida, tipo desconhecido e hábito individual de outra pessoa não geram gravação. `tests/unit/services/bot/validate.test.js`. Missão 6.
- **UC5** — faixas: confiança média vira pergunta e guarda o rascunho com prazo; confiança baixa não grava nada; aniversário sem repetição pergunta mesmo com confiança alta. `tests/integration/services/bot/receive.test.js`. Missão 7.
- **UC6** — resposta à pergunta: "sim" e "não" resolvem sem chamar a IA; resposta longa passa pela IA e completa o rascunho; "sim" sem pergunta em aberto não grava nada; "sim" de quem não é o dono da pergunta não grava nada; mensagem de outro assunto deixa a pergunta como está. `tests/integration/services/bot/pending.test.js`. Missão 8.
- **UC7** — validade: pergunta vencida com palpite vira item gravado com "confira" e uma fala do robô na conversa; vencida sem palpite seguro não grava e avisa; a varredura roda ao receber mensagem e ao ler a conversa, e rodar duas vezes não duplica. Mesmo arquivo. Missão 9.
- **UC8** — nova dúvida com pergunta já em aberto: a antiga fecha pelo palpite com "confira" e a nova assume. Mesmo arquivo. Missão 9.
- **UC9** — duas coisas na mesma mensagem: as duas claras são feitas; uma clara e uma duvidosa faz uma e pergunta a outra; duas duvidosas pergunta a primeira e grava a segunda com "confira". `tests/integration/services/bot/receive.test.js`. Missão 10.
- **UC10** — tipos da Entrega 2 e casos fora do alcance: responde "ainda não faço isso por aqui" e não grava; rotina semanal cria só o compromisso semanal e a resposta leva o aviso; hábito colaborativo aponta para a tela. Mesmo arquivo. Missão 11.
- **UC11** — compromisso igual já existe (mesmo dia, mesma hora, título parecido): não cria outro e responde que já está marcado. Mesmo arquivo. Missão 12.
- **UC12** — desfazer por mensagem: desfaz todas as ações dela, da última para a primeira; segunda tentativa diz que já foi desfeito; recusa de uma ação ("alguém já mexeu") aparece na resposta sem esconder as que deram certo. `tests/integration/services/bot/undo.test.js`. Missão 13.
- **UC13** — falha da IA (fora do ar, tempo esgotado, resposta inválida, sem chave): nada gravado, mensagem marcada como falha, resposta pede para tentar de novo, e o reenvio da mesma mensagem é processado. `tests/integration/services/bot/failure.test.js`. Missão 14.
- **UC14** — rotas: enviar mensagem, ler a conversa em páginas, desfazer e confirmar um "confira"; sem login é recusado; um casal não lê nem desfaz nada de outro. `tests/integration/controllers/botController.test.js`. Missões 15 e 16.
- **UC15** — frases de resposta: cada tipo de ação, cada pergunta e cada recusa tem texto, com dia da semana, data e hora no formato do Brasil. `tests/unit/services/bot/replies.test.js`. Missão 2.
- **UC16** — as frases da Entrega 1 do arquivo de `frases-de-teste`, com a IA de mentira devolvendo o resultado esperado de cada uma, produzem no banco exatamente o que a tabela diz. `tests/integration/services/bot/phrases.test.js`. Missão 17.

Testes que já existem e precisam continuar passando: toda a pasta `calendario-web/backend/tests`, incluindo os testes novos de `acoes-do-robo` (rotas de compromisso, de hábito e desfazer) e os de `frases-de-teste` (`interpret`, corretor, arquivo de frases). Esta tarefa não muda nenhuma rota existente.

## Missões

- [ ] Missão 1: Backend — criar os registros `BotMessage` (identificador único por origem e espaço) e `BotPending` (um por pessoa, com prazo) — verify: test (UC1)
- [ ] Missão 2: Backend — escrever as frases prontas de resposta, de pergunta e de recusa, com datas no formato do Brasil — verify: test (UC15)
- [ ] Missão 3: Backend — montar o contexto do casal a partir do banco, com a função única de "compromissos entre dois dias" em horário de São Paulo — verify: test (UC2)
- [ ] Missão 4: Backend — `receive` guarda a mensagem e devolve o resultado guardado quando ela chega repetida — verify: test (UC1)
- [ ] Missão 5: Backend — caminho principal de `receive`: entender, executar a ação com confiança alta, gravar e responder — verify: test (UC3)
- [ ] Missão 6: Backend — conferir pelo código tudo o que a IA devolveu antes de gravar — verify: test (UC4)
- [ ] Missão 7: Backend — faixas de confiança e perguntas obrigatórias: perguntar e guardar o rascunho, ou ignorar — verify: test (UC5)
- [ ] Missão 8: Backend — responder à pergunta em aberto: "sim" e "não" sem IA, resposta longa com IA, "sim" solto e de outra pessoa ignorados — verify: test (UC6)
- [ ] Missão 9: Backend — validade da pergunta: palpite com "confira", descarte sem palpite, troca de pergunta e varredura de passagem — verify: test (UC7, UC8)
- [ ] Missão 10: Backend — duas ou mais coisas na mesma mensagem — verify: test (UC9)
- [ ] Missão 11: Backend — tabela de tipos de ação, com "ainda não faço" para os da Entrega 2 e o aviso da rotina semanal — verify: test (UC10)
- [ ] Missão 12: Backend — não criar compromisso que já existe — verify: test (UC11)
- [ ] Missão 13: Backend — `undo` de uma mensagem inteira — verify: test (UC12)
- [ ] Missão 14: Backend — falha da IA sem gravar nada e com reenvio permitido — verify: test (UC13)
- [ ] Missão 15: Backend — rotas `POST /api/bot/message` e `GET /api/bot/conversation`, atrás do login e separadas por casal — verify: test (UC14)
- [ ] Missão 16: Backend — rotas `POST /api/bot/undo/:messageId` e de confirmar um "confira" — verify: test (UC14)
- [ ] Missão 17: Backend — passar as frases da Entrega 1 pelo motor inteiro com a IA de mentira — verify: test (UC16)
- [ ] Missão 18: Backend — fala iniciada pelo robô e varredura registrável no relógio de minuto — verify: test (UC7)
- [ ] Missão 19: Backend — conferência final com a bateria inteira de testes — verify: build

## Como saber que ficou pronto

1. Em `calendario-web/backend`, rodar `npm test`: tudo passa.
2. Num ambiente de teste (nunca com o banco de produção), entrar como uma das pessoas e enviar para `POST /api/bot/message` o texto "oftalmo dia 22 às 9h". A resposta diz o que foi marcado, e o compromisso aparece no Calendário.
3. Enviar "aniversário da Ana amanhã": o robô pergunta se é todo ano. Responder "sim": o compromisso aparece como anual.
4. Enviar a mesma mensagem duas vezes com o mesmo identificador: continua existindo um compromisso só.
5. Chamar o desfazer da primeira mensagem: o compromisso some do Calendário, e a conversa mostra que foi desfeito.
6. Entrar como a outra pessoa do casal e ler `GET /api/bot/conversation`: aparece a mesma conversa. Entrar com uma conta de outro casal: a conversa vem vazia.

## Riscos

- **A IA entende errado e o robô grava errado.** Corte: a conferência por código vem antes de qualquer gravação, toda gravação tem desfazer, e as faixas podem ser apertadas (subir o corte de "faz" de 0,8 para 0,9) sem mexer no resto.
- **Pergunta vencida fica esquecida sem relógio**, se ninguém abrir o app. Corte: a varredura de passagem resolve na próxima abertura; o relógio de minuto, quando existir, passa a chamar a mesma varredura.
- **Duas mensagens da mesma pessoa chegando juntas** disputam a mesma pergunta em aberto. Corte: a pergunta é única por pessoa no banco; a segunda mensagem a chegar encontra a pergunta já resolvida e é tratada como mensagem comum.
- **Mensagem falha depois de fazer metade das ações.** Corte: cada ação é gravada na hora em que acontece, ligada à mensagem; a resposta lista o que deu certo e o que não deu, e o reenvio não repete o que já foi feito.
- **A tarefa cresce demais** (são muitas regras). Corte, nesta ordem: a missão 18 (fala iniciada pelo robô e ligação ao relógio) passa para `catalogo-completo`; a resposta longa a uma pergunta (parte da missão 8) vira "responda só sim ou não, ou mande a frase completa de novo"; a missão 12 (duplicado por conteúdo) fica só com o aviso na resposta.
- **Custo de IA maior que o previsto** por causa do contexto. Corte: diminuir os compromissos de 14 para 7 dias e a conversa de 6 para 2 linhas; medir de novo com `npm run eval:bot`.
- **`acoes-do-robo` entrega os nomes diferentes do combinado.** Corte: a tabela de tipos de ação é o único lugar que conhece esses nomes.

## Entrega para as próximas

Conferido com `docs/roadmaps/app-ativo/costuras.md`:

- `receive`, em `services/bot/` — está em `costuras.md`, com as mesmas entradas e saídas. Usada por `chat-inicio` (pela rota) e por `robo-no-grupo` (direto).
- `undo`, em `services/bot/` — está em `costuras.md`. Desfaz uma mensagem inteira.
- `BotMessage` e `BotPending` — estão em `costuras.md`. Os nomes dos campos de `BotPending` estão em "Restrições e notas", como `catalogo-completo` pediu.
- `POST /api/bot/message`, `GET /api/bot/conversation`, `POST /api/bot/undo/:messageId` — estão em `costuras.md`.
- O campo `clientId` no corpo de `POST /api/bot/message` (o identificador gerado pela tela) — não está em `costuras.md`. `chat-inicio` precisa enviá-lo.
- `POST /api/bot/review/:actionId`, para a pessoa confirmar um item "confira" — não está em `costuras.md`. Usada por `chat-inicio`.
- A contagem e a lista curta de itens "confira" de um casal, e a pergunta em aberto de uma pessoa — funções em `services/bot/`, não estão em `costuras.md`. `chat-inicio` a usa em `GET /api/today`; `catalogo-completo` a usa nos avisos.
- `sweepExpiredPending` (a varredura das perguntas vencidas) — não está em `costuras.md`. Pode ser registrada em `services/clock.js`.
- `announce` (o robô fala na conversa sem ter recebido mensagem) — não está em `costuras.md`. `catalogo-completo` perguntou se isso existiria (resumo da semana na conversa).
- A tabela de tipos de ação — não está em `costuras.md`. `acoes-restantes` acrescenta os tipos da Entrega 2 nela.
- A função de "compromissos entre dois dias" em horário de São Paulo — não está em `costuras.md`. `chat-inicio` (faixa "hoje") e `avisos-essenciais` (véspera, 1h antes) podem usar a mesma.
- O montador de contexto — `texto-por-ia` pode reaproveitar para o contexto do dia.

## Fora do escopo

- A tela da conversa (é `chat-inicio`).
- Mensagens do WhatsApp, reação, prefixo e filtro das próprias mensagens (é `robo-no-grupo`).
- Áudio e foto.
- Pagar parcela, lançar gasto, salvar filme, corrigir e apagar compromisso (é `acoes-restantes`).
- A rotina conectada, com hábito e tarefa ligados (é `habito-tarefa`).
- Avisos por push de pergunta, de "confira" e de resposta (é `catalogo-completo`).
- Responder consultas ("o que tem pra amanhã?").
- Criar ou editar hábitos pelo chat.
- Escolher a IA e medir preço (é `frases-de-teste`).
