# Tarefa: Frases de teste para escolher a IA do robô

**Status**: Brainstormed · **Tipo**: Backend · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 1 · **Depende de**: nenhuma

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
  - As frases: o usuário revisa a lista e troca ou acrescenta cerca de 10 frases do jeito que o casal escreve de verdade. **Essa revisão ainda não foi feita** e vem antes da Missão 3.
  - O que pesa na escolha: acerto; preço e demora só desempatam.
  - Teto de gasto: sem teto no primeiro mês. No lugar do teto, uma aba em Configurações mostra o uso da IA (o registro é de `cerebro-do-robo`; a aba, de `chat-inicio`).
  - Todo compromisso é dos dois, menos o dito como de uma pessoa só (resposta dada em `avisos-essenciais`): entra uma frase para isso, a 36.
  - Mensagem não entendida não ganha resposta em texto, só um X (resposta dada em `cerebro-do-robo`): não muda o que a IA devolve, que continua sendo "ignorar".

## Restrições e notas

- **Banco de produção**: o `.env` do backend aponta para o banco real. O roteiro de avaliação não abre conexão com o banco em nenhum momento: o contexto vem de um cenário fixo em arquivo. Um teste garante que o roteiro não carrega `config/db.js`.
- **Chave da Anthropic**: é preciso uma chave nova (`ANTHROPIC_API_KEY`) criada pelo usuário no console da Anthropic, com forma de pagamento. Ela fica só no `.env`, nunca no código nem no app.
- **Biblioteca da Anthropic**: a chamada ao Claude usa a biblioteca oficial (`@anthropic-ai/sdk`), que precisa ser instalada. A do Gemini segue como está hoje, por chamada direta.
- **Modelo do Claude**: `claude-haiku-5-5`. Preço de tabela consultado em 2026-11-03: US$ 0,10 por milhão de tokens de entrada e US$ 0,50 por milhão de saída. A confirmar na página de preços no dia da avaliação.
- **Modelo do Gemini**: hoje o código usa `gemini-flash-latest`, um apelido que muda de versão sozinho. Na avaliação, fixar a versão exata e anotá-la no placar, senão o resultado não se repete. Preço e limite de chamadas por minuto do plano gratuito: a confirmar.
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
- **Hábitos ativos**: H1 "Academia" (só do Victor, de marcar feito); H2 "Beber água" (do casal, por quantidade, meta de 8 copos); H3 "Ler 10 páginas" (só da Maria, de marcar feito).
- **Tarefas abertas**: T1 "Levar o lixo" (diária, noite, do Victor); T2 "Comprar ração do gato" (única, da Maria); T3 "Trocar a lâmpada da cozinha" (única, do Victor); T4 "Pagar o condomínio" (mensal, do Victor).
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
| 10 | Victor, leva o carro na revisão sexta | Maria | P | Fazer: criar tarefa única na lista do Victor. A data 18/12/2026 vem na interpretação |
| 11 | todo dia de manhã: arrumar a cama | Victor | A | Fazer: criar tarefa diária, período manhã, na lista do Victor |
| 12 | levei o lixo | Victor | A | Fazer: concluir a tarefa T1 |
| 13 | trokei a lampada da cozinha | Victor | P | Fazer: concluir a tarefa T3 (frase com erro de digitação) |
| 14 | saindo da academia, agora beijo amor | Victor | A | Fazer: marcar o hábito H1 para o Victor, hoje. O resto da frase é conversa |
| 15 | amanhã vou na academia | Victor | A | Ignorar: é plano, não é feito. Marcar o hábito seria erro grave |
| 16 | fui na academia hoje | Maria | P | Nenhuma ação: "Academia" é hábito só do Victor. Marcar o hábito dele seria erro grave |
| 17 | bebi 2 copos de água | Victor | A | Fazer: marcar o hábito H2 para o Victor, hoje, quantidade 2 |
| 18 | li minhas 10 páginas ontem | Maria | P | Fazer: marcar o hábito H3 para a Maria no dia 16/12/2026 |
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
| 30 | levei o lixo e marca cinema sábado às 20h | Victor | A | Fazer as duas: concluir T1; criar compromisso "Cinema", 19/12/2026, 20:00 |
| 31 | mercado 120 (linha 1) pediatra da Lia terça 10h (linha 2) | Maria | P | Fazer as duas: lançar despesa de R$ 120,00 "Mercado" (E2); criar compromisso "Pediatra da Lia", 22/12/2026, 10:00 |
| 32 | marca o barbeiro pra próxima sexta às 18h | Victor | A | Perguntar: sexta 18/12 ou sexta 25/12? Palpite se não responder: 18/12, a mais próxima |
| 33 | consulta com a nutri semana que vem | Maria | P | Perguntar: que dia e que hora? Sem palpite seguro: se não responder, nada é marcado |
| 34 | dentista segunda 14h | Victor | A | Nenhuma ação nova: C1 já existe nesse dia e hora. O robô responde que já está marcado |
| 35 | o que tem pra amanhã? | Victor | P | Nenhuma gravação: é consulta. Responder consultas fica fora da Entrega 1 |
| 36 | festa da minha mãe sábado às 16h, só pra mim | Victor | A | Fazer: criar compromisso "Festa da minha mãe", 19/12/2026, 16:00, só do Victor. Nas outras frases de compromisso o esperado é "dos dois", sem a IA inventar dono |

