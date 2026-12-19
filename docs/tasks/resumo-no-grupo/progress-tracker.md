# Tarefa: O resumo da manhã e os assuntos do casal também no grupo

**Status**: Em execução (código pronto; falta a conferência no grupo real e a semana de uso) · **Tipo**: Full-stack · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 3 · **Depende de**: robo-no-grupo, avisos-essenciais (e, por meio delas, whatsapp-na-vps, fila-de-avisos; usa também o que catalogo-completo deixar pronto para contas e resumo semanal)

Palavras usadas neste plano:

- **Mensagem automática**: a que o robô manda ao grupo sem ninguém ter escrito antes (o resumo, por exemplo). É diferente da resposta do robô a uma mensagem de alguém.
- **Assunto do casal**: algo que interessa aos dois e não expõe nada de um só: compromissos do dia, conta que vence, a semana em números.
- **Aviso pessoal**: o push que cada um recebe no próprio celular, com as coisas dele (hábito, tarefa, humor do parceiro). Esses não vão ao grupo. A exceção, decidida pelo usuário em 17/12/2026, são as tarefas do dia, que vão ao grupo numa enquete em que votar marca a tarefa como feita.
- **Dono do número**: a pessoa cujo WhatsApp o robô usa.

## Problema

O resumo da manhã chega a cada um por push, no próprio celular, com o dia de cada um. Falta o lugar onde os dois veem a mesma coisa ao mesmo tempo: o grupo, onde o casal já está e onde dá para responder ali mesmo ("paguei o aluguel"). Mas o robô fala pelo número pessoal de um dos dois, e muita mensagem automática saindo desse número é o tipo de comportamento que leva o WhatsApp a restringi-lo. O difícil desta tarefa não é mandar; é mandar pouco, na hora certa, e nunca o que é pessoal.

## Como funciona hoje

Caso concreto: quinta-feira, o casal tem dentista às 15h e a conta de luz vence hoje.

1. No código de hoje não existe resumo da manhã. O que existe é um lembrete por compromisso, às 8h de São Paulo (`calendario-web/backend/src/server.js:21-27`; na Vercel, o agendamento de `vercel.json` que chama `api/cron/event-reminders.js`).
2. Esse lembrete só sai para compromissos que estão a exatamente 5, 3 ou 1 dia (`calendario-web/backend/src/services/reminderService.js:8` e `:65-67`), com o texto "é em N dias" (`:75`). O dentista de hoje não gera aviso nenhum no dia.
3. Ele sai só pelo push do navegador (`reminderService.js:90-93`), para quem criou o compromisso e para os convidados que aceitaram (`:18-46`).
4. A conta de luz não gera aviso: nada lê as despesas para avisar de vencimento.
5. O "resumo da semana" é uma tela (`/app/resumo`, em `calendario-web/frontend/src/App.jsx:56`), montada por `calendario-web/backend/src/controllers/weeklySummaryController.js`; ninguém é avisado dela.
6. Nada vai para o WhatsApp: o envio que existia foi retirado no commit `1e616da`.
7. Quando esta tarefa começar, o que já existirá, pelas tarefas anteriores:
   - o aviso `H.manha`, às 7h, por pessoa, pela fila, e a função `buildMorningSummary`, que devolve o resumo em linhas separadas (`avisos-essenciais`);
   - as linhas de contas e os textos de `H.semanal` e `H.previa` (`catalogo-completo`);
   - o envio ao grupo com prefixo, marca invisível e trava de destino (`sendToGroup`), a pergunta "o grupo está ativo?" e o modo "só app" (`whatsapp-na-vps`);
   - os tetos de mensagens do robô e o disjuntor, e o tratamento de quem responde no grupo (`robo-no-grupo`);
   - o relógio de minuto, `services/clock.js` (`servidor-na-vps`).

## Resultado

- Toda manhã em que há algo para dizer, o grupo recebe uma mensagem só, com o prefixo do robô: a agenda do dia dos dois, as contas que vencem hoje ou venceram sem baixa, e uma linha final convidando a responder ali mesmo.
- Dia sem nada: o grupo não recebe nada.
- Uma vez por semana, o resumo da semana do casal também vai ao grupo.
- No fim da tarde, se uma conta do casal que vence hoje continua aberta, o grupo recebe uma cobrança curta. Uma por dia, no máximo.
- Nenhum aviso pessoal vai ao grupo: hábito de cada um, humor do parceiro, perguntas do robô, incentivo. As tarefas do dia de cada um vão, uma vez, como enquete (uma por pessoa), logo depois do resumo da manhã.
- Os dois continuam recebendo o push de cada um, como antes. O dono do número depende do push, porque o WhatsApp não toca para mensagens que saem do próprio número.
- Há um teto diário de mensagens automáticas, uma distância mínima entre elas, silêncio à noite e validade: resumo atrasado não é enviado.
- Em Configurações, no cartão do WhatsApp, dá para desligar o resumo no grupo e mudar o horário.
- Sem sinal, em "só app" ou com o disjuntor aberto, nada é enviado e nada fica acumulado para sair depois.

