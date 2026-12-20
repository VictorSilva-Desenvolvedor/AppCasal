# Tarefa: Calendário enxuto (consulta e edição simples por toque)

**Status**: Feito (18/12/2026; visual a refazer) · **Tipo**: Full-stack · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 2 · **Depende de**: acoes-restantes

## Problema

O Calendário foi feito para ser o lugar onde se cria e se organiza tudo: quatro visões, filtros, arrastar e um formulário com muitos campos. Com o robô criando e corrigindo compromissos pela conversa, ele passa a servir para olhar o mês e acertar um detalhe com um toque. Hoje, mudar a hora de um compromisso pede quatro toques e um formulário longo; mexer num compromisso que se repete muda todas as vezes, inclusive as que já passaram; e arrastar um compromisso para outro dia apaga a hora e a cor dele sem avisar.

## Como funciona hoje

Caso concreto: a Maria quer mudar o "Dentista" de quinta, das 15h para as 16h.

1. Ela abre o Calendário. A tela tem quatro visões, mês, semana, dia e agenda (`calendario-web/frontend/src/features/calendar/CalendarPage.jsx:22`; os botões ficam em `CalendarToolbar.jsx`). No celular, o mês aparece como lista (`CalendarPage.jsx:25` e `:95-107`; `MobileMonthList.jsx`).
2. Ela toca na quinta. Abre um modal com a lista do dia (`openDayModal`, `CalendarPage.jsx:57-62`; `EventModal.jsx` e `EventListPanel.jsx`).
3. Na linha do "Dentista" ela toca em "Editar" (`EventListItem.jsx:49-51`), que troca o modal para o formulário (`openEditEventForm`, `CalendarPage.jsx:71-76`).
4. O formulário (`EventForm.jsx`) mostra título, data, hora e categoria (linhas 121-162) e, dentro de "Mais opções" (167-241), descrição, cor, repetição, antecedência dos lembretes digitada à mão (205-218), "esconder quando passar" e anexos. Na edição aparece também a parte de convites (243-251), que sai em `chat-inicio` (Entrega 1) e dá lugar a "de quem é".
5. Ela muda a hora e salva. O formulário envia **todos** os campos (`EventForm.jsx:71-82`), e o servidor **substitui tudo** (`calendario-web/backend/src/controllers/eventController.js:104-120`).
6. Se o "Dentista" fosse um compromisso que se repete, a mudança valeria para todas as vezes, inclusive as passadas: o compromisso guarda uma regra só (`calendario-web/backend/src/models/Event.js:12-28`) e não tem "só este dia".
7. Se, em vez de editar, ela arrastasse o compromisso para sexta na visão de mês, a tela mandaria o pedido sem hora, sem cor e sem lembretes (`MonthView.jsx:46-67`; o mesmo em `WeekView.jsx:47-68`). Como o servidor substitui tudo, o compromisso perderia a hora e a cor, e os lembretes voltariam para 5, 3 e 1 (`eventController.js:116`).

Outras peças da tela de hoje:

- Criar: botão "Novo evento" na lateral (`calendario-web/frontend/src/components/layout/Sidebar.jsx`) e botão flutuante no celular (`CalendarPage.jsx:130-135`); outras telas também abrem o formulário por atalho (`CalendarPage.jsx:44-55`).
- Barra de cima: busca geral (`calendario-web/frontend/src/components/layout/Topbar.jsx:87-101`, resultado em `GlobalSearchResults.jsx`) e filtros por pessoa, por categoria e "só com anexo" (`Topbar.jsx:104-147`).
- Lateral: lista de próximos compromissos (`UpcomingEventsList.jsx`).
- Fotos: miniaturas dos anexos no mês (`MonthView.jsx:146-152`) e na lista do dia (`EventListItem.jsx:53-68`).

Testes que existem: a conta de repetição das telas (`calendario-web/frontend/src/lib/recurrence.test.js`); no servidor, `tests/unit/utils/recurrence.test.js`, `tests/integration/controllers/eventTime.test.js` e os testes das rotas de compromisso que `acoes-do-robo` e `acoes-restantes` escrevem. Nenhuma regra da tela do calendário tem teste.

