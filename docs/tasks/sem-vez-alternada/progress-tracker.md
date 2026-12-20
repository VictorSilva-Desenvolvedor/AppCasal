# Tarefa: Tirar o tipo de hábito "vez alternada"

**Status**: Feita — publicada em 18/12/2026 (e5ba1cb no main), limpeza no banco feita · **Tipo**: Full-stack · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 2 · **Depende de**: nenhuma (ver a nota sobre a ordem com `acoes-do-robo`; os casos de teste citados daquele plano continuam com os mesmos números de UC depois da atualização de 17/12/2026)

## Problema

O app tem cinco tipos de hábito, e um deles, o "Alternado", funciona por revezamento: só quem está "na vez" pode marcar, e a vez passa para o outro a cada marcação. O dono do projeto considera esse tipo desnecessário e confuso, e ele atrapalha o que vem pela frente: o robô e a faixa "hoje" não conseguem marcar esse hábito com um toque, e a rotina conectada precisa de regras simples de "quem fez". Enquanto o tipo existir, toda regra nova de hábito precisa de um caso especial só para ele.

## Como funciona hoje

Caso concreto: Victor e Maria têm o hábito "Lavar a louça", do tipo Alternado, e a vez é da Maria.

1. Na criação, o formulário mostra o botão "Alternado" junto dos outros tipos (os botões são gerados a partir de `HABIT_TYPE_LABELS`, `calendario-web/frontend/src/features/habitos/HabitForm.jsx:185-196`) e, quando ele é escolhido, aparece o campo "Quem começa" (`HabitForm.jsx:217-231`). O valor vai no pedido como `startingUserId` (`HabitForm.jsx:42-44` e `:120`).
2. O servidor aceita o tipo (`calendario-web/backend/src/controllers/habitController.js:14`, lista `TYPES`) e grava quem está na vez no campo `currentTurnUserId` (`habitController.js:98` e `:136`; o campo fica em `calendario-web/backend/src/models/Habit.js:57-59`, e o tipo, na lista de `Habit.js:38`).
3. Na tela de Hábitos, o cartão mostra a etiqueta "vez de Maria" (`calendario-web/frontend/src/features/habitos/HabitCard.jsx:109-111` e `:152-157`) e só deixa a Maria marcar (`HabitCard.jsx:79` e `:86-90`).
4. Se o Victor tentar marcar, o servidor recusa com "Não é sua vez neste hábito" (`calendario-web/backend/src/controllers/habitCheckinController.js:53-57`).
5. Quando a Maria marca, a marcação é gravada e a vez passa para o Victor (`habitCheckinController.js:94-99`).
6. À meia-noite, a regra de sequência considera o dia completo se houve qualquer marcação, de qualquer um dos dois (`calendario-web/backend/src/services/habitStreakService.js:24-26`). A tela usa a mesma regra para mostrar o dia como feito (`calendario-web/frontend/src/features/habitos/habitUtils.js:69-71`).
7. Na edição, quem criou o hábito pode trocar de quem é a vez (`habitController.js:198` e `:228-230`); o tipo em si não pode ser trocado depois de criado (`HabitForm.jsx:191` e `:198-202`).

### Todos os lugares que tratam de "vez alternada"

Levantamento por busca da palavra "alternado" e do campo `currentTurnUserId`, fora de `node_modules`, `dist` e `android`.

Servidor (`calendario-web/backend/`):

