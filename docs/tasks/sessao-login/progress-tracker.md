# Tarefa: Sessão que renova sozinha e volta para "entrar" quando é recusada

**Status**: Feita no ramo `app-ativo`, aguardando aprovação do dono · **Tipo**: Full-stack · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 1 · **Depende de**: nenhuma

Palavras usadas neste plano:

- **Passe**: o comprovante que o servidor entrega quando a pessoa entra com nome e senha. O app
  mostra esse passe em toda chamada. No código se chama *token* (um JWT).
- **Porteiro**: o trecho do servidor que confere o passe antes de qualquer rota protegida. No
  código é o `middleware/auth.js`.
- **Recusa**: quando o porteiro não aceita o passe. O servidor responde com o número 401.
- **Armazenamento nativo**: uma gaveta do próprio Android, fora do navegador embutido do app,
  onde a sessão também é guardada. No código é o `@capacitor/preferences`.

## Problema

Quem entra no app fica com um passe que vale 7 dias e nada o renova. No oitavo dia o app continua
abrindo as telas como se a pessoa estivesse logada, mas o servidor recusa todas as chamadas: o
lobby aparece vazio, o calendário aparece vazio e algumas telas mostram "Token inválido ou
expirado". A única saída é a pessoa adivinhar que precisa tocar em "Sair" e entrar de novo. No
Android é pior: se o celular limpa a memória do navegador embutido, o app restaura o mesmo passe
vencido da gaveta nativa.

## Como funciona hoje

Caso concreto: a Maria entrou no app numa segunda-feira e abre de novo na terça da semana seguinte.

1. Na segunda, o servidor criou o passe com validade fixa de 7 dias
   (`calendario-web/backend/src/controllers/authController.js:9-11`). A mesma função existe
   copiada em `coupleController.js:5-7` (usada ao entrar no espaço do parceiro) e, uma terceira
   vez, no ajudante dos testes (`backend/tests/helpers/authToken.js:3-5`).
2. O app guardou o passe e os dados da Maria no navegador e, no Android, também na gaveta nativa
   (`calendario-web/frontend/src/services/api.js:18-26`).
3. Na terça seguinte o app abre. Ele lê os dados guardados e considera a Maria logada só porque
   existe um texto de passe guardado; ninguém confere a validade
   (`frontend/src/context/AuthContext.jsx:8` e `:54`).
4. No Android, se o navegador embutido perdeu a memória, o app copia de volta o passe da gaveta
   nativa, vencido ou não (`api.js:44-56`, chamado em `AuthContext.jsx:14-20`).
5. A rota protegida deixa passar (`frontend/src/components/layout/ProtectedRoute.jsx:5-8`) e o
   lobby dispara cinco chamadas (`frontend/src/features/lobby/LobbyPage.jsx:101-109`).
6. O porteiro recusa cada uma com 401 e a mensagem "Token inválido ou expirado"
   (`backend/src/middleware/auth.js:13-17`).
7. No app, a recusa vira um erro igual a qualquer outro (`api.js:82-92`). O lobby engole o erro
   de propósito, com um `.catch` vazio em cada chamada (`LobbyPage.jsx:104-109`): a tela fica
   vazia e muda. No calendário, o carregamento falha, só escreve no console e a tela "carrega
   vazia" (`frontend/src/context/CalendarDataContext.jsx:39-51`).
8. Nada apaga a sessão guardada. Só os botões "Sair" fazem isso (`LobbyPage.jsx:214`,
   `frontend/src/components/layout/Sidebar.jsx:90`, que chamam `AuthContext.jsx:41-44` e
   `api.js:28-36`).

Não existe nenhuma rota para trocar um passe por outro: `backend/src/routes/authRoutes.js:6-7`
só tem cadastro e login.

## Resultado

- Quem usa o app com alguma frequência nunca mais vê a tela de entrar: ao abrir o app ou voltar
  para ele, o passe é trocado por um novo, em silêncio.