## Resultado

- Tocar num compromisso abre direto a **edição simples**: título, dia e hora, com "Salvar" e "Apagar". Um toque para abrir, um para salvar.
- Salvar muda **só o que foi mexido**. Cor, anexos, lembretes e repetição não são tocados.
- Num compromisso que se repete, mudar o dia ou a hora (ou apagar) pergunta o alcance: "só este dia" ou "este e os próximos". O passado nunca é reescrito.
- Arrastar para outro dia, se continuar existindo, deixa de apagar a hora e a cor.
- A tela fica com menos visões e menos controles (tabela abaixo).
- O que não é do dia a dia fica recolhido em "Mais detalhes".
- Um aviso de compromisso, ou um toque na faixa "hoje", abre o Calendário já na edição daquele compromisso, no dia certo.

| O que sai | O que fica |
|---|---|
| Visões de semana e de dia (`WeekView.jsx`, `DayView.jsx`), conforme a pergunta 1 | Mês (grade na tela larga, lista no celular) e agenda dos próximos |
| O caminho "dia, lista, Editar, formulário" | Toque no compromisso abre a edição simples; toque no dia vazio cria |
| O formulário longo como primeira coisa que aparece | Título, dia e hora na frente; o resto em "Mais detalhes" |
| A antecedência dos lembretes digitada à mão e "esconder quando passar" (saem da tela; o que está guardado não muda) | Descrição, categoria, cor, repetição, anexos e "de quem é" (dos dois, só meu, só do par), dentro de "Mais detalhes" |
| A edição que troca a série inteira, passado incluído | "Só este dia" e "este e os próximos" |
| O arrastar que apaga hora e cor | O arrastar corrigido, ou nenhum arrastar (decisão do protótipo) |
| Filtros por categoria e "só com anexo" (a confirmar no protótipo) | Busca e filtro por pessoa |

## Decisões já tomadas

- Calendário fica, enxuto: consulta e edição simples por toque (roadmap, tabela de módulos).
- Correção de compromisso: pelo chat ou tocando nele no calendário, que abre uma edição simples.
- O app guarda os compromissos; o Google só recebe. Nada é trazido de volta do Google.
- A Galeria sai (`enxugar-modulos`), mas os anexos continuam nos compromissos.
- O convite saiu do app em `chat-inicio` (decisão do usuário em 17/12/2026: todo compromisso é dos dois, menos o dito como de uma pessoa só). Esta tarefa mantém o seletor "de quem é" na edição, e `PATCH /api/events/:id` aceita `onlyFor`.
- De `costuras.md`: corrigir e apagar compromisso são ações de `services/actions/` (tarefa `acoes-restantes`), que avisam a fila por `itemChanged`; o endereço de um compromisso num aviso é a tela mais `?item=<id>` e, para o que se repete, `&dia=<AAAA-MM-DD>`.
- Cor de pessoa diz quem, nunca o estado. Só os tokens de `calendario-web/frontend/src/styles/tokens.css`.

## Restrições e notas

