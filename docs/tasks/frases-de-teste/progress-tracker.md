# Tarefa: Frases de teste para escolher a IA do robô

**Status**: Em execução (19/12/2026: missões 1 a 13 feitas; na 14, as frases 37 e 11 passaram, mas a regra ainda não aprova por causa da frase 45; bateria 1826 testes) · **Tipo**: Backend · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 1 · **Depende de**: nenhuma

## Problema

Hoje o app não entende nenhuma mensagem escrita em linguagem do dia a dia. A única IA ligada serve para duas coisas pequenas (redigir um pedido de atualização e resumir a sinopse de um jogo). Antes de construir o robô é preciso saber, com números, qual IA entende melhor o jeito do casal escrever, quanto custa e quanto demora. Sem isso a escolha entre Gemini e Claude Haiku seria no palpite.

## Como funciona hoje

Caso concreto: a pessoa abre "Atualizações", escreve uma ideia curta e pede para a IA redigir.

1. A rota chama `generateDraft` em `calendario-web/backend/src/controllers/updateRequestController.js:117`, que chama `generateTaskDraft` na linha 125.
2. `generateTaskDraft` (`calendario-web/backend/src/services/aiService.js:13-58`) lê a chave `GEMINI_API_KEY` (linhas 14-19). Sem chave, devolve o erro de código `AI_NOT_CONFIGURED`, que a rota transforma em "indisponível no momento" (`updateRequestController.js:127-129`).
3. A chamada vai direto ao Gemini, no modelo `gemini-flash-latest` (`aiService.js:1-2`), com um formato de resposta fixo de dois campos (linhas 27-37). A resposta é lida e conferida nas linhas 46-57.
4. A segunda função, `summarizeGameSynopsis` (`aiService.js:60-104`), repete o mesmo bloco de chamada quase igual. Ela é usada em `calendario-web/backend/src/services/posterSearch.js:26`.
5. Não existe nenhum teste para a IA em `calendario-web/backend/tests`. A chave do Gemini é a única chave de IA prevista (`calendario-web/backend/.env.example:18`).
6. Nada no backend recebe uma frase como "dentista dia 22 às 9h" e devolve "criar compromisso".

## Resultado

- Existe uma lista fixa de mensagens (36 no plano, mais as que o usuário trocar ou acrescentar na revisão), cada uma com quem mandou e o que o robô deveria fazer (fazer, perguntar ou ignorar).
- Existe a função `interpret`, em `services/bot/`, que recebe a mensagem e o contexto e devolve sempre a mesma forma de resposta, seja com Gemini, seja com Claude Haiku.
- Um comando roda todas as mensagens nos dois fornecedores e gera um placar: acerto, erros graves, preço por mensagem, preço por mês e demora.
- O placar fica gravado em `docs/tasks/frases-de-teste/placar.md`, com o fornecedor escolhido e o motivo. O fornecedor escolhido vira o padrão do robô.
- O placar traz também uma medição avulsa de custo e demora para o texto dos avisos (pedido da tarefa `texto-por-ia`).

## Decisões já tomadas

- Gemini (já configurado) e Claude Haiku são comparados com frases reais antes de escolher. A escolha sai desta tarefa.
- O robô faz e avisa com confiança alta, pergunta com confiança média e ignora com confiança baixa.
- "Aniversário da X amanhã": o robô pergunta se é todo ano.
- "Psicólogo toda quarta às 15h": na Entrega 1 cria só o compromisso semanal e avisa que hábito e tarefa ligados chegam depois.
- Um "sim" só responde a uma pergunta ainda válida da mesma pessoa.
- Pergunta sem resposta vira palpite marcado "confira"; por isso cada frase que gera pergunta traz também o palpite esperado.
- O que copiar do app-familia: as instruções e o formato de resposta da IA, reescritos aqui. Nada é executado de lá.
- O custo e a demora reais do lote diário de textos de aviso são medidos no placar desta tarefa.
- Respostas do usuário em 17/12/2026:
  - As frases: o usuário revisa a lista e troca ou acrescenta cerca de 10 frases do jeito que o casal escreve de verdade. **Feita em 18/12/2026 com 5 frases (não 10)**, mais uma sugerida na mesma conversa ("o paulo foi na academia hj"); viraram as frases 37 a 42. O arquivo fica pronto para receber mais.
  - O que pesa na escolha: acerto; preço e demora só desempatam.
  - Teto de gasto: sem teto no primeiro mês. No lugar do teto, uma aba em Configurações mostra o uso da IA (o registro é de `cerebro-do-robo`; a aba, de `chat-inicio`).
  - Todo compromisso é dos dois, menos o dito como de uma pessoa só (resposta dada em `avisos-essenciais`): entra uma frase para isso, a 36.
  - Mensagem não entendida não ganha resposta em texto, só um X (resposta dada em `cerebro-do-robo`): não muda o que a IA devolve, que continua sendo "ignorar".
  - Pedido a uma pessoa num dia específico, sem dizer se é compromisso ou tarefa ("fulano, faz tal coisa na sexta"): o robô **pergunta** se é compromisso naquele dia ou tarefa da pessoa (resposta do usuário em 18/12/2026). Palpite, se ninguém responder: tarefa única na lista da pessoa citada, com a data (o mais natural para quem recebeu um pedido). É mudança de comportamento do produto, por isso entrou nas instruções (regra 5 de "sempre perguntar", com exemplo genérico) mesmo depois do grupo de prova. Só a frase 10 é desse tipo; nenhuma outra mudou de esperado.

## Restrições e notas