- Quando o servidor recusa o passe (ficou tempo demais sem abrir, a conta foi apagada, a chave do
  servidor mudou), o app apaga a sessão guardada nos dois lugares (navegador e gaveta nativa),
  leva a pessoa para a tela de entrar e diz "Sua sessão expirou. Entre de novo."
- Depois de entrar, a pessoa volta para a tela onde estava, e não sempre para o lobby.
- Senha errada na tela de entrar continua sendo só um aviso de senha errada.
- Falta de internet ou servidor fora do ar não deslogam ninguém.

## Decisões já tomadas

- Segurança só a mínima: cada casal vê só o seu espaço e as chaves ficam fora do app. Por isso o
  plano usa um passe só, renovável, e não um sistema de dois passes com lista de revogação.
- Android e web continuam; a sessão precisa funcionar igual nos dois.
- Só o casal do usuário usa o app.
- A pessoa vai poder agir pela notificação ("Feito", "Adiar 1h") sem abrir o app. Quem usa assim
  pode passar dias sem abrir o app, então a validade do passe precisa ser bem maior que 7 dias.
- O servidor vai sair da Vercel para a VPS (tarefa `servidor-na-vps`). Depois disso, servidor e
  telas passam a ser publicados em momentos diferentes.
- A tarefa `chat-inicio` depende desta.
- A sessão vale 90 dias sem abrir o app (resposta do usuário em 17/12/2026).

## Restrições e notas

- **Só a recusa do servidor desloga.** O relógio do celular pode estar errado; por isso o app
  nunca decide sozinho que a sessão acabou. O relógio do aparelho serve só para decidir quando
  pedir a renovação.
- **Recusa de sessão não é o mesmo que senha errada.** As duas respondem 401 hoje
  (`authController.js:70` e `:75` para senha errada; `auth.js:9`, `:16` e `:24` para o porteiro).
  O app precisa diferenciar por um código fixo que só o porteiro envia, e não pelo texto da
  mensagem. Fora esses cinco pontos, nenhuma rota responde 401 (as funções em `api/cron/` também
  respondem, mas não são chamadas pelo app).
- **A limpeza tem que passar pelos dois lugares.** Se a sessão for apagada só do navegador, o
  Android restaura o passe morto da gaveta nativa na abertura seguinte (`api.js:44-56`) e a
  pessoa entra num vai-e-volta. Hoje a gravação e a remoção na gaveta nativa não são aguardadas
  (`api.js:23-24` e `:33-34`); na saída forçada a remoção precisa terminar antes de a tela mudar.
- **Dado da pessoa desatualizado na gaveta nativa.** `updateCurrentUser` (`api.js:167-171`)
  grava só no navegador. A extração corrige isso.
- **Várias recusas ao mesmo tempo.** O lobby faz cinco chamadas juntas; a saída forçada tem que
  acontecer uma vez só (uma limpeza, uma mensagem, um redirecionamento).
- **Quem avisa a tela.** `request` é uma função solta, fora do React; `AuthContext` só muda de
  estado se alguém o avisar. É preciso um aviso simples de "a sessão acabou" entre os dois.
- **A mensagem aparece na tela de entrar.** O `ToastProvider` fica dentro do `AuthProvider`
  (`frontend/src/App.jsx:35-36`), então o `AuthContext` não consegue mostrar o aviso sozinho.
- **O app Android carrega as telas direto da Vercel**
  (`frontend/capacitor.config.json:5-8`). A correção chega ao celular sem gerar APK novo, desde
  que o APK instalado já tenha o `@capacitor/preferences` (a confirmar no aparelho).
- **Ordem de publicação.** Primeiro o servidor, depois as telas. Uma tela nova falando com um
  servidor antigo recebe "rota não existe" ao tentar renovar, e isso não pode deslogar ninguém.
