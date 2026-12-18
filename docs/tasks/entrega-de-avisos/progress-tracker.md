# Tarefa: Entrega de avisos (um caminho só para avisar a pessoa)

**Status**: Missões 1 a 13 feitas (18/12/2026); falta a 14, em aparelho, depois da publicação · **Tipo**: Full-stack · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 1 · **Depende de**: nenhuma

## Problema

Hoje o app tem dois "carteiros" que não conversam: um entrega no app do celular (Android) e outro no navegador. Alguns avisos saem pelos dois ao mesmo tempo, e quem tem o app e também ativou o navegador recebe o mesmo aviso duas vezes. Outros saem só pelo navegador, então quem usa só o app do celular nunca recebe o lembrete de compromisso nem o de hábito. Além disso, o aviso chega "cru": não sabe a que item se refere, empilha em vez de substituir o anterior, pode chegar horas atrasado e, ao tocar nele, a pessoa cai na tela inicial em vez de cair no item.

## Como funciona hoje

Caso concreto: a Ana marca um hábito de casal e o Victor tem o app no celular e o navegador do computador com avisos ativados.

1. A rota de marcar hábito chama o "empurrãozinho" (`calendario-web/backend/src/controllers/habitCheckinController.js:104-108`), que chama `notifyPartner` (`backend/src/services/habitNudgeService.js:17-25`).
2. `notifyPartner` grava o aviso no histórico do sino (`backend/src/services/notificationService.js:28`), confere se o Victor desligou esse tipo (`:30-31`) e então envia **pelos dois caminhos, um depois do outro**: navegador (`:33`) e Android (`:34`). O Victor recebe dois avisos iguais.
3. O caminho do Android (`backend/src/services/fcmService.js:42-55`) manda um "aviso pronto" (título e texto), sempre no mesmo canal `appcasal_default` (`:8`, `:49`), com som (`:51`). O único dado que viaja junto é o endereço de uma tela (`:45`), por exemplo `/app/habitos`. Não vai identificador, etiqueta nem prazo de validade.
4. O caminho do navegador (`backend/src/services/pushService.js:28-34`) manda só título e texto, sem prazo: a biblioteca usa o padrão de quatro semanas (`backend/node_modules/web-push/src/web-push-lib.js:13`). Um "faltam 15 minutos" poderia chegar no dia seguinte, quando o computador fosse ligado.
5. No navegador, o programa que recebe o aviso (`calendario-web/frontend/public/sw.js:16-20`) mostra título, texto e ícone. Ao tocar, abre sempre a raiz do site (`sw.js:24-27`).
6. No Android, o toque chama `navigate(link)` (`frontend/src/hooks/useFcmRegistration.js:48-51`), que abre a tela, não o item.

Outros pontos lidos:

- Os lembretes de compromisso (`backend/src/services/reminderService.js:90`) e de hábito (`backend/src/services/habitReminderService.js:59`) usam **só** o caminho do navegador. No app Android esses lembretes não chegam.
- O registro do celular para receber avisos só acontece dentro da moldura das telas internas (`frontend/src/components/layout/AppShell.jsx:44`). A tela inicial fica fora dessa moldura (`frontend/src/App.jsx:47` contra `:48`): quem abre o app e fica na tela inicial não registra o aparelho, e o "ouvinte" do toque no aviso também não existe ali.
- No navegador, ativar avisos é manual: um botão em Configurações (`frontend/src/features/settings/PushNotificationToggle.jsx:29`, usando `frontend/src/hooks/usePushSubscription.js:24-45`).
- Sair da conta não desregistra o aparelho: a função existe (`frontend/src/services/api.js:436-438`) mas ninguém a chama; `logout` só limpa a sessão (`api.js:28-36`). O celular de quem saiu continua recebendo.
- O botão "testar notificação" chama o Android direto (`backend/src/controllers/pushController.js:70`).
- O app Android carrega as telas pela internet (`frontend/capacitor.config.json:5-8`). Por isso mudanças nas telas chegam ao celular sem instalar um APK novo; só código nativo exige APK.

## Resultado

