# Tarefa: Watchlist enxuta (lista para consultar; os itens nascem na conversa)

**Status**: Funcional pronto; visual pendente · **Tipo**: Full-stack (quase tudo tela) · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 2 · **Depende de**: acoes-restantes

## Problema

A tela de filmes, séries e jogos foi feita como um quadro de três colunas com arrastar, filtros e um formulário grande com busca de capa. Para anotar "Duna" a pessoa abre o módulo, toca no botão, digita, espera a busca, escolhe a capa, escolhe o tipo e salva. Depois de `acoes-restantes`, basta escrever "anota Duna pra gente assistir" na conversa. A tela passa a servir para outra coisa (olhar a lista na hora de escolher o que ver, marcar como visto e dar a nota), e o quadro, o arrastar e o formulário grande viram peso.

## Como funciona hoje

Caso concreto: a Maria quer anotar "Duna" e, dias depois, marcar como visto e dar a nota.

1. Ela abre Watchlist. A tela busca todos os itens e todas as notas (`calendario-web/frontend/src/features/watchlist/WatchlistPage.jsx:25-32`).
2. No topo ficam os filtros de tipo e "só pendentes" (`WatchlistPage.jsx:20-21`, `:48-50`, `:75-80`; componente `WatchlistFilters.jsx`).
3. Abaixo, o quadro de três colunas, "quero ver", "em andamento" e "visto" (`WatchlistPage.jsx:82-89`; `WatchlistBoard.jsx`, que usa `STATUS_COLUMNS` de `watchlistUtils.js` e o arrastar de `useDragAndDrop`).
4. Ela toca no botão flutuante "Adicionar item" (`WatchlistPage.jsx:91-93`), que abre o formulário num modal (`:95-97`). O formulário (`WatchlistForm.jsx`, 246 linhas) busca capas enquanto ela digita, busca os detalhes do título escolhido, pede o tipo e uma observação, e só então cria o item.
5. O servidor grava (`calendario-web/backend/src/controllers/watchlistItemController.js:20-64`) e avisa o par.
6. Para marcar como visto, ela arrasta o cartão para a terceira coluna ou usa as setas do cartão (`WatchlistCard.jsx:112`, componente `MoveControls`). O quadro chama a mudança de estado (`WatchlistBoard.jsx`, função `handleDrop`), e o servidor trata a passagem para "visto" (`watchlistItemController.js:66-111`, em especial a linha 88).
7. Só depois de "visto" dá para avaliar (`calendario-web/backend/src/controllers/watchlistRatingController.js:30-32`). No cartão aparecem as notas de cada um em corações e o botão "Avaliar" ou "Editar minha nota" (`WatchlistCard.jsx:121-153`), que abre o formulário de nota num modal (`WatchlistPage.jsx:99-108`; `WatchlistRatingForm.jsx`). Quando os dois avaliam, sai um confete (`WatchlistCard.jsx:155-163`).
8. Apagar um item apaga também as notas dele (`watchlistItemController.js:135-159`).

Não existe nenhum teste das telas nem das regras puras da watchlist no frontend (`calendario-web/frontend/src/features/watchlist/` não tem arquivo `.test.js`).

## Resultado

- A tela vira uma lista simples, por seções, para consultar e agir com um toque.
- Os itens nascem na conversa ("anota Duna pra gente assistir"); a tela guarda só um jeito mínimo de adicionar (pergunta 1).
- Marcar como visto e dar a nota continuam, com menos toques.
- Um aviso de filme ("falta a sua nota", "sugestão para hoje") abre a tela já no item certo.
- Nenhum dado é apagado: os itens, os estados e as notas que existem continuam valendo.

| O que sai | O que fica |
|---|---|
| Quadro de três colunas e o arrastar entre colunas (`WatchlistBoard.jsx`) | A lista dos itens, com capa, título, tipo e quem adicionou |
| As setas de mover no cartão (`MoveControls` em `WatchlistCard.jsx:112`) | Mudar o estado com um toque ("Começar", "Marcar como visto") |
| O formulário grande com busca de capa enquanto digita (`WatchlistForm.jsx`) e o botão flutuante | A capa e os dados, preenchidos sozinhos pelo servidor |
| O filtro "só pendentes" | O filtro por tipo (filme, série, jogo) |
| O confete (a confirmar no protótipo) | As notas dos dois em corações e o formulário de nota (`WatchlistRatingForm.jsx`) |
| | Apagar item, com confirmação |