- **Passes antigos.** Os passes de 7 dias que já estão nos aparelhos continuam valendo até
  vencer; quem abrir o app antes disso ganha o passe novo sem perceber. Quem já estiver vencido
  cai na tela de entrar uma vez, já com a mensagem certa.
- **Testes do frontend rodam sem navegador.** O vitest está em ambiente `node` e só pega arquivos
  `src/**/*.test.js` (`frontend/vitest.config.js:5-6`). A lógica nova precisa ficar em funções
  simples, que recebem de fora o armazenamento e a chamada de rede.
- **Voltar do segundo plano.** O evento de visibilidade do navegador deve bastar no Android; a
  confirmar em aparelho. Se não disparar, o `@capacitor/app` já está instalado
  (`frontend/src/hooks/useHardwareBackButton.js:4`) e tem um evento de retomada.
- Nomes novos deste plano são propostos e não estão em `costuras.md`: o módulo
  `services/sessionToken.js` com `issueToken`, a rota `POST /api/auth/refresh`, o código
  `SESSION_INVALID`, a variável `JWT_EXPIRES_IN` e o módulo `frontend/src/services/session.js`.

## Perguntas em aberto

**Pergunta 1 — respondida em 17/12/2026: 90 dias.** As opções ficam registradas para consulta.

**1. Quanto tempo a pessoa pode ficar sem abrir o app antes de precisar digitar a senha de novo?**

- **30 dias** — custo: quem viajar ou ficar um mês usando só os botões das notificações cai na
  tela de entrar; um celular perdido fica logado por até 30 dias.
- **90 dias (recomendado)** — custo: um celular perdido fica logado por até 90 dias, e hoje não
  existe "sair de todos os aparelhos". Na prática a pessoa quase nunca vê a tela de entrar.
- **1 ano** — custo: o mesmo risco, por um ano; em troca, praticamente nunca pede senha.

Decisão: **90 dias**, guardado num ponto só, de forma que trocar depois seja mudar um número.

## Onde cada coisa mora

- **Emitir o passe** — extrair. Hoje está copiado em `authController.js:9-11`,
  `coupleController.js:5-7` e `tests/helpers/authToken.js:3-5`. Vai para um módulo próprio,
  `calendario-web/backend/src/services/sessionToken.js` (nome proposto), antes de qualquer
  mudança de validade.
- **Conferir o passe** — reaproveitar `backend/src/middleware/auth.js`; estender só com o código
  de recusa. Ele já lê o espaço do casal do banco e já recusa conta apagada (`auth.js:19-25`).
- **Renovar o passe** — estender `authController.js` e `routes/authRoutes.js`. A rota nova é a
  primeira de `authRoutes` a passar pelo porteiro.
- **Guardar, ler e apagar a sessão no aparelho** — extrair de `frontend/src/services/api.js`
  (linhas `6-56` e `167-171`) para `frontend/src/services/session.js` (nome proposto). O `api`
  continua oferecendo as mesmas funções para não mexer em quem já usa.
- **Decidir se o passe precisa de renovação** — novo, dentro de `services/session.js`, como
  função simples.
- **Reagir à recusa** — estender `request` em `api.js:58-95`.
- **Saber quem está logado** — estender `frontend/src/context/AuthContext.jsx`.
- **Mandar para a tela de entrar e lembrar de onde veio** — reaproveitar
  `components/layout/ProtectedRoute.jsx` e `PublicOnlyRoute.jsx`; estender os dois e
  `features/auth/LoginPage.jsx:22`, que hoje sempre leva para `/app`.
- **Mostrar "sua sessão expirou"** — reaproveitar o aviso que a tela de entrar já usa
  (`useToast`, `LoginPage.jsx:14`).
- **Testes do servidor** — reaproveitar `tests/helpers/db.js` (banco em memória) e o `supertest`,
  como em `tests/integration/controllers/authIsolation.test.js`.