- Existe uma função única, `deliver`, em `backend/src/services/notify/deliver.js`. Todo envio passa por ela.
- Quem tem app e navegador recebe **uma vez**: primeiro tenta o app do celular; o navegador só é usado se nenhum celular recebeu (decisão do usuário em 17/12/2026: só no celular; o navegador é reserva).
- Lembretes de compromisso e de hábito passam a chegar também no app Android.
- Cada aviso carrega: um **identificador** (para depois saber qual foi tocado ou respondido), uma **etiqueta por item** (o aviso novo do mesmo compromisso substitui o anterior na tela em vez de empilhar), uma **validade** (passou do prazo, não é entregue) e o **endereço do item**.
- Tocar no aviso abre o item: o compromisso no dia certo do calendário, o hábito ou a tarefa em destaque na sua tela.
- O aparelho é registrado em qualquer tela depois de entrar, inclusive a inicial. No navegador, quem já deu permissão é reinscrito sozinho; quem não deu vê um convite discreto para ativar.
- No Android existem quatro grupos de som (canais): `atencao` e `casal` tocam; `conversa` e `sistema` chegam em silêncio.
- Sair da conta desregistra o aparelho.

## Decisões já tomadas

- Canal das notificações: push do app, por pessoa (roadmap, "Notificações").
- Som: tocam os avisos que pedem atenção; respostas do chat e avisos simples de uso chegam em silêncio. Os grupos são os quatro de `costuras.md`: `atencao`, `casal`, `conversa`, `sistema`.
- Cada aviso tem identificador, etiqueta por item e validade; o toque abre o item (texto da tarefa no roadmap).
- O servidor vai para a VPS e as telas ficam na Vercel: o endereço do servidor muda, o das telas não.
- Botões no aviso existem desde o início, mas são da tarefa `botoes-no-aviso`. Esta tarefa não muda a forma de o Android receber o aviso.
- Quem tem o app no celular recebe só no celular; o navegador é reserva (resposta do usuário em 17/12/2026).

## Restrições e notas

- **Sem APK novo.** Tudo aqui é servidor e telas. Os canais do Android são criados pelas telas (`PushNotifications.createChannel`, como já é feito em `useFcmRegistration.js:35-42`), e as telas chegam ao celular pela internet. A forma de receber continua "aviso pronto"; a troca para "só dados" é de `botoes-no-aviso`.
- **O canal só existe depois de o app ser aberto uma vez** com as telas novas. Se o servidor mandar para um canal que o celular ainda não criou, o Android usa um canal genérico (comportamento a confirmar em aparelho). Ordem de publicação: telas primeiro, servidor depois; os dois abrem o app uma vez entre uma coisa e outra.
- **No Android, depois de criado, o app não consegue mudar o som de um canal**; só a pessoa muda, nas configurações do sistema. Isso afeta a tarefa `ajustes-de-avisos`: "o que toca e o que não toca" terá de ser feito escolhendo em que grupo cada tipo sai, ou levando a pessoa à tela de canais do Android. Esta tarefa só entrega os quatro grupos e aceita o grupo já decidido por quem chama.
- **Validade tem duas camadas.** (1) `deliver` recusa enviar o que já venceu. (2) O prazo viaja com o envio, para o Firebase e o serviço de push do navegador descartarem o aviso se o aparelho estiver desligado até lá. No navegador não dá para "receber e não mostrar": todo push precisa virar um aviso visível, então a segunda camada é a que vale.
- **Navegador não escolhe som.** Lá, os grupos silenciosos usam a opção "silencioso" do aviso; os outros usam o som padrão do sistema.
- **O programa do navegador (`sw.js`) demora a atualizar** se nada for feito: o novo só assume quando as abas antigas fecham. A versão nova deve assumir na hora (pular a espera).
- `deliver` **não** grava histórico do sino, **não** olha preferências e **não** decide horário. Quem chama decide; `deliver` só entrega e conta o que aconteceu (entregue no Android, entregue no navegador, vencido, sem aparelho, falha).
- O identificador, nesta tarefa, é o que quem chama passar: o registro do sino (`Notification`) para os avisos do parceiro; nada para os lembretes antigos. Quando a fila existir, passa a ser o identificador do `NotificationJob`.
- Chaves do Firebase e do push da web (`FCM_SERVICE_ACCOUNT_JSON`, `VAPID_*`) precisam existir na VPS quando o servidor mudar. É assunto de `servidor-na-vps`; fica anotado aqui porque sem elas `deliver` responde "sem aparelho" em silêncio.
- O ouvinte do toque no Android hoje só existe dentro da moldura interna. Um toque com o app abrindo na tela inicial pode ficar guardado e disparar depois, quando a pessoa entrar em outra tela (a confirmar em aparelho). Subir o registro para a raiz resolve.
- Os testes do frontend só cobrem funções puras (`frontend/vitest.config.js`: ambiente sem navegador, arquivos `src/**/*.test.js`). O `sw.js` fica em `public/` e não entra nos testes: por isso ele deve ficar "burro", só lendo campos que o servidor já mandou prontos.