## Decisões já tomadas

- Watchlist fica enxuta; o chat cria os itens (roadmap, tabela de módulos).
- "Salvar filme" é uma ação do robô, em `services/actions/` (tarefa `acoes-restantes`), que já evita título repetido e preenche a capa quando a busca responde.
- A família de avisos de lazer (sugestão de filme, falta a sua nota) existe em `catalogo-completo`; o toque num aviso abre o item pelo endereço "tela + `?item=<id>`" (`costuras.md`, linha de `entrega-de-avisos`).
- Cor de pessoa diz quem adicionou ou avaliou, nunca o estado.
- Só os tokens de `calendario-web/frontend/src/styles/tokens.css`.

## Restrições e notas

- **Nada de dado é apagado nem convertido.** Os três estados do item continuam no banco (`quero_ver`, `em_andamento`, `visto_ouvido`); muda só como a tela os mostra.
- **A nota só existe depois de "visto".** A regra é do servidor (`watchlistRatingController.js:30-32`) e fica. Na tela enxuta, "Dar nota" num item ainda não visto marca como visto e abre a nota, em sequência.
- **Adicionar sem o formulário grande exige que o servidor complete os dados.** Hoje quem busca a capa é o formulário. A rota de criar passa a completar capa, gêneros e duração quando o pedido chega só com título e tipo, usando a mesma função da ação `saveWatchlistItem`. Se a busca falhar, o item é salvo só com o título.
- **`MoveControls` fica sem uso depois desta tarefa e de `enxugar-modulos`.** Hoje ele é usado aqui e nos pedidos de atualização (`calendario-web/frontend/src/features/updates/UpdateCard.jsx:56`), que saem em `enxugar-modulos`. Quem rodar por último apaga o componente de `calendario-web/frontend/src/components/ui/`.
- **O arrastar (`calendario-web/frontend/src/hooks/useDragAndDrop.js`) não é apagado**: o Calendário (`MonthView.jsx`, `WeekView.jsx`) e o Financeiro (`FinanceiroPage.jsx`) também o usam. Só sai o uso dele dentro da Watchlist.
- **Os testes do frontend só cobrem funções puras** (plano de `chat-inicio`, nota sobre `vitest.config.js`). Toda regra da lista vai para `watchlistUtils.js`, com teste; a tela é conferida por `npm run build` e pelo roteiro manual.
- **Estilos**: os nomes de classe do quadro em `calendario-web/frontend/src/styles/watchlist.css` saem junto com o quadro. A busca feita neste planejamento achou nomes `update-*` dentro de `watchlist.css`; antes de apagar qualquer bloco, conferir por busca se a classe ainda é usada em outro lugar (Convites, que também usava, sai do app em `chat-inicio`).
- **Limites visuais**: 390 px sem rolagem lateral, alvos de toque de 42 px ou mais, contraste AA nos temas e nos modos claro e escuro, respeito a "reduzir movimento".

## Perguntas em aberto

**Respostas do usuário na segunda rodada (17/12/2026).** Onde o texto deste plano disser outra coisa, vale o que está aqui.

- 1: (B) campo de uma linha na tela. 2: (A) seção "Vendo". Já eram os valores do plano.

**1. Dá para adicionar um item pela própria tela?**

- **A. Não; só pela conversa.** A tela tem um botão "Adicionar pelo chat", que leva à tela inicial. Custo: nenhum; sem o robô (IA fora do ar), não há como adicionar.
- **B. Um campo de uma linha na tela:** título e tipo, e o servidor completa a capa. Custo: 1 missão (a 7) mais a 3 no servidor. Funciona mesmo sem o robô.
- **C. Manter o formulário atual com a busca de capa.** Custo: nenhum agora; a tela não fica enxuta e continuam dois jeitos completos de fazer a mesma coisa.
- **Recomendação**: B.
- **Valor provisório**: B.

**2. O estado "em andamento" continua aparecendo?**

- **A. Sim, como uma seção "Vendo"**, entre "Para ver" e "Vistos". Custo: nenhum; útil para séries e jogos.
- **B. Não; só "Para ver" e "Vistos".** Quem está em andamento aparece em "Para ver" com uma marca. Custo: pequeno; perde-se o "estamos na metade".
- **C. Só para séries e jogos**; filme vai direto de "para ver" a "visto". Custo: pequeno; uma regra a mais por tipo.
- **Recomendação**: A.
- **Valor provisório**: A.

