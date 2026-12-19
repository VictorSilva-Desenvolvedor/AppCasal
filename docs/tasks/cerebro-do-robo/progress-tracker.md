# Tarefa: O motor do robô (só texto)

**Status**: Em execução (18/12/2026: missões 1 a 20 feitas com a IA de mentira, bateria 720 → 916 testes; falta a conferência com IA de verdade, na conta Teste, quando a cota do Gemini voltar — ver "Roteiro para conferir com a conta Teste") · **Tipo**: Backend · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 1 · **Depende de**: frases-de-teste, acoes-do-robo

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
- Com confiança alta o robô faz e responde o que fez, com a possibilidade de desfazer. Com dúvida, pergunta e guarda a pergunta. Sem nada para anotar, não grava nada e não responde em texto: a mensagem fica só com uma marca de X.
- Cada pessoa tem no máximo uma pergunta em aberto, com prazo. Um "sim" só vale para a pergunta daquela pessoa, enquanto ela estiver válida.
- Pergunta sem resposta até o prazo: o robô grava o palpite e marca o item como "confira". Quando não há palpite seguro, não grava nada e avisa na conversa.
- A mesma mensagem enviada duas vezes (rede ruim, toque duplo, reenvio) é tratada uma vez só. Pedir de novo um compromisso que já existe não cria outro.
- A conversa do casal fica guardada e pode ser lida pelos dois.
- Dá para desfazer tudo o que uma mensagem fez. Qualquer um dos dois desfaz. Por 3 dias é direto; depois, a rota devolve o que vai mudar e espera a confirmação.
- Um compromisso dito como de uma pessoa só ("festa da minha mãe, só pra mim") é gravado como só dela. Sem isso, é dos dois.
- O uso da IA fica registrado por dia (chamadas e quantidade de texto), para a aba "Uso da IA" de Configurações.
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
- Respostas do usuário em 17/12/2026:
  - O robô espera 1 hora pela resposta de uma pergunta antes de gravar o palpite.
  - Mensagem que deu erro ou que ele não entendeu: sem resposta em texto, só uma marca de X na mensagem.
  - Qualquer um dos dois pode desfazer.
  - Desfazer com um toque por 3 dias; depois, com confirmação (resposta dada em `acoes-do-robo`).
  - Todo compromisso é dos dois, menos o dito como de uma pessoa só (resposta dada em `avisos-essenciais`).
  - Sem teto de gasto com IA no primeiro mês; uma aba em Configurações mostra o uso (resposta dada em `frases-de-teste`).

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
- **Mensagem que falhou no meio** (IA fora do ar, demora demais, resposta inválida): nada é gravado e a mensagem fica marcada como falha. Não há resposta em texto: a tela mostra o X. Reenviar a mesma mensagem é permitido enquanto ela não tiver feito nenhuma ação.
- **A marca de X.** `BotMessage` guarda o desfecho de cada mensagem: fez, perguntou, recusou com explicação, não entendeu ou deu erro. Os dois últimos são os que a tela mostra como X, e o motivo fica guardado para a tela oferecer "tentar de novo" só no erro. Entra em "não entendeu" tudo o que não gerou ação nem pergunta: confiança baixa, conversa solta ("kkk"), "sim" sem pergunta em aberto.
- **Quando o robô entendeu mas não vai fazer, ele explica em texto.** São três casos: ação que só chega na Entrega 2 ("ainda não faço isso por aqui"), hábito que ele não marca (aponta a tela de Hábitos) e compromisso que já existe ("já está marcado"). Não é erro nem falta de entendimento, então não leva X. É leitura minha da resposta do usuário (ver "Perguntas novas", pergunta 1).
- **"De quem é" o compromisso.** A IA devolve, no compromisso, a pessoa quando a frase diz que é só de alguém; o código confere se é uma das duas e passa `onlyFor` para `createEvent`. Sem essa marca, o compromisso nasce dos dois e o robô não pergunta. A frase de resposta diz de quem ficou só quando é de uma pessoa ("Marquei só para você: ...").
- **Desfazer com confirmação.** `undo` repassa o que `undoAction` devolveu. Se alguma ação da mensagem tem mais de 3 dias, nada é desfeito na primeira chamada: a rota responde "precisa confirmar" com a lista do que vai mudar, e a segunda chamada, com a confirmação, desfaz.
- **Registro de uso da IA.** Cada chamada a `interpret` soma num contador do dia (`AiUsage`: espaço do casal, dia de São Paulo, para que foi usada, fornecedor, número de chamadas, texto que entrou e que saiu). Chamada que falhou também conta. O preço é calculado na leitura, pela tabela de preços que `frases-de-teste` deixou em arquivo. `texto-por-ia` soma no mesmo contador.
- **As respostas são frases prontas do código**, preenchidas com os dados do banco ("Marquei Oftalmo para terça, 22/12, às 9h."). A IA não escreve a resposta. As perguntas mais comuns também são frases prontas, escolhidas pelo que falta.
- **Ações da Entrega 2** (pagar parcela, salvar filme, lançar gasto, corrigir e apagar compromisso): a IA já as reconhece. Nesta entrega o motor responde que ainda não faz aquilo por aqui e não grava nada. Os tipos ficam numa tabela só, que a tarefa `acoes-restantes` completa.
- **Hábitos que o robô não marca nesta entrega**: os colaborativos (precisam dizer qual etapa) e os de vez alternada. Ele responde indicando a tela de Hábitos.
- **Prazo da pergunta: 1 hora** (decisão do usuário), num número fácil de trocar.
- **O contexto que vai para a IA** tem a forma definida em `frases-de-teste`: agora (dia, hora e dia da semana de São Paulo), quem mandou, os nomes do casal, os hábitos ativos com o dono, as tarefas abertas com o dono, os compromissos dos próximos 14 dias, a pergunta em aberto de quem mandou e as últimas 6 linhas da conversa. Nada de senha, dinheiro ou humor.
- **Compromissos próximos não podem repetir o erro do fuso.** O lembrete atual calcula "hoje" em horário universal (`calendario-web/backend/src/services/reminderService.js:49`), o que o roadmap já apontou. Aqui o "hoje" sai de `todayKeyInTimezone`.
- **Tamanho e abuso**: texto limitado a 1.000 caracteres; chamada à IA com limite de 12 segundos.
- **A conversa aceita fala iniciada pelo robô** (sem mensagem de alguém antes). É usada aqui para avisar do palpite gravado e fica disponível para `catalogo-completo`, que perguntou por isso.
- **Sem push nesta tarefa, com uma exceção herdada.** O par vê a conversa quando abre o app. Os avisos de pergunta, de "confira" e de resposta são da tarefa `catalogo-completo`, pela fila. O que as ações já avisam continua saindo: "Nova tarefa" quando o robô cria uma tarefa na lista do par, e o empurrão de hábito.
- **Nomes dos campos** (pedidos por `catalogo-completo`): `BotPending` guarda `team`, `user` (único), `message`, `draft` (o rascunho), `missing` (o que falta), `question`, `guess` (o palpite) e `expiresAt`. A marca "confira" fica no `BotAction` (campo criado em `acoes-do-robo`), não no compromisso nem na tarefa.
- **Verificação "build" no backend**: não há etapa de build. "verify: build" significa `npm test` inteiro passando em `calendario-web/backend`.

