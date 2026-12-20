# Tarefa: A tela inicial nova (hoje, conversa e botões rápidos)

**Status**: Em execução (18/12/2026: missões 1 a 6 feitas; 7 e 7b esperando a escolha do dono) · **Tipo**: Full-stack · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 1 · **Depende de**: cerebro-do-robo, sessao-login, entrega-de-avisos

## Problema

Quem abre o app hoje vê um painel bonito, mas parado: nada ali pode ser marcado, as tarefas e os hábitos do dia nem aparecem, e cada "ação rápida" só leva para outra tela. Para dizer "fiz a academia" são três toques e uma troca de tela. O robô, que vai entender frases, ainda não tem onde receber a conversa. Falta uma tela de entrada onde a pessoa vê o dia, marca com um toque e escreve para o robô sem sair dali.

## Como funciona hoje

Caso concreto: o Victor abre o app de manhã querendo marcar "Levar o lixo" e ver o que tem para hoje.

1. O endereço `/app` abre `LobbyPage`, que fica fora da moldura das telas internas (`calendario-web/frontend/src/App.jsx:47`; a moldura `AppShell` começa na linha 48).
2. A tela busca cinco coisas, cada uma por conta própria: as pessoas, todos os registros de hábito já feitos (sem filtro de data), as emoções de hoje, todos os compromissos e as despesas do mês (`calendario-web/frontend/src/features/lobby/LobbyPage.jsx:98-109`). Se alguma falha, o erro é engolido em silêncio (linhas 104-109).
3. O cartão "Hoje" mostra três linhas, todas só de leitura e todas links: como cada um está, o próximo compromisso e a próxima conta (`LobbyPage.jsx:295-345`). Tarefas e hábitos do dia não aparecem.
4. As "Ações rápidas" são três links para outras telas: Hábitos, Financeiro e Emoções (`LobbyPage.jsx:347-365`).
5. Para marcar a tarefa, o Victor toca em "A casa" → Tarefas (`LobbyPage.jsx:367-393`), espera a tela carregar e toca na caixinha da linha (`calendario-web/frontend/src/features/tarefas/TarefaItemRow.jsx:89-107`), que chama `handleToggle` (`calendario-web/frontend/src/features/tarefas/TarefasPage.jsx:154-163`).
6. Para marcar o hábito, volta para o início, entra em Hábitos e abre o formulário de registro (`calendario-web/frontend/src/features/habitos/HabitCheckinForm.jsx`).
7. Não existe nenhum campo de conversa em nenhuma tela, e o servidor não tem endereço que devolva "o dia de hoje" de uma vez (`calendario-web/backend/src/app.js:54-83`).
8. O sino de avisos só existe dentro da moldura (`calendario-web/frontend/src/components/layout/Topbar.jsx:84`); a tela inicial não tem sino.
9. Para um compromisso valer para o par, existe o convite: uma parte do formulário (`calendario-web/frontend/src/features/calendar/InviteSection.jsx`), uma tela própria (`/app/convites`, `frontend/src/App.jsx:61`, com as peças de `frontend/src/features/invites/`), um item no menu (`frontend/src/constants/appModules.js:15`), marcas nos itens do calendário, uma chave em Configurações (`frontend/src/features/settings/PreferencesForm.jsx:87-90`) e, no servidor, as rotas `/api/invitations` (`backend/src/app.js:61`) com três avisos próprios (`backend/src/controllers/invitationController.js:13-36`).

## Resultado

- Ao abrir o app, a primeira coisa que aparece é a faixa "hoje": compromissos, hábitos e tarefas do dia, vindos de uma chamada só.
- Tarefa e hábito de sim ou não são marcados com um toque ali mesmo, com o ponto-cruz na cor de quem fez.
- Logo abaixo fica a conversa do casal com o robô. Os dois veem a mesma. Escrever "dentista dia 22 às 9h" e enviar mostra a resposta do robô na própria conversa.
- Cada resposta do robô que fez alguma coisa tem um "Desfazer".
- Os botões rápidos (Compromisso, Tarefa, Gasto, Como estou, Desfazer último) abrem, por cima da tela, os formulários que já existem.
- Quando o robô gravou algo por palpite, aparece um contador "confira" discreto; tocar nele mostra os itens, cada um com "Está certo" e "Desfazer".
- O campo da conversa não abre o teclado sozinho.
- O que a tela inicial de hoje tem de útil continua acessível: entrar nos módulos, convidar o par, trocar o tema e sair.
- Mensagem que o robô não entendeu, ou que deu erro, não ganha resposta em texto: fica com uma marca de X. No erro, tocar no X oferece "tentar de novo".
- Desfazer algo com mais de 3 dias mostra antes o que vai mudar e pede confirmação.
- O convite de compromisso deixa de existir. O formulário de compromisso pergunta "de quem é" (dos dois, só meu, só do par), e o normal é "dos dois". A tela de Convites, o item no menu e as rotas de convite saem.
- Configurações ganha a aba "Uso da IA": chamadas e custo estimado de hoje, do mês e por dia.

## Decisões já tomadas

- A tela inicial tem três partes: faixa "hoje" fixa no topo (compromissos, hábitos e tarefas do dia, marcáveis com um toque), a conversa com o robô e botões rápidos.
- Há uma conversa só, do casal; ela mostrará também o que vier do grupo de WhatsApp (Entrega 3).
- O robô faz e avisa quando tem confiança alta, com opção de desfazer. Com dúvida, pergunta.
- Pergunta sem resposta vira palpite gravado e marcado "confira".
- Ordem ao abrir: (1) faixa "hoje", sem nada por cima; (2) popup de emoções como folha de baixo, depois de a faixa carregar; (3) campo da conversa sem abrir o teclado sozinho; (4) "confira" como contador, não como faixa.
- Os botões rápidos abrem os formulários que já existem: Compromisso, Tarefa, Gasto, Como estou, Desfazer último.
- Todo cálculo de dia usa o horário de São Paulo.
- Chamada recusada por sessão vencida é tratada pela função de chamadas do app (tarefa `sessao-login`).
- O registro do aparelho para avisos sobe para a raiz das telas protegidas (tarefa `entrega-de-avisos`); esta tela não cuida disso.
- Respostas e perguntas do robô não tocam som.
- Respostas do usuário em 17/12/2026:
  - A faixa mostra as tarefas diárias e as avulsas ainda abertas.
  - O compromisso da faixa não é marcado como "foi"; ele é só lembrete.
  - A tela inicial tem o mesmo sino das telas internas. Esse sino passa a listar todos os avisos da fila, 30 por vez (feito em `fila-de-avisos`).
  - Mensagem não entendida ou com erro: sem texto do robô, só um X na mensagem (resposta dada em `cerebro-do-robo`).
  - Desfazer com um toque por 3 dias; depois, com confirmação (resposta dada em `acoes-do-robo`). Qualquer um dos dois desfaz.
  - Acaba o convite; todo compromisso é dos dois, menos o dito como de uma pessoa só (resposta dada em `avisos-essenciais`).
  - Sem teto de gasto com IA no primeiro mês, com uma aba em Configurações que mostra o uso (resposta dada em `frases-de-teste`).