## Onde cada coisa mora

- **Regras puras da lista** (seções, ordem, próximo estado, "falta a sua nota", achar o item do endereço) — estender `calendario-web/frontend/src/features/watchlist/watchlistUtils.js`; reaproveitar `groupRatingsByItem`, `ratingByUser`, `isFullyRated` e `TYPE_META`, que já estão lá.
- **Tela** — estender `WatchlistPage.jsx` (continua sendo a página do endereço `/app/watchlist`, `calendario-web/frontend/src/App.jsx:53`).
- **Lista por seções** — novo componente em `features/watchlist/`, no lugar de `WatchlistBoard.jsx`.
- **Linha ou cartão do item** — estender `WatchlistCard.jsx`, tirando mover e confete.
- **Folha do item** — reaproveitar `Modal` (`calendario-web/frontend/src/components/ui/Modal.jsx`) ou a folha de baixo que `chat-inicio` tiver deixado; a escolha sai do protótipo.
- **Nota** — reaproveitar `WatchlistRatingForm.jsx`.
- **Filtro por tipo** — reaproveitar `WatchlistFilters.jsx`, sem o "só pendentes".
- **Adicionar enxuto** — novo, pequeno, em `features/watchlist/`; chama `api.createWatchlistItem`, que já existe em `calendario-web/frontend/src/services/api.js`.
- **Completar capa no servidor** — estender a rota de criar (`watchlistItemController.js:20-64`), reaproveitando `saveWatchlistItem`, de `services/actions/`.
- **Abrir pelo aviso** — reaproveitar o formato de endereço de `entrega-de-avisos` (`?item=<id>`).
- **Apagar** — `WatchlistBoard.jsx`, `WatchlistForm.jsx` e os estilos mortos de `styles/watchlist.css`.

## Especificação de tela

**Antes das missões de tela (da 4 em diante) existe um protótipo descartável, que o dono do projeto precisa aprovar.** É uma página solta, com dados de mentira (uns doze itens: filmes, uma série em andamento, um jogo, alguns vistos com nota de um só), sem servidor, nos tokens reais, em claro e escuro, em 390 px e numa largura de tablet. A variação escolhida e os ajustes ficam anotados neste arquivo antes da missão 4.

Comum às três variações: sem arrastar; filtro de tipo no topo; quem adicionou aparece com a cor da pessoa; corações para a nota; "falta a sua nota" em destaque discreto; estado vazio que ensina a frase "anota Duna pra gente assistir"; o jeito de adicionar conforme a pergunta 1.

- **Variação A — lista em seções.** Uma lista só, de cima para baixo: "Para ver", "Vendo" e "Vistos" (esta recolhida, com contador). Cada linha: capa pequena, título, tipo, quem adicionou. Tocar na linha abre uma folha com a sinopse e as ações. Vale mostrar porque é a mais simples e a que mais itens mostra por tela.
- **Variação B — capas em grade.** "Para ver" vira uma grade de capas (três por linha no celular), boa para escolher com os olhos; "Vistos" é uma lista compacta com as notas. Vale mostrar porque a tela serve principalmente para "o que a gente vê hoje?".
- **Variação C — duas abas.** "Para ver" e "Vistos" como abas; o que está em andamento fica preso no topo da primeira. Em cada linha, o botão da ação seguinte já aparece ("Visto", "Dar nota"), sem abrir folha. Vale mostrar porque é a de menos toques.

O protótipo precisa responder: como fica com 60 itens e com nenhum; como o item sem capa aparece; onde fica "apagar" sem ficar fácil de tocar por engano; se o confete fica; como a tela chega no item certo quando aberta por um aviso.

## Plano de testes

Frontend (vitest, funções puras em `calendario-web/frontend/src/features/watchlist/watchlistUtils.test.js`, arquivo novo):

- **UC1** — separar em seções: cada item cai na seção do seu estado; dentro da seção, os mais recentes primeiro; em "Vistos", os que faltam a minha nota vêm antes. Missão 1.
- **UC2** — próximo estado com um toque: "para ver" vai a "em andamento" ou a "visto" conforme a ação; "visto" não tem próximo; com a pergunta 2 em B, o caso muda aqui. Missão 1.
- **UC3** — "falta a sua nota": verdadeiro só para item visto, sem nota de quem está usando; filtro por tipo combina com as seções. Missão 1.
- **UC4** — abrir pelo endereço: com `?item=` de um item existente, devolve a seção e o item a destacar; com identificador desconhecido, não quebra. Missão 1.

