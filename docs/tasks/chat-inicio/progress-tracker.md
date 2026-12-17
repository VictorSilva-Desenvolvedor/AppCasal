# Tarefa: A tela inicial nova (hoje, conversa e botões rápidos)

**Status**: Brainstormed · **Tipo**: Full-stack · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 1 · **Depende de**: cerebro-do-robo, sessao-login, entrega-de-avisos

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

## Resultado

- Ao abrir o app, a primeira coisa que aparece é a faixa "hoje": compromissos, hábitos e tarefas do dia, vindos de uma chamada só.
- Tarefa e hábito de sim ou não são marcados com um toque ali mesmo, com o ponto-cruz na cor de quem fez.
- Logo abaixo fica a conversa do casal com o robô. Os dois veem a mesma. Escrever "dentista dia 22 às 9h" e enviar mostra a resposta do robô na própria conversa.
- Cada resposta do robô que fez alguma coisa tem um "Desfazer".
- Os botões rápidos (Compromisso, Tarefa, Gasto, Como estou, Desfazer último) abrem, por cima da tela, os formulários que já existem.
- Quando o robô gravou algo por palpite, aparece um contador "confira" discreto; tocar nele mostra os itens, cada um com "Está certo" e "Desfazer".
- O campo da conversa não abre o teclado sozinho.
- O que a tela inicial de hoje tem de útil continua acessível: entrar nos módulos, convidar o par, trocar o tema e sair.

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

## Restrições e notas

- **Compromisso não tem "feito".** O registro de compromisso não guarda se a pessoa foi (`calendario-web/backend/src/models/Event.js`). Na faixa, o compromisso aparece com a hora e fica esmaecido depois do horário; tocar nele abre o Calendário naquele dia. Ver pergunta 2.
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

**1. O que entra em "tarefas do dia" na faixa?**
- (a) Só as diárias. Custo: "Comprar ração", que é avulsa, não aparece; a pessoa precisa ir à tela de Tarefas.
- (b) As diárias e as avulsas ainda abertas. Custo: a faixa cresce se as avulsas acumularem; resolve-se mostrando as cinco primeiras e um "ver todas". **Recomendada.**
- (c) Tudo o que está aberto, incluindo semanais e mensais. Custo: a faixa vira a tela de Tarefas inteira; a semanal hoje não tem dia e ficaria ali a semana toda.
- Valor provisório: (b).

**2. O compromisso da faixa pode ser marcado como "foi"?**
- (a) Não; ele só aparece com a hora e esmaece depois que passa. Custo: nenhum. **Recomendada.**
- (b) Sim, guardando o "foi" de cada dia. Custo: um registro novo no servidor e regra para compromisso repetido; faz mais sentido junto do aviso "foi?" da tarefa `catalogo-completo`.
- (c) Sim, mas só escondendo da faixa neste aparelho. Custo: o par não vê, e a marca se perde ao reinstalar.
- Valor provisório: (a).

**3. A tela inicial nova tem o sino de avisos?**
- (a) Sim, o mesmo sino das telas internas, no cabeçalho. Custo: quase nenhum; o componente já existe. **Recomendada.**
- (b) Não; o que pede resposta aparece na conversa e no contador "confira". Custo: avisos que não são do robô (contas, lembretes) ficam sem lugar na tela inicial.
- (c) Um sino só com os avisos que pedem ação e ainda estão sem resposta. Custo: lista nova com filtro no servidor; é a opção C que a tarefa `fila-de-avisos` deixou para cá.
- Valor provisório: (a).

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
- **Regras puras da tela** — novo `inicioUtils.js` com teste: ordenar e agrupar a faixa, contar "feitos de tantos", juntar a conversa do servidor com as falas ainda em envio, achar a última fala desfazível, decidir o intervalo da consulta.
- **Sino** — reaproveitar `NotificationBell.jsx` (se a pergunta 3 ficar em (a)).
- **Estilos** — novo `calendario-web/frontend/src/styles/inicio.css`, incluído em `styles/index.css`; `lobby.css` continua enquanto o bastidor do mês for reaproveitado.
- **Módulos ("A casa")** — reaproveitar `constants/appModules.js`.

