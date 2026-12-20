# Tarefa: Texto dos avisos escrito por IA

**Status**: Missões 1 a 15 feitas (19/12/2026); falta a 16 (uso real) · **Tipo**: Backend · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 2 · **Depende de**: avisos-essenciais, frases-de-teste

Caminhos relativos a `calendario-web/`. Um aviso tem duas linhas: o **título** (em negrito no celular) e a **segunda linha** (o texto abaixo dele). "Fato" é qualquer dado que vem do banco: nome, número, hora, dia. "Texto fixo" é a frase pronta que o código monta sozinho.

## Problema

Depois da Entrega 1, todo aviso sai com a mesma frase pronta, todo dia: "Hora de Academia / Sequência de 12 dias". Com 30 a 40 avisos por dia, frases sempre iguais viram paisagem e a pessoa para de ler. O usuário pediu avisos dinâmicos e personalizados pela situação, usando IA. O risco de deixar a IA escrever é ela inventar: um horário errado ou um nome trocado num aviso é pior do que uma frase repetida.

## Como funciona hoje

Caso concreto: o hábito "Academia" tem lembrete às 18h e a Maria já fez a parte dela.

1. O texto do lembrete é uma frase escrita dentro do código, igual para todos e em todos os dias: `backend/src/services/habitReminderService.js:58`. O de compromisso é outra frase fixa (`backend/src/services/reminderService.js:75`) e o empurrão do parceiro, outra (`backend/src/services/habitNudgeService.js:21`).
2. Nenhuma dessas frases olha o dia da pessoa. O servidor sabe que a Maria já fez, que a sequência é de 12 dias e que o Victor registrou cansaço à tarde, mas o texto não muda.
3. O app tem IA ligada para duas coisas pequenas: redigir um pedido de atualização (`backend/src/services/aiService.js:13-58`) e resumir a sinopse de um jogo (`:60-104`). A chamada vai direto ao Gemini (`:1-2` e `:21`), sem tempo máximo e sem nova tentativa; sem chave, devolve o erro `AI_NOT_CONFIGURED` (`:14-19`).
4. Nenhum aviso passa por IA, e não há lugar que guarde "qual foi a frase enviada ontem".

O que a Entrega 1 muda antes desta tarefa (lido nos planos, ainda não no código):

- Os textos fixos passam a morar no catálogo de tipos (`services/notify/catalog`), um por tipo (plano de `avisos-essenciais`).
- A fila monta o texto **na hora de enviar**, com os dados daquele instante, e grava no aviso o título, a segunda linha e a origem, texto fixo ou IA (plano de `fila-de-avisos`, "Restrições e notas"). O campo da origem existe, mas ninguém o preenche com "IA".
- A chamada repetida ao Gemini vira uma função só, e nasce o `interpret`, com um arquivo por fornecedor (plano de `frases-de-teste`).

## Resultado

- O título continua sendo montado pelo código, com o fato principal dentro dele: "Dentista às 15h, em 1 hora".
- A segunda linha passa a ser escrita pela IA, no tom que a pessoa escolheu e levando em conta o dia dela: "A Maria já foi hoje. Falta você fechar a dupla."
- Toda linha da IA passa por um conferente antes de ser aceita. Se trouxer número, hora, dia ou nome que não está nos fatos daquele aviso, é descartada e sai o texto fixo.
- Os textos do dia são gerados de uma vez, de manhã, por pessoa. Quando algo muda (compromisso remarcado, hábito feito, aviso novo), só os avisos afetados são refeitos.
- Se os fatos mudaram depois de a linha ser escrita e não deu tempo de refazer, sai o texto fixo. Nunca sai uma linha escrita para uma situação que já não existe.
- Se a IA estiver fora do ar, lenta ou cara demais, os avisos continuam saindo na hora, com o texto fixo.
- O texto fixo de reserva tem três variações por tipo, para a reserva também não ser sempre a mesma frase.
- Cada aviso enviado guarda de onde veio a segunda linha. Custo e demora de cada chamada ficam medidos.

## Decisões já tomadas