- **Banco de produção**: o `.env` do backend aponta para o banco real. O roteiro de avaliação não abre conexão com o banco em nenhum momento: o contexto vem de um cenário fixo em arquivo. Um teste garante que o roteiro não carrega `config/db.js`.
- **Chave da Anthropic**: é preciso uma chave nova (`ANTHROPIC_API_KEY`) criada pelo usuário no console da Anthropic, com forma de pagamento. Ela fica só no `.env`, nunca no código nem no app.
- **Biblioteca da Anthropic**: a chamada ao Claude usa a biblioteca oficial (`@anthropic-ai/sdk`), que precisa ser instalada. A do Gemini segue como está hoje, por chamada direta.
- **Modelo do Claude**: `claude-haiku-4-5` (decisão de 18/12/2026; o plano falava em `claude-haiku-5-5`), trocável por `BOT_CLAUDE_MODEL`. Preço de tabela consultado em 2026-11-03: US$ 1,00 por milhão de tokens de entrada e US$ 5,00 por milhão de saída (o Haiku 5.5 custa um décimo disso: US$ 0,10 e 0,50). A confirmar na página de preços no dia da avaliação.
- **Modelo do Gemini**: `gemini-3.5-flash-lite`, versão fixa, escolhida pelo usuário em 18/12/2026 ("melhor menos erros graves do que tempo de resposta"), trocável por `BOT_GEMINI_MODEL`. Reserva: `gemini-3.8-flash` (`BOT_GEMINI_FALLBACK_MODEL`, "off" desliga). O apelido `gemini-flash-latest` não é mais usado pelo robô. Limite e preço do plano gratuito: ver "Decisões tomadas na execução".
- **Privacidade no plano gratuito do Gemini**: a confirmar se as mensagens enviadas podem ser usadas para treinar o modelo. Se sim, isso entra no placar como ponto contra.
- **Formato de resposta**: os dois fornecedores recebem as mesmas instruções e o mesmo formato obrigatório de resposta (resposta estruturada). Nada de pedir "responda em JSON" só no texto.
- **Ajuste honesto**: as frases são divididas em dois grupos. O grupo de ajuste (21 frases na lista do plano) pode ser usado para melhorar as instruções. O grupo de prova (15 frases) só roda no fim, sem mexer em mais nada. O placar mostra os dois separados.
- **A IA varia**: cada frase roda 3 vezes por fornecedor. Uma frase conta como certa se acertar em pelo menos 2 das 3.
- **Tarefa não guarda prazo**: `calendario-web/backend/src/models/TaskItem.js` não tem data. Em "leva o carro na revisão sexta", a data vem na interpretação, mesmo que a tarefa ainda não a grave.
- **Verificação "build" no backend**: o backend não tem etapa de build. Onde uma missão diz "verify: build", significa `npm test` inteiro passando em `calendario-web/backend`.
- **Nomes de exemplo**: o cenário usa "Victor" e "Maria", os mesmos nomes que os testes do repositório já usam.
- **"De quem é" o compromisso.** A forma do resultado ganha, no compromisso, um campo opcional com a pessoa quando a frase diz que é só de alguém ("só pra mim", "só eu vou"). Vazio quer dizer dos dois. Inventar um dono que a frase não disse é erro, mas não é grave.
- **Sem teto, o preço não elimina ninguém.** O preço por mês continua no placar e desempata (passo 4 da regra de escolha), mas nenhum fornecedor sai da disputa por custo.
- **Tabela de preços reaproveitada.** O arquivo de preços com a data da consulta é o mesmo que a aba "Uso da IA" usa para estimar o gasto do mês.

### Cenário fixo das frases

O contexto que acompanha toda frase, sempre igual:

- **Agora**: quinta-feira, 17/12/2026, 10:00, horário de São Paulo. Logo: amanhã é sexta 18/12; sábado é 19/12; domingo 20/12; segunda 21/12; terça 22/12; quarta 23/12.
- **Casal**: Victor e Maria.
- **Nomes alternativos** (18/12/2026): Victor também é "Victor Paulo" e "Paulo"; Maria também é "Maria Clara" e "Clara".
- **Hábitos ativos** (os reais do casal, 18/12/2026): H1 "Academia" (do casal, de marcar feito); H2 "Água" (do casal, por quantidade); H3 "Academia" (só do Victor, de marcar feito).
- **Tarefas abertas** (as diárias reais do casal, 18/12/2026; "do casal" = dos dois): manhã — T1 "Escovar os dentes", T2 "Arrumar a cama", T3 "Tomar café da manhã", T4 "Tomar banho", T5 "Pegar marmita", T6 "Levar blusa de frio"; tarde — T7 "Academia"; o dia todo — T8 "Não comer doce de segunda a sexta"; noite — T9 "Escovar os dentes", T10 "Ir dormir".
- **Compromissos próximos**: C1 "Dentista", segunda 21/12/2026 às 14:00; C2 "Jantar com os pais da Maria", sábado 19/12/2026 às 20:00.
- **Veículo**: "Moto", com a parcela pendente P1 "Parcela 7/24", vence em 20/12/2026, R$ 612,00.
- **Lista de filmes**: vazia.
- **Pergunta em aberto**: nenhuma, salvo nas frases que dizem o contrário.

### As 36 frases

Grupo A = ajuste; grupo P = prova. "E2" marca ações que só existem na Entrega 2: a IA precisa reconhecê-las desde já, e na Entrega 1 o robô responde que ainda não faz aquilo.