- **A edição simples depende da mudança parcial.** A ação `updateEvent`, de `acoes-restantes`, já muda só os campos pedidos. Falta uma rota para as telas pedirem isso: a rota de edição de hoje continua substituindo tudo (outras telas e o formulário completo contam com isso), e nasce uma rota nova de mudança parcial ao lado.
- **"Só este dia" é uma exceção, não um compromisso novo de série.** Apagar só um dia grava a data numa lista de datas puladas do compromisso, que a conta de repetição respeita. Mudar só um dia é pular aquela data e criar um compromisso avulso com os mesmos dados na data e hora novas. A lista de datas puladas é a mesma que `habito-tarefa` usa para a semana pulada; quem rodar primeiro cria, a outra reaproveita.
- **"Este e os próximos" divide a série.** A série antiga ganha data de fim na véspera do dia tocado, e nasce uma série nova a partir dele, com a mudança. As vezes que já passaram ficam como foram.
- **Quando perguntar o alcance.** Só quando o compromisso se repete e a mudança é de dia ou de hora, ou quando é apagar. Mudar o título, a cor ou a descrição vale para a série inteira, sem pergunta.
- **Compromisso de rotina.** Se o compromisso pertence a uma rotina (`habito-tarefa`), o toque abre a rotina, e as mudanças passam por ela. Se aquela tarefa ainda não existir, o caso não ocorre.
- **A conta de repetição existe em dois lugares**, um no servidor (`calendario-web/backend/src/utils/recurrence.js`) e um nas telas (`calendario-web/frontend/src/lib/recurrence.js`), e eles contam o dia de jeitos diferentes de propósito (o teste das telas diz isso, `recurrence.test.js:56-57`). As datas puladas precisam ser respeitadas nos dois.
- **O formulário é usado fora do Calendário.** O botão rápido "Compromisso" da tela inicial (`chat-inicio`) abre o mesmo `EventForm`. Enxugar o formulário muda os dois lugares; a missão 10 confere os dois.
- **O fornecedor de dados do calendário** já estará na raiz das telas protegidas (`chat-inicio` o sobe de `AppShell.jsx:74`). Esta tarefa conta com isso para abrir a edição a partir de um aviso.
- **Criar pelo Calendário continua existindo**, com o mesmo formulário enxuto. O jeito principal passa a ser a conversa.
- **Arrastar não existe no toque do celular** (a confirmar em aparelho); por isso ele só importa na tela larga.
- **Nenhum dado é apagado.** Os campos que saem da tela (antecedência, "esconder quando passar") continuam guardados e valendo.
- **Os testes do frontend só cobrem funções puras.** As regras da edição vão para um arquivo de utilidades com teste; as telas são conferidas por `npm run build` e pelo roteiro manual.
- **Limites visuais**: 390 px sem rolagem lateral, alvos de toque de 42 px ou mais, contraste AA nos temas e nos modos claro e escuro, respeito a "reduzir movimento"; o botão voltar do Android fecha a folha, não a tela.

## Perguntas em aberto

**Respostas do usuário na segunda rodada (17/12/2026).** Onde o texto deste plano disser outra coisa, vale o que está aqui.

- 1: (A) mês e agenda. 2: (A) "só este dia" e "este e os próximos". 3: (A) arrastar corrigido, sem arrastar o que se repete. Já eram os valores do plano.
- Contagem regressiva padrão: **10, 5, 3 e 1 dia**.

**1. Quais visões o Calendário mantém?**

- **A. Mês e agenda.** Custo: pequeno (apagar duas visões). No celular o mês já é uma lista; a agenda mostra os próximos 60 dias.
- **B. Só o mês.** Custo: pequeno. Para ver "o que vem", a pessoa rola o mês ou usa a faixa "hoje" e os avisos.
- **C. As quatro, como hoje.** Custo: nenhum agora; a tela continua com quatro telas para manter, e a correção do arrastar precisa ser feita em duas.
- **Recomendação**: A.
- **Valor provisório**: A.

**2. Num compromisso que se repete, o que a edição por toque oferece?**

- **A. "Só este dia" e "este e os próximos"**, para mudar e para apagar. Custo: 3 missões no servidor (2, 3 e 4) e 1 de tela (9).
- **B. Só "apagar este dia"; mudar vale sempre para "este e os próximos".** Custo: 2 missões no servidor. Para mudar um dia só, a pessoa apaga aquele dia e cria um avulso.
- **C. Como hoje: toda mudança vale para a série inteira**, com um aviso escrito. Custo: nenhum; o achado do roadmap fica sem solução e o passado continua sendo reescrito.
- **Recomendação**: A.
- **Valor provisório**: A; se o prazo apertar, cai para B.

**3. Arrastar um compromisso para outro dia continua existindo na tela larga?**