## Restrições e notas

- **Compromisso não tem "feito".** O registro de compromisso não guarda se a pessoa foi (`calendario-web/backend/src/models/Event.js`). Na faixa, o compromisso aparece com a hora e fica esmaecido depois do horário; tocar nele abre o Calendário naquele dia. Decisão do usuário: não se marca "foi" na faixa.
- **De quem é o compromisso na faixa.** Compromisso dos dois aparece para os dois, entre os itens de cada um. Compromisso só de uma pessoa (`onlyFor`, criado em `acoes-do-robo`) aparece entre os itens dela; o par vê na parte "do par".
- **O X na mensagem.** A conversa lê o desfecho que `cerebro-do-robo` guarda em cada mensagem. "Não entendeu" e "erro" desenham um X pequeno ao lado da fala, na cor neutra de erro, nunca na cor da pessoa. No erro, tocar no X mostra "tentar de novo", que reenvia com o mesmo `clientId`. Falha de rede antes de chegar ao servidor continua sendo "tentar de novo" na própria fala, como já estava previsto.
- **O X não é o ponto-cruz.** O "feito" do app é um X bordado na cor de quem fez (`DESIGN.md`). O X de "não entendi" precisa ser outro desenho, para os dois não se confundirem: é um dos pontos que o protótipo responde.
- **Tirar o convite sem quebrar nada.** Tela e servidor saem na mesma tarefa, nesta ordem: primeiro as telas param de chamar as rotas de convite, depois as rotas saem. Os registros de convite que já estão no banco ficam lá, sem uso, até o usuário autorizar a remoção (mesma regra das marcas de lembrete em `avisos-essenciais`). A chave "avisar sobre convites" sai de Configurações; o campo fica no banco, sem uso.
- **Compromissos antigos.** Todos passam a ser dos dois, tenham ou não convite. Quem quiser um compromisso antigo só para si troca em "de quem é" na edição.
- **A aba "Uso da IA"** lê `GET /api/bot/usage` (de `cerebro-do-robo`). O valor em reais é estimativa, pela tabela de preços de `frases-de-teste`, e a aba diz isso. Antes de o robô ser usado, mostra o estado vazio.
- **O "feito" da faixa é um ponto-cruz na cor da pessoa, não um "✓".** A linha de tarefa atual desenha "✓" (`TarefaItemRow.jsx:106`), o que contraria a regra do Ponto Feito de `DESIGN.md`. A faixa usa uma linha compacta nova, própria; a tela de Tarefas não é mexida aqui.
- **Cor de pessoa diz quem, nunca o estado.** Na conversa, cada fala leva o nome e um fio na cor de quem escreveu; as falas do robô ficam em superfície neutra, sem cor de pessoa.
- **Pesponto só em superfície de destaque.** O cartão "Hoje" pode ter (`.card-stitched`); os balões da conversa não.
- **Hábitos que não são de um toque**: o de quantidade ("beber água 3 de 8") abre o formulário pequeno que já existe; o colaborativo e o de vez alternada levam para a tela de Hábitos.
- **Hábito individual do par aparece só para ver.** O servidor recusa marcar o hábito individual de outra pessoa (`calendario-web/backend/src/controllers/habitCheckinController.js:48-52`).
- **Tarefa pode ser marcada pelos dois**, como já é hoje (`calendario-web/backend/src/controllers/taskItemController.js:250`).
- **Toque duplo não pode desmarcar.** A rota de tarefa inverte o estado a cada chamada (`taskItemController.js:252-253`); a linha fica travada enquanto a chamada está no ar, com `usePendingIds`.
- **A lista de tarefas só zera na leitura.** `GET /api/today` precisa chamar a mesma conferência de virada de dia que a lista de tarefas chama (`ensureTaskItemsReset`, em `taskItemController.js:43`), senão a faixa mostra a tarefa de ontem como feita.
- **"Quais hábitos são de hoje" está fechado dentro do serviço de sequência.** A função `isDayExpected` existe (`calendario-web/backend/src/services/habitStreakService.js:79`), mas não é oferecida para fora (linha 238). Ela usa `dayKeyFromDate`, que `utils/dayKey.js:54` também não oferece — a tarefa `fila-de-avisos` já prevê oferecer; quem chegar primeiro faz, a outra reaproveita.
- **O formulário de compromisso precisa dos dados do calendário.** `EventForm` usa `useCalendarData` (`calendario-web/frontend/src/features/calendar/EventForm.jsx:26`), que só existe dentro da moldura (`calendario-web/frontend/src/components/layout/AppShell.jsx:74`). Para abrir o formulário na tela inicial, esse fornecedor de dados precisa subir para a raiz das telas protegidas.
- **O formulário de gasto precisa de categorias e do estado do mês** (`calendario-web/frontend/src/features/financeiro/FinanceEntryForm.jsx:28-38`). A tela inicial só busca isso quando o botão Gasto é tocado. Mês fechado: o botão avisa e leva ao Financeiro.
- **O formulário de tarefa abre o teclado sozinho** (`calendario-web/frontend/src/features/tarefas/TarefaFormModal.jsx:40`). Isso é aceitável: a pessoa tocou no botão. A regra "sem teclado sozinho" vale para a abertura do app.
- **Sem conexão permanente com o servidor.** A conversa é atualizada por consulta de tempos em tempos: a cada 10 segundos com a tela visível, na hora ao voltar para o app, e parada com a tela escondida. O par vê a fala do outro com esse atraso.
- **Envio que não gera duplicata.** Cada envio leva um identificador criado pela tela (`clientId`); a fala aparece na hora como "enviando"; se a rede falhar, o "tentar de novo" manda o mesmo identificador.
- **Testes do frontend só cobrem funções puras** (`calendario-web/frontend/vitest.config.js`: ambiente sem navegador, só arquivos `.test.js`). Toda regra da tela que puder ser função pura vai para um arquivo de utilidades com teste; as telas em si são conferidas por `npm run build` e pelo roteiro manual.
- **Botão voltar do Android.** O tratamento atual só roda dentro da moldura (`AppShell.jsx:45`); na tela inicial, o voltar fecha o app (`calendario-web/frontend/src/hooks/useHardwareBackButton.js:19-23`). Com folha ou formulário aberto na tela inicial, o voltar deve fechar a folha, não o app.
- **Teclado no Android**: os estilos atuais não tratam a área do teclado nem as bordas seguras do aparelho (nada encontrado em `frontend/src/styles`). O comportamento do campo preso embaixo com o teclado aberto fica a confirmar em aparelho, durante o protótipo.
- **Abrir por um aviso**: o endereço que o aviso carrega (tela + `?item=`, definido em `entrega-de-avisos`) pode apontar para a tela inicial; a faixa rola até o item e o realça.
- **Limites visuais**: funcionar em 390 px sem rolagem lateral, alvos de toque de 42 px ou mais, contraste AA nos dez temas e nos modos claro e escuro, e respeito a "reduzir movimento". Só os tokens de `frontend/src/styles/tokens.css`.