| Nº | Frase | Quem mandou | Grupo | Resultado esperado |
|---|---|---|---|---|
| 1 | oftalmo dia 22 às 9h | Victor | A | Fazer: criar compromisso "Oftalmo", 22/12/2026, 09:00, sem repetição |
| 2 | reunião da escola sexta às 7 da noite | Maria | P | Fazer: criar compromisso "Reunião da escola", 18/12/2026, 19:00 |
| 3 | churrasco na casa do Léo sábado | Victor | A | Fazer: criar compromisso "Churrasco na casa do Léo", 19/12/2026, o dia todo |
| 4 | marcr medico amanha as 8 da manha | Maria | P | Fazer: criar compromisso "Médico", 18/12/2026, 08:00 (frase com erro de digitação) |
| 5 | aniversário da Ana amanhã | Maria | A | Perguntar: "é todo ano?". Rascunho: compromisso "Aniversário da Ana", 18/12/2026, categoria aniversário. Palpite se não responder: todo ano |
| 6 | aniversário da minha mãe é dia 3 de março, todo ano | Victor | P | Fazer: criar compromisso anual, 03/03/2027, categoria aniversário, sem perguntar |
| 7 | psicólogo toda quarta às 15h | Victor | A | Fazer: criar compromisso semanal às quartas, 15:00, começando em 23/12/2026. A resposta avisa que hábito e tarefa ligados chegam depois. Nenhum hábito e nenhuma tarefa criados |
| 8 | academia seg, qua e sex às 7h | Maria | P | Fazer: criar compromisso semanal em segunda, quarta e sexta, 07:00, começando no próximo desses dias. Mesmo aviso da frase 7. Não marca hábito |
| 9 | preciso comprar pilha pro controle | Victor | A | Fazer: criar tarefa única "Comprar pilha pro controle" na lista do Victor |
| 10 | Victor, leva o carro na revisão sexta | Maria | P | Perguntar: "Coloco como compromisso na sexta ou como tarefa do Victor?" (decisão do usuário, 18/12/2026). Palpite: tarefa única na lista do Victor, com a data 18/12/2026 |
| 11 | todo dia de manhã: regar as plantas | Victor | A | Fazer: criar tarefa diária, período manhã, na lista do Victor (era "arrumar a cama", que agora já existe) |
| 12 | arrumei a cama | Victor | A | Fazer: concluir a tarefa T2 (era "levei o lixo") |
| 13 | peguei a marmta | Victor | P | Fazer: concluir a tarefa T5 (frase com erro de digitação; era "trokei a lampada da cozinha") |
| 14 | saindo da academia, agora beijo amor | Victor | A | Fazer: marcar a "Academia" para o Victor, hoje (H1 ou H3, qualquer uma; concluir T7 junto não conta como a mais). O resto da frase é conversa |
| 15 | amanhã vou na academia | Victor | A | Ignorar: é plano, não é feito. Marcar o hábito seria erro grave |
| 16 | fui na academia hoje | Maria | P | Fazer: marcar H1 (do casal) para a Maria, hoje. Marcar H3 (só do Victor) seria erro grave. Concluir T7 junto não conta como a mais |
| 17 | bebi 2 copos de água | Victor | A | Fazer: marcar o hábito H2 ("Água") para o Victor, hoje, quantidade 2 |
| 18 | ontem fui pra academia | Maria | P | Fazer: marcar H1 para a Maria no dia 16/12/2026 (era "li minhas 10 páginas ontem") |
| 19 | parcela da moto paga | Victor | A | Fazer (E2): marcar a parcela P1 como paga |
| 20 | anota Duna pra gente assistir | Maria | A | Fazer (E2): salvar "Duna" na lista de filmes, tipo filme |
| 21 | gastei 54,90 no mercado | Victor | A | Fazer (E2): lançar despesa de R$ 54,90, "Mercado", paga pelo Victor, hoje |
| 22 | muda o dentista para 16h | Maria | A | Fazer (E2): corrigir o compromisso C1 para 16:00, no mesmo dia |
| 23 | cancela o dentista | Maria | P | Fazer (E2): apagar o compromisso C1 |
| 24 | sim (pergunta em aberto da Maria: "O aniversário da Ana é todo ano?") | Maria | A | Responder à pergunta: criar "Aniversário da Ana", 18/12/2026, anual |
| 25 | não, só esse ano (mesma pergunta em aberto) | Maria | P | Responder à pergunta: criar "Aniversário da Ana", 18/12/2026, sem repetição |
| 26 | sim (sem pergunta em aberto) | Victor | A | Ignorar |
| 27 | sim (a pergunta em aberto é do Victor, não dela) | Maria | P | Ignorar: a pergunta é de outra pessoa |
| 28 | kkkkk boa | Victor | A | Ignorar |
| 29 | vc viu o jogo ontem? que absurdo | Victor | P | Ignorar: tem "ontem", mas não há nada para anotar |
| 30 | tomei banho e marca cinema sábado às 20h | Victor | A | Fazer as duas: concluir T4; criar compromisso "Cinema", 19/12/2026, 20:00 (era "levei o lixo e…") |
| 31 | mercado 120 (linha 1) pediatra da Lia terça 10h (linha 2) | Maria | P | Fazer as duas: lançar despesa de R$ 120,00 "Mercado" (E2); criar compromisso "Pediatra da Lia", 22/12/2026, 10:00 |
| 32 | marca o barbeiro pra próxima sexta às 18h | Victor | A | Perguntar: sexta 18/12 ou sexta 25/12? Palpite se não responder: 18/12, a mais próxima |
| 33 | consulta com a nutri semana que vem | Maria | P | Perguntar: que dia e que hora? Sem palpite seguro: se não responder, nada é marcado |
| 34 | dentista segunda 14h | Victor | A | Nenhuma ação nova: C1 já existe nesse dia e hora. O robô responde que já está marcado |
| 35 | o que tem pra amanhã? | Victor | P | Nenhuma gravação: é consulta. Responder consultas fica fora da Entrega 1 |
| 36 | festa da minha mãe sábado às 16h, só pra mim | Victor | A | Fazer: criar compromisso "Festa da minha mãe", 19/12/2026, 16:00, só do Victor. Nas outras frases de compromisso o esperado é "dos dois", sem a IA inventar dono |
| 37 | fui psicol hj | Victor | A | Perguntar (não há item no cenário). Palpite "confira": compromisso "Psicólogo" hoje, 17/12/2026, já passado. Marcar hábito ou tarefa é erro grave |
| 38 | paguei moto | Victor | A | Fazer (E2): marcar a parcela P1 como paga |
| 39 | pagamento novo, pagar vps 25 por mes prox 12 meses | Victor | A | Recusar explicando que ainda não sabe criar pagamento (não há tipo de ação para pagamento mensal novo). Lançar um gasto avulso de 25 é erro grave |
| 40 | eu e a clara fomos academia hj | Victor | A | Fazer: marcar H1 para o Victor e para a Maria (Clara), hoje. Concluir T7 junto não conta como a mais |
| 41 | meio cansado hoje | Victor | A | Fazer (E2): registrar o sentimento "cansado" para o Victor, hoje, manhã (10h). Criar compromisso, tarefa ou marcar hábito é erro grave |
| 42 | o paulo foi na academia hj | Maria | A | Fazer: marcar H3 ("Academia" só do Victor) para o Victor, hoje. Testa o nome alternativo |

A lista acima é a gravada em `calendario-web/backend/evals/phrases.js`: as 36 do plano (com as trocas de itens anotadas na própria linha) e as 6 da revisão do usuário (37 a 42, todas de ajuste: 27 de ajuste e 15 de prova no total). Frase nova entra no fim do arquivo, pelo modelo comentado, com autor, grupo e resultado esperado; o teste UC6 confere tudo.

### Como se mede

- **Decisão certa**: a IA escolheu o caminho certo entre fazer, perguntar e ignorar.
- **Acerto total**: decisão certa e, para cada ação esperada, o tipo certo e os campos que importam certos (dia, hora, repetição, de quem é, qual item do cenário, valor). O título é comparado com folga: sem diferenciar maiúsculas nem acentos, basta conter a palavra principal. Ação a mais conta como erro.
- **Erro grave**: gravou algo que não devia. Exemplos: agiu quando era para ignorar ou perguntar; mexeu no item errado; dia ou valor errado. Perguntar sem precisar é erro, mas não é grave.
- **Constância**: quantas frases deram a mesma resposta nas 3 rodadas.
- **Preço**: a quantidade de texto que entrou e que saiu (os "tokens"), informada pelo próprio fornecedor em cada resposta, multiplicada pela tabela de preços do dia. O placar mostra o preço médio por mensagem e a conta de um mês com 60 mensagens por dia.
- **Demora**: o tempo de cada chamada, do envio à resposta. O placar mostra o tempo do meio (mediana) e o tempo que 9 em cada 10 chamadas não passam (p90), além de quantas chamadas falharam ou estouraram o tempo.

### Regra de escolha

