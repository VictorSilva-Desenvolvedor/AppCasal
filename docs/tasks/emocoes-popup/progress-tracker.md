# Tarefa: Emoções vira uma folha que o app abre sozinho (manhã, tarde e noite)

**Status**: Feita no código em 19/12/2026 (missões 1 a 10 e 12; a 11 fica para o redesenho; falta conferir em aparelho) · **Tipo**: Full-stack (quase tudo tela) · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 2 · **Depende de**: chat-inicio

## Problema

Hoje registrar como a pessoa está depende de ela lembrar, entrar no módulo Emoções e tocar no botão. Na prática o registro é esquecido, e com ele somem o aviso de humor para o par e a parte de humor do resumo da semana. O dono do projeto decidiu inverter: o app pergunta sozinho, uma vez em cada faixa do dia, numa folha pequena que sobe por baixo e some com um toque. A tela de Emoções deixa de existir como módulo.

## Como funciona hoje

Caso concreto: a Maria abre o app às 14h e quer registrar que está cansada.

1. A tela inicial de hoje busca as emoções do dia (`calendario-web/frontend/src/features/lobby/LobbyPage.jsx:107`) e, se ela ainda não registrou, mostra o link "Conte como você está" (`LobbyPage.jsx:315`). Há também a ação rápida "Como estou" (`LobbyPage.jsx:360-363`). Os dois só levam para outra tela.
2. O endereço `/app/emocoes` abre `EmocoesPage` (`calendario-web/frontend/src/App.jsx:51`; `calendario-web/frontend/src/features/emocoes/EmocoesPage.jsx`, 293 linhas): abas "hoje" e "histórico", a visão "eu" ou "par", o pote de emoções com bolinhas que se mexem (`EmotionJar.jsx`), o resumo do dia e a lista do histórico.
3. Ela toca no botão flutuante, que abre a folha de baixo com o formulário (`EmocoesPage.jsx:277-279`; `EmotionBottomSheet.jsx` e `EmotionEntryForm.jsx`).
4. O formulário tem três passos que deslizam: categoria e emoção, intensidade, motivo. Ao final chama o servidor com o dia, a faixa, a emoção, a intensidade, a nota e os motivos (`EmotionEntryForm.jsx`, função `submitEntry`).
5. O dia e a faixa vêm de um relógio da tela que confere a cada 30 segundos (`calendario-web/frontend/src/hooks/useEmotionClock.js`). A faixa é decidida por `currentPeriod` (`calendario-web/frontend/src/features/emocoes/emocoesUtils.js:20-25`): antes do meio-dia é manhã, antes das 18h é tarde, depois é noite. A madrugada conta como manhã (há teste disso em `emocoesUtils.test.js:26`).
6. O servidor grava (`calendario-web/backend/src/controllers/emotionEntryController.js:22-60`; o registro é `calendario-web/backend/src/models/EmotionEntry.js`, com dia, faixa, emoção, intensidade, nota e motivos) e avisa o par com um texto genérico, "Seu parceiro registrou como está se sentindo hoje.", apontando para `/app/emocoes` (`emotionEntryController.js:53-59`).
7. O par pode abrir o registro e escrever uma frase de apoio (`EmotionDetailCard.jsx`; no servidor, `emotionEntryController.js:62-121`).

O que não existe hoje:

- Nada pergunta. O app nunca abre a folha sozinho.
- Não há nenhuma marca de "já perguntei nesta faixa", nem no aparelho nem no servidor.
- Não há um jeito confiável de saber que o app foi aberto pelo toque num aviso. No Android, o toque dispara um ouvinte que leva para o endereço do aviso (`calendario-web/frontend/src/hooks/useFcmRegistration.js:48-51`); na web, o toque abre sempre a tela inicial, sem nenhum dado (`calendario-web/frontend/public/sw.js:24-27`). A tarefa `entrega-de-avisos` muda isso ("o toque abre o item").

## Resultado

**Quando a folha aparece.** Na tela inicial, depois de a faixa "hoje" terminar de carregar, se todas estas condições valerem:

- é a primeira vez que o app vem para a frente nesta faixa do dia, neste aparelho, para esta pessoa (abrir o app e voltar para ele depois de um tempo contam igual);
- a pessoa ainda não registrou nada nesta faixa (se já registrou, em qualquer aparelho, não pergunta);
- o app não foi aberto pelo toque num aviso;
- não há outra folha, formulário ou pergunta aberta por cima da tela;
- de madrugada vale a faixa própria (pergunta 1): pergunta uma vez nela, sem gastar a da manhã.

