# Tarefa: O robô lê e responde no grupo de WhatsApp do casal

**Status**: Em execução (19/12/2026) · **Tipo**: Full-stack · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 3 · **Depende de**: cerebro-do-robo, whatsapp-na-vps (e, por meio delas, frases-de-teste, acoes-do-robo, chat-inicio para a conversa do app)

Palavras usadas neste plano:

- **Motor**: a função `receive`, de `services/bot/`, que recebe uma frase e decide entre fazer, perguntar e ignorar (tarefa `cerebro-do-robo`).
- **Aviso da Evolution**: a chamada que a Evolution faz ao servidor cada vez que algo acontece no número.
- **"Enviada por mim"**: a marca que o WhatsApp põe em toda mensagem que saiu do número conectado. Como o robô fala pelo número do Victor, tanto o que o Victor digita quanto o que o robô manda chegam com essa marca.
- **Marca invisível**: um caractere que não aparece na tela, posto no começo de toda mensagem do robô, para ele reconhecer a própria fala.
- **Reação**: o emoji que se põe em cima de uma mensagem, sem escrever nada.

## Problema

Depois de `whatsapp-na-vps` o número está ligado e o servidor sabe qual é o grupo do casal, mas o que se escreve lá continua não virando nada. O casal já conversa no WhatsApp o dia inteiro; ter de abrir o app para dizer "dentista quinta 15h" ou "saí da academia" é o atrito que o roadmap quer tirar. E há uma armadilha: o robô usa o número de uma das pessoas, então precisa distinguir o que ela escreveu do que ele mesmo escreveu, senão responde a si próprio sem parar.

## Como funciona hoje

Caso concreto: a Maria escreve no grupo "dentista quinta 15h" e o Victor, mais tarde, "saindo da academia".

1. Hoje nenhuma das duas mensagens chega ao app: não existe rota de robô nem de WhatsApp em `calendario-web/backend/src/app.js:54-83`.
2. Para marcar o dentista, alguém abre o Calendário, toca no dia e preenche o formulário (`calendario-web/frontend/src/features/calendar/EventForm.jsx:56-99`); o servidor grava (`calendario-web/backend/src/controllers/eventController.js:47-71`) e o par recebe o push "Novo evento" (`eventController.js:84-90`).
3. Para marcar a academia, o Victor abre a tela de Hábitos e toca no hábito; a regra de marcar mora dentro da rota (`create`, em `calendario-web/backend/src/controllers/habitCheckinController.js:24`), e o hábito é dele porque é do tipo individual com dono (`calendario-web/backend/src/models/Habit.js:36-55`).
4. O cadastro da pessoa tem um campo de número de WhatsApp que nenhuma tela preenche (`calendario-web/backend/src/models/User.js:9`).
5. Quando esta tarefa começar, o que já existirá, pelas tarefas anteriores:
   - `receive`, que recebe de onde veio, o espaço do casal, o autor, o texto e um identificador da mensagem, e não trata a mesma mensagem duas vezes (`cerebro-do-robo`);
   - a regra, já prevista lá, de que no grupo uma mensagem não entendida fica sem resposta;
   - `POST /api/bot/whatsapp` recebendo os avisos da Evolution, descartando o que não é do grupo e contando o sinal; o envio ao grupo com prefixo, marca e trava de destino (`sendToGroup`); e o registro de quem é cada participante (`WhatsappLink`), tudo de `whatsapp-na-vps`;
   - a conversa do app, que já mostra de onde veio cada fala (`chat-inicio`).
   Falta ligar uma ponta na outra.

## Resultado

- Uma mensagem de texto no grupo entra no mesmo motor do chat do app, com o autor certo. Um áudio também: é transcrito por IA e tratado como texto (decisão do usuário em 17/12/2026).
- Quando o robô faz algo, reage com ✅ na mensagem e manda uma linha curta com o prefixo ("🤖 Dentista, qui 18/12 às 15h"). Quando falta um dado, pergunta numa mensagem, respondendo àquela. Quando não é com ele, fica quieto.
- O robô nunca trata as próprias mensagens, nem quando o WhatsApp as devolve como "enviadas por mim".
- A mesma mensagem entregue duas vezes pela Evolution vira um item só.
- Mensagem editada: se nada foi mexido depois, o robô desfaz o que tinha feito e refaz com o texto novo; se alguém já mexeu, ou se a edição não pôde ser lida, o item fica marcado "confira".
- Mensagem apagada: nada é desfeito (decisão do roadmap); a conversa do app mostra que foi apagada, e uma pergunta que nasceu dela é cancelada.
- "Desfaz", escrito no grupo em resposta à linha do robô, desfaz.
- Os sinais do dia a dia funcionam: "saindo da academia" marca o hábito de quem escreveu; "amanhã vou na academia" não marca nada.
- A conversa do app mostra o que veio do grupo, com o nome de quem escreveu e a etiqueta "do grupo", e a resposta do robô.
- Em modo "só app" ou sem sinal, o robô não lê nem escreve no grupo.