- O fato vem do banco e só o tom vem da IA.
- O título é montado pelo código; a IA escreve a segunda linha, descartada se trouxer número, hora ou nome que não veio do banco.
- Os textos do dia são gerados em lote e refeitos quando algo muda; todo tipo tem um texto fixo de reserva.
- Contexto enviado à IA: o que já foi feito no dia, sequências, humor, o que o parceiro fez e os últimos textos enviados.
- Tons: direto, carinhoso e brincalhão, escolhidos por pessoa em Configurações (tela de `ajustes-de-avisos`).
- Todo aviso carrega um fato novo ou uma janela de tempo; nada de frase motivacional sem fato.
- Gemini e Claude Haiku são comparados em `frases-de-teste`; a IA escolhida lá é a usada aqui, salvo o placar desta tarefa mostrar o contrário.
- O servidor roda na VPS: não há limite de tempo por chamada como havia na Vercel.
- Custo e demora reais do lote diário são medidos (roadmap, "A decidir dentro das tarefas"); a primeira medição sai da Missão 13 de `frases-de-teste`.

## Restrições e notas

- **A segunda linha de hoje às vezes é um fato.** Em "Dentista em 1 hora / Começa às 15h", a hora está na segunda linha. Quando a IA escreve a segunda linha, esse fato precisa subir para o título ("Dentista às 15h, em 1 hora"). Cada tipo que aceita IA ganha um título completo; se o fato não couber em cerca de 45 caracteres, o tipo fica só com texto fixo.
- **Tipos cuja segunda linha é uma lista não aceitam IA.** Resumo da manhã, fechamento, abrir e fechar período e sequência em risco com vários hábitos listam fatos; reescrevê-los é risco sem ganho. Aceitam IA, entre os tipos da Entrega 1: `A.vespera`, `A.1h`, `A.15min`, `A.na-hora`, `A.contagem`, `B.na-hora`, `B.sequencia-em-risco` com um hábito só e `E.bloco-fechado`. O `A.foi` entra quando `habito-tarefa` o criar. `E.direto` é provisório e fica com o texto de hoje. Os tipos de `catalogo-completo` entram quando existirem, cada um marcando se aceita IA.
- **O conferente trabalha com uma lista de permitidos.** Cada aviso entrega à IA seus fatos (nome do item, nomes das duas pessoas, números e horas que o título usa, e os fatos de contexto liberados para aquele aviso, como a sequência). A linha só pode repetir o que está nessa lista. O conferente procura: algarismos; horas ("15h", "três da tarde", "meio-dia"); quantidades por extenso ("dois", "uma dúzia"); dias ("amanhã", "sexta", "ontem"); e nomes de pessoas, hábitos, compromissos e tarefas do casal. Qualquer um desses fora da lista descarta a linha.
- **O conferente não entende sentido.** "Você já fez hoje" é uma afirmação sem número nem nome; se for falsa, passa. Três defesas: as instruções proíbem afirmar o que não está nos fatos; a linha vale só enquanto os fatos do aviso forem os mesmos (ver próximo ponto); e todo aviso guarda a origem, para revisar por amostra. O risco que sobra é aceito e medido.
- **Validade da linha pela assinatura dos fatos.** A linha aprovada é guardada no aviso junto com um resumo dos fatos que ela usou. Na hora do envio, a fila monta os fatos de novo; se o resumo é outro, a linha é jogada fora e sai o texto fixo. É assim que "refeito quando algo muda" não depende de ninguém lembrar de avisar.
- **Tom sensível.** Humor difícil do parceiro (triste, ansioso, sobrecarregado...) e conta atrasada nunca saem em tom brincalhão, mesmo que a pessoa tenha escolhido esse tom: caem para carinhoso. A categoria de cada emoção só existe no frontend (`frontend/src/constants/emotions.js`); `catalogo-completo` a leva para o servidor.
- **O que não sai do servidor.** Valores em dinheiro, a nota escrita e os motivos de um registro de humor, senhas e chaves nunca entram no texto enviado à IA. O plano de `frases-de-teste` deixou "a confirmar" se o plano gratuito do Gemini usa o que recebe para treinar; isso pesa na pergunta 2.
- **Não há lote de madrugada.** Os avisos do dia nascem logo depois da virada (`planDay`, plano de `fila-de-avisos`). O lote de texto roda às 6h30, antes do resumo das 7h, e de novo quando o servidor sobe.
- **Aviso imediato tem até a próxima rodada.** Um aviso do parceiro entra na fila e sai em até um minuto. A IA é chamada assim que ele entra, com prazo de 20 segundos; se a linha não chegou quando a rodada for enviar, sai o texto fixo. O envio nunca espera a IA.
- **Um núcleo só na VPS.** A chamada à IA é espera de rede, não conta pesada. Mesmo assim os lotes rodam um de cada vez, fora da rodada do minuto, para a rodada nunca atrasar.
- **Fornecedor.** A chamada de escrita usa os mesmos arquivos de fornecedor do `interpret` e a variável `BOT_AI_PROVIDER`. Se o placar desta tarefa mostrar que a melhor IA para escrever não é a melhor para entender, entra uma segunda variável só para os avisos (nome proposto: `NOTIFY_AI_PROVIDER`).
- **Gasto.** Decisão do usuário em 17/12/2026: sem teto de gasto com IA no primeiro mês; a aba "Uso da IA" de Configurações mostra a conta. Por isso não há divisão de verba entre robô e avisos. Fica só uma trava técnica: um limite diário de chamadas, para um defeito não disparar chamadas sem fim. Cada chamada soma no contador `AiUsage` (de `cerebro-do-robo`), com o motivo "avisos", para aparecer na aba.
- **Sem a tela de tom.** Se `ajustes-de-avisos` ainda não existir, o tom é o padrão para os dois (pergunta 1).
- **"verify: build" no backend** quer dizer `npm test` inteiro passando, como nos outros planos; o backend não tem etapa de build.
- **Nenhum teste chama IA de verdade.** A rede é trocada por uma resposta de mentira. Só o comando de avaliação (Missão 14) chama, e ele fica fora do `npm test` porque custa dinheiro.