## Decisões já tomadas

- O grupo de WhatsApp fica com as respostas do robô, o resumo e os assuntos do casal.
- As notificações pessoais não vão para o grupo: 30 a 40 mensagens automáticas por dia no número pessoal aumentariam o risco de restrição, e o grupo é dos dois.
- O dono do número recebe os avisos por push do app, porque o WhatsApp não toca para as próprias mensagens.
- Toda linha do robô leva um prefixo visível; existe o modo "só app".
- Todo aviso carrega um fato novo ou uma janela de tempo; nada de "bom dia" vazio.
- O fato vem do banco. No grupo o texto é fixo, montado pelo código.
- Silêncio à noite: o padrão por pessoa agora é das 22h às 4h30 (decisão do usuário em 17/12/2026). Para as mensagens automáticas no grupo, este plano mantém 22h às 7h, porque o grupo é dos dois e nada ali é aviso de hora marcada.
- Desde a Entrega 1, todo compromisso é dos dois, menos o dito como de uma pessoa só (`Event.onlyFor`). O que é só de uma pessoa fica fora do resumo do grupo.
- Dia e hora em horário de São Paulo, por `utils/dayKey.js`. O relógio roda na VPS, a cada minuto.
- Risco aceito pelo usuário: uma restrição do WhatsApp cairia no número pessoal.

## Restrições e notas

- **Limites para não parecer automação em massa** (valores de partida, num lugar só, fáceis de trocar):
  - no máximo 5 mensagens automáticas por dia no grupo (eram 3, antes de as enquetes de tarefas entrarem), sem contar as respostas a mensagens de alguém;
  - pelo menos 30 minutos entre duas mensagens automáticas; a exceção é o "pacote da manhã": o resumo e as enquetes de tarefas saem juntos, com alguns segundos entre eles;
  - no máximo uma enquete por pessoa e por dia, com até 10 tarefas (limite da Evolution); o que passar disso fica só no app;
  - nada entre 22h e 7h;
  - uma mensagem por assunto: o resumo é um texto só, não várias mensagens seguidas;
  - o horário varia alguns minutos a cada dia (7h00 a 7h06), para não sair sempre no mesmo segundo;
  - sem endereços de site no texto;
  - destino sempre o grupo cadastrado, pela trava de `sendToGroup`;
  - três falhas seguidas de envio, ou resposta da Evolution que indique restrição, abrem o disjuntor: o grupo é desligado ("só app") e o dono é avisado por push.
  O que o WhatsApp considera abuso não é publicado; esses números são cautela, não garantia. A confirmar na pesquisa da missão 1 o que há de relato e o que a Evolution devolve num número restrito.