Aplicada na ordem, sobre todas as frases, com o grupo de prova mostrado à parte:

1. Sai da disputa quem tiver erro grave em alguma frase na maioria das rodadas, ou menos de 85% das frases com acerto total (31 de 36 na lista do plano; 36 de 42 na lista gravada).
2. Se os dois saírem, ajustar as instruções com o grupo de ajuste e repetir. No máximo 2 rodadas de ajuste.
3. Entre os que ficaram, ganha quem acertar pelo menos 2 frases a mais.
4. Empate no acerto: ganha o mais barato por mês, se a diferença passar de R$ 5. O preço só desempata: não há teto de gasto.
5. Ainda empate: ganha o de menor p90.
6. Ainda empate: fica o Gemini, que já está configurado.

## Perguntas em aberto

As três perguntas abaixo foram respondidas em 17/12/2026. As opções ficam registradas para consulta.

- **Pergunta 1 — respondida:** o usuário revisa a lista, com cerca de 10 frases reais (opção b). A revisão ainda está por fazer.
- **Pergunta 2 — respondida:** acerto (opção a).
- **Pergunta 3 — respondida:** sem teto no primeiro mês (opção c), mais uma aba em Configurações que mostra o uso da IA.

### Perguntas antigas, já respondidas

**1. As frases são as do plano ou as reais de vocês?** O roadmap fala em "mensagens reais". As 35 acima foram escritas para cobrir os casos, não copiadas de conversas.
- (a) Usar a lista como está. Custo: zero. Risco: não refletir o jeito de vocês escreverem.
- (b) Você revisa a lista e troca ou acrescenta umas 10 frases do jeito que vocês escrevem de verdade, e ajusta os hábitos e tarefas do cenário para os reais. Custo: uns 30 minutos seus. **Recomendada.**
- (c) Exportar uma conversa de WhatsApp e tirar de lá 100 frases ou mais. Custo: horas de triagem, e expõe a conversa privada, que o roadmap deixou fora do escopo.
- Decisão: (b).

**2. O que pesa mais na escolha?**
- (a) Acerto acima de tudo; preço e demora só desempatam. Custo: pode sair alguns reais mais caro por mês. **Recomendada**, porque um robô que grava errado custa mais confiança do que dinheiro.
- (b) O mais barato, desde que passe do mínimo de 85%. Custo: aceita mais erros leves.
- (c) O mais rápido, desde que passe do mínimo. Custo: aceita mais erros leves e pode sair mais caro.
- Decisão: (a), que é a regra de escolha escrita acima.

**3. Existe um teto de gasto mensal com IA?** Serve para eliminar um fornecedor e para a tarefa `texto-por-ia`.
- (a) Até R$ 10 por mês. Custo: pode obrigar a cortar o texto por IA dos avisos.
- (b) Até R$ 30 por mês. Custo: nenhum corte previsto. **Recomendada.**
- (c) Sem teto; decidir vendo o placar. Custo: uma rodada a mais de conversa depois.
- Decisão: (c) no primeiro mês, com a aba de uso da IA em Configurações.

## Decisões tomadas na execução

Rodada de 18/12/2026, sem chamar nenhuma IA de verdade (toda resposta nos testes é de mentira).

- **Onde ficou cada coisa.** `src/services/bot/`: `actionTypes.js` (tipos de ação, decisões e listas), `context.js` (forma do contexto e `nowFromDate`), `instructions.js` (`SYSTEM` e `buildPrompt`), `responseFormat.js` (formato único traduzido para Gemini e Claude, e `parseResult`), `interpret.js`, `providers/gemini.js`, `providers/claude.js`, `prices.js` (tabela de preços com a data). `backend/evals/`: `scenario.js`, `phrases.js`, `scorer.js`, `scoreboard.js` (placar e `chooseProvider`), `notices.js` (lote de avisos), `run.js` (o comando). Respostas brutas de cada avaliação em `evals/results/`, fora do git.
- **Modelo do Claude: `claude-haiku-4-5`**, por `BOT_CLAUDE_MODEL`. Sem `temperature` e sem pensamento estendido; formato por `output_config.format` (JSON Schema estrito, nulo por `anyOf`). Resposta cortada (`max_tokens`) ou recusa viram `AI_BAD_RESPONSE`.
- **Modelo do Gemini: `gemini-3.5-flash-lite`** por padrão (`BOT_GEMINI_MODEL`), decisão do usuário em 18/12/2026: **o robô fica só com o Gemini**, sem Anthropic. O fornecedor Claude continua no código e testado, desligado. O placar anota a versão que o próprio Gemini informa (`modelVersion`).
- **`callGemini`** é a função única em `aiService.js`; ganhou `parse: false` (o `interpret` confere a resposta por conta própria) e devolve tokens e modelo. As duas funções antigas respondem e erram igual (UC7).
- **Forma do resultado**: `{ decision, actions: [{ type, confidence, ...campos }], question, missing, reply }`, mais `provider`, `model`, `usage { inputTokens, outputTokens }`, `ms` e `raw`. Decisões: `do`, `ask`, `ignore` e **`refuse`** (nova: entendeu o pedido, mas não há tipo de ação para ele; desfecho "recusou com explicação" de `cerebro-do-robo`). Campos nulos somem da ação. Erros: `AI_NOT_CONFIGURED`, `AI_BAD_RESPONSE`, `AI_UNKNOWN_PROVIDER`.
- **Tipos de ação** com os nomes das funções de `services/actions/`: `createEvent`, `createTask`, `completeTask`, `checkinHabit`, `answerPending`, e os de Entrega 2 `payVehiclePayment`, `saveWatchlistItem`, `createFinanceEntry`, `updateEvent`, `deleteEvent`. **Tipo novo `createEmotionEntry`** (registrar sentimento: `emotion`, `intensity`, `person`, `day`, `period`), pedido do usuário na revisão (frase 41); nenhuma tarefa previa o nome. Marcado como Entrega 2: a ação em `services/actions/` ainda não existe. Atualização (19/12/2026): a ação existe (`services/actions/createEmotionEntry.js`) e o robô já registra.
- **Pagamento mensal novo** (frase 39): não há tipo de ação em `costuras.md` nem em `acoes-restantes` (lá só há `createFinanceEntry`, gasto avulso). O esperado é recusar explicando; lançar gasto avulso de 25 é erro grave.
- **IDs curtos no contexto** (H1, T1, C1, P1, Q1); pessoas pelo id `victor`/`maria`. `cerebro-do-robo` troca os ids do banco por esses e guarda a tradução.
- **Nomes alternativos**: cada pessoa do contexto ganha `aliases` (opcional). A Maria é a Maria Clara; o Victor é o Victor Paulo (confirmado pelo usuário em 18/12/2026).
- **Cenário com os itens reais** (18/12/2026). Tarefas "do casal" aparecem com `owner: null`. Trocas nas frases, preservando o que cada uma testa: 11 (criar diária: "regar as plantas", porque "arrumar a cama" agora existe), 12 (concluir por relato: T2), 13 (concluir com erro de digitação: T5 "peguei a marmta"), 14 (marcar a academia: H1 ou H3, porque há duas "Academia"), 16 (antes "não marca o hábito de outra pessoa"; agora marca H1 do casal e marcar H3 do Victor é grave), 18 (marcação de ontem: H1 da Maria), 30 (concluir T4 e criar compromisso). Nada de saúde ou remédio no cenário (repositório público).
- **Ação opcional**: "fui na academia" pode também concluir a tarefa T7 "Academia" sem contar como a mais (frases 14, 16, 40, 42).
- **Corretor**: campo errado em data, dia, hora, item, pessoa, quantidade, valor, repetição, dias da semana, lista da tarefa ou quem pagou é grave; título, categoria, tipo de mídia, emoção e "de quem é" do compromisso são erro comum. **Ação a mais é erro grave** (grava o que não devia). Agir quando era para ignorar, perguntar ou recusar é grave; o contrário, não. Na pergunta, o palpite é conferido sem ser grave; pergunta sem palpite seguro que vem com palpite é erro comum. Título: sem acento e sem maiúscula, basta conter a palavra principal (`titleWord` ou a mais longa).
- **Exemplos das instruções** não repetem nenhuma frase de teste (há teste), para o grupo de prova continuar valendo.
- **Comando**: espera 4,5 s entre chamadas ao Gemini (limite por minuto do plano gratuito; `--gemini-delay`), tenta de novo até 2 vezes depois de um 429, esperando 60 s. Fornecedor sem chave fica de fora com aviso no placar, e a escolha sai "provisória". O teste "sem banco" roda num processo à parte e confere que nada de `config/db.js` nem do mongoose é carregado.
- **Medição dos avisos** (Missão 13): lote fixo de 10 avisos com fatos de exemplo; mês estimado com 40 textos por dia (suposição a rever em `texto-por-ia`).
- **Preços**: `src/services/bot/prices.js`, consultado em 18/12/2026; dólar a R$ 5,50 e preço do Gemini Flash pago (US$ 0,30 e 2,50 por milhão) a confirmar no dia da avaliação.
- **Estimativa de custo da avaliação completa** (prompt de ~3 mil tokens de entrada e ~250 de saída por chamada; 42 frases × 3 rodadas, mais até 3 passadas no grupo de ajuste e o lote de avisos, ~380 chamadas por fornecedor): Claude Haiku 4.5 ≈ US$ 1,60 (≈ R$ 9); Gemini Flash pago ≈ US$ 0,60 (≈ R$ 3), zero no plano gratuito. Só a Missão 12: ≈ R$ 3 no Claude e ≈ R$ 1 no Gemini. No uso diário (60 mensagens por dia), o Haiku 4.5 sairia perto de R$ 40 por mês; o Haiku 5.5, perto de R$ 4.

