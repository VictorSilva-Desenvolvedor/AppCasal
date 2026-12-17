# Tarefa: Fila de avisos (a única porta de saída)

**Status**: Brainstormed · **Tipo**: Backend (mais um botão de teste em Configurações) · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 1 · **Depende de**: servidor-na-vps, entrega-de-avisos

## Problema

Hoje cada aviso é decidido e enviado no mesmo instante, por quem o criou, sem ninguém olhando o conjunto. Não existe um lugar que saiba "o que esta pessoa ainda vai receber hoje", então não dá para cancelar um lembrete quando a tarefa foi feita, nem segurar avisos à noite, nem evitar três avisos no mesmo minuto. O lembrete de hábito só sai se o servidor estiver acordado exatamente no minuto marcado; se perder aquele minuto, o aviso some. E a conta de "hoje" dos lembretes de compromisso usa o horário universal: das 21h à meia-noite, para o servidor já é amanhã.

## Como funciona hoje

Caso concreto: o hábito "Ler" tem lembrete às 20:30.

1. O servidor tem um relógio que roda a cada minuto (`calendario-web/backend/src/server.js:29-35`) e chama a conferência de hábitos. Esse relógio só existe quando o servidor roda como programa contínuo; na Vercel ele não roda, e o agendamento da Vercel só tem duas entradas diárias (`vercel.json:9-12`). O próprio arquivo da rota explica que precisaria de um serviço externo chamando a cada minuto (`api/cron/habit-reminders.js:5-8`).
2. A conferência busca hábitos cujo horário é **igual** ao minuto atual (`backend/src/services/habitReminderService.js:24-26`). Se o servidor reiniciou às 20:30 e voltou às 20:31, o lembrete daquele dia não existe mais.
3. Para não repetir, grava uma marca "já lembrei hoje" (`habitReminderService.js:47-56`, registro `HabitReminderLog`). Para compromissos há outra marca, separada (`reminderService.js:78-88`, registro `ReminderLog`).
4. O envio acontece ali mesmo (`habitReminderService.js:59`). Não há prioridade, distância entre avisos nem silêncio à noite.
5. Os avisos do parceiro saem direto de dentro das rotas, na hora da ação, em mais de 70 pontos, todos passando por `notifyPartner` (`backend/src/services/notificationService.js:10-35`).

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
- Entre 22h e 7h (padrão) nada é enviado; o que ainda valer sai depois das 7h.
- Toda conta de dia e hora é feita em horário de São Paulo.
- Em Configurações há um botão "aviso de teste em 1 minuto", que prova o caminho inteiro: fila, relógio, entrega.

Esta tarefa entrega a **máquina**. Os avisos de verdade (compromisso, hábito, tarefa, resumos) entram em `avisos-essenciais`.

## Decisões já tomadas

- Uma fila por pessoa é a única porta de saída; nenhum aviso é enviado direto (roadmap, "O motor de notificações").
- O relógio roda a cada minuto, dentro do servidor, na VPS, e envia o que venceu desde a última rodada.
- Antes de enviar, relê o item: feito, apagado ou alterado cancela.
- Prioridade quando dois caem juntos: hora marcada, dinheiro vencendo, robô, parceiro, hábito e tarefa, resumo, lazer.
- Silêncio à noite, 22h a 7h por padrão, e "pausar por 2h", ajustáveis por pessoa (a tela de ajuste é de `ajustes-de-avisos`).
- Todo cálculo de dia e hora usa São Paulo, pelo utilitário `utils/dayKey.js` (`costuras.md`).
- Um aviso entregue que perdeu o sentido é trocado por outro com a mesma etiqueta.
- A VPS foi antecipada para a primeira entrega justamente por causa do relógio de minuto.

## Restrições e notas