- **O grupo não é uma pessoa, e a fila é por pessoa.** O `NotificationJob` tem dono; se o resumo do grupo fosse dois avisos da fila, sairia em dobro. Por isso há um registro próprio, um por assunto e por dia, com chave única (proposta: `GroupPost`). A regra "nenhum aviso sai direto" continua valendo para os avisos às pessoas; a mensagem ao grupo é outra saída, com suas próprias travas.
- **`buildMorningSummary` é por pessoa.** Ele devolve as linhas do dia de uma pessoa, separadas. O resumo do grupo chama para os dois, junta os compromissos sem repetir, aproveita as linhas de contas e deixa de fora as linhas pessoais (hábitos e tarefas de cada um; as tarefas saem à parte, na enquete). Se as linhas não vierem identificadas por assunto, pede-se isso a `avisos-essenciais`.
- **A lista de assuntos do casal é fechada e mora num lugar só.** Um tipo novo de aviso nunca vai ao grupo por descuido: precisa ser acrescentado à lista. Humor do parceiro e qualquer coisa da família E ficam de fora por regra, mesmo que alguém peça depois "manda tudo". As tarefas do dia entraram na lista por decisão do usuário (17/12/2026), só no formato de enquete.
- **Validade.** O resumo da manhã vale até as 10h; a cobrança de conta, até as 21h; o resumo da semana, até a manhã seguinte. Se o WhatsApp esteve fora e voltou depois disso, a mensagem é descartada, não enviada atrasada.
- **A cobrança relê antes de enviar.** Às 18h o código confere de novo se a conta continua aberta; se alguém pagou (pelo app ou respondendo no grupo), não sai.
- **O par recebe duas vezes de manhã**: o push dele (o dia dele) e a mensagem do grupo (o dia do casal). São conteúdos diferentes, e o push não pode depender do WhatsApp estar de pé. Ver pergunta 2.
- **O resumo começa com a marca invisível e o prefixo**, para o robô não tratar o próprio resumo como mensagem de alguém. A linha final ("para dar baixa, respondam aqui") só aparece quando há conta ou compromisso a confirmar, como no app-familia (`n8n/src/resumo-montar.js`, no material de referência).
- **Quem responde ao resumo** ("paguei a luz") é tratado por `robo-no-grupo`, como qualquer mensagem. A única coisa que esta tarefa lê é o voto nas enquetes que ela mesma mandou.
- **A enquete de tarefas** (detalhes e riscos em [pesquisa.md](pesquisa.md)): cada opção é o título de uma tarefa aberta da pessoa naquele dia; títulos iguais ganham um número para ficarem diferentes, porque a enquete não aceita opções repetidas. O registro guarda qual opção é qual tarefa. Cada aviso de voto traz a escolha inteira da pessoa: o que entrou na escolha é marcado como feito, pela mesma ação que o robô usa; o que saiu é desmarcado, mas **só depois de conferir o placar** (`getPollVote`), porque uma falha de leitura do voto chega igual a "tirou o voto". Só vale voto de quem está no cadastro do grupo, e cada um só marca tarefa da própria enquete ou do par, como já pode fazer no app. Enquete de ontem não marca nada.
- **A enquete depende de a Evolution guardar mensagens.** Decidido pelo usuário em 18/12/2026: a Evolution guarda por no máximo 24 horas (regra em `whatsapp-na-vps`) e sai uma enquete nova a cada dia. Voto que chega numa enquete com mais de 24 horas não pode ser lido e não marca nada; a tarefa continua marcável pelo app. As missões 9b a 9d ainda esperam o teste no grupo real; a reserva continua sendo a reação com ✅ numa mensagem por tarefa.
- **O horário do grupo é do casal**, não de uma pessoa: o silêncio e a pausa individuais (`quietStart`, `quietEnd`, `pausedUntil`) valem para o push de cada um, não para o grupo. O grupo tem seu próprio horário e seu próprio liga e desliga.
- **Valores em dinheiro aparecem no grupo.** Existe a preferência "esconder valores" por pessoa (`calendario-web/backend/src/models/Settings.js:23`); no grupo os dois veem. Se qualquer um dos dois tiver essa preferência ligada, as contas saem sem o valor.
- **Verificação "build" no backend**: não há etapa de build; "verify: build" é o `npm test` inteiro passando em `calendario-web/backend`.

## Perguntas em aberto

**Respostas do usuário na segunda rodada (17/12/2026).** Onde o texto deste plano disser outra coisa, vale o que está aqui.

- 1: **(B) mais as tarefas**: resumo da manhã, resumo da semana, cobrança de conta às 18h e as tarefas do dia.
- 3: **as tarefas vão no formato de lista/enquete do WhatsApp, e responder a um item quer dizer "fiz essa tarefa hoje"** (antes A, tarefas fora do grupo). Já no plano: pesquisa na Missão 1, Missões 9b, 9c e 9d, UC17 e UC18. As enquetes contam no teto diário de mensagens automáticas. Pesquisa feita em 17/12/2026, em [pesquisa.md](pesquisa.md): dá para fazer na Evolution 2.3.8, com no máximo 10 opções por enquete (acima disso, mais de uma enquete). **Respondido em 18/12/2026:** a Evolution guarda as mensagens por no máximo 24 horas e a enquete é nova a cada dia. Lista vazia de voto não desmarca a tarefa sem conferir o placar, porque falha de leitura do voto chega igual.
- 2: (A) o resumo chega no celular e no grupo. Já era o valor do plano.

