# Tarefa: Fila de avisos (a única porta de saída)

**Status**: Feita — publicada em 18/12/2026 (91060a7 no main) · **Tipo**: Backend (mais um botão de teste em Configurações e a lista do sino) · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 1 · **Depende de**: servidor-na-vps, entrega-de-avisos

## Problema

Hoje cada aviso é decidido e enviado no mesmo instante, por quem o criou, sem ninguém olhando o conjunto. Não existe um lugar que saiba "o que esta pessoa ainda vai receber hoje", então não dá para cancelar um lembrete quando a tarefa foi feita, nem segurar avisos à noite, nem evitar três avisos no mesmo minuto. O lembrete de hábito só sai se o servidor estiver acordado exatamente no minuto marcado; se perder aquele minuto, o aviso some. E a conta de "hoje" dos lembretes de compromisso usa o horário universal: das 21h à meia-noite, para o servidor já é amanhã.

## Como funciona hoje

Caso concreto: o hábito "Ler" tem lembrete às 20:30.

1. O servidor tem um relógio que roda a cada minuto (`calendario-web/backend/src/server.js:29-35`) e chama a conferência de hábitos. Esse relógio só existe quando o servidor roda como programa contínuo; na Vercel ele não roda, e o agendamento da Vercel só tem duas entradas diárias (`vercel.json:9-12`). O próprio arquivo da rota explica que precisaria de um serviço externo chamando a cada minuto (`api/cron/habit-reminders.js:5-8`).
2. A conferência busca hábitos cujo horário é **igual** ao minuto atual (`backend/src/services/habitReminderService.js:24-26`). Se o servidor reiniciou às 20:30 e voltou às 20:31, o lembrete daquele dia não existe mais.
3. Para não repetir, grava uma marca "já lembrei hoje" (`habitReminderService.js:47-56`, registro `HabitReminderLog`). Para compromissos há outra marca, separada (`reminderService.js:78-88`, registro `ReminderLog`).
4. O envio acontece ali mesmo (`habitReminderService.js:59`). Não há prioridade, distância entre avisos nem silêncio à noite.
5. Os avisos do parceiro saem direto de dentro das rotas, na hora da ação, em 54 pontos espalhados por 19 arquivos (contagem refeita no código em 17/12/2026; é o mesmo número usado em `avisos-essenciais` e `catalogo-completo`), todos passando por `notifyPartner` (`backend/src/services/notificationService.js:10-35`).

Outros pontos lidos:

- O registro de avisos que existe (`backend/src/models/Notification.js`) é o histórico do sino: exige "quem fez" (`:6`) e só guarda "lido" (`:11-12`). Não tem hora de envio, validade nem estado; não serve de fila.
- "Hoje" dos lembretes de compromisso é calculado em horário universal (`reminderService.js:49`, usando `toUTCDateOnly`). Às 21h30 de São Paulo já é o dia seguinte para essa conta.
- O utilitário de dia em São Paulo existe (`backend/src/utils/dayKey.js`), mas a função que converte uma data qualquer em dia de São Paulo está escrita (`dayKey.js:37`) e **não é exportada** (`dayKey.js:54`). O serviço de sequência a importa mesmo assim (`habitStreakService.js:10`) e a usa nos hábitos quinzenais (`:84`): é um erro adormecido.
- A "hora atual em São Paulo" está escrita dentro do serviço de lembrete de hábito (`habitReminderService.js:14-21`), não no utilitário.
- Uma rota usa o fuso escrito à mão, "-03:00" (`backend/src/controllers/taskItemController.js:226`).
- As preferências por pessoa são cinco chaves liga/desliga (`backend/src/models/Settings.js:15-19`). Não há horário de silêncio nem pausa.

## Resultado