- **A. Sim, corrigido** (passa a mudar só o dia). Custo: 1 missão pequena (a 11).
- **B. Não; mudar o dia é só pela edição simples ou pelo chat.** Custo: pequeno (apagar o arrastar); perde-se um atalho no computador.
- **C. Sim, e em compromisso que se repete pergunta o alcance.** Custo: a opção A mais a pergunta no soltar.
- **Recomendação**: A, sem arrastar compromisso que se repete.
- **Valor provisório**: A.

## Onde cada coisa mora

- **Mudar só alguns campos** — reaproveitar `updateEvent`, de `calendario-web/backend/src/services/actions/` (`acoes-restantes`); novo: a rota de mudança parcial em `calendario-web/backend/src/routes/` e `controllers/eventController.js`.
- **Apagar** — reaproveitar `deleteEvent`, de `services/actions/`.
- **Datas puladas** — reaproveitar a lista do compromisso criada em `habito-tarefa` (nome proposto lá: `Event.skippedDates`) ou criar aqui se esta tarefa rodar antes; estender `calendario-web/backend/src/utils/recurrence.js` e `calendario-web/frontend/src/lib/recurrence.js`.
- **"Só este dia" e "este e os próximos"** — novo, em `services/actions/`, ao lado de `updateEvent`, no mesmo molde (devolve o necessário para desfazer e chama `itemChanged`).
- **Regras puras da edição** (quais campos mudaram, quando perguntar o alcance, repetição em palavras, dia da ocorrência tocada, item do endereço) — novo arquivo de utilidades em `calendario-web/frontend/src/features/calendar/`, com teste. `calendarUtils.js` não é mexido além do necessário, porque outras telas o usam (hábitos, watchlist, atividades, tela inicial).
- **Edição simples** — nova, em `features/calendar/`; reaproveita o `Modal` ou a folha de baixo que `chat-inicio` tiver deixado.
- **Formulário completo** — estender `EventForm.jsx`: essenciais na frente, o resto em "Mais detalhes"; reaproveitar `RecurrenceFields.jsx`, `AttachmentsField.jsx` e `InviteSection.jsx`.
- **Página** — estender `CalendarPage.jsx` (toque no compromisso, visões que ficam, abertura pelo endereço) e `CalendarToolbar.jsx`.
- **Mês e agenda** — reaproveitar `MonthView.jsx`, `MobileMonthList.jsx` e `AgendaView.jsx`.
- **Filtros e busca** — estender `calendario-web/frontend/src/components/layout/Topbar.jsx`; reaproveitar `GlobalSearchResults.jsx`.
- **Chamadas ao servidor** — estender `calendario-web/frontend/src/services/api.js`.
- **Apagar** — `WeekView.jsx`, `DayView.jsx` e os estilos deles em `calendario-web/frontend/src/styles/calendar.css`, conforme a pergunta 1.

## Especificação de tela

**Antes das missões de tela (da 8 em diante) existe um protótipo descartável, que o dono do projeto precisa aprovar.** Página solta, com dados de mentira (um mês com uns quinze compromissos: um "Dentista" avulso, um "Psicólogo" toda quarta, um aniversário anual, um com foto), sem servidor, nos tokens reais, em claro e escuro, em 390 px e numa largura de tablet. A variação escolhida e os ajustes ficam anotados neste arquivo antes da missão 8.

Comum às três variações: tocar no compromisso abre a edição simples; os três campos (título, dia, hora) com o teclado certo para cada um; "Apagar" separado do "Salvar"; a repetição escrita em palavras ("toda quarta", "todo ano"); a pergunta de alcance com duas opções claras; "Mais detalhes" recolhido.

