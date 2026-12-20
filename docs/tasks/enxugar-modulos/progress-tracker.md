# Tarefa: Enxugar os módulos (o que sai, o que muda de lugar e o que é exportado e apagado)

**Status**: Código feito; falta a operação no banco (missões 19 e 20) · **Tipo**: Full-stack (com passos de operação no banco) · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 2 · **Depende de**: chat-inicio

## Problema

O app tem catorze telas de módulo, e várias delas não combinam mais com o app que age sozinho: a Galeria só repete as fotos dos compromissos, as simulações do Financeiro quase não são usadas, Doces e Atualizações saíram do dia a dia, e Atividades e Convites são coisas de consulta rara que ocupam lugar na lista. Cada tela a mais é mais uma coisa para a pessoa atravessar até o que importa e mais código para manter. O dono do projeto já decidiu o destino de cada uma; falta fazer, sem perder dado: o que for apagado precisa ser copiado para um arquivo antes.

## Como funciona hoje

Caso concreto: a Maria abre a lista de módulos procurando o Calendário.

1. A lista vem de um arquivo só (`calendario-web/frontend/src/constants/appModules.js`), usado na tela inicial e na lateral (`calendario-web/frontend/src/components/layout/Sidebar.jsx:65-69`). Entre os módulos estão Resumo da Semana (linha 4), Emoções (7), Doces (10), Galeria (13), Atividades (14), Convites (15), Atualizações (16) e Configurações (17).
2. Cada módulo tem a sua rota em `calendario-web/frontend/src/App.jsx`: Doces (54), Resumo (56), Galeria (58), Atividades (59), Atualizações (60), Convites (61), Configurações (62). Um endereço desconhecido cai na tela inicial (linha 66).
3. A lateral decide a "seção" de cada endereço em `calendario-web/frontend/src/components/layout/appSections.js`: Atividades, Convites e Configurações contam como parte do Calendário (linhas 1-6); Doces (13), Resumo (15), Galeria (17) e Atualizações (18) têm seção própria.
4. A tela inicial antiga trata Atividades, Convites, Atualizações e Configurações como "utilitários" (`calendario-web/frontend/src/features/lobby/LobbyPage.jsx:15`). Depois de `chat-inicio`, essa página deixa de ser usada e fica para esta tarefa apagar.
5. No servidor, cada módulo com dado próprio tem as suas rotas ligadas em `calendario-web/backend/src/app.js`: histórico de atividades (linhas 10 e 59), pedidos de atualização (11 e 60), convites (12 e 61), simulações (21 e 70), doces (29 e 78) e resumo da semana (31 e 80).
6. O resumo da semana junta hábitos, finanças, emoções, tarefas e **doces** (`calendario-web/backend/src/controllers/weeklySummaryController.js:88-102`; a parte de doces vem de `computeRanking`, importada do controller de Doces na linha 10 e usada nas linhas 98 e 101). A tela do resumo importa funções da pasta de Doces (`calendario-web/frontend/src/features/resumo/ResumoPage.jsx:8`).
7. Configurações é uma página só, com quatro blocos em sequência: aparência, ativar avisos, botão de teste e preferências (`calendario-web/frontend/src/features/settings/SettingsPage.jsx:42-80`). Dentro das preferências já existe o campo "Itens exibidos no log de atividades" (`PreferencesForm.jsx:132-143`).

### Inventário por módulo

Caminhos do frontend relativos a `calendario-web/frontend/src/`; do backend, a `calendario-web/backend/`.

**Galeria — sai. Não tem dado próprio.**

- Telas: `features/gallery/GalleryPage.jsx`, `GalleryGrid.jsx`, `GalleryMonthStrip.jsx`, `Lightbox.jsx`, `galleryUtils.js`.
- Ligações: `App.jsx:12` (importação) e `:58` (rota); `constants/appModules.js:13`; `components/layout/appSections.js:17`.
- Estilos: blocos `gallery-*` e do visualizador de foto em `styles/calendar.css`, a partir da linha 545 (limites exatos a confirmar na missão).
- Servidor: nada. As fotos são os anexos dos compromissos e continuam lá.
- Dependências: `Lightbox.jsx` só é usado pela Galeria. `IMAGE_MIME` e `parseDateOnly`, de `features/calendar/calendarUtils.js`, são usados pela Galeria e por outras telas, e ficam. Se `calendario-enxuto` escolher mostrar as fotos em tela cheia, o `Lightbox.jsx` muda de pasta em vez de ser apagado.

**Simulações do Financeiro — a tela sai; os dados ficam no banco (decisão do usuário em 17/12/2026).**

- Telas: `features/financeiro/FinanceSimulation.jsx`; em `features/financeiro/FinanceiroPage.jsx`, a importação (linha 17), a aba "Simulação" (linha 30) e o trecho que a desenha (506-513).
- Chamadas: `services/api.js:308-322` e a lista de exportação nas linhas 708-711.
- Estilos: blocos `finance-simulation-*` em `styles/finance.css`, a partir da linha 436.
- Servidor: `src/controllers/financeSimulationController.js`, `src/routes/financeSimulationRoutes.js`; `src/app.js:21` e `:70` saem. O modelo `src/models/FinanceSimulation.js` **fica**, porque os dados ficam no banco.
- Testes: nenhum.