### Como um aviso ganha a segunda linha

1. De manhã, para cada pessoa, o lote reúne os avisos de hoje que aceitam IA e ainda estão pendentes.
2. Monta o contexto do dia e manda tudo numa chamada só: para cada aviso, o tipo, o título pronto e os fatos; para a pessoa, o tom e as últimas linhas enviadas.
3. A IA devolve até três opções de segunda linha por aviso, em formato fixo.
4. O conferente testa a primeira opção; reprovada, testa a seguinte. Depois o filtro de repetição compara com as últimas 30 linhas enviadas à pessoa.
5. A primeira opção aprovada é guardada no aviso com o resumo dos fatos. Nenhuma aprovada: o aviso fica sem linha da IA e sai com o texto fixo.
6. Na hora do envio, a fila confere o resumo dos fatos. Igual: usa a linha da IA e grava a origem "IA". Diferente: usa uma das três variações fixas e grava a origem "fixo".

### O que vai para a IA

| Parte | Conteúdo | De onde vem |
|---|---|---|
| A pessoa | Nome, nome do parceiro, tom escolhido | `User.name`; preferência de tom em `Settings` |
| O momento | Dia da semana e faixa do dia, em São Paulo | `backend/src/utils/dayKey.js` |
| O dia até agora | Tarefas diárias feitas e totais; hábitos de hoje feitos e por fazer | `TaskItem`, `HabitCheckin`, `isDayExpected` |
| Sequências | Só as dos hábitos citados nos avisos do lote | `Habit.currentStreak`, `Habit.bestStreak` |
| Humor | O último registro de hoje da pessoa e do parceiro: só o nome da emoção | `EmotionEntry.emotion` |
| O parceiro | Contagem do que ele já fez hoje, sem valores | `TaskItem`, `HabitCheckin` |
| Últimas linhas | As últimas 15 segundas linhas enviadas à pessoa | `NotificationJob` |
| Cada aviso | Tipo, título pronto, lista de fatos permitidos | `services/notify/catalog` |

### Os três tons

| Tom | Como soa | Exemplo para "Academia às 18h, agora" (parceira já fez, sequência de 12) |
|---|---|---|
| Direto | Curto, sem enfeite, no imperativo | "A Maria já foi. Falta você." |
| Carinhoso | Próximo, com afeto, sem diminutivo em excesso | "A Maria já fez a parte dela. Vai lá, ela te espera na sequência." |
| Brincalhão | Leve, com humor, sem ironia que machuque | "A Maria já suou hoje. Vai deixar ela ganhar sozinha?" |

Limites para os três: até 90 caracteres; no máximo um emoji; segunda pessoa; sem pergunta quando o aviso não tem botão de responder; sem prometer nada que o app não faz.

### Como não repetir

- As últimas 15 linhas enviadas vão no pedido, com a instrução de não reusar começo nem estrutura.
- O código compara cada opção com as últimas 30 linhas enviadas à pessoa: recusa a que tem as mesmas três primeiras palavras ou mais de 60% das palavras iguais.
- O mesmo tipo não repete a mesma linha em 14 dias.
- O texto fixo tem três variações por tipo, em rodízio.

## Perguntas em aberto

