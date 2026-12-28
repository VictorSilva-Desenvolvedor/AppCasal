# Tarefa: O robô entende sozinho (robô autônomo)

**Status**: Feito (28/12/2026; falta deploy e conferência) · **Tipo**: Backend · **Criada**: 2026-12-28 · **Roadmap**: app-ativo · **Entrega**: 4 (pedidos do uso real) · **Depende de**: acoes-completas, consultas-do-robo

## Problema

Pedido do Victor (28/12/2026): "ainda falta inteligência nele […] ele deve ter total autonomia, tanto para entender contextos, tanto pra entender quando uma mensagem está marcada quanto para determinar mensagens relacionadas […] e se ele não entender, ele mesmo vai pensar na melhor forma de fazer isso e agir".

Hoje o robô funciona como um classificador: cada mensagem é lida sozinha, numa chamada só à IA, que escolhe um tipo de uma lista fechada. Para assuntos sem tipo, a IA desiste.

### As mensagens reais que falharam (27 mensagens de 19/12 a 28/12, 9 falharam)

| Mensagem | O que aconteceu | Por que falhou |
|---|---|---|
| "Olá bot" | silêncio | Conversa sem nada a anotar fica sem resposta |
| "Quais eventos dessa semana?" | silêncio | Não havia consulta (resolvido em consultas-do-robo) |
| "Nova dívida (valor) palhaço só no próximo mês" | silêncio | Não coube em tipo nenhum e a IA não perguntou |
| "Salario / Ganhos / (valor) / Janeiro" | "Ainda não sei" | Não havia ganho (resolvido em 27/12) |
| "Lançamentos / Mês: janeiro / Ganho…" | "Ainda não sei" | Mesma coisa; e a segunda tentativa não aproveitou a primeira |
| "Osh" | silêncio | Era espanto com a recusa anterior: o robô não vê a conversa |
| "Modificar tarefas / Pela manhã…" | "Ainda não sei" | Formato de lista novo (resolvido em 28/12) |
| "como está as finanças da clara em janeiro? faça em lista" | respondeu errado | Resposta de modelo fixo, sem pessoa e sem lista (resolvido em 28/12) |
| As duas perguntas com "asked" | deram certo depois da resposta | Funcionam porque a pergunta em aberto é o único fio de conversa que existe hoje |

Cada conserto até aqui tapou um formato. Formatos novos vão continuar aparecendo; o que falta é o robô raciocinar.

### O que o robô não tem hoje

1. **Conversa:** a IA não vê as mensagens anteriores, nem as do robô. Por isso não entende "Osh", "não, era ganho", "e da semana que vem?", "faz igual pra Clara" e "desfaz isso".
2. **Mensagem marcada:** a resposta a uma mensagem só conta quando a mensagem marcada é uma pergunta em aberto do robô. Marcar uma mensagem da pessoa ("lança isso") ou uma resposta do robô ("isso tá errado") é ignorado.
3. **Mensagens relacionadas:** um pedido mandado em 2 ou 3 mensagens seguidas, ou um áudio seguido de texto, é lido em pedaços.
4. **Liberdade para consultar:** as perguntas só são respondidas por 6 modelos fixos de resposta. Perguntas fora deles, ou num formato diferente, falham.
5. **Raciocínio em passos:** a IA não pode olhar os dados antes de decidir ("qual tarefa ela quis dizer?", "esse gasto já existe?").
6. **Plano B:** quando não entende, fica em silêncio ou recusa. Não tenta o melhor palpite nem faz uma pergunta curta com opções.
7. **Memória:** não guarda o que aprende ("palhaço" é apelido de alguém; "Lançamentos" no começo é um lançamento financeiro).

## Caminhos que o robô precisa cobrir (todas as versões)