**As faixas.** As mesmas que o app já usa para gravar o registro, para que a pergunta e o dado falem a mesma língua:

| Faixa | Horário | A folha pergunta? |
|---|---|---|
| Manhã | 05:00 a 11:59 | Sim |
| Tarde | 12:00 a 17:59 | Sim |
| Noite | 18:00 a 23:59 | Sim |
| Madrugada | 00:00 a 04:59 | Sim, uma vez, como faixa própria "de madrugada"; só dentro do app, sem aviso nenhum (decisão do usuário em 17/12/2026) |

**Onde fica o "já perguntei nesta faixa".** No aparelho, por pessoa: uma anotação com o dia e a faixa da última vez em que a folha foi mostrada. Ela é gravada no instante em que a folha aparece, não quando a pessoa responde; por isso dispensar vale até a próxima faixa. Além dela, a regra consulta o servidor para saber se já existe registro da pessoa naquela faixa (pergunta 2).

**Como some.** Com um toque: fora da folha, no "fechar", no voltar do Android ou na tecla Esc. Não pede confirmação e não insiste.

**O que mais muda.**

- Responder pela folha grava o registro como hoje, fecha a folha e mostra um aviso rápido.
- O botão rápido "Como estou", da tela inicial, abre a mesma folha a qualquer hora.
- A tela de Emoções **continua existindo**, escondida (decisão do usuário em 17/12/2026): sai da lista de módulos e dos atalhos, mas o endereço `/app/emocoes`, as abas e o pote ficam. A folha tem um link para ela.
- Um aviso de humor do par, ao ser tocado, abre o registro dele na tela de Emoções (onde dá para escrever a frase de apoio), que continua existindo.
- Nenhum registro de emoção é apagado.

## Decisões já tomadas

- Emoções ganha o popup na primeira abertura do app em cada faixa do dia: manhã, tarde, noite e madrugada (esta só dentro do app). A tela continua, escondida (decisões do usuário em 17/12/2026).
- É uma folha de baixo, aparece depois de a faixa "hoje" carregar, some com um toque e não aparece se o app abriu por um aviso (roadmap, tarefa `emocoes-popup` e seção "Ao abrir o app").
- Ordem ao abrir: faixa "hoje" sem nada por cima; depois a folha de emoções; o campo da conversa não abre o teclado sozinho.
- O aviso de humor do par diz qual foi o humor (isso é de `catalogo-completo`, tipo `E.humor`).
- O resumo da semana continua lendo Emoções.
- `chat-inicio` deixa na tela inicial um lugar reservado para esta folha e o botão "Como estou" já abrindo `EmotionBottomSheet` com `EmotionEntryForm`.

## Restrições e notas