## Perguntas em aberto

**Respostas do usuário na segunda rodada (17/12/2026).** Onde o texto deste plano disser outra coisa, vale o que está aqui.

- Entendeu mas não pode fazer: responde uma linha. Já era o valor do plano.
- **Quem responde a pergunta do robô: o par também pode, tocando na pergunta** (no grupo, citando a mensagem). Antes era só o dono. Já no plano: campo `replyTo` em `receive`, UC6 e Missão 19b. Em `chat-inicio`, tocar na pergunta do robô responde a ela (falta lá a peça de tela).

As três perguntas abaixo foram respondidas em 17/12/2026. As opções ficam registradas para consulta.

- **Pergunta 1 — respondida:** 1 hora (opção b).
- **Pergunta 2 — respondida:** nenhuma das três opções. Sem resposta em texto: só uma marca de X na mensagem quando deu erro ou o robô não entendeu.
- **Pergunta 3 — respondida:** qualquer um dos dois (opção b).

### Perguntas novas (abertas em 17/12/2026, depois das respostas)

Estão também em `docs/roadmaps/app-ativo/perguntas-em-aberto.md`, na subseção "Perguntas novas depois das respostas".

**Nova 1. Quando o robô entendeu o pedido mas não vai fazer, ele responde em texto ou só marca o X?** Casos: ação que só chega na Entrega 2 ("parcela da moto paga"), hábito colaborativo, compromisso que já existe.