- **Variação A — folha de baixo.** O toque abre uma folha que sobe por baixo, com os três campos e os dois botões; "Mais detalhes" expande a folha para a tela cheia. Vale mostrar porque é o gesto mais rápido no celular e mantém o mês à vista atrás.
- **Variação B — edição na própria linha.** Na lista do dia (ou do mês, no celular), a linha tocada se abre ali mesmo, mostrando os campos; salvar fecha a linha. Vale mostrar porque não cobre a tela e deixa ver os outros compromissos do dia enquanto se muda a hora.
- **Variação C — página do compromisso.** O toque leva a uma página só do compromisso: em cima, o que ele é (quando, repetição, quem criou, fotos); embaixo, "Mudar dia ou hora" e "Apagar". Vale mostrar porque dá lugar às fotos, que perdem a Galeria, e porque é para onde um aviso naturalmente leva.

O protótipo precisa responder: como fica o toque num dia com cinco compromissos; como a pergunta de alcance aparece sem assustar; onde as fotos do compromisso ficam visíveis agora que a Galeria sai; quais filtros sobram na barra de cima; se o arrastar fica na tela larga; como é criar a partir de um dia vazio.

## Plano de testes

Backend (jest, banco de mentira em memória):

- **UC1** — mudança parcial pela rota nova: mudar só a hora mantém cor, anexos, lembretes e repetição; mudar só o dia mantém a hora; compromisso de outro espaço não é encontrado; sem login é recusado. `calendario-web/backend/tests/integration/controllers/eventController.test.js`. Missão 1.
- **UC2** — apagar só um dia: a data entra na lista de puladas, some da conta de repetição e as outras vezes continuam; pular duas vezes a mesma data não duplica. `tests/integration/services/actions/eventOccurrence.test.js` e `tests/unit/utils/recurrence.test.js`. Missão 2.
- **UC3** — mudar só um dia: a data original é pulada e nasce um avulso com título, categoria e cor iguais, na data e hora novas. `eventOccurrence.test.js`. Missão 3.
- **UC4** — "este e os próximos": a série antiga termina na véspera, a nova começa no dia tocado com a mudança, e as vezes passadas continuam como eram. `eventOccurrence.test.js`. Missão 4.

Frontend (vitest, funções puras no arquivo de utilidades novo de `calendario-web/frontend/src/features/calendar/`):

- **UC5** — campos mudados: comparar o compromisso com o que está no formulário devolve só o que mudou; nada mudou, nada a enviar. Missão 5.
- **UC6** — quando perguntar o alcance: só em compromisso que se repete, e só para dia, hora ou apagar. Missão 5.
- **UC7** — repetição em palavras: "todo dia", "toda quarta", "toda segunda, quarta e sexta", "todo mês no dia 10", "todo ano", "a cada 2 semanas", com e sem data de fim. Missão 5.
- **UC8** — item do endereço: `?item=` e `&dia=` viram o compromisso e a ocorrência a abrir; identificador desconhecido não quebra. Missão 5.
- **UC9** — a conta de repetição das telas pula as datas marcadas. `calendario-web/frontend/src/lib/recurrence.test.js`. Missão 6.

Testes que já existem e precisam continuar passando: `calendario-web/frontend/src/lib/recurrence.test.js` (todos os casos, inclusive o de horário local das linhas 56-57) e os demais `*.test.js` do frontend; no backend, `tests/unit/utils/recurrence.test.js`, `eventTime.test.js`, os testes das rotas de compromisso e das ações (`acoes-do-robo`, `acoes-restantes`) e o resto de `npm test`. O `npm run build` do frontend precisa passar em todas as missões de tela.

## Missões