- **A função das faixas ganha a madrugada.** `currentPeriod` passa a devolver "madrugada" entre 00:00 e 04:59 (antes devolvia manhã); os três testes que existem continuam, e entra um quarto. O servidor precisa aceitar a faixa nova no registro, e os registros antigos feitos nesse horário continuam como manhã.
- **"Abrir o app" inclui voltar para ele.** No Android o app fica na memória por dias. Se a pessoa abriu de manhã e volta à tarde sem fechar, é a primeira vez daquela faixa, e a folha aparece. A conferência roda quando a tela inicial monta e quando o app volta a ficar visível.
- **A folha nunca cai em cima de algo.** Se a pessoa já tocou num botão rápido, está com o teclado aberto escrevendo, ou há uma pergunta do robô em destaque, a folha não aparece naquela abertura e não é marcada como perguntada; tenta de novo na próxima vinda à frente, na mesma faixa.
- **Aberto por um aviso não conta como perguntado.** Se a pessoa abriu pelo aviso das 14h, a folha não aparece. Se abrir de novo às 16h pelo ícone, aparece.
- **O sinal "abriu por um aviso" precisa de um ponto só.** Esta tarefa cria uma função única que responde a isso, alimentada por duas fontes: no Android, o ouvinte do toque no aviso (`useFcmRegistration.js:48-51`); na web e no geral, o endereço de entrada, que depois de `entrega-de-avisos` traz `?item=<id>`. O plano de `medir-avisos` faz o aparelho relatar "aberto" por aviso (`POST /api/notifications/:id/event`), então esse sinal já terá um dono; se ele existir, esta tarefa reaproveita em vez de criar outro. Corrida a tratar: no Android, o aviso do toque pode chegar um instante depois de a tela montar; por isso a folha espera a faixa carregar e mais uma pequena folga antes de decidir (a confirmar em aparelho).
- **O aviso "Como você está nesta tarde?"** (`G.como-esta`, de `catalogo-completo`) é a exceção natural: tocar nele abre o app por um aviso, mas o destino dele é justamente a folha. A tela inicial passa a aceitar um endereço que abre a folha direto; o nome do parâmetro não está em `costuras.md`.
- **A anotação no aparelho é por pessoa**, para duas contas no mesmo aparelho não se atrapalharem. Se o sistema limpar o armazenamento, o pior que acontece é a folha aparecer uma vez a mais.
- **Dia e faixa vêm do relógio do aparelho** (`useEmotionClock`), como o registro de hoje. `costuras.md` pede horário de São Paulo para as contas de dia; os dois estão no Brasil, então coincidem. A confirmar se algum dos aparelhos usa outro fuso; não é tratado aqui.
- **O formulário tem três passos.** Encurtar a resposta (por exemplo, um toque só na emoção) é decisão do protótipo; a gravação no servidor exige emoção e intensidade (`emotionEntryController.js:22-60`).
- **Peças compartilhadas com Doces.** O pote usa `useEmotionJarPhysics.js` e `useDeviceTilt.js`, que a tela de Doces também usa (`calendario-web/frontend/src/features/doces/JusticeScale.jsx:3-4`). Doces sai em `enxugar-modulos`. Como o pote continua, os dois arquivos **não são apagados** por ninguém, e `radiusForIntensity` fica onde está.
- **Endereços antigos.** Avisos já gravados no sino apontam para `/app/emocoes`, que continua funcionando.
- **Os testes do frontend só cobrem funções puras.** A regra "devo perguntar agora?" é uma função pura com teste; a folha em si é conferida por `npm run build` e pelo roteiro manual.
- **Limites visuais**: 390 px, alvos de toque de 42 px ou mais, contraste AA nos temas e nos modos claro e escuro, respeito a "reduzir movimento" (a folha aparece sem deslizar), e o foco do leitor de tela vai para a folha quando ela abre e volta para onde estava quando fecha.

## Perguntas em aberto

**Respostas do usuário na segunda rodada (17/12/2026).** Onde o texto deste plano disser outra coisa, vale o que está aqui.

- 1: **existe uma pergunta a mais, "de madrugada" (meia-noite às 5h), só dentro do app**; não gera aviso nenhum e não gasta a pergunta da manhã (antes B). Já no plano: Missão 10; o UC7 passa a cobrir a quarta faixa e a ausência de aviso (antes cobria o apagar do pote, que não acontece mais).
- 2: não foi levada ao usuário; vale (A), guardado no aparelho.
- 3: **(C) a tela de Emoções continua existindo, só que mais escondida** (antes B). Já no plano: Missões 7, 8 e 9. Nada do pote nem das abas é apagado.

**1. E quando o app é aberto de madrugada (entre meia-noite e 5h)?**

- **A. Pergunta, como "manhã" do dia novo.** Custo: nenhum; à 1h da manhã o app pergunta "como você está nesta manhã?" e gasta a pergunta da manhã.
- **B. Não pergunta de madrugada.** Custo: nenhum a mais; a pergunta da manhã fica para quando a pessoa acordar.
- **C. Pergunta, mas como "noite" do dia anterior.** Custo: médio; muda a regra de dia e faixa do registro e os testes que existem.
- **Recomendação**: B.
- **Valor provisório**: B.

**2. Onde fica guardado que o app já perguntou nesta faixa?**

- **A. No aparelho.** Custo: nenhum no servidor. Quem usa celular e navegador vê a folha uma vez em cada, a menos que já tenha respondido (aí não vê em nenhum).
- **B. No servidor, por pessoa.** Custo: 2 missões a mais (campo novo nas preferências e a rota aceitar). Dispensar no celular vale também para o navegador.
- **C. Em lugar nenhum; a folha aparece em toda abertura até a pessoa responder.** Custo: nenhum; contraria "some com um toque", porque volta na abertura seguinte.
- **Recomendação**: A.
- **Valor provisório**: A.