**Respostas do usuário na segunda rodada (17/12/2026).** Onde o texto deste plano disser outra coisa, vale o que está aqui.

- 1: (a) tom carinhoso. 2: (a) só o nome da emoção vai para a IA de fora. Já eram os valores do plano.
- Vem de `catalogo-completo`: o aviso de humor do par passa pela IA para concordar o gênero pelo nome, e mostra o motivo. O motivo entra no texto pelo servidor, depois da IA; **não** é enviado à IA.

1. **Qual o tom de quem ainda não escolheu?**
   - (a) Carinhoso. Custo: nenhum; combina com a personalidade do app.
   - (b) Direto. Custo: nenhum; mais seco, menos risco de soar forçado.
   - (c) Brincalhão. Custo: nenhum; é o tom em que a IA mais erra a mão.
   - Recomendação: (a). **Valor provisório: (a).**
2. **O humor do casal pode ir para a IA de fora?** Sem ele a IA não sabe que a pessoa está cansada.
   - (a) Só o nome da emoção. Custo: um dado sensível sai do servidor a cada lote.
   - (b) Nada de humor. Custo: os textos ficam menos personalizados; o aviso de humor do parceiro sai só com texto fixo.
   - (c) Emoção e motivos. Custo: mais exposição, para pouco ganho de texto.
   - Recomendação: (a) se o fornecedor escolhido não usar os dados para treinar; senão (b). **Valor provisório: (a).**
3. **Quanto do teto mensal de IA os avisos podem usar?** Pergunta superada em 17/12/2026: o usuário decidiu não ter teto no primeiro mês. Vale a opção (c), com o limite diário de chamadas como trava técnica. As opções ficam para consulta.
   - (a) O que sobrar do robô, com um teto diário de chamadas. Custo: num dia de muita conversa com o robô, os últimos avisos saem com texto fixo.
   - (b) Metade fixa para cada um. Custo: pode sobrar de um lado e faltar do outro.
   - (c) Sem teto para os avisos; decidir vendo o placar. Custo: a conta só aparece no fim do mês.
   - Decisão: (c), sem teto de dinheiro; trava técnica de 80 chamadas por dia para o casal, número a rever vendo a aba "Uso da IA".

## Onde cada coisa mora

| Capacidade | O que fazer |
|---|---|
| Definição de cada tipo e seu texto fixo | **Estender** `services/notify/catalog` (casca de `fila-de-avisos`, tipos de `avisos-essenciais`): aceita IA ou não, tom sensível, título completo, três variações fixas e a lista de fatos |
| Fatos do aviso | **Reaproveitar** o campo de fatos que `catalogo-completo` propõe no `NotificationJob`; se esta tarefa vier antes, ela o cria |
| Guardar a linha aprovada e a origem | **Estender** `NotificationJob`: a origem já existe (plano de `fila-de-avisos`); entram a linha da IA, o resumo dos fatos usados e o motivo do descarte |
| Usar a linha na hora do envio | **Estender** a montagem do texto em `runTick`, em `services/notify/queue.js` |
| Chamada aos fornecedores | **Reaproveitar** os arquivos de fornecedor de `services/bot/` e a função única do Gemini em `backend/src/services/aiService.js` (planos de `frases-de-teste`). Falta em `costuras.md` um nome para a chamada de escrita, que não é o `interpret` |
| Lote, conferente, filtro de repetição, instruções de tom | **Novo** `services/notify/text` (nome proposto; falta em `costuras.md`). Conferente e filtro são funções puras, sem banco |
| Contexto do dia | **Novo**, em `services/notify/text`, reaproveitando do montador de contexto de `cerebro-do-robo` a parte de nomes, hábitos e tarefas. O montador do robô exclui humor e dinheiro; este acrescenta só o nome da emoção |
| Hábito esperado e completo no dia | **Reaproveitar** `isDayExpected` e `resolveTargetUsersAndCompletion` de `backend/src/services/habitStreakService.js` |
| Tom da pessoa | **Reaproveitar** a preferência criada em `ajustes-de-avisos` (nome proposto lá: `Settings.notify.tone`); sem ela, vale o padrão |
| Rodar os lotes | **Reaproveitar** o relógio (`services/clock.js`, plano de `servidor-na-vps`) |
| Avisos de exemplo e placar | **Estender** `backend/evals/` e o `package.json` do backend com um comando próprio (nome proposto: `npm run eval:notify`), no molde de `npm run eval:bot` |
| Erro "IA não configurada" | **Reaproveitar** o código `AI_NOT_CONFIGURED` (`aiService.js:15-18`) |