**Doces — exportar e apagar. Tem dado (os registros de doces).**

- Telas: `features/doces/DocesPage.jsx`, `JusticeScale.jsx`, `CandyHoldButton.jsx`, `CandyRankingBoard.jsx`, `CandyHistoryList.jsx`, `candyConfig.js`, `candyUtils.js` e o teste `candyUtils.test.js`.
- Ligações: `App.jsx:21` e `:54`; `constants/appModules.js:10`; `components/layout/appSections.js:13`.
- Chamadas: `services/api.js:509-529` e a lista de exportação nas linhas 728-731.
- Estilos: `styles/doces.css` e a linha que o inclui (`styles/index.css:20`); `candy-page-header` em `styles/base.css:55` e `:71`; um comentário em `styles/tarefas.css:3`.
- Servidor: `src/models/CandyEntry.js`, `src/controllers/candyEntryController.js`, `src/routes/candyEntryRoutes.js`, `src/utils/candyLimits.js`; `src/app.js:29` e `:78`.
- Testes: `tests/integration/controllers/weeklySummaryController.test.js` importa o registro de doces (linha 9), cria um (linha 99) e confere o placar (144-146).
- Dependências: o resumo da semana (`weeklySummaryController.js:10`, `:98`, `:101`); a tela do resumo (`features/resumo/ResumoPage.jsx:8`, e o uso nas linhas 72-73 e 161-180); o rótulo "doce" na tela de atividades (`features/activity/ActivityPage.jsx:18`) e na lista de módulos do histórico (`src/models/ActivityLog.js:9`); os arquivos `hooks/useEmotionJarPhysics.js` e `hooks/useDeviceTilt.js`, usados pela balança (`features/doces/JusticeScale.jsx:3-4`) e pelo pote de emoções.

**Atualizações — exportar e apagar. Tem dado (os pedidos de atualização).**

- Telas: `features/updates/UpdatesPage.jsx`, `UpdateBoard.jsx`, `UpdateCard.jsx`, `UpdateForm.jsx`.
- Ligações: `App.jsx:14` e `:60`; `constants/appModules.js:16`; `components/layout/appSections.js:18`; `features/lobby/LobbyPage.jsx:15`.
- Chamadas: `services/api.js:177-199` e a lista de exportação nas linhas 653-658.
- Servidor: `src/models/UpdateRequest.js`, `src/controllers/updateRequestController.js`, `src/routes/updateRequestRoutes.js`, `src/seedUpdateRequests.js`; `src/app.js:11` e `:60`; `src/migrateTeams.js:16` e `:37`; um comentário em `src/models/WatchlistItem.js:8`.
- Testes: nenhum.
- Dependências que **não** podem sair junto: as classes de estilo do quadro, `update-board`, `update-column`, `update-column-list`, `update-column-count` e `update-empty` (`styles/calendar.css:664-700`), e as do cartão, `update-card`, `update-card-title`, `update-card-description`, `update-card-footer`, `update-card-meta`, `update-card-actions` e `update-card-delete` (`styles/components.css:87` e a seção "Cards de kanban", a partir da linha 407), também são usadas por Convites (`features/invites/InviteBoard.jsx:5-33`, `InviteCard.jsx:14-20`) e pela parte de convites do compromisso (`features/calendar/InviteSection.jsx:98`). Só as classes das anotações do pedido (`update-card-notes*`, `components.css:483` em diante) e as dos três estados do pedido (`components.css:440-449`) parecem ser exclusivas de Atualizações (a confirmar por busca na missão 16); o ícone `tool` é usado em `features/financeiro/FinanceGoals.jsx:118`; `components/ui/MoveControls.jsx` é usado também pela Watchlist (`features/watchlist/WatchlistCard.jsx:112`); `src/services/aiService.js` continua, porque a busca de capas usa `summarizeGameSynopsis` (`src/services/posterSearch.js:1`). A função `generateTaskDraft` (`aiService.js:13`) fica sem uso; se `frases-de-teste` não a reaproveitou (a confirmar), sai também.
- Os avisos de pedido de atualização (links para `/app/atualizacoes`) somem com o módulo, como o plano de `catalogo-completo` já prevê.

**Resumo da Semana — a tela sai; a conta continua para o aviso semanal.**

- Tela: `features/resumo/ResumoPage.jsx` (tem links para `/app/emocoes`, linhas 136 e 142, e para `/app/doces`, linhas 164 e 177).
- Ligações: `App.jsx:23` e `:56`; `constants/appModules.js:4`; `components/layout/appSections.js:15`.
- Chamadas: `services/api.js:558-560` e a linha 738 da lista de exportação.
- Estilos: `styles/resumo.css` e a linha que o inclui (`styles/index.css:22`); `resumo-header` em `styles/base.css:58`.
- Servidor: `src/controllers/weeklySummaryController.js`, `src/routes/weeklySummaryRoutes.js`; `src/app.js:31` e `:80`. As contas de hábitos, finanças, emoções e tarefas (linhas 12-86) ficam: o plano de `catalogo-completo` as leva para um serviço usado pelo aviso `H.semanal`.
- Testes: `tests/integration/controllers/weeklySummaryController.test.js`.

