# Tarefa: Botões no aviso ("Feito", "Adiar 1h", "Responder")

**Status**: Missões 1 a 15 feitas; falta a 16 (aparelho), e o APK ainda não foi compilado (sem Android na máquina: compila no GitHub depois dos secrets) · **Tipo**: Full-stack (servidor, telas e código nativo do Android) · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 1 · **Depende de**: fila-de-avisos (no roadmap); a Missão 15 também precisa de avisos-essenciais e acoes-do-robo (ver Restrições)

## Problema

Hoje um aviso só serve para ser lido. Para marcar a tarefa como feita, a pessoa precisa tocar no aviso, esperar o app abrir, achar o item e marcar. Com 30 a 40 avisos por dia isso é trabalho demais, e o aviso vira ruído. No celular os avisos chegam sem nenhum botão, e no servidor não existe uma porta para receber "feito" vindo de um aviso.

## Como funciona hoje

Caso concreto: chega o aviso "Hora de Academia" no celular do Victor, com o app fechado.

1. O servidor manda ao Firebase um **aviso pronto**: título e texto (`calendario-web/backend/src/services/fcmService.js:44`), mais um único dado, o endereço de uma tela (`:45`).
2. Com o app fechado, quem desenha esse aviso na tela é o próprio Android, sem rodar nenhuma linha do nosso app. Por isso não há como pôr botão.
3. O Victor toca no aviso. O app abre e o ouvinte de toque leva para a tela de hábitos (`frontend/src/hooks/useFcmRegistration.js:48-51`).
4. Ele acha o hábito e marca. A regra de marcar mora dentro da rota (`backend/src/controllers/habitCheckinController.js:24-109`).

Outros pontos lidos:

- De código nativo próprio o app só tem uma classe vazia (`frontend/android/app/src/main/java/com/appcasal/mobile/MainActivity.java:5`). O arquivo de declarações do Android só registra essa tela e o ícone e a cor do aviso (`frontend/android/app/src/main/AndroidManifest.xml:12-25` e `:37-42`).
- Quem recebe as mensagens do Firebase é uma peça do plugin instalado (`frontend/node_modules/@capacitor/push-notifications/android/src/main/java/com/capacitorjs/plugins/pushnotifications/MessagingService.java`). Ela só repassa a mensagem às telas; se o app estiver fechado, guarda a mensagem na memória e não mostra nada (`PushNotificationsPlugin.java:225-232`). Ela só desenha um aviso quando a mensagem traz a parte "aviso pronto" e o app está aberto (`:245-283`), e sem botões.
- No navegador, o programa que recebe o aviso mostra título, texto e ícone, sem botões (`frontend/public/sw.js:16-20`), e o toque abre a raiz do site (`:24-27`).
- As rotas de avisos só listam e marcam como lido (`backend/src/routes/notificationRoutes.js:9-12`), e todas pedem a sessão (`:7`).
- A rota de concluir tarefa **alterna** o estado (`backend/src/controllers/taskItemController.js:252`): chamada duas vezes, desmarca. Um botão tocado duas vezes não pode fazer isso.
- A sessão é guardada no navegador e, no Android, também na gaveta nativa do aparelho, na chave `calendario_token` (`frontend/src/services/api.js:6` e `:22-25`). Essa gaveta é o arquivo `CapacitorStorage` (`frontend/node_modules/@capacitor/preferences/android/src/main/java/com/capacitorjs/plugins/preferences/PreferencesConfiguration.java:9`), que o código nativo consegue ler.
- O APK é gerado à mão por um fluxo do GitHub, em modo de depuração (`.github/workflows/build-android.yml`). A versão do app é 1 (`frontend/android/app/build.gradle:10`) e não há assinatura fixa configurada nesse arquivo.

### As duas formas de o Android receber um aviso

- **Aviso pronto**: o servidor manda o título e o texto. O Android mostra sozinho, mesmo com o app fechado. É o mais confiável e o mais limitado: o app não participa, então não há botão, campo de resposta nem conferência de validade.
- **Só dados**: o servidor manda só as informações (qual aviso, qual item, quais botões). O Android acorda um pedaço do nosso app por alguns segundos, e é esse pedaço que monta o aviso. Como é o app que monta, ele pode pôr botões, um campo de resposta, a etiqueta, e descartar o que já venceu.

Botão exige a segunda forma, porque só o app sabe desenhar o botão e o que fazer quando ele é tocado. As duas formas não se misturam: se a mensagem trouxer "aviso pronto" junto com os dados, o Android desenha sozinho quando o app está fechado, e os botões não aparecem. Hoje o app usa a primeira, e a peça que receberia a segunda não mostra nada com o app fechado. Por isso esta tarefa precisa de código nativo e de um APK novo.

## Resultado

- Os avisos que pedem ação chegam com botões. No Android, até três; no navegador, até dois (limite do Chrome).
- **"Feito"** conclui a tarefa ou marca o hábito sem abrir o app. O aviso some e os outros avisos pendentes daquele item são cancelados.
- **"Adiar 1h"** faz o mesmo aviso voltar uma hora depois, uma vez só por toque.
- **"Responder"** abre um campo de texto no próprio aviso; o que a pessoa escreve chega ao servidor. Na Entrega 1 nenhum aviso real usa esse botão (a pergunta do robô é de `catalogo-completo`); o caminho fica pronto e testado.
- Existe a rota `POST /api/notifications/:id/action`, que recebe a ação. Tocar duas vezes dá o mesmo resultado de tocar uma.
- Sem internet, acontecem as duas coisas: o aviso diz na hora que ainda não registrou, e o celular tenta de novo sozinho quando a internet voltar. Quando consegue, o aviso some; se o aviso já não valer mais, ele diz isso.
- Quando a ação não pode ser feita por outro motivo (sessão vencida, aviso que já não vale), o aviso diz isso e o toque abre o item no app.
- Celular com o APK antigo continua recebendo "aviso pronto", sem botões, até ser atualizado. Ninguém fica sem aviso na troca.