## Perguntas em aberto

As três perguntas abaixo foram respondidas em 17/12/2026. As opções ficam registradas para consulta.

- **Pergunta 1 — respondida:** diárias e avulsas abertas (opção b).
- **Pergunta 2 — respondida:** não; o compromisso da faixa é só lembrete (opção a).
- **Pergunta 3 — respondida:** sim, o mesmo sino (opção a).

### Perguntas antigas, já respondidas

**1. O que entra em "tarefas do dia" na faixa?**
- (a) Só as diárias. Custo: "Comprar ração", que é avulsa, não aparece; a pessoa precisa ir à tela de Tarefas.
- (b) As diárias e as avulsas ainda abertas. Custo: a faixa cresce se as avulsas acumularem; resolve-se mostrando as cinco primeiras e um "ver todas". **Recomendada.**
- (c) Tudo o que está aberto, incluindo semanais e mensais. Custo: a faixa vira a tela de Tarefas inteira; a semanal hoje não tem dia e ficaria ali a semana toda.
- Decisão: (b).

**2. O compromisso da faixa pode ser marcado como "foi"?**
- (a) Não; ele só aparece com a hora e esmaece depois que passa. Custo: nenhum. **Recomendada.**
- (b) Sim, guardando o "foi" de cada dia. Custo: um registro novo no servidor e regra para compromisso repetido; faz mais sentido junto do aviso "foi?" da tarefa `catalogo-completo`.
- (c) Sim, mas só escondendo da faixa neste aparelho. Custo: o par não vê, e a marca se perde ao reinstalar.
- Decisão: (a).

**3. A tela inicial nova tem o sino de avisos?**
- (a) Sim, o mesmo sino das telas internas, no cabeçalho. Custo: quase nenhum; o componente já existe. **Recomendada.**
- (b) Não; o que pede resposta aparece na conversa e no contador "confira". Custo: avisos que não são do robô (contas, lembretes) ficam sem lugar na tela inicial.
- (c) Um sino só com os avisos que pedem ação e ainda estão sem resposta. Custo: lista nova com filtro no servidor; é a opção C que a tarefa `fila-de-avisos` deixou para cá.
- Decisão: (a). A lista do sino já vem completa de `fila-de-avisos`.

## Onde cada coisa mora

- **Dados da faixa "hoje"** — novo: uma função de serviço (`getToday`, em `calendario-web/backend/src/services/`) e a rota fina `GET /api/today` por cima. A função fica separada da rota para o resumo da manhã poder usá-la depois.
- **Compromissos de hoje** — reaproveitar a função "compromissos entre dois dias" criada em `cerebro-do-robo`.
- **Hábitos esperados hoje e situação de cada pessoa** — estender `habitStreakService.js`: passar a oferecer `isDayExpected`; reaproveitar `resolveTargetUsersAndCompletion` (linhas 56-77).
- **Tarefas do dia** — reaproveitar o modelo `TaskItem` e `ensureTaskItemsReset`.
- **Contador e lista "confira"; pergunta em aberto de quem abriu** — reaproveitar as funções de `services/bot/` (tarefa `cerebro-do-robo`).
- **Fornecedor de dados do calendário** — extrair: `CalendarDataProvider` sobe de `AppShell.jsx:74` para a raiz das telas protegidas, ao lado de `ProtectedRoute.jsx`.
- **Botão voltar do Android** — extrair: `useHardwareBackButton` sobe de `AppShell.jsx:45` para a mesma raiz e passa a fechar primeiro o que estiver aberto por cima.
- **Tela inicial** — nova pasta `calendario-web/frontend/src/features/inicio/`. `LobbyPage` sai do endereço `/app`; o que ela tem de boas-vindas e convite do par (`CouplePairing.jsx`) é reaproveitado.
- **Linha de item da faixa** — nova, compacta, com ponto-cruz. Não reaproveita `TarefaItemRow` (arrastar, editar e "✓" não servem aqui).
- **Marcar tarefa** — reaproveitar `api.toggleTaskItem` e `usePendingIds`.
- **Marcar hábito** — reaproveitar `api.createHabitCheckin` e `api.deleteHabitCheckin`; para quantidade, reaproveitar `HabitCheckinForm` (props `habit`, `day`, `onSaved`, `onCancel`).
- **Botão Compromisso** — reaproveitar `EventForm` dentro de `Modal`.
- **Botão Tarefa** — reaproveitar `TarefaFormModal`.
- **Botão Gasto** — reaproveitar `FinanceEntryForm`, com `api.getFinanceCategories` e `api.getFinanceMonths` buscados na hora do toque.
- **Botão Como estou** — reaproveitar `EmotionBottomSheet` com `EmotionEntryForm` e `useEmotionClock`, como em `calendario-web/frontend/src/features/emocoes/EmocoesPage.jsx:277-279`.
- **Desfazer com aviso rápido** — reaproveitar o aviso com botão de `ToastContext.jsx:23-36`, já usado para "Desfazer" em `EmocoesPage.jsx:165`.
- **Chamadas novas ao servidor** — estender `calendario-web/frontend/src/services/api.js`: ler o dia, enviar mensagem, ler a conversa, desfazer, confirmar "confira".
- **Regras puras da tela** — novo `inicioUtils.js` com teste: ordenar e agrupar a faixa, contar "feitos de tantos", juntar a conversa do servidor com as falas ainda em envio, achar a última fala desfazível, decidir o intervalo da consulta, dizer qual marca cada fala leva (nada, X, X com "tentar de novo") e montar os números da aba "Uso da IA".
- **Sino** — reaproveitar `NotificationBell.jsx`, já com a lista nova de `fila-de-avisos`.
- **"De quem é" no formulário de compromisso** — estender `EventForm.jsx`: um seletor de três opções no lugar de `InviteSection.jsx`, que é apagada. O valor vai no campo `onlyFor`.
- **Tirar o convite das telas** — apagar a pasta `frontend/src/features/invites/`, a rota de `App.jsx:61`, o item de `constants/appModules.js:15`, a parte de convites de `context/CalendarDataContext.jsx`, as marcas de convite em `EventListItem.jsx`, `MonthView.jsx`, `WeekView.jsx`, `UpcomingEventsList.jsx` e `calendarUtils.js`, as chamadas de `services/api.js`, a chave de `PreferencesForm.jsx:87-90` e os estilos que só o convite usa em `calendar.css`, `components.css` e `lobby.css` (os estilos `update-*`, que Atualizações também usa, ficam para `enxugar-modulos`).
- **Tirar o convite do servidor** — apagar `routes/invitationRoutes.js`, `controllers/invitationController.js`, `models/Invitation.js`, a linha de `app.js:61` e a limpeza de convites ao apagar compromisso (`eventController.js:148`, ou onde `acoes-do-robo` a tiver deixado).
- **Aba "Uso da IA"** — estender `frontend/src/features/settings/` com uma aba nova, e `services/api.js` com a leitura de `GET /api/bot/usage`.
- **Confirmação do desfazer antigo** — reaproveitar `Modal`, mostrando a lista que a rota de desfazer devolve.
- **Estilos** — novo `calendario-web/frontend/src/styles/inicio.css`, incluído em `styles/index.css`; `lobby.css` continua enquanto o bastidor do mês for reaproveitado.
- **Módulos ("A casa")** — reaproveitar `constants/appModules.js`.