## Plano de testes

Já existem e precisam continuar passando (UC0):

- `backend/tests/integration/controllers/authIsolation.test.js` — conta apagada é recusada; o
  espaço do casal vem do banco, não do passe.
- `backend/tests/integration/controllers/couple.test.js` — entrar no espaço do parceiro devolve
  um passe novo.
- Todo o resto de `npm test` no backend e os nove arquivos de teste do frontend (funções puras).

Casos novos:

| Caso | O que prova | Onde | Missão |
|---|---|---|---|
| UC1 | Login, cadastro e "entrar no espaço do parceiro" devolvem passe com a validade combinada | `backend/tests/integration/controllers/authSession.test.js` (novo) | 2 |
| UC2 | Passe vencido, passe ausente e passe de conta apagada são recusados com 401 e o código de sessão encerrada | mesmo arquivo | 3 |
| UC3 | Senha errada no login responde 401 sem esse código | mesmo arquivo | 3 |
| UC4 | Renovar com passe válido devolve passe novo, com validade cheia, e os dados atuais da pessoa (espaço do casal lido do banco) | mesmo arquivo | 4 |
| UC5 | Renovar com passe vencido ou de conta apagada é recusado com o código | mesmo arquivo | 4 |
| UC6 | Apagar a sessão limpa o navegador e a gaveta nativa e só termina depois da limpeza nativa; trocar os dados da pessoa grava nos dois | `frontend/src/services/session.test.js` (novo) | 6 |
| UC7 | Regra de renovação: passe com mais de 1 dia ou além da metade da validade pede renovação; passe recém-criado não pede; passe ilegível não quebra o app | mesmo arquivo | 7 |
| UC8 | Recusa de sessão apaga tudo e avisa uma vez só, mesmo com cinco recusas juntas; senha errada, erro 500, "rota não existe" e falta de rede não deslogam | `frontend/src/services/http.test.js` (novo; a função de chamadas saiu de `api.js` para `http.js`, que não depende do navegador) | 8 |
| UC9 | Renovação silenciosa: grava o passe novo nos dois lugares; só uma renovação por vez; falha de rede mantém a sessão; recusa desloga | `frontend/src/services/session.test.js` | 11 |

Comandos: `npm test` em `calendario-web/backend` (jest); `npm test` e `npm run build` em
`calendario-web/frontend` (vitest e vite).

## Missões

- [x] Missão 1: backend — extração: um lugar só para emitir o passe, usado pelo login, pelo cadastro, pelo "entrar no espaço do parceiro" e pelo ajudante dos testes, sem mudar a validade — verify: test (UC0)
- [x] Missão 2: backend — a validade do passe passa a sair de um ponto só (90 dias, decisão do usuário), ajustável por variável de ambiente para testes — verify: test (UC1)
- [x] Missão 3: backend — toda recusa do porteiro leva o código fixo de sessão encerrada; senha errada no login continua sem ele — verify: test (UC2, UC3)
- [x] Missão 4: backend — rota de renovação: quem apresenta um passe ainda válido recebe um passe novo e os próprios dados atualizados — verify: test (UC4, UC5)
- [x] Missão 5: frontend — extração: guardar, ler e apagar a sessão (navegador e gaveta nativa) sai de `api.js` para um módulo próprio, sem mudar o comportamento — verify: build
- [x] Missão 6: frontend — apagar a sessão espera a limpeza da gaveta nativa, e a troca de dados da pessoa passa a gravar nos dois lugares — verify: test (UC6)
- [x] Missão 7: frontend — regra simples "este passe precisa ser renovado?", lendo as datas que vêm dentro do passe — verify: test (UC7)
- [x] Missão 8: frontend — a função de chamadas reconhece a recusa de sessão, apaga a sessão e avisa uma vez só quem estiver escutando — verify: test (UC8)
- [x] Missão 9: frontend — o `AuthContext` escuta esse aviso e deixa de considerar a pessoa logada, o que leva as rotas protegidas para a tela de entrar — verify: build
- [x] Missão 10: frontend — a tela de entrar mostra "Sua sessão expirou. Entre de novo." quando veio de uma recusa e, depois do login, devolve a pessoa à tela onde estava — verify: build
- [x] Missão 11: frontend — renovação silenciosa: pede o passe novo, grava nos dois lugares, uma de cada vez, sem deslogar por falta de rede — verify: test (UC9)
- [x] Missão 12: frontend — ligar a renovação à abertura do app (no Android, depois de restaurar a sessão da gaveta nativa) e à volta do segundo plano, atualizando os dados da pessoa na tela — verify: build