- Existe um registro novo, `NotificationJob`: um por aviso a enviar, com para quem, tipo, item, hora de enviar, validade, chave única, etiqueta, grupo de som, prioridade e estado (pendente, enviado, cancelado, vencido, respondido).
- Existe o módulo `backend/src/services/notify/queue.js`, com: agendar um aviso, cancelar os avisos de um item, avisar que um item mudou, planejar o dia e rodar uma rodada do relógio.
- A cada minuto o relógio roda uma rodada. Ela pega **tudo o que está pendente e já passou da hora**, não só o que é daquele minuto: se o servidor ficou 10 minutos fora, o que ainda vale é enviado ao voltar; o que passou da validade vira "vencido" e não sai.
- Antes de enviar, a rodada **relê o item** no banco. Se foi feito (por qualquer um dos dois), apagado ou mudou, o aviso é cancelado.
- Agendar o mesmo aviso duas vezes resulta em um só (chave única).
- Cada pessoa recebe no máximo **um aviso por rodada**, respeitando uma distância mínima entre dois avisos; quando dois caem juntos, sai primeiro o de maior prioridade.
- Entre 22h e 4h30 (padrão) nada é enviado; o que ainda valer sai depois das 4h30. A única exceção são os avisos de hora marcada de um compromisso (os de antes e o da hora), que tocam mesmo dentro do silêncio.
- O sino do app passa a listar todos os avisos que a pessoa recebeu pela fila (lembretes, hábitos, tarefas, resumos, o que o parceiro fez): os 30 mais recentes, com um "listar mais" para os antigos.
- Toda conta de dia e hora é feita em horário de São Paulo.
- Em Configurações há um botão "aviso de teste em 1 minuto", que prova o caminho inteiro: fila, relógio, entrega.

Esta tarefa entrega a **máquina**. Os avisos de verdade (compromisso, hábito, tarefa, resumos) entram em `avisos-essenciais`.

## Decisões já tomadas

- Uma fila por pessoa é a única porta de saída; nenhum aviso é enviado direto (roadmap, "O motor de notificações").
- O relógio roda a cada minuto, dentro do servidor, na VPS, e envia o que venceu desde a última rodada.
- Antes de enviar, relê o item: feito, apagado ou alterado cancela.
- Prioridade quando dois caem juntos: hora marcada, dinheiro vencendo, robô, parceiro, hábito e tarefa, resumo, lazer.
- Silêncio à noite, das 22h às 4h30 por padrão (resposta do usuário em 17/12/2026; antes era até as 7h), e "pausar por 2h", ajustáveis por pessoa (a tela de ajuste é de `ajustes-de-avisos`).
- Só os avisos de hora marcada de um compromisso (antes e na hora) tocam dentro do silêncio (resposta do usuário em 17/12/2026).
- Distância mínima entre dois avisos para a mesma pessoa: 5 minutos; hora marcada passa na frente (resposta do usuário em 17/12/2026).
- O sino lista todos os avisos da fila: os 30 mais recentes e "listar mais" para os antigos (resposta do usuário em 17/12/2026).
- Todo cálculo de dia e hora usa São Paulo, pelo utilitário `utils/dayKey.js` (`costuras.md`).
- Um aviso entregue que perdeu o sentido é trocado por outro com a mesma etiqueta.
- A VPS foi antecipada para a primeira entrega justamente por causa do relógio de minuto.

## Restrições e notas