**Atividades — vira um registro dentro de Configurações. O dado fica.**

- Tela: `features/activity/ActivityPage.jsx` (usa a lista de pessoas do calendário; os rótulos dos módulos estão nas linhas 9-19).
- Ligações: `App.jsx:13` e `:59`; `constants/appModules.js:14`; `components/layout/appSections.js:1-6`; `features/lobby/LobbyPage.jsx:15`.
- Chamadas: `services/api.js:652`.
- Estilos: seção "Log de atividades" em `styles/components.css`, a partir da linha 336.
- Servidor (fica todo): `src/models/ActivityLog.js`, `src/controllers/activityLogController.js`, `src/routes/activityLogRoutes.js`, `src/services/activityLogger.js` (a função `logActivity`, chamada por muitas rotas); `src/app.js:10` e `:59`; o limite de itens em `src/models/Settings.js` (`activityLogLimit`).

**Convites — já saiu do app em `chat-inicio` (Entrega 1). Aqui só se confere e limpa o que sobrou.**

Decisão do usuário em 17/12/2026: o convite acabou; todo compromisso é dos dois, menos o dito como de uma pessoa só. O inventário abaixo é o do app de hoje e serve de lista de conferência.

- Telas: `features/invites/InvitesPage.jsx`, `InviteBoard.jsx`, `InviteCard.jsx` (usam a lista de convites do fornecedor de dados do calendário).
- Ligações: `App.jsx:15` e `:61`; `constants/appModules.js:15`; `components/layout/appSections.js:1-6`; `features/lobby/LobbyPage.jsx:15`.
- Chamadas: `services/api.js:201-215`.
- Servidor (sai em `chat-inicio`; os registros ficam no banco, sem uso): `src/models/Invitation.js`, `src/controllers/invitationController.js`, `src/routes/invitationRoutes.js`; `src/app.js:12` e `:61`.
- A parte de convites dentro do compromisso (`features/calendar/InviteSection.jsx`) dá lugar a "de quem é", também em `chat-inicio`.

**Restos da tela inicial antiga** (herdados de `chat-inicio`): `features/lobby/LobbyPage.jsx`, `App.jsx:8`, `styles/lobby.css` (incluído em `styles/index.css:15`) e os textos que ainda dizem "lobby" (`components/layout/Topbar.jsx:65-66`, `features/auth/RegisterPage.jsx:79`). `features/lobby/CouplePairing.jsx` é reaproveitado pela tela nova e fica.

**Emoções** não é desta tarefa, e a tela não sai: `emocoes-popup` só a tira da lista de módulos.

## Resultado

- A lista de módulos fica com Calendário, Tarefas, Financeiro, Hábitos, Veículos, Watchlist e Configurações.
- Galeria e a aba de simulações deixam de existir. As simulações já salvas continuam guardadas no banco, sem tela.
- Doces e Atualizações deixam de existir no app, e os dados deles estão guardados em arquivos que o dono baixou e conferiu **antes** de qualquer coisa ser apagada do banco.
- Atividades passa a morar dentro de Configurações; o endereço antigo leva para o novo. Convites não existe mais.
- A tela Resumo sai (pergunta 3), e o resumo da semana deixa de ler Doces.
- Nenhuma tela que fica perde estilo, ícone ou peça por causa das que saíram.
- A página antiga da tela inicial e os estilos dela saem do código.

## Decisões já tomadas

- Galeria sai: não tem dado próprio, só lia os anexos dos compromissos.
- Financeiro fica, sem a tela de simulações; os dados das simulações ficam no banco (decisão do usuário em 17/12/2026).
- Doces e Atualizações: exportar os dados para arquivo e apagar.
- Atividades vira um registro dentro de Configurações.
- Convites saiu do app (decisão do usuário em 17/12/2026, executada em `chat-inicio`).
- Resumo da semana vira aviso semanal; a tela sai. O resumo deixa de ler Doces.
- Emoções ganha o popup e a tela fica escondida (tarefa `emocoes-popup`); o resumo continua lendo Emoções.
- Sem migração de banco: continua o mesmo MongoDB.
- Regra deste planejamento: toda tarefa que apaga dados tem um passo de cópia antes e um de conferência depois, e a missão que apaga vem por último.

## Restrições e notas