- **A. Responde uma linha explicando** ("Ainda não faço isso por aqui", "Já está marcado"). Custo: nenhum; a pessoa sabe por que nada mudou.
- **B. Só o X, como nos outros casos.** Custo: nenhum; a pessoa não sabe se o robô não entendeu ou se entendeu e não pôde.
- **C. Um X com o motivo ao tocar nele.** Custo: um toque a mais e uma peça de tela a mais em `chat-inicio`.
- **Recomendação**: A.
- **Valor provisório**: A.

Resolvido em 17/12/2026: o par também pode responder uma pergunta do robô, desde que a resposta venha ligada à pergunta (no app, tocando nela; no grupo, citando a mensagem). Uma resposta solta ("sim" sem ligação) continua valendo só para a pergunta de quem escreveu. Para isso, `receive` aceita um campo opcional `replyTo`, com o identificador da pergunta.

### Perguntas antigas, já respondidas

**1. Quanto tempo o robô espera a resposta de uma pergunta antes de gravar o palpite?**
- (a) 15 minutos. Custo: quem saiu do app por um instante volta e já encontra o palpite gravado; e não cabe o aviso de "vou gravar em 30 min".
- (b) 1 hora. Custo: nenhum a mais; dá tempo de responder e o item ainda entra no mesmo dia. **Recomendada.**
- (c) Até o fim do dia. Custo: um compromisso de hoje à tarde pode ficar sem ser marcado a tempo.
- Decisão: (b), 1 hora.

**2. No chat do app, o que o robô faz com uma mensagem que não entendeu ou que não é para ele ("kkk", "sim" solto)?**
- (a) Fica em silêncio. Custo: nenhum; mas no chat, onde a pessoa fala direto com o robô, parece que travou.
- (b) Responde uma linha curta, do tipo "Não anotei nada disso". No grupo de WhatsApp, quando chegar, continua em silêncio. Custo: uma regra por origem. **Recomendada.**
- (c) Pergunta de volta "o que você quis dizer?". Custo: gasta a única pergunta em aberto da pessoa com conversa fiada.
- Decisão: nenhuma das três. Sem texto; só a marca de X na mensagem.

**3. Quem pode desfazer o que o robô fez a partir de uma mensagem?**
- (a) Só quem mandou a mensagem. Custo: se o Victor marcou errado algo da Maria, ela precisa pedir a ele ou corrigir à mão.
- (b) Qualquer um dos dois. Custo: nenhum; é a regra que as tarefas já seguem (qualquer um do casal marca e desmarca). **Recomendada.**
- (c) Quem mandou e o dono do item. Custo: uma regra a mais para explicar e testar.
- Decisão: (b).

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
- **`BotMessage` e `BotPending`** — novos, em `calendario-web/backend/src/models/`. `BotMessage` guarda também o desfecho da mensagem.
- **Uso da IA** — novo: o registro `AiUsage` em `models/`, a função que soma e a que lê por período em `services/bot/`, e a rota `GET /api/bot/usage`.
- **`BotAction`** — reaproveitar (tarefa `acoes-do-robo`); aqui só se preenche a marca "confira".
- **Rotas** — novas: um arquivo em `routes/` e um em `controllers/`, ligados em `app.js` ao lado das outras, atrás do porteiro de login que já existe (`calendario-web/backend/src/middleware/auth.js`).
- **Dia e hora de São Paulo** — reaproveitar `utils/dayKey.js`.
- **Varredura de perguntas vencidas** — nova, em `services/bot/`; chamada de passagem aqui e registrável no relógio (`services/clock.js`, tarefa `servidor-na-vps`).

## Plano de testes

Todos com jest, banco de mentira em memória e a IA trocada por uma resposta de mentira (o teste diz o que a IA "entendeu"). Nenhum teste chama IA de verdade.