Backend (jest, banco de mentira em memória):

- **UC5** — criar item só com título e tipo completa capa e dados quando a busca responde, e salva só o título quando a busca falha; criar com capa já informada não chama a busca. `calendario-web/backend/tests/integration/controllers/watchlistItemController.test.js` (criado em `acoes-restantes`). Missão 3.

Testes que já existem e precisam continuar passando: todos os `*.test.js` de `calendario-web/frontend/src`; no backend, os testes de watchlist e de ações escritos em `acoes-restantes` e o resto de `npm test`. O `npm run build` do frontend precisa passar em todas as missões de tela.

## Missões

- [x] Missão 1: Frontend — regras puras da lista enxuta: seções, ordem, próximo estado, "falta a sua nota" e item do endereço — verify: test (UC1, UC2, UC3, UC4)
- [~] Missão 2: Frontend — protótipo descartável com as três variações, aprovado pelo dono e com a escolha anotada neste arquivo — verify: build — **pulada**: o visual vai ser refeito depois (instrução da execução de 18/12/2026). A tela foi feita na variação A (lista em seções, a mais simples), só o funcional, com os componentes que já existem; o protótipo fica para a rodada visual.
- [x] Missão 3: Backend — criar item só com título e tipo passa a completar capa e dados sozinho — verify: test (UC5)
- [x] Missão 4: Frontend — lista por seções no lugar do quadro de três colunas, sem arrastar, com carregando, vazio e erro — verify: build
- [x] Missão 5: Frontend — ações do item com um toque: começar, marcar como visto e apagar com confirmação — verify: build
- [x] Missão 6: Frontend — nota: abrir a avaliação a partir do item e destacar "falta a sua nota" — verify: build
- [x] Missão 7: Frontend — adicionar enxuto e estado vazio que ensina a frase da conversa; o formulário grande deixa de ser usado — verify: build
- [x] Missão 8: Frontend — abrir a tela por um aviso: ir até o item e abrir a nota quando for o caso — verify: build
- [x] Missão 9: Frontend — apagar o quadro, o formulário grande, o filtro "só pendentes" e os estilos sem uso — verify: build
- [~] Missão 10: Frontend — acabamento: temas, claro e escuro, 390 px, tablet, leitor de tela e "reduzir movimento" — verify: build — **parcial**: feitos só os pontos funcionais (alvos de 42 px nos botões novos e na lixeira, nome do botão de apagar com o título, seção "Vistos" com `aria-expanded`, campos do adicionar com rótulo, "reduzir movimento" sem confete nem levantar o cartão). Temas, claro/escuro, 390 px, tablet e capturas ficam para a rodada visual.
- [x] Missão 11: Full-stack — conferência final: testes do backend, testes do frontend e build — verify: build — backend 137 suítes / 1767 testes; frontend 21 arquivos / 265 testes; `vite build` passa (18/12/2026)

## Como ficou no código (execução de 18/12/2026)

**Onde o plano estava defasado:**
- A rota de criar já chamava `saveWatchlistItem` (feito em `acoes-restantes`); a linha `watchlistItemController.js:20-64` citada no plano virou uma função de poucas linhas. A missão 3 só passou a pedir a busca (`lookup`) quando o pedido chega sem capa, e a resposta espera o resultado (limite de 5 s da ação); sem resposta, devolve o item só com o título.
- O endereço do aviso já era montado no servidor (`services/notify/sources/leisure.js`, `/app/watchlist?item=<id>`) e a tela já tinha o gancho `useItemHighlight`. A missão 1 ensinou `lib/itemLink.js` a ler `/app/watchlist` como tipo `watchlist`; "achar o item do endereço" é `locateItem` em `watchlistUtils.js`.
- `MoveControls` continua em uso em `features/updates/UpdateCard.jsx`; não foi apagado (fica para `enxugar-modulos`).
- Não havia `update-*` em `watchlist.css` hoje.