## Plano de testes

Backend, com `npm test` (jest) em `calendario-web/backend`, banco em memória (`tests/helpers/db.js`), a hora "agora" passada como parâmetro e a IA trocada por uma resposta de mentira.

| UC | Caso | Onde | Missão |
|---|---|---|---|
| UC1 | Todo tipo declara se aceita IA; tipo de lista não aceita; tipo que aceita tem título com o fato principal | `tests/unit/services/notify/` | 1, 2 |
| UC2 | O texto fixo alterna entre as três variações e nunca repete a de ontem | `tests/unit/services/notify/` | 2 |
| UC3 | O conferente descarta: número fora dos fatos, hora ("às oito"), quantidade por extenso, dia ("amanhã"), nome de pessoa ou de item fora da lista, linha longa demais. Aceita a linha que repete só fatos permitidos | `tests/unit/services/notify/text/` | 3 |
| UC4 | Linha com o mesmo começo ou quase igual a uma das últimas 30 é recusada; a seguinte da lista é usada | `tests/unit/services/notify/text/` | 4 |
| UC5 | O contexto traz só dados do espaço do casal, sem valor em dinheiro, sem nota e sem motivo de humor | `tests/integration/services/notify/text/` | 5 |
| UC6 | As instruções mudam com o tom; humor difícil pedido em brincalhão sai como carinhoso | `tests/unit/services/notify/text/` | 6, 11 |
| UC7 | A resposta do Gemini e a do Claude viram a mesma forma; resposta inválida ou fora do prazo vira "sem linha", sem erro para quem chamou | `tests/unit/services/notify/text/` | 7 |
| UC8 | O lote da manhã faz uma chamada por pessoa e guarda a linha aprovada em cada aviso; rodar duas vezes não gasta segunda chamada | `tests/integration/services/notify/text/` | 8 |
| UC9 | Na hora do envio: fatos iguais usam a linha da IA e gravam origem "IA"; fatos diferentes usam o texto fixo e gravam "fixo" | `tests/integration/services/notify/` | 9 |
| UC10 | Compromisso remarcado: a linha velha não sai; o lote pequeno escreve outra. Aviso imediato sem linha pronta sai na hora com o fixo | `tests/integration/services/notify/text/` | 10 |
| UC11 | Três falhas seguidas ou teto do dia atingido: nenhuma chamada nova até o dia seguinte e todos os avisos saem com o fixo; a chave de desligar faz o mesmo | `tests/integration/services/notify/text/` | 12 |
| UC12 | Cada chamada grava fornecedor, tempo, tokens, quantos avisos e quantos descartes, com o motivo | `tests/integration/services/notify/text/` | 13 |

Já existem e precisam continuar passando: os testes da fila e dos tipos essenciais (planos de `fila-de-avisos` e `avisos-essenciais`) e os de `interpret` (`frases-de-teste`).

Só com IA de verdade (comando de avaliação, fora do `npm test`): taxa de descarte por tom, repetição ao longo de sete dias simulados, preço e demora.

## Missões