## Decisões já tomadas

- Agir pelo aviso: "Feito", "Adiar 1h" e "Responder" na própria notificação, no Android com código nativo e na web, **desde o início** (roadmap, "Notificações"; o usuário escolheu "botões nativos desde o início").
- A rota é `POST /api/notifications/:id/action` (`costuras.md`).
- No Android, os botões leem a sessão da gaveta nativa, chave `calendario_token`, mantida atualizada por `frontend/src/services/session.js` (`costuras.md`, "Sessão e servidor"; tarefa `sessao-login`).
- O "Feito" usa as ações de `services/actions/` (`completeTask`, `checkinHabit`), que avisam a fila por `itemChanged` (`costuras.md`).
- As telas e o código nativo chamam o servidor pelo endereço das telas somado a `/api`, que a Vercel repassa para a VPS (plano de `servidor-na-vps`).
- Testar em aparelho real o que a leitura do código não mostra: app encerrado e economia de bateria, agrupamento automático, som reduzido em rajadas, permissão no Android 13 ou mais novo (roadmap, "A decidir dentro das tarefas").
- O compromisso não tem "feito" (roadmap, "A rotina conectada").
- O APK novo chega por assinatura fixa no fluxo que o gera, por não custar dinheiro (resposta do usuário em 17/12/2026).
- Hábito de quantidade: o botão do aviso é "Abrir" (resposta do usuário em 17/12/2026).
- "Feito" sem internet: o aviso avisa que não registrou e o celular tenta de novo sozinho (resposta do usuário em 17/12/2026).
- O aviso "foi?" saiu da Entrega 1 e vai completo para a Entrega 2, junto com a rotina (`habito-tarefa`). Os botões "Fui" e "Não fui" vão com ele.

## Restrições e notas

- **O `:id` da rota é o identificador do aviso na fila (`NotificationJob`)**, não o do histórico do sino. A rota `PATCH /api/notifications/:id/read`, que já existe, usa o histórico (`Notification`). Mesmo prefixo, registros diferentes.
- **A rota fica atrás do porteiro de sessão**, como as outras de avisos, e só aceita a ação de quem recebeu o aviso. Recusa de sessão segue o código `SESSION_INVALID` de `sessao-login`; nesse caso o aviso vira "abra o app para concluir".
- **O que cada botão faz mora no `catalog`.** Cada tipo declara até três botões (código e rótulo) e o que fazer em cada um. Códigos padrão: `done`, `snooze`, `reply`. A rota é genérica: confere, chama o tipo, marca o aviso como respondido, e aceita códigos novos sem mudar. O quarto código, `no` ("Não fui"), nasce na Entrega 2 junto com o aviso "foi?" (`habito-tarefa`).
- **Dependências de verdade.** Sem `services/actions/` o "Feito" teria de copiar as regras que hoje moram nas rotas; sem os tipos de `avisos-essenciais` não há aviso real para receber botão. Ordem recomendada: `avisos-essenciais` e `acoes-do-robo` antes desta. Se esta vier antes, as Missões 1 a 14 andam com o tipo de teste da fila (`G.teste`) e a Missão 15 espera.
- **"Feito" pede um estado, não alterna.** Para tarefa, usa `completeTask` pedindo "concluída" (o plano de `acoes-do-robo` garante que repetir não desmarca). Para hábito, um segundo toque encontra a marcação do dia e responde "já estava feito".
- **Quem pode ter "Feito" na Entrega 1**: hábito simples (marca sim ou não) dos tipos individual, de casal e espelhado; e o aviso de fim de período quando resta uma tarefa só. Hábito de quantidade (copos de água) e hábito com etapas não têm como ser concluídos com um toque: o botão vira "Abrir" (ver pergunta 2).
- **"Adiar 1h" respeita o limite do tipo.** Cada tipo diz até quando faz sentido adiar (o hábito, até o fim do dia). Passou do limite, o botão não aparece ou a rota responde "não dá mais para adiar". Um adiamento pedido pela pessoa fura a distância mínima da fila, mas não o silêncio da noite (22h às 4h30): se cair dentro dele, a rota responde que não dá. No máximo três adiamentos por aviso.
- **Sem internet: avisar e tentar de novo.** O toque no botão troca o texto do aviso para "Sem internet. Vou registrar quando a conexão voltar." e entrega o pedido a uma peça do Android que só roda quando há rede (o agendador de trabalhos do sistema; qual peça exatamente e como ela se comporta com economia de bateria: a confirmar no primeiro APK). Regras: o pedido guardado leva o identificador do aviso e o código do botão; a rota já dá o mesmo resultado se for chamada duas vezes, então repetir é seguro; a nova tentativa para quando o servidor responde (qualquer resposta) ou quando a validade do aviso acaba; se o servidor responder "esse aviso não vale mais", o aviso mostra isso em vez de sumir. Vale para "Feito" e "Adiar 1h"; no "Responder", o texto digitado é guardado junto.
- **Sem internet no navegador.** A nova tentativa automática depende de um recurso que só alguns navegadores têm (sincronização em segundo plano; onde existe: a confirmar no teste em navegador real). Onde não existe, o aviso fica na tela dizendo "não deu para registrar; toque para abrir".
- **Celular antigo × celular novo.** O servidor precisa saber qual forma mandar para cada aparelho. O app passa a informar a versão instalada ao registrar o aparelho (as telas leem isso do plugin `@capacitor/app`, já instalado), e o registro do aparelho guarda esse número (campo proposto: `appVersion` em `DeviceToken`). Versão 2 ou maior recebe "só dados"; o resto recebe "aviso pronto".
- **Duas peças querendo receber a mesma mensagem.** O serviço nativo novo herda da peça do plugin, para o registro do aparelho e o aviso às telas continuarem funcionando, e a declaração da peça do plugin precisa ser retirada no arquivo de declarações do Android (como exatamente: a confirmar no build).
- **Toque no corpo do aviso**: o serviço nativo abre a tela principal levando o endereço do item no mesmo formato que o plugin já entende (`PushNotificationsPlugin.java:58-77`), para o ouvinte de toque das telas continuar servindo. Com o app totalmente fechado: a confirmar em aparelho.
- **Sessão no navegador.** O programa do navegador (`sw.js`) não enxerga o lugar onde a sessão fica guardada hoje. `session.js` passa a guardar uma cópia num lugar que ele lê. É uma extensão do módulo de `sessao-login` e não está em `costuras.md`.
- **Botões no navegador não existem em todo lugar.** Chrome e Edge mostram até dois; o campo de resposta só existe no Chrome; Firefox e Safari não mostram botões. Onde não há botão, o toque abre o item, como em `entrega-de-avisos`.
- **"Verify: build" nas missões de Android** quer dizer gerar o APK: o comando `./gradlew assembleDebug` em `calendario-web/frontend/android`, o mesmo do fluxo `.github/workflows/build-android.yml`. O `npm run build` do frontend não compila código nativo. Se a máquina de trabalho não tiver o Android instalado, a verificação é rodar o fluxo no GitHub.
- **Assinatura do APK.** Um APK de depuração gerado numa máquina nova a cada vez tende a ter assinatura diferente, e o Android recusa instalar por cima de um app com outra assinatura: seria preciso desinstalar, perdendo a sessão e o registro do aparelho. Como o APK chega aos celulares (resposta do usuário em 18/12/2026): o assistente gera o APK e o usuário manda o arquivo pelo WhatsApp ou por e-mail; os dois celulares aceitam instalar APK. A primeira instalação com a assinatura fixa exige desinstalar o app atual uma vez.
- **Economia de bateria.** "Só dados" depende de o Android deixar o app acordar. Celulares com economia agressiva (comum em Xiaomi e Samsung) podem segurar essas mensagens com o app encerrado. Os celulares são um Xiaomi e um Samsung (resposta do usuário em 18/12/2026); versão do Android de cada um: a conferir na hora do teste. No Xiaomi, o teste é feito com "início automático" liberado e bateria "sem restrições" para o app; no Samsung, com o app fora da lista de apps em suspensão.
- **Android 13 ou mais novo** pede permissão para mostrar avisos; o plugin já trata o pedido (`PushNotificationsPlugin.java:29` e `:90-98`). A confirmar numa instalação limpa.
- **Medição**: a rota grava a hora da resposta no aviso. "Foi tocado" e "virou feito em 30 minutos" são de `medir-avisos`.