- `src/models/Habit.js:38` — o tipo na lista de tipos aceitos.
- `src/models/Habit.js:57-59` — o campo `currentTurnUserId` (de quem é a vez).
- `src/controllers/habitController.js:11` — a leitura do hábito já traz os dados de quem está na vez.
- `src/controllers/habitController.js:14` — a lista `TYPES`.
- `src/controllers/habitController.js:98` e `:136` — criação: lê `startingUserId` e grava a vez.
- `src/controllers/habitController.js:198` e `:228-230` — edição: troca a vez.
- `src/controllers/habitController.js:276` — outra menção na edição (a confirmar o que faz ao abrir o arquivo na missão).
- `src/controllers/habitCheckinController.js:53-57` — recusa quem está fora da vez.
- `src/controllers/habitCheckinController.js:94-99` — passa a vez depois de marcar.
- `src/services/habitStreakService.js:24-26` — "dia completo" do tipo alternado.
- `src/services/habitStreakService.js:40` — comentário.
- `src/services/habitStreakService.js:59-62` — "quem deve ser lembrado": só quem está na vez.
- `tests/unit/services/habitStreakService.test.js:45-55` — dois testes do hábito alternado.

Telas (`calendario-web/frontend/src/`):

- `features/habitos/habitUtils.js:5` e `:13` — nome e descrição do tipo.
- `features/habitos/habitUtils.js:69-71` — "dia completo" do tipo alternado.
- `features/habitos/HabitCard.jsx:79`, `:86-90`, `:92`, `:109-111`, `:152-157` — quem pode marcar e a etiqueta da vez.
- `features/habitos/HabitForm.jsx:42-44`, `:120`, `:217-231` — o campo "Quem começa".
- `styles/habitos.css:262`, `:355`, `:362-376` — comentário e o estilo da etiqueta da vez (`.habit-turn-chip`).

Não tratam do tipo, apesar de parecer: o texto "Sua vez!" do empurrãozinho (`calendario-web/backend/src/services/habitNudgeService.js:21`) é de outro assunto e fica; o ícone `habit-swap`, usado na etiqueta da vez, também é usado em `calendario-web/frontend/src/features/financeiro/FinanceMoveBar.jsx:63` e por isso não pode ser apagado.

Quantos hábitos desse tipo existem hoje no banco: a confirmar (nenhuma consulta ao banco foi feita neste planejamento).

## Resultado

- O app tem quatro tipos de hábito: Sincronizado, Individual, Espelhado e Colaborativo.
- Não dá mais para criar hábito de vez alternada, nem pela tela nem direto pelo servidor.
- Cada hábito que era de vez alternada foi convertido para o tipo escolhido na pergunta 1, mantendo o nome, as marcações já feitas e a sequência.
- Existe um arquivo de cópia com esses hábitos e as marcações deles, tirado antes da conversão.
- Nenhuma tela mostra "vez de alguém", e nenhuma regra do servidor pergunta "de quem é a vez".
- O campo `currentTurnUserId` deixa de existir no código e é limpo do banco por último.

## Decisões já tomadas

- O tipo de hábito "vez alternada" sai do app (roadmap, "Rotina conectada").
- Para que tipo vão os hábitos que hoje são desse tipo é decidido dentro desta tarefa (roadmap, "A decidir dentro das tarefas").
- Sem migração de banco: continua o mesmo MongoDB; a conversão é uma troca de valores em registros que já existem.
- Tudo é separado por espaço do casal (`team`).

## Restrições e notas