- [x] Missão 1: Backend — o contrato do tipo de aviso passa a dizer se aceita IA, se o tom é sensível e quais fatos o texto usa — verify: test (UC1)
- [x] Missão 2: Backend — títulos com o fato principal nos tipos que aceitam IA, e três variações do texto fixo de reserva em rodízio — verify: test (UC1, UC2)
- [x] Missão 3: Backend — conferente da segunda linha: descarta número, hora, dia, quantidade por extenso e nome que não estão nos fatos do aviso — verify: test (UC3)
- [x] Missão 4: Backend — filtro de repetição contra as últimas 30 linhas enviadas à pessoa — verify: test (UC4)
- [x] Missão 5: Backend — contexto do dia por pessoa: o que já fez, sequências, nome do humor, o que o parceiro fez e as últimas linhas, sem dinheiro e sem notas — verify: test (UC5)
- [x] Missão 6: Backend — instruções e formato obrigatório de resposta, iguais para os dois fornecedores, com os três tons — verify: test (UC6)
- [x] Missão 7: Backend — chamada de escrita ao lado do `interpret`, pelos mesmos fornecedores, com prazo e contagem de tokens e tempo — verify: test (UC7)
- [x] Missão 8: Backend — lote da manhã: uma chamada por pessoa para os avisos do dia, guardando no aviso a linha aprovada e o resumo dos fatos — verify: test (UC8)
- [x] Missão 9: Backend — na hora do envio, a fila usa a linha da IA só se os fatos continuam os mesmos, e grava a origem — verify: test (UC9)
- [x] Missão 10: Backend — refazer quando algo muda: lotes pequenos para avisos novos ou alterados, e tentativa com prazo curto nos avisos imediatos — verify: test (UC10)
- [x] Missão 11: Backend — tom por pessoa, com a trava do tom sensível — verify: test (UC6)
- [x] Missão 12: Backend — trava de segurança: falhas seguidas, teto diário de chamadas e chave de desligar a IA dos avisos — verify: test (UC11)
- [x] Missão 13: Backend — registro de custo e demora de cada chamada e do motivo de cada descarte — verify: test (UC12)
- [x] Missão 14 (comando pronto e testado com a IA de mentira; o placar com a IA de verdade fica para o roteiro de conferência): Avaliação — comando que escreve avisos de exemplo nos três tons em cada IA e grava o placar em `docs/tasks/texto-por-ia/placar.md` — verify: build
- [x] Missão 15: Backend — ligar o lote das 6h30 e os lotes pequenos ao relógio, um de cada vez e fora da rodada do minuto — verify: test (UC8, UC10)
- [ ] Missão 16 (pendente: precisa de três dias de uso com os dois celulares, com a IA de verdade): Verificação em uso — três dias com os dois celulares, pelo roteiro de "Como saber que ficou pronto" — verify: build

## Como ficou no código (19/12/2026)

O plano foi escrito antes de `catalogo-completo`, `ajustes-de-avisos`, `medir-avisos` e da escolha do Gemini. Onde ele dizia outra coisa, valeu o código de hoje:

- **Contrato no catálogo.** Todo tipo tem `ai` (`null` ou `{ facts, sensitive?, compose?, immediate? }`), em `services/notify/catalog.js`. Aceitam IA: `A.vespera`, `A.1h`, `A.15min`, `A.na-hora`, `A.contagem`, `B.na-hora`, `B.sequencia-em-risco` (só com um hábito) e `E.bloco-fechado`, como o plano pedia, e mais `E.humor` (pedido de `catalogo-completo`: a IA concorda o gênero pelo nome, o motivo entra depois, pelo servidor). `E.direto` já não existe. `A.foi` ficou de fora: tem botões de resposta e a pergunta é o próprio fato. Os tipos de `catalogo-completo` continuam com texto fixo; para ligar um, basta declarar `ai.facts`.
- **Títulos.** Os três de hora marcada passaram a trazer a hora no título ("Dentista às 15h, em 1 hora", "Dentista às 15h: é agora"). Os demais já traziam o fato principal. Título com mais de 45 caracteres não vai para a IA.
- **Três variações** do texto fixo só nos tipos que aceitam IA (`wording.rotate`: uma por dia, nunca a de ontem). Nos tipos de lista, a segunda linha é a própria lista e continua uma só. As variações dos outros tipos de `catalogo-completo` ficam pendentes.
- **Teto de chamadas: 40 por casal por dia** (o plano dizia 80). A cota gratuita do Gemini (`gemini-3.5-flash-lite`, cerca de 350 por dia) é dividida com o robô, que tem prioridade. Como é garantido, em `services/notify/text/guard.js`, antes de cada chamada:
  - `NOTIFY_AI_DAILY_CALLS` (padrão 40) chamadas com o motivo `notify` no `AiUsage` do casal no dia;
  - `NOTIFY_AI_SHARED_STOP` (padrão 250): somando robô e avisos, de todos os casais, no Gemini, no dia; a partir daí os avisos param e as cerca de 100 restantes ficam para o robô;
  - três falhas seguidas param os avisos até o dia seguinte (contagem na memória do processo; o teto continua valendo depois de reiniciar);
  - `NOTIFY_AI_ENABLED=false` desliga tudo; sem a chave do fornecedor, também fica desligado;
  - a escrita não usa o modelo de reserva nem a nova tentativa em 503 do robô: cada tentativa seria mais uma chamada.