## Perguntas em aberto

As três perguntas abaixo foram respondidas em 17/12/2026. As opções ficam registradas para consulta.

- **Pergunta 1 — respondida:** assinatura fixa no fluxo que gera o APK (opção B), por não custar dinheiro.
- **Pergunta 2 — respondida:** botão "Abrir" (opção A).
- **Pergunta 3 — respondida:** as duas coisas: o aviso diz que não registrou (opção A) e o celular tenta de novo sozinho quando a internet voltar (opção B).

**1. Como o APK novo chega nos dois celulares?**

- **A. Desinstalar e instalar de novo a cada versão.** Custo: nenhum agora; a cada atualização os dois entram de novo na conta e o celular se registra de novo.
- **B. Assinatura fixa no fluxo que gera o APK.** Custo: uma configuração única (criar a chave e guardá-la nos segredos do GitHub, cerca de uma hora, com um passo feito pelo usuário); depois, cada APK instala por cima do anterior. A primeira troca ainda exige desinstalar.
- **C. Loja do Google, em teste interno.** Custo: taxa única da conta de desenvolvedor e a revisão da loja; atualização automática.
- **Recomendação**: B.
- **Decisão**: B (Missão 14).

**2. Hábito de quantidade (por exemplo, copos de água): o que o botão do aviso faz?**

- **A. "Abrir"**: leva ao hábito no app. Custo: nenhum; não resolve com um toque.
- **B. "+1"**: soma uma unidade. Custo: pequeno; fica estranho para unidades como minutos ou mililitros.
- **C. "Responder" com o número.** Custo: maior; depende do campo de resposta, que nem todo navegador tem.
- **Recomendação**: A agora; B depois, só para hábitos em que a pessoa escolher.
- **Decisão**: A.

**3. Tocou "Feito" sem internet. O que acontece?**

- **A. O aviso fica na tela dizendo "não deu para registrar; toque para abrir".** Custo: nenhum a mais.
- **B. O celular tenta de novo sozinho quando a internet voltar.** Custo: uma peça nativa a mais e mais casos para testar em aparelho; a pessoa não sabe na hora se valeu.
- **C. Abre o app na hora.** Custo: nenhum; contraria a ideia de agir sem abrir.
- **Recomendação**: A na primeira versão; B se o teste em aparelho mostrar que a falha é comum.
- **Decisão**: A e B juntas (Missão 13 no Android; Missão 9 no navegador, onde ele permitir).

## Onde cada coisa mora