- **"O que venceu desde a última rodada" é decidido pelo estado, não pelo relógio.** A rodada pega tudo que está pendente com hora menor ou igual a agora. Não depende de lembrar quando foi a rodada anterior, então uma rodada perdida não perde aviso.
- **Reler o item precisa de quem conheça o item.** Cada tipo de aviso traz uma função "ainda vale?" e uma função "monte o texto com os dados de agora". Essas funções moram no `catalog`. Para a fila existir antes dos tipos reais, esta tarefa cria o **esqueleto** do `catalog` (o contrato de um tipo e o tipo `system.test`). `costuras.md` atribui o `catalog` a `avisos-essenciais`; a mudança é só de quem cria a casca.
- **"Mudou" é detectado guardando a base do aviso.** O registro guarda os dados usados para calcular a hora (por exemplo, dia e hora do compromisso). Se, ao reler, a base for outra, cancela; o replanejamento cria o aviso certo.
- **O texto é montado na hora de enviar**, com os dados daquele instante, e o que foi enviado fica gravado no registro (título, segunda linha e a origem: texto fixo ou IA). A tarefa `texto-por-ia` preencherá a segunda linha antes; aqui só existem os campos.
- **De onde vêm os avisos de coisas que repetem.** Um hábito diário não "cria" um aviso por dia sozinho. Por isso a fila tem duas entradas além de "agendar": `planDay` (uma passada por dia, logo após a virada e também na subida do servidor, que pergunta a cada tipo "o que esta pessoa tem para hoje?") e `itemChanged` (chamada quando um item é criado, editado, feito ou apagado: cancela os pendentes daquele item e replaneja). Como a chave é única, rodar `planDay` duas vezes não duplica. Esses dois nomes não estão em `costuras.md`.
- **Duas rodadas ao mesmo tempo não podem enviar o mesmo aviso.** A rodada "reserva" o registro antes de enviar (uma marca de hora no próprio registro, numa operação só), e uma rodada não começa se a anterior ainda não terminou. Os cinco estados de `costuras.md` ficam como estão; a reserva é um campo, não um estado novo.
- **Falha de envio.** Erro passageiro (rede, Firebase fora) mantém o aviso pendente para a próxima rodada, até a validade. "Pessoa sem nenhum aparelho" cancela com o motivo anotado.
- **Avisos que esperam podem vencer.** Com um por rodada e distância mínima, um aviso de baixa prioridade pode esperar; se a validade passar, vence. É o comportamento desejado, e por isso todo tipo precisa declarar validade.
- **Silêncio e o limite da janela.** O silêncio vale de 22:00 inclusive até 07:00 exclusive. Um aviso marcado para as 22:00 em ponto fica preso; isso bate com o "fechamento às 22h" do exemplo do roadmap e está como pergunta em `avisos-essenciais`.
- **Campos novos em `Settings`** (só no banco, com valor padrão; a tela é de `ajustes-de-avisos`): início e fim do silêncio e "pausado até". Nomes propostos: `quietStart`, `quietEnd`, `pausedUntil`. Não estão em `costuras.md`.
- **As chaves liga/desliga de hoje continuam valendo.** Cada tipo declara qual chave o desliga (a mesma ideia do `settingsFlag` de `notifyPartner`, `notificationService.js:17`); a rodada cancela o aviso de quem desligou.
- **O relógio só funciona em servidor contínuo.** O ponto de ligação é o relógio de minuto que já existe em `server.js:29-35`; em produção ele só roda depois de `servidor-na-vps`. Se aquela tarefa mudar onde os relógios moram, a ligação acompanha.
- **Brasil sem horário de verão**: São Paulo está fixo em três horas atrás do horário universal desde 2019. Mesmo assim a conversão passa pelo utilitário, sem "-03:00" escrito à mão.
- **Limpeza do histórico**: com cerca de 80 registros por dia para o casal, não há pressa. Fica sem limpeza automática nesta tarefa; `medir-avisos` decide por quanto tempo guardar.
- **O sino do app não muda aqui.** Ele continua mostrando só o histórico `Notification` (ver pergunta 3).

## Perguntas em aberto

**1. Qual a distância mínima entre dois avisos para a mesma pessoa?**