- **A ordem é a segurança.** Primeiro o que só muda de lugar ou sai sem dado (missões 1 a 10). Depois a cópia e a conferência pelo dono (11 a 14). Depois sai o código de Doces e Atualizações (15 a 17). O banco só é tocado na missão 19, a última que muda alguma coisa de verdade; a 20 é a conferência final.
- **A cópia é feita pelo próprio app, não por acesso direto ao banco.** Nasce uma rota de exportação, atrás do login, que devolve só os dados do casal de quem pediu, e um botão em Configurações que baixa o arquivo. Assim ninguém precisa abrir o banco de produção para copiar, e a cópia segue a mesma regra de "cada casal vê só o seu".
- **O apagar exige o arquivo.** O comando que apaga recebe o arquivo de cópia, compara registro por registro com o banco e só apaga se todo registro do banco estiver no arquivo. Faltou um, não apaga nada e diz qual.
- **O comando de apagar é rodado de propósito, com o endereço do banco informado na hora.** O `.env` do backend aponta para o banco de produção; o comando nunca o usa em silêncio, mostra o nome do banco e as contagens e pede confirmação. Os testes usam o banco de mentira em memória.
- **O arquivo de cópia não entra no repositório.** Ele tem dados pessoais; fica com o dono, fora do git.
- **Estilos compartilhados.** As classes `update-*` são de Convites também (ver o inventário). A regra da tarefa é: antes de apagar qualquer bloco de estilo, ícone ou componente, buscar pelo nome no projeto inteiro; se alguém ainda usa, fica.
- **Endereços antigos continuam chegando.** Avisos já gravados no sino apontam para `/app/convites`, `/app/atividades`, `/app/atualizacoes`, `/app/doces` e `/app/resumo`. `/app/atividades` ganha redirecionamento para o endereço novo; os outros, inclusive `/app/convites`, caem na tela inicial pelo tratamento que já existe (`App.jsx:66`).
- **O histórico de atividades guarda linhas de módulos que saem.** Linhas antigas com o módulo "doce" ou de pedidos de atualização continuam no registro; os rótulos delas ficam na tela, para não aparecer um nome vazio. O valor "doce" continua aceito na lista de `ActivityLog.js:9`.
- **Configurações vai receber mais gente.** `ajustes-de-avisos` cria a página "Avisos" e `agenda-google` um cartão do Google, os dois em `features/settings/`. A forma de Configurações escolhida no protótipo desta tarefa precisa ter lugar para eles.
- **O fornecedor de dados do calendário** já não carrega convites quando esta tarefa roda (`chat-inicio` tirou). Se sobrar alguma leitura, ela sai na Missão 4.
- **Peças compartilhadas com outras tarefas da Entrega 2.** `hooks/useEmotionJarPhysics.js` e `hooks/useDeviceTilt.js` (Doces e pote de emoções) e `components/ui/MoveControls.jsx` (Atualizações e Watchlist) só são apagados por quem rodar por último entre esta tarefa e `watchlist-enxuta`. Atenção: `useEmotionJarPhysics.js` e `useDeviceTilt.js` **não são apagados por ninguém**, porque o pote de emoções continua.
- **Anexos de pedidos de atualização.** Se o pedido de atualização guarda imagem fora do banco (a confirmar ao ler `UpdateRequest.js` na missão 11), a cópia leva o endereço da imagem, e as imagens em si não são apagadas nesta tarefa.
- **Os testes do frontend só cobrem funções puras.** Aqui isso significa testar as listas (módulos, seções, rótulos); as telas são conferidas por `npm run build` e pelo roteiro manual.
- **Verificação "build"**: no backend, `npm test` inteiro em `calendario-web/backend`; no frontend, `npm test` e `npm run build` em `calendario-web/frontend`.

## Perguntas em aberto

**Respostas do usuário na segunda rodada (17/12/2026).** Onde o texto deste plano disser outra coisa, vale o que está aqui.

- 1: **(C) a tela de simulações sai e os dados ficam no banco**, sem exportar nem apagar (antes A). Já no plano: Missões 11, 14, 17, 19 e 20.
- 2: não foi levada ao usuário; vale (B) para Doces e Atualizações.
- 3: (A) a tela Resumo só sai depois que o resumo na conversa existir. Já era o valor do plano.
- Emoções **não** sai inteira: a tela continua, escondida (ver `emocoes-popup`). As peças do pote que este plano dividia com Doces não podem ser apagadas.

**1. As simulações salvas do Financeiro: o que fazer com os dados?** O roadmap diz que as simulações saem, sem falar dos dados.

- **A. Exportar junto com Doces e Atualizações e apagar.** Custo: quase nenhum; a rota de exportação e o comando já existem para os outros dois.
- **B. Apagar sem exportar.** Custo: nenhum; contraria a regra de copiar antes de apagar.
- **C. Tirar a tela e deixar os dados no banco, sem uso.** Custo: nenhum agora; fica um registro órfão no banco e o modelo precisa continuar no código ou vira lixo sem dono.
- **Recomendação**: A.
- **Valor provisório**: A.

**2. Em que formato sai o arquivo de cópia?**

- **A. Só a cópia completa** (um arquivo de dados, fiel ao banco, que serve para restaurar). Custo: o menor; difícil de ler por uma pessoa.
- **B. A cópia completa e uma planilha simples por módulo**, para abrir e ler. Custo: 1 missão a mais (a 12).
- **C. Só a planilha.** Custo: igual ao da B; não serve para restaurar com segurança.
- **Recomendação**: B.
- **Valor provisório**: B.

**3. Quando a tela Resumo sai?** Esta tarefa depende só de `chat-inicio`, mas o aviso semanal que substitui a tela é de `catalogo-completo`.

