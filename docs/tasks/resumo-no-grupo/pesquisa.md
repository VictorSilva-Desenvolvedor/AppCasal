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