## Como saber que ficou pronto

1. **Recusa no navegador.** Com a conta `Teste` logada, abrir as ferramentas do navegador, mudar
   uma letra do passe guardado (`calendario_token`) e recarregar. O app deve ir para a tela de
   entrar com a mensagem de sessão expirada, sem mostrar lobby vazio.
2. **Volta para onde estava.** Repetir o passo 1 estando na tela de Tarefas. Depois de entrar, o
   app deve abrir Tarefas, não o lobby.
3. **Senha errada.** Na tela de entrar, digitar a senha errada: aparece só o aviso de credenciais
   inválidas, sem a mensagem de sessão expirada.
4. **Renovação.** Num ambiente local com banco de teste (nunca o de produção) e a validade
   reduzida para 4 minutos, entrar, esperar 2 minutos, mudar de aba e voltar. Na aba de rede deve
   aparecer uma chamada de renovação, e o app segue funcionando depois dos 4 minutos.
5. **Android.** No celular, criar uma conta descartável, apagar essa conta pelo painel do banco
   e abrir o app: ele deve ir para a tela de entrar. Fechar o app por completo e abrir de novo:
   continua na tela de entrar (prova de que a gaveta nativa foi limpa).
6. **Sem internet.** Com o app aberto e logado, ligar o modo avião e navegar: aparecem avisos de
   falta de conexão, mas a pessoa continua logada ao voltar a internet.

## Resultado da execução (18/12/2026)

- Testes: 159 no servidor (12 novos em `authSession.test.js`) e 126 nas telas (26 novos em
  `session.test.js` e `http.test.js`); build das telas sem erro.
- Conferência no navegador, com banco em memória (nunca o de produção), servidor na porta 3100
  e passe de 4 minutos: 13 de 13 conferências passaram. Cobriu os passos 1, 2, 3, 4 e 6 de
  "Como saber que ficou pronto": passe estragado leva para entrar com a mensagem certa, a pessoa
  volta para Tarefas depois de entrar, senha errada não mostra "sessão expirou", sem internet
  continua logado, e a renovação troca o passe antes de ele vencer (o primeiro passe venceu e o
  app seguiu funcionando).
- Achado e corrigido na conferência: o aviso "Sua sessão expirou" aparecia duas vezes no modo de
  desenvolvimento; agora aparece uma.
- **Não conferido:** o passo 5 (Android). Precisa do celular: só dá para confirmar depois de
  publicar, ou com um APK de teste.
- Nomes que entraram de fato: `services/sessionToken.js` (`issueToken`, `SESSION_INVALID`) no
  servidor; `services/session.js` (sessão, regra de renovação, aviso de sessão encerrada,
  `returnPathFrom`) e `services/http.js` (função de chamadas) nas telas.
- Publicar o servidor antes das telas, como diz "Restrições e notas".

## Riscos

- **Deslogar todo mundo por engano** (um erro qualquer tratado como recusa). Corte: a saída
  forçada só acontece com 401 mais o código fixo; nunca com 403, 5xx, "rota não existe" ou falha
  de rede. UC8 cobre.
