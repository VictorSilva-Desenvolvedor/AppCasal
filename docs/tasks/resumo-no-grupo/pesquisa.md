# Pesquisa: enquete de tarefas no grupo (Evolution API)

Feita em 17/12/2026, lendo o código-fonte e as discussões públicas da Evolution API
(`github.com/EvolutionAPI/evolution-api`, ramo principal). As páginas da documentação oficial
estavam fora do ar. **Nada foi testado num número de verdade**: tudo aqui precisa ser
conferido no grupo real antes de as Missões 9b a 9d começarem.

## Resposta curta

Dá para fazer "votar na enquete marca a tarefa como feita", a partir da versão 2.3.7 (usar a
2.3.8). Mas tem três condições e um risco.

## O que foi confirmado no código

- **Enviar enquete:** `POST /message/sendPoll/{instância}`, com `number` (o grupo), `name`,
  `selectableCount` e `values`.
- **Limite: 10 opções por enquete**, com nomes diferentes entre si. O WhatsApp aceita 12, mas a
  Evolution recusa mais de 10.
- **O voto chega** no aviso `messages.upsert`, com `messageType: "pollUpdateMessage"`. Vem com:
  - o identificador da enquete (`message.pollUpdateMessage.pollCreationMessageKey.id`);
  - as opções escolhidas, já legíveis (`message.pollUpdateMessage.vote.selectedOptions` e a
    lista `pollUpdates`, com os votantes de cada opção);
  - quem votou (`key.participant`), que pode vir como identificador anônimo do WhatsApp em vez
    do número.
- **Cada aviso traz a escolha inteira daquela pessoa**, não só a diferença. Mudar o voto manda
  outro aviso com a lista nova; tirar o voto manda a lista vazia. O app precisa guardar o
  estado por enquete e por pessoa e trocá-lo a cada aviso.
- **Conferência sob pedido:** `POST /chat/getPollVote/{instância}` devolve o placar da enquete
  com os votantes de cada opção.

## As três condições

1. **A Evolution precisa guardar as mensagens no banco dela**
   (`DATABASE_SAVE_DATA_NEW_MESSAGE=true`). Sem a enquete guardada, ela não consegue abrir o
   voto e manda só o conteúdo cifrado. **Isso bate de frente com o plano `whatsapp-na-vps`**,
   que manda a Evolution não guardar mensagem nenhuma. É decisão do usuário (ver abaixo).
2. A instância não pode estar com a opção de ignorar grupos ligada.
3. Ficar na versão 2.3.8. A partir da 2.4.0 a Evolution passa a exigir ativação de licença
   num servidor de fora.

## O risco

- **Falha ao abrir o voto parece igual a "tirou o voto".** O erro é engolido em silêncio e o
  aviso chega com a lista vazia. Por isso o app **não desmarca** tarefa só por lista vazia:
  antes confere com `getPollVote`.
- Há relato, sem correção confirmada, de voto atribuído à pessoa errada em grupo com
  identificador anônimo. O app só aceita voto de identificador que esteja no cadastro do grupo.
- Há um defeito aberto (nº 2110) em que mensagens novas são descartadas como "repetidas" quando
  a memória rápida está ligada; um voto pode se perder. A tarefa continua marcável pelo app.
- Esse trecho da Evolution tem histórico de quebrar entre versões.

## Reserva, se a enquete não se mostrar confiável

Reação com emoji: o robô manda uma mensagem por tarefa e reagir com ✅ marca como feita. A
reação chega em `messages.upsert` como `reactionMessage`, sem precisar abrir nada nem guardar
mensagem. Custo: uma mensagem por tarefa no grupo, em vez de uma enquete com até 10.
Botões e listas não funcionam de forma confiável em número pessoal.

## Decisão que falta, do usuário

A enquete exige que a Evolution guarde as mensagens do grupo no banco dela, dentro da VPS. As
saídas:

- **A. Aceitar guardar** as mensagens do grupo na VPS, com limpeza das antigas. Custo: o texto
  das conversas do grupo fica gravado no servidor por alguns dias.
- **B. Usar a reação com emoji** no lugar da enquete. Custo: uma mensagem por tarefa.
- **C. Tarefas no grupo só como texto**, sem marcar por lá. Custo: perde o "responder marca".

Recomendação do assistente: A, guardando só o necessário e apagando o que tiver mais de 7 dias,
depois de um teste no grupo real.

## Conferência no código da 2.3.8 (19/12/2026)