- **"O que venceu desde a última rodada" é decidido pelo estado, não pelo relógio.** A rodada pega tudo que está pendente com hora menor ou igual a agora. Não depende de lembrar quando foi a rodada anterior, então uma rodada perdida não perde aviso.
- **Reler o item precisa de quem conheça o item.** Cada tipo de aviso traz uma função "ainda vale?" e uma função "monte o texto com os dados de agora". Essas funções moram no `catalog`. Para a fila existir antes dos tipos reais, esta tarefa cria o **esqueleto** do `catalog` (o contrato de um tipo e o tipo de teste, `G.teste`). É o que `costuras.md` registra: a casca nasce aqui, e os tipos de verdade entram em `avisos-essenciais` e `catalogo-completo`. O código do tipo de teste segue o formato de `costuras.md` (letra da família, ponto, nome); antes este plano o chamava de `system.test`.
- **"Mudou" é detectado guardando a base do aviso.** O registro guarda os dados usados para calcular a hora (por exemplo, dia e hora do compromisso). Se, ao reler, a base for outra, cancela; o replanejamento cria o aviso certo.
- **O texto é montado na hora de enviar**, com os dados daquele instante, e o que foi enviado fica gravado no registro (título, segunda linha e a origem: texto fixo ou IA). A tarefa `texto-por-ia` preencherá a segunda linha antes; aqui só existem os campos.
- **De onde vêm os avisos de coisas que repetem.** Um hábito diário não "cria" um aviso por dia sozinho. Por isso a fila tem duas entradas além de "agendar": `planDay` (uma passada por dia, logo após a virada e também na subida do servidor, que pergunta a cada tipo "o que esta pessoa tem para hoje?") e `itemChanged` (chamada quando um item é criado, editado, feito ou apagado: cancela os pendentes daquele item e replaneja). Como a chave é única, rodar `planDay` duas vezes não duplica. Os dois nomes estão em `costuras.md`, na linha da `queue`.
- **Duas rodadas ao mesmo tempo não podem enviar o mesmo aviso.** A rodada "reserva" o registro antes de enviar (uma marca de hora no próprio registro, numa operação só), e uma rodada não começa se a anterior ainda não terminou. Os cinco estados de `costuras.md` ficam como estão; a reserva é um campo, não um estado novo.
- **Falha de envio.** Erro passageiro (rede, Firebase fora) mantém o aviso pendente para a próxima rodada, até a validade. "Pessoa sem nenhum aparelho" cancela com o motivo anotado.
- **Avisos que esperam podem vencer.** Com um por rodada e distância mínima, um aviso de baixa prioridade pode esperar; se a validade passar, vence. É o comportamento desejado, e por isso todo tipo precisa declarar validade.
- **Silêncio e o limite da janela.** O silêncio vale de 22:00 inclusive até 04:30 exclusive. Um aviso marcado para as 22:00 em ponto ficaria preso; por isso o fechamento do dia foi decidido para as 21h45 (`avisos-essenciais`).
- **Quem fura o silêncio.** Cada tipo do `catalog` declara se é "de hora marcada". Só esses tipos saem dentro do silêncio, e com som: os avisos de antes e o da hora de um compromisso (`A.1h`, `A.15min` e `A.na-hora`, de `avisos-essenciais`). A pausa de 2h pedida pela pessoa segura também esses, até `ajustes-de-avisos` decidir o contrário (pergunta 1 daquele plano).
- **Campos novos em `Settings`** (só no banco, com valor padrão; a tela é de `ajustes-de-avisos`): início e fim do silêncio e "pausado até", com os nomes de `costuras.md`: `quietStart` (padrão 22:00), `quietEnd` (padrão 04:30) e `pausedUntil`.
- **As chaves liga/desliga de hoje continuam valendo.** Cada tipo declara qual chave o desliga (a mesma ideia do `settingsFlag` de `notifyPartner`, `notificationService.js:17`); a rodada cancela o aviso de quem desligou.
- **O relógio só funciona em servidor contínuo.** O ponto de ligação é o módulo `services/clock.js`, criado por `servidor-na-vps` (nome de `costuras.md`): a rodada da fila é registrada nele como "algo que roda a cada minuto". Hoje os despertadores ainda estão em `server.js:21-51`; aquela tarefa os leva para o módulo, e o relógio só liga na VPS, pela variável `CLOCK_ENABLED`. Esta tarefa não arma despertador por conta própria.
- **Brasil sem horário de verão**: São Paulo está fixo em três horas atrás do horário universal desde 2019. Mesmo assim a conversão passa pelo utilitário, sem "-03:00" escrito à mão.
- **Limpeza do histórico**: com cerca de 80 registros por dia para o casal, não há pressa. Fica sem limpeza automática nesta tarefa; `medir-avisos` decide por quanto tempo guardar.
- **O sino do app passa a listar a fila.** Hoje ele mostra só o histórico `Notification` (o que o parceiro fez), no máximo 50 linhas (`backend/src/controllers/notificationController.js:4-7`), e os "próximos lembretes". Com a resposta da pergunta 3, ele ganha uma lista única: os avisos da fila já enviados àquela pessoa, do mais novo para o mais antigo, 30 por vez, com "listar mais". Enquanto `avisos-essenciais` não migrar os avisos do parceiro, a lista junta a fila com o histórico antigo; depois da migração, cada aviso do parceiro existe nos dois registros, e a lista mostra uma linha só (o aviso da fila guarda o identificador do registro do histórico). O contador de não lidos passa a contar os dois, e abrir o sino marca os da fila como vistos. Aviso cancelado ou vencido sem ter saído não entra na lista.
- **Por quanto tempo a lista do sino alcança.** O "listar mais" lê o que estiver guardado. Não há limpeza automática nesta tarefa; `medir-avisos` decide por quanto tempo guardar, e essa decisão passa a limitar também o sino.