## Perguntas em aberto

**Pergunta 1 — respondida em 17/12/2026: opção A, só no celular; o navegador é reserva.** As opções ficam registradas para consulta.

**1. Quem tem o app no celular e também ativou avisos no navegador do computador: o aviso toca nos dois?**

- **A. Só no celular** (o navegador vira reserva: só é usado por quem não tem o app, ou quando o celular falhou). Custo: nenhum a mais; no computador não aparece aviso para quem tem o app.
- **B. Em todos os aparelhos.** Custo: nenhum de código; quem tem o app e o Chrome no mesmo celular com avisos ativados recebe em dobro, e com 30 a 40 avisos por dia o computador toca o dia todo.
- **C. Escolha por aparelho** em Configurações ("este aparelho recebe avisos"). Custo: um campo a mais no registro do aparelho e uma tela; pertence melhor a `ajustes-de-avisos`.
- **Recomendação**: A agora; C quando `ajustes-de-avisos` chegar.
- **Decisão**: A.

**Decisões tomadas na execução (18/12/2026), sem perguntar, para registro:**

2. **Grupo padrão.** Aviso sem `soundGroup` (ou com um nome desconhecido) sai em `atencao`, com som, para não silenciar nada que hoje toca. `notifyPartner` usa `casal` por padrão; lembretes de compromisso e de hábito e o botão de teste usam `atencao`.
3. **Resposta de `deliver`.** `{ delivered, via, reason }`, com `via` = `android` | `web` | `null` e `reason` = `expired` | `no-device` | `failed` | `null`. Celular cujo token o Firebase diz não existir é apagado e não conta como aparelho: se não sobrar nenhum, o motivo é `no-device`. `sendFcmPush` e `sendPushNotification` passaram a devolver `{ devices, sent }` em vez de verdadeiro/falso; só `deliver` os chama.
4. **Validade dos lembretes antigos.** Lembrete de compromisso vale até o fim do dia em São Paulo (diz "é em N dias"); lembrete de hábito vale 2 horas; o teste vale 10 minutos. Os avisos ao parceiro seguem sem validade, como hoje (o plano não pedia uma; a fila decide depois).
5. **Endereço do item nos avisos que já existem.** Passaram a levar o item: empurrãozinho (`/app/habitos?item=`, etiqueta `habit-nudge:<hábito>`), novo evento e evento atualizado (`/app/calendario?item=&dia=`), nova tarefa (`/app/tarefas?item=`), lembrete de compromisso (com `dia` da ocorrência, etiqueta `event-reminder:<compromisso>:<dia>`) e lembrete de hábito (etiqueta `habit-reminder:<hábito>`). Avisos de item apagado e os demais continuam só com a tela. O `dia` vai em todo compromisso, não só nos que repetem (o formato permite, e o calendário não precisa procurar a data). O endereço novo também fica no histórico do sino, que abre o mesmo lugar.
6. **Botão de teste** devolve também `via`, `reason` e `browserCount`, e a mensagem diz por onde chegou.
7. **Sinal "o app abriu por um aviso"** (costuras.md): no Android o toque navega com `state.fromNotice = true`. No navegador não há sinal (o toque recarrega a aba no endereço do item); fica para quem precisar.
8. **Convite do navegador** aparece no rodapé, só no navegador (nunca no app Android), só quando a permissão ainda não foi respondida; "Agora não" esconde por 14 dias. Permissão negada não é pedida de novo.
9. **Sair da conta** espera no máximo 4 segundos pelo desregistro; sem internet, sai assim mesmo. No Android também apaga o token no próprio celular (`PushNotifications.unregister()`), então o aparelho deixa de receber mesmo se o servidor não tiver sido avisado. Saída forçada por sessão recusada não desregistra (não há sessão para pedir).
10. **Registro do aparelho** roda uma vez por sessão (antes rodava de novo a cada troca de tela, porque `useNavigate` muda a cada navegação).
11. **Toque no navegador** foca a aba do app já aberta e a leva ao endereço (recarregando a página nele); sem aba, abre uma nova.
12. **Missão 14 fica para depois da publicação**: depende dos dois celulares e das telas e do servidor publicados (ordem: telas primeiro, abrir o app uma vez, servidor depois). Também não foram feitas as capturas "antes/depois" da seção Aparência; o convite e o destaque usam o acabamento do toast e a cor principal.