## Decisões já tomadas

- O robô lê um grupo dedicado do casal, não a conversa privada.
- Usa o número do próprio usuário; toda linha do robô leva um prefixo visível: o 🤖 e o nome que o casal escolher em Configurações.
- No grupo o robô responde com reação ✅ e uma linha curta; texto maior só para perguntar.
- Confiança alta faz e avisa; média pergunta; baixa ignora. Um "sim" só responde a uma pergunta ainda válida.
- Pergunta sem resposta: depois do prazo, o robô grava o palpite e marca "confira".
- Há uma conversa só, do casal, e ela mostra também o que veio do grupo.
- Apagar uma mensagem no grupo não desfaz o que ela criou; leitura de foto no grupo está fora.
- "O que alguém já mexeu no app não se desfaz" (regra copiada do app-familia).
- As notificações pessoais não vão para o grupo; o dono do número é avisado por push.
- Ação do robô não gera o aviso "novo evento" ao par; quem avisa é a fila.
- Do plano de `cerebro-do-robo`: as respostas são frases prontas do código; o texto é limitado a 1.000 caracteres; a IA tem 12 segundos; qualquer um dos dois pode desfazer (decisão do usuário).

## Restrições e notas

- **Três travas para o robô não ler a si mesmo**, porque uma só falha em algum caso:
  1. o identificador de cada mensagem enviada pelo robô é guardado na hora do envio, e um aviso com esse identificador é descartado;
  2. toda mensagem do robô começa com a marca invisível (a mesma ideia do app-familia, `n8n/src/filtrar-evento.js` e `n8n/src/resumo-montar.js` no material de referência), e o filtro descarta o que começa com ela. Cobre o caso de o aviso chegar antes de o identificador ser guardado;
  3. o prefixo visível, que também é conferido. Cobre o caso de o WhatsApp tirar o caractere invisível.
  Se as mensagens enviadas pelo robô voltam ou não como aviso: a confirmar na documentação; as travas valem nos dois casos.