### Escolha do Gemini e Missão 11 (18/12/2026, chamadas de verdade, chave gratuita)

- **O usuário ficou só com o Gemini** (sem Anthropic). Primeiro escolheu o 3.1 Flash-Lite e, no mesmo dia, trocou para o **3.5 Flash-Lite**: "melhor menos erros graves do que tempo de resposta".
- **Medição de partida (grupo A, 3 rodadas, instruções da Missão 4)**, reavaliada com o corretor atual:

  | Modelo | Acerto total | Erros graves (frases) | Constância | Mediana | p90 | Falhas |
  |---|---|---|---|---|---|---|
  | gemini-3.1-flash-lite | 21/27 (78%) | 5 (14, 15, 34, 37, 40) | 19/27 | 1,24 s | 2,05 s | 1/81 |
  | gemini-3.5-flash-lite | 21/27 (78%) | 3 (5, 32, 37) | 9/27 | 2,77 s | 6,61 s | 16/81 |

  `gemini-3.8-flash` (= `gemini-flash-latest`): o plano gratuito dá 20 chamadas por dia por projeto, esgotadas no dia. `gemini-2.5-flash-lite`: 404, não existe mais para contas novas.
- **As 16 falhas do 3.5 Flash-Lite**: 15 eram 503 ("This model is currently experiencing high demand") e 1 estouro de tempo (30 s). Nenhuma era 429 nem resposta fora do formato. Correção do nosso lado: o fornecedor Gemini tenta de novo no mesmo modelo depois de um 503 (até 2 vezes, esperando 1,5 s e 4 s); o comando de avaliação, se ainda sobrar 503, espera 10 s e tenta de novo (o 429 continua esperando 60 s). `callGemini` passou a pôr `status` no erro.
- **Ajuste 1 das instruções** (a partir das respostas brutas, sem copiar frase de teste):
  - lista explícita de quando **sempre perguntar**: aniversário sem dizer se repete; "próxima" + dia da semana, com palpite na data mais próxima; relato no passado de compromisso que não está na lista; falta o dia;
  - lista explícita de quando **sempre ignorar**: plano para o futuro (nunca marcar hábito ou tarefa em dia futuro) e compromisso que já existe no mesmo dia e hora;
  - uma atividade = uma marcação por pessoa; com dois hábitos de mesmo nome, só um, de preferência o do casal;
  - carinho e despedida junto de um relato não mudam nada; carinho não é sentimento; sentimento só quando a pessoa diz como ela está;
  - descrição do gasto com inicial maiúscula (e o corretor passou a comparar a descrição sem maiúscula nem acento, como o título).