## Especificação de tela

Esta é uma tela nova. **Antes das missões de tela (da 8 em diante) existe um protótipo descartável, que o dono do projeto precisa aprovar.** O protótipo é uma página solta, com dados de mentira do cenário de `frases-de-teste` (Victor e Maria, "Levar o lixo", "Academia", "Dentista"), sem ligação com o servidor, nos tokens reais, em claro e escuro, na largura de 390 px e numa largura de tablet. Ele não entra no app e é apagado depois. A variação escolhida, e os ajustes pedidos, ficam anotados neste arquivo antes de a missão 8 começar.

O que as três variações têm em comum: o cabeçalho com os dois avatares, o tema e o acesso aos módulos; a faixa "hoje" com meus itens primeiro e os do par depois; o ponto-cruz como "feito"; a conversa com nome e fio de cor por pessoa; o "Desfazer" dentro da fala do robô; o contador "confira" como etiqueta pequena; os cinco botões rápidos; o campo preso embaixo.

- **Variação A — a conversa na frente.** A faixa "hoje" é uma tira baixa presa no topo, com um resumo ("3 de 7 feitos") e os próximos dois itens; um toque a expande para a lista inteira. A conversa ocupa o resto da tela. Os botões rápidos ficam numa fileira que desliza de lado, logo acima do campo. Vale mostrar porque é a que mais parece um aplicativo de mensagens, que é o hábito que o casal já tem.
- **Variação B — o dia na frente.** O cartão "Hoje", com pesponto, ocupa a metade de cima com a lista aberta. A conversa é um painel embaixo que mostra as duas últimas falas e o campo; ao tocar no campo ou puxar para cima, o painel cresce e cobre a faixa. Os botões rápidos ficam entre o cartão e o painel. Vale mostrar porque o "marcar com um toque" fica sempre à vista, sem expandir nada.
- **Variação C — duas abas.** "Hoje" e "Conversa" como duas abas no topo; o campo e os botões rápidos ficam presos embaixo nas duas. A aba Conversa mostra uma bolinha quando há fala nova. Em telas largas (768 px ou mais) as duas viram colunas lado a lado. Vale mostrar porque é a mais simples de usar com uma mão e a que melhor aproveita o tablet.

Pontos que o protótipo precisa responder, em qualquer variação: como é o X de "não entendi" sem se parecer com o ponto-cruz de "feito"; onde fica o seletor "de quem é" no formulário de compromisso; onde fica o bastidor do mês que a tela de hoje tem (`LobbyPage.jsx:252-291`); como se chega aos módulos; como fica a faixa com 12 itens e com nenhum; como fica a conta sem par (boas-vindas e convite, `LobbyPage.jsx:222-238`); como a pergunta em aberto do robô se destaca na conversa; como o campo se comporta com o teclado aberto no Android.

## Plano de testes

Backend (jest, banco de mentira em memória):

- **UC1** — `isDayExpected` oferecida para fora: hábito diário, de dias da semana e quinzenal respondem certo para um dia dado. `tests/unit/services/habitStreakService.test.js` (arquivo que já existe). Missão 1.
- **UC2** — `getToday` devolve, para um dia fixo: os compromissos que caem hoje pelo horário de São Paulo (incluindo um repetido e um às 23h30), os hábitos esperados hoje com a situação de cada pessoa, as tarefas do dia conforme a regra da pergunta 1, e nada de outro casal. `tests/integration/services/today.test.js`. Missão 2.
- **UC3** — `getToday` depois da virada do dia mostra a tarefa diária de ontem como aberta. Mesmo arquivo. Missão 2.
- **UC4** — `getToday` traz o contador e a lista "confira" e a pergunta em aberto de quem pediu, e não a pergunta do par. Mesmo arquivo. Missão 3.
- **UC5** — `GET /api/today`: sem login é recusado; cada casal recebe só o seu. `tests/integration/controllers/todayController.test.js`. Missão 3.
- **UC11** — sem convite: as rotas `/api/invitations` não existem mais; criar, editar e apagar compromisso continuam funcionando; apagar compromisso não depende do registro de convite; um convite antigo no banco não quebra nada. `tests/integration/controllers/eventController.test.js` (arquivo de `acoes-do-robo`). Missão 21.

Frontend (vitest, funções puras em `src/features/inicio/inicioUtils.test.js`):

- **UC6** — ordenar a faixa: meus itens antes dos do par; compromissos por hora; feitos depois dos abertos; resumo "feitos de tantos". Missão 6.
- **UC7** — juntar a conversa: fala em envio aparece uma vez só quando o servidor a devolve (mesmo `clientId`); fala que falhou continua na lista com "tentar de novo"; ordem por horário. Missão 6.
- **UC8** — achar a última fala desfazível de quem está usando; nenhuma quando não há. Missão 6.
- **UC9** — o que um toque faz em cada tipo de item: tarefa inverte; hábito de sim ou não cria ou apaga o registro; hábito de quantidade pede o formulário; colaborativo, alternado e individual do par não marcam; compromisso abre o Calendário. Missão 6.
- **UC10** — intervalo da consulta da conversa: 10 segundos com a tela visível, parada com a tela escondida, imediata ao voltar. Missão 6.
- **UC12** — marca de cada fala: desfecho "não entendeu" leva X sem ação; "erro" leva X com "tentar de novo"; "fez", "perguntou" e "recusou com explicação" não levam X. Missão 6.
- **UC13** — aba "Uso da IA": soma de hoje e do mês a partir da lista por dia; lista vazia vira estado vazio; valores em reais com duas casas. Missão 6.
- **UC14** — "de quem é": o formulário manda `onlyFor` vazio para "dos dois", a própria pessoa para "só meu" e o par para "só do par"; ao editar, mostra a opção certa. Missão 6.

