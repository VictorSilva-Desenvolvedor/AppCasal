# Tarefa: O robô entende sozinho (robô autônomo)

**Status**: Em construção · **Tipo**: Backend · **Criada**: 2026-12-28 · **Roadmap**: app-ativo · **Entrega**: 4 (pedidos do uso real) · **Depende de**: acoes-completas, consultas-do-robo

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

## Notas

- 28/12/2026: decisões respondidas; construção começou.