## Especificação de tela

Esta é uma tela nova. **Antes das missões de tela (da 8 em diante) existe um protótipo descartável, que o dono do projeto precisa aprovar.** O protótipo é uma página solta, com dados de mentira do cenário de `frases-de-teste` (Victor e Maria, "Levar o lixo", "Academia", "Dentista"), sem ligação com o servidor, nos tokens reais, em claro e escuro, na largura de 390 px e numa largura de tablet. Ele não entra no app e é apagado depois. A variação escolhida, e os ajustes pedidos, ficam anotados neste arquivo antes de a missão 8 começar.

O que as três variações têm em comum: o cabeçalho com os dois avatares, o tema e o acesso aos módulos; a faixa "hoje" com meus itens primeiro e os do par depois; o ponto-cruz como "feito"; a conversa com nome e fio de cor por pessoa; o "Desfazer" dentro da fala do robô; o contador "confira" como etiqueta pequena; os cinco botões rápidos; o campo preso embaixo.

- **Variação A — a conversa na frente.** A faixa "hoje" é uma tira baixa presa no topo, com um resumo ("3 de 7 feitos") e os próximos dois itens; um toque a expande para a lista inteira. A conversa ocupa o resto da tela. Os botões rápidos ficam numa fileira que desliza de lado, logo acima do campo. Vale mostrar porque é a que mais parece um aplicativo de mensagens, que é o hábito que o casal já tem.
- **Variação B — o dia na frente.** O cartão "Hoje", com pesponto, ocupa a metade de cima com a lista aberta. A conversa é um painel embaixo que mostra as duas últimas falas e o campo; ao tocar no campo ou puxar para cima, o painel cresce e cobre a faixa. Os botões rápidos ficam entre o cartão e o painel. Vale mostrar porque o "marcar com um toque" fica sempre à vista, sem expandir nada.
- **Variação C — duas abas.** "Hoje" e "Conversa" como duas abas no topo; o campo e os botões rápidos ficam presos embaixo nas duas. A aba Conversa mostra uma bolinha quando há fala nova. Em telas largas (768 px ou mais) as duas viram colunas lado a lado. Vale mostrar porque é a mais simples de usar com uma mão e a que melhor aproveita o tablet.

Pontos que o protótipo precisa responder, em qualquer variação: onde fica o bastidor do mês que a tela de hoje tem (`LobbyPage.jsx:252-291`); como se chega aos módulos; como fica a faixa com 12 itens e com nenhum; como fica a conta sem par (boas-vindas e convite, `LobbyPage.jsx:222-238`); como a pergunta em aberto do robô se destaca na conversa; como o campo se comporta com o teclado aberto no Android.

## Plano de testes

Backend (jest, banco de mentira em memória):

- **UC1** — `isDayExpected` oferecida para fora: hábito diário, de dias da semana e quinzenal respondem certo para um dia dado. `tests/unit/services/habitStreakService.test.js` (arquivo que já existe). Missão 1.
- **UC2** — `getToday` devolve, para um dia fixo: os compromissos que caem hoje pelo horário de São Paulo (incluindo um repetido e um às 23h30), os hábitos esperados hoje com a situação de cada pessoa, as tarefas do dia conforme a regra da pergunta 1, e nada de outro casal. `tests/integration/services/today.test.js`. Missão 2.
- **UC3** — `getToday` depois da virada do dia mostra a tarefa diária de ontem como aberta. Mesmo arquivo. Missão 2.
- **UC4** — `getToday` traz o contador e a lista "confira" e a pergunta em aberto de quem pediu, e não a pergunta do par. Mesmo arquivo. Missão 3.
- **UC5** — `GET /api/today`: sem login é recusado; cada casal recebe só o seu. `tests/integration/controllers/todayController.test.js`. Missão 3.