1. **O que conta como "assunto do casal" e vai ao grupo?**
   - A. Só o resumo da manhã e o resumo da semana. Custo: o menor; no máximo uma mensagem por dia e uma por semana; a conta que vence hoje aparece só de manhã.
   - B. Resumo da manhã, resumo da semana e uma cobrança às 18h se uma conta do casal que vence hoje continua aberta (recomendado). Custo: 1 missão a mais; até duas mensagens num dia comum.
   - C. Também o fechamento do dia e os marcos (sequência dos hábitos de casal, meta batida). Custo: 2 a 3 missões; quatro ou mais mensagens automáticas em alguns dias, encostando no teto.
   - Valor provisório: B.
2. **Quem não é o dono do número recebe o resumo duas vezes?**
   - A. Sim: o push com o dia dela e o grupo com o dia do casal (recomendado). Custo: nenhum; os dois recebem o mesmo tratamento e nada depende do WhatsApp.
   - B. Não: ela recebe só o do grupo. Custo: 1 a 2 missões; se o WhatsApp estiver fora ou o grupo silenciado, ela fica sem resumo, e as coisas pessoais dela precisariam de outro aviso.
   - C. O grupo só recebe resumo em dia com assunto dos dois (compromisso marcado para os dois ou conta); nos outros dias só o push. Custo: 1 missão; menos mensagens no grupo. Nota de 17/12/2026: a objeção antiga ("compromisso dos dois não existe no app") caiu; desde a Entrega 1 todo compromisso é dos dois, salvo o marcado como de uma pessoa só. Como quase todo dia terá compromisso dos dois, esta opção passa a se parecer com a A.
   - Valor provisório: A.
3. **As tarefas e os hábitos de cada um aparecem no resumo do grupo?**
   - A. Não aparecem (recomendado): o grupo fica com agenda e contas. Custo: nenhum.
   - B. Aparecem só como contagem ("Victor: 5 tarefas · Maria: 3"). Custo: quase nenhum; expõe um ao outro um número que hoje já é visível no app.
   - C. Aparecem por nome. Custo: nenhum de código; o resumo fica longo e traz o que o roadmap chamou de pessoal.
   - Valor provisório: A.

## Onde cada coisa mora

- **As linhas do resumo da manhã** — reaproveitar `buildMorningSummary`, de `services/notify/` (`avisos-essenciais`), com as linhas de contas que `catalogo-completo` acrescenta.
- **Os textos do resumo da semana** — reaproveitar o que `catalogo-completo` deixou pronto para `H.semanal`.
- **Contas do casal que vencem hoje** — reaproveitar a fonte de dinheiro de `services/notify/sources` (`catalogo-completo`).
- **Enviar ao grupo** — reaproveitar `sendToGroup`, de `services/whatsapp/` (`whatsapp-na-vps`); estender com o envio de enquete (`sendPoll`), sob as mesmas travas de destino.
- **Enquete de tarefas** — nova, em `services/whatsapp/groupPosts`: montar as opções a partir das tarefas abertas, guardar em `GroupPost` o identificador da enquete e o mapa opção → tarefa, e tratar o voto. A rota `POST /api/bot/whatsapp` (de `whatsapp-na-vps`) entrega o aviso de voto a este módulo; marcar e desmarcar usam a ação de tarefa de `services/actions/`.
- **"O grupo está ativo?" e o modo "só app"** — reaproveitar `isGroupActive`, de `whatsapp-na-vps`.
- **Tetos do robô e disjuntor** — reaproveitar os de `robo-no-grupo`; estender com o teto diário das mensagens automáticas.
- **Montar a mensagem do grupo** (juntar os dois, tirar o pessoal, pôr prefixo e linha final) — nova, função pura, em `services/whatsapp/groupPosts`. O molde é `n8n/src/resumo-montar.js` do material de referência, reescrito.
- **Lista fechada de assuntos do casal, com horário, validade e "ainda vale?"** — nova, no mesmo módulo.
- **Registro do que foi ou não enviado** — novo modelo `GroupPost`: espaço do casal, assunto, dia, chave única, texto, estado (pendente, enviado, descartado por limite, vencido, falhou), hora e identificador da mensagem no WhatsApp.
- **Rodada** — nova, registrada em `services/clock.js` (`servidor-na-vps`), ao lado da rodada da fila.
- **Liga, desliga e horário do grupo** — estender `WhatsappLink` (`whatsapp-na-vps`) com esses dois campos e as rotas `/api/whatsapp/*` com a gravação deles.
- **Aviso ao dono quando o disjuntor abre** — reaproveitar `schedule` da fila com o tipo `G.robo-sem-sinal`, de `whatsapp-na-vps`.
- **Tela** — estender o cartão do WhatsApp em `calendario-web/frontend/src/features/settings/` com o interruptor e o horário.