## Perguntas em aberto

As três perguntas abaixo foram respondidas em 17/12/2026. As opções ficam registradas para consulta.

- **Pergunta 1 — respondida:** 5 minutos; hora marcada passa na frente (opção B).
- **Pergunta 2 — respondida:** o silêncio vai das 22h às 4h30, e só os avisos de hora marcada (antes e na hora do compromisso) tocam dentro dele, com som (opção A, com o horário novo).
- **Pergunta 3 — respondida:** o sino lista todos os avisos da fila; mostra os 30 mais recentes e um "listar mais" para os antigos (opção B, com o corte em 30).

**1. Qual a distância mínima entre dois avisos para a mesma pessoa?**

- **A. 2 minutos.** Custo: rajadas quase coladas quando várias coisas caem juntas; mais chance de o Android reduzir o som.
- **B. 5 minutos**, com exceção para hora marcada ("faltam 15 minutos" não espera). Custo: num minuto cheio, o terceiro aviso sai 10 minutos depois.
- **C. 10 minutos.** Custo: com 30 a 40 avisos por dia, avisos de baixa prioridade passam a vencer na espera.
- **Recomendação**: B.
- **Decisão**: 5 minutos, hora marcada passa na frente.

**2. Compromisso cedo ou tarde (por exemplo 6h30 ou 23h): o aviso de "1 hora antes" cai dentro do silêncio. O que acontece?**

- **A. Hora marcada fura o silêncio**, com som. Custo: pode tocar de madrugada, mas só para algo que a própria pessoa marcou.
- **B. Nunca fura**; o compromisso aparece só no resumo da véspera. Custo: a pessoa pode perder a hora.
- **C. Fura sem som** (chega em silêncio). Custo: uma regra a mais; aviso que não toca de madrugada ajuda pouco.
- **Recomendação**: A.
- **Decisão**: A, só para os tipos de hora marcada, com o silêncio das 22h às 4h30.

**3. O sino dentro do app passa a mostrar os avisos da fila?**

- **A. Não nesta entrega**; o sino continua com o que o parceiro fez. Custo: nenhum; o aviso perdido no celular não fica listado no app.
- **B. Sim, todos.** Custo: uma tela de lista nova e 30 a 40 linhas por dia no sino.
- **C. Só os que pedem ação e ainda estão sem resposta.** Custo: a lista nova, com filtro; faz mais sentido junto de `chat-inicio`, que redesenha a tela inicial.
- **Recomendação**: A agora; C quando `chat-inicio` for planejada.
- **Decisão**: B, mostrando 30 por vez com "listar mais".

## Onde cada coisa mora

- **Dia e hora em São Paulo** — estender `backend/src/utils/dayKey.js`: exportar `dayKeyFromDate` (já escrita), extrair para lá a "hora atual em São Paulo" que hoje está em `habitReminderService.js:14-21`, e criar a conversão "dia + hora de São Paulo para o instante real".
- **Registro da fila** — novo: `backend/src/models/NotificationJob.js` (nome de `costuras.md`), com `team` como todo o resto.
- **Agendar, cancelar, item mudou, planejar o dia, rodada** — novo: `backend/src/services/notify/queue.js`.
- **Contrato de um tipo de aviso e o tipo de teste** — novo: `backend/src/services/notify/catalog.js` (só a casca; os tipos reais vêm depois).
- **Envio** — reaproveitar `deliver`, de `entrega-de-avisos`.
- **Relógio de minuto** — reaproveitar `backend/src/services/clock.js`, de `servidor-na-vps`: registrar nele a rodada da fila e o planejamento do dia depois da virada. A recuperação na subida segue o que aquele módulo já faz para as tarefas e as sequências. Se esta tarefa rodar antes de `servidor-na-vps` terminar a extração, a ligação fica para o fim (missão 12) e os testes chamam a rodada direto.
- **Preferências** — estender `backend/src/models/Settings.js` com os três campos de silêncio e pausa, e `controllers/settingsController.js` para aceitá-los.
- **Estado do relógio** — estender a rota de saúde em `backend/src/app.js:85` (hora da última rodada e quantos pendentes).
- **Botão de teste** — estender a rota de push (`backend/src/routes/pushRoutes.js`) e o botão que já existe em `frontend/src/features/settings/FcmTestButton.jsx`.
- **Lista do sino** — estender `backend/src/routes/notificationRoutes.js` e `controllers/notificationController.js` com a rota nova `GET /api/notifications/feed` (nome proposto, registrado em `costuras.md`): devolve 30 linhas e a marca de "tem mais". As rotas que já existem (listar, contar não lidos, marcar como lido) continuam.
- **O sino na tela** — estender `frontend/src/components/layout/NotificationBell.jsx`, que é o mesmo componente que `chat-inicio` põe na tela inicial nova; a chamada nova entra em `frontend/src/services/api.js`.