- **Botões de cada tipo e o que cada um faz** — estender `backend/src/services/notify/catalog.js` (a casca vem de `fila-de-avisos`; os tipos reais, de `avisos-essenciais`).
- **Levar os botões até o aparelho** — estender `deliver` (`services/notify/deliver.js`, de `entrega-de-avisos`): os botões viajam no aviso, e a forma de envio é escolhida pela versão do app.
- **Envio "só dados"** — estender `backend/src/services/fcmService.js`.
- **Versão do app no registro do aparelho** — estender `backend/src/models/DeviceToken.js` e `controllers/pushController.js:35-48`; nas telas, `frontend/src/hooks/useFcmRegistration.js:44-46`.
- **A rota da ação** — estender `backend/src/routes/notificationRoutes.js` e `controllers/notificationController.js`.
- **"Feito"** — reaproveitar `completeTask` e `checkinHabit` de `services/actions/` (tarefa `acoes-do-robo`).
- **Cancelar os outros avisos do item** — reaproveitar: as ações já chamam `itemChanged` da fila.
- **"Adiar"** — reaproveitar `schedule` de `services/notify/queue.js`.
- **"Responder"** — o texto é entregue ao tipo do aviso; o tipo de pergunta do robô (`catalogo-completo`) o repassa a `receive`, de `services/bot/`.
- **Sessão lida pelo código nativo** — reaproveitar a gaveta nativa (`calendario_token`), mantida por `frontend/src/services/session.js` (tarefa `sessao-login`).
- **Sessão lida pelo programa do navegador** — estender `frontend/src/services/session.js` com a cópia.
- **Botões no navegador** — estender `frontend/public/sw.js`.
- **Receber "só dados" e desenhar o aviso no Android** — novo, em `frontend/android/app/src/main/java/com/appcasal/mobile/` (nome proposto: `NoticeMessagingService`), herdando a peça do plugin; declarado em `AndroidManifest.xml`.
- **Tratar o toque nos botões no Android** — novo, na mesma pasta (nome proposto: `NoticeActionReceiver`).
- **Nova tentativa sem internet no Android** — novo, na mesma pasta (nome proposto: `NoticeRetryWorker`), usando o agendador de trabalhos do Android com a condição "tem rede"; a biblioteca precisa entrar em `frontend/android/app/build.gradle` (qual versão: a confirmar no build).
- **Endereço do servidor no código nativo** — reaproveitar o endereço das telas que já está em `frontend/capacitor.config.json:6`, somado a `/api` (como ler esse arquivo pelo código nativo: a confirmar).
- **Canais de som** — reaproveitar os quatro criados em `entrega-de-avisos`.
- **Versão e assinatura do APK** — estender `frontend/android/app/build.gradle` e `.github/workflows/build-android.yml`.

## Plano de testes

No backend (jest; rotas testadas com o mesmo molde de `backend/tests/integration/controllers/eventTime.test.js`: banco em memória e sessão de teste de `tests/helpers/authToken.js`). Arquivos novos: `backend/tests/integration/controllers/notificationAction.test.js` e `backend/tests/unit/services/deliverButtons.test.js`.

- **UC1** — os botões declarados pelo tipo viajam no aviso, no máximo três, com código e rótulo. Missão 1.
- **UC2** — a rota recusa quem não tem sessão e responde "não encontrado" para o aviso de outra pessoa. Missão 2.
- **UC3** — "Feito" num aviso de tarefa conclui a tarefa, marca o aviso como respondido e cancela os outros pendentes do item. Missão 3.
- **UC4** — "Feito" duas vezes dá o mesmo resultado; a tarefa continua concluída e o hábito não ganha marcação em dobro. Missão 3.
- **UC5** — aviso vencido, cancelado ou de item apagado: a rota responde "esse aviso não vale mais" e nada muda. Missão 2.
- **UC6** — "Adiar" cria um aviso novo para dali a 60 minutos e só um; além do limite do tipo, dentro do silêncio ou depois de três adiamentos, recusa. Missão 4.
- **UC7** — "Responder" guarda o texto no aviso e o entrega ao tipo; texto vazio é recusado. Missão 5.
- **UC8** — aparelho com versão 2 recebe "só dados" com os botões; aparelho sem versão recebe "aviso pronto" sem botões. Missão 6.
- **UC9** — os tipos essenciais declaram os botões certos: hábito simples tem "Feito"; hábito de quantidade não tem; fim de período com uma tarefa pendente tem "Feito" e com três não tem. Missão 15.

No frontend (vitest):

- **UC10** — gravar, renovar e apagar a sessão atualiza também a cópia lida pelo programa do navegador. `frontend/src/services/session.test.js` (criado em `sessao-login`). Missão 8.

Já existem e precisam continuar passando: `npm test` em `calendario-web/backend` (em especial `integration/controllers/taskItemController.test.js`, e os testes das ações e das rotas de hábito criados em `acoes-do-robo`) e `npm test` e `npm run build` em `calendario-web/frontend`.

Só em aparelho Android real (verificação manual, Missão 16):

- chegada do aviso "só dados" com o app aberto, em segundo plano, tirado da lista de recentes, depois de reiniciar o celular e com a tela bloqueada há mais de uma hora;
- o mesmo com a economia de bateria ligada;
- "Feito" e "Adiar 1h" sem abrir o app, com a tela bloqueada e desbloqueada;
- "Responder" com o teclado, na tela bloqueada e desbloqueada;
- som nos grupos `atencao` e `casal`, silêncio em `conversa` e `sistema`;
- aviso novo do mesmo item substituindo o anterior;
- quatro ou mais avisos seguidos: como o Android agrupa e se reduz o som;
- pedido de permissão numa instalação limpa, em Android 13 ou mais novo;
- celular em modo avião até passar a validade: o aviso não aparece ao voltar;
- "Feito" em modo avião: o aviso diz que ainda não registrou; ao desligar o modo avião, o hábito aparece marcado sem ninguém tocar em nada, e o aviso some;
- "Feito" em modo avião num aviso que vence antes de a internet voltar: nada é marcado e o aviso diz que não vale mais;
- toque no corpo do aviso abrindo o item, com o app totalmente fechado;
- instalar o APK novo por cima do anterior, sem perder a sessão, recebido pelo WhatsApp ou por e-mail;
- tudo acima nos dois aparelhos: no Xiaomi (com início automático liberado) e no Samsung, com o app fechado há mais de uma hora.

Só em navegador real: botões no Chrome do computador e no Chrome do Android; comportamento sem botões no Firefox.

## Missões