## Onde cada coisa mora

- **Envio único (Android + navegador)** — extrair: nasce `backend/src/services/notify/deliver.js`, que passa a ser o único lugar a chamar `sendFcmPush` (`services/fcmService.js`) e `sendPushNotification` (`services/pushService.js`).
- **Envio Android** — estender `services/fcmService.js`: aceitar canal por grupo, etiqueta, prazo e os dados extras. A limpeza de aparelho inválido (`fcmService.js:58-62`) é reaproveitada.
- **Envio navegador** — estender `services/pushService.js`: aceitar prazo e mandar os campos novos no corpo. A limpeza de inscrição morta (`pushService.js:37-38`) é reaproveitada.
- **Aviso ao parceiro** — estender `services/notificationService.js`: trocar as duas chamadas (`:33-34`) por uma a `deliver`. Histórico do sino e chave liga/desliga ficam como estão.
- **Lembretes de compromisso e hábito** — estender `services/reminderService.js:90` e `services/habitReminderService.js:59`: trocar o envio por `deliver`. Eles somem em `avisos-essenciais`; aqui só mudam de carteiro.
- **Botão de teste** — estender `controllers/pushController.js:60-77`: testar pelo caminho real.
- **Registro do aparelho Android** — reaproveitar `frontend/src/hooks/useFcmRegistration.js`; extrair a chamada de `AppShell.jsx:44` para um ponto que cubra todas as telas protegidas (junto de `frontend/src/components/layout/ProtectedRoute.jsx`).
- **Inscrição no navegador** — reaproveitar `frontend/src/hooks/usePushSubscription.js`; estender com "reinscrever sozinho se a permissão já existe"; convite novo como componente pequeno na raiz das telas protegidas (não dentro da tela inicial, que será trocada por `chat-inicio`).
- **Canais do Android** — estender `useFcmRegistration.js:35-42` (hoje cria um canal; passa a criar os quatro).
- **Mostrar o aviso e tratar o toque no navegador** — estender `frontend/public/sw.js`.
- **Abrir o item pelo endereço** — função pura nova em `frontend/src/lib/` (ler `?item=` e `&dia=`); estender `frontend/src/features/calendar/CalendarPage.jsx` (já sabe abrir um dia por `location.state`, `:43-55`) e as telas de hábitos e tarefas (como cada uma destaca o item: a confirmar na leitura dessas telas).
- **Sair da conta** — reaproveitar `api.unregisterDeviceToken` e `api.unsubscribePush`, chamando-os no `logout`.
- **Registro do aparelho no banco** — reaproveitar `models/DeviceToken.js` e `models/PushSubscription.js`, sem campo novo nesta tarefa.

## Plano de testes

Novos, todos no backend (jest, com o banco de teste em memória de `backend/tests/helpers/db.js` e os dois serviços externos simulados), em `backend/tests/unit/services/deliver.test.js` e `backend/tests/integration/services/notifyPartner.test.js`:

- **UC1** — pessoa com celular registrado e navegador inscrito recebe só no celular. Missões 1 e 2.
- **UC2** — pessoa só com navegador recebe no navegador. Missões 1 e 2.
- **UC3** — o celular registrado não existe mais: o registro é apagado e o aviso vai pelo navegador na mesma chamada. Missão 2.
- **UC4** — aviso com validade vencida não é enviado e o motivo volta como "vencido". Missão 3.
- **UC5** — o envio leva identificador, etiqueta, endereço do item, grupo de som e prazo; o canal Android é o do grupo. Missões 3 e 4.
- **UC6** — `notifyPartner` chama `deliver` uma vez, continua gravando o histórico do sino e continua respeitando a chave de desligar. Missão 5.
- **UC7** — pessoa sem aparelho nenhum: `deliver` responde "não entregue" e o lembrete de compromisso desfaz a marca de "já enviado", como hoje (`reminderService.js:95-100`). Missão 6.

Novo no frontend (vitest):

- **UC8** — a função que lê o item do endereço devolve tipo, identificador e dia; endereço sem item devolve vazio. `frontend/src/lib/`. Missão 11.

Já existem e precisam continuar passando: toda a pasta `backend/tests` (`npm test` em `calendario-web/backend`), em especial `integration/controllers/taskItemController.test.js` e `emotionEntryController.test.js`, que passam por `notifyPartner`; e os testes do frontend (`npm test` em `calendario-web/frontend`).

Só em aparelho (não é teste automático): chegada com o app fechado, som por canal, substituição por etiqueta, toque abrindo o item, permissão no Android 13 ou mais novo.

## Missões

- [x] Missão 1: Backend (extração) — criar `services/notify/deliver.js` com a função `deliver`, que recebe a pessoa e o aviso e devolve o que aconteceu, usando por dentro os dois envios que já existem — verify: test (UC1, UC2)
- [x] Missão 2: Backend — regra "sem dobro": celular primeiro; navegador só quando nenhum celular recebeu — verify: test (UC1, UC2, UC3)
- [x] Missão 3: Backend — validade: aviso vencido não sai, e o prazo viaja junto para o Firebase e para o push do navegador — verify: test (UC4, UC5)
- [x] Missão 4: Backend — identificador, etiqueta por item, endereço do item e grupo de som viajam no aviso; no Android o canal é o grupo — verify: test (UC5)
- [x] Missão 5: Backend — o aviso ao parceiro (`notifyPartner`) passa a usar `deliver` — verify: test (UC6)
- [x] Missão 6: Backend — lembretes de compromisso e de hábito e o botão de teste passam a usar `deliver` — verify: test (UC7)
- [x] Missão 7: Frontend — o app cria os quatro canais de som no Android (`atencao`, `casal`, `conversa`, `sistema`) e mantém o antigo — verify: build
- [x] Missão 8: Frontend (extração) — o registro do aparelho e o ouvinte do toque sobem da moldura interna para a raiz das telas protegidas, valendo na tela inicial — verify: build
- [x] Missão 9: Frontend — no navegador: reinscrever sozinho quando a permissão já foi dada; convite discreto "ativar avisos neste aparelho" quando não — verify: build
- [x] Missão 10: Frontend — `sw.js` usa etiqueta, silêncio por grupo e endereço do item; o toque foca a aba já aberta ou abre uma nova no item; versão nova assume na hora — verify: build
- [x] Missão 11: Frontend — função que lê o item do endereço, e o calendário abre o compromisso no dia certo — verify: test (UC8)
- [x] Missão 12: Frontend — telas de hábitos e de tarefas destacam o item vindo do endereço — verify: build
- [x] Missão 13: Frontend — sair da conta desregistra o celular e a inscrição do navegador — verify: build
- [ ] Missão 14: Verificação em aparelho — rodar o roteiro de "Como saber que ficou pronto" nos dois celulares e anotar o que divergiu — verify: build — **fica para depois da publicação** (precisa dos aparelhos e de telas e servidor publicados; ver decisão 12)