## Plano de testes

Todos no backend (jest, banco de teste em memória de `backend/tests/helpers/db.js`), com `deliver` simulado e a hora "agora" passada como parâmetro, para o teste não depender do relógio da máquina. Arquivos novos em `backend/tests/integration/services/` (fila) e o já existente `backend/tests/unit/utils/dayKey.test.js` (hora).

- **UC1** — agendar duas vezes o mesmo aviso deixa um registro só; agendar de novo com outra hora atualiza o pendente. Missões 2 e 3.
- **UC2** — aviso que venceu 10 minutos atrás (servidor estava fora) e ainda está na validade é enviado na primeira rodada. Missões 5 e 6.
- **UC3** — aviso fora da validade vira "vencido" e `deliver` não é chamado. Missão 6.
- **UC4** — item feito, apagado ou alterado entre o agendamento e a rodada: o aviso é cancelado e não sai. Missão 7.
- **UC5** — dois avisos vencidos para a mesma pessoa: sai só o de maior prioridade; o outro sai numa rodada depois da distância mínima. Missão 8.
- **UC6** — duas pessoas com um aviso cada recebem na mesma rodada. Missão 8.
- **UC7** — aviso das 23h não sai; às 4h30 sai se ainda valer; às 4h29 ainda não sai; pausa de 2h segura do mesmo jeito; aviso de tipo "de hora marcada" sai às 23h e às 3h, dentro do silêncio. Missão 9.
- **UC8** — cancelar os avisos de um item cancela só os pendentes daquele item. Missão 4.
- **UC9** — duas rodadas disparadas ao mesmo tempo enviam o aviso uma vez só. Missão 10.
- **UC10** — 21h30 de São Paulo continua sendo o mesmo dia; "dia + 21:30" vira o instante certo; a data de criação de um hábito vira o dia certo (cobre a função que estava sem exportar). Missão 1.
- **UC11** — erro passageiro de envio mantém o aviso pendente; "sem aparelho" cancela com motivo. Missão 6.
- **UC12** — pessoa que desligou aquele tipo nas chaves de hoje não recebe; o aviso é cancelado. Missão 9.
- **UC13** — "item mudou" cancela os pendentes do item e pede o replanejamento; planejar o mesmo dia duas vezes não duplica. Missão 11.
- **UC14** — a rota de saúde mostra a hora da última rodada. Missão 12.
- **UC15** — lista do sino: devolve só os avisos enviados àquela pessoa, do mais novo para o mais antigo, 30 por vez, e diz se há mais; a segunda página continua de onde a primeira parou, sem repetir; cancelado e vencido não aparecem; aviso do parceiro que existe na fila e no histórico aparece uma vez; ninguém lê o sino de outra pessoa. Missão 13.

Já existem e precisam continuar passando: `backend/tests/unit/utils/dayKey.test.js`, `unit/services/habitStreakService.test.js` (usa o utilitário de dia), `integration/services/taskItemResetService.test.js` e o restante de `npm test` em `calendario-web/backend`. No frontend, `npm test` e `npm run build` em `calendario-web/frontend`.

Só em servidor real: o relógio rodando sozinho a cada minuto e sobrevivendo a um reinício (passos de verificação manual).