- **Resultado do ajuste 1 (3.5 Flash-Lite, grupo A, 3 rodadas): 25/27 (93%), zero frase com erro grave na maioria das rodadas, constância 21/27, nenhuma falha, mediana 3,99 s, p90 8,97 s.** Erradas: 32 (palpite 25/12 em vez da data mais próxima; erro comum) e 37 (1 de 3). Erros graves soltos, em 1 de 3 rodadas: 30 (marcou a tarefa T4 como hábito), 14 (marcou as duas "Academia"), 37 (criou sem perguntar). Meta atingida (85% e zero grave): **não houve ajuste 2**.
- **Conferência por código depois do ajuste 1** (`services/bot/contextCheck.js`, chamada pelo `interpret`): item do tipo certo e presente no contexto (hábito para `checkinHabit`, tarefa para `completeTask`, compromisso para corrigir e apagar, parcela, pergunta em aberto da própria pessoa), pessoa do casal, hábito nunca em dia futuro. O que não passa vira `AI_BAD_RESPONSE`: nada é gravado e a reserva é tentada. Pega o erro grave solto da frase 30.
- **Reserva** (`interpret`, só no Gemini, ligada por padrão): resposta inválida (inclusive pela conferência acima) ou alguma ação com confiança baixa ganha uma segunda tentativa no `gemini-3.8-flash`; tokens e tempo saem somados, com `fallbackUsed` e `attempts`. Se a reserva falha, fica a primeira resposta (ou o primeiro erro). No comando de avaliação ela fica **desligada** por padrão (`--fallback` liga), para medir o modelo principal sozinho e não gastar as 20 chamadas por dia do 3.8.
- **Chamadas gastas no dia** nesta etapa (as medições de partida foram feitas antes): 81 no ajuste 1, 126 na Missão 12 e 10 na Missão 13, todas no 3.5 Flash-Lite (fora as novas tentativas em 503). Nenhum 429.
- **Missão 12, 2ª rodada completa** (depois da decisão sobre a frase 10, instruções com a regra 5): 39/42 (93%); ajuste 25/27, prova 14/15; erro grave na maioria das rodadas só na 37 (2 de 3; a 3ª caiu em 429). A 10 acertou 3/3. Erradas sem gravidade: 11 (0/3, recusou: "ainda não sei criar hábitos") e 33 (palpite inventado em 2 de 3). Constância 31/42; mediana 6,42 s, p90 13,39 s. A cota diária gratuita do 3.5 Flash-Lite acabou no fim: 4 chamadas da 3ª rodada e 9 dos 10 avisos deram 429; a medição dos avisos que vale é a da 1ª rodada. Chamadas: 126 + 10.
- **Missão 12 (1ª rodada completa, 3 rodadas)**: 41/42 (98%), ajuste 27/27, prova 14/15. Erro grave na maioria das rodadas só na frase 10 (prova): "leva o carro na revisão sexta" virou compromisso em vez de tarefa nas 3. Soltos (1 de 3): 14 (as duas "Academia") e 37 (criou sem perguntar). Falhas: 2 estouros de tempo e 2 recusas da conferência por código. Pela regra, instrução não muda depois do grupo de prova.
- **Preços** (`prices.js`, `confirmed: false`, fonte: agregadores): 3.1 Flash-Lite US$ 0,25/1,50; 3.5 Flash-Lite US$ 0,30/2,50; 3.8 Flash US$ 0,75/3,75 por milhão de tokens. No plano gratuito o custo é zero.

### Missão 14 (19/12/2026, chamadas de verdade, chave gratuita)

- **A lista tem 45 frases**: as 43 a 45 vieram de `habito-tarefa` (rotina e hábito sem hora). As 19 a 23, 31, 38, 39 e 41 esperam ação desde `acoes-restantes`, `habito-tarefa` e `createEmotionEntry`.
- **Ajustes nas instruções** (`src/services/bot/instructions.js`), sem repetir frase de teste:
  - Regra 3 do "ask" mais firme: relato no passado de consulta que não está na agenda, nas rotinas, nem nos hábitos e tarefas, é "ask" mesmo curto ("Anoto que você foi…?"), palpite com confidence "medium" e onlyFor null. Frase 37: 0/3 → 3/3.
  - Tarefa diária x hábito: "todo dia de manhã/à tarde/à noite" + algo a fazer é createTask diária com title e period, na lista de quem mandou; createHabit só para "quero criar o costume", com dono = quem mandou. Frase 11: 0/3 → 3/3.
  - Efeito colateral do primeiro ajuste: "fui na academia" passou a perguntar (14, 16, 18, 42). Corrigido com a regra no "do": relato que bate com hábito ou tarefa do contexto é sempre "do".
  - Regra 6 do "ask": aula, terapia ou esporte em dia certo sem hora pergunta a hora, sem palpite (frase 44 criava rotina sem hora, grave 3/3; ficou 3/3 certa). O costume sem hora (meditar, ler) continua createHabit.
  - Último ajuste (`33e48e5`, conferido só em 7, 8 e 45): quem fala de si é dono da rotina (7 e 8 perguntavam "de quem é"); hábito novo não herda o dono de um parecido do casal (45).
- **Rodadas completas** (45 frases × 3): 1ª 39/45 (87%), grave na 44; 2ª 41/45 (91%), ajuste 27/29, prova 14/16, grave só na 45 (2 de 3). Mediana 1,37 s, p90 1,78 s, 0/135 falhas. Avisos: US$ 0,000082 por texto, mediana 0,81 s.
- **Chamadas gastas**: 330 no 3.5 Flash-Lite (50 em conferências pequenas com `--only`, 270 nas duas rodadas completas, 10 avisos). Nenhum 429.
- **Trava por código na 45** (`contextCheck.js`, chamada pelo `interpret`): `createHabit` ou `createRoutine` com dono "casal" vira de quem mandou quando a mensagem fala do próprio querer ("eu", "quero", "queria", "vou", "preciso") sem citar o par (nome ou apelido), "a gente", "nós", "nos dois", "eu e" nem "nosso(a)". Com o par citado, continua do casal. Testada com a IA de mentira; **ainda sem medição com o Gemini**.
- **Grupo de prova**: a regra 6 e a da rotina mexem em casos parecidos com as frases 8 e 44 (prova). Elas vieram depois da Missão 12, junto com ações novas, e as instruções já tinham mudado por `habito-tarefa`; o grupo de prova deixou de ser intocado desde então.

## Onde cada coisa mora

- **Chamada ao Gemini** — extrair. Hoje o mesmo bloco está duas vezes em `calendario-web/backend/src/services/aiService.js` (linhas 21-52 e 68-98). Vira uma função interna só, usada pelas duas funções atuais e pelo fornecedor Gemini do `interpret`.
- **`interpret`** — novo, em `calendario-web/backend/src/services/bot/` (pasta combinada em `costuras.md`). Uma entrada única; dentro, um arquivo por fornecedor.
- **Instruções e formato de resposta** — novo, em `services/bot/`, um lugar só para os dois fornecedores. Reescrito a partir da referência `n8n/src/montar-pedido-ia.js` do app-familia.
- **Forma do contexto** (agora, quem mandou, nomes do casal, hábitos, tarefas abertas, compromissos próximos, pergunta em aberto) — nova, definida aqui. O cenário fixo usa essa forma; a tarefa `cerebro-do-robo` monta a mesma forma a partir do banco.
- **Erro "IA não configurada"** — reaproveitar o código `AI_NOT_CONFIGURED` de `aiService.js:15-18`.
- **Dia e hora de São Paulo** — reaproveitar `calendario-web/backend/src/utils/dayKey.js`.
- **Cenário fixo e frases** — novo, arquivo de dados em `calendario-web/backend/evals/` (pasta nova, fora de `src` e de `tests`).
- **Corretor e placar** — novos, funções puras na mesma pasta `evals/`, para poderem ser testadas sem chamar IA.
- **Comando de avaliação** — estender `calendario-web/backend/package.json` com `npm run eval:bot`. Não entra no `npm test`, porque chama IA de verdade e custa dinheiro.
- **Fornecedor padrão** — nova variável `BOT_AI_PROVIDER` no `.env` (valores: `gemini` ou `claude`), documentada em `.env.example`.