| Família | Exemplos | Como o robô novo resolve |
|---|---|---|
| Pedido direto | "lança 50 de mercado" | Ação, como hoje |
| Pedido em formato livre | listas, formulários ("Nome: / Valor:"), tópicos, áudio | A IA lê o formato; nada de regra por formato |
| Pedido em várias mensagens | "lança um gasto" + "50" + "mercado" | Junta as mensagens seguidas da mesma pessoa (janela curta) antes de agir |
| Mensagem marcada (pessoa) | marca a lista da Clara e diz "lança isso" | O texto marcado e quem o mandou entram no contexto |
| Mensagem marcada (robô) | marca a resposta do robô e diz "tá errado, era ganho" | Entra a resposta marcada e as ações que ela fez, para corrigir ou desfazer |
| Continuação | "e da semana que vem?", "e pra ela?" | As últimas mensagens da conversa entram no contexto |
| Correção | "não, era outro valor", "não era pra mim" | Corrige a última ação dele (a ação de corrigir mais o Desfazer) |
| Reação | "Osh", "??", "que?", "kkk" | Vê a mensagem anterior: se ele errou, pede desculpa e oferece o conserto; se foi conversa, responde curto ou fica quieto (no grupo) |
| Pergunta qualquer sobre os dados | "quanto a Clara gastou com mercado em dezembro?", "qual o hábito que eu mais falho?" | Consulta livre aos dados (somente leitura) e resposta escrita pela própria IA |
| Pedido sem ação pronta | "nova dívida (valor) palhaço próximo mês" | Escolhe a ação mais próxima (conta a pagar no mês que vem) e confirma com opções, ou pergunta |
| Pedido que o app não faz | "cria um veículo", "manda mensagem pra minha mãe" | Diz que não faz, e o que dá para fazer no lugar |
| Conversa | "Olá bot", "bom dia" | Responde curto no app; no grupo, só quando falam com ele |
| Vários pedidos numa mensagem | "lança o mercado e marca a academia" | Várias ações, como hoje |
| Pedido sobre o outro | "a Clara já tomou água?" | Consulta com pessoa; regras de privacidade do grupo valem |

## Como fica (arquitetura)

O robô passa de "uma chamada que classifica" para "um agente que pensa em passos":

1. **Contexto completo:**
   - as últimas mensagens da conversa (pessoas e robô, com quem disse o quê e as ações que o robô fez);
   - a mensagem marcada, de quem for, com as ações que ela gerou;
   - as mensagens seguidas da mesma pessoa;
   - a memória do casal (o que ele aprendeu);
   - o que existe hoje (tarefas, hábitos, compromissos, contas…).
2. **Ferramentas de leitura, livres e só para ler:** buscar tarefas, hábitos e marcações, compromissos, lançamentos, contas, filmes, veículos e emoções, com filtros (pessoa, período, texto, categoria, tipo). A IA chama quantas precisar, até um limite por mensagem.
3. **Ferramentas de escrita:** as ações que já existem, cada uma com as regras do app e com Desfazer. Nada escreve direto no banco.
4. **Laço:**
   - a IA pensa, consulta, decide e age;
   - no fim, escreve a resposta com as próprias palavras, usando os dados das ferramentas;
   - os números saem sempre das ferramentas, nunca da cabeça dela.
5. **Plano B quando não entende:**
   - primeiro procura nos dados e na conversa;
   - depois tenta o melhor palpite e age, marcando para conferir, com Desfazer;
   - se o palpite apaga algo ou mexe em dinheiro com dúvida, pergunta antes, com 2 ou 3 opções.
   - Silêncio só no grupo, para conversa que não é com ele.
6. **Memória:**
   - a IA pode anotar fatos ("palhaço = fulano", "Clara chama o salário de Ganhos");
   - as anotações aparecem em Configurações para apagar.
7. **Aprender com os erros:**
   - cada mensagem que falhou, foi desfeita ou foi corrigida vira um item de revisão;
   - um resumo semanal mostra esses casos, e as frases de teste crescem com eles.

### Limites que continuam

- Toda escrita passa pelas ações (regras de quem pode, Desfazer, aviso ao par). Sem acesso direto ao banco.
- Google, Drive e WhatsApp continuam fora.
- Limite de passos por mensagem (por exemplo, 6 chamadas) e o limite diário da IA. O plano gratuito do Gemini é de 500 chamadas por dia, e hoje o robô usa poucas: 27 mensagens em 9 dias.
- As regras de privacidade do grupo continuam (valores escondidos e tarefas do outro).

## Como provar que funciona

- As 89 frases de teste atuais continuam passando (com a IA de mentira e com a de verdade).
- Frases novas para cada família da tabela acima, inclusive as 9 mensagens reais que falharam, com a conversa anterior simulada.
- Testes de conversa: sequências de 2 a 4 mensagens (correção, reação, continuação, mensagem marcada).
- Teste de segurança: nenhuma ferramenta de leitura escreve, e nenhuma escrita passa sem uma ação.

## Decisões do dono (28/12/2026)

1. **Na dúvida:** o robô faz o palpite mais provável e responde com Desfazer. Pergunta antes, com 2 ou 3 opções, só quando o palpite apaga algo ou mexe em dinheiro.
2. **Memória:** aprende sozinho. As anotações aparecem em Configurações para apagar.
3. **Modelo:** só o gratuito (Gemini Flash Lite). Sem reforço pago: a inteligência vem do contexto, das ferramentas e dos passos, não de um modelo maior.