## Como saber que ficou pronto

1. Em Configurações, tocar "testar notificação" com o app instalado e o navegador do computador inscrito na mesma conta: chega **um** aviso, no celular.
2. Fechar o app (tirar da lista de recentes), pedir ao parceiro para marcar um hábito de casal: o aviso chega com som; tocar nele abre a tela de hábitos com aquele hábito em destaque.
3. Pedir duas marcações seguidas no mesmo item: na tela do celular fica um aviso só (o novo no lugar do velho).
4. Nas configurações do Android, em Notificações do AppCasal, aparecem os quatro grupos; `conversa` e `sistema` estão sem som.
5. Entrar no app e ficar só na tela inicial num celular recém-instalado: o pedido de permissão aparece ali, e o teste de notificação funciona sem ter aberto outra tela.
6. Sair da conta no celular e pedir um aviso: não chega nada naquele aparelho.

## Riscos

- **Canal ainda não criado no celular** quando o servidor novo entrar: o aviso sai sem som ou num canal genérico. Corte: publicar as telas antes do servidor e abrir o app uma vez; se ainda incomodar, gravar no registro do aparelho que os canais existem e só então usar os nomes novos.
- **Celular registrado mas "morto"** (app com bateria restrita): o Firebase aceita o envio e o navegador não é usado; a pessoa fica sem aviso. Corte: anotar no teste em aparelho; a medição de entrega é da tarefa `medir-avisos`.
- **Abrir o item em hábitos e tarefas** pode exigir mais do que um destaque, dependendo de como essas telas montam a lista. Corte: nesta tarefa basta rolar até o item e realçá-lo; se nem isso couber, abrir a tela certa e deixar o destaque para `chat-inicio`, onde a faixa "hoje" vira o destino.
- **Toque guardado disparando tarde** no Android. Corte: confirmar no passo 5 do roteiro; se persistir, descartar toques com mais de alguns minutos.
- **Navegador sem suporte a etiqueta ou silêncio** (varia por navegador). Corte: o aviso simplesmente aparece como hoje; não é bloqueio.

## Entrega para as próximas

- `deliver(pessoa, aviso)` em `services/notify/deliver.js` — nome de `costuras.md`. O aviso tem: `id`, `type`, `title`, `body`, `link`, `tag`, `soundGroup`, `expiresAt`. Devolve se foi entregue, por onde, e o motivo quando não foi. Usado por `fila-de-avisos` (`queue`), `botoes-no-aviso` (acrescenta os botões ao aviso) e `chat-inicio`.
- Os quatro grupos de som como canais do Android, com os nomes de `costuras.md`.
- Formato do endereço do item: tela + `?item=<identificador>` e, para compromisso que repete, `&dia=<AAAA-MM-DD>`. `avisos-essenciais` e `catalogo-completo` montam os endereços assim.
- Registro do aparelho na raiz das telas protegidas: `chat-inicio` troca a tela inicial sem precisar pensar em avisos.
- Nota para `ajustes-de-avisos`: o som de um canal Android não pode ser mudado pelo app depois de criado.

## Aparência

Segue a ordem de [visual.md](../../roadmaps/app-ativo/visual.md): capturas "antes", protótipo, construção, movimento, acabamento e revisão final. Skills além do padrão nesta tarefa: `interface-taste`. A tarefa só fica pronta com as capturas "depois" e sem achado que bloqueie.

## Fora do escopo

- A fila, os horários, o silêncio à noite e a prioridade (`fila-de-avisos`).
- Botões no aviso e a troca do Android para "só dados" (`botoes-no-aviso`).
- Tipos e textos dos avisos (`avisos-essenciais`, `catalogo-completo`).
- Preferências por pessoa e escolha por aparelho (`ajustes-de-avisos`).
- Medir se o aviso chegou ou foi tocado (`medir-avisos`).
- Mudar o histórico do sino (`Notification`).
- iPhone.

## Aparelho (18/12/2026)

O dono instalou o APK novo (assinado com a chave fixa, já com o sapo) nos dois celulares e confirmou que está funcionando. Avisos chegam nos dois aparelhos.