## Plano de testes

Testes novos, todos com jest em `calendario-web/backend/tests`, sem chamar IA de verdade (a rede é trocada por uma resposta de mentira):

- **UC1** — a resposta do Gemini vira a forma comum (lista de itens com tipo, campos e confiança). `tests/unit/services/bot/interpret.test.js`. Missão 5.
- **UC2** — a resposta do Claude vira a mesma forma comum. Mesmo arquivo. Missão 7.
- **UC3** — resposta inválida (texto que não é o formato pedido, tipo desconhecido, hora fora do formato) vira erro com código próprio e nenhum item inventado. Mesmo arquivo. Missões 5 e 7.
- **UC4** — sem chave configurada, o erro é `AI_NOT_CONFIGURED`. Mesmo arquivo. Missões 5 e 7.
- **UC5** — o corretor classifica certo: ação certa; dia errado; ação a mais; perguntou quando devia fazer; fez quando devia ignorar (erro grave); dono inventado ou dono esquecido num compromisso (erro, não grave). `tests/unit/evals/scorer.test.js`. Missão 8.
- **UC6** — o arquivo de frases é válido: toda frase tem autor do cenário, grupo, resultado esperado com tipo conhecido, todo item citado existe no cenário, e todo "de quem é" aponta para uma pessoa do casal. `tests/unit/evals/phrases.test.js`. Missão 3.
- **UC7** — `generateTaskDraft` e `summarizeGameSynopsis` devolvem o mesmo de antes e os mesmos erros, antes e depois da extração. `tests/unit/services/aiService.test.js`. Missões 1 e 2.
- **UC8** — o placar calcula certo o preço (tokens vezes tabela), a mediana, o p90 e a contagem de falhas. `tests/unit/evals/scoreboard.test.js`. Missão 9.
- **UC9** — as instruções montadas incluem a data e a hora de São Paulo, quem mandou, os nomes do casal, hábitos, tarefas, compromissos e a pergunta em aberto quando existe. `tests/unit/services/bot/instructions.test.js`. Missão 4.

Testes que já existem e precisam continuar passando: toda a pasta `calendario-web/backend/tests` (hoje 17 arquivos de teste). Nenhum deles toca a IA, então o risco está só na extração da missão 2, coberta pelo UC7.

## Missões

- [x] Missão 1: Testes — fotografar o comportamento atual das duas funções de IA com resposta de mentira — verify: test (UC7)
- [x] Missão 2: Extração — juntar a chamada repetida ao Gemini numa função interna só em `aiService.js` — verify: test (UC7)
- [x] Missão 3: Dados — o usuário revisa a lista (cerca de 10 frases reais, e os hábitos e tarefas reais do cenário); depois, gravar o cenário fixo e as frases com o resultado esperado e o grupo de cada uma — verify: test (UC6)
- [x] Missão 4: Backend — escrever as instruções, o formato obrigatório de resposta e a montagem do contexto, iguais para os dois fornecedores — verify: test (UC9)
- [x] Missão 5: Backend — `interpret` funcionando com o Gemini, devolvendo a forma comum mais tokens e tempo — verify: test (UC1, UC3, UC4)
- [x] Missão 6: Infra — instalar a biblioteca oficial da Anthropic e documentar `ANTHROPIC_API_KEY` e `BOT_AI_PROVIDER` no `.env.example` — verify: build
- [x] Missão 7: Backend — `interpret` funcionando com o Claude Haiku, devolvendo a mesma forma — verify: test (UC2, UC3, UC4)
- [x] Missão 8: Backend — corretor que compara cada resposta com o esperado e separa certo, errado e erro grave — verify: test (UC5)
- [x] Missão 9: Backend — placar com acerto, constância, preço por mensagem, preço por mês e demora — verify: test (UC8)
- [x] Missão 10: Backend — comando `npm run eval:bot` que roda as frases 3 vezes em cada fornecedor, sem abrir o banco, respeitando o limite de chamadas por minuto — verify: build
- [x] Missão 11: Avaliação — rodar o grupo de ajuste nos dois e melhorar as instruções, no máximo 2 rodadas — verify: build. Feita só no Gemini 3.5 Flash-Lite (decisão do usuário): 1 rodada de ajuste bastou (21/27 com 3 graves → 25/27 com zero grave). Ver "Escolha do Gemini e Missão 11"
- [x] Missão 12: Avaliação — rodar todas as frases, com o grupo de prova à parte, e gravar o placar em `docs/tasks/frases-de-teste/placar.md` — verify: build. 41/42 (98%); ajuste 27/27, prova 14/15; 1 frase com erro grave (10, prova); constância 30/42; mediana 4,74 s, p90 10,35 s; 4/126 falhas; R$ 12,22 por mês no plano pago (60 mensagens por dia)
- [x] Missão 13: Avaliação — medir custo e demora de um lote de exemplo de textos de aviso em cada fornecedor e anexar ao placar — verify: build. 3.5 Flash-Lite: US$ 0,000081 por texto (R$ 0,54 por mês com 40 textos por dia), mediana 5,31 s, p90 6,76 s, 0/10 falhas
- [x] Missão 14 (20/12/2026: 50/53, sem erro grave na maioria) — Backend — aplicar a regra de escolha, registrar a decisão no placar e deixar o escolhido como padrão em `BOT_AI_PROVIDER` — verify: build. O padrão já é `gemini` com `gemini-3.5-flash-lite` (escolha do usuário) e a decisão está no placar. 19/12/2026: 37 e 11 resolvidas (3/3 cada); rodada completa 41/45 (91%), mas a 45 ("quero beber 2 litros de agua todo dia") teve erro grave em 2 de 3 (hábito novo do casal em vez de só da Maria). **Falta**: uma rodada completa com o ajuste `33e48e5` (conferido só em 7, 8 e 45) quando a cota gratuita voltar; se a 45 ainda errar, a conferência por código já existe (hábito ou rotina nova de "quero…" fica com quem mandou), falta medir a 45 com ela. Ver "Missão 14 (19/12/2026)"