Frontend (vitest, funções puras em `src/features/inicio/inicioUtils.test.js`):

- **UC6** — ordenar a faixa: meus itens antes dos do par; compromissos por hora; feitos depois dos abertos; resumo "feitos de tantos". Missão 6.
- **UC7** — juntar a conversa: fala em envio aparece uma vez só quando o servidor a devolve (mesmo `clientId`); fala que falhou continua na lista com "tentar de novo"; ordem por horário. Missão 6.
- **UC8** — achar a última fala desfazível de quem está usando; nenhuma quando não há. Missão 6.
- **UC9** — o que um toque faz em cada tipo de item: tarefa inverte; hábito de sim ou não cria ou apaga o registro; hábito de quantidade pede o formulário; colaborativo, alternado e individual do par não marcam; compromisso abre o Calendário. Missão 6.
- **UC10** — intervalo da consulta da conversa: 10 segundos com a tela visível, parada com a tela escondida, imediata ao voltar. Missão 6.

Testes que já existem e precisam continuar passando: no backend, toda a pasta `calendario-web/backend/tests` (em especial `tests/unit/services/habitStreakService.test.js`, `tests/integration/controllers/taskItemController.test.js` e `tests/integration/controllers/taskItemResetOnRead.test.js`); no frontend, todos os `*.test.js` de `calendario-web/frontend/src` (em especial `features/habitos/habitUtils.test.js`). O `npm run build` do frontend precisa passar em todas as missões de tela.

## Missões

- [ ] Missão 1: Backend — oferecer para fora a regra "este hábito é esperado neste dia" (`isDayExpected`) e a conversão de data em dia de São Paulo — verify: test (UC1)
- [ ] Missão 2: Backend — `getToday`: compromissos, hábitos e tarefas do dia de um casal, com a virada do dia conferida — verify: test (UC2, UC3)
- [ ] Missão 3: Backend — contador e lista "confira" e pergunta em aberto dentro de `getToday`, e a rota `GET /api/today` atrás do login — verify: test (UC4, UC5)
- [ ] Missão 4: Frontend — subir o fornecedor de dados do calendário e o tratamento do botão voltar para a raiz das telas protegidas — verify: build
- [ ] Missão 5: Frontend — chamadas novas em `api.js`: ler o dia, enviar mensagem com identificador, ler a conversa, desfazer e confirmar "confira" — verify: build
- [ ] Missão 6: Frontend — regras puras da tela inicial em `inicioUtils.js` — verify: test (UC6, UC7, UC8, UC9, UC10)
- [ ] Missão 7: Frontend — protótipo descartável com as três variações, aprovado pelo dono do projeto e com a escolha anotada neste arquivo — verify: build
- [ ] Missão 8: Frontend — esqueleto da tela inicial nova num endereço provisório, com cabeçalho, acesso aos módulos, tema e sair — verify: build
- [ ] Missão 9: Frontend — faixa "hoje" carregada de `GET /api/today`, com estado de carregando, de vazio e de erro com "tentar de novo" — verify: build
- [ ] Missão 10: Frontend — marcar tarefa e hábito com um toque na faixa, com ponto-cruz e trava contra toque duplo — verify: build
- [ ] Missão 11: Frontend — conversa do casal: ler, atualizar de tempos em tempos e mostrar quem falou — verify: build
- [ ] Missão 12: Frontend — enviar mensagem: aparecer na hora, mostrar a resposta do robô, tentar de novo se falhar e atualizar a faixa — verify: build
- [ ] Missão 13: Frontend — desfazer dentro da fala do robô e no aviso rápido, e botão "Desfazer último" — verify: build
- [ ] Missão 14: Frontend — botões rápidos Compromisso e Tarefa abrindo os formulários que já existem — verify: build
- [ ] Missão 15: Frontend — botões rápidos Gasto e Como estou abrindo os formulários que já existem — verify: build
- [ ] Missão 16: Frontend — contador "confira" e a lista com "Está certo" e "Desfazer" — verify: build
- [ ] Missão 17: Frontend — ordem de abertura, conta sem par e troca do endereço `/app` para a tela nova — verify: build
- [ ] Missão 18: Frontend — acabamento: temas, claro e escuro, 390 px, tablet, leitor de tela e "reduzir movimento" — verify: build
- [ ] Missão 19: Full-stack — conferência final: testes do backend, testes do frontend e build — verify: build