- **UC1** — a mesma mensagem (mesmo identificador, origem e espaço) recebida duas vezes grava uma vez só e devolve a mesma resposta; cada pessoa tem no máximo uma pergunta em aberto. `tests/integration/services/bot/dedupe.test.js`. Missões 1 e 4.
- **UC2** — o contexto montado do banco traz só dados do espaço do casal: nomes, hábitos ativos, tarefas abertas, compromissos dos próximos 14 dias pelo dia de São Paulo, pergunta em aberto de quem mandou. `tests/integration/services/bot/context.test.js`. Missão 3.
- **UC3** — confiança alta: "oftalmo dia 22 às 9h" cria o compromisso dos dois, grava a ação ligada à mensagem e responde com o que fez; "festa da minha mãe sábado, só pra mim" cria o compromisso só de quem mandou. `tests/integration/services/bot/receive.test.js`. Missão 5.
- **UC4** — conferência pelo código: item que não existe, item de outro espaço, pessoa desconhecida, data inválida, tipo desconhecido e hábito individual de outra pessoa não geram gravação. `tests/unit/services/bot/validate.test.js`. Missão 6.
- **UC5** — faixas: confiança média vira pergunta e guarda o rascunho com prazo de 1 hora; confiança baixa não grava nada, não responde em texto e deixa a mensagem com o desfecho "não entendeu"; aniversário sem repetição pergunta mesmo com confiança alta. `tests/integration/services/bot/receive.test.js`. Missão 7.
- **UC6** — resposta à pergunta: "sim" e "não" resolvem sem chamar a IA; resposta longa passa pela IA e completa o rascunho; "sim" sem pergunta em aberto não grava nada; "sim" solto de quem não é o dono da pergunta não grava nada; "sim" do par com `replyTo` apontando para a pergunta resolve, e a ação fica registrada com quem pediu e quem confirmou; `replyTo` de pergunta vencida ou de outro espaço não grava nada; mensagem de outro assunto deixa a pergunta como está. `tests/integration/services/bot/pending.test.js`. Missão 8.
- **UC7** — validade: pergunta vencida com palpite vira item gravado com "confira" e uma fala do robô na conversa; vencida sem palpite seguro não grava e avisa; a varredura roda ao receber mensagem e ao ler a conversa, e rodar duas vezes não duplica. Mesmo arquivo. Missão 9.
- **UC8** — nova dúvida com pergunta já em aberto: a antiga fecha pelo palpite com "confira" e a nova assume. Mesmo arquivo. Missão 9.
- **UC9** — duas coisas na mesma mensagem: as duas claras são feitas; uma clara e uma duvidosa faz uma e pergunta a outra; duas duvidosas pergunta a primeira e grava a segunda com "confira". `tests/integration/services/bot/receive.test.js`. Missão 10.
- **UC10** — tipos da Entrega 2 e casos fora do alcance: responde "ainda não faço isso por aqui" e não grava; rotina semanal cria só o compromisso semanal e a resposta leva o aviso; hábito colaborativo aponta para a tela. Mesmo arquivo. Missão 11.
- **UC11** — compromisso igual já existe (mesmo dia, mesma hora, título parecido): não cria outro e responde que já está marcado. Mesmo arquivo. Missão 12.
- **UC12** — desfazer por mensagem: desfaz todas as ações dela, da última para a primeira; o par de quem mandou também consegue desfazer; segunda tentativa diz que já foi desfeito; recusa de uma ação ("alguém já mexeu") aparece na resposta sem esconder as que deram certo; mensagem com mais de 3 dias devolve "precisa confirmar" com a lista do que vai mudar, sem desfazer nada, e desfaz na chamada com a confirmação. `tests/integration/services/bot/undo.test.js`. Missão 13.
- **UC13** — falha da IA (fora do ar, tempo esgotado, resposta inválida, sem chave): nada gravado, mensagem com o desfecho "erro", nenhuma resposta em texto, e o reenvio da mesma mensagem é processado. `tests/integration/services/bot/failure.test.js`. Missão 14.
- **UC14** — rotas: enviar mensagem, ler a conversa em páginas (cada mensagem com o seu desfecho), desfazer (com e sem confirmação) e confirmar um "confira"; sem login é recusado; um casal não lê nem desfaz nada de outro. `tests/integration/controllers/botController.test.js`. Missões 15 e 16.
- **UC15** — frases de resposta: cada tipo de ação, cada pergunta e cada recusa tem texto, com dia da semana, data e hora no formato do Brasil. `tests/unit/services/bot/replies.test.js`. Missão 2.
- **UC17** — uso da IA: cada chamada soma no contador do dia de São Paulo, inclusive a que falhou; "sim" e "não" resolvidos pelo código não somam; a rota devolve os totais por dia e do mês só do próprio casal, com o preço estimado. `tests/integration/services/bot/usage.test.js`. Missão 19.
- **UC16** — as frases da Entrega 1 do arquivo de `frases-de-teste`, com a IA de mentira devolvendo o resultado esperado de cada uma, produzem no banco exatamente o que a tabela diz. `tests/integration/services/bot/phrases.test.js`. Missão 17.