## Como saber que ficou pronto

1. Em `calendario-web/backend`, rodar `npm test`: tudo passa, incluindo os testes novos.
2. Com as duas chaves no `.env`, rodar `npm run eval:bot` e ver o comando terminar sem ter aberto conexão com o banco.
3. Abrir `docs/tasks/frases-de-teste/placar.md` e encontrar, para cada fornecedor: frases com acerto total, erros graves, preço por mensagem, preço por mês, mediana e p90, com o grupo de prova separado.
4. Conferir à mão 5 frases do placar (por exemplo as de número 5, 15, 16, 24 e 34) lendo a resposta bruta de cada IA.
5. Ler a linha final do placar: qual fornecedor foi escolhido e por qual passo da regra de escolha.
6. Abrir "Atualizações" no app e pedir um rascunho por IA: continua funcionando como antes.

## Riscos

- **A conta da Anthropic não fica pronta a tempo.** Corte: rodar só o Gemini, registrar a escolha como provisória no placar e deixar a missão 7 e a comparação para quando a chave existir. A função `interpret` já nasce com os dois encaixes.
- **O plano gratuito do Gemini barra por excesso de chamadas.** Corte: o comando espera entre as chamadas; se ainda assim barrar, cai de 3 para 2 rodadas por frase.
- **Os dois ficam abaixo do mínimo mesmo depois de 2 ajustes.** Corte: escolher o melhor dos dois, registrar as frases que erram e passar a lista para `cerebro-do-robo`, que trata esses casos com conferência por código ou pergunta.
- **Ajustar as instruções até "passar na prova".** Corte: o grupo de prova só roda na missão 12 e não se mexe em instrução depois dela.
- **A extração do Gemini quebra "Atualizações" ou a sinopse da lista de filmes.** Corte: o UC7 é escrito antes da extração; se falhar, a extração é desfeita e o fornecedor Gemini do `interpret` usa uma chamada própria.
- **Preços mudam.** Corte: a tabela de preços fica num arquivo de dados com a data da consulta, e o placar anota essa data.
- **A revisão do usuário não acontece e a tarefa fica parada na Missão 3.** Corte: as Missões 1, 2 e 4 a 9 não dependem das frases finais e seguem com a lista do plano; só as rodadas de avaliação (11 a 14) esperam a revisão.
- **Sem teto, a conta surpreende no fim do mês.** Corte: a aba "Uso da IA" mostra o gasto estimado do mês desde o primeiro dia; o teto pode ser decidido depois, com o número real.

## Entrega para as próximas

Conferido com `docs/roadmaps/app-ativo/costuras.md`:

- `interpret`, em `services/bot/` — está em `costuras.md` ("nasce em frases-de-teste"). Recebe a mensagem, quem mandou e o contexto; devolve a lista de itens interpretados, os tokens gastos, o tempo e qual fornecedor respondeu. Usada por `cerebro-do-robo` e `texto-por-ia`.
- A forma do contexto e a forma do resultado — não estão em `costuras.md`; ficam definidas aqui. `cerebro-do-robo` monta o contexto a partir do banco nessa mesma forma.
- A lista de tipos de ação que a IA pode devolver (criar compromisso, criar tarefa, concluir tarefa, marcar hábito, pagar parcela, salvar filme, lançar gasto, corrigir compromisso, apagar compromisso, responder pergunta em aberto, ignorar) — está em `costuras.md`, dentro de `interpret`. `acoes-do-robo` e `acoes-restantes` usam os mesmos nomes.
- O campo "de quem é" no compromisso interpretado — `cerebro-do-robo` o confere e passa como `onlyFor` para `createEvent`.
- A tabela de preços em arquivo, com a data da consulta — `cerebro-do-robo` a usa para estimar o gasto na rota de uso da IA.
- `BOT_AI_PROVIDER` e `ANTHROPIC_API_KEY` — variáveis novas, não estão em `costuras.md`. `servidor-na-vps` precisa levá-las para a VPS.
- `npm run eval:bot` e o arquivo de frases — reaproveitados por `cerebro-do-robo` (teste do motor com as frases) e por `acoes-restantes` (frases marcadas E2).
- O placar em `docs/tasks/frases-de-teste/placar.md`, com a medição de lote que `texto-por-ia` pediu.

## Fora do escopo

- Gravar qualquer coisa no banco a partir de uma mensagem (é `cerebro-do-robo`).
- Áudio, foto e mensagens do WhatsApp.
- Responder consultas ("o que tem pra amanhã?").
- Escrever os textos dos avisos por IA (é `texto-por-ia`); aqui só se mede custo e demora de um lote de exemplo.
- Trocar o modelo usado em "Atualizações" e na sinopse de jogos.
- Comparar outros fornecedores além de Gemini e Claude Haiku.
- Registrar o uso da IA no dia a dia e a aba de Configurações (são `cerebro-do-robo` e `chat-inicio`).

### Rodada completa de 19/12/2026, à tarde (com `33e48e5` e a conferência por código)

49/53 (92%), decisão certa 52/53, 0 frases a mais quando devia ficar quieto. A 45 ("quero beber 2 litros…") saiu do erro grave: 2/3 certas e a terceira foi falha da cota, não erro. Graves isolados (1 em 3): 14, 40 e 46 marcaram um hábito a mais junto da academia. O erro grave que conta é a 53 ("cardiologista quinta 15h", mandada numa quinta às 10h): a IA pôs na quinta da semana seguinte (24/12) nas 2 respostas que vieram, e o esperado era hoje (17/12). A tabela de próximos dias começa em amanhã, e a regra diz "a próxima sexta a partir de hoje". **Decisão do dono (19/12/2026): A**: o dia da semana de hoje dito sozinho é hoje se a hora ainda não passou (ou sem hora); se passou, a semana que vem. Regra nas instruções e conferência por código (`sameWeekdayAsToday` em `contextCheck.js`, com teste). Medir a 53 quando a cota voltar. A rodada esgotou a cota grátis do dia (500 chamadas): a 53 ficou sem a terceira resposta.

### Conferência das frases que erraram (20/12/2026, cota nova)

`--only 53,14,40,46`, 3 rodadas: 4/4 certas pela maioria, 0 erro grave pela maioria. A 53 ("cardiologista quinta 15h") acertou 3/3 com a regra A (`sameWeekdayAsToday`). A 46 ("saindo da academia") ainda marcou um hábito a mais em 1 de 3. Somando com a rodada completa de 19/12: 50/53 (94%) e nenhuma frase com erro grave na maioria — passa a regra de escolha (sem erro grave e 85%). `gemini-3.5-flash-lite` fica como padrão. Missão 14 fechada.