- [x] Missão 1: Backend — cada tipo de aviso declara seus botões no `catalog`, e os botões viajam no aviso por `deliver` — verify: test (UC1)
- [x] Missão 2: Backend — rota `POST /api/notifications/:id/action`: sessão, dono do aviso e "esse aviso não vale mais" — verify: test (UC2, UC5)
- [x] Missão 3: Backend — "Feito": conclui a tarefa ou marca o hábito pelas ações, marca o aviso como respondido, e repetir não desfaz — verify: test (UC3, UC4)
- [x] Missão 4: Backend — "Adiar 1h": o aviso volta em 60 minutos, com os limites do tipo, do silêncio e de três vezes — verify: test (UC6)
- [x] Missão 5: Backend — "Responder": o texto é guardado e entregue ao tipo do aviso — verify: test (UC7)
- [x] Missão 6: Backend — o registro do aparelho guarda a versão do app, e o envio escolhe "só dados" ou "aviso pronto" por aparelho — verify: test (UC8)
- [x] Missão 7: Frontend — o app informa a versão instalada ao registrar o aparelho — verify: build
- [x] Missão 8: Frontend — a sessão ganha uma cópia que o programa do navegador consegue ler — verify: test (UC10)
- [x] Missão 9: Frontend — `sw.js` mostra até dois botões, trata o toque e a resposta chamando a rota; sem internet, diz que não registrou e tenta de novo sozinho onde o navegador permitir; se falhar de vez, abre o item — verify: build
- [x] Missão 10: Android — serviço nativo que recebe "só dados" e desenha o aviso: canal do grupo, etiqueta, validade e toque que abre o item — verify: build (código pronto; o build é no GitHub, depois dos secrets)
- [x] Missão 11: Android — botões "Feito" e "Adiar 1h": o toque chama a rota com a sessão da gaveta nativa, sem abrir o app; o aviso some ou mostra o erro — verify: build (código pronto; o build é no GitHub, depois dos secrets)
- [x] Missão 12: Android — botão "Responder" com campo de texto no próprio aviso — verify: build (código pronto; o build é no GitHub, depois dos secrets)
- [x] Missão 13: Android — sem internet: o aviso diz que ainda não registrou e o celular tenta de novo sozinho quando a conexão voltar, até a validade do aviso — verify: build (código pronto; o build é no GitHub, depois dos secrets)
- [x] Missão 14: Infra — versão 2 do app e assinatura fixa no fluxo que gera o APK — verify: build (código pronto; o build é no GitHub, depois dos secrets)
- [x] Missão 15: Backend — ligar os botões nos tipos essenciais (hábito na hora, sequência em risco, fim de período) — verify: test (UC9)
- [ ] Missão 16: Verificação em aparelho — rodar a lista "só em aparelho" nos dois celulares e no navegador, e anotar o que divergiu — verify: build

### Roteiro da Missão 16 (aberta)

O dono não quer ser consultado para testes no celular: ele instala o APK e avisa se der problema. O roteiro fica para quando ele avisar, ou para quem for conferir:

1. **Antes do primeiro APK novo**: cadastrar os quatro secrets (ver "Assinatura fixa" abaixo) e rodar o fluxo `build-android` no GitHub. O passo "Confere a assinatura do APK" mostra o dono e o SHA-256 do certificado.
2. **Primeira instalação: desinstalar o app antigo uma vez nos dois celulares**, porque a assinatura muda (o APK antigo era assinado com a chave de depuração da máquina do GitHub). Depois instalar o APK novo, entrar na conta e abrir o app uma vez (registra o aparelho com a versão 2 e cria os canais). Daqui em diante, todo APK novo instala por cima.
3. Conferir no banco que o `DeviceToken` do aparelho ficou com `appVersion: 2` (sem isso o servidor continua mandando "aviso pronto", sem botões).
4. Rodar a lista "Só em aparelho Android real" do Plano de testes, nos dois celulares; depois "Como saber que ficou pronto".
5. Pontos que só o aparelho responde (anotar aqui o que divergir): se o Android aceitou trocar a peça do plugin pela `NoticeMessagingService` (o registro do aparelho e o toque no corpo continuam funcionando?); se o toque no corpo abre o item com o app totalmente fechado; se o `WorkManager` roda a nova tentativa no Xiaomi com economia de bateria; se o ícone do sapo aparece na barra de status.
6. Navegador: Chrome do computador e do Android (dois botões, "Responder" com campo), Firefox (sem botões, o toque abre o item); modo avião no Chrome para ver a nova tentativa pela sincronização em segundo plano.

## Como saber que ficou pronto

1. Instalar o APK novo nos dois celulares e abrir o app uma vez. Fechar o app e tirá-lo da lista de recentes.
2. Esperar o aviso de um hábito simples com horário. Na tela bloqueada, tocar "Feito": o aviso some, e ao abrir o app o hábito está marcado.
3. Num aviso de fim de período com uma tarefa pendente, tocar "Adiar 1h": o aviso some e volta uma hora depois.
4. Pedir ao parceiro para concluir a mesma tarefa antes de o aviso adiado voltar: ele não volta.
5. Ligar o modo avião e tocar "Feito" em outro aviso: o aviso diz que ainda não registrou. Desligar o modo avião: em pouco tempo o aviso some e, ao abrir o app, o item está marcado.
6. No Chrome do computador, com a mesma conta e sem o app no celular registrado, receber um aviso com botões e tocar "Feito" sem abrir o site.

## Riscos