- **A. Só depois que o aviso semanal existir.** Custo: nenhum; a missão 10 espera aquela tarefa, e o resto desta segue.
- **B. Agora, mesmo sem o aviso.** Custo: nenhum; o casal fica sem resumo da semana até o aviso chegar.
- **C. Agora, mas com um link para o resumo dentro de Configurações até o aviso existir.** Custo: pequeno; uma tela a mais para tirar depois.
- **Recomendação**: A.
- **Valor provisório**: A.

## Onde cada coisa mora

- **Lista de módulos e seções** — estender (reduzindo) `calendario-web/frontend/src/constants/appModules.js` e `components/layout/appSections.js`; novos testes ao lado.
- **Rotas das telas** — estender `calendario-web/frontend/src/App.jsx`: saem as rotas dos módulos removidos; entra o endereço de Atividades dentro de Configurações e o redirecionamento do antigo.
- **Configurações** — estender `calendario-web/frontend/src/features/settings/SettingsPage.jsx` com as entradas novas, na forma escolhida no protótipo.
- **Registro de atividades** — reaproveitar `features/activity/ActivityPage.jsx`, levando-o para `features/settings/`; o servidor e `api.getActivityLog` não mudam.
- **Convites** — nada a construir. Conferir por busca (`invit`, `convite`) que não sobrou tela, rota, chamada, estilo sem uso nem item de menu; apagar o que sobrou.
- **Resumo sem Doces** — estender `calendario-web/backend/src/controllers/weeklySummaryController.js` (ou o serviço para onde `catalogo-completo` tiver levado as contas).
- **Exportação** — nova: rota e controller em `calendario-web/backend/src/`, atrás do porteiro de login que já existe (`middleware/auth.js`); a montagem da planilha é uma função pura à parte.
- **Botão de baixar** — novo, pequeno, em `features/settings/`; chamada nova em `calendario-web/frontend/src/services/api.js`.
- **Comando de apagar** — novo, em `calendario-web/backend/src/`, ao lado de `seed.js` e `migrateTeams.js`, com a parte que compara e apaga separada numa função testável.
- **Saídas** — os arquivos listados no inventário, módulo a módulo.
- **`migrateTeams.js`** — estender (reduzindo): sai a menção a `UpdateRequest` (linhas 16 e 37).

## Especificação de tela

A mudança visual desta tarefa é em Configurações, que deixa de ser uma página curta. **Antes das missões 3 e 4 existe um protótipo descartável, que o dono do projeto precisa aprovar**: página solta, com dados de mentira (uns vinte registros de atividade, dois convites, um pendente), sem servidor, nos tokens reais, em claro e escuro, em 390 px e numa largura de tablet. A variação escolhida e os ajustes ficam anotados neste arquivo antes da missão 3.

Comum às três variações: Atividades aparece como uma lista simples de "quem fez o quê e quando", com a cor da pessoa, sem o cabeçalho de módulo; há lugar para "Uso da IA" (aba criada em `chat-inicio`), para "Avisos" (`ajustes-de-avisos`) e para o cartão do Google (`agenda-google`); o botão "Baixar meus dados" existe só enquanto a exportação estiver valendo.

- **Variação A — Configurações como índice.** A página vira uma lista de entradas (Aparência, Avisos, Preferências, Uso da IA, Registro de atividades, Meus dados), e cada uma abre a sua página. Vale mostrar porque é a que melhor recebe o que ainda vai chegar.
- **Variação B — página única com blocos que abrem.** Tudo na mesma página, em blocos recolhidos; o registro de atividades mostra os cinco mais recentes e um "ver tudo". Vale mostrar porque não acrescenta navegação.
- **Variação C — a página de hoje mais dois links.** A página continua como está, e no fim ganha "Registro de atividades", que abre a tela atual quase sem mexer. Vale mostrar porque é a mais barata e a de menor risco.

O protótipo precisa responder: se o registro de atividades mantém o filtro por pessoa; como aparecem as linhas antigas de Doces e de Atualizações no registro; onde fica o botão de baixar os dados.

## Plano de testes

Frontend (vitest, funções puras):

- **UC7** — a lista de módulos tem exatamente os que ficam, e nenhum endereço de módulo removido. `calendario-web/frontend/src/constants/appModules.test.js` (novo). Missões 1 e 5.
- **UC8** — seções: o endereço de Atividades dentro de Configurações cai na seção de Configurações; os endereços removidos não têm seção própria. `calendario-web/frontend/src/components/layout/appSections.test.js` (novo). Missões 1 e 5.
- **UC9** — rótulos do registro de atividades: toda chave de módulo que o servidor aceita tem rótulo, inclusive as dos módulos que saíram. Teste novo ao lado da tela do registro. Missão 3.

Backend (jest, banco de mentira em memória):