**3. Sem a tela de Emoções, o que continua dando para ver?**

- **A. Nada além do popup.** Os registros ficam guardados e alimentam os avisos e o resumo da semana. Custo: o menor; some o histórico, o registro do par e a frase de apoio.
- **B. A folha ganha um "meu dia e histórico" simples**, só de leitura, e o registro do par abre com a frase de apoio. O pote sai. Custo: 1 missão (a 7), reaproveitando peças que já existem.
- **C. A tela continua existindo**, fora da lista de módulos, aberta por um link na folha. Custo: nenhum agora; contraria "Emoções deixa de ser tela" e mantém o pote e as abas para cuidar.
- **Recomendação**: B.
- **Valor provisório**: B.

## Onde cada coisa mora

- **Regra "devo perguntar agora?" e a chave da faixa** — estender `calendario-web/frontend/src/features/emocoes/emocoesUtils.js`, com teste em `emocoesUtils.test.js`; reaproveitar `currentPeriod`, `toDayKey` e `PERIOD_QUESTIONS`.
- **Anotação "já perguntei"** — nova, pequena, no mesmo lugar que guarda a sessão no aparelho (`calendario-web/frontend/src/services/session.js`, de `sessao-login`; hoje a guarda está em `calendario-web/frontend/src/services/api.js:18-56`).
- **Sinal "abriu por um aviso"** — novo, um ponto só, alimentado por `calendario-web/frontend/src/hooks/useFcmRegistration.js` e pelo endereço de entrada; reaproveitar o que `entrega-de-avisos` ou `medir-avisos` já tiverem criado para isso.
- **Folha** — reaproveitar `EmotionBottomSheet.jsx` (fecha com toque fora e com Esc) e `EmotionEntryForm.jsx` (recebe dia, faixa e o que fazer ao salvar).
- **Relógio** — reaproveitar `calendario-web/frontend/src/hooks/useEmotionClock.js`.
- **Quem decide e mostra** — novo, pequeno, em `calendario-web/frontend/src/features/inicio/` (pasta de `chat-inicio`), no lugar reservado depois de a faixa carregar.
- **"Já registrou nesta faixa?"** — reaproveitar `api.getEmotionEntries`, que já filtra por pessoa, dia e faixa (`emotionEntryController.js:11-20`).
- **Meu dia, histórico e detalhe do registro** — ficam na tela de Emoções, sem mudança; a folha só ganha o link "ver meu histórico".
- **Endereço dos avisos de humor** — estender onde o aviso é montado: hoje `emotionEntryController.js:53-59` e os pontos de editar e apagar do mesmo arquivo; depois de `catalogo-completo`, o tipo `E.humor` do catálogo.
- **Esconder a tela** — tirar a entrada em `calendario-web/frontend/src/constants/appModules.js:7`; a rota em `calendario-web/frontend/src/App.jsx:51` e a seção em `calendario-web/frontend/src/components/layout/appSections.js:10` ficam.
- **Faixa "de madrugada"** — estender `currentPeriod` em `emocoesUtils.js` e a lista de faixas aceitas pelo registro no servidor (`emotionEntryController.js` e o modelo `EmotionEntry`); onde o aviso de humor é montado, a faixa nova não gera aviso.
- **Nada é apagado** da tela de Emoções, do pote nem dos estilos.

## Especificação de tela

**Antes das missões de tela (da 4 em diante) existe um protótipo descartável, que o dono do projeto precisa aprovar.** Página solta sobre uma cópia parada da tela inicial, com dados de mentira, sem servidor, nos tokens reais, em claro e escuro, em 390 px e numa largura de tablet. A variação escolhida e os ajustes ficam anotados neste arquivo antes da missão 4.

Comum às três variações: a folha sobe por baixo depois de a faixa "hoje" aparecer; o título é a pergunta da faixa ("Como você está nesta tarde?"); um toque fora fecha; nenhum campo de texto abre o teclado sozinho; a faixa "hoje" continua visível atrás.