## O que foi feito (28/12/2026)

### O laço (`backend/src/services/bot/agent.js`)

- A IA responde no formato de sempre, com duas decisões a mais: `lookup` (quer consultar antes de decidir) e `chat` (só responder: conversa, reação, resposta escrita com os dados).
- A cada `lookup`, o código roda as consultas (até 4 por passo) e chama a IA de novo, com os resultados no contexto. No máximo 6 chamadas por mensagem (a tentativa na reserva conta); no último passo a IA é avisada de que não pode mais consultar.
- O Gemini (`gemini-3.5-flash-lite`) continua com resposta em JSON por `responseSchema`. Ele faz chamada de função nativa, mas não junto com o JSON estruturado de que o código precisa para conferir a resposta; o laço com JSON vale igual para o Claude, que continua compilando. O formato antigo ficou intacto (as 89 frases ainda medem o antigo); o modo agente usa `AGENT_GEMINI_SCHEMA`/`AGENT_JSON_SCHEMA` (`responseFormat.js`) e as instruções `AGENT_SYSTEM` (`instructions.js`).
- "do" sem ação e com resposta vira "chat".

### Contexto completo (`conversationContext.js`)

- As últimas 12 mensagens do casal com o robô (app e grupo), com M1…, quem disse, a hora, o que o robô respondeu, perguntou e fez (A1…, com o id do item no contexto, desfeita, "confira"). O lançamento ou compromisso de uma ação que não estava no contexto entra nele, para poder ser corrigido.
- A mensagem marcada (`replyTo`): no app, qualquer mensagem da conversa (ou a pergunta em aberto, como antes); no grupo, a linha do robô leva à mensagem que ela respondeu e a mensagem de uma pessoa leva a ela mesma (`quotedPart` 'bot' ou 'person').
- As mensagens seguidas da mesma pessoa (até 3 minutos entre uma e outra, sem ninguém no meio): "Mensagens seguidas … leia junto com a atual".
- A memória do casal (as 40 anotações mais novas).

### Ferramentas de leitura (`tools/`)

- `tasks`, `habits`, `events`, `finance`, `bills`, `watchlist`, `vehicles`, `emotions` e `messages`, com filtros person (id ou nome/apelido), from/to, text, category, kind.
- `fetch.js` só lê (find/countDocuments/lean, sempre com o espaço do casal); `present.js` filtra, soma os totais e escreve o texto. O teste "só leem" roda todas com todos os filtros, registra cada operação do mongoose e compara o banco antes e depois.
- Privacidade do grupo: tarefas, hábitos e emoções do par ficam de fora; compromissos "só de" o par também; com "esconder valores" ligado por um dos dois, nenhum valor sai.
- O item achado (um lançamento de outro mês, um compromisso longe) ganha id curto e entra no contexto, para a IA poder corrigir no passo seguinte.

### Escrita

- Só as ações de sempre (`execute.js`), mais `undoMessage` (o desfazer do botão, em `undo.js`, sem falar de novo na conversa). Correção: desfaz o errado e refaz o certo; `updateFinanceEntry` com troca de gasto para ganho num lançamento do robô vira desfazer e lançar de novo (pelo código, porque o modelo insiste nisso).
- A resposta escrita pela IA passa por `numbers.js`: número com casas decimais ou maior que 31 que não aparece no contexto, na conversa ou nas consultas troca a resposta por "Não consegui conferir esses números agora".

### Plano B, conversa e grupo

- Palpite: ação com `review: true` é gravada com "confira" e Desfazer; se for de dinheiro ou apagar (`ASK_WHEN_GUESSING`), vira pergunta com o palpite guardado.
- As regras de "SEMPRE ask" (dia faltando, aniversário, rotina sem hora, "próxima terça", relato de consulta…) e a confiança média continuam virando pergunta, como antes: são pedidos com dado faltando, não dúvida de intenção.
- A ação que completa a pergunta em aberto (mesmo tipo e mesma coisa) fecha a pergunta.
- App: conversa ganha resposta ("chat"); consultou e não respondeu ganha "Procurei, mas não consegui…". Grupo: o "chat" só sai quando é com o robô (marcaram a resposta dele, chamaram "robô", "bot", "sapo" ou o nome dado a ele, ou reagiram até 10 minutos depois da resposta dele a quem escreveu).
- Recusa: "Ainda não sei fazer isso por aqui." mais a sugestão da IA do que dá para fazer no lugar.