- **Ordem com a Entrega 1.** O roadmap diz que esta tarefa não depende de nenhuma, mas ela é da Entrega 2. Quando ela rodar, `acoes-do-robo` já terá levado a regra de marcar hábito de `habitCheckinController.js` para `services/actions/` (função `checkinHabit`) e escrito testes da vez alternada. As linhas citadas acima são as de hoje; na hora de executar, a regra da vez estará dentro de `services/actions/`. Se esta tarefa for adiantada para antes de `acoes-do-robo`, as missões 6 e 9 mexem no controller em vez da ação, e os testes de vez alternada daquela tarefa simplesmente não são escritos.
- **Restos nos planos da Entrega 1, que esta tarefa limpa:** o teste "vez alternada" da rota de marcar hábito (UC4 de `acoes-do-robo`); o "desfazer devolve a vez" (UC10 de `acoes-do-robo`); a resposta do robô que manda o hábito alternado para a tela de Hábitos (`cerebro-do-robo`); a regra "alternado não marca com um toque" da faixa "hoje" (UC9 de `chat-inicio`, em `inicioUtils.js`); e a observação de `avisos-essenciais` de que o aviso vai para quem está na vez. Os nomes exatos dos arquivos são os que essas tarefas tiverem criado.
- **Por que a conversão vem antes de tirar o tipo da lista.** O banco valida o tipo a cada gravação. Se um hábito "alternado" sobrar depois de o tipo sair da lista, a avaliação de sequência da meia-noite falha para ele toda noite (o erro fica só no registro do servidor, `habitStreakService.js:230-234`). Por isso: primeiro copiar, depois converter e conferir, e só no fim tirar o tipo.
- **O servidor não pode ser rodado com o banco de produção por engano.** O arquivo `.env` do backend aponta para o banco de produção. A cópia e a conversão são comandos rodados de propósito pelo dono do projeto, com o endereço do banco informado na hora, nunca pelo `.env` em silêncio. Os testes usam o banco de mentira em memória.
- **A conversão pode ser repetida sem estrago.** Rodar duas vezes dá o mesmo resultado; ela só toca hábitos que ainda são do tipo alternado.
- **A sequência não é recalculada.** O número de dias seguidos que o hábito já tem fica como está. O que muda é a regra dos próximos dias (ver a pergunta 1).
- **Hábitos arquivados também são convertidos.** Um hábito alternado arquivado continua no banco; se ficar com o tipo antigo, a tela de arquivados quebra a validação ao restaurar. A confirmar se existe "restaurar" hoje; a conversão cobre os dois casos de qualquer jeito.
- **Pela tela, o tipo não pode ser trocado** (`HabitForm.jsx:191`). Por isso a conversão é feita por um comando, não à mão.
- **Verificação "build"**: no backend não há etapa de build; "verify: build" lá significa `npm test` inteiro passando em `calendario-web/backend`. No frontend, `npm test` e `npm run build` em `calendario-web/frontend`.

## Perguntas em aberto

**Respostas do usuário na segunda rodada (17/12/2026).** Onde o texto deste plano disser outra coisa, vale o que está aqui.

- 1: (A) os hábitos de vez alternada viram Sincronizado. Já era o valor do plano.

**1. Para que tipo vão os hábitos que hoje são de vez alternada?**

- **A. Sincronizado** (no código, `casal`): cada um faz e marca o seu, todo dia. Custo: baixo. A regra fica mais exigente do que era: antes bastava um dos dois marcar no dia; depois, o dia só conta quando os dois marcam. Em compensação, o robô e a faixa "hoje" marcam esse tipo com um toque.
- **B. Individual, de quem está na vez agora.** Custo: baixo. O hábito passa a ser só de uma pessoa; a outra deixa de participar e não consegue mais marcar.
- **C. Colaborativo com uma etapa só**, que qualquer um dos dois marca. Custo: médio. É o que mais se parece com a regra antiga ("basta um fazer no dia"), mas a conversão precisa criar a etapa em cada hábito, os dias antigos podem aparecer como "parcial" no desenho da semana (a confirmar), e o robô e a faixa "hoje" não marcam hábito colaborativo com um toque.
- **Recomendação**: A. É a conversão mais simples e a única que deixa o hábito marcável pelo robô e pela faixa. Se a lista da missão 2 mostrar algum hábito que não combina com "os dois fazem todo dia" (por exemplo, uma tarefa de casa em revezamento), o dono arquiva esse hábito pela tela antes da conversão e recria como tarefa.
- **Valor provisório**: A.

## Onde cada coisa mora