## Plano de testes

Todos com jest em `calendario-web/backend`, banco em memória e a Evolution trocada por respostas de mentira.

| Caso | O que prova | Onde | Missão |
|---|---|---|---|
| UC1 | Um assunto no mesmo dia gera um registro só, mesmo com a rodada passando várias vezes | integração | 2 |
| UC2 | A mensagem junta os compromissos dos dois sem repetir, em ordem de hora, com as contas, e começa com marca e prefixo | unitário da montagem | 3 |
| UC3 | Linhas pessoais (hábitos e tarefas de cada um) não entram no texto do resumo (as tarefas vão na enquete, UC17); com "esconder valores" ligado em qualquer um, as contas saem sem valor | unitário | 3 |
| UC4 | Dia sem compromisso e sem conta: nenhum registro e nenhum envio | integração | 3 |
| UC5 | Só os assuntos da lista viram mensagem; um tipo pessoal oferecido ao grupo é recusado | unitário | 4 |
| UC6 | Teto diário, distância mínima e silêncio à noite: a mensagem que passa do limite é descartada, não adiada para o dia seguinte | integração | 5 |
| UC7 | Validade: resumo das 7h com o WhatsApp voltando às 11h não é enviado | integração | 5 |
| UC8 | O minuto de envio varia dentro da janela e é o mesmo se a rodada repetir no mesmo dia | unitário | 5 |
| UC9 | Rodada: envia o que está na hora, marca como enviado, e não reenvia depois de um reinício do servidor | integração | 6 |
| UC10 | Sem sinal, em "só app" ou desligado em Configurações: nada é enviado e nada fica acumulado | integração | 6 |
| UC11 | Os avisos `H.manha` das duas pessoas continuam entrando na fila, com ou sem grupo | integração | 7 |
| UC12 | Cobrança das 18h: sai se a conta de hoje continua aberta; não sai se foi paga entre a manhã e as 18h | integração | 8 |
| UC13 | Resumo da semana: uma vez, no dia e hora certos | integração | 9 |
| UC14 | Três falhas seguidas, ou resposta de restrição, abrem o disjuntor e avisam o dono uma vez | integração | 10 |
| UC15 | Gravar o interruptor e o horário do grupo; só o espaço dono consegue | integração das rotas | 11 |
| UC16 | O texto que explica o estado do resumo no cartão ("Resumo no grupo às 7h", "Desligado", "Pausado: robô sem sinal") | vitest, função pura | 12 |
| UC17 | Enquete de tarefas: uma por pessoa com tarefa aberta no dia, cada opção ligada a uma tarefa; pessoa sem tarefa não gera enquete; acima do limite de opções, a lista é cortada com "e mais N"; conta no teto diário e respeita "grupo ativo?" | integração | 9b |
| UC18 | Voto do dono ou do par numa opção marca a tarefa como feita no dia, em nome de quem votou, e uma vez só; tirar o voto desmarca; voto de desconhecido, em enquete de outro dia ou em tarefa já feita pelo app não muda nada nem gera mensagem | integração | 9c, 9d |

## Missões

Missões de pesquisa e de verificação em uso real não têm teste automático: nelas "verify: build" quer dizer "nada do que existe quebrou".