- **UC1** — o resumo da semana responde sem a parte de doces, e as partes de hábitos, finanças, emoções e tarefas continuam iguais. `calendario-web/backend/tests/integration/controllers/weeklySummaryController.test.js` (ajustado: saem as linhas 9, 99 e 144-146). Missão 9.
- **UC2** — exportação: devolve todos os registros do módulo pedido que são do casal de quem pediu, com a contagem; não devolve nada de outro casal; sem login é recusado; módulo desconhecido é recusado. `tests/integration/controllers/exportController.test.js` (novo). Missão 11.
- **UC3** — planilha: uma linha por registro, com cabeçalho, datas no formato do Brasil, e texto com vírgula, aspas ou quebra de linha sem estragar as colunas. `tests/unit/exportSheet.test.js` (novo). Missão 12.
- **UC4** — apagar: com o arquivo completo, os dados de Doces e de Atualizações ficam vazios e nada mais é tocado, em especial as simulações; com um registro do banco faltando no arquivo, nada é apagado e o erro diz qual; rodar de novo depois de apagar não quebra. `tests/integration/services/moduleCleanup.test.js` (novo). Missão 18.
- **UC5** — os endereços de Doces, Atualizações e Simulações deixam de responder; o de histórico de atividades continua respondendo como antes; o de convites já não responde desde `chat-inicio`. `tests/integration/controllers/removedRoutes.test.js` (novo). Missão 17.
- **UC6** — não sobrou nada de convite: nenhuma rota do servidor com esse prefixo, e a lista de módulos e as seções não citam Convites. `tests/integration/controllers/removedRoutes.test.js` e `appSections.test.js`. Missão 4.

Testes que já existem e precisam continuar passando:

- Frontend: todos os `*.test.js` de `calendario-web/frontend/src`, menos `features/doces/candyUtils.test.js`, que é apagado junto com Doces na missão 15.
- Backend: toda a pasta `calendario-web/backend/tests`. O modelo das simulações continua no código, então `couple.test.js` segue cobrindo esses dados na junção de dois espaços. Atenção a `tests/integration/controllers/authIsolation.test.js` (a confirmar se cita alguma rota que sai) e a `couple.test.js` (a junção de dois espaços percorre todos os modelos que têm `team`; tirar modelos não pode quebrá-la).

## Missões

Mudar de lugar e tirar o que não tem dado:

- [x] Missão 1: Frontend — testes das listas como devem ficar: módulos que permanecem e seção de cada endereço — verify: test (UC7, UC8)
- [x] Missão 2: Frontend — protótipo descartável de Configurações com as três variações, aprovado pelo dono e com a escolha anotada neste arquivo — verify: build
- [x] Missão 3: Frontend — o registro de atividades passa a morar em Configurações; o endereço antigo leva ao novo; rótulos antigos preservados — verify: test (UC9)
- [x] Missão 4: Full-stack — conferir que o convite saiu inteiro em `chat-inicio` e apagar o que tiver sobrado (estilos sem uso, seção do calendário, leitura no fornecedor de dados) — verify: test (UC6)
- [x] Missão 5: Frontend — Atividades sai da lista de módulos e das seções do calendário — verify: test (UC7, UC8)
- [x] Missão 6: Frontend — a Galeria sai: telas, rota, entrada na lista e estilos — verify: build
- [x] Missão 7: Frontend — a aba de simulações sai do Financeiro: tela, chamadas e estilos — verify: build
- [x] Missão 8: Frontend — saem a página antiga da tela inicial, os estilos dela e os textos que ainda dizem "lobby" — verify: build
- [x] Missão 9: Backend — o resumo da semana deixa de ler Doces — verify: test (UC1)
- [x] Missão 10: Frontend — a tela Resumo sai (quando o aviso semanal existir, conforme a pergunta 3) — verify: build

Copiar e conferir:

- [x] Missão 11: Backend — rota de exportação de Doces e Atualizações, só do próprio casal, com contagem (as simulações não entram: ficam no banco) — verify: test (UC2)
- [x] Missão 12: Backend — a exportação entrega também uma planilha simples por módulo — verify: test (UC3)
- [x] Missão 13: Frontend — botão "Baixar meus dados" em Configurações, um por módulo — verify: build
- [x] Missão 14: Operação — o dono baixa os arquivos, abre cada um e confere a contagem com o que as telas de Doces e Atualizações ainda mostram — verify: build

Tirar o código dos módulos apagados:

- [x] Missão 15: Frontend — Doces sai: telas, rota, entrada na lista, chamadas, estilos e o teste dele — verify: build
- [x] Missão 16: Frontend — Atualizações sai: telas, rota, entrada na lista e chamadas; os estilos usados por Convites ficam — verify: build
- [x] Missão 17: Backend — saem as rotas e os controllers de Doces, Atualizações e Simulações; a exportação e os modelos ficam até o fim, e o modelo das simulações fica de vez — verify: test (UC5)
- [x] Missão 18: Backend — comando de apagar que exige o arquivo de cópia e confere tudo antes de apagar — verify: test (UC4)

Apagar, por último:

- [x] Missão 19: Operação — apagar do banco os dados de Doces e Atualizações com o comando e os arquivos da missão 14; os dados das simulações não são tocados — verify: build
- [x] Missão 20: Full-stack — conferência depois de apagar: contagem zero de Doces e Atualizações no banco, simulações intactas, arquivos guardados, app sem os módulos; saem do código os modelos de Doces e Atualizações, as sementes, a exportação, o botão e o comando; testes e build — verify: build

## Execução (19/12/2026)

O plano estava defasado em vários pontos; valeu o código de hoje e o pedido do coordenador:

- **Missão 2 (protótipo).** Não houve protótipo: a regra da execução foi "telas: só o funcional". Ficou a **Variação C**: a página de Configurações de hoje, com uma linha "Registro de atividades" no fim (mesmo padrão da linha "Avisos"), que abre `/app/configuracoes/atividades`. O filtro por pessoa continua; as linhas antigas de Doces e Convites mantêm o rótulo (`features/settings/activityLabels.js`). Não há botão "Baixar meus dados" (ver missões 11 a 13).
- **Missões 1, 3 e 5.** `ActivityPage` virou `features/settings/AtividadesPage.jsx`; `/app/atividades` redireciona. A lista de módulos e as seções já saíram enxutas de uma vez (Resumo, Doces, Galeria, Atividades e Atualizações); as telas foram saindo nas missões seguintes. Configurações ganhou seção própria (`configuracoes`): os atalhos do calendário não aparecem mais lá.
- **Missão 4.** O convite já tinha saído inteiro em `chat-inicio` (sem modelo, rota, tela ou chamada). Sobraram só as classes `update-*`, que saíram na missão 16 porque mais ninguém as usava. O campo `notifyOnInvite` de `Settings` ficou (é dado gravado; sem tela).
- **Missão 8.** `LobbyPage.jsx` já não existia; `lobby.css` só tinha os estilos de juntar o casal e virou `casal.css`.
- **Missões 9 e 10.** O aviso `H.semanal` já existia (`catalogo-completo`), então a tela Resumo saiu junto com a rota `/api/weekly-summary` e o controller. As contas continuam em `services/weeklySummary.js` (sem Doces); o teste foi para `tests/integration/services/weeklySummary.test.js`.
- **Missões 11 a 14 (trocadas).** Em vez de rota de exportação e botão no app, a cópia é feita por um comando no servidor, no padrão de `migrateAlternado.js`: `src/limparModulos.js` (não lê o `.env`; endereço em `--banco=`). `exportar` grava em `backups/` a cópia fiel (`modulos-<banco>-<data>.json`, EJSON: volta com os mesmos tipos) e uma planilha por módulo (`-doces.csv`, `-atualizacoes.csv`, separador `;`, datas do Brasil). As regras ficam em `src/services/moduleCleanup.js` e leem as coleções direto (`candyentries`, `updaterequests`), sem modelo. A missão 14 (conferência do dono) passa a ser abrir os arquivos gerados pelo `exportar` na VPS.
- **Missões 15 a 17.** Saíram as telas, rotas, controllers e **também os modelos** de Doces e Atualizações (o comando não precisa deles), `candyLimits.js`, `seedUpdateRequests.js`, a menção em `migrateTeams.js`, `generateTaskDraft` (sem outro uso) e `MoveControls` (a Watchlist já não usava). O modelo `FinanceSimulation` fica e passou a ser carregado por `coupleService.js`, para a junção de dois espaços continuar levando as simulações. O código publicado não lê essas coleções: funciona com os dados ainda no banco e depois de apagados.
- **Missão 18.** `apagar` usa a cópia mais recente do mesmo banco em `backups/` e recusa se ela tiver mais de 24 horas, se a contagem de algum módulo não bater ou se algum registro do banco não estiver nela (diz qual). Sem `--confirmar` só mostra; com `--confirmar` apaga só os registros que estão na cópia e roda a conferência. `conferir` termina com erro se sobrou Doce ou Atualização e mostra as simulações (que ficam). Testado de ponta a ponta num banco em memória.

**Missões 19 e 20 (operação, depois de publicar e com a confirmação do dono), na VPS, em `calendario-web/backend`:**

1. `node src/limparModulos.js exportar --banco=<endereço>` e guardar os três arquivos de `backups/` fora da VPS;
2. abrir as planilhas e conferir as contagens;
3. `node src/limparModulos.js apagar --banco=<endereço>` (só mostra);
4. `node src/limparModulos.js apagar --banco=<endereço> --confirmar` (no mesmo dia da cópia);
5. `node src/limparModulos.js conferir --banco=<endereço>`: deve dizer "Doces 0, Atualizações 0 ... OK".

Depois disso, numa limpeza futura, saem `limparModulos.js` e `services/moduleCleanup.js` (com os testes).

## Como saber que ficou pronto

1. Abrir a lista de módulos: aparecem Calendário, Tarefas, Financeiro, Hábitos, Veículos, Watchlist e Configurações. (Emoções também some da lista, pela tarefa `emocoes-popup`, mas a tela continua aberta pelo link da folha de humor.)
2. Abrir Configurações: lá está o registro de atividades. Tocar num aviso antigo de convite: ele abre a tela inicial, sem erro.
3. Abrir o Financeiro: não há aba de simulação, e o resto funciona. Abrir um compromisso com foto no Calendário: a foto continua lá.
4. Conferir os arquivos baixados: abrem, têm a quantidade de registros anotada na missão 14, e a planilha é legível.
5. Digitar os endereços antigos de Doces, Atualizações, Galeria e Resumo: todos caem na tela inicial, sem tela quebrada.
6. Rodar `npm test` em `calendario-web/backend` e `npm test` mais `npm run build` em `calendario-web/frontend`: tudo passa. Abrir o formulário de um compromisso: o seletor "de quem é" está com o visual de antes.