Testes que já existem e precisam continuar passando: toda a pasta `calendario-web/backend/tests`, incluindo os testes novos de `acoes-do-robo` (rotas de compromisso, de hábito e desfazer) e os de `frases-de-teste` (`interpret`, corretor, arquivo de frases). Esta tarefa não muda nenhuma rota existente.

## Missões

- [x] Missão 1: Backend — criar os registros `BotMessage` (identificador único por origem e espaço) e `BotPending` (um por pessoa, com prazo) — verify: test (UC1)
- [x] Missão 2: Backend — escrever as frases prontas de resposta, de pergunta e de recusa, com datas no formato do Brasil — verify: test (UC15)
- [x] Missão 3: Backend — montar o contexto do casal a partir do banco, com a função única de "compromissos entre dois dias" em horário de São Paulo — verify: test (UC2)
- [x] Missão 4: Backend — `receive` guarda a mensagem e devolve o resultado guardado quando ela chega repetida — verify: test (UC1)
- [x] Missão 5: Backend — caminho principal de `receive`: entender, executar a ação com confiança alta (compromisso dos dois, ou só de uma pessoa quando a frase diz), gravar e responder — verify: test (UC3)
- [x] Missão 6: Backend — conferir pelo código tudo o que a IA devolveu antes de gravar — verify: test (UC4)
- [x] Missão 7: Backend — faixas de confiança e perguntas obrigatórias: perguntar e guardar o rascunho por 1 hora, ou ignorar sem texto, deixando o desfecho "não entendeu" — verify: test (UC5)
- [x] Missão 8: Backend — responder à pergunta em aberto: "sim" e "não" sem IA, resposta longa com IA, "sim" solto e de outra pessoa ignorados — verify: test (UC6)
- [x] Missão 9: Backend — validade da pergunta: palpite com "confira", descarte sem palpite, troca de pergunta e varredura de passagem — verify: test (UC7, UC8)
- [x] Missão 10: Backend — duas ou mais coisas na mesma mensagem — verify: test (UC9)
- [x] Missão 11: Backend — tabela de tipos de ação, com "ainda não faço" para os da Entrega 2 e o aviso da rotina semanal — verify: test (UC10)
- [x] Missão 12: Backend — não criar compromisso que já existe — verify: test (UC11)
- [x] Missão 13: Backend — `undo` de uma mensagem inteira, por qualquer um dos dois, com o pedido de confirmação depois de 3 dias — verify: test (UC12)
- [x] Missão 14: Backend — falha da IA sem gravar nada, sem texto, com o desfecho "erro" e reenvio permitido — verify: test (UC13)
- [x] Missão 15: Backend — rotas `POST /api/bot/message` e `GET /api/bot/conversation`, atrás do login e separadas por casal — verify: test (UC14)
- [x] Missão 16: Backend — rotas `POST /api/bot/undo/:messageId` e de confirmar um "confira" — verify: test (UC14)
- [x] Missão 17: Backend — passar as frases da Entrega 1 pelo motor inteiro com a IA de mentira — verify: test (UC16)
- [x] Missão 18: Backend — fala iniciada pelo robô e varredura registrável no relógio de minuto — verify: test (UC7)
- [x] Missão 19: Backend — registro do uso da IA por dia e a rota `GET /api/bot/usage` — verify: test (UC17)
- [x] Missão 19b: Backend — `receive` aceita `replyTo`: o par responde a pergunta do outro quando a resposta vem ligada a ela — verify: test (UC6)
- [x] Missão 20: Backend — conferência final com a bateria inteira de testes — verify: build

## Decisões tomadas na execução

Execução de 18/12/2026, toda com a IA de mentira (nenhuma chamada de verdade: a cota gratuita do 3.5 Flash-Lite do dia já tinha acabado).

### Chamadas à IA por mensagem