Testes que já existem e precisam continuar passando: no backend, toda a pasta `calendario-web/backend/tests` (em especial `tests/unit/services/habitStreakService.test.js`, `tests/integration/controllers/taskItemController.test.js` e `tests/integration/controllers/taskItemResetOnRead.test.js`); no frontend, todos os `*.test.js` de `calendario-web/frontend/src` (em especial `features/habitos/habitUtils.test.js`). O `npm run build` do frontend precisa passar em todas as missões de tela.

## Missões

- [x] Missão 1: Backend — oferecer para fora a regra "este hábito é esperado neste dia" (`isDayExpected`) e a conversão de data em dia de São Paulo — verify: test (UC1)
- [x] Missão 2: Backend — `getToday`: compromissos, hábitos e tarefas do dia de um casal, com a virada do dia conferida — verify: test (UC2, UC3)
- [x] Missão 3: Backend — contador e lista "confira" e pergunta em aberto dentro de `getToday`, e a rota `GET /api/today` atrás do login — verify: test (UC4, UC5)
- [x] Missão 4: Frontend — subir o fornecedor de dados do calendário e o tratamento do botão voltar para a raiz das telas protegidas — verify: build
- [x] Missão 5: Frontend — chamadas novas em `api.js`: ler o dia, enviar mensagem com identificador, ler a conversa, desfazer e confirmar "confira" — verify: build
- [x] Missão 6: Frontend — regras puras da tela inicial em `inicioUtils.js` — verify: test (UC6, UC7, UC8, UC9, UC10, UC12, UC13, UC14)
- [x] Missão 7: Frontend — protótipo descartável com as três variações, aprovado pelo dono do projeto e com a escolha anotada neste arquivo — verify: build — escolha: nenhuma das três; a tela é construída pelo funcionamento e o visual é refeito depois (ver "Escolha do dono")
- [x] Missão 7b: Imagem — rosto do robô em ponto-cruz, desenhado por código (grade de 32 por 32, até 8 cores do `DESIGN.md`, versões clara e escura), em três variações; o dono escolhe uma. Pode ser feita antes das outras missões desta tarefa, porque `botoes-no-aviso` usa o rosto nos ícones. Detalhes em `visual.md`, seção "O robô" — verify: build — refeita com o sapo-robô do dono (ver "Decisões tomadas na execução")
- [x] Missão 7c: Imagem — as oito animações do robô desta entrega (parado, lendo, pensando, feito, perguntando, não entendi, erro, desfez): tira de quadros em PNG para o app e GIF para conferência, geradas por um programa guardado no repositório, dentro do peso combinado — verify: build
- [x] Missão 8: Frontend — esqueleto da tela inicial nova num endereço provisório, com cabeçalho, acesso aos módulos, tema e sair — verify: build
- [x] Missão 9: Frontend — faixa "hoje" carregada de `GET /api/today`, com estado de carregando, de vazio e de erro com "tentar de novo" — verify: build
- [x] Missão 10: Frontend — marcar tarefa e hábito com um toque na faixa, com ponto-cruz e trava contra toque duplo — verify: build
- [x] Missão 11: Frontend — conversa do casal: ler, atualizar de tempos em tempos e mostrar quem falou — verify: build
- [x] Missão 12: Frontend — enviar mensagem: aparecer na hora, mostrar a resposta do robô ou o X quando ele não entendeu ou deu erro, tentar de novo se falhar e atualizar a faixa — verify: build
- [x] Missão 12b: Frontend — componente do robô na conversa: troca de animação conforme a situação, volta para "parado" ao terminar, primeiro quadro fixo com "reduzir movimento", paleta do tema e texto para leitor de tela — verify: build
- [x] Missão 13: Frontend — desfazer dentro da fala do robô e no aviso rápido, botão "Desfazer último", e a confirmação com a lista do que vai mudar quando a ação tem mais de 3 dias — verify: build
- [x] Missão 14: Frontend — botões rápidos Compromisso e Tarefa abrindo os formulários que já existem, com "de quem é" no lugar do convite no formulário de compromisso — verify: build
- [x] Missão 15: Frontend — botões rápidos Gasto e Como estou abrindo os formulários que já existem — verify: build
- [x] Missão 16: Frontend — contador "confira" e a lista com "Está certo" e "Desfazer" — verify: build
- [x] Missão 16b: Frontend — tocar numa pergunta do robô abre a resposta ligada a ela (`replyTo`), inclusive quando a pergunta foi feita ao par — verify: build
- [x] Missão 17: Frontend — ordem de abertura, conta sem par e troca do endereço `/app` para a tela nova — verify: build
- [x] Missão 18: Frontend — acabamento: temas, claro e escuro, 390 px, tablet, leitor de tela e "reduzir movimento" — verify: build — feita no redesenho "Lagoa" (20/12/2026, `docs/tasks/redesenho/`): topo curvo, conversa em folha que cobre a tela (Esc e voltar do Android recolhem, foco vai para o "Recolher" e volta ao "Abrir"), contraste AA conferido por script nos 10 temas × claro/escuro, "reduzir movimento" corta a subida da folha; capturas em `docs/tasks/redesenho/capturas/`. Tablet só conferido pelo limite de 640 px da tela (não capturado)
- [x] Missão 19: Frontend — aba "Uso da IA" em Configurações — verify: build
- [x] Missão 20: Frontend — tirar o convite das telas: tela de Convites, item do menu, marcas no calendário, dados e chamadas — verify: build
- [x] Missão 21: Backend — tirar o convite do servidor: rotas, controller e modelo (os dados ficam no banco) — verify: test (UC11)
- [x] Missão 22: Full-stack — conferência final: testes do backend, testes do frontend e build — verify: build

## Decisões tomadas na execução

Execução de 18/12/2026 (missões 1 a 7b), sem nenhuma chamada à IA e com banco em memória.