- **A. 2 minutos.** Custo: rajadas quase coladas quando várias coisas caem juntas; mais chance de o Android reduzir o som.
- **B. 5 minutos**, com exceção para hora marcada ("faltam 15 minutos" não espera). Custo: num minuto cheio, o terceiro aviso sai 10 minutos depois.
- **C. 10 minutos.** Custo: com 30 a 40 avisos por dia, avisos de baixa prioridade passam a vencer na espera.
- **Recomendação**: B.
- **Valor provisório**: 5 minutos, hora marcada passa na frente.

**2. Compromisso cedo ou tarde (por exemplo 6h30 ou 23h): o aviso de "1 hora antes" cai dentro do silêncio. O que acontece?**

- **A. Hora marcada fura o silêncio**, com som. Custo: pode tocar de madrugada, mas só para algo que a própria pessoa marcou.
- **B. Nunca fura**; o compromisso aparece só no resumo da véspera. Custo: a pessoa pode perder a hora.
- **C. Fura sem som** (chega em silêncio). Custo: uma regra a mais; aviso que não toca de madrugada ajuda pouco.
- **Recomendação**: A.
- **Valor provisório**: A, só para os tipos de hora marcada.

**3. O sino dentro do app passa a mostrar os avisos da fila?**

- **A. Não nesta entrega**; o sino continua com o que o parceiro fez. Custo: nenhum; o aviso perdido no celular não fica listado no app.
- **B. Sim, todos.** Custo: uma tela de lista nova e 30 a 40 linhas por dia no sino.
- **C. Só os que pedem ação e ainda estão sem resposta.** Custo: a lista nova, com filtro; faz mais sentido junto de `chat-inicio`, que redesenha a tela inicial.
- **Recomendação**: A agora; C quando `chat-inicio` for planejada.
- **Valor provisório**: A.

## Onde cada coisa mora

- **Dia e hora em São Paulo** — estender `backend/src/utils/dayKey.js`: exportar `dayKeyFromDate` (já escrita), extrair para lá a "hora atual em São Paulo" que hoje está em `habitReminderService.js:14-21`, e criar a conversão "dia + hora de São Paulo para o instante real".
- **Registro da fila** — novo: `backend/src/models/NotificationJob.js` (nome de `costuras.md`), com `team` como todo o resto.
- **Agendar, cancelar, item mudou, planejar o dia, rodada** — novo: `backend/src/services/notify/queue.js`.
- **Contrato de um tipo de aviso e o tipo de teste** — novo: `backend/src/services/notify/catalog.js` (só a casca; os tipos reais vêm depois).
- **Envio** — reaproveitar `deliver`, de `entrega-de-avisos`.
- **Relógio de minuto** — reaproveitar o que já existe em `backend/src/server.js:29-35` (biblioteca `node-cron`, já instalada); a virada do dia em `server.js:37-51`; a recuperação na subida segue o exemplo de `server.js:19`.
- **Preferências** — estender `backend/src/models/Settings.js` com os três campos de silêncio e pausa, e `controllers/settingsController.js` para aceitá-los.
- **Estado do relógio** — estender a rota de saúde em `backend/src/app.js:85` (hora da última rodada e quantos pendentes).
- **Botão de teste** — estender a rota de push (`backend/src/routes/pushRoutes.js`) e o botão que já existe em `frontend/src/features/settings/FcmTestButton.jsx`.

## Plano de testes

Todos no backend (jest, banco de teste em memória de `backend/tests/helpers/db.js`), com `deliver` simulado e a hora "agora" passada como parâmetro, para o teste não depender do relógio da máquina. Arquivos novos em `backend/tests/integration/services/` (fila) e o já existente `backend/tests/unit/utils/dayKey.test.js` (hora).