- [x] Missão 1: Backend — rota de mudança parcial de compromisso: só os campos enviados mudam — verify: test (UC1)
- [x] Missão 2: Backend — apagar só um dia de um compromisso que se repete, com a conta de repetição respeitando a data pulada — verify: test (UC2)
- [x] Missão 3: Backend — mudar só um dia: pular a data e criar o avulso com os mesmos dados — verify: test (UC3)
- [x] Missão 4: Backend — "este e os próximos": encerrar a série na véspera e abrir a nova — verify: test (UC4)
- [x] Missão 5: Frontend — regras puras da edição simples: campos mudados, quando perguntar o alcance, repetição em palavras e item do endereço — verify: test (UC5, UC6, UC7, UC8)
- [x] Missão 6: Frontend — a conta de repetição das telas respeita as datas puladas — verify: test (UC9)
- [~] (pulada) Missão 7: Frontend — protótipo descartável com as três variações, aprovado pelo dono e com a escolha anotada neste arquivo — verify: build
- [x] Missão 8: Frontend — edição simples por toque: título, dia e hora, salvando só o que mudou, e apagar com confirmação — verify: build
- [x] Missão 9: Frontend — pergunta de alcance ("só este dia" ou "este e os próximos") ao mudar dia ou hora e ao apagar — verify: build
- [x] Missão 10: Frontend — formulário enxuto com "Mais detalhes" recolhido, conferido também no botão rápido da tela inicial — verify: build
- [x] Missão 11: Frontend — arrastar para outro dia passa a mudar só o dia (ou sai, conforme a pergunta 3) — verify: build
- [x] Missão 12: Frontend — ficam só as visões escolhidas, com a barra de troca simplificada — verify: build
- [~] (cortada: filtros ficam como estão) Missão 13: Frontend — filtros e busca conforme o protótipo — verify: build
- [x] Missão 14: Frontend — abrir por um aviso ou pela faixa "hoje" já na edição do compromisso e do dia certos — verify: build
- [x] Missão 15: Frontend — apagar as visões, os componentes e os estilos que ficaram sem uso — verify: build
- [~] (só o funcional) Missão 16: Frontend — acabamento: temas, claro e escuro, 390 px, tablet, leitor de tela, voltar do Android e "reduzir movimento" — verify: build
- [x] Missão 17: Full-stack — conferência final: testes do backend, testes do frontend e build — verify: build

## Execução (18/12/2026)

Onde o plano estava defasado, valeu o código de hoje:

- **`Event.skippedDates` e `skipEventDate` já existiam** (criados por `acoes-restantes`), e a tela já pulava os dias (`isSkippedDay`). A Missão 2 só ligou a rota; a Missão 6 passou a conta "vezes sem os dias pulados" para `lib/recurrence.js` (`eventOccurrences`), onde o teste alcança sem carregar `services/api.js`.
- **Compromisso de rotina** (`habito-tarefa` já rodou): o toque abre a edição simples com título, dia e hora travados, o selo "rotina", "Apagar rotina" e "Mais detalhes" (cor, descrição, anexos continuam livres, como o servidor já permite). Não existe tela de rotina para abrir; mudar dia ou hora da rotina continua pelo chat. A rota de ocorrência recusa compromisso de rotina (409).
- **Rotas**: `PATCH /api/events/:id` (só os campos de `EDITABLE` que vierem; aceita `onlyFor`) e `POST /api/events/:id/occurrence` com `{ day, scope: 'one' | 'following', remove?, changes? }`, que chama `changeOccurrence` em `services/actions/eventOccurrence.js`.
  - `one` + `remove`: `skipEventDate`.
  - `one` + `changes`: pula a data e cria um avulso com os mesmos dados (título, descrição, hora, anexos, categoria, cor, lembretes, "esconder", de quem é) mais a mudança.
  - `following` + `changes`: a série antiga ganha `endDate` na véspera e fica com os dias pulados de antes; a nova começa no dia tocado (ou no dia novo), com os pulados de depois, a contagem de vezes que faltava e, no semanal, os dias da semana deslocados junto ("toda quarta" movida para quinta vira "toda quinta").
  - `following` + `remove`: só encerra a série na véspera.
  - Tocando a primeira vez da série, `following` vale para a série inteira (muda com `updateEvent`, apaga com `deleteEvent`), sem criar outra.