- **Mensagem comum: 1 chamada** a `interpret`. Dentro dela, o modelo principal (`gemini-3.5-flash-lite`) e, **só quando a resposta vem inválida ou com alguma ação de confiança baixa**, mais 1 na reserva (`gemini-3.8-flash`). Logo: 1 no caso normal, 2 no pior caso.
- **Novas tentativas em 503** ("modelo com muita demanda") ficam dentro do fornecedor Gemini, como `frases-de-teste` deixou: até 2 a mais por tentativa, com espera de 1,5 s e 4 s, todas dentro do limite de 20 s da tentativa. No pior caso absoluto (503 seguidos e reserva), 6 pedidos HTTP numa mensagem. O contador `AiUsage` registra cada tentativa (principal e reserva) como uma chamada; as novas tentativas em 503 não aparecem nele.
- **Zero chamadas**: "sim" e "não" curtos (com ou sem pergunta em aberto), a mesma mensagem reenviada (mesmo `clientId`), a varredura das perguntas vencidas (de passagem e no relógio de minuto), ler a conversa, desfazer, confirmar "confira" e ler o uso.
- **Nada chama a IA em laço**: não existe nova tentativa automática de mensagem que falhou (quem tenta de novo é a pessoa, reenviando); o relógio de minuto só chama a varredura, que não usa IA; o resultado de cada mensagem fica guardado e a repetição devolve o guardado. Testes: `failure.test.js` (uma chamada por mensagem, mesmo na falha), `conversation.test.js` (o relógio não chama a IA), `phrases.test.js` (cada frase: 1 chamada, ou 0 para "sim"/"não").
- Com ~350 chamadas por dia no plano gratuito, o teto fica entre ~175 e ~350 mensagens por dia para o casal, conforme a reserva for usada.

### Decisões