- **UC1** — agendar duas vezes o mesmo aviso deixa um registro só; agendar de novo com outra hora atualiza o pendente. Missões 2 e 3.
- **UC2** — aviso que venceu 10 minutos atrás (servidor estava fora) e ainda está na validade é enviado na primeira rodada. Missões 5 e 6.
- **UC3** — aviso fora da validade vira "vencido" e `deliver` não é chamado. Missão 6.
- **UC4** — item feito, apagado ou alterado entre o agendamento e a rodada: o aviso é cancelado e não sai. Missão 7.
- **UC5** — dois avisos vencidos para a mesma pessoa: sai só o de maior prioridade; o outro sai numa rodada depois da distância mínima. Missão 8.
- **UC6** — duas pessoas com um aviso cada recebem na mesma rodada. Missão 8.
- **UC7** — aviso das 23h não sai; às 7h sai se ainda valer; pausa de 2h segura do mesmo jeito; hora marcada segue o valor provisório da pergunta 2. Missão 9.
- **UC8** — cancelar os avisos de um item cancela só os pendentes daquele item. Missão 4.
- **UC9** — duas rodadas disparadas ao mesmo tempo enviam o aviso uma vez só. Missão 10.
- **UC10** — 21h30 de São Paulo continua sendo o mesmo dia; "dia + 21:30" vira o instante certo; a data de criação de um hábito vira o dia certo (cobre a função que estava sem exportar). Missão 1.
- **UC11** — erro passageiro de envio mantém o aviso pendente; "sem aparelho" cancela com motivo. Missão 6.
- **UC12** — pessoa que desligou aquele tipo nas chaves de hoje não recebe; o aviso é cancelado. Missão 9.
- **UC13** — "item mudou" cancela os pendentes do item e pede o replanejamento; planejar o mesmo dia duas vezes não duplica. Missão 11.
- **UC14** — a rota de saúde mostra a hora da última rodada. Missão 12.

Já existem e precisam continuar passando: `backend/tests/unit/utils/dayKey.test.js`, `unit/services/habitStreakService.test.js` (usa o utilitário de dia), `integration/services/taskItemResetService.test.js` e o restante de `npm test` em `calendario-web/backend`. No frontend, `npm test` e `npm run build` em `calendario-web/frontend`.

Só em servidor real: o relógio rodando sozinho a cada minuto e sobrevivendo a um reinício (passos de verificação manual).

## Missões

- [ ] Missão 1: Backend (extração) — hora de São Paulo num lugar só: exportar "data para dia", mover "hora atual" para o utilitário e criar "dia + hora para instante" — verify: test (UC10)
- [ ] Missão 2: Backend — registro `NotificationJob` com chave única, estados e índices de busca — verify: test (UC1)
- [ ] Missão 3: Backend — agendar um aviso sem duplicar e reagendar o que ainda está pendente — verify: test (UC1)
- [ ] Missão 4: Backend — cancelar os avisos pendentes de um item — verify: test (UC8)
- [ ] Missão 5: Backend — casca do `catalog`: o que todo tipo de aviso precisa declarar, mais o tipo `system.test` — verify: test (UC2)
- [ ] Missão 6: Backend — a rodada: pegar o que venceu, marcar "vencido" o que passou da validade, enviar por `deliver` e tratar falha — verify: test (UC2, UC3, UC11)
- [ ] Missão 7: Backend — reler o item antes de enviar e cancelar se foi feito, apagado ou mudou — verify: test (UC4)
- [ ] Missão 8: Backend — um aviso por pessoa por rodada, ordem de prioridade e distância mínima — verify: test (UC5, UC6)
- [ ] Missão 9: Backend — silêncio à noite, pausa e chaves de desligar por pessoa, com os campos novos em `Settings` — verify: test (UC7, UC12)
- [ ] Missão 10: Backend — trava para duas rodadas não enviarem o mesmo aviso — verify: test (UC9)
- [ ] Missão 11: Backend — "item mudou" e "planejar o dia" (a mecânica, ainda sem tipos reais) — verify: test (UC13)
- [ ] Missão 12: Backend — ligar a rodada no relógio de minuto, rodar uma vez na subida, planejar o dia na virada e mostrar o estado na rota de saúde — verify: test (UC14)
- [ ] Missão 13: Full-stack — botão "aviso de teste em 1 minuto" em Configurações — verify: build
- [ ] Missão 14: Verificação no servidor — rodar o roteiro de "Como saber que ficou pronto" na VPS — verify: build