Lido no código da tag `2.3.8` (clone raso de `github.com/EvolutionAPI/evolution-api`), não no
ramo principal. Links com as linhas:

- **Enviar:** `POST /message/sendPoll/{instância}` com `{ number, name, selectableCount, values }`
  ([rota](https://github.com/EvolutionAPI/evolution-api/blob/2.3.8/src/api/routes/sendMessage.router.ts#L155-L160),
  [envio](https://github.com/EvolutionAPI/evolution-api/blob/2.3.8/src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts#L2651-L2664)).
  A validação exige **de 2 a 10 opções, sem repetir**, e `selectableCount` de 0 a 10
  ([esquema](https://github.com/EvolutionAPI/evolution-api/blob/2.3.8/src/validate/message.schema.ts#L307-L322)).
  O limite é 10, não os 12 do WhatsApp; e **enquete de uma opção só é recusada** (mínimo 2).
- **A enquete enviada é guardada** no banco da Evolution quando `DATABASE_SAVE_DATA_NEW_MESSAGE`
  está ligado ([linha 2458](https://github.com/EvolutionAPI/evolution-api/blob/2.3.8/src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts#L2458)),
  com o segredo dela (`messageContextInfo.messageSecret`).
- **O voto chega em `messages.upsert`** com `messageType: 'pollUpdateMessage'`. Antes de mandar o
  aviso, a Evolution procura a enquete no banco dela pelo identificador
  (`getMessage`, [linhas 523-553](https://github.com/EvolutionAPI/evolution-api/blob/2.3.8/src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts#L523-L553)),
  **abre o voto** tentando as combinações de autor da enquete e de votante (número e
  identificador anônimo) e troca `message.pollUpdateMessage.vote.selectedOptions` pelos **nomes**
  das opções escolhidas; acrescenta `pollUpdates: [{ name, voters }]`, só com o voto desta pessoa
  ([linhas 1206-1304](https://github.com/EvolutionAPI/evolution-api/blob/2.3.8/src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts#L1206-L1304),
  aviso na [linha 1483](https://github.com/EvolutionAPI/evolution-api/blob/2.3.8/src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts#L1483)).
- **Quem votou:** a chave do aviso (`key.participant` e `key.participantAlt`; `key.fromMe` quando é
  o dono do número votando do celular), como em qualquer mensagem do grupo. O app usa o cadastro
  de quem é quem (`WhatsappLink.members`), não o `voters` da Evolution.
- **Enquete que não está no banco** (mais de 24 horas, apagada pela limpeza): a Evolution não abre
  o voto e `selectedOptions` não vem como lista de nomes (fica o conteúdo cifrado). O app ignora.
- **Falha ao abrir com a enquete no banco:** `selectedOptions` vem como lista vazia, igual a
  "tirou todos os votos". Não há campo que diferencie.
- **`messages.update` com `pollUpdates`** também pode chegar, com a soma feita pelo Baileys
  ([linhas 1600-1619](https://github.com/EvolutionAPI/evolution-api/blob/2.3.8/src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts#L1600-L1619)),
  mas só quando a enquete está guardada, sujeito ao descarte de "repetido" no mesmo segundo
  ([linhas 1575-1581](https://github.com/EvolutionAPI/evolution-api/blob/2.3.8/src/api/integrations/channel/whatsapp/whatsapp.baileys.service.ts#L1575-L1581)),
  e sem dizer quem tirou o voto. O app lê só o `messages.upsert`.
- **`getPollVote` não existe na 2.3.8** (nenhuma ocorrência no código da tag). A pesquisa de
  17/12 leu o ramo principal. Não há como "conferir o placar" pela Evolution.

### O que isso muda no plano

- Tirar o voto: cada aviso traz a escolha inteira da pessoa. Lista com nomes: o que saiu é
  desmarcado. **Lista vazia também desmarca**, porque sem `getPollVote` não há placar a conferir,
  e o risco do "falhou ao abrir" fica pequeno: a falha depende da enquete e da pessoa, e a mesma
  pessoa já teve um voto anterior aberto nesta enquete (senão não haveria o que desmarcar). Só se
  desmarca o que a própria enquete marcou e que ninguém mais deixou escolhido; tarefa concluída
  pelo app nunca é desmarcada por voto.
- Pessoa com uma tarefa só: a enquete leva uma segunda opção, "Ainda nenhuma", que não marca nada.
- Mais de 10 tarefas: as 10 primeiras (na ordem da lista) viram opções; o nome da enquete diz
  "+N no app".