- **Quantas chamadas num dia normal:** uma por pessoa às 6h30 (só se ela tem aviso com IA pendente), uma por pessoa ao ligar o servidor entre 6h30 e 22h (só se faltar linha), o lote pequeno a cada 30 minutos das 7h às 21h30 (só quando um aviso das próximas 3 horas ficou sem linha válida: compromisso remarcado, o par marcou o hábito do casal, aviso novo) e uma por humor do par registrado. Conta esperada: de 5 a 15 por dia para o casal.
- **Lote por pessoa, até 20 avisos por chamada.** Opção reprovada pelo conferente ou pela repetição dá lugar à seguinte; nenhuma boa, o aviso fica com o texto fixo e o lote pequeno não pede de novo para os mesmos fatos. Falha da chamada (prazo, 503) deixa tentar de novo no lote seguinte, dentro do teto.
- **Pergunta é sempre recusada** pelo conferente (nenhum tipo com IA tem botão de responder). O exemplo brincalhão do plano, que era pergunta, foi trocado.
- **Últimas linhas:** as 15 mais recentes da IA vão no pedido; o filtro compara com as 30 mais recentes da IA e, por tipo, com as dos últimos 14 dias. Linhas do texto fixo não entram.
- **O que vai para a IA:** nomes das duas pessoas, dia da semana e faixa do dia, contagens de tarefas, nomes dos hábitos do dia, só o nome da emoção de hoje (da pessoa e do par) e as últimas linhas. Nunca valores em dinheiro, a nota ou o motivo do humor (teste em `tests/integration/services/notify/text/context.test.js`).
- **Medição:** cada chamada soma no `AiUsage` com o motivo `notify` (a aba "Uso da IA" mostra "(N dos avisos)" no dia) e grava o detalhe em `NotifyTextRun` (tempo, tokens, avisos, aceitos, descartes por motivo). Cada aviso enviado guarda `bodySource` e `aiReason`.
- **Página Avisos:** o bloco "Como fala" aparece quando a IA dos avisos está ligada (`toneAvailable = guard.isEnabled()`), com exemplos novos que não inventam horário.
- **Relógio:** `texto-dos-avisos` às 6h30, `refazer-textos` a cada 30 minutos das 7h às 21h30, e no boot (`writeTextsIfLate`, sem segurar o boot). Os lotes passam por uma fila única (`oneAtATime`) e nunca pela rodada do minuto.
- **Testes:** a IA de mentira dos avisos é `tests/helpers/fakeNotifyAi.js`; `tests/setupEnv.js` deixa a IA dos avisos desligada em toda a suíte.

## Conferência com a IA de verdade (para quando a cota voltar)

Nenhum teste desta tarefa chamou o Gemini (a cota de 19/12 tinha acabado). Roteiro curto:

1. Placar: `cd calendario-web/backend && npm run eval:notify -- --write`. Gasta **3 chamadas** (um lote de 9 avisos por tom, só no Gemini). Com `--days 3` mede a repetição entre dias e gasta 9. Conferir em `docs/tasks/texto-por-ia/placar.md` a taxa de descarte por tom (acima de um terço, ajustar as instruções ou desligar o tom) e ler as amostras.
2. Na VPS, depois de publicar: confirmar que `NOTIFY_AI_ENABLED` não está `false`. No dia seguinte, depois das 6h30, a aba "Uso da IA" mostra "(N dos avisos)"; esperar de 2 a 3 chamadas da manhã. Testar só com a conta Teste.
3. Com a conta Teste, registrar um humor difícil e conferir no aviso do par: frase concordando o gênero, "Motivo: ..." no fim, tom carinhoso mesmo com brincalhão escolhido. Gasta 1 chamada.
4. Desligar com `NOTIFY_AI_ENABLED=false`, reiniciar e conferir que o próximo aviso sai no horário com o texto fixo e que o bloco "Como fala" some.

Total do roteiro: cerca de 6 chamadas, fora as do uso normal.

## Como saber que ficou pronto

1. Num hábito com lembrete, receber o aviso em três dias seguidos: o título é o mesmo e a segunda linha muda a cada dia, sem começar igual.
2. Pedir ao parceiro para marcar o hábito de casal antes do seu lembrete: a sua segunda linha fala disso. Conferir que ela não traz número, hora nem nome diferente dos que estão no app.
3. Remarcar um compromisso de 15h para 16h uma hora e meia antes: os avisos saem com a hora nova no título e nenhuma linha fala em 15h.
4. Desligar a IA dos avisos pela chave e esperar o próximo: ele chega no horário, com o texto fixo.
5. Abrir `docs/tasks/texto-por-ia/placar.md` e encontrar, por fornecedor e por tom: linhas descartadas pelo conferente, linhas recusadas por repetição, preço por dia e demora do lote.
6. Na lista de avisos enviados do dia, conferir que cada um diz se a segunda linha veio da IA ou do texto fixo.