## Como saber que ficou pronto

1. Em Configurações, tocar "aviso de teste em 1 minuto" e fechar o app: em até dois minutos o aviso chega.
2. Tocar o botão duas vezes seguidas: chegam dois avisos com pelo menos a distância mínima entre eles, não no mesmo minuto.
3. Tocar o botão e reiniciar o servidor na VPS logo depois: quando ele volta, o aviso ainda chega (não se perdeu por ter passado do minuto).
4. Abrir o endereço de saúde do servidor: aparece a hora da última rodada, com menos de dois minutos.
5. Tocar o botão depois das 22h: não chega nada à noite; o registro fica como vencido, porque o aviso de teste vale poucos minutos.

## Riscos

- **Relógio parado sem ninguém perceber** (servidor travado, processo sem reiniciar). Corte: a hora da última rodada na rota de saúde; o alerta automático é de `servidor-na-vps`.
- **Rajada às 7h** com tudo o que ficou preso à noite. Corte: validade curta por tipo (a maioria vence antes das 7h), um por rodada e distância mínima; o resumo da manhã cobre o resto.
- **Dependência de `servidor-na-vps`**: sem ela a fila existe, mas ninguém a roda em produção. Corte: os testes cobrem tudo chamando a rodada direto; a publicação espera a VPS.
- **Fila e envios diretos convivendo** até `avisos-essenciais` terminar: os avisos antigos não respeitam silêncio nem distância. Corte: aceito por poucos dias; `avisos-essenciais` desliga os antigos no mesmo passo em que liga os novos.
- **Um núcleo só na VPS**: a rodada é leve (duas pessoas, dezenas de registros por dia). Corte: se uma rodada passar de alguns segundos, o tempo dela aparece no registro do servidor para investigar.
- **Contrato do tipo mal definido** e precisar mudar quando os tipos reais chegarem. Corte: o tipo `system.test` exercita todos os pontos do contrato; mudanças entram em `avisos-essenciais`.

## Entrega para as próximas

- Registro `NotificationJob` (nome de `costuras.md`). Estados gravados em inglês, como o resto do código: `pending`, `sent`, `canceled`, `expired`, `answered`.
- `services/notify/queue.js`: `schedule` (agendar), `cancelForItem` (cancelar os avisos de um item), `runTick` (rodada do relógio) — as três capacidades de `costuras.md`, que não dava os nomes das funções — e mais `itemChanged` e `planDay`, que faltavam lá.
- `services/notify/catalog.js` como casca: o contrato que `avisos-essenciais` e `catalogo-completo` preenchem (família, grupo de som, prioridade, validade, chave que desliga, "ainda vale?", "monte o texto", "o que planejar para o dia").
- `itemChanged` é o ponto que `acoes-do-robo` chama em "cada ação avisa a fila".
- Em `utils/dayKey.js`: `dayKeyFromDate` exportada, hora atual de São Paulo e "dia + hora para instante".
- Campos `quietStart`, `quietEnd` e `pausedUntil` em `Settings`, para `ajustes-de-avisos` dar a tela.
- Campos de medição no registro (enviado, aberto, respondido), vazios, para `medir-avisos` e `botoes-no-aviso`.

## Fora do escopo

- Os tipos de aviso de verdade e seus textos (`avisos-essenciais`, `catalogo-completo`).
- Migrar e desligar os envios diretos de hoje (`avisos-essenciais`).
- Botões e a rota de ação (`botoes-no-aviso`).
- A tela de preferências, nível por pessoa e tom (`ajustes-de-avisos`).
- Texto por IA (`texto-por-ia`) e medição (`medir-avisos`).
- Atingir o piso de 28 a 30 avisos por dia (depende do catálogo completo).
- Retirar da tela do celular um aviso já entregue; a troca acontece pelo próximo aviso com a mesma etiqueta.
- Mostrar a fila no sino do app.