## Missões

- [x] Missão 1: Backend (extração) — hora de São Paulo num lugar só: exportar "data para dia", mover "hora atual" para o utilitário e criar "dia + hora para instante" — verify: test (UC10)
- [x] Missão 2: Backend — registro `NotificationJob` com chave única, estados e índices de busca — verify: test (UC1)
- [x] Missão 3: Backend — agendar um aviso sem duplicar e reagendar o que ainda está pendente — verify: test (UC1)
- [x] Missão 4: Backend — cancelar os avisos pendentes de um item — verify: test (UC8)
- [x] Missão 5: Backend — casca do `catalog`: o que todo tipo de aviso precisa declarar (inclusive se é "de hora marcada"), mais o tipo de teste `G.teste` — verify: test (UC2)
- [x] Missão 6: Backend — a rodada: pegar o que venceu, marcar "vencido" o que passou da validade, enviar por `deliver` e tratar falha — verify: test (UC2, UC3, UC11)
- [x] Missão 7: Backend — reler o item antes de enviar e cancelar se foi feito, apagado ou mudou — verify: test (UC4)
- [x] Missão 8: Backend — um aviso por pessoa por rodada, ordem de prioridade e distância mínima — verify: test (UC5, UC6)
- [x] Missão 9: Backend — silêncio das 22h às 4h30 com a exceção dos tipos de hora marcada, pausa e chaves de desligar por pessoa, com os campos novos em `Settings` — verify: test (UC7, UC12)
- [x] Missão 10: Backend — trava para duas rodadas não enviarem o mesmo aviso — verify: test (UC9)
- [x] Missão 11: Backend — "item mudou" e "planejar o dia" (a mecânica, ainda sem tipos reais) — verify: test (UC13)
- [x] Missão 12: Backend — registrar a rodada no relógio de minuto (`services/clock.js`), rodar uma vez na subida, planejar o dia na virada e mostrar o estado na rota de saúde — verify: test (UC14)
- [x] Missão 13: Backend — lista do sino: rota que devolve os avisos enviados à pessoa, 30 por vez, com "tem mais", juntando o histórico antigo sem repetir — verify: test (UC15)
- [x] Missão 14: Frontend — o sino mostra a lista nova, com "listar mais" e o toque que abre o item — verify: build
- [x] Missão 15: Full-stack — botão "aviso de teste em 1 minuto" em Configurações — verify: build
- [x] Missão 16: Verificação no servidor — rodar o roteiro de "Como saber que ficou pronto" na VPS — verify: build

## Decisões tomadas na execução (18/12/2026)

Sem perguntar, por serem o caminho mais simples e coerente com o plano:

1. **Agendar com chave já existente.** Pendente: atualiza. Cancelado: volta a pendente com os dados novos (é assim que `itemChanged` recria o aviso de um item editado: cancela tudo do item e o replanejamento revive a mesma chave com a base nova). Enviado, vencido ou respondido: fica como está.
2. **`itemChanged`** cancela os pendentes do item (motivo `item-<change>`) e replaneja **hoje** para todas as pessoas do mesmo `team` (`planDayForAll`). Sem tipos reais ainda, não agenda nada; os tipos de `avisos-essenciais` passam a responder.
3. **Prioridade em números** (`catalog.PRIORITY`, menor sai primeiro): hora marcada 10, dinheiro 20, robô 30, parceiro 40, hábito/tarefa 50, resumo 60, lazer 70, teste 90.
4. **Releitura genérica na fila**: o tipo dá `load` (relê), `isDone` e `basisOf`; a fila compara a base com `JSON.stringify` e cancela com `deleted`, `done` ou `changed`. Um aviso cancelado na releitura não gasta a vez da pessoa: o próximo dela pode sair na mesma rodada.
5. **Falha**: `failed` ou exceção mantém pendente (solta a reserva, soma `attempts`, guarda `lastError`) e para os envios daquela pessoa nesta rodada; `no-device` cancela; `expired` vira vencido. Tipo que não existe mais no catálogo é cancelado (`unknown-type`).
6. **Reserva**: `claimedAt` gravado com condição (mesmo valor lido), numa operação só. Reserva com mais de 2 minutos é de uma rodada que caiu e pode ser retomada. Além disso, uma rodada não começa no mesmo processo se a anterior não terminou.
7. **Distância mínima** contada a partir do último `sentAt` da pessoa (de qualquer tipo); os tipos `timed` ignoram a distância, mas continuam um por rodada.
8. **Pausa** segura todos os tipos, inclusive hora marcada (como o plano pedia até `ajustes-de-avisos`). Chave desligada cancela com motivo `muted`, mesmo durante silêncio ou pausa.
9. **Relógio**: rodada da fila a cada minuto e `planejar-o-dia` às 00:10 (depois da virada das tarefas às 00:05). Na subida, `recoverMissedWork` planeja o dia e roda uma rodada. A rota de saúde ganhou `notifyQueue` (`lastTickAt`, `lastTickMs`, `pending`), com corte de 2 s para não travar se o banco não responder. Rodada acima de 5 s escreve um aviso no registro do servidor.
10. **Sino**: rota nova `PATCH /api/notifications/feed/seen` marca os avisos da fila como vistos ao abrir o sino; `read-all` também marca; o contador soma os dois registros. Cursor da paginação `<ISO>|<id>`, ordem (hora, id) decrescente nos dois registros, para páginas sem repetir nem pular quando há horas iguais. Cada linha mostra a hora (só "HH:MM" se for hoje em São Paulo; "DD/MM HH:MM" se não) e, para os da fila, o título em cima.
11. **Botão de teste**: rota nova `POST /api/push/test-queued`; cada toque gera chave nova (dois toques, dois avisos). O cartão em Configurações passou a aparecer também no navegador, com o botão "Aviso de teste em 1 minuto"; o envio imediato antigo continua só no celular. O cartão avisa que entre 22h e 4h30 o teste não sai.
12. **Sem mudar os "-03:00" escritos à mão** que já existem em `weeklySummaryController`, `completeTask` e `reminderService` (só `taskItemController` era citado e não tinha mais). Ficam para quem mexer neles; o código novo usa só `utils/dayKey.js`.

**Não verificado aqui:** capturas "antes/depois" e revisão visual de [visual.md](../../roadmaps/app-ativo/visual.md) para o sino e o cartão de teste (só build e testes); o relógio rodando sozinho na VPS (missão 16).

## Como saber que ficou pronto

1. Em Configurações, tocar "aviso de teste em 1 minuto" e fechar o app: em até dois minutos o aviso chega.
2. Tocar o botão duas vezes seguidas: chegam dois avisos com pelo menos a distância mínima entre eles, não no mesmo minuto.
3. Tocar o botão e reiniciar o servidor na VPS logo depois: quando ele volta, o aviso ainda chega (não se perdeu por ter passado do minuto).
4. Abrir o endereço de saúde do servidor: aparece a hora da última rodada, com menos de dois minutos.
5. Tocar o botão depois das 22h: não chega nada à noite; o registro fica como vencido, porque o aviso de teste vale poucos minutos.
6. Abrir o sino no app: os avisos de teste recebidos aparecem no topo da lista. Com mais de 30 avisos guardados, aparece "listar mais", e tocar nele traz os anteriores.

## Riscos

- **Relógio parado sem ninguém perceber** (servidor travado, processo sem reiniciar). Corte: a hora da última rodada na rota de saúde. Não há alerta automático: o usuário decidiu ficar sem alerta de queda (`servidor-na-vps`).
- **Aviso preso à noite saindo às 4h30**, com som, e acordando a pessoa. Corte: nenhum horário fixo do catálogo cai antes das 7h, e a validade curta por tipo faz o que ficou preso vencer antes das 4h30; se algum tipo futuro puder sobrar, ele declara uma validade que termina antes do fim do silêncio.
- **Hora marcada de madrugada.** Um compromisso às 5h faz o aviso de 1 hora antes tocar às 4h. É o comportamento pedido; vale só para o que a pessoa marcou.
- **Sino com 30 a 40 linhas novas por dia.** Corte: 30 por vez, com "listar mais"; se a lista ficar cansativa, o agrupamento por dia é só de tela e fica para `chat-inicio` ou `ajustes-de-avisos`.
- **Dependência de `servidor-na-vps`**: sem ela a fila existe, mas ninguém a roda em produção. Corte: os testes cobrem tudo chamando a rodada direto; a publicação espera a VPS.
- **Fila e envios diretos convivendo** até `avisos-essenciais` terminar: os avisos antigos não respeitam silêncio nem distância. Corte: aceito por poucos dias; `avisos-essenciais` desliga os antigos no mesmo passo em que liga os novos.
- **Um núcleo só na VPS**: a rodada é leve (duas pessoas, dezenas de registros por dia). Corte: se uma rodada passar de alguns segundos, o tempo dela aparece no registro do servidor para investigar.
- **Contrato do tipo mal definido** e precisar mudar quando os tipos reais chegarem. Corte: o tipo `G.teste` exercita todos os pontos do contrato; mudanças entram em `avisos-essenciais`.