- **Limite de cada tentativa na IA: 20 s, não 12 s.** O plano dizia 12 s, mas a medição das frases (18/12/2026) deu p90 de 13,4 s no 3.5 Flash-Lite: com 12 s, cerca de 1 em cada 10 mensagens daria erro e gastaria chamada à toa. Está em `AI_TIMEOUT_MS` (`services/bot/receive.js`).
- **Faixas de confiança em rótulos, não em números.** A IA devolve `high`/`medium`/`low` (formato de `frases-de-teste`), então os 0,8 e 0,5 do plano viraram `CONFIDENCE_BANDS = { high: 'do', medium: 'ask', low: 'ignore' }`, num lugar só, em `receive.js`. Na decisão "ask" da IA, as ações "high" são feitas e as "medium" viram pergunta; se nenhuma vier "medium", todas viram pergunta (a regra "sempre perguntar" das instruções vale mais que o rótulo).
- **Perguntas obrigatórias pelo código**: compromisso sem dia (sem palpite) e aniversário sem repetição dita (palpite "todo ano"; um "não" grava só este ano). "Falta a hora" não vira pergunta: sem hora é o dia todo, como nas frases (churrasco no sábado). Tarefa sem dono vai para quem mandou, como dizem as instruções.
- **Contexto sem as últimas linhas da conversa.** Pô-las no pedido mudaria `instructions.js`, que pertence à Missão 14 aberta de `frases-de-teste`. Fica de fora (e economiza texto). Também fica de fora a lista de filmes (só a Entrega 2 usa); as parcelas pendentes de veículo entram (até 3 por veículo), para a IA reconhecer "paguei a moto" e o robô responder "ainda não faço".
- **IDs das pessoas no contexto**: o primeiro nome sem acento ("victor", "maria"), como no cenário das frases; repetido ganha número.
- **Nomes alternativos no banco**: campo novo `User.aliases` (lista), sem tela. Precisa ser preenchido direto no banco para "Clara" e "Paulo" funcionarem (ver roteiro).
- **Pergunta respondida pelo par (`replyTo`)**: aceita o id da pergunta (`BotPending`) ou o id da mensagem que perguntou. Na resposta longa, a pergunta vai para a IA como se fosse de quem responde (a conferência por código só deixa responder pergunta de quem manda). A ação guarda `requestedBy` = dono da pergunta e o campo novo `BotAction.confirmedBy` = quem respondeu.
- **"Sim" sem pergunta em aberto não chama a IA** (desfecho "não entendeu"), para poupar a cota.
- **"Sim" a pergunta sem palpite** (falta o dia) repete a pergunta e a mantém. **"Não"** descarta o rascunho e responde "Tudo bem, não anotei X." com desfecho "fez" (não é X: a pessoa respondeu e foi atendida).
- **A IA ignora dizendo que já existe** (decisão "ignore" com `reply`): desfecho "recusou com explicação", com a frase pronta "Isso já está anotado.". As instruções só usam `reply` no "ignore" para isso. Quando é o código que acha o compromisso repetido, a frase diz qual ("Dentista já está marcado para segunda, 21/12, às 14h.").
- **A pergunta é frase pronta quando o que falta é conhecido** (dia, repetição, dono); fora disso vale a pergunta que a IA escreveu (por exemplo "compromisso na quarta ou tarefa do Victor?"), porque não há frase pronta que cubra.
- **Ação recusada pelas regras do app** (check-in repetido, quantidade faltando) vira uma linha "Não deu para …" e não esconde as outras ações da mensagem.
- **Checagem de hábito de outra pessoa**: o hábito é marcado em nome de quem fez (`person`), então "o Paulo foi na academia" dito pela Maria marca o hábito individual do Victor. `requestedBy` continua sendo quem mandou.
- **Mensagem presa "em andamento"** (o servidor caiu no meio): pode ser reenviada depois de 2 minutos, se não fez nenhuma ação.
- **Desfazer**: `undoAction.js` ganhou `previewUndo` (o plano sem aplicar), usado para listar o que muda antes da confirmação. Desfeita, a mensagem ganha `undoneAt` e o robô fala na conversa "Desfeito: …".
- **Relógio**: a varredura entrou na lista de `services/clock.js` como `perguntas-vencidas`, a cada minuto (o relógio já existia; continua desligado fora da VPS).
- **Rotas**: `POST /api/bot/undo/:messageId` responde 404 para mensagem de outro casal e 200 com `{ status, changes, refusals }` nos demais casos (`status`: `undone`, `needsConfirmation` ou `refused`). `GET /api/bot/usage` aceita `?month=AAAA-MM` (padrão: o mês de hoje em São Paulo).
- **Ações da Entrega 2 e "meio cansado hoje"**: `createEmotionEntry` e as outras cinco recebem "Ainda não faço isso por aqui (…)." sem gravar. Conta a pagar recorrente (frase 39) recebe "Ainda não sei fazer isso por aqui.".
- **Atualização (19/12/2026)**: "meio cansado hoje" deixou de ser recusa. `createEmotionEntry` tem dona e está feita (`services/actions/createEmotionEntry.js`, a mesma ação da rota da tela): registra a emoção de quem mandou na faixa de agora, com "Desfazer" (apaga o registro, só por quem registrou) e o aviso de humor ao par pela porta única, nunca de madrugada. Nenhum tipo de ação continua em "ainda não faço". Testes: `tests/integration/services/bot/emotion.test.js`; a frase 41 passa pelo motor e grava o registro.

### Roteiro para conferir com a conta Teste (IA de verdade; fica com o usuário)

Nunca com o banco de produção apontado no `.env` sem querer: subir o backend com o `MONGO_URI` do ambiente de teste e porta 3100+ (a 3000 é de outro programa). Cada mensagem gasta 1 chamada (até 2); o roteiro inteiro, ~6 chamadas.

1. `POST /api/bot/message` `{ "text": "oftalmo dia 22 às 9h", "clientId": "t1" }`: resposta "Marquei Oftalmo…" e o compromisso no Calendário.
2. `{ "text": "aniversário da Ana amanhã", "clientId": "t2" }`: pergunta "é todo ano?". Depois `{ "text": "sim", "clientId": "t3" }` (sem gastar IA): compromisso anual.
3. Repetir o passo 1 com o mesmo `clientId` "t1": continua um compromisso só, e `GET /api/bot/usage` não soma chamada.
4. Entrando com a outra pessoa, `POST /api/bot/undo/<messageId do passo 1>`: o compromisso some e a conversa mostra "Desfeito: …".
5. `{ "text": "kkk", "clientId": "t4" }`: sem resposta em texto, desfecho "not_understood".
6. `GET /api/bot/conversation` com a outra pessoa: a mesma conversa. Com uma conta de outro casal: vazia.
7. Para "Clara"/"Paulo" funcionarem: preencher `aliases` dos dois no registro `users` (ex.: `["Maria Clara", "Clara"]`).

## Como saber que ficou pronto