- [x] Missão 1: Pesquisa — levantar o que se sabe sobre restrição de números por mensagem automática, o que a Evolution devolve quando o número está restrito ou o envio é recusado, e se há opção de atraso ou "digitando" no envio. **Enquete:** se a Evolution envia enquete, quantas opções cabem, se o aviso do voto chega com quem votou e com qual opção, e o que chega quando o voto é tirado. Conferir também como `buildMorningSummary` identifica cada linha. Registrar em `docs/tasks/resumo-no-grupo/pesquisa.md` e corrigir este plano; se a enquete não servir, voltar ao usuário antes das missões 9b a 9d — verify: build
- [x] Missão 2: Backend — registro `GroupPost`, com chave única por assunto e dia — verify: test (UC1)
- [x] Missão 3: Backend — montar a mensagem do resumo da manhã do casal a partir das linhas das duas pessoas, sem o que é pessoal, e não montar em dia vazio — verify: test (UC2, UC3, UC4)
- [x] Missão 4: Backend — lista fechada dos assuntos do casal, com horário e validade de cada um — verify: test (UC5)
- [x] Missão 5: Backend — limites das mensagens automáticas: teto diário, distância mínima, silêncio à noite, validade e variação de minuto — verify: test (UC6, UC7, UC8)
- [x] Missão 6: Backend — rodada no relógio de minuto: decidir, enviar, marcar, respeitar "grupo ativo?" — verify: test (UC9, UC10)
- [x] Missão 7: Backend — garantir que o push de cada pessoa não depende do grupo — verify: test (UC11)
- [x] Missão 8: Backend — cobrança das 18h para conta do casal ainda aberta, relendo antes de enviar — verify: test (UC12)
- [x] Missão 9: Backend — resumo da semana no grupo — verify: test (UC13)
- [x] Missão 9b: Backend — enquete de tarefas do dia no grupo, depois do resumo da manhã: uma por pessoa com tarefa aberta, cada opção ligada à tarefa, dentro do limite de opções — verify: test (UC17)
- [x] Missão 9c: Backend — o voto numa opção marca a tarefa como feita naquele dia, pela mesma ação do robô e em nome de quem votou; voto de desconhecido ou em enquete de outro dia não faz nada — verify: test (UC18)
- [x] Missão 9d: Backend — tirar o voto desmarca a tarefa; tarefa concluída pelo app não precisa de voto e não gera mensagem nova — verify: test (UC18)
- [x] Missão 10: Backend — disjuntor das mensagens automáticas e aviso ao dono — verify: test (UC14)
- [x] Missão 11: Backend — liga, desliga e horário do grupo no registro da ligação e nas rotas — verify: test (UC15)
- [x] Missão 12: Frontend — texto do estado do resumo como função pura — verify: test (UC16)
- [x] Missão 13: Frontend — interruptor "resumo no grupo" e horário no cartão do WhatsApp — verify: build
- [ ] Missão 14: Verificação — uma semana de uso real: contar as mensagens automáticas por dia, conferir que nada pessoal saiu e anotar aqui — verify: build

## Como saber que ficou pronto

1. Num dia com dentista às 15h e conta de luz vencendo, pouco depois das 7h o grupo recebe uma mensagem só, com o prefixo do robô, a agenda e a conta. Os dois celulares também recebem o push de cada um.
2. O par responde no grupo "paguei a luz": aparece o ✅ e, às 18h, a cobrança não sai. Num outro dia, sem pagar, a cobrança sai uma vez.
3. Num dia sem compromisso e sem conta, o grupo não recebe nada; o push pessoal continua saindo se houver hábito ou tarefa.
4. Parar a Evolution das 6h50 às 11h: o resumo daquela manhã não aparece quando ela volta. O push chegou normalmente.
5. Desligar "resumo no grupo" em Configurações: no dia seguinte o grupo fica em silêncio; as respostas do robô a mensagens continuam.
6. Num dia em que cada um tem tarefas abertas, logo depois do resumo o grupo recebe uma enquete por pessoa com as tarefas dela. Votar numa opção: a tarefa aparece como feita no app, em nome de quem votou. Tirar o voto: ela volta a ficar aberta.
7. Depois de uma semana, olhar o grupo: no máximo cinco mensagens automáticas por dia, nenhuma à noite, nenhuma com hábito ou humor de um dos dois.

## Riscos

- **O WhatsApp restringe o número por causa das mensagens automáticas.** Risco aceito pelo usuário. Corte: tetos baixos desde o início; ao primeiro sinal, disjuntor e "só app"; último recurso, opção A da pergunta 1 (só o resumo da manhã) ou desligar o resumo no grupo e ficar só com as respostas do robô.
- **O resumo sai em dobro** (dois servidores, reinício no meio do envio). Corte: chave única por assunto e dia, e o registro é marcado antes de enviar.
- **Algo pessoal vai ao grupo.** Corte: lista fechada de assuntos, teste que prova a recusa, e a montagem só aceita linhas marcadas como "do casal".
- **`buildMorningSummary` não separa as linhas por assunto.** Corte: a missão 1 confere; se não separar, pede-se o ajuste a `avisos-essenciais` ou o resumo do grupo lê direto as mesmas fontes de compromisso e de conta.
- **`catalogo-completo` não entregou as contas ou o resumo da semana.** Corte: o resumo da manhã sai só com a agenda; as missões 8 e 9 esperam.
- **O grupo vira ruído e o casal silencia o grupo.** Corte: interruptor em Configurações e opção A da pergunta 1.
- **O resumo chega tarde** porque o relógio atrasou com a Evolution na mesma máquina. Corte: validade; o usuário decidiu manter um núcleo e aceitar o atraso.
- **O voto da enquete não chega, chega ilegível ou é atribuído à pessoa errada** (trecho da Evolution com histórico de defeitos). Corte: teste no grupo real antes das missões 9b a 9d; conferência com o placar antes de desmarcar; se não for confiável, trocar pela reação com ✅ numa mensagem por tarefa, ou mandar as tarefas só como texto.
- **O dono do número não vê o resumo no WhatsApp e acha que não saiu.** Corte: o push dele chega de qualquer forma, e o cartão do WhatsApp mostra a hora do último resumo enviado.