## Riscos

| Risco | Corte previsto |
|---|---|
| A IA afirma algo falso sem número nem nome, e o conferente não pega | Instruções proíbem; a linha cai quando os fatos mudam; revisão por amostra no placar. Se aparecer em uso, o tipo afetado volta para texto fixo |
| Muitos descartes: a maioria dos avisos sai com o fixo | O placar mostra a taxa por tom; ajustar as instruções em no máximo duas rodadas; o tom com mais de um terço de descarte é desligado |
| Custo acima do teto | Teto diário de chamadas; cortar primeiro os lotes pequenos (fica só o da manhã) e depois os avisos imediatos |
| O lote atrasa a rodada do minuto na VPS de um núcleo | Lotes fora da rodada, um por vez, com prazo de 30 segundos; a rodada nunca espera |
| Tom brincalhão soa mal em momento ruim | Trava de tom sensível; a pessoa troca o tom em Configurações |
| Subir o fato para o título deixa o título longo e cortado no celular | Limite de cerca de 45 caracteres; tipo que não couber fica com texto fixo |
| `frases-de-teste` atrasa e não há fornecedor escolhido | Esta tarefa anda até a Missão 13 com a IA de mentira; a Missão 14 espera as chaves |
| Dados do casal usados para treinar o modelo no plano gratuito | Pergunta 2; se confirmado, o humor não sai do servidor ou troca-se de fornecedor |

## Entrega para as próximas

- **`catalogo-completo`**: o contrato "aceita IA", "tom sensível" e "fatos do aviso" para cada tipo novo declarar. O aviso de humor do parceiro usa a trava do tom sensível.
- **`ajustes-de-avisos`**: os três tons com um exemplo de cada, para a tela mostrar; a leitura do tom em `Settings`; e um sinal de "IA dos avisos ligada", para a tela esconder a escolha de tom quando não fizer diferença.
- **`medir-avisos`**: a origem de cada segunda linha (IA ou fixo) e o motivo do descarte gravados no aviso. Com isso dá para comparar o toque em avisos com IA e com texto fixo.
- **`resumo-no-grupo`**: nada muda; os resumos não passam por IA.
- **Nomes a acrescentar em `costuras.md`**: `services/notify/text`, a chamada de escrita ao lado do `interpret`, os campos novos do `NotificationJob` (linha da IA, resumo dos fatos, motivo do descarte), `npm run eval:notify` e, se o placar pedir, `NOTIFY_AI_PROVIDER`.

## Fora do escopo

- A IA escrever o título, o resumo da manhã, o fechamento ou qualquer lista.
- A IA decidir quando ou se um aviso sai; isso é da fila e do planejador.
- As respostas do robô na conversa, que são frases prontas do código (`cerebro-do-robo`).
- A tela para escolher o tom (`ajustes-de-avisos`).
- Medir se o aviso com IA é mais tocado (`medir-avisos`).
- Apelidos e gênero no texto; a concordância do aviso de humor é a pergunta 1 de `catalogo-completo`.
- Outros fornecedores além de Gemini e Claude Haiku.
- Texto por IA nas mensagens do grupo de WhatsApp.

## Publicação (19/12/2026)

Publicada no main (cc8ef69), deploy ok. Na VPS, `NOTIFY_AI_ENABLED=false` no .env até rodar o roteiro "Conferência com a IA de verdade" (cerca de 6 chamadas) num dia com cota. Depois, trocar para true e reiniciar o serviço.

### Conferência com a IA de verdade (19/12/2026, à tarde)

`npm run eval:notify -- --write`: carinhoso 9/9 (1/10 descartada), brincalhão 9/9 (0 descartadas). A única chamada do tom direto falhou por erro passageiro; repetida sozinha deu 9/9 sem descarte. Os três tons ficam abaixo de um terço de descarte. `NOTIFY_AI_ENABLED=true` na VPS às 14:04, com a cópia do `.env` em `/root/env-backup-*`. Os textos são refeitos de meia em meia hora, das 7h às 21h.

### Primeira manhã com a IA ligada (20/12/2026)

4 lotes da manhã às 6h30 (gemini-3.5-flash-lite, ~0,9 s, 4/4 aceitos); 5 avisos com linha da IA desde 19/12, 2 já entregues. Na noite de 19/12 os lotes deram http-429 (cota gasta pela rodada das frases) e os avisos saíram com o texto fixo, como previsto.