## Entrega para as próximas

- Registro `NotificationJob` (nome de `costuras.md`). Estados gravados em inglês, como o resto do código: `pending`, `sent`, `canceled`, `expired`, `answered`.
- `services/notify/queue.js`: `schedule` (agendar), `cancelForItem` (cancelar os avisos de um item), `itemChanged` (um item mudou), `runTick` (rodada do relógio) e `planDay` (montar os avisos do dia de uma pessoa) — os cinco nomes de `costuras.md`.
- `services/notify/catalog.js` como casca: o contrato que `avisos-essenciais` e `catalogo-completo` preenchem (família, grupo de som, prioridade, validade, chave que desliga, se é "de hora marcada", "ainda vale?", "monte o texto", "o que planejar para o dia"), mais o tipo de teste `G.teste`.
- `itemChanged` é o ponto que `acoes-do-robo` chama em "cada ação avisa a fila".
- Em `utils/dayKey.js`: `dayKeyFromDate` exportada (se `chat-inicio` não tiver feito antes; `costuras.md` deixa para quem chegar primeiro), hora atual de São Paulo e "dia + hora para instante".
- Campos `quietStart` (22:00), `quietEnd` (04:30) e `pausedUntil` em `Settings`, para `ajustes-de-avisos` dar a tela.
- `GET /api/notifications/feed` e o sino lendo a fila: `chat-inicio` usa o mesmo sino na tela inicial; `medir-avisos`, ao decidir por quanto tempo guardar os avisos, decide também até onde o "listar mais" alcança.
- Campos de medição no registro (enviado, aberto, respondido), vazios, para `medir-avisos` e `botoes-no-aviso`.

## Aparência

Segue a ordem de [visual.md](../../roadmaps/app-ativo/visual.md): capturas "antes", protótipo, construção, movimento, acabamento e revisão final. Skills além do padrão nesta tarefa: só as do padrão. A tarefa só fica pronta com as capturas "depois" e sem achado que bloqueie.

## Fora do escopo

- Os tipos de aviso de verdade e seus textos (`avisos-essenciais`, `catalogo-completo`).
- Migrar e desligar os envios diretos de hoje (`avisos-essenciais`).
- Botões e a rota de ação (`botoes-no-aviso`).
- A tela de preferências, nível por pessoa e tom (`ajustes-de-avisos`).
- Texto por IA (`texto-por-ia`) e medição (`medir-avisos`).
- Atingir o piso de 28 a 30 avisos por dia (depende do catálogo completo).
- Retirar da tela do celular um aviso já entregue; a troca acontece pelo próximo aviso com a mesma etiqueta.
- Filtrar o sino por tipo, agrupar por dia ou responder a um aviso de dentro do sino.
- Mexer na parte "próximos lembretes" do sino, que continua como está.

## Conferência em produção (18/12/2026)

- Publicado no `main` (91060a7); o fluxo do GitHub atualizou a VPS. `/api/health` mostra `notifyQueue` com rodada a cada minuto.
- Com a conta `Teste` (sem celular registrado): o aviso de teste foi agendado (pendentes: 1), o serviço foi reiniciado na VPS antes da hora, e na rodada seguinte a fila o tratou (pendentes: 0; sem aparelho ele é cancelado, como decidido). O relógio voltou sozinho depois do reinício.
- A chegada no celular não foi conferida à parte: o usuário confirmou que os avisos chegam nos dois celulares e pediu para seguir, avisando se der problema.