- **Disjuntor contra laço.** Mesmo com as travas, há um teto de mensagens do robô por minuto e por hora. Passou do teto, o robô entra em "só app" e avisa o dono. É a proteção do número pessoal.
- **Quem escreveu.** Mensagem "enviada por mim" (e que não é do robô) é do dono do número, tenha sido digitada no celular ou no WhatsApp Web. As outras são identificadas pelo registro de participantes que `whatsapp-na-vps` montou no cadastro. Participante desconhecido (alguém que entrou no grupo depois) é ignorado. O WhatsApp pode entregar o autor como número ou como identificador anônimo; o aviso pode trazer os dois. A confirmar na documentação.
- **A reação ✅ é a prova de que entrou.** Sem ✅, não foi anotado. Por isso o robô não precisa confirmar com texto longo, e uma mensagem perdida numa queda fica visível para quem escreveu.
- **A linha curta não é a resposta do chat.** O motor devolve uma frase pronta pensada para o app. Para o grupo, a linha é montada a partir das ações feitas (nome, dia, hora), com no máximo duas ações e "e mais N". A frase completa continua indo para a conversa do app.
- **Histórico não é pedido.** Ao parear, ou depois de uma queda, a Evolution pode entregar mensagens antigas. Só são tratadas as mensagens enviadas depois do cadastro do grupo e há menos de 6 horas; mais velhas que isso são descartadas sem gravar.
- **"Amanhã" conta a partir da hora em que a mensagem foi escrita**, não da hora em que chegou. Uma mensagem de 23h50 entregue 00h10 mudaria de dia. Hoje `receive` monta o "agora" na hora em que roda; esta tarefa precisa que ele aceite a hora de envio. Não está em `costuras.md`.
- **Responder citando.** No grupo, o par pode responder à pergunta que o robô fez ao outro. O plano de `cerebro-do-robo` diz que um "sim" de quem não é o dono da pergunta não vale. Para o grupo, a regra proposta é: resposta que cita a pergunta do robô vale para aquela pergunta, venha de quem vier; "sim" solto continua valendo só para a pergunta de quem escreveu. Isso usa o campo `replyTo` de `receive`, criado em `cerebro-do-robo`. Confirmado pelo usuário em 17/12/2026, e vale também no app (tocar na pergunta).
- **Decisões da Entrega 1 que valem aqui (17/12/2026).** No app, mensagem que o robô não entendeu ou que deu erro fica só com um X, sem texto. No grupo, por decisão do usuário (pergunta 5): mensagem não entendida fica sem reação nenhuma (o grupo tem conversa que não é para o robô), e erro numa mensagem que ele ia tratar ganha a reação ❌. Qualquer um dos dois desfaz. Todo compromisso é dos dois, menos o dito como de uma pessoa só. A pergunta do robô vale 1 hora.
- **Mensagens em ordem.** Duas mensagens seguidas do casal precisam ser tratadas na ordem em que foram escritas (a segunda pode ser o "sim" da primeira). A rota responde à Evolution na hora e trata as mensagens do grupo uma por vez, em fila na memória. Se o servidor reiniciar no meio, a mensagem em andamento se perde; a falta do ✅ mostra isso.
- **Edição.** O WhatsApp passou a cifrar edições e a Evolution nem sempre consegue ler o texto novo; às vezes chega só "esta mensagem foi editada" (lição registrada em `n8n/src/filtrar-evento.js`, no material de referência). Quando o texto novo vem, o robô desfaz e refaz, desde que nada tenha sido mexido; quando não vem, marca "confira" e avisa o autor por push. A confirmar na documentação quais avisos chegam em cada caso.
- **Apagar não desfaz**, por decisão do roadmap. O que este plano acrescenta: a mensagem fica marcada como apagada na conversa do app, e uma pergunta em aberto nascida dela é cancelada sem gravar o palpite (quem apagou desistiu).
- **O grupo é conversa entre duas pessoas.** No chat do app tudo é dito ao robô; no grupo, não. Regras a mais só para o grupo: mensagem sem nada para anotar fica sem resposta nenhuma; dúvida em conversa solta não vira pergunta, vira item "confira" com aviso silencioso ao autor; há um teto de perguntas do robô por hora.
- **Mensagens temporárias e de "ver uma vez" chegam embrulhadas**; o filtro desembrulha. Foto ou vídeo com legenda: só a legenda é lida, como texto; a imagem é ignorada (leitura de foto está fora do escopo). O áudio é transcrito e tratado como texto (decisão do usuário em 17/12/2026); o voto numa enquete de tarefas do robô é tratado por `resumo-no-grupo`. Figurinha, reação, enquete de outra pessoa e localização são descartados em silêncio.
- **Áudio.** Só áudio de quem está no cadastro, enviado depois do cadastro e dentro do limite de duração (valor de partida: 2 minutos) é baixado; o resto é ignorado sem baixar. O arquivo fica só na memória e é jogado fora depois da transcrição. A transcrição passa pelo mesmo caminho do texto, com a mesma regra de confiança; como nomes e números saem errados com frequência, toda ação nascida de áudio responde com a linha do que foi entendido, para a pessoa conferir e usar o "desfaz". Cada transcrição soma em `AiUsage` com o motivo "áudio" e aparece na aba "Uso da IA". O serviço de transcrição é escolhido na Missão 1; o primeiro candidato é a IA que o app já usa (Gemini), para não abrir outra conta. Num núcleo só, um áudio é tratado por vez.
- **O que nasce no grupo e o robô diz depois também vai ao grupo.** Quando uma pergunta feita no grupo vence e o palpite é gravado, a fala do robô (`announce`) sai também no grupo, numa linha. O que nasceu no app fica só no app.
- **Sem sinal ou em "só app", o robô não escreve.** Antes de reagir ou responder ele consulta a pergunta única "o grupo está ativo?" de `whatsapp-na-vps`.
- **O placar das frases vale para o grupo.** As frases de grupo entram no arquivo de `frases-de-teste` e rodam em `npm run eval:bot`; o número de "falou quando devia ficar quieto" é o que mais importa aqui.
- **Verificação "build" no backend**: não há etapa de build; "verify: build" é o `npm test` inteiro passando em `calendario-web/backend`.

## Perguntas em aberto

**Respostas do usuário na segunda rodada (17/12/2026).** Onde o texto deste plano disser outra coisa, vale o que está aqui.