- **Missão 1 já estava feita.** `isDayExpected` e `dayKeyFromDate` já eram oferecidas por `habitStreakService.js` e `utils/dayKey.js` (feitas em `avisos-essenciais`/`fila-de-avisos`), com os testes de UC1 em `habitStreakService.test.js` e `dayKey.test.js`. Só marcada.
- **UC3 em arquivo próprio** (`tests/integration/services/today-reset.test.js`), não em `today.test.js`: a conferência de virada (`ensureTaskItemsReset`) guarda em memória o dia em que já rodou, então só a primeira leitura do processo prova a virada. Mesmo motivo de `taskItemResetOnRead.test.js`.
- **Formato de `GET /api/today`**: `{ day, me, people[{id,name}], events[{id,title,day,time,onlyFor,category}], habits[{id,name,emoji,type,goalType,targetValue,unit,frequency,owner,turnUser,people[{userId,done,value,checkinIds}]}], tasks[{id,title,kind,period,belongsTo,completed,completedBy,completedAt}], review{count,items}, pending }`. `checkinIds` é o que a tela precisa para desmarcar o hábito de sim ou não.
- **Avulsa concluída hoje continua na faixa**, marcada, até a virada do dia (senão some no próximo recarregar logo depois do toque). As avulsas abertas de outros dias continuam; as concluídas em outro dia saem.
- **Hábito "vezes por semana" aparece todo dia** na faixa (`isDayExpected` responde sim para ele; a unidade dele é a semana).
- **A conversa passou a devolver o `clientId`** de cada fala (`services/bot/conversation.js`), para a tela juntar a fala "enviando" com a que voltou do servidor (UC7).
- **Botão voltar**: além de subir para a raiz das telas protegidas, ganhou uma pilha (`hooks/backStack.js`, com teste) e `useCloseOnBack`. `Modal` e todo diálogo que usa `useDialogFocus` (folha de emoções, confirmações) já entram na pilha: o voltar do Android fecha o de cima antes de trocar de tela ou fechar o app.
- **Regras puras da faixa** (`inicioUtils.js`): compromisso dos dois e hábito dos dois ficam entre os meus itens; individual do par e alternado na vez do par ficam na parte do par. Ordem: abertos antes dos feitos; dentro deles, compromissos (dia todo primeiro, depois por hora), hábitos, tarefas. O resumo "feitos de tantos" conta só minhas tarefas e hábitos. Compromisso que passou fica esmaecido mas não conta como feito. "Só do par" sem par cai para "dos dois".
- **Protótipo (Missão 7)**: tela de verdade e descartável em `/app/prototipo-inicio` (pasta `features/inicio/prototipo/`, imagens em `public/prototipo-robo/`), lendo `GET /api/today` e a conversa de um banco em memória com o casal de exemplo (`docs/tasks/chat-inicio/prototipo/ferramentas/servidor.js`). Os estados 12 itens, vazio, sem par, "enviando", folha "A casa" e formulário de compromisso vêm por parâmetro no endereço. Capturas com Playwright (`ferramentas/capturas.py`), PNG de paleta reduzida (7 a 22 KB). As capturas "antes" entraram no repositório porque usam só os dados de exemplo (a regra de `visual.md` existe por causa dos dados pessoais).
- **Rosto do robô (Missões 7b e 7c), refeitas depois da escolha do dono**: o sapo-robô da referência, desenhado por código em `calendario-web/frontend/scripts/robo/rosto.py` (Pillow, sem IA de imagem). Os três rostos do protótipo foram apagados.
  - **Grade de 48 por 48**, não 32: em 32 não cabiam os olhos de vidro, os braços com espiral e as mãos e pés.
  - **Paleta tirada da referência (13 cores)**, fora das 8 do `DESIGN.md`: contorno #1d1f1a, corpo #cddc39, barriga #e2ea7c, verde vivo #8fd13a, telinha #050505, LED #1fe06a e #0b8f3c, vidro #26b8f2 e #c9f7fb, braço #ff9410 e #e9781a, tornozelo #e8b925, metal #3b3d48.
  - **Um desenho só para claro e escuro**: o personagem tem cores próprias e contorno escuro, e a folha mostra que lê bem no linho e no azul-noite. Não há versão escura.
  - **As 8 animações** (tiras PNG 1x em `prototipo/rosto/animacoes/`, GIF 4x para conferir, `animacoes.json` com quadros, duração e laço; 13 KB as oito tiras, teto de 150 KB): mudam sobretudo a telinha (carinha, reticências, ?, ponto-cruz, linha reta, boca ondulada, língua) e um pouco o corpo (piscar os olhos de vidro, reflexo, balanço, braço, pulinho no "feito"). As animações lentas (perguntando, 180 ms) ficam abaixo de 8 quadros por segundo de propósito.
  - **A tela inicial usa as tiras a partir de `public/robo/`** (cópia gerada; o programa é a fonte).
- **Cor de cada pessoa no protótipo** segue a ordem de cadastro (Victor azul, Maria rosa); a tela de hoje usa outra ordem (Victor rosa). A tela nova vai usar a mesma função da tela de hoje; a diferença é só do protótipo.

Execução de 18/12/2026, depois da escolha do dono (missões 8 a 22, menos a 18), sem nenhuma chamada à IA (IA de mentira no servidor de teste) e com banco em memória.

- **Tela inicial pelo funcionamento, estilo provisório** (`features/inicio/`, `styles/inicio.css` só com tokens): cabeçalho com o casal (toque abre "A casa"), sino, tema e menu; o dia; boas-vindas sem par; faixa "hoje"; quatro atalhos; e a conversa num painel que cresce ao abrir (estrutura da variação B). A aparência fica para o redesenho (Missão 18).
- **Lobby antigo saiu** junto com o bastidor do mês, o "juntos há" e o "Hoje" com emoções: a tela nova não os repete até o redesenho. De `lobby.css` ficou só o modal de juntar o casal. `/app` abre a tela nova; `/app/inicio` (endereço provisório) não existe mais.
- **Correção em `GET /api/today`**: compromisso gravado ao meio-dia (como o formulário do calendário grava) não entrava na faixa; a busca agora pega qualquer hora do dia (teste em `today.test.js`).
- **O robô é o sapo do dono com as cores dele**, não a paleta do tema (a missão 12b falava em paleta do tema, que valia para o rosto em ponto-cruz). Tamanho 2x (96 px). Com "reduzir movimento" fica no primeiro quadro.
- **A resposta do robô mora na fala da pessoa** (o servidor guarda `reply`, `question` e as ações na mensagem dela): a tela mostra a fala e, embaixo, a fala do robô com "Desfazer" (só para quem escreveu) e a pergunta tocável.
- **Pergunta do robô**: tocar abre a resposta ligada (`replyTo`) para qualquer pergunta aberta da conversa, inclusive a feita ao par; "Cancelar" desliga.
- **"Desfazer" do "confira" desfaz a mensagem inteira** que criou o item (a rota de desfazer é por mensagem).
- **"Desfazer último"** fica no topo da conversa quando há fala minha com ação aberta.
- **Hábito individual do par**: o toque não marca (o servidor recusa) e avisa "Esse é do seu par". Hábito dos dois e alternado abrem a tela de Hábitos. Hábito de quantidade abre o formulário de registro.
- **Gasto com o mês fechado** abre um aviso com "Ir ao Financeiro", em vez de só um aviso rápido (dá para tocar sem pressa).
- **"Uso da IA" é uma seção de Configurações**, não uma aba: a tela não tem abas. Mostra hoje, mês e dia a dia (chamadas, falhas e custo estimado).
- **Convite**: saíram a tela, o item do menu, o coração de "compartilhado" no calendário, os dados do contexto, as chamadas, a preferência "notificar convite" e os estilos. No servidor saíram rotas, controller e modelo; os registros ficam no banco e o campo `notifyOnInvite` das configurações fica sem uso. O histórico de atividades continua sabendo mostrar a categoria "Convites" dos registros antigos.
- **Conferido no navegador** (390 px, servidor em memória, IA de mentira): marcar e desmarcar, enviar com resposta, X de não entendi e de erro com "tentar de novo", pergunta e resposta ligada, confira com "Está certo", desfazer na fala e "Desfazer último", os quatro atalhos, "de quem é" levando o compromisso para o dia do par, a casa e a seção Uso da IA.
- **Fica aberto**: Missão 18 (espera o redesenho com 5 opções) e o teste do teclado do Android num aparelho.