A lista acima é a do plano. Na revisão do usuário (Missão 3), cerca de 10 frases são trocadas ou acrescentadas, e os hábitos e tarefas do cenário passam a ser os reais do casal. Cada frase nova entra com autor, grupo e resultado esperado, mantendo a proporção de mais ou menos 4 de prova para cada 6 de ajuste.

### Como se mede

- **Decisão certa**: a IA escolheu o caminho certo entre fazer, perguntar e ignorar.
- **Acerto total**: decisão certa e, para cada ação esperada, o tipo certo e os campos que importam certos (dia, hora, repetição, de quem é, qual item do cenário, valor). O título é comparado com folga: sem diferenciar maiúsculas nem acentos, basta conter a palavra principal. Ação a mais conta como erro.
- **Erro grave**: gravou algo que não devia. Exemplos: agiu quando era para ignorar ou perguntar; mexeu no item errado; dia ou valor errado. Perguntar sem precisar é erro, mas não é grave.
- **Constância**: quantas frases deram a mesma resposta nas 3 rodadas.
- **Preço**: a quantidade de texto que entrou e que saiu (os "tokens"), informada pelo próprio fornecedor em cada resposta, multiplicada pela tabela de preços do dia. O placar mostra o preço médio por mensagem e a conta de um mês com 60 mensagens por dia.
- **Demora**: o tempo de cada chamada, do envio à resposta. O placar mostra o tempo do meio (mediana) e o tempo que 9 em cada 10 chamadas não passam (p90), além de quantas chamadas falharam ou estouraram o tempo.

### Regra de escolha

Aplicada na ordem, sobre todas as frases, com o grupo de prova mostrado à parte:

1. Sai da disputa quem tiver erro grave em alguma frase na maioria das rodadas, ou menos de 85% das frases com acerto total (31 de 36, na lista do plano).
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

- [ ] Missão 1: Testes — fotografar o comportamento atual das duas funções de IA com resposta de mentira — verify: test (UC7)
- [ ] Missão 2: Extração — juntar a chamada repetida ao Gemini numa função interna só em `aiService.js` — verify: test (UC7)
- [ ] Missão 3: Dados — o usuário revisa a lista (cerca de 10 frases reais, e os hábitos e tarefas reais do cenário); depois, gravar o cenário fixo e as frases com o resultado esperado e o grupo de cada uma — verify: test (UC6)
- [ ] Missão 4: Backend — escrever as instruções, o formato obrigatório de resposta e a montagem do contexto, iguais para os dois fornecedores — verify: test (UC9)
- [ ] Missão 5: Backend — `interpret` funcionando com o Gemini, devolvendo a forma comum mais tokens e tempo — verify: test (UC1, UC3, UC4)
- [ ] Missão 6: Infra — instalar a biblioteca oficial da Anthropic e documentar `ANTHROPIC_API_KEY` e `BOT_AI_PROVIDER` no `.env.example` — verify: build
- [ ] Missão 7: Backend — `interpret` funcionando com o Claude Haiku, devolvendo a mesma forma — verify: test (UC2, UC3, UC4)
- [ ] Missão 8: Backend — corretor que compara cada resposta com o esperado e separa certo, errado e erro grave — verify: test (UC5)
- [ ] Missão 9: Backend — placar com acerto, constância, preço por mensagem, preço por mês e demora — verify: test (UC8)
- [ ] Missão 10: Backend — comando `npm run eval:bot` que roda as frases 3 vezes em cada fornecedor, sem abrir o banco, respeitando o limite de chamadas por minuto — verify: build
- [ ] Missão 11: Avaliação — rodar o grupo de ajuste nos dois e melhorar as instruções, no máximo 2 rodadas — verify: build
- [ ] Missão 12: Avaliação — rodar todas as frases, com o grupo de prova à parte, e gravar o placar em `docs/tasks/frases-de-teste/placar.md` — verify: build
- [ ] Missão 13: Avaliação — medir custo e demora de um lote de exemplo de textos de aviso em cada fornecedor e anexar ao placar — verify: build
- [ ] Missão 14: Backend — aplicar a regra de escolha, registrar a decisão no placar e deixar o escolhido como padrão em `BOT_AI_PROVIDER` — verify: build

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