- 1: **(B) áudio entra: é transcrito por IA e o texto vai para o motor** (antes A). Já no plano: Missões 14b, 14c e 14d, UC21 e UC22 (áudio curto vira ação; áudio longo demais, vazio ou com falha não vira nada e não reage). A Missão 1 (pesquisa) passa a incluir como baixar o áudio e a escolha do serviço de transcrição.
- 2: **emoji 🤖 mais um nome trocável em Configurações** (antes só o emoji). Já no plano: Missões 3 e 17b, UC23 (trocar o nome não faz o robô ler a própria fala).
- 3: (A) o par responde citando a pergunta. 4: (A) edição desfaz e refaz. 5: (A) sem reação quando não entendeu; ❌ no erro. Já eram os valores do plano.
- Vem de `resumo-no-grupo`: o voto numa enquete de tarefas é uma entrada nova do grupo.

1. **Áudio entra?** Ninguém pediu; no WhatsApp é comum.
   - A. Não: áudio é ignorado em silêncio (recomendado para esta entrega). Custo: nenhum. Quem manda áudio não vê o ✅ e entende que não entrou.
   - B. Sim: o áudio é transcrito por IA e o texto entra no motor. Custo: 3 a 4 missões, um gasto de IA por áudio, baixar o arquivo pela Evolution na máquina de um núcleo, e erros de transcrição em nomes e números.
   - C. Não, mas o robô reage com ❓ no áudio, para deixar claro que não ouviu. Custo: 1 missão pequena; uma reação automática a mais no número pessoal para cada áudio do grupo.
   - Valor provisório: A.
2. **Qual é o prefixo visível do robô?** Aparece em toda linha dele, para vocês dois e para sempre.
   - A. Só o emoji 🤖 (recomendado). Custo: nenhum; curto e fácil de reconhecer.
   - B. Um nome, como "Robô:" em negrito. Custo: nenhum; ocupa mais da linha curta.
   - C. Um nome escolhido por vocês, trocável em Configurações. Custo: 1 missão de tela; trocar o nome não pode quebrar a trava de reconhecer a própria fala.
   - Valor provisório: A. Em mensagem de várias linhas, o prefixo vai uma vez, na primeira.
3. **O par pode responder à pergunta que o robô fez ao outro?**
   - A. Sim, quando responde citando a pergunta do robô (recomendado). Custo: 1 missão e uma entrada a mais em `receive`.
   - B. Não: só quem escreveu a mensagem original responde. Custo: nenhum; no grupo vai parecer que o robô ignorou a resposta do par.
   - C. Sim, qualquer "sim" de qualquer um dos dois vale para a pergunta mais recente do grupo. Custo: nenhum de código; um "sim" de outra conversa pode confirmar coisa errada.
   - Valor provisório: A.
4. **Quando alguém edita uma mensagem que o robô já tratou, o que ele faz?**
   - A. Desfaz e refaz com o texto novo, se ninguém mexeu no item; senão marca "confira" (recomendado). Custo: 1 missão.
   - B. Não mexe; marca o item "confira" e avisa o autor. Custo: quase nenhum; corrigir um erro de digitação no grupo não corrige o item.
   - C. Ignora edições. Custo: nenhum; o item fica com o texto antigo sem ninguém saber.
   - Valor provisório: A, com B como corte se a Evolution não entregar o texto editado.
5. **No grupo, o que o robô faz com a mensagem que não entendeu ou que deu erro?** Pergunta nova (17/12/2026).
   - A. Não entendeu: nenhuma reação. Deu erro em algo que ele ia tratar: reação ❌ (recomendado). Custo: nenhum.
   - B. Reação ❌ nos dois casos, como no app. Custo: nenhum; toda conversa que não é para o robô ganharia um ❌.
   - C. Nenhuma reação nos dois casos. Custo: nenhum; quando dá erro, ninguém fica sabendo.
   - Valor provisório: A.

## Onde cada coisa mora