- **Variação A — o formulário de hoje dentro da folha.** Os três passos que já existem: emoção, intensidade, motivo. Vale mostrar porque não muda o que a pessoa já conhece e é a mais barata.
- **Variação B — um toque e pronto.** A folha mostra as emoções mais usadas pela pessoa em botões grandes e um "outras". Um toque grava com intensidade média; a folha oferece "contar mais" (intensidade e motivo) antes de fechar. Vale mostrar porque a pergunta aparece três vezes por dia e precisa custar um toque.
- **Variação C — tira pequena que cresce.** Aparece só uma tira baixa, com a pergunta e uma fileira de emoções; tocar numa emoção abre a folha inteira para completar; tocar fora ou deslizar para baixo dispensa. Vale mostrar porque cobre menos a tela e incomoda menos quem só quer ver o dia.

O protótipo precisa responder: quantos toques custa responder; como fica com o teclado fechado e a conversa atrás; onde fica o link "ver meu histórico" (pergunta 3); como o registro do par aparece ao tocar no aviso de humor; como a folha se comporta com "reduzir movimento".

## Plano de testes

Frontend (vitest, funções puras em `calendario-web/frontend/src/features/emocoes/emocoesUtils.test.js`, arquivo que já existe):

- **UC1** — chave da faixa: 11:59 é manhã, 12:00 é tarde, 18:00 é noite, e a chave muda com o dia; 03:00 é madrugada, com chave própria. Missão 1.
- **UC2** — "devo perguntar agora?": sim na primeira vinda à frente da faixa; não se a anotação já é desta faixa; não se já existe registro da pessoa na faixa; não se abriu por um aviso; não se há outra folha aberta; de madrugada, sim, uma vez, pela faixa própria. Missão 1.
- **UC3** — abriu por aviso ou tinha algo por cima: a decisão é "não", e a anotação não é gravada (a próxima vinda à frente pergunta). Missão 1.
- **UC4** — a anotação é por pessoa: a da Maria não impede a pergunta ao Victor no mesmo aparelho; anotação ilegível é tratada como ausente. Missão 1.
- **UC5** — sinal "abriu por um aviso": verdadeiro com o endereço de entrada trazendo o item de um aviso, verdadeiro quando o ouvinte do Android avisou, falso numa abertura comum; o endereço que pede a folha de emoções abre a folha mesmo vindo de aviso. Arquivo de teste ao lado da função nova. Missão 2.
- **UC7** — faixa "de madrugada": entre meia-noite e 5h a regra devolve a faixa nova; a folha pergunta uma vez nela e não gasta a pergunta da manhã; o registro aceita a quarta faixa; registrar nela não gera aviso ao par. Missão 10.

Backend (jest, banco de mentira em memória):

- **UC6** — o aviso de "como você está" abre a folha na tela inicial; o aviso ao par gerado ao registrar ou mudar uma emoção abre o registro na tela de Emoções, que continua existindo. `calendario-web/backend/tests/integration/controllers/emotionEntryController.test.js` (ou o teste do tipo `E.humor`, se `catalogo-completo` já existir). Missão 8.

Testes que já existem e precisam continuar passando: `emocoesUtils.test.js` inteiro (os três casos de `currentPeriod`, linhas 15-29; se algum deles testar horário antes das 5h como manhã, é ajustado para madrugada na Missão 10), `calendario-web/frontend/src/constants/emotions.test.js`, `features/inicio/inicioUtils.test.js` (de `chat-inicio`) e os demais do frontend; no backend, `emotionEntryController.test.js` (todos os casos) e `weeklySummaryController.test.js`. O `npm run build` do frontend precisa passar em todas as missões de tela.

Só em aparelho (roteiro manual): abrir pelo toque num aviso com o app fechado e com o app na memória, no Android e na web; voltar ao app depois da virada de faixa.

## Missões