1. Em `calendario-web/backend`, rodar `npm test`: tudo passa.
2. Num ambiente de teste (nunca com o banco de produção), entrar como uma das pessoas e enviar para `POST /api/bot/message` o texto "oftalmo dia 22 às 9h". A resposta diz o que foi marcado, e o compromisso aparece no Calendário.
3. Enviar "aniversário da Ana amanhã": o robô pergunta se é todo ano. Responder "sim": o compromisso aparece como anual.
4. Enviar a mesma mensagem duas vezes com o mesmo identificador: continua existindo um compromisso só.
5. Chamar o desfazer da primeira mensagem, entrando como a outra pessoa do casal: o compromisso some do Calendário, e a conversa mostra que foi desfeito.
5a. Enviar "kkk": não chega resposta em texto, e a mensagem aparece na conversa com o desfecho "não entendeu".
6. Entrar como a outra pessoa do casal e ler `GET /api/bot/conversation`: aparece a mesma conversa. Entrar com uma conta de outro casal: a conversa vem vazia.

## Riscos

- **A IA entende errado e o robô grava errado.** Corte: a conferência por código vem antes de qualquer gravação, toda gravação tem desfazer, e as faixas podem ser apertadas (subir o corte de "faz" de 0,8 para 0,9) sem mexer no resto.
- **Pergunta vencida fica esquecida sem relógio**, se ninguém abrir o app. Corte: a varredura de passagem resolve na próxima abertura; o relógio de minuto, quando existir, passa a chamar a mesma varredura.
- **Duas mensagens da mesma pessoa chegando juntas** disputam a mesma pergunta em aberto. Corte: a pergunta é única por pessoa no banco; a segunda mensagem a chegar encontra a pergunta já resolvida e é tratada como mensagem comum.
- **Mensagem falha depois de fazer metade das ações.** Corte: cada ação é gravada na hora em que acontece, ligada à mensagem; a resposta lista o que deu certo e o que não deu, e o reenvio não repete o que já foi feito.
- **O X sem explicação confunde** (a pessoa não sabe se foi erro ou se o robô não entendeu). Corte: o motivo já fica guardado; mostrar o motivo ao tocar no X é mudança só de tela, em `chat-inicio`.
- **A tarefa cresce demais** (são muitas regras). Corte, nesta ordem: a missão 19 (uso da IA) fica só com o contador, e a rota vai para `chat-inicio`; a missão 18 (fala iniciada pelo robô e ligação ao relógio) passa para `catalogo-completo`; a resposta longa a uma pergunta (parte da missão 8) vira "responda só sim ou não, ou mande a frase completa de novo"; a missão 12 (duplicado por conteúdo) fica só com o aviso na resposta.
- **Custo de IA maior que o previsto** por causa do contexto. Corte: diminuir os compromissos de 14 para 7 dias e a conversa de 6 para 2 linhas; medir de novo com `npm run eval:bot`.
- **`acoes-do-robo` entrega os nomes diferentes do combinado.** Corte: a tabela de tipos de ação é o único lugar que conhece esses nomes.

## Entrega para as próximas

Conferido com `docs/roadmaps/app-ativo/costuras.md`:

- `receive`, em `services/bot/` — está em `costuras.md`, com as mesmas entradas e saídas. Usada por `chat-inicio` (pela rota) e por `robo-no-grupo` (direto).
- `undo`, em `services/bot/` — está em `costuras.md`. Desfaz uma mensagem inteira.
- `BotMessage` e `BotPending` — estão em `costuras.md`. Os nomes dos campos de `BotPending` estão em "Restrições e notas", como `catalogo-completo` pediu.
- `POST /api/bot/message`, `GET /api/bot/conversation`, `POST /api/bot/undo/:messageId` — estão em `costuras.md`. O desfazer aceita `confirm` no corpo e pode responder "precisa confirmar" com a lista do que vai mudar; `chat-inicio` mostra essa lista.
- O desfecho de cada mensagem em `BotMessage` (fez, perguntou, recusou com explicação, não entendeu, erro) — `chat-inicio` desenha o X a partir dele; `robo-no-grupo` decide a reação no grupo a partir dele.
- `AiUsage` e `GET /api/bot/usage` — `chat-inicio` faz a aba "Uso da IA" em Configurações; `texto-por-ia` soma no mesmo contador.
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