Execução de 18/12/2026: o sapo desenhado final entra no app no lugar do robô em pixel (servidor em memória, IA de mentira).

- **Um desenho só, em vetor**: a geometria do sapo final (modelo C, parafusos dos lados, juntas de metal) saiu do gerador para `src/components/sapo/sapoDesenho.js` (devolve o SVG como texto, com testes). O componente `components/sapo/Sapo.jsx` usa esse texto; `scripts/robo/sapo-desenhado.mjs` (folha e SVGs de conferência) e `scripts/robo/icones.py` (ícones) também. Os modelos A e B e os outros estilos saíram do gerador; ficam no histórico do git.
- **Situação → expressão e movimento** (`SITUACOES` em `sapoDesenho.js`, CSS em `styles/sapo.css`): parado = sorriso, olhos de LED piscam; lendo = olhos e boca reta, os olhos correm a linha; pensando = pontinhos acendendo em sequência; feito = sorrisão e pulinho; perguntando = "?" e balanço lento; não entendi = boca ondulada e cabeça inclinada; erro = olhos em X e tremidinha; desfez = língua e um recuo. O reflexo do vidro pisca em todas. As de momento (feito, não entendi, erro, desfez) ficam 1,4 a 1,6 s e voltam para "parado" (`onEnd`, mesmo contrato do componente antigo). Com "reduzir movimento" o CSS tira todos os movimentos e só a telinha muda.
- **Abaixo de 80 px o traço engrossa** (contorno 6 e LED 7,5 em vez de 4 e 5) e a sombra do chão sai, para ler bem a 40–48 px.
- **Onde o sapo aparece**: cabeçalho da conversa (48 px, a situação do robô), faixa "hoje" vazia (160 px, parado), cartão da tela de entrar (160 px, parado, só em Entrar; Cadastre-se não mudou) e na conversa, quando a fala da pessoa não foi entendida ou deu erro: o servidor não manda texto nesses casos, então a tela mostra uma fala do robô com o sapo de 40 px na cara da situação e "Não entendi." ou "Deu erro aqui. Tente de novo." (o X e o "Tentar de novo" da fala continuam).
- **Saíram** `public/robo/` (as 8 tiras), `RobotSprite.jsx`, `robo-animacoes.json`, `scripts/robo/rosto.py` e `scripts/robo/icone-aviso.py` (trocado por `icones.py`).
- **Ícones a partir do sapo final** (`scripts/robo/icones.py`: desenha o SVG no Chromium do Playwright e monta com Pillow; folha em `prototipo/rosto/desenhado/icones.png`):
  - Aviso do Android (`drawable-*/ic_stat_sapo.png`, 24 a 96 px): silhueta branca com a telinha e o vidro dos olhos vazados, LED e reflexo brancos, como antes.
  - Ícone do app no Android: `mipmap-*/ic_launcher.png` (quadrado de cantos redondos), `ic_launcher_round.png` e `ic_launcher_foreground.png` (sapo dentro da zona segura do adaptativo). Fundo do adaptativo: cor sólida linha-anil `#2F3A8F` (era branco).
  - Navegador: `favicon.svg` (o sapo em vetor, traço grosso), `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` e um `manifest.webmanifest` novo (não havia), ligados em `index.html`.
- **Capturas** (390 px): `prototipo/capturas/sapo-conversa-claro.png`, `sapo-conversa-escuro.png`, `sapo-hoje-vazio.png`, `sapo-entrar.png` (a tela de entrar só tem tema claro).
- **Fica aberto**: o ícone do aviso do navegador (`sw.js` ainda usa `icon-heart.png`), a tela de abertura do Android (`splash.png`) e o "aviso grande" com o sapo não foram trocados; conferir o ícone adaptativo e o do aviso num aparelho.

## Como saber que ficou pronto

1. Abrir o app com uma conta de teste: a faixa "hoje" aparece primeiro, sem nada por cima, e o teclado não abre.
2. Tocar numa tarefa da faixa: ela ganha o ponto-cruz na sua cor. Abrir a tela de Tarefas: está marcada lá também.
3. Escrever "oftalmo dia 22 às 9h" e enviar: a fala aparece na hora, o robô responde na conversa, e o compromisso está no Calendário.
4. Tocar em "Desfazer" na resposta do robô: a conversa mostra que foi desfeito e o compromisso sumiu do Calendário.
5. Entrar com a conta do par em outro aparelho: a mesma conversa aparece, e a tarefa marcada no passo 2 aparece feita na cor de quem marcou.
6. Tocar em cada botão rápido: Compromisso, Tarefa, Gasto e Como estou abrem o formulário por cima, salvam e voltam para a tela inicial; o botão voltar do Android fecha o formulário, não o app.
7. Escrever "kkk" e enviar: não vem resposta em texto; a fala fica com um X.
8. No formulário de compromisso não há mais convite; há "de quem é", já em "dos dois". O menu não tem mais Convites.
9. Abrir Configurações, aba "Uso da IA": aparecem as chamadas de hoje e do mês, com o custo estimado.

## Riscos