**O que ficou:**
- Regras puras em `watchlistUtils.js`: `SECTIONS`, `groupIntoSections`, `nextStatus`, `needsMyRating`, `filterByType`, `locateItem` (teste em `watchlistUtils.test.js`, UC1–UC4).
- Tela (`WatchlistPage.jsx`): adicionar com uma linha (`WatchlistQuickAdd.jsx`, título + tipo), filtro por tipo, lista em seções (`WatchlistList.jsx`: "Para ver", "Vendo", "Vistos" recolhida com contador), carregando, erro com "Tentar de novo" e lista vazia que ensina "anota Duna pra gente assistir".
- Cartão (`WatchlistCard.jsx`): sem arrastar nem setas; "Começar" e "Marcar como visto" com um toque; marcar como visto já abre a nota; item visto sem a minha nota mostra "Falta a sua nota" e o botão "Dar nota"; lixeira com confirmação.
- Variação usada: A (lista em seções), sem folha do item: as ações ficam no próprio cartão. A folha com sinopse fica para a rodada visual.
- O confete ficou (a decisão era do protótipo, que foi pulado); some com "reduzir movimento".
- Apagados: `WatchlistBoard.jsx`, `WatchlistForm.jsx`, o filtro "só pendentes", `STATUS_COLUMNS`, `DIRECTOR_LABEL`, `RATING_SOURCE`, `api.searchWatchlistPoster`, `api.getWatchlistPosterDetails` e os estilos do quadro, do arrastar, do botão flutuante e da busca de capa. As rotas do servidor de busca de capa (`/api/watchlist-items/poster-search` e `/poster-details`) ficaram, sem uso pela tela.

**Pendente:**
- Protótipo (missão 2) e acabamento visual (missão 10): temas, claro/escuro, 390 px, tablet, capturas "antes/depois".
- Roteiro manual de "Como saber que ficou pronto" na conta Teste.
- Nenhuma conversão de dados: nada no banco muda.

## Como saber que ficou pronto

1. Na conversa, escrever "anota Duna pra gente assistir". Abrir Watchlist: "Duna" está em "Para ver", com capa.
2. Tocar em "Duna" e marcar como visto: ele passa para "Vistos" e aparece "falta a sua nota". Dar a nota: os corações aparecem na cor de quem avaliou.
3. Entrar com a conta do par: o mesmo item aparece visto, com a nota do outro e o pedido da nota dele.
4. Adicionar um item pela própria tela (se a pergunta 1 ficou em B): ele aparece com capa sem nenhum formulário de busca.
5. Conferir que não existe mais quadro de colunas, arrastar nem botão flutuante, e que os itens e as notas antigas continuam todos lá.
6. Rodar `npm test` e `npm run build` em `calendario-web/frontend`: tudo passa.

## Riscos

- **A tela enxuta perde algo que o casal usava** (o quadro, o confete). Corte: o protótipo é aprovado antes de qualquer tela; os dados não mudam, então voltar atrás é só tela.
- **A capa automática traz o título errado** (há vários "Duna"). Corte: a folha do item ganha "trocar capa" numa tarefa futura; por agora, apagar e adicionar de novo com o ano no nome.
- **Apagar estilos derruba outra tela.** Corte: a missão 9 confere cada classe por busca antes de apagar; na dúvida, o bloco fica.
- **`acoes-restantes` atrasou e "salvar filme" ainda não existe.** Corte: as missões 1, 2, 4, 5, 6 e 10 não dependem dela; a 3 e a 7 esperam.
- **O formato do endereço do aviso mudou.** Corte: só a função "item do endereço" conhece o formato.

## Entrega para as próximas

Conferido com `docs/roadmaps/app-ativo/costuras.md`:

- Nenhum nome novo compartilhado nasce aqui, e nenhum é contrariado.
- A tela passa a aceitar o endereço `/app/watchlist?item=<id>`, no formato de `costuras.md`, para os avisos da família F (`catalogo-completo`).
- `saveWatchlistItem` (nome proposto em `acoes-restantes`, não está em `costuras.md`) passa a ser usada também quando o pedido vem da tela sem capa.
- `enxugar-modulos`: `MoveControls` fica sem uso assim que as duas tarefas terminarem; quem rodar por último apaga.

## Aparência

Segue a ordem de [visual.md](../../roadmaps/app-ativo/visual.md): capturas "antes", protótipo, construção, movimento, acabamento e revisão final. Skills além do padrão nesta tarefa: só as do padrão. A tarefa só fica pronta com as capturas "depois" e sem achado que bloqueie.

## Fora do escopo

- Dar nota, mover ou apagar item pela conversa.
- Sugestão de filme e aviso de "falta a sua nota" (são de `catalogo-completo`).
- Trocar a capa de um item, ou escolher entre resultados da busca.
- Novos tipos além de filme, série e jogo.
- Mudar o modelo do item ou das notas no banco.