## Como saber que ficou pronto

1. Abrir o app com uma conta de teste: a faixa "hoje" aparece primeiro, sem nada por cima, e o teclado não abre.
2. Tocar numa tarefa da faixa: ela ganha o ponto-cruz na sua cor. Abrir a tela de Tarefas: está marcada lá também.
3. Escrever "oftalmo dia 22 às 9h" e enviar: a fala aparece na hora, o robô responde na conversa, e o compromisso está no Calendário.
4. Tocar em "Desfazer" na resposta do robô: a conversa mostra que foi desfeito e o compromisso sumiu do Calendário.
5. Entrar com a conta do par em outro aparelho: a mesma conversa aparece, e a tarefa marcada no passo 2 aparece feita na cor de quem marcou.
6. Tocar em cada botão rápido: Compromisso, Tarefa, Gasto e Como estou abrem o formulário por cima, salvam e voltam para a tela inicial; o botão voltar do Android fecha o formulário, não o app.

## Riscos

- **O campo preso embaixo briga com o teclado do Android.** Corte: o protótipo é testado no aparelho antes da missão 8; se não ficar bom, a conversa abre em tela cheia ao tocar no campo.
- **A faixa fica longa demais e empurra a conversa para fora.** Corte: no máximo cinco itens abertos visíveis, com "ver todos"; os feitos recolhem.
- **A consulta de 10 em 10 segundos pesa no servidor ou na bateria.** Corte: subir para 30 segundos e atualizar na hora só depois de enviar e ao voltar para o app.
- **Subir o fornecedor de dados do calendário muda quando os compromissos são buscados** (passam a ser buscados já na tela inicial). Corte: se atrasar a abertura, o formulário de compromisso recebe as pessoas por parâmetro e o fornecedor volta para a moldura.
- **A tela nova demora e a antiga some antes de a nova estar boa.** Corte: a tela nova nasce num endereço provisório (missão 8) e só assume o `/app` na missão 17; a antiga continua até lá.
- **O formulário de gasto na tela inicial dá mais trabalho que o previsto.** Corte: o botão Gasto leva ao Financeiro já com o formulário aberto.
- **`cerebro-do-robo` entrega as rotas com formato diferente do planejado.** Corte: só `api.js` e `inicioUtils.js` conhecem o formato.
- **A tarefa é grande (19 missões).** Corte, nesta ordem: missão 16 ("confira" vira só o contador, com a lista depois); missão 15 (Gasto e Como estou viram links, como hoje); "Desfazer último" fica só dentro da fala.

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

## Fora do escopo

- O popup de emoções na abertura (é `emocoes-popup`); aqui só o botão "Como estou".
- Avisos por push e som (são `entrega-de-avisos`, `fila-de-avisos` e os catálogos).
- Marcar compromisso como "foi" (ver pergunta 2).
- Áudio e foto na conversa.
- Mostrar no app as mensagens do grupo de WhatsApp (é `robo-no-grupo`).
- Enxugar ou remover as telas de módulo (são `calendario-enxuto`, `watchlist-enxuta` e `enxugar-modulos`).
- Mudar a tela de Tarefas ou de Hábitos (inclusive trocar o "✓" da linha de tarefa).
- Conversa em tempo real sem atraso.
- Apagar ou editar falas da conversa.