- **Entender e executar** — reaproveitar `receive`, de `services/bot/` (`cerebro-do-robo`), sem regra de negócio nova fora dele.
- **Hora de envio e "em resposta a"** — estender `receive` com essas duas entradas opcionais.
- **Desfazer** — reaproveitar `undo`, de `services/bot/`.
- **Fala iniciada pelo robô** — reaproveitar `announce`; estender para repetir no grupo o que nasceu no grupo.
- **Porta, segredo, filtro "é do grupo", sinal** — reaproveitar a rota `POST /api/bot/whatsapp` e `services/whatsapp/filter`, de `whatsapp-na-vps`.
- **Ler o aviso de mensagem** (texto, legenda, embrulhos, autor bruto, hora, identificador, "em resposta a", nova, editada ou apagada) — estender `services/whatsapp/filter`. Função pura. O molde é `n8n/src/filtrar-evento.js` do material de referência, reescrito.
- **Quem escreveu** — reaproveitar `WhatsappLink` (participantes e dono), de `whatsapp-na-vps`.
- **Enviar texto ao grupo** — reaproveitar `sendToGroup`, de `whatsapp-na-vps` (prefixo, marca, trava de destino, identificador guardado).
- **Áudio** — novo, `services/whatsapp/audio` (limites, baixar pela Evolution, transcrever); estender `services/whatsapp/evolutionClient` com a chamada de baixar mídia e `services/aiService.js` com a transcrição; somar em `AiUsage` (`cerebro-do-robo`).
- **Nome do robô** — campo novo em `WhatsappLink`; `sendToGroup` monta o prefixo com ele; a tela é um campo no cartão do WhatsApp em Configurações.
- **Reagir e responder citando** — estender `services/whatsapp/evolutionClient` com essas duas chamadas. O molde da reação é `n8n/src/montar-reacao.js` do material de referência.
- **Ligação entre o aviso e o motor** (fila em ordem, mensagens velhas, tetos, o que responder) — novo, `services/whatsapp/groupInbox`.
- **Linha curta a partir das ações** — nova, função pura, em `services/whatsapp/`, ao lado das frases prontas de `services/bot/`.
- **Registro da mensagem** — reaproveitar `BotMessage` (`cerebro-do-robo`), que já tem a origem e o identificador único; estender com "apagada no grupo", "editada" e o identificador da linha que o robô mandou em resposta.
- **Pergunta em aberto** — reaproveitar `BotPending`.
- **Aviso silencioso ao autor** ("confira", edição não lida) — reaproveitar `schedule` da fila com os tipos `G.confira` e `G.pergunta`, de `catalogo-completo`.
- **Frases de teste do grupo** — estender `calendario-web/backend/evals/` (`frases-de-teste`).
- **Etiqueta "do grupo" na conversa** — reaproveitar o que `chat-inicio` fez em `calendario-web/frontend/src/features/inicio/`; estender só o texto de "apagada no grupo" e "editada".

## Plano de testes

Todos com jest em `calendario-web/backend`, banco em memória, a IA trocada por resposta de mentira (como em `cerebro-do-robo`) e a Evolution trocada por respostas de mentira.

| Caso | O que prova | Onde | Missão |
|---|---|---|---|
| UC1 | O filtro lê texto simples, texto longo, legenda de foto, mensagem temporária e de "ver uma vez"; figurinha, reação e enquete de outra pessoa viram "descartar"; áudio vira "transcrever"; voto em enquete do robô vira "voto" | unitário de `filter` | 2 |
| UC2 | Mensagem do robô é descartada por cada uma das três travas sozinha (identificador guardado, marca invisível, prefixo) | unitário e integração | 3 |
| UC3 | "Enviada por mim" sem marca é do dono do número; participante cadastrado é o par; desconhecido é ignorado | integração | 4 |
| UC4 | Mensagem do grupo chega ao motor com origem, autor, texto, identificador e hora de envio; a mesma entregue duas vezes grava uma vez | integração da rota, com supertest | 5 |
| UC5 | Duas mensagens seguidas são tratadas na ordem em que foram escritas | integração | 5 |
| UC6 | Mensagem de antes do cadastro, ou com mais de 6 horas, é descartada sem gravar | integração | 6 |
| UC7 | "Amanhã", escrito às 23h50 e entregue 00h10, cai no dia certo | integração | 6 |
| UC8 | Ação feita: uma reação ✅ na mensagem original e uma linha curta com prefixo; duas ações cabem na linha; cinco viram "e mais 3" | unitário da linha curta e integração | 7 |
| UC9 | Pergunta: uma mensagem citando a original, sem ✅; nada entendido: nenhuma reação e nenhum texto | integração | 7 |
| UC10 | Resposta citando a pergunta do robô vale, venha de quem vier; "sim" solto do par não vale para a pergunta do outro | integração | 8 |
| UC11 | "Desfaz" citando a linha do robô desfaz aquela mensagem; "desfaz" solto desfaz a última de quem escreveu | integração | 9 |
| UC12 | Edição com texto novo e item intacto: desfaz e refaz; item já mexido: fica como está e ganha "confira"; edição sem texto: "confira" e aviso ao autor | integração | 10 |
| UC13 | Apagada: nada é desfeito, a mensagem fica marcada, a pergunta nascida dela é cancelada sem gravar palpite | integração | 11 |
| UC14 | Teto por minuto e por hora estourado: o robô para, entra em "só app" e um aviso vai para o dono | integração | 12 |
| UC15 | Em "só app" ou sem sinal, nada é lido nem enviado | integração | 12 |
| UC16 | Dúvida em conversa solta vira "confira" com aviso silencioso, não pergunta; o teto de perguntas por hora é respeitado | integração | 13 |
| UC17 | Pergunta nascida no grupo que vence: a fala do robô sai também no grupo; a nascida no app, não | integração | 14 |
| UC18 | Frases do grupo no placar: sinais ("saindo da academia" marca o hábito de quem escreveu; "amanhã vou na academia" não marca) e conversa que deve ser ignorada | `npm run eval:bot` e teste com a IA de mentira | 15 |
| UC19 | A conversa do app devolve as falas do grupo com origem, autor e as marcas "apagada" e "editada" | integração de `GET /api/bot/conversation` | 16 |
| UC20 | O rótulo da fala ("do grupo", "apagada no grupo", "editada", "de áudio") | vitest, função pura em `inicioUtils.js` | 17 |
| UC21 | Áudio curto do dono ou do par é baixado, transcrito e entra no motor como texto; o uso soma em `AiUsage`; áudio acima do limite, de desconhecido ou de antes do cadastro é ignorado sem baixar; o arquivo não fica guardado | integração, com a Evolution e a transcrição de mentira | 14b, 14c |
| UC22 | Transcrição vazia ou com falha não cria nada e não reage; ação nascida de áudio responde com a linha do que foi entendido | integração | 14c, 14d |
| UC23 | Trocar o nome do robô muda o prefixo das mensagens novas e não faz o robô tratar a própria fala, nem a antiga nem a nova | integração | 3, 17b |