- **O campo preso embaixo briga com o teclado do Android.** Corte: o protótipo é testado no aparelho antes da missão 8; se não ficar bom, a conversa abre em tela cheia ao tocar no campo.
- **A faixa fica longa demais e empurra a conversa para fora.** Corte: no máximo cinco itens abertos visíveis, com "ver todos"; os feitos recolhem.
- **A consulta de 10 em 10 segundos pesa no servidor ou na bateria.** Corte: subir para 30 segundos e atualizar na hora só depois de enviar e ao voltar para o app.
- **Subir o fornecedor de dados do calendário muda quando os compromissos são buscados** (passam a ser buscados já na tela inicial). Corte: se atrasar a abertura, o formulário de compromisso recebe as pessoas por parâmetro e o fornecedor volta para a moldura.
- **A tela nova demora e a antiga some antes de a nova estar boa.** Corte: a tela nova nasce num endereço provisório (missão 8) e só assume o `/app` na missão 17; a antiga continua até lá.
- **O formulário de gasto na tela inicial dá mais trabalho que o previsto.** Corte: o botão Gasto leva ao Financeiro já com o formulário aberto.
- **`cerebro-do-robo` entrega as rotas com formato diferente do planejado.** Corte: só `api.js` e `inicioUtils.js` conhecem o formato.
- **Tirar o convite apaga algo que alguém ainda usa.** Corte: as missões 20 e 21 são as últimas antes da conferência e saem em commits próprios; os dados ficam no banco, então voltar atrás é desfazer os dois commits.
- **A tarefa é grande (22 missões).** Corte, nesta ordem: missão 16 ("confira" vira só o contador, com a lista depois); missão 15 (Gasto e Como estou viram links, como hoje); "Desfazer último" fica só dentro da fala; as missões 20 e 21 (tirar o convite) passam para `enxugar-modulos`, ficando aqui só o "de quem é" no formulário. A aba "Uso da IA" (missão 19) não é cortada: sem teto de gasto, é ela que mostra a conta.

## Entrega para as próximas

Conferido com `docs/roadmaps/app-ativo/costuras.md`:

- `GET /api/today` — está em `costuras.md`, com o mesmo conteúdo (compromissos, hábitos e tarefas do dia, e o contador "confira"). Este plano acrescenta a lista curta dos itens "confira" e a pergunta em aberto de quem abriu.
- `getToday` (a função por trás da rota) — não está em `costuras.md`. `catalogo-completo` pode usá-la no resumo da manhã e no placar do meio-dia.
- `isDayExpected` oferecida por `habitStreakService.js` — não está em `costuras.md`. Útil para `avisos-essenciais` (lembrete de hábito só em dia esperado).
- Fornecedor de dados do calendário e botão voltar na raiz das telas protegidas — não estão em `costuras.md`. `calendario-enxuto` e `emocoes-popup` passam a contar com isso.
- A tela inicial com um lugar reservado para a folha de emoções depois de a faixa carregar — `emocoes-popup` só preenche.
- A faixa como destino de aviso (tela inicial + `?item=`) — usa o formato que `entrega-de-avisos` definiu.
- A conversa mostra de onde veio cada fala (app, e depois grupo) — `robo-no-grupo` só passa a gravar a origem.
- `LobbyPage.jsx` deixa de ser usada; apagar o arquivo e o que sobrar de `lobby.css` fica para `enxugar-modulos`.
- O convite não existe mais: `enxugar-modulos` não precisa levar Convites para Configurações; `acoes-restantes` não guarda convites na "foto de antes" ao apagar compromisso; `agenda-google` e `resumo-no-grupo` leem `onlyFor` para saber de quem é o compromisso.
- A aba "Uso da IA" em Configurações: `texto-por-ia` passa a aparecer nela ao somar no mesmo contador; `ajustes-de-avisos` mexe na mesma tela de Configurações.

## Aparência

Segue a ordem de [visual.md](../../roadmaps/app-ativo/visual.md): capturas "antes", protótipo, construção, movimento, acabamento e revisão final. Skills além do padrão nesta tarefa: `ui-craft` (conversa com robô), `motion-design`, `runtime-ux-audit`; o robô e suas animações seguem a seção "O robô" (Missões 7b, 7c e 12b). A tarefa só fica pronta com as capturas "depois" e sem achado que bloqueie.

## Fora do escopo

- O popup de emoções na abertura (é `emocoes-popup`); aqui só o botão "Como estou".
- Avisos por push e som (são `entrega-de-avisos`, `fila-de-avisos` e os catálogos).
- Marcar compromisso como "foi" (decisão do usuário; o aviso "foi?" chega na Entrega 2, com `habito-tarefa`).
- Apagar do banco os registros de convite antigos.
- Teto ou alerta de gasto com IA.
- Áudio e foto na conversa.
- Mostrar no app as mensagens do grupo de WhatsApp (é `robo-no-grupo`).
- Enxugar ou remover as telas de módulo (são `calendario-enxuto`, `watchlist-enxuta` e `enxugar-modulos`).
- Mudar a tela de Tarefas ou de Hábitos (inclusive trocar o "✓" da linha de tarefa).
- Conversa em tempo real sem atraso.
- Apagar ou editar falas da conversa.

## Escolha do dono (18/12/2026)

- **Tela inicial:** nenhuma das três variações. O visual vai ser refeito do zero com as skills de aparência; agora a tela é construída pelo funcionamento, sem tratar a aparência como produto. Depois, o dono recebe **5 opções de caminho visual** para escolher. A Missão 18 (acabamento) espera esse redesenho.
- **Robô:** é o personagem desenhado pelo dono, em `prototipo/rosto/referencia-do-dono.jpg`. É um sapo robô: corpo redondo verde-limão, olhos de sapo de vidro azul em cima, telinha preta na frente/barriga onde aparecem as expressões em LED verde (as carinhas da referência são o que a telinha mostra), braços laranja com espiral e parafuso, mãos e pés verdes. A versão do app pode mudar a aparência (traço, pixel, tamanho) e ganhar ações, mas continua sendo esse personagem. Os três rostos do protótipo (Bastidor, Retalho, Novelo) foram descartados.
- **Robô, versão final (18/12/2026):** o dono pediu um sapo **desenhado** (não pixel art) e escolheu o **modelo C, "pronto para pular"**: coxas laranja com espiral atrás do corpo, pés de sapo grandes com membrana à frente, patinhas da frente com a bolinha laranja, olhos de vidro azul em cima, telinha preta oval com as expressões em LED verde, traço preto médio. Gerado por `calendario-web/frontend/scripts/robo/sapo-desenhado.mjs` (SVG; anima por CSS: olhos piscam, telinha troca a expressão, corpo dá pulinho). Substitui as tiras em pixel de `public/robo/` na conversa, na faixa "hoje" vazia, na tela de entrar, no "não entendi"/erro e no aviso grande. Os modelos A e B ficam só na folha de conferência.
- **Acabamento robótico escolhido (18/12/2026):** modelo C + os parafusos redondos dos lados (do estilo "Capacete") + as juntas de metal nas pernas (do estilo "Médio"). Nada de visor, antena ou painel. Gerado por `sapo-desenhado.mjs` com `{ modelo: 'C', estilo: 'parafusos', pernasMetal: true }`; imagem em `prototipo/rosto/desenhado/sapo-final.png`. Os outros estilos ficam só no histórico do git.