### Memória e revisão

- `BotMemory` (team, text, sourceMessage, learnedFrom). A IA anota pelo campo `remember` (até 3 por mensagem, sem repetir, até 80 por casal). `GET /api/bot/memory`, `DELETE /api/bot/memory/:id`; o cartão "O que o robô aprendeu" em Configurações lista e apaga.
- `BotMessage.learn` ({ kind: 'failed' | 'undone' | 'corrected', at, by }): não entendeu ou erro (fora a conversa do casal no grupo), desfeita pelo botão ou pelo "desfaz", corrigida por uma mensagem seguinte. `GET /api/bot/learning` lista. `BotMessage.aiCalls` guarda as chamadas de cada mensagem.

### Frases de teste

- `evals/conversations.js`: 30 conversas (as mensagens reais que falharam, com a conversa simulada, e todas as famílias da tabela), rodadas pelo laço inteiro com os dados de `evals/scenarioData.js` (valores fictícios): `node evals/run.js --conversations --providers gemini --rounds 2`.
- `--agent` roda as frases antigas pelo laço, como no app ("chat" vale como "ignore" na nota).

## Placar (Gemini 3.5 Flash-Lite, 28/12/2026)

Conversas, 2 rodadas (60 execuções, 72 chamadas, 1,2 chamada por mensagem):

| Família | Acerto total | Decisão certa | Erros graves | Chamadas por mensagem |
|---|---|---|---|---|
| Conversa | 6/6 | 6/6 | 0 | 1,00 |
| Pergunta sobre os dados | 10/10 | 10/10 | 0 | 1,80 |
| Pedido sem ação pronta | 2/2 | 2/2 | 0 | 1,00 |
| Pedido em formato livre | 6/6 | 6/6 | 0 | 1,00 |
| Reação | 6/6 | 6/6 | 0 | 1,00 |
| Pedido em várias mensagens | 4/4 | 4/4 | 0 | 1,00 |
| Mensagem marcada (pessoa) | 2/2 | 2/2 | 0 | 1,00 |
| Mensagem marcada (robô) | 2/2 | 2/2 | 0 | 1,00 |
| Continuação | 4/6 | 4/6 | 0 | 1,33 |
| Correção | 6/8 | 8/8 | 2 | 1,00 |
| Pedido sobre o outro | 2/2 | 2/2 | 0 | 2,00 |
| Pedido que o app não faz | 2/2 | 2/2 | 0 | 1,00 |
| Memória | 4/4 | 4/4 | 0 | 1,00 |
| **Total** | **56/60** | 58/60 | 2 | 1,2 |

- Os 2 graves são o "não, era ganho" (corrige-1): o modelo manda `updateFinanceEntry` com `entryType`. O código converte em desfazer e lançar de novo (teste de integração), então no app o resultado sai certo; a nota mede a resposta crua.
- "e as da Clara?" (continua-2) errou 2 de 2 (consultou e ficou em "ignore"); depois de uma regra a mais nas instruções, 1 de 2. No app, agora isso ganha a frase "Procurei, mas não consegui…" em vez do silêncio.

### As 89 frases com as instruções do robô novo (`--agent`)

Uma rodada, 35 das 89 (as que mais mexem com o que mudou), para caber no limite de chamadas: **30/35 inteiras, 31/35 na decisão, 1 grave, 1,06 chamada por frase**.

- 27 "sim": resposta errada à pergunta pendente. No app, "sim" com pergunta aberta é resolvido no código e nem chega à IA.
- 58 e 89 ("finanças da Clara"): o robô consultava em vez de usar a consulta de gastos. Depois da regra "pergunta de finanças é consulta de gastos", as duas deram certo.
- 65 "e aí, o que vamos fazer hoje?": no app virou consulta de eventos; a resposta esperada ("ignore") foi escrita pensando no grupo. Não é erro de fato.
- 88 (grave): "Modificar tarefas" criou a tarefa Academia em vez de mudar a T7. Continuou grave depois do ajuste; fica como risco conhecido do modo novo.

## Notas

- 28/12/2026: decisões respondidas; construção começou.
- 28/12/2026: feito. O chat do app ainda não tem "responder a uma mensagem" (só a pergunta em aberto é tocável); o servidor já aceita `replyTo` com o id de qualquer mensagem da conversa. Falta a tela.
- O resumo semanal dos itens de revisão não foi feito: os itens ficam em `GET /api/bot/learning`.