## Missões

Missões de pesquisa e de verificação em uso real não têm teste automático: nelas "verify: build" quer dizer "nada do que existe quebrou".

- [~] Missão 1 (parte de documentação feita em 19/12/2026, em `pesquisa.md`; a conferência nos avisos de verdade espera o pareamento): Pesquisa — com o número já pareado, registrar o formato real dos avisos de mensagem nova, editada, apagada, com foto, temporária e de áudio; como vem o autor; se as mensagens enviadas pela Evolution voltam como aviso; como reagir e como responder citando. Registrar em `docs/tasks/robo-no-grupo/pesquisa.md`, sem copiar texto de conversa real — verify: build
- [x] Missão 2: Backend — o filtro lê a mensagem do grupo: texto, legenda, embrulhos, autor bruto, hora, identificador e "em resposta a" — verify: test (UC1)
- [x] Missão 3: Backend — o robô não lê a si mesmo: identificador guardado, marca invisível e prefixo (o 🤖 seguido do nome escolhido; a trava olha o emoji e a marca, nunca o nome) — verify: test (UC2)
- [x] Missão 4: Backend — quem escreveu: dono do número e par, pelo identificador gravado no cadastro do grupo (`whatsapp-na-vps`); desconhecido ignorado — verify: test (UC3)
- [x] Missão 5: Backend — a mensagem do grupo entra no motor, uma por vez e em ordem, sem tratar a repetida — verify: test (UC4, UC5)
- [x] Missão 6: Backend — `receive` aceita a hora de envio; mensagens velhas e de antes do cadastro ficam de fora — verify: test (UC6, UC7)
- [x] Missão 7: Backend — a resposta no grupo: ✅ e linha curta quando fez, pergunta citando quando falta dado, silêncio no resto — verify: test (UC8, UC9)
- [x] Missão 8: Backend — responder citando: `receive` aceita "em resposta a" e a resposta do par vale para a pergunta citada — verify: test (UC10)
- [x] Missão 9: Backend — "desfaz" pelo grupo, citando ou solto — verify: test (UC11)
- [x] Missão 10: Backend — mensagem editada: desfazer e refazer, ou "confira" — verify: test (UC12)
- [x] Missão 11: Backend — mensagem apagada: marcar na conversa e cancelar a pergunta nascida dela — verify: test (UC13)
- [x] Missão 12: Backend — tetos de mensagens do robô, disjuntor para "só app" e respeito ao "grupo ativo?" — verify: test (UC14, UC15)
- [x] Missão 13: Backend — regras só do grupo: dúvida em conversa solta vira "confira" silencioso; teto de perguntas por hora — verify: test (UC16)
- [x] Missão 14: Backend — o que nasceu no grupo e o robô diz depois também sai no grupo — verify: test (UC17)
- [x] Missão 14b: Backend — áudio: baixar o arquivo pela Evolution, com limite de duração e de tamanho, sem guardar o arquivo depois — verify: test (UC21)
- [x] Missão 14c: Backend — áudio: transcrever por IA, somar o uso em `AiUsage` com o motivo "áudio", e entregar o texto ao motor como uma mensagem comum; transcrição vazia ou falha não reage — verify: test (UC21, UC22)
- [x] Missão 14d: Backend — áudio: ação nascida de áudio responde com a linha do que foi entendido, para a pessoa conferir nomes e números — verify: test (UC22)
- [x] Missão 15 (frases 46 a 53 e a contagem "falou quando devia ficar quieto" feitas; a rodada do placar com a IA de verdade fica para quando o usuário autorizar o gasto): Backend — frases de grupo no arquivo de frases de teste (sinais do dia a dia e conversa a ignorar) e rodada do placar — verify: test (UC18)
- [x] Missão 16: Backend — a conversa do app devolve as marcas "apagada" e "editada" das falas do grupo — verify: test (UC19)
- [x] Missão 17: Frontend — rótulos "do grupo", "apagada no grupo", "editada" e "de áudio" na conversa da tela inicial — verify: test (UC20)
- [x] Missão 17b: Full-stack — campo "nome do robô" em Configurações, guardado no registro da ligação e usado depois do 🤖 nas mensagens do grupo — verify: test (UC23)
- [ ] Missão 18: Frontend — conferir a conversa com falas do grupo nas duas contas e no Android — verify: build
- [ ] Missão 19: Verificação — três dias de uso real no grupo, anotando o que o robô fez, o que deixou passar e quando falou sem dever; ajustar tetos e faixas — verify: build