## Riscos

- **Apagar dado que não foi copiado.** Corte: o comando só apaga com o arquivo completo em mãos; a missão 19 vem depois da conferência do dono na 14; se qualquer contagem não bater, a 19 não roda e os dados ficam no banco sem tela, que não faz mal a ninguém.
- **Rodar o apagar no banco errado.** Corte: endereço informado na hora, nome do banco e contagens na tela, confirmação escrita; sem confirmação, o comando só mostra o que faria.
- **Tirar um estilo, ícone ou componente que outra tela usa** (o caso das classes `update-*` e de Convites). Corte: busca pelo nome antes de cada remoção; na dúvida, fica. O passo 6 da verificação confere o formulário de compromisso de propósito.
- **O casal fica sem resumo da semana** entre a saída da tela e a chegada do aviso. Corte: a pergunta 3, com a missão 10 esperando `catalogo-completo`.
- **`chat-inicio` cortou a retirada do convite** (é o último corte previsto naquele plano). Corte aqui: a Missão 4 passa a fazer a retirada inteira, com a lista do inventário acima.
- **Alguém ainda usa as simulações ou os Doces.** Corte: as telas de Doces e Atualizações só saem (missões 15 e 16) com os arquivos já baixados; a de simulações (missão 7) sai sem arquivo, porque o dado não é apagado; desfazer é devolver a tela, porque o dado de Doces continua no banco até a missão 19 e o das simulações fica no banco de vez.
- **A tarefa é comprida (20 missões) e tem espera humana no meio.** Corte: os três blocos são independentes; o primeiro (1 a 10) entrega a lista enxuta sozinho, e os outros podem ficar para depois sem deixar nada quebrado.
- **Outra tarefa da Entrega 2 apaga uma peça compartilhada antes da hora.** Corte: a nota das peças compartilhadas vale nos três planos (`emocoes-popup`, `watchlist-enxuta` e este).

## Entrega para as próximas

Conferido com `docs/roadmaps/app-ativo/costuras.md`:

- Nenhum nome de `costuras.md` é contrariado. A tarefa não cria registro, ação nem aviso novo.
- Faltam em `costuras.md` (são temporários ou de tela, mas outras tarefas esbarram neles):
  - o endereço novo de Atividades dentro de Configurações (`/app/configuracoes/atividades`), para `ajustes-de-avisos` seguir o mesmo padrão com a página "Avisos";
  - a rota de exportação e o comando de apagar, que nascem e morrem nesta tarefa;
  - onde ficam os comandos avulsos do servidor (este plano e o de `sem-vez-alternada` usam `calendario-web/backend/src/`, ao lado de `seed.js`).
- Para `catalogo-completo`: o resumo da semana sem Doces; os avisos de pedido de atualização deixam de existir junto com o módulo; aviso de convite não existe mais.
- Para `ajustes-de-avisos` e `agenda-google`: a forma de Configurações escolhida no protótipo, com lugar para a página "Avisos" e para o cartão do Google.
- Para `emocoes-popup` e `watchlist-enxuta`: o combinado sobre as peças compartilhadas (`MoveControls.jsx` só é apagado por quem rodar por último; `useEmotionJarPhysics.js` e `useDeviceTilt.js` ficam, porque o pote de emoções continua).
- Para `calendario-enxuto`: a Galeria saiu; as fotos só aparecem dentro do Calendário.

## Aparência

Segue a ordem de [visual.md](../../roadmaps/app-ativo/visual.md): capturas "antes", protótipo, construção, movimento, acabamento e revisão final. Skills além do padrão nesta tarefa: `design-tokens` (apagar estilo sem uso). A tarefa só fica pronta com as capturas "depois" e sem achado que bloqueie.

## Fora do escopo

- Mexer na tela de Emoções (ela continua; ver `emocoes-popup`).
- Enxugar Calendário e Watchlist (`calendario-enxuto`, `watchlist-enxuta`).
- Criar o aviso semanal (`catalogo-completo`).
- Mudar como o histórico de atividades é gravado, ou limpar linhas antigas dele.
- Apagar do banco os registros antigos de convite (ficam lá, sem uso, até o usuário autorizar).
- Apagar imagens guardadas fora do banco.
- Apagar os dados antigos das marcas de lembrete (`ReminderLog`, `HabitReminderLog`), que `avisos-essenciais` deixou no banco.
- Qualquer mudança em Tarefas, Hábitos, Veículos ou no resto do Financeiro.

## Operação no banco (19/12/2026)

Com o OK do dono: exportados 18 Doces e 15 Atualizações (cópia fora da VPS, guardada pelo dono), apagados com `limparModulos.js apagar --confirmar` e conferido "Doces 0, Atualizações 0, simulações do Financeiro 2 (ficam). OK". Missões 14, 19 e 20 feitas. Falta numa limpeza futura: tirar limparModulos.js, moduleCleanup.js e os testes.

## Limpeza final (20/12/2026)

Saíram `limparModulos.js`, `services/moduleCleanup.js` e os dois testes deles: os dados já foram apagados e conferidos.