## Entrega para as próximas

É a última tarefa do roadmap; nenhuma depende dela. Conferido com `costuras.md`:

- `buildMorningSummary`, `services/clock.js`, `schedule` e os códigos `H.manha` e `H.semanal` são usados com os nomes de lá.
- A regra "nenhum aviso sai direto: tudo passa pela fila" é mantida para os avisos às pessoas. A mensagem ao grupo **não passa pela fila**, porque a fila é por pessoa; ela tem registro e limites próprios. É o ponto em que este plano se afasta da regra geral, e convém anotar isso em `costuras.md`.

Não estão em `costuras.md` e precisam entrar (nomes propostos):

- `GroupPost`.
- `services/whatsapp/groupPosts` (montagem, lista de assuntos, limites, rodada).
- Dois campos em `WhatsappLink`: resumo no grupo ligado e horário.
- Em `GroupPost`: o identificador da enquete e o mapa opção → tarefa.
- O pedido a `avisos-essenciais`: cada linha de `buildMorningSummary` dizer de que assunto é (compromisso, conta, hábito, tarefa).

Para a ideia do Hermes no PC, depois do roadmap: os limites e o disjuntor daqui valem para qualquer coisa nova que escreva no grupo.

## Aparência

Segue a ordem de [visual.md](../../roadmaps/app-ativo/visual.md): capturas "antes", protótipo, construção, movimento, acabamento e revisão final. Skills além do padrão nesta tarefa: só a revisão final. A tarefa só fica pronta com as capturas "depois" e sem achado que bloqueie.

## Fora do escopo

- Avisos pessoais no grupo ou em conversa privada do WhatsApp.
- Texto escrito por IA nas mensagens do grupo.
- Deixar de mandar o push a quem recebeu no grupo (salvo resposta B na pergunta 2).
- Mostrar o resumo do grupo também na conversa do app.
- Ler as respostas ao resumo (já é `robo-no-grupo`).
- Fechamento do dia, placar e marcos no grupo (salvo resposta C na pergunta 1).
- Um horário de resumo por pessoa no grupo.

## Decisão do dono (19/12/2026)

Enquete (opção A da pergunta 4 de whatsapp-na-vps): a Evolution guarda as mensagens por até 24 h, com limpeza de hora em hora já ligada na VPS. A enquete pode depender da mensagem guardada para ler os votos.

## Notas da execução (19/12/2026)

Feito com a Evolution e a IA de mentira; nada foi mandado ao grupo de verdade e a VPS não foi tocada.

**O que mudou em relação ao plano (o código de hoje manda):**

- **`getPollVote` não existe na Evolution 2.3.8** (a pesquisa de 17/12 leu o ramo principal; ver
  [pesquisa.md](pesquisa.md), "Conferência no código da 2.3.8"). Sem placar para conferir, **tirar o
  voto desmarca, também com a lista vazia**: a falha ao abrir o voto depende da enquete e de quem
  vota, e só há o que desmarcar se o voto anterior da mesma pessoa nesta enquete foi aberto. Só
  se desmarca o que a própria enquete marcou e que ninguém mais deixou escolhido; tarefa concluída
  pelo app nunca é desmarcada por voto. Voto que a Evolution não abriu (enquete fora do banco
  dela, mais de 24 h) não muda nada.
- **Enquete de uma tarefa só**: a Evolution recusa enquete com menos de 2 opções; vai a opção
  "Ainda nenhuma", que não marca nada. Mais de 10 tarefas: as 10 primeiras da lista e "+N no
  app" no nome da enquete (limite 10 confirmado no esquema da 2.3.8).
- **A enquete permite escolher várias** (`selectableCount: 0`). Conferir no celular (roteiro abaixo).
- **O resumo começa desligado** (`WhatsappLink.groupPosts.enabled = false`): como o número já está
  pareado e o grupo cadastrado, ligar é do dono, no cartão, depois da conferência real.
- **Dia vazio grava um registro "empty"** (UC4 dizia "nenhum registro"): evita remontar o resumo a
  cada minuto da janela. Nada é enviado.