## Notas da execução (19/12/2026)

Onde o plano estava defasado, vale o código; o que foi decidido dentro do que o plano deixava aberto:

- **As linhas do robô não voltam como `messages.upsert`** (pesquisa, `emitOwnEvents: false`): saem só como `send.message`, que o tratamento descarta. As três travas ficam, para outro aparelho do dono.
- **A edição chega em dois avisos** (`messages.edited` e `messages.update`); o refeito ganha o identificador `<id>#<resumo do texto>`, e o segundo aviso para nele. A fala refeita aparece na conversa como uma fala nova, "editada"; a antiga fica desfeita.
- **"Desfaz" no grupo** é lido pelo código (sem IA) e fica gravado como fala (a mesma entregue duas vezes não desfaz outra). Passados 3 dias: "desfaça pelo app".
- **Recusa** ("isso eu ainda não faço"): a frase vai no grupo, citando a mensagem.
- **Dúvida em conversa solta**: o item é gravado com "confira" e o grupo vê só o ✅, sem linha; o aviso vai em silêncio para quem escreveu (`G.confira`).
- **Tetos de partida**: 10 saídas por minuto e 40 por hora (textos e reações); 4 perguntas por hora; áudio até 2 minutos e 3 MB. O disjuntor liga o "só app" forçado (desligar à mão zera a contagem) e avisa o dono com o tipo novo `G.robo-pausado`.
- **`chat-inicio` não mostrava de onde veio a fala** (o plano dizia que sim): o rótulo "do grupo" entrou na Missão 17, junto dos outros.
- **Áudio no "Uso da IA"**: `readUsage` devolve `audioCalls`, e o cartão mostra "(N de áudio)".
- **Pendente**: a parte da Missão 1 que olha avisos de verdade, as Missões 18 e 19 (esperam o pareamento) e a rodada do placar com a IA de verdade (`npm run eval:bot`, gasto de IA).

## Como saber que ficou pronto

1. A Maria escreve no grupo "dentista quinta 15h". Em alguns segundos aparece ✅ na mensagem dela e uma linha "🤖 Dentista, qui … às 15h". O compromisso está no Calendário e a conversa do app mostra a fala dela com "do grupo".
2. O Victor escreve "saindo da academia": ✅ e uma linha; o hábito dele aparece feito na faixa "hoje". Em seguida escreve "amanhã vou na academia": nenhuma reação, nada marcado.
3. Alguém escreve "aniversário da Ana amanhã": o robô pergunta, citando, se é todo ano. O outro responde "sim" citando a pergunta: ✅ e o compromisso vira anual.
4. Os dois conversam de outro assunto por alguns minutos ("que horas você chega?", "kkk"): o robô não reage nem escreve.
5. Responder "desfaz" à linha do dentista: o compromisso some e o robô confirma numa linha.
6. A Maria manda um áudio de 10 segundos: "marca dentista quinta às três da tarde". Aparece ✅ e a linha "🤖 … Dentista, qui … às 15h". Um áudio de 5 minutos: nada acontece. Na aba "Uso da IA" aparece a transcrição contada.
7. Trocar o nome do robô em Configurações: a próxima linha dele sai com o nome novo depois do 🤖, e ele continua sem responder a si mesmo.
8. Conferir, olhando o grupo, que o robô não respondeu a nenhuma linha dele mesmo, e que não mandou nada a nenhuma outra conversa do número.