- **Marca da mesma série**: `Event.seriesOf` (o avulso e a série nova apontam para a série original). A busca ainda mostra os dois; juntar por série fica para o visual.
- **Avisos**: as ações chamam `itemChanged` para a série e para o compromisso novo, e o par recebe um "compromisso mudado" só (não um "novo evento" a mais).
- **Desfazer**: as ações novas só são chamadas pelo app, que não grava `BotAction`; não há desfazer delas pelo robô.
- **Edição simples** (`QuickEditPanel.jsx`): abre ao tocar na pílula do compromisso no mês, na linha da lista do dia ou da agenda, no aviso e na faixa "hoje". Tocar num dia vazio já abre o formulário de criar. A pergunta de alcance usa o `Modal` que já existe, com "Só este dia", "Este e os próximos" e "Cancelar"; no apagar de série ela substitui a confirmação.
- **Formulário completo**: "Mais detalhes" (categoria, descrição, cor, repetição, anexos, de quem é). Saíram da tela a antecedência dos lembretes e o "esconder quando passar"; a edição passou a usar `PATCH` com os campos da tela, então o que está guardado nesses dois não muda. Ao criar, os lembretes ficam no padrão do servidor e o "esconder" segue a preferência de Configurações. O "Excluir" saiu do formulário (apagar é na edição simples). Num compromisso que se repete, a data do formulário completo diz "Começa em" (é a regra da série). O botão "Compromisso" da tela inicial usa o mesmo formulário e foi conferido pelo build.
- **Arrastar** (tela larga): manda só `{ date }` pelo `PATCH`; o que se repete continua sem arrastar.
- **Visões**: ficam mês e agenda; `WeekView.jsx`, `DayView.jsx` e os estilos `calendar-week-*`/`calendar-day-list` saíram.
- **Faixa "hoje"**: o toque no compromisso navega para `/app/calendario?item=<id>&dia=<dia>`, o mesmo endereço do aviso.

Puladas ou cortadas, conforme o pedido (telas só funcionais, visual refeito depois):

- Missão 7 (protótipo das três variações): pulada. Ficou perto da variação A, dentro do `Modal` de hoje.
- Missão 13 (filtros): cortada, como o próprio plano prevê ("filtros ficam como estão"). Busca e filtros por pessoa, categoria e "só com anexo" continuam. Decidir no redesenho.
- Missão 16 (acabamento): só o funcional. O voltar do Android fecha o `Modal` (`useCloseOnBack`). Não foram conferidos: alvos de 42 px na pílula do mês (a célula do dia continua sendo o alvo grande), 390 px, temas, leitor de tela e "reduzir movimento". Ficam para a passada visual, com as capturas "antes/depois" de `visual.md`.

Conferência final (Missão 17): backend 138 suítes, 1790 testes passando; frontend 22 arquivos, 284 testes; build do frontend ok.

Pendente:

- Passada visual (protótipo, acabamento, capturas) quando o visual for refeito.
- Conferir no aparelho, com a conta Teste e depois do deploy: o voltar do Android com a pergunta de alcance aberta por cima da edição (são dois `Modal`), e o toque na pílula do mês no celular.
- Produção: nada a converter (`seriesOf` nasce vazio; `skippedDates` já existia).

## Como saber que ficou pronto

1. Abrir o Calendário e tocar no "Dentista": aparecem título, dia e hora. Mudar a hora e salvar: dois toques, e a cor, a foto e os lembretes continuam iguais.
2. Tocar na quarta desta semana do "Psicólogo" e mudar para quinta, escolhendo "só este dia": esta semana aparece na quinta, as outras continuam na quarta.
3. Tocar numa quarta futura, mudar a hora e escolher "este e os próximos": as quartas passadas continuam na hora antiga.
4. Apagar "só este dia" de um compromisso que se repete: aquele dia some, os outros ficam.
5. Na tela larga, arrastar um compromisso com hora e cor para outro dia: ele chega com a mesma hora e a mesma cor.
6. Tocar num aviso de compromisso (ou num compromisso da faixa "hoje"): o Calendário abre já na edição dele. Rodar `npm test` e `npm run build` em `calendario-web/frontend` e `npm test` em `calendario-web/backend`: tudo passa.

## Riscos