- **Vai-e-volta no Android** (passe morto restaurado da gaveta nativa). Corte: a limpeza nativa é
  aguardada (UC6) e o passo 5 da verificação confere em aparelho.
- **Telas novas com servidor antigo** durante a publicação. Corte: publicar o servidor primeiro;
  a renovação que falha por qualquer motivo que não seja recusa é ignorada.
- **Perder o que a pessoa estava digitando** quando a sessão cai no meio de um formulário. Corte:
  com a renovação, a recusa passa a ser rara (90 dias sem abrir, conta apagada, chave trocada);
  guardar rascunho de formulário fica fora.
- **O evento de volta do segundo plano não dispara no navegador embutido do Android.** Corte:
  usar o evento de retomada do `@capacitor/app`; a renovação na abertura do app já cobre o caso
  mais comum.
- **A chave que assina os passes muda na ida para a VPS** e todos os passes morrem de uma vez.
  Corte: a tarefa `servidor-na-vps` copia a mesma chave; se mesmo assim acontecer, com esta
  tarefa pronta as pessoas caem na tela de entrar em vez de ver telas vazias. Por isso vale
  entregar esta antes da troca de servidor.
- **O APK instalado não tem o `@capacitor/preferences`.** Corte: gerar um APK novo pelo fluxo que
  já existe (`.github/workflows/build-android.yml`); o resto da tarefa não muda.

## Entrega para as próximas

Nenhum destes nomes está em `costuras.md`; todos são novos e precisam ser acrescentados lá.

- `POST /api/auth/refresh` — troca um passe válido por um novo e devolve a pessoa atualizada.
- Código `SESSION_INVALID` no corpo de toda recusa do porteiro. Qualquer rota nova protegida
  (`/api/bot/*`, `/api/today`, `/api/notifications/:id/action`) já herda esse comportamento.
- `issueToken(user)` em `services/sessionToken.js` — único lugar que emite passe.
- `frontend/src/services/session.js` — ler, gravar e apagar a sessão, com aviso de "sessão
  encerrada" que qualquer tela pode escutar.
- A função de chamadas do app (`request`) passa a tratar a recusa sozinha: `chat-inicio` e as
  outras telas novas não precisam cuidar de sessão vencida.
- "Voltar para a tela de origem depois de entrar": `entrega-de-avisos` usa isso quando o toque
  num aviso abre um item e a sessão está morta.
- O passe fica na gaveta nativa do Android sob a chave `calendario_token`, sempre atualizado.
  `botoes-no-aviso` pode ler dali para agir sem abrir o app (o caminho exato de leitura pelo
  código nativo fica a confirmar naquela tarefa).
- Para `servidor-na-vps`: a chave `JWT_SECRET` precisa ser a mesma na máquina nova; a variável
  `JWT_EXPIRES_IN` é opcional.

## Aparência

Segue a ordem de [visual.md](../../roadmaps/app-ativo/visual.md): capturas "antes", protótipo, construção, movimento, acabamento e revisão final. Skills além do padrão nesta tarefa: só a revisão final, na tela de entrar. A tarefa só fica pronta com as capturas "depois" e sem achado que bloqueie.

## Fora do escopo

- Dois passes (um curto e um longo), lista de passes cancelados e "sair de todos os aparelhos".
- Troca e recuperação de senha (não existem hoje em `userController.js`).
- Parar de mandar notificações para o aparelho quando a pessoa sai: hoje nem o "Sair" manual
  desregistra o aparelho (`unregisterDeviceToken` existe em `api.js:436-438` e ninguém chama).
  Fica para `entrega-de-avisos`.
- Telas que engolem erros que não são de sessão (o lobby, `LobbyPage.jsx:101-109`): o lobby é
  refeito em `chat-inicio`.
- Guardar rascunho de formulário quando a sessão cai.
- Sincronizar o "Sair" entre abas abertas do navegador além do que a recusa já resolve.
- Biometria, PIN ou qualquer bloqueio local do app.