- **Lista de tipos aceitos** — estender (reduzindo) `calendario-web/backend/src/models/Habit.js:38` e `calendario-web/backend/src/controllers/habitController.js:14`.
- **Regra de marcar hábito** — estender (reduzindo) `checkinHabit`, em `calendario-web/backend/src/services/actions/` (criada por `acoes-do-robo`; hoje a regra está em `habitCheckinController.js:53-57` e `:94-99`).
- **Regra de "dia completo" e de "quem é o alvo"** — estender (reduzindo) `calendario-web/backend/src/services/habitStreakService.js` (`isPeriodComplete` e `resolveTargetUsersAndCompletion`).
- **Desfazer marcação** — estender (reduzindo) `undoAction`, em `services/actions/`, que hoje devolveria a vez.
- **Cópia dos hábitos alternados para arquivo** — novo: um comando em `calendario-web/backend/src/`, no mesmo jeito dos que já existem (`seed.js`, `migrateTeams.js`), com a parte que lê os dados separada numa função para poder ser testada.
- **Conversão** — novo: outro comando ao lado, com a função de conversão separada para teste.
- **Formulário de hábito** — estender (reduzindo) `calendario-web/frontend/src/features/habitos/HabitForm.jsx`: o botão some sozinho quando o nome sai de `HABIT_TYPE_LABELS`; o campo "Quem começa" e `startingUserId` saem.
- **Cartão de hábito** — estender (reduzindo) `calendario-web/frontend/src/features/habitos/HabitCard.jsx`.
- **Regras puras da tela** — estender (reduzindo) `calendario-web/frontend/src/features/habitos/habitUtils.js`, com teste em `habitUtils.test.js`.
- **Estilo da etiqueta da vez** — apagar de `calendario-web/frontend/src/styles/habitos.css:355-376`.
- **Faixa "hoje" e robô** — estender (reduzindo) `calendario-web/frontend/src/features/inicio/inicioUtils.js` (de `chat-inicio`) e a tabela de tipos de ação e as frases de `services/bot/` (de `cerebro-do-robo`), onde houver menção ao tipo.
- **Dia de São Paulo** — reaproveitar `calendario-web/backend/src/utils/dayKey.js`; nada novo.

## Plano de testes

Backend (jest, banco de mentira em memória de `calendario-web/backend/tests/helpers/db.js`):

- **UC1** — a cópia traz todos os hábitos alternados (ativos e arquivados) e todas as marcações deles, e nada de outros tipos. `tests/integration/services/habitAlternadoMigration.test.js`. Missão 2.
- **UC2** — a conversão troca o tipo para o escolhido, limpa a vez, mantém nome, marcações e sequência; rodar duas vezes não muda nada; hábitos de outros tipos e de outro espaço não são tocados. Mesmo arquivo. Missão 3.
- **UC3** — criar hábito pedindo o tipo alternado é recusado; criar e editar ignoram `startingUserId`; a leitura de hábitos não traz mais a vez. `tests/integration/controllers/habitController.test.js` (a confirmar se `acoes-do-robo` já criou o arquivo; se não, nasce aqui). Missões 4 e 8.
- **UC4** — num hábito convertido para Sincronizado, os dois marcam no mesmo dia e ninguém recebe "não é sua vez". `tests/integration/controllers/habitCheckinController.test.js` (de `acoes-do-robo`). Missão 6.
- **UC5** — sequência: num hábito Sincronizado, o dia só é completo com a marcação dos dois; o alvo do lembrete são os dois. `tests/unit/services/habitStreakService.test.js`. Missão 7.
- **UC6** — desfazer uma marcação não mexe em nenhum campo de vez. `tests/integration/services/actions/undo.test.js` (de `acoes-do-robo`). Missão 9.
- **UC7** — depois da limpeza final, nenhum hábito tem o campo da vez nem o tipo antigo (função de conferência). `tests/integration/services/habitAlternadoMigration.test.js`. Missão 12.

Frontend (vitest, só funções puras):