- [x] Missão 1: Frontend — regras puras: chave da faixa, "devo perguntar agora?" e a anotação "já perguntei" por pessoa — verify: test (UC1, UC2, UC3, UC4) — feita em 18/12/2026: `periodSlot`, `askQuestion`, `shouldAskEmotion`, `createAskedStore` e `decideEmotionAsk` em `emocoesUtils.js`; `currentPeriod` já ganhou a madrugada aqui (o UC1 pede), e o teste antigo "a madrugada conta como manhã" virou "meia-noite às 4h59 é madrugada"
- [x] Missão 2: Frontend — sinal único "o app abriu por um aviso", para Android e web, e o endereço que abre a folha direto — verify: test (UC5) — feita em 18/12/2026: `frontend/src/lib/noticeOpen.js` (`noticeSignal`, `openedByNoticeFrom`, `wantsEmotionSheet`, `withNoticeMark`). O código de hoje já tinha `state.fromNotice` no Android (`useFcmRegistration.js`, de `medir-avisos`), que continua; o ouvinte agora também marca `noticeSignal` e foi ligado antes de pedir permissão (para o toque com o app fechado chegar cedo). Na web o plano estava defasado: muitos avisos apontam para `/app` sem `?item=`, então o `sw.js` passou a abrir o endereço do aviso com a marca `de=aviso`. O sinal vale até o app sair da tela. Endereço da folha direto: `/app?emocao=1`
- [x] Missão 3: Frontend — protótipo descartável com as três variações, aprovado pelo dono e com a escolha anotada neste arquivo — verify: build — **pulada** (18/12/2026): por ordem do dono, nesta rodada só o funcional; o visual será refeito depois. Ficou a variação A (o formulário de três passos dentro da folha), a mais barata e sem decisão nova
- [x] Missão 4: Frontend — a folha aparece na tela inicial depois de a faixa "hoje" carregar, na primeira abertura da faixa, e some com um toque — verify: build — `features/inicio/useEmotionAsk.js` (decide) e `FolhaEmocao.jsx` (mostra), sobre `EmotionBottomSheet` e `EmotionEntryForm`. Folga de 1,5 s antes de decidir. Corrigido de passagem: as variáveis de cor `--emo-*` só existiam dentro da tela de Emoções, então a folha do "Como estou" na tela inicial ficava sem fundo; agora valem também nas folhas
- [x] Missão 5: Frontend — a conferência roda também ao voltar para o app, e a folha nunca aparece por cima de outra coisa — verify: build — "por cima" = qualquer peça na pilha do voltar (`backStack.size()`, novo, com teste), campo de texto com foco, pergunta do robô em aberto, resposta ligada em andamento ou mensagem sendo enviada
- [x] Missão 6: Frontend — responder pela folha grava, fecha e avisa; o botão "Como estou" abre a mesma folha — verify: build — `AtalhosRapidos` perdeu a folha própria e chama `onEmotion`
- [x] Missão 7: Frontend — a folha ganha o link "ver meu histórico", que abre a tela de Emoções (ela continua existindo); o registro do par com a frase de apoio abre pelo endereço do aviso — verify: build — o link está em `FolhaEmocao.jsx`; `readItemLink` ganhou o tipo `emotion` (com teste) e `EmocoesPage` abre o detalhe do registro de `?item=` na visão de quem registrou
- [x] Missão 8: Backend — conferir para onde apontam os avisos de humor: o de "como você está" abre a folha na tela inicial; o do humor do par abre o registro dele na tela de Emoções — verify: test (UC6) — `G.como-esta` (já existia, de `catalogo-completo`, em `services/notify/sources/bot.js`) passou de `/app/emocoes` para `/app?emocao=1`; `E.humor` e `E.apoio` (em `sources/couple.js` e no controller) já apontavam para `/app/emocoes?item=<id>`, agora com teste. Os testes ficaram em `botTypes.test.js` e `partnerRoutes.test.js`, onde moram os tipos, e não em `emotionEntryController.test.js`
- [x] Missão 9: Frontend — a tela de Emoções fica escondida: sai da lista de módulos e dos atalhos, mas a rota, o pote e as abas continuam — verify: build — saiu de `APP_MODULES` (folha "A casa" e barra lateral); os links do Resumo da Semana para `/app/emocoes` ficam (a tela continua)
- [x] Missão 10: Full-stack — faixa "de madrugada" (meia-noite às 5h): o registro aceita a quarta faixa, a folha pergunta uma vez nela sem gastar a da manhã, e essa resposta não gera aviso nenhum — verify: test (UC7) — o relógio da tela ganhou a faixa na Missão 1; aqui o modelo `EmotionEntry` passou a aceitá-la. O controller já não avisava o par de madrugada (veio de `catalogo-completo`); agora há teste. A tela de Emoções só mostra a madrugada no resumo do dia quando há registro nela
- [x] Missão 11: Frontend — acabamento (visual feito no redesenho "Lagoa" de 20/12/2026: folha de 34 px com alça, véu no musgo do tema, fechar/voltar redondos de 44 px, título no musgo; falta só conferir em aparelho): temas, claro e escuro, 390 px, tablet, leitor de tela, voltar do Android e "reduzir movimento" — verify: build — **a parte visual espera o redesenho** (ordem do dono: só o funcional). O que já vem das peças reaproveitadas: o voltar do Android e o Esc fecham (`useDialogFocus`/`useCloseOnBack`), o foco vai para a folha e volta ao fechar, "reduzir movimento" corta o deslize (`emocoes.css`), o link tem 44 px de altura. Conferido em 390 px no navegador
- [x] Missão 12: Full-stack — conferência final: testes do backend, testes do frontend e build — verify: build — backend 1790 → 1794, frontend 284 → 312, build sem erro