## Riscos

- **O robô responde a si mesmo.** Corte: três travas mais o disjuntor, que desliga o grupo e avisa o dono.
- **O robô fala demais e o grupo vira um painel de automação.** Corte: teto de perguntas por hora; se ainda incomodar, no grupo ele só reage (✅ ou nada) e as perguntas vão por push.
- **O robô anota conversa que não era pedido.** Corte: subir o corte de confiança só para a origem grupo; tudo tem "desfaz".
- **A Evolution não entrega o texto das edições.** Corte: opção B da pergunta 4 (só "confira").
- **O autor chega de um jeito que o cadastro não previu.** Corte: mensagem de autor desconhecido é ignorada e anotada no registro do WhatsApp, sem o texto; refaz-se o "quem é quem" no cartão do WhatsApp.
- **`receive` não ganha as duas entradas novas.** Corte: sem hora de envio, mensagens com mais de 10 minutos de atraso são descartadas em vez de tratadas; sem "em resposta a", vale a opção B da pergunta 3.
- **Mensagem perdida num reinício do servidor.** Corte: aceito; a falta do ✅ avisa quem escreveu.
- **A linha curta e a reação contam como automação para o WhatsApp.** Risco aceito pelo usuário. Corte: tetos; último recurso, só a reação.
- **A transcrição erra nomes, horas e valores.** Corte: a linha do que foi entendido em toda ação de áudio, e o "desfaz"; se errar demais, áudio passa a virar só pergunta ("entendi X, confirma?").
- **Áudio pesa no único núcleo ou no gasto de IA.** Corte: limite de duração, um por vez, e o número aparece na aba "Uso da IA"; último recurso, desligar o áudio por um interruptor.
- **Custo de IA sobe**, porque o grupo tem mais conversa que o chat. Corte: mensagens muito curtas e sem palavra de ação ("kkk", "ok", emoji) são descartadas pelo código antes da IA; medir no placar.

## Entrega para as próximas

Conferido com `costuras.md`:

- `POST /api/bot/whatsapp` — está em `costuras.md` como desta tarefa; a porta foi criada em `whatsapp-na-vps` e aqui entra o tratamento das mensagens.
- `receive`, `undo`, `announce`, `BotMessage`, `BotPending` — usados com os nomes de lá.

Não estão em `costuras.md` e precisam entrar:

- Uma entrada opcional em `receive`: a hora em que a mensagem foi enviada. A outra, `replyTo`, já está em `costuras.md` e vem de `cerebro-do-robo`.
- `services/whatsapp/audio` e o campo "nome do robô" em `WhatsappLink`.
- Campos novos em `BotMessage`: apagada no grupo, editada, identificador da resposta enviada ao grupo.
- `services/whatsapp/groupInbox` e a função da linha curta.
- Reagir e responder citando, em `evolutionClient`.

Para `resumo-no-grupo`: os tetos de mensagens do robô e o disjuntor já existem e contam também as mensagens automáticas; as respostas ao resumo ("paguei o aluguel") entram pelo caminho normal desta tarefa.

## Aparência

Segue a ordem de [visual.md](../../roadmaps/app-ativo/visual.md): capturas "antes", protótipo, construção, movimento, acabamento e revisão final. Skills além do padrão nesta tarefa: só as do padrão. A tarefa só fica pronta com as capturas "depois" e sem achado que bloqueie.

## Fora do escopo

- Ler a conversa privada do casal ou qualquer outro grupo.
- Apagar uma mensagem no grupo para desfazer (decisão do roadmap).
- Leitura de foto, comprovante ou documento.
- Áudio (salvo resposta B na pergunta 1).
- Mostrar no grupo o que foi escrito no chat do app.
- O resumo da manhã e os assuntos do casal no grupo (`resumo-no-grupo`).
- Comandos para o PC (ideia do Hermes, depois do roadmap).
- Responder consultas ("o que tem pra amanhã?"), que o motor ainda não faz.