- **UC8** — `HABIT_TYPE_LABELS` e `HABIT_TYPE_DESCRIPTIONS` têm exatamente os quatro tipos; `isDayComplete` de um hábito Sincronizado exige os dois. `calendario-web/frontend/src/features/habitos/habitUtils.test.js`. Missão 10.
- **UC9** — na faixa "hoje", o toque num hábito Sincronizado marca; não existe mais o caso "alternado". `features/inicio/inicioUtils.test.js` (de `chat-inicio`). Missão 11.

Testes que já existem e precisam continuar passando:

- `calendario-web/backend/tests/unit/services/habitStreakService.test.js`: todos, menos o bloco "habito alternado" (linhas 45-55), que é apagado na missão 7.
- `calendario-web/frontend/src/features/habitos/habitUtils.test.js` (os quatro casos de `displayStreak`).
- `calendario-web/backend/tests/integration/controllers/weeklySummaryController.test.js` (usa a regra de dia completo).
- Os testes de `acoes-do-robo` da rota de marcar hábito e do desfazer, menos os casos de vez alternada, que saem nas missões 6 e 9.
- O resto de `npm test` nas duas pastas.

## Missões

- [x] Missão 1: Testes — garantir que marcar hábito, dia completo e alvo do lembrete dos quatro tipos que ficam estão cobertos, completando o que faltar — verify: test (UC4, UC5)
- [x] Missão 2: Backend — comando de cópia: grava num arquivo os hábitos de vez alternada e as marcações deles, e lista nome, sequência e de quem é a vez — verify: test (UC1)
- [x] Missão 3: Backend — comando de conversão: cada hábito alternado vira o tipo escolhido na pergunta 1, sem perder marcações nem sequência, podendo ser repetido — verify: test (UC2)
- [x] Missão 4: Backend — o servidor passa a recusar a criação de hábitos novos de vez alternada (os antigos continuam funcionando até a conversão) — verify: test (UC3)
- [x] Missão 5 (feita em 18/12/2026 na VPS: 0 alternados na produção): Operação — o dono roda a cópia no banco de verdade, guarda o arquivo, roda a conversão e confere: zero hábitos alternados, mesma quantidade de marcações e mesma sequência do arquivo — verify: build
- [x] Missão 6: Backend — tirar da regra de marcar hábito a recusa "não é sua vez" e a passagem da vez — verify: test (UC4)
- [x] Missão 7: Backend — tirar o caso alternado da regra de dia completo e de alvo do lembrete, e apagar os dois testes antigos — verify: test (UC5)
- [x] Missão 8: Backend — tirar "quem começa" e "de quem é a vez" de criar, editar e ler hábito — verify: test (UC3)
- [x] Missão 9: Backend — tirar do desfazer a devolução da vez e, do robô, a resposta especial para hábito alternado — verify: test (UC6)
- [x] Missão 10: Frontend — tirar o tipo do formulário, do cartão, das regras puras e do estilo da tela de Hábitos — verify: test (UC8)
- [x] Missão 11: Frontend — tirar o caso alternado da faixa "hoje" — verify: test (UC9)
- [x] Missão 12: Backend — por último: tirar "alternado" da lista de tipos do banco, apagar o campo da vez do código e limpá-lo dos registros, com a função de conferência — verify: test (UC7)
- [x] Missão 13 (feita 18/12/2026: 0 alternados, campo da vez limpo de 7 hábitos, conferência OK): Operação — o dono roda a limpeza no banco de verdade e a conferência final; testes e build das duas pastas passando — verify: build

### Registro da execução (18/12/2026)