- **Economia de bateria segurando "só dados"** com o app encerrado. Corte: a escolha da forma é por aparelho (Missão 6); o celular que não receber volta para "aviso pronto", sem botões, até se achar o ajuste do sistema.
- **Assinatura do APK** obrigando a desinstalar. Corte: fazer a troca uma vez, com assinatura fixa dali em diante (decisão do usuário).
- **Duas peças recebendo a mesma mensagem** (a do plugin e a nova). Corte: descoberto no primeiro APK de teste; se a retirada da declaração do plugin não funcionar, a peça nova substitui a do plugin por completo e repassa o registro do aparelho às telas.
- **Sessão vencida ou ilegível pelo código nativo.** Corte: o aviso vira "abra o app para concluir"; com a sessão de 90 dias de `sessao-login`, deve ser raro.
- **Tempo curto para o toque no botão chamar o servidor** (o Android dá poucos segundos a esse tipo de peça). Corte: prazo de 8 segundos na chamada; estourou, o pedido vai para a nova tentativa automática (Missão 13) e o aviso mostra a mensagem de "ainda não registrei".
- **A nova tentativa não roda** (economia de bateria segurando o agendador, ou o app encerrado à força). Corte: o aviso continua na tela com a mensagem de que não registrou, e o toque no corpo abre o item; nada é marcado em silêncio.
- **A nova tentativa chega tarde demais** e marca um hábito de ontem. Corte: a tentativa para na validade do aviso, e a rota recusa aviso vencido.
- **Cópia da sessão para o navegador mais trabalhosa que o previsto.** Corte: se houver uma aba do app aberta, o `sw.js` pede a ela que faça a chamada; sem aba aberta, o toque no botão abre o app já executando a ação.
- **Android reduzindo o som em rajadas** ou agrupando os avisos de um jeito ruim. Corte: só anotar nesta tarefa; a distância mínima da fila e `medir-avisos` tratam o resto.
- **Tarefa grande** (16 missões, três lugares). Corte por ordem de valor: "Feito" no Android primeiro, depois "Adiar", depois navegador, e "Responder" por último, já que ninguém o usa na Entrega 1.

## Entrega para as próximas

- Rota `POST /api/notifications/:id/action` — nome de `costuras.md`. Recebe o código do botão (`done`, `snooze` ou `reply`; o `no` chega com o "foi?" na Entrega 2) e, em "Responder", o texto. Responde com o estado do aviso e uma frase curta para o aparelho mostrar.
- Contrato de botões no `catalog`: cada tipo declara até três botões e o que cada um faz. `catalogo-completo` usa isso para "Paguei" nas contas e para a resposta à pergunta do robô, que repassa o texto a `receive` de `services/bot/`.
- Código `no` ("Não fui") — fica para `habito-tarefa` (Entrega 2), que cria o aviso "foi?" completo. A rota aceita código novo sem mudança.
- A nova tentativa sem internet no Android (`NoticeRetryWorker`): `medir-avisos` precisa saber que um "feito" pode chegar minutos depois do toque.
- Campo `appVersion` no registro do aparelho (`DeviceToken`) — não está em `costuras.md`.
- Cópia da sessão para o programa do navegador, em `frontend/src/services/session.js` — não está em `costuras.md`.
- Serviço nativo que monta o aviso: daqui em diante dá para acrescentar o que só o app consegue fazer (retirar da tela um aviso que perdeu o sentido, medir a entrega). `medir-avisos` parte daqui.
- Hora da resposta gravada no `NotificationJob`, para `medir-avisos`.
- Fluxo de APK com versão e assinatura fixa, para qualquer tarefa futura com código nativo.

## Decisões tomadas na execução

Execução de 18/12/2026.