- **Validade**: manhã e enquetes até 3 h depois do horário escolhido (7h → 10h); cobrança 18h às
  21h; resumo da semana no domingo, 19h às 21h59 (o silêncio do grupo começa às 22h; "até a manhã
  seguinte" bateria no silêncio). Contas atrasadas aparecem no resumo até 7 dias.
- **Horário escolhível das 7h às 10h** (antes das 7h é o silêncio do grupo).
- **Distância mínima**: a mensagem que cai dentro dos 30 minutos espera (dentro da validade); a
  que passa do teto do dia é descartada (`skipped`).
- **Disjuntor** (missão 10): três mensagens automáticas seguidas com falha ligam "só app" forçado
  e avisam o dono (`G.robo-pausado`, a mesma função `tripBreaker` do teto de sendToGroup). A
  "resposta da Evolution que indica restrição" não foi implementada: não há formato conhecido; fica
  para a conferência real.
- **Missão 7**: nada a mudar no código; o teste prova que o `H.manha` das duas pessoas segue na fila.
- **Missão 9**: `weeklyLines` saiu de `postWeeklyToConversation` (`sources/weekly.js`), e o grupo
  usa sem a linha de humor.
- O voto é tratado como ação da pessoa no app (`makeActor({ source: 'app' })`, sem `BotAction`):
  não há mensagem do robô por trás de um voto. Nada é escrito no grupo por causa de um voto.

**Onde ficou:** `models/GroupPost.js`; `services/whatsapp/groupPosts/` (`compose`, `subjects`,
`limits`, `round`, `votes`); `sendPollToGroup` e `tripBreaker` em `sendToGroup.js`;
`evolutionClient.sendPoll`; `readGroupMessage` devolve `selected` no voto; despertador
`resumo-no-grupo` em `clock.js`; `POST /api/whatsapp/group-posts` e `groupPosts` no
`GET /api/whatsapp/status`; o interruptor e o horário no `WhatsappCard`.

**Testes:** `tests/unit/services/whatsapp/groupPosts.test.js` (UC2 a UC8, UC17 puro),
`tests/integration/services/whatsapp/groupPosts.test.js` (UC1, UC4, UC6, UC7, UC9 a UC14, UC17),
`tests/integration/services/whatsapp/groupVotes.test.js` (UC18), rotas em
`whatsappRoutes.test.js` (UC15), `whatsappUtils.test.js` no frontend (UC16).

### Roteiro de conferência real (só com autorização do dono)

1. Na VPS, conferir que `DATABASE_SAVE_DATA_NEW_MESSAGE=true` e a limpeza de hora em hora estão
   ativas (só leitura).
2. Com o dono presente, criar duas tarefas diárias de teste para ele (ex.: "Teste A", "Teste B") e
   mandar UMA enquete pelo servidor, por exemplo num `node -e` na VPS chamando
   `sendPollToGroup({ team, name: 'Teste de enquete', values: ['Teste A', 'Teste B'] })` e gravando
   um `GroupPost` `tarefas` com `messageId` e o mapa das opções (ou ligar o resumo no cartão com o
   horário logo à frente, num dia com tarefas).
3. No celular: a enquete aparece com o 🤖, permite marcar as duas opções?
4. O dono vota em "Teste A" pelo celular (enviado por mim) e a parceira em "Teste B": as duas
   tarefas aparecem feitas no app, em nome de quem votou.
5. Tirar o voto de "Teste A": ela volta a ficar aberta. Tirar todos os votos: as duas voltam.
6. No log do serviço, nenhum "voto ignorado (não aberto)". Se aparecer, o voto não está sendo
   aberto: voltar ao plano (reserva: reação com ✅).
7. Ligar "resumo no grupo" no cartão e acompanhar uma manhã: resumo e enquetes juntos, sem
   repetir; depois, a missão 14 (uma semana de uso).

### Conferência real da enquete (19/12/2026, autorizada pelo dono)

Enquete "Teste de enquete (pode votar)" com "Teste A" e "Teste B" (tarefas diárias do Victor), mandada pelo servidor. No grupo, por enquanto, só o Victor (período de teste). Voto nas duas: as duas ficaram feitas no app, em nome do Victor. Tirou o voto do Teste A: ele voltou a ficar aberto e o Teste B continuou feito. Nenhum "voto ignorado" no log. Depois as tarefas, o registro da enquete e os 2 avisos ligados a elas foram apagados. Falta: conferir com a Clara no grupo (voto dela) e a semana de uso (Missão 14).