- **Missão 1.** Novos: `tests/integration/services/habitTargets.test.js` (alvo do lembrete dos quatro tipos), casos de Espelhado e Individual em `habitStreakService.test.js`, e "o par marca o mesmo dia no Espelhado" em `habitCheckinController.test.js`. De passagem, `tests/helpers/db.js` passou a esperar até 60 s o banco em memória subir (neste computador o mongod leva ~20 s e o padrão de 10 s derrubava suítes inteiras); rodar o jest com `--testTimeout=120000`.
- **Missões 2 e 3.** Regras em `src/services/habitAlternadoMigration.js` (`collectAlternado`, `convertAlternado`; leem e gravam direto na coleção, para continuarem achando o tipo antigo depois da missão 12). Comando em `src/migrateAlternado.js`, que **não lê o `.env`**: o endereço vai em `--banco=`. A cópia vai para `calendario-web/backend/backups/` (pasta posta no `.gitignore`: tem dados pessoais e o repositório é público).
- **Missão 4.** Criar com `type: 'alternado'` responde 400 "O tipo de hábito \"Alternado\" não existe mais".
- **Missão 6.** `checkinHabit` sem recusa de vez nem passagem da vez; o registro do robô (`BotAction.before`) de marcar hábito passa a ser vazio.
- **Missão 8.** `startingUserId` é ignorado; o campo `currentTurnUserId` ficou no modelo só como `select: false` (sem valor padrão), para as leituras não trazerem a vez até a limpeza da missão 12. `getToday` não manda mais `turnUser`. A lista `TYPES` do controller já não tem `alternado`.
- **Missão 9.** Desfazer marcação só apaga a marcação, mesmo em registros antigos que ainda guardam a vez; o robô passa a marcar qualquer hábito que não seja colaborativo.
- **Missão 5 (pendente, do dono).** Na VPS, com o endereço do banco informado na hora:
  1. `node src/migrateAlternado.js copiar --banco=<endereço>` e guardar o arquivo de `backups/`;
  2. `node src/migrateAlternado.js converter --banco=<endereço>` (só mostra) e, conferido, o mesmo com `--confirmar`;
  3. conferir que a saída diz "Alternados restantes: 0" e que as sequências e quantidades de marcações batem com o arquivo.
  **Ordem com a publicação:** rodar a conversão junto com a publicação deste ramo. Até lá, um hábito alternado que sobrar se comporta como Sincronizado no servidor, mas aparece sem nome de tipo na tela.
- **Missão 5 (feita em 18/12/2026).** Rodada pelo dono na VPS depois da publicação (e9c7603): `copiar` gerou o arquivo com 0 hábitos e 0 marcações; `converter` sem confirmar disse 0 alternados. Não havia hábito alternado na produção; nada a converter.
- **Missão 12.** `alternado` saiu do `enum` do modelo e `currentTurnUserId` saiu do modelo e do código (só os comandos de `habitAlternadoMigration.js` ainda o citam, lendo a coleção direto). Novas: `cleanupTurnField` (apaga o campo de todos os hábitos) e `checkAlternadoGone` (conta alternados e hábitos com o campo). O comando ganhou `limpar` (sem `--confirmar` só mostra; recusa se ainda houver alternado) e `conferir` (termina com erro se algo não for zero). A recusa com mensagem clara ao criar `alternado` ficou, para aparelho com a tela antiga.
- **Missão 13 (pendente, do dono).** Na VPS: `node src/migrateAlternado.js limpar --banco=<endereço>` (só mostra), depois o mesmo com `--confirmar`, e por fim `node src/migrateAlternado.js conferir --banco=<endereço>`, que deve dizer "alternados 0, campo da vez 0. OK". Até a limpeza, hábitos antigos com o campo vazio o devolvem na leitura; a tela ignora.
- **Aparência.** As telas só perderam o que era da vez; capturas "antes/depois" e a revisão final ficam para o refazer visual.

## Como saber que ficou pronto

1. Abrir Hábitos e tocar em "novo hábito": aparecem quatro tipos, sem "Alternado" e sem o campo "Quem começa".
2. Abrir o hábito que era de vez alternada: ele aparece com o tipo novo, com a mesma sequência e o mesmo histórico de antes, e sem a etiqueta "vez de".
3. Os dois marcam esse hábito no mesmo dia, cada um no seu celular: nenhum recebe "Não é sua vez neste hábito".
4. Conferir que o arquivo de cópia existe, abre e lista os hábitos convertidos com as marcações.
5. No dia seguinte, olhar o registro do servidor: a avaliação de sequência da meia-noite não registrou falha para nenhum hábito.
6. Rodar `npm test` em `calendario-web/backend` e `npm test` mais `npm run build` em `calendario-web/frontend`: tudo passa.