- **Contrato no `catalog`**: cada tipo pode declarar `buttons(job, item, now)` (lista de `BUTTONS.done`, `.snooze`, `.reply`, `.open`), `onAction: { done, reply }` (cada um devolve `{ message }`) e `snoozeUntil(job)`. `catalog.buttonsFor` corta em três e tira o "Adiar 1h" quando a volta não cabe no limite do tipo ou o aviso já foi adiado três vezes. O "Adiar" é genérico, da rota (`services/notify/answer.js`). O `open` ("Abrir") só abre o item no aparelho e nunca chama o servidor.
- **O aviso enviado guarda os botões que saíram** (`NotificationJob.actions`). A rota só aceita um botão que saiu naquele aviso; o resto é `400 BAD_ACTION`. Campos novos no `NotificationJob`: `actions`, `answerAction`, `answerText`, `answerMessage`, `snoozeCount` (a hora da resposta usa o `answeredAt` que já existia).
- **Respostas da rota**: `200 { status: 'answered', action, message }`; `404 NOT_FOUND` (não existe ou é de outra pessoa); `410 NOTICE_GONE` (vencido, cancelado, ainda não enviado, item apagado, ou já respondido com outro botão); `400 BAD_ACTION` e `400 EMPTY_REPLY`; `409 SNOOZE_REFUSED` (limite do tipo, silêncio ou três adiamentos); `409 OPEN_APP` (a lista do aviso mudou entre o envio e o toque: com duas tarefas pendentes, não dá para saber qual concluir). Repetir o mesmo botão devolve a mesma resposta guardada.
- **"Feito" já feito**: se o tipo diz que o item já está feito (`isDone`), a resposta é "Já estava feito." sem chamar a ação. No hábito, a segunda marcação recusada pela ação (409) também vira "Já estava feito." (`services/notify/doneActions.js`).
- **Adiamento**: o aviso novo tem a chave `<chave do aviso>:adiar` (tocar duas vezes agenda um só), a mesma etiqueta, o mesmo item e validade = o menor entre "hora nova + validade do tipo" e o limite do tipo. `snoozeCount > 0` fura a distância mínima da fila; o silêncio a rota confere antes (recusa se a volta cair nele).
- **Quem tem "Feito"**: `B.na-hora` para hábito simples individual, de casal ou espelhado; quantidade, etapas (colaborativo) e vez alternada ficam com "Abrir" (o plano listou só os três primeiros; na vez alternada a vez pode mudar entre o envio e o toque). `B.sequencia-em-risco`: "Feito" só com um hábito simples na lista, senão "Abrir"; sem "Adiar" (21h + 1h cai no silêncio). `C.fecha-periodo`: "Feito" com uma tarefa só, senão "Abrir"; "Adiar 1h" até o fim do período, o que com a grade atual (o aviso sai 30 minutos antes do fim) nunca cabe: fica para `ajustes-de-avisos` decidir se o limite deve ser outro. `C.abre-periodo` ficou sem botões (fora da lista da Missão 15).
- **Forma do envio**: `appVersion >= 2` no `DeviceToken` recebe "só dados" (tudo em texto: `title`, `body`, `silent` '1'/'0', `expiresAt` em milissegundos, `buttons` em JSON); o resto continua com "aviso pronto". O app manda a versão lendo o `build` (versionCode) de `@capacitor/app`. Versão que não é inteiro positivo é ignorada (fica vazia).
- **Navegador**: a cópia da sessão fica no Cache Storage (`appcasal-sessao`, endereço `/__sessao__`, com o passe e o endereço da API), gravada em `session.js` ao entrar, renovar e abrir o app, e apagada ao sair; falha nela não impede ninguém de entrar ou sair. O `sw.js` também recebe `buttons` e `expiresAt`. Sem internet, guarda o pedido no Cache Storage (`appcasal-avisos-pendentes`) e usa a sincronização em segundo plano onde existe; onde não existe, mostra "Não deu para registrar. Toque para abrir.".
- **Android**: tudo em `com.appcasal.mobile` — `Notices` (monta o aviso e chama a rota), `NoticeMessagingService` (herda `MessagingService` do plugin; a declaração do plugin sai do manifesto com `tools:node="remove"`), `NoticeActionReceiver` e `NoticeRetryWorker` (WorkManager `2.10.1`, condição "tem rede", espera exponencial a partir de 30 s, um pedido por aviso). O endereço do servidor vem de `assets/capacitor.config.json` (copiado pelo `cap sync`) + `/api`, com o endereço da Vercel como reserva. Prazo da chamada: 4 s para conectar e 4 s para ler. O aviso some sozinho na validade (`setTimeoutAfter`) e não aparece se chegar vencido. Se o canal do grupo ainda não existe (app não aberto desde a instalação), o código nativo cria com os mesmos ids e importância de `notifyChannels.js`. `firebase-messaging 25.0.1` (a mesma do plugin) entrou direto no app, porque a classe herdada precisa dele para compilar.
- **Ícone pequeno do aviso**: silhueta do sapo-robô parado (`public/robo/parado.png`), com a telinha e o vidro dos olhos vazados e o LED e o reflexo em branco, gerada por `scripts/robo/icone-aviso.py` em `drawable-*/ic_stat_sapo.png` (24, 36, 48, 72 e 96 px). Vale para o aviso com botões e, pelo manifesto, para o "aviso pronto". O `ic_stat_heart` antigo ficou no repositório, sem uso. Durante esta execução o dono escolheu o sapo **desenhado** (vetor, modelo C de `scripts/robo/sapo-desenhado.mjs`) como robô final, e o acabamento dele ainda está sendo decidido em outra frente. O ícone ficou da versão em pixel, que é o mesmo personagem (olhos de sapo em cima, telinha, braços) e lê nítido nos 24 px da barra de status; quando o acabamento do modelo C fechar, vale refazer a silhueta a partir dele (trocar a fonte em `icone-aviso.py`, que precisaria de um renderizador de SVG).
- **Assinatura fixa**: a chave foi gerada com `openssl` (não há JDK nem `keytool` nesta máquina), em PKCS12 (AES-256, lido pelo Java 21 do GitHub), alias `appcasal`, validade de 30 anos, mesma senha para o arquivo e para a chave (o PKCS12 exige). Mora em `.secrets-android/` na raiz do repositório (no `.gitignore`), com um `LEIA-ME.txt` com os comandos do `gh`. O fluxo continua gerando o APK de depuração (mesmo caminho do artefato), agora assinado com a chave fixa; sem o secret, o fluxo para em vez de gerar um APK com outra assinatura. `versionCode 2`, `versionName "1.1"`.
- **O dono precisa desinstalar o app antigo uma vez**, nos dois celulares, porque a assinatura muda. Depois disso, cada APK novo instala por cima.
- **Compilação**: não há Android SDK, JDK nem Gradle nesta máquina; o Java foi conferido só na sintaxe (`java-parser`) e a compilação fica para o fluxo do GitHub, depois de cadastrar os secrets. Se o build falhar, o primeiro suspeito é a herança de `MessagingService` (dependência do Firebase) ou a versão do WorkManager.
- **Aparência**: as capturas "antes/depois" e a revisão visual da seção abaixo não foram feitas nesta execução (só o ícone, conferido numa folha em fundo escuro e azul); ficam para quando o APK existir.

## Aparência

Segue a ordem de [visual.md](../../roadmaps/app-ativo/visual.md): capturas "antes", protótipo, construção, movimento, acabamento e revisão final. Skills além do padrão nesta tarefa: `web-asset-generator`, `pixel-art-in-code` (ícone pequeno do aviso e ícone do app, que é refeito a partir do rosto do robô por decisão do dono em 18/12/2026; dependem do rosto do robô, que é a Missão 7b de `chat-inicio` adiantada para o Passo 0 de `visual.md`); teste nos dois aparelhos. A tarefa só fica pronta com as capturas "depois" e sem achado que bloqueie.

## Fora do escopo

- Quais avisos existem e seus textos (`avisos-essenciais`, `catalogo-completo`).
- A pergunta do robô com resposta pelo aviso e o botão "Paguei" das contas (`catalogo-completo`; "pagar parcela" nasce em `acoes-restantes`).
- Medir toque e resultado, e mover horários com base nisso (`medir-avisos`).
- Retirar da tela um aviso já entregue quando o parceiro resolveu o item.
- O aviso "foi?" e os botões "Fui" e "Não fui" (`habito-tarefa`, Entrega 2).
- Fila de vários pedidos guardados sem internet além do que cada aviso carrega (cada aviso guarda só o próprio pedido).
- Publicar o app na loja do Google.
- iPhone.

## Aparelho (18/12/2026)

O dono instalou o APK novo (assinado com a chave fixa, já com o sapo) nos dois celulares e confirmou que está funcionando. Avisos chegam nos dois aparelhos.

## 22/12/2026: botões em quase todos os avisos (decisão A)

O dono viu que quase nenhum aviso chegava com botão (em 3 dias, 7 de ~40, todos só "Abrir"). Decisão A: quase todo aviso ganha botão com ação de verdade.