## Resultado da execução (19/12/2026)

- Testes: backend 1794 (4 novos: destino de `G.como-esta`, sem pergunta de madrugada, destino de `E.humor`, madrugada aceita e sem aviso); frontend 312 (28 novos: regras da folha, sinal do aviso, `backStack.size`, item de emoção). Build sem erro.
- Conferência no navegador, banco em memória, servidor na 3100 e telas na 5599, em 390 px: 17 de 17. A folha subiu sozinha (era madrugada: "Como você está nesta madrugada?"), sem foco em campo de texto; Esc e toque fora fecham; não volta na mesma faixa; aberto com a marca de aviso não aparece nem anota, e a abertura seguinte pelo ícone aparece; `/app?emocao=1` abre a folha; "Como estou" abre a mesma; com registro na faixa não aparece; o servidor aceita madrugada; Emoções sumiu da lista; `/app/emocoes?item=<id>` abre o detalhe; nenhum erro de página.
- **Defasagens do plano, seguidas pelo código:**
  - O sinal "abriu por aviso" já existia em parte (`state.fromNotice`, de `medir-avisos`); na web o endereço sozinho não bastava, porque vários avisos apontam para `/app` sem `?item=`. Ver Missão 2.
  - `G.como-esta` e a recusa de aviso de madrugada no controller já existiam (de `catalogo-completo`); só o destino e o modelo mudaram.
  - O robô ainda **não registra emoção**: `createEmotionEntry` existe só como tipo de ação da Entrega 2 em `services/bot/actionTypes.js`, sem ação em `services/actions/`. Nada a costurar aqui; quando existir, deve usar a mesma faixa (`madrugada` incluída), e o registro feito pelo robô já impede a folha na faixa, porque a regra consulta o servidor.
- **Pendente:**
  - Em aparelho: abrir pelo toque num aviso no Android com o app fechado e com o app na memória (a folga de 1,5 s basta?), e voltar ao app depois da virada de faixa.
  - Visual da folha: feito no redesenho "Lagoa" (`docs/tasks/redesenho/`).
  - Se a aba já está exatamente no endereço do aviso, o navegador só foca a aba, sem a marca; nesse caso raro a folha pode aparecer.

## Como saber que ficou pronto

1. Abrir o app de manhã pelo ícone: a faixa "hoje" aparece primeiro; logo depois sobe a folha com "Como você está nesta manhã?". Tocar fora: ela some.
2. Fechar e abrir de novo, ainda de manhã: a folha não aparece.
3. Abrir à tarde: a folha aparece de novo. Responder: o registro é gravado, a folha fecha, e o par recebe o aviso.
4. À noite, tocar num aviso qualquer do app para abrir: a folha não aparece. Abrir depois pelo ícone, ainda à noite: aparece.
5. Registrar pelo botão "Como estou" antes de a folha aparecer numa faixa: naquela faixa a folha não aparece mais.
6. Conferir que o módulo Emoções sumiu da lista, que o link "ver meu histórico" da folha abre a tela de Emoções com o pote e os registros antigos, e que o endereço antigo continua abrindo.
7. Abrir o app à 1h da manhã: a folha pergunta "Como você está nesta madrugada?". Responder: o registro é gravado e o par **não** recebe aviso. Abrir de novo às 8h: a pergunta da manhã aparece normalmente.

## Riscos