## Riscos

- **Sobrar um hábito alternado depois de o tipo sair da lista**, e a sequência dele parar de ser avaliada. Corte: a missão 12 só roda depois da conferência da missão 5; a função de conferência faz parte da missão 12 e é rodada de novo na 13.
- **A regra nova quebra uma sequência longa na primeira noite** (com a opção A, se só um dos dois marcar). Corte: avisar o casal no dia da conversão; se preferirem, o hábito é arquivado antes (o histórico fica) e recriado como tarefa.
- **A conversão rodar no banco errado.** Corte: o comando exige o endereço do banco informado na hora e mostra o nome do banco e quantos hábitos vai tocar antes de gravar; sem confirmação, só lista.
- **Existirem zero hábitos alternados.** Não é problema: as missões 2, 3 e 5 continuam valendo como prova (o arquivo sai vazio) e o resto segue igual.
- **Esta tarefa rodar antes de `acoes-do-robo`.** Corte: as missões 6 e 9 passam a mexer no controller de hoje; a missão 1 escreve os testes mínimos da rota de marcar hábito, que aquela tarefa depois completa.
- **Algum aparelho com a tela antiga em memória** ainda mandar "alternado" ao criar. Corte: o servidor recusa desde a missão 4, com mensagem clara.

## Entrega para as próximas

Conferido com `docs/roadmaps/app-ativo/costuras.md`:

- Nenhum nome novo de `costuras.md` nasce aqui, e nenhum é contrariado.
- `habito-tarefa` recebe o modelo de hábito sem o campo `currentTurnUserId` e as regras `isPeriodComplete` e `resolveTargetUsersAndCompletion` sem caso especial de vez.
- `checkinHabit` e `undoAction`, de `services/actions/`, ficam sem o ramo de vez alternada; continuam avisando a fila por `itemChanged`, sem mudança.
- A faixa "hoje" (`getToday` e `inicioUtils.js`) fica só com três comportamentos de hábito: um toque, quantidade e colaborativo.
- Os avisos de hábito (`B.na-hora`, `B.sequencia-em-risco`) deixam de ter o caso "só quem está na vez".
- Faltou em `costuras.md` (não é nome compartilhado, só registro): os dois comandos de cópia e de conversão não têm lugar combinado; este plano os põe em `calendario-web/backend/src/`, ao lado de `seed.js` e `migrateTeams.js`.

## Aparência

Segue a ordem de [visual.md](../../roadmaps/app-ativo/visual.md): capturas "antes", protótipo, construção, movimento, acabamento e revisão final. Skills além do padrão nesta tarefa: só a revisão final. A tarefa só fica pronta com as capturas "depois" e sem achado que bloqueie.

## Fora do escopo

- Mudar qualquer outro tipo de hábito, ou juntar Sincronizado e Espelhado (hoje têm a mesma regra).
- Recalcular sequências antigas.
- A rotina conectada (`habito-tarefa`).
- Apagar o ícone `habit-swap` (ainda usado no Financeiro).
- Redesenhar o formulário ou o cartão de hábito além de tirar o que é da vez.

## Missão 13 feita (18/12/2026)

Rodado na VPS depois do deploy de e5ba1cb: `limpar --confirmar` tirou o campo da vez de 7 hábitos e `conferir` mostrou "alternados 0, campo da vez 0. OK". Ficam para o redesign das telas as capturas de antes e depois.

## Limpeza final (20/12/2026)

Saiu `migrateAlternado.js`: a limpeza e a conferência já rodaram no banco de verdade.