- **A tela enxuta tira algo que o casal usava** (uma visão, um filtro, um campo). Corte: o protótipo é aprovado antes; os campos que saem da tela continuam guardados; cada retirada é um commit separado, fácil de desfazer.
- **As datas puladas mexem na conta de repetição, usada em todo o app.** Corte: lista vazia não muda nada, e os testes de repetição que já existem provam isso; se der problema nas telas, a pergunta 2 cai para C nas telas e fica só no robô.
- **Dividir a série deixa dois compromissos onde havia um**, e a pessoa estranha ao buscar. Corte: os dois guardam que vieram da mesma série; a busca mostra um só resultado por série (a confirmar no protótipo). Se complicar, "este e os próximos" sai e fica só "só este dia".
- **Mexer no formulário quebra o botão rápido da tela inicial.** Corte: a missão 10 confere os dois lugares; se quebrar, a tela inicial fica com o formulário antigo até o acerto.
- **`habito-tarefa` e esta tarefa criam a lista de datas puladas com nomes diferentes.** Corte: o nome fica anotado em `costuras.md` por quem rodar primeiro; só a conta de repetição e as ações conhecem o campo.
- **A tarefa é grande (17 missões).** Corte, nesta ordem: missão 13 (filtros ficam como estão); missão 4 ("este e os próximos"); missão 3 (mudar só um dia vira "apague este dia e crie um avulso"); missão 11 (o arrastar sai em vez de ser corrigido).

## Entrega para as próximas

Conferido com `docs/roadmaps/app-ativo/costuras.md`:

- Usa `services/actions/` e `itemChanged` com os nomes de lá, e o endereço do item no formato de lá (`?item=<id>` e `&dia=<AAAA-MM-DD>`).
- Faltam em `costuras.md`:
  - a rota de mudança parcial de compromisso (proposta: `PATCH /api/events/:id`);
  - a lista de datas puladas do compromisso (proposta em `habito-tarefa`: `Event.skippedDates`) e quem a cria;
  - as ações de ocorrência ("só este dia" e "este e os próximos"), sem nome combinado;
  - a marca de que dois compromissos vieram da mesma série, depois de uma divisão.
- Para `agenda-google`: "só este dia" chega como data de exceção da série; "este e os próximos" chega como uma série terminada e outra nova; a mudança parcial passa pela mesma ação que já dá o empurrão para o Google. O plano de lá supõe as datas puladas dentro da `Routine`; aqui e em `habito-tarefa` elas ficam no compromisso.
- Para `habito-tarefa`: o compromisso de rotina tem um ponto de entrada só na tela (o toque), onde cabe abrir a rotina.
- Para `enxugar-modulos`: as fotos dos compromissos continuam visíveis no Calendário depois que a Galeria sair.
- Para `catalogo-completo` e `botoes-no-aviso`: o toque num aviso de compromisso tem destino pronto.

## Aparência

Segue a ordem de [visual.md](../../roadmaps/app-ativo/visual.md): capturas "antes", protótipo, construção, movimento, acabamento e revisão final. Skills além do padrão nesta tarefa: `ui-craft`. A tarefa só fica pronta com as capturas "depois" e sem achado que bloqueie.

## Fora do escopo

- Hora de fim do compromisso (pergunta 2 do plano de `agenda-google`).
- Marcar o compromisso como "foi".
- Qualquer coisa de convite: ele já não existe quando esta tarefa roda.
- Apagar a Galeria (`enxugar-modulos`).
- Trazer qualquer coisa do Google Agenda.
- Corrigir a conta de dias da lista "próximos lembretes" do sino.
- Redesenhar a lateral e a lista de próximos compromissos.

### Redesenho "Lagoa" (20/12/2026)

- Visual: o mês saiu da tela de ponto-cruz para um cartão creme redondo, hoje em broto com o número no musgo, Mês/Agenda em seixo, setas redondas. Todos os botões passaram a ter 44 px (a pendência dos 42 px).
- Filtros (Missão 13): decidido manter como estão (busca em cima, "Filtros" recolhido no celular), só no visual novo em pílulas.
- Protótipo (Missão 7): substituído pela opção 3 do redesenho. Capturas em `docs/tasks/redesenho/capturas/`.