- **A folha três vezes por dia irrita.** Corte: ela some com um toque e só aparece uma vez por faixa; se ainda incomodar, entra uma chave em Configurações para desligar, junto de `ajustes-de-avisos`.
- **O sinal "abriu por um aviso" falha no Android** (chega depois de a folha decidir). Corte: a folga antes de decidir; se não bastar, a folha passa a aparecer só depois de alguns segundos de tela parada.
- **A folha disputa a tela com o teclado ou com a pergunta do robô.** Corte: a regra "nunca por cima de outra coisa"; na dúvida, não aparece naquela abertura.
- **Pergunta em dobro com o aviso `G.como-esta`.** Corte: o aviso é cancelado quando já há registro na faixa (regra do catálogo); e a folha não aparece quando o app abre por ele, porque o aviso já abre a folha.
- **Tirar a tela apaga uma peça que Doces ainda usa.** Corte: os dois arquivos compartilhados só saem em quem rodar por último; a missão 10 confere por busca antes de apagar.
- **`chat-inicio` deixou o lugar da folha de outro jeito.** Corte: só o componente pequeno de `features/inicio/` conhece esse encaixe.

## Entrega para as próximas

Conferido com `docs/roadmaps/app-ativo/costuras.md`:

- Usa `frontend/src/features/inicio/` e `frontend/src/services/session.js` com os nomes de lá, e o endereço do item no formato de lá (`?item=<id>`).
- Faltam em `costuras.md`:
  - o sinal "o app abriu por um aviso" (quem o oferece e com que nome);
  - o endereço que abre a folha de emoções direto na tela inicial, de que o aviso `G.como-esta` precisa;
  - a anotação "já perguntei nesta faixa" (fica no aparelho; não é nome compartilhado, mas `ajustes-de-avisos` pode querer uma chave para desligar a folha).
- Para `catalogo-completo`: o destino do toque em `E.humor` (registro do par na tela de Emoções, que continua) e em `G.como-esta` (a folha); as faixas da folha são as do registro, e a faixa "de madrugada" não gera aviso nenhum.
- Para `enxugar-modulos`: o módulo Emoções já saiu da lista e das rotas; restam, para quem rodar por último, `useEmotionJarPhysics.js` e `useDeviceTilt.js`. O resumo da semana continua lendo Emoções.
- Para `texto-por-ia` e `medir-avisos`: mais registros de humor por dia, com a faixa certa.

## Aparência

Segue a ordem de [visual.md](../../roadmaps/app-ativo/visual.md): capturas "antes", protótipo, construção, movimento, acabamento e revisão final. Skills além do padrão nesta tarefa: `motion-design`, `runtime-ux-audit`. A tarefa só fica pronta com as capturas "depois" e sem achado que bloqueie.

## Fora do escopo

- O aviso de humor do par dizendo qual foi, e o aviso "Como você está?" (`catalogo-completo`).
- Mudar as emoções, os motivos ou o que o registro guarda.
- Apagar registros de emoção.
- Uma chave para desligar a folha (pode entrar com `ajustes-de-avisos`).
- Registrar humor pela conversa com o robô.
- Corrigir dia e faixa para o horário de São Paulo quando o aparelho está em outro fuso.

## Mudança depois da entrega

- ~~**22/12/2026: o dono pediu para tirar o pote**~~ (pedido entendido errado; ver a linha abaixo). (antes a decisão era mantê-lo). Saíram `EmotionJar.jsx`, `useEmotionJarPhysics.js`, `useDeviceTilt.js`, `usePrefersReducedMotion.js` (só o pote usava), `describeJar`, as bolinhas de resumo e os estilos do pote. Ficam o registro (folha "Como estou" e o botão da tela) e o histórico em lista. `radiusForIntensity` foi para `emocoesUtils.js` (a prévia da intensidade usa). Na tela, a visão do par diz "Você está vendo o dia de X."; os botões "Meu/par" e o do histórico ganharam 44 px.
- **22/12/2026: o pote volta, visível só depois de marcar a emoção do dia, com as emoções dos dois.** Voltaram `EmotionJar.jsx`, `useEmotionJarPhysics.js`, `useDeviceTilt.js`, `usePrefersReducedMotion.js`, `describeJar` e os estilos. Regra em `todayJar` (`emocoesUtils.js`): quem já marcou hoje vê o pote com as emoções dos dois; quem não marcou vê um convite no lugar, sem nada do par. Novo `PoteDoDia.jsx` usado na folha "Como estou" (depois de salvar, a folha mostra o pote e o botão "Pronto"; vale também quando a folha vem de um aviso) e na tela `/app/emocoes` (o histórico em lista segue igual). Os dados vêm de `GET /emotion-entries?day=` (os dois, sem mudar o backend). Com "reduzir movimento", o pote fica parado. Capturas: `docs/tasks/redesenho/capturas/emocao-antes-*.png` e `emocao-depois-*.png`.