| Tipo | Botões |
| --- | --- |
| `G.como-esta` | "Bem" (`humor-bem`), "Mais ou menos" (`humor-meio`), "Mal" (`humor-mal`) |
| `C.abre-periodo` e `C.fecha-periodo` | uma tarefa: "Feito" + "Adiar 1h"; várias: "Abrir" + "Adiar 1h" ("Adiar" só enquanto a volta cabe no período) |
| `B.na-hora`, `B.sequencia-em-risco`, `A.foi`, `A.rotina-1h`, `A.rotina-foi`, contas (`D.conta-*`), `G.pergunta` | sem mudança |
| Todos os outros (resumos `H.*`, avisos do par `E.*`, `A.contagem`, filmes `F.*`, `D.pulso`, `B.parcial`, `G.resposta` etc.) | "Abrir" |

- **Humor pelo aviso.** Cada botão registra pela mesma ação da tela (`createEmotionEntry`, via `logMood` em `services/notify/doneActions.js`), no dia e na faixa do aviso: "Bem" = `feliz`, "Mais ou menos" = `indiferente`, "Mal" = `triste`, uma de cada categoria da lista (positiva, neutra, difícil), intensidade 3 (o meio da escala de 1 a 5). O aviso ao par (`E.humor`) sai igual ao registro feito na tela. Se a faixa já tem registro (pelo app ou por outro toque), responde "Já estava registrado." e não grava. Tocar duas vezes o mesmo botão devolve a mesma resposta (regra da rota). Deu certo, o aviso some.
- **"Abrir" de todo tipo sem botão.** Mora em `catalog.buttonsFor`: tipo sem `buttons` sai com `BUTTONS.open`. Leva ao `link` do aviso; não passa pelo servidor.
- **APK.** Não precisa de APK novo: `Notices.java` monta qualquer código vindo no aviso (até três) e o `NoticeActionReceiver` manda qualquer código que não seja `open` para a rota. O `sw.js` faz o mesmo.
- **Navegador.** Mostra só os dois primeiros botões: no "Como você está?" ficam "Bem" e "Mais ou menos"; o "Mal" fica só no Android. O toque no corpo abre a folha de emoções.
- **Testes.** `backend/tests/integration/services/notify/allButtons.test.js`.


## 23/12/2026: um botão por item nos avisos de lista

O dono: "As notificações só têm uma opção em todas, 'Abrir'; não é isso que planejamos." O servidor mandava os botões da decisão A, mas quase todo aviso do dia a dia caía em "Abrir", e os de tarefas com várias tarefas só em "Abrir" + "Adiar".

| Aviso | Botões agora |
| --- | --- |
| `C.abre-periodo` e `C.fecha-periodo` | 1 tarefa: "Feito" (`done:<tarefa>`) + "Adiar 1h" (ou "Abrir" quando o adiar não cabe); 2 tarefas: "✓ A" + "✓ B" + "Adiar 1h" (ou "Ver todas"); 3 ou mais: "✓ A" + "✓ B" + "Ver todas" |
| `H.manha` com tarefas abertas | mesma regra, sem "Adiar": 1: "Feito" + "Abrir"; 2: "✓ A" + "✓ B" + "Ver todas"; 3+: "✓ A" + "✓ B" + "Ver todas". Sem tarefa: "Abrir" |
| `B.sequencia-em-risco` | um "✓" por hábito de um toque (`done:<hábito>`), mesma regra; hábito de quantidade ou etapas não ganha "✓" e faz aparecer "Ver todas" |
| `B.parcial` (meta de quantidade) | "+1 <unidade>" (`plus1:<hábito>`) + "Abrir" |
| `G.como-esta` | sem mudança: "Bem", "Mais ou menos", "Mal" |
| `H.previa` | sem mudança ("Abrir"): as tarefas de amanhã são as diárias, que viram à meia-noite; marcar à noite não serve para amanhã |

- **Código com o id.** `done:<id>` e `plus1:<id>` (`catalog.parseAction`): a rota chama `onAction.done` / `onAction.plus1` com `arg` = o id. Só vale código que o aviso mostrou (`job.actions`); outro id é recusado (400). O `done` sem id dos avisos já enviados continua valendo.
- **Idempotente.** Tocar de novo no mesmo botão devolve a mesma resposta, sem fazer nada (regra da rota). Tarefa já concluída pela tela: "Já estava feita."; hábito já marcado: "Já estava feito.". O "+1" soma uma vez só por aviso.
- **Depois de marcar.** O aparelho tira o aviso (resposta 2xx, como antes). Nos avisos de lista (`followUp: true` no tipo: períodos e sequência em risco), se sobrou item, o aviso volta na rodada seguinte do relógio (até 1 minuto), sem som, com a mesma etiqueta e só com o que falta (`NotificationJob.followUp`; não espera a distância mínima entre avisos). Marcou o último: nada volta.
- **"Ver todas".** É o `open` com outro rótulo: abre o link do aviso, que agora é a folha marcável (`/app?marcar=tarefas-manha`, `/app?marcar=tarefas`, `/app?marcar=habitos`). A tela inicial abre a folha (`FolhaLista`, o mesmo `ListaMarcavel` da resposta do robô) com `GET /api/checklist`. O toque no corpo do aviso leva ao mesmo lugar.
- **APK.** Não precisa de APK novo. `Notices.java` monta qualquer código vindo no aviso (põe o código inteiro no `action` do Intent e no extra `action`) e o `NoticeActionReceiver` manda o código inteiro para a rota; "open" abre o link. O `sw.js` faz o mesmo (mostra só os dois primeiros botões).
- **Captura.** `docs/tasks/redesenho/capturas/aviso-lista-green-light.png` (a folha aberta pelo aviso).
- **Testes.** `backend/tests/integration/services/notify/itemButtons.test.js` (novo); `allButtons.test.js` e `essentialButtons.test.js` com os códigos novos.
