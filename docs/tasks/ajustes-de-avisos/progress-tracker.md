# Tarefa: Ajustes de avisos em Configurações

**Status**: Em andamento · **Tipo**: Full-stack · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 2 · **Depende de**: avisos-essenciais

Caminhos relativos a `calendario-web/`. "Família" é um assunto de aviso (Compromissos, Hábitos, Tarefas, Dinheiro e veículo, Casal, Lazer, Robô, Resumos; letras A a H em `costuras.md`). "Tipo" é um aviso específico dentro da família (por exemplo "1 hora antes"). "Grupo de som" é uma das quatro gavetas em que um aviso sai: `atencao` e `casal` tocam; `conversa` e `sistema` chegam em silêncio.

## Problema

Com 30 a 40 avisos por dia, cada pessoa precisa conseguir dizer ao app o que quer receber, o que pode tocar, quanto é demais e quando quer sossego. Hoje a tela de Configurações só oferece cinco caixas de marcar, que cobrem uma parte pequena dos avisos e nada dizem sobre som, quantidade, tom, noite ou pausa. Sem esses ajustes, quem se incomodar só tem uma saída: bloquear as notificações do app inteiro no celular, e aí o app perde o que tem de mais importante.

## Como funciona hoje

Caso concreto: o Victor quer parar de receber "a Maria fez tal coisa" durante o trabalho, mas continuar com os lembretes de compromisso.

1. Ele abre Configurações (`frontend/src/features/settings/SettingsPage.jsx:78-80`), que mostra três blocos seguidos: ativar avisos no navegador (`PushNotificationToggle`), o botão de teste do Android (`FcmTestButton`) e "Preferências do sistema" (`PreferencesForm`).
2. Em "Preferências do sistema" há cinco caixas de marcar sobre avisos, misturadas com outras preferências (`frontend/src/features/settings/PreferencesForm.jsx:79-112`): silenciar lembretes de evento, avisar de convite, silenciar lembretes de hábito, avisar quando o parceiro já fez o hábito, avisar quando o parceiro faz algo no app. Nada muda até tocar em "Salvar preferências" (`:146-148`).
3. Ele desmarca a última caixa e salva. O app manda tudo para o servidor (`frontend/src/context/ThemeContext.jsx:97-110`), que grava campo por campo (`backend/src/controllers/settingsController.js:16-52`) nas chaves de `backend/src/models/Settings.js:14-19`.
4. Daí em diante ele não recebe nenhum aviso do que a parceira faz, a qualquer hora: `backend/src/services/notificationService.js:30-31` desiste do envio quando a chave está desligada. O histórico do sino continua sendo gravado (`:28`). Não existe "só durante o trabalho", nem "receba, mas sem som".
5. Cada chave é lida num lugar diferente: `remindersMuted` em `backend/src/services/reminderService.js:40`; `habitRemindersMuted` em `backend/src/services/habitReminderService.js:42`; `notifyOnHabitNudge` em `backend/src/services/habitNudgeService.js:24` e `:48`; `notifyOnInvite` em `backend/src/controllers/invitationController.js:21` e `:34`.
6. A sexta chave, `notificationChannel` (WhatsApp, push ou os dois), é gravada (`settingsController.js:39`) e nenhum envio a lê. Ela nem aparece na tela.
7. No Android todo aviso sai num canal só, com som (`backend/src/services/fcmService.js:8` e `:42-55`).

O que a Entrega 1 muda antes desta tarefa (lido nos planos, ainda não no código):

- Quatro grupos de som viram quatro canais no Android, criados pelo app (plano de `entrega-de-avisos`). Depois de criado, **o app não consegue mais mudar o som de um canal**; só a pessoa, nas configurações do Android.
- `Settings` ganha `quietStart`, `quietEnd` e `pausedUntil`, com o servidor já aceitando gravá-los, e a fila já segura os avisos no silêncio e na pausa (plano de `fila-de-avisos`). Falta a tela.
- Cada tipo de aviso declara qual das chaves antigas o desliga; tarefas e resumos não têm chave nenhuma (plano de `avisos-essenciais`).
- A Entrega 1 gera cerca de 20 avisos num dia cheio e 10 num dia parado.

## Resultado

- Configurações ganha uma página própria, "Avisos", com tudo sobre notificação num lugar só.
- Cada pessoa liga e desliga cada uma das oito famílias e, dentro de "Mais opções", cada tipo.
- Cada pessoa escolhe, por família, se os avisos tocam: do jeito que o app sugere, sempre com som ou sempre em silêncio.
- Três níveis de quantidade: Completo (o padrão, mira 30 a 40 por dia, piso perto de 28), Médio (perto de 15 a 20) e Essencial (perto de 6 a 10).
- Tom dos textos: direto, carinhoso ou brincalhão, com um exemplo de cada.
- Silêncio à noite com hora de início e de fim, e um botão "Pausar por 2 horas" com "Retomar agora".
- Toda mudança vale na hora, sem botão "Salvar", e vale para os avisos que já estavam na fila.
- Quem já tinha mexido nas cinco caixas antigas encontra a página nova já refletindo aquelas escolhas, sem refazer nada.
- As cinco caixas antigas saem de "Preferências do sistema".

## Decisões já tomadas

- Nível por pessoa: quem quiser menos escolhe um nível mais leve. O padrão mira 30 a 40 avisos por dia, com piso perto de 28 a 30.
- Som: tocam os avisos que pedem atenção; chegam em silêncio as respostas do chat e os avisos simples de uso. Em Configurações cada pessoa muda o que toca e o que não toca.
- Silêncio à noite, 22h a 4h30 por padrão (decisão do usuário em 17/12/2026; antes era até as 7h), e "pausar por 2h", ajustáveis por pessoa. Só os avisos de hora marcada de um compromisso (`A.1h`, `A.15min`, `A.na-hora`) tocam dentro do silêncio.
- Outras decisões de 17/12/2026 que valem aqui: o convite saiu do app, então não há chave nem tipo de convite; o aviso "foi?" só existe depois de `habito-tarefa`; o aviso de bloco de tarefas fechado (`E.bloco-fechado`) é da família Casal; Configurações já tem a aba "Uso da IA", criada em `chat-inicio`.
- Tons: direto, carinhoso e brincalhão.
- Push do app, por pessoa: as preferências são de cada um, não do casal.
- As oito famílias e os quatro grupos de som são os de `costuras.md`.
- Nenhum aviso sai direto: tudo passa pela fila, então as preferências são conferidas num lugar só.

## Restrições e notas

- **"O que toca" é escolher o grupo, não mudar o som do canal.** Como o app não pode mudar o som de um canal do Android, a escolha da pessoa decide em que grupo cada aviso sai. "Sempre com som": os tipos da família saem em `atencao` (família Casal sai em `casal`). "Sempre em silêncio": saem em `sistema` (família Robô sai em `conversa`). "Como o app sugere": cada tipo sai no grupo que o catálogo definiu. Na web vale a mesma escolha, porque o navegador recebe o grupo e mostra sem som os silenciosos (plano de `entrega-de-avisos`).
- **O Android tem a palavra final.** Se a pessoa silenciar um canal inteiro nas configurações do Android, o app não consegue desfazer. A página mostra esse estado quando conseguir ler (a confirmar no aparelho se a lista de canais devolve a situação atual) e explica o caminho para reverter. Um atalho que abre direto a tela de avisos do Android depende de plugin ou de poucas linhas nativas: a confirmar; se custar caro, fica só o texto.
- **O nível não se decide só pela prioridade.** A prioridade P1 a P7 serve para a fila escolher quem sai primeiro. "Amanhã: Dentista" é P5 e o resumo da manhã é P6, mas os dois são essenciais. Por isso cada tipo passa a declarar o nível mais leve em que aparece. O plano de `catalogo-completo` dizia que os níveis usariam as prioridades; aqui muda.
- **Os níveis, tipo a tipo, com os tipos da Entrega 1:**

| Nível | O que entra | Por dia |
|---|---|---|
| Essencial | Compromisso (véspera, 1 hora antes, 15 minutos antes), hábito na hora, conta vencendo e atrasada, pergunta do robô, resumo da manhã | 6 a 10 |
| Médio | O Essencial mais: abrir e fechar período das tarefas, sequência em risco, bloco de tarefas fechado pelo par, "foi?" (quando existir), contagem de dias, o que o parceiro fez, fechamento do dia, itens "confira" | 15 a 20 |
| Completo | Tudo, mais os tipos leves que completam o dia parado (parciais, placar, prévia, pulso, sugestão) | 30 a 40, piso 28 |

- **Sem `catalogo-completo`, o Completo rende cerca de 20.** Esta tarefa depende só de `avisos-essenciais`. O piso de 28 só existe depois que o catálogo completo e a regra do dia parado chegarem; a página mostra a estimativa real do momento, não a promessa.
- **Uma só pergunta para tudo: "esta pessoa pode receber este aviso agora?".** Hoje a resposta está espalhada em cinco lugares. Passa a ser uma função só, usada em dois momentos: ao planejar o dia (não cria o aviso) e na hora de enviar (cancela o que já estava criado). É assim que a mudança vale na hora.
- **Migração sem mexer no banco à mão.** Enquanto a pessoa não salvar nada na página nova, o servidor lê as chaves antigas e as traduz. No primeiro salvamento, grava o formato novo e para de olhar as antigas. As chaves antigas ficam no banco, sem uso, para dar volta atrás.

| Chave antiga | Vira |
|---|---|
| `remindersMuted` ligada | Família Compromissos desligada |
| `habitRemindersMuted` ligada | Família Hábitos desligada |
| `notifyOnHabitNudge` desligada | Tipo "empurrão" desligado |
| `notifyOnInvite` (ligada ou desligada) | Ignorada: o convite saiu do app. O campo fica no banco, sem uso |
| `notifyOnPartnerActivity` desligada | Os tipos de "o que o parceiro fez" desligados um a um, inclusive o bloco fechado; o empurrão segue a chave própria |
| `notificationChannel` | Aposentada: nenhum envio a lê |

- **Enquanto existir `E.direto`.** Antes de `catalogo-completo`, os avisos do parceiro passam pela fila num tipo provisório só. Nesse período, a família Casal tem três linhas em "Mais opções" (o que o parceiro fez, empurrão, bloco de tarefas fechado), casadas com a categoria que cada envio já carrega (`notificationService.js:16`). Quando os tipos de verdade chegarem, a lista cresce sozinha, porque a página lê o catálogo.
- **O sino do app não obedece a estes ajustes.** Hoje o histórico é sempre gravado, mesmo com a chave desligada (`notificationService.js:28`). Continua assim: desligar uma família tira o aviso do celular, não o registro no sino.
- **Silêncio que engole os resumos.** O fechamento sai às 21h45 e vale até 23h30. Se a pessoa puser o silêncio para começar às 21h, ele nunca chega. Regra nova: o resumo da manhã sai na hora que for mais tarde entre 7h e o fim do silêncio; o fechamento sai na hora que for mais cedo entre 21h45 e 15 minutos antes do silêncio.
- **Hora marcada no silêncio.** A fila decidiu, provisoriamente, que o aviso de compromisso com hora fura o silêncio, com som. Aqui isso vira uma caixa na página, ligada por padrão, para cada um decidir. Na pausa a regra é outra pergunta (pergunta 1).
- **A pausa é contada pelo servidor.** O app pede "pausar por 120 minutos" e o servidor calcula a hora, para o relógio errado de um celular não esticar a pausa. A pausa vale para todos os aparelhos da pessoa.
- **Tom sem IA não muda nada.** O tom só tem efeito depois de `texto-por-ia`. Se aquela tarefa ainda não estiver pronta, o bloco de tom não aparece.
- **Conta sem par.** Conta nova começa sozinha até convidar alguém (`PRODUCT.md`). A família Casal aparece desabilitada, com a frase "Vale quando você convidar seu par". As telas descobrem o par procurando outro usuário na lista (por exemplo `frontend/src/features/doces/DocesPage.jsx:107`).
- **Desligar a família Robô tem efeito colateral.** Sem o aviso, a pergunta do robô vence sem resposta e ele grava o palpite. A página avisa isso na hora de desligar.
- **Não existe interruptor nem seletor de opções na biblioteca de componentes.** `frontend/src/components/ui/` tem botão, campo, cartão, modal e outros, mas nada de liga/desliga nem de "escolha uma de três". Os dois nascem aqui, seguindo `DESIGN.md` (área de toque de pelo menos 40 px, contraste AA nos temas claro e escuro e nos temas de cor).
- **Teste de tela.** O vitest do projeto só cobre funções puras. As frases e contas da página ficam em funções puras testadas; a página em si é conferida no `npm run build` e à mão.

## Perguntas em aberto

**Respostas do usuário na segunda rodada (17/12/2026).** Onde o texto deste plano disser outra coisa, vale o que está aqui.

- 1: (a) na pausa de 2h o aviso de hora marcada sai sem som. 2: (a) Completo, Médio e Essencial. Já eram os valores do plano.
- 3: não foi levada ao usuário; vale (a).
- Vem de `robo-no-grupo`: Configurações ganha o campo "nome do robô", que aparece depois do 🤖 nas mensagens do grupo.

1. **Durante a "pausa de 2 horas", o aviso de compromisso com hora marcada sai?**
   - (a) Sai, mas em silêncio. Custo: uma regra a mais na fila; a pessoa pode não ver.
   - (b) Não sai; se ainda valer quando a pausa acabar, sai depois. Custo: risco de perder a hora de algo que ela mesma marcou.
   - (c) Sai com som, como no silêncio da noite. Custo: a pausa deixa de ser sossego garantido.
   - Recomendação: (a). **Valor provisório: (a).**
2. **Os três níveis e seus nomes servem?**
   - (a) Completo, Médio e Essencial, como na tabela. Custo: nenhum.
   - (b) Só dois: Completo e Essencial. Custo: quem acha 30 demais cai direto para menos de 10.
   - (c) Um controle de número ("quero até N por dia"). Custo: o app corta por ordem de prioridade e a pessoa não sabe o que deixou de receber.
   - Recomendação: (a). **Valor provisório: (a).**
3. **O que fazer com as escolhas antigas de quem silenciou "lembretes de hábito"?** A caixa antiga só calava o lembrete na hora; a família Hábitos nova tem também sequência em risco, marcos e parciais.
   - (a) Desliga a família inteira. Custo: a pessoa não vê os tipos novos até religar.
   - (b) Desliga só "na hora" e "sequência em risco". Custo: quem tinha pedido silêncio passa a receber marcos e parciais sem ter pedido.
   - (c) Ignora as chaves antigas e começa todo mundo no padrão. Custo: desrespeita uma escolha já feita.
   - Recomendação: (a). **Valor provisório: (a).**

## Onde cada coisa mora

| Capacidade | O que fazer |
|---|---|
| Guardar as preferências novas | **Estender** `backend/src/models/Settings.js` com uma área própria (nome proposto: `notify`), com `level`, `tone`, `families`, `mutedTypes`, `sound` e `timedBreaksQuiet`. `quietStart`, `quietEnd` e `pausedUntil` já vêm de `fila-de-avisos` e ficam onde estão |
| Receber e conferir o que a tela manda | **Estender** `backend/src/controllers/settingsController.js` (`:16-52`): só aceita valores conhecidos (níveis, tons, letras de família, códigos de tipo do catálogo, horas válidas) e o pedido "pausar por N minutos" |
| "Pode receber agora?" | **Extrair** para um módulo só (`services/notify/preferences`, em `costuras.md`) a conferência que hoje está em `reminderService.js:40`, `habitReminderService.js:42`, `habitNudgeService.js:24` e `notificationService.js:30-31` (a de `invitationController.js` some com o convite), e que a fila reuniu em "chave que desliga" |
| Tradução das chaves antigas | **Novo**, dentro do mesmo módulo: função pura que recebe as chaves antigas e devolve as preferências novas |
| Nível mínimo de cada tipo | **Estender** `services/notify/catalog`: cada tipo declara o nível mais leve em que aparece e um nome curto em português para a tela |
| Grupo de som efetivo | **Estender** a fila (`services/notify/queue.js`), no ponto em que monta o aviso para o `deliver`: o `soundGroup` passa a ser o do catálogo ajustado pela escolha da pessoa |
| Silêncio e pausa | **Reaproveitar** o que `fila-de-avisos` fez; **estender** com a caixa de hora marcada e a regra da pausa |
| Hora dos resumos presa ao silêncio | **Estender** a grade de horários de `avisos-essenciais`, que mora num ponto só do catálogo |
| Lista de famílias e tipos para a tela | **Novo**: o servidor devolve a lista junto com as preferências, para a tela não ter cópia do catálogo |
| Página "Avisos" | **Novo** em `frontend/src/features/settings/` (nome proposto: `AvisosPage.jsx`), com entrada em `SettingsPage.jsx` e rota em `App.jsx`, ao lado de `/app/configuracoes` (`App.jsx:62`) |
| Ativar avisos e botão de teste | **Reaproveitar** `PushNotificationToggle.jsx` e `FcmTestButton.jsx`, movidos para o bloco "Este aparelho" da página nova |
| Interruptor e seletor de opções | **Novo** em `frontend/src/components/ui/` |
| Campo de hora | **Reaproveitar** o campo de hora que os formulários já usam (`frontend/src/features/calendar/EventForm.jsx:145`, `frontend/src/features/habitos/HabitForm.jsx:471`) dentro de `Field` |
| Ler e gravar pelo app | **Reaproveitar** `getSettings` e `updateSettings` (`frontend/src/services/api.js:147-153`); **estender** `ThemeContext.jsx:97-110`, que hoje carrega as cinco chaves |
| Frases e contas da página | **Novo**, funções puras ao lado da página (nome proposto: `avisosUtils.js`), com teste no mesmo molde dos nove testes que já existem no frontend |
| Caixas antigas | **Retirar** de `PreferencesForm.jsx:79-112`; as outras três preferências daquele bloco ficam |

## Especificação de tela

**Onde fica.** Em Configurações entra uma linha "Avisos", com um resumo do estado ("Completo · silêncio das 22h às 4h30" ou "Pausado até 16h40"), que abre a página nova. Os blocos de ativar e de teste saem da página de Configurações e vão para lá.

**Quem usa e para quê.** Cada pessoa do casal, no celular, quase sempre com uma queixa específica na cabeça: "está tocando demais", "não quero isso à noite", "preciso de sossego agora". A página tem de resolver essas três em um ou dois toques, sem obrigar a ler tudo.

**Blocos, de cima para baixo:**

| Bloco | O que mostra | Controles |
|---|---|---|
| Faixa de estado | Só aparece quando há algo errado ou fora do normal: avisos bloqueados no aparelho, pausa ativa, silêncio ativo agora | "Retomar agora"; "Como liberar" |
| Agora | A ação mais urgente | Botão "Pausar por 2 horas" |
| Quanto | Os três níveis, cada um com uma frase e a estimativa do dia ("perto de 20 por dia agora") | Escolha de um entre três |
| À noite | Silêncio ligado ou não, início e fim | Interruptor; dois campos de hora; caixa "Compromisso com hora marcada avisa mesmo assim" |
| O que avisar | As oito famílias, cada uma com nome, exemplos e contagem ("5 de 6 ligados") | Interruptor por família; a linha abre "Mais opções" com um interruptor por tipo e a escolha de som |
| Como toca | Dentro de cada família aberta: "Como o app sugere", "Sempre com som", "Sempre em silêncio", com uma frase dizendo o que o padrão faz naquela família | Escolha de um entre três |
| Como fala | Os três tons, cada um com um aviso de exemplo | Escolha de um entre três |
| Este aparelho | Se este aparelho recebe avisos; o estado dos sons no Android quando der para ler | Ativar; "Enviar aviso de teste" |

**Estados que precisam existir:** carregando (os blocos aparecem com o valor anterior, nunca vazios); falha ao gravar (o controle volta ao valor de antes e aparece um aviso curto); avisos bloqueados no aparelho (faixa no topo, e os outros blocos continuam editáveis); navegador sem suporte (o bloco "Este aparelho" diz isso em uma frase); pausa ativa (o botão vira "Retomar agora", com a hora em que a pausa acaba); conta sem par (família Casal desabilitada); bloco de tom escondido enquanto a IA dos avisos não existir; todas as famílias desligadas (uma frase avisa que nenhum aviso vai chegar).

**Regras de desenho** (de `DESIGN.md` e `PRODUCT.md`): 390 px sem rolagem lateral; área de toque de pelo menos 40 px; tudo o que é raro fica recolhido em "Mais opções"; pesponto só em superfície de destaque (aqui, no máximo a faixa de estado); textos diretos, em segunda pessoa, sem rótulo em maiúsculas; contraste AA nos temas claro, escuro e de cor; cada interruptor com nome lido pelo leitor de tela.

**Gravação.** Cada toque grava na hora e mostra uma confirmação discreta. Não há botão "Salvar" nesta página. O resto de Configurações continua com o botão que já tem.

**Protótipo a aprovar antes das missões de tela.** Três variações navegáveis, descartáveis, em `docs/tasks/ajustes-de-avisos/prototype/`, testadas no celular:

- **Variação A — uma página só.** Todos os blocos numa rolagem, famílias que abrem no lugar.
- **Variação B — página curta com portas.** A página mostra "Agora", "Quanto" e "À noite"; "O que avisar", "Como fala" e "Este aparelho" são linhas que abrem páginas próprias.
- **Variação C — por queixa.** Três cartões grandes no topo ("Está demais", "Não agora", "Não à noite") que levam ao controle certo, e a lista completa abaixo.

O protótipo precisa responder, em qualquer variação: se a escolha de som fica clara sem explicar "grupo" e "canal"; como fica a família aberta com 12 tipos; se o botão de pausa é achado em menos de cinco segundos; como a página fica com os avisos bloqueados no aparelho; como fica no tema escuro e num tema de cor. A variação escolhida e os ajustes pedidos ficam anotados neste arquivo ao fim da Missão 10; as missões de tela (11 a 16) só começam depois disso.

## Plano de testes

Backend, com `npm test` (jest) em `calendario-web/backend`, banco em memória (`tests/helpers/db.js`) e a hora "agora" passada como parâmetro. Frontend, com `npm test` (vitest) em `calendario-web/frontend`, só funções puras.

| UC | Caso | Onde | Missão |
|---|---|---|---|
| UC1 | Preferências novas têm valor padrão para quem nunca abriu a página; valor desconhecido (nível, tom, família, tipo, hora) é recusado | `tests/integration/controllers/` | 1 |
| UC2 | Cada linha da tabela de migração: chaves antigas viram as preferências novas; depois do primeiro salvamento, as antigas deixam de valer | `tests/unit/services/notify/` | 2 |
| UC3 | Todo tipo do catálogo declara nível e nome para a tela; nenhum fica sem | `tests/unit/services/notify/` | 3 |
| UC4 | "Pode receber agora?": família desligada, tipo desligado e nível mais leve barram; o aviso de teste sempre passa | `tests/unit/services/notify/` | 4 |
| UC5 | Aviso já na fila é cancelado quando a pessoa desliga a família; ao religar, o planejamento do dia recria o que ainda vale | `tests/integration/services/notify/` | 5 |
| UC6 | Som: "sempre em silêncio" manda o aviso num grupo silencioso; "sempre com som", num grupo que toca (Casal em `casal`, Robô em `conversa`); padrão mantém o do catálogo | `tests/integration/services/notify/` | 6 |
| UC7 | Silêncio desligado deixa passar às 23h; caixa de hora marcada desmarcada segura o "1 hora antes"; pausa segue o valor da pergunta 1 | `tests/integration/services/notify/` | 7 |
| UC8 | "Pausar por 120 minutos" grava a hora calculada pelo servidor; "retomar" limpa; pausa vencida não segura nada | `tests/integration/controllers/` | 7 |
| UC9 | Silêncio até 8h empurra o resumo da manhã para 8h; silêncio a partir de 21h puxa o fechamento para 20h45 | `tests/unit/services/notify/` | 8 |
| UC10 | A resposta das preferências traz a lista de famílias e tipos com nome, nível e estado, e a estimativa de avisos por nível | `tests/integration/controllers/` | 9 |
| UC11 | Frases da página: "Pausado até 16h40", "5 de 6 ligados", resumo da linha em Configurações, hora inválida recusada | `frontend/src/features/settings/avisosUtils.test.js` | 11 |

Já existem e precisam continuar passando: os testes de controladores em `backend/tests/integration/controllers/` e os da fila e dos tipos essenciais (planos de `fila-de-avisos` e `avisos-essenciais`).

Só à mão, no aparelho: o som de cada grupo no Android; o estado dos canais lido pelo app; a página nos temas e em 390 px.

## Missões

- [x] Missão 1: Backend — preferências novas de aviso em `Settings` (nível, tom, famílias, tipos desligados, som por família, hora marcada no silêncio), com valor padrão e conferência do que chega — verify: test (UC1)
- [x] Missão 2: Backend — tradução das cinco chaves antigas para as preferências novas, valendo até o primeiro salvamento — verify: test (UC2)
- [x] Missão 3: Backend — cada tipo do catálogo declara o nível mais leve em que aparece e seu nome para a tela — verify: test (UC3)
- [x] Missão 4: Backend — a pergunta única "esta pessoa pode receber este aviso agora?", no lugar das conferências espalhadas — verify: test (UC4)
- [x] Missão 5: Backend — a fila usa a pergunta única ao planejar o dia e na hora de enviar; mudar a preferência cancela e recria o que estava pendente — verify: test (UC5)
- [x] Missão 6: Backend — o grupo de som de cada aviso passa a seguir a escolha da pessoa para a família — verify: test (UC6)
- [x] Missão 7: Backend — ligar e desligar o silêncio, a caixa de hora marcada, e pausar e retomar com a hora calculada pelo servidor — verify: test (UC7, UC8)
- [x] Missão 8: Backend — resumo da manhã e fechamento acompanham o início e o fim do silêncio de cada pessoa — verify: test (UC9)
- [x] Missão 9: Backend — a resposta das preferências passa a trazer a lista de famílias e tipos e a estimativa de avisos por nível — verify: test (UC10)
- [~] Missão 10 (cancelada em 18/12/2026: a tela de Configurações vai ser refeita no redesign; agora só o funcional, com os componentes que existem): Frontend — protótipo descartável com as três variações, aprovado pelo dono do projeto e com a escolha anotada neste arquivo — verify: build
- [x] Missão 11: Frontend — frases e contas da página em funções puras, e o app passando a ler e gravar as preferências novas — verify: test (UC11)
- [~] Missão 12 (cancelada pelo mesmo motivo: a página usa caixa de marcar, botão de opção e `select` que já existem; interruptor e seletor ficam para o redesign): Frontend — interruptor e seletor de opções na biblioteca de componentes, nos temas claro, escuro e de cor — verify: build
- [x] Missão 13: Frontend — página "Avisos" com a entrada em Configurações e os blocos "Agora", "Quanto" e "À noite" — verify: build
- [x] Missão 14: Frontend — bloco "O que avisar": famílias, "Mais opções" por tipo e a escolha de som — verify: build
- [x] Missão 15: Frontend — blocos "Como fala" e "Este aparelho", com ativar e teste movidos para cá e os estados de bloqueado e sem suporte — verify: build
- [x] Missão 16: Frontend — retirar as cinco caixas antigas de "Preferências do sistema" e a chave de canal que ninguém lê — verify: build
- [ ] Missão 17 (pendente, no celular, com a conta Teste): Verificação em uso — roteiro de "Como saber que ficou pronto" nos dois celulares e num navegador — verify: build

## Como ficou no código (18/12/2026)

O plano foi escrito antes de `fila-de-avisos`, `avisos-essenciais`, `botoes-no-aviso` e `catalogo-completo`. Onde estava defasado, valeu o código:

| O plano dizia | Como ficou |
|---|---|
| `E.direto` provisório e três linhas na família Casal | `E.direto` já não existe (`catalogo-completo`): a família Casal lista os tipos de verdade, lidos do catálogo |
| "Cada tipo declara o nível" | Uma tabela só, `services/notify/typeInfo.js` (código -> nível e nome). `defineType` junta; um tipo pode declarar `level`/`label` na própria definição. O teste UC3 pega tipo novo sem nível |
| `Settings.notify` com `level`, `tone`, `families`, `mutedTypes`, `sound`, `timedBreaksQuiet` | Igual, mais `notify.savedAt` (nulo = nunca salvou a página: vale a tradução das chaves antigas). O silêncio ligado ou não é `Settings.quietEnabled`, ao lado de `quietStart`/`quietEnd` |
| A "chave que desliga" de cada tipo some depois da Missão 5 | Saiu (`offSwitch` e `catalog.isMutedBy`). Quem decide é `preferences.canReceive` |
| Piso 28 só depois de `catalogo-completo` | `catalogo-completo` já entrou: o planejador (`planner.js`) só completa o dia parado e só desagrupa o parceiro de quem está no nível Completo; os tipos leves desligados não entram. `belowFloor` só conta no Completo |
| Pausa com hora marcada (pergunta 1: a) | Sai pelo grupo `sistema` (sem som). Na fila de antes a pausa segurava tudo; o teste da fila foi atualizado |
| Mudar a preferência cancela e recria | `queue.preferencesChanged`: cancela os pendentes que a pessoa não quer mais (motivo `muted`) e replaneja o dia (o que foi religado volta pela mesma chave). Também roda quando muda o silêncio, porque a hora dos resumos acompanha |
| Estimativa por nível | `preferencesView.estimatesFor`: avisos de hoje da pessoa (inclusive os desligados hoje), por nível, mais a média dos avisos de reação do Médio para cima; o Completo tem o piso do planejador (28) e o teto (40) |
| Protótipo com três variações e componentes novos (Missões 10 e 12) | Cancelados: a página é só funcional, em `/app/configuracoes/avisos`, com caixas de marcar, botões de opção e `select`. O redesign refaz a tela |

Nomes novos:

| Nome | O que é | Onde |
|---|---|---|
| `preferences.effective(settings)` | As preferências que valem (tradução das chaves antigas até o primeiro salvamento) | `backend/src/services/notify/preferences.js` |
| `preferences.canReceive(def, settings, now)` | A pergunta única. `{ ok, silent }` ou `{ ok: false, reason, hold }`; `reason`: `family-off`, `type-off`, `level`, `quiet`, `pause`; `hold` = espera (silêncio, pausa), senão cancela. `G.teste` sempre passa | idem |
| `preferences.allows(def, prefs)` | Só família, tipo e nível (usado ao planejar) | idem |
| `preferences.soundGroupFor(family, group, prefs)` | "Como toca": `app` mantém, `on` -> `atencao` (Casal `casal`), `off` -> `sistema` (Robô `conversa`) | idem |
| `summaryTimesFor(settings)` | Hora dos dois resumos presa ao silêncio | `backend/src/services/notify/timetable.js` |
| `queue.preferencesChanged({ user })` | Aplica a mudança ao que já está na fila | `backend/src/services/notify/queue.js` |
| `GET/PUT /api/settings` | Devolvem `notify` (o que vale) e `notifyCatalog` (`families`, `estimates`, `hasPartner`, `toneAvailable`). O `PUT` aceita `notify` (parcial), `quietEnabled` e `pauseMinutes` (0 a 1440; 0 = retomar) | `backend/src/controllers/settingsController.js`, `services/notify/preferencesView.js` |
| Página Avisos | `/app/configuracoes/avisos`; frases em `avisosUtils.js` | `frontend/src/features/settings/AvisosPage.jsx` |

Pendências:

- Missão 17 no celular, com a conta Teste: o roteiro abaixo, a página em 390 px e nos temas, o estado "bloqueado" no Android.
- Ler o estado dos canais do Android (`listChannels`) para mostrar "você silenciou este grupo no Android": não feito, fica só a frase fixa. A confirmar no aparelho se a lista devolve a situação atual.
- `toneAvailable` é sempre falso até `texto-por-ia`; essa tarefa liga o sinal e lê `Settings.notify.tone`.
- Nenhuma conversão de banco: as chaves antigas são lidas e traduzidas enquanto a pessoa não salva a página.

### Pergunta aberta (18/12/2026, noite): aviso do par que cai no silêncio

Hoje o fato do par feito no silêncio (ex.: tarefa concluída às 22h30) é criado e fica segurado, mas os tipos da família Casal valem 2 ou 3 horas: às 4h30 já venceram e não saem (o sino guarda). Isso segue `fila-de-avisos` ("a validade curta faz o que ficou preso vencer antes das 4h30", para não acordar ninguém) e `avisos-essenciais` ("aviso do parceiro perdido à noite"). A coordenação pediu que saia no fim do silêncio. Opções:

- (a) Manter como está: vence na noite e fica só no sino. Custo: o par não fica sabendo pelo celular do que foi feito à noite.
- (b) O que fica preso no silêncio passa a valer até o fim dele e sai às 4h30 (ou no fim do silêncio da pessoa), em silêncio (grupo `sistema`). Custo: uma regra na fila; aviso velho de madrugada, sem som.
- (c) Juntar o que ficou preso num aviso só de manhã ("à noite, a Maria concluiu 2 tarefas"), junto do resumo da manhã. Custo: maior (um tipo novo ou mexer no resumo).
- Recomendação: (c) se o resumo da manhã for fácil de estender; senão (b). **Sem valor provisório: fica (a), o comportamento de hoje, até o usuário decidir.**

## Como saber que ficou pronto

1. Abrir Configurações → Avisos com uma conta que tinha "Silenciar lembretes de evento" marcado: a família Compromissos já aparece desligada, sem ter mexido em nada.
2. Tocar em "Pausar por 2 horas" e pedir ao parceiro para marcar um hábito: nada chega. Tocar em "Retomar agora" e repetir: chega.
3. Pôr a família Casal em "Sempre em silêncio" e pedir outra marcação: o aviso chega sem tocar. Voltar para "Como o app sugere": toca de novo.
4. Trocar o nível para Essencial de manhã e contar no fim do dia: chegaram só compromissos, hábito na hora, contas, perguntas do robô e o resumo da manhã.
5. Pôr o silêncio para começar às 21h: o fechamento do dia chega às 20h45, e depois das 21h não chega mais nada que não seja compromisso com hora marcada.
6. Desligar a rede, mexer num interruptor: ele volta ao valor de antes e aparece o aviso de falha.

## Riscos

| Risco | Corte previsto |
|---|---|
| A escolha de som confunde ("desliguei o som e continua tocando", porque o canal foi mexido no Android, ou o contrário) | A página mostra o estado do Android quando der para ler; se não der, uma frase fixa explica o caminho. Sem atalho nativo nesta tarefa |
| A página fica longa e ninguém acha a pausa | É o que o protótipo decide; a variação B ou C entra se a A falhar no teste dos cinco segundos |
| Preferência trocada não vale para o que já estava na fila | A conferência também roda na hora do envio (UC5) |
| A migração desliga mais do que a pessoa queria | Pergunta 3; as chaves antigas ficam no banco, então dá para refazer a tradução |
| Sem `catalogo-completo`, os níveis parecem iguais (20, 15 e 8) | A página mostra a estimativa real; os níveis ganham distância quando o catálogo crescer |
| Dezessete missões é muito para uma tarefa | Cortar primeiro a Missão 8 (resumos presos ao silêncio), depois a escolha por tipo em "Mais opções" (fica só por família) |
| A pausa em silêncio (pergunta 1) exige mexer na fila de outra tarefa | Se a resposta for (b) ou (c), a Missão 7 encolhe; a regra fica num ponto só |

## Entrega para as próximas

- **`texto-por-ia`**: a preferência de tom (nome proposto: `Settings.notify.tone`) e o bloco "Como fala", que aparece quando aquela tarefa avisar que a IA dos avisos está ligada.
- **`catalogo-completo`**: o campo "nível mais leve" e o "nome para a tela" que cada tipo novo declara; a regra do dia parado só completa o dia de quem está no nível Completo.
- **`medir-avisos`**: a pergunta única "pode receber agora?", que devolve também o motivo (família desligada, tipo desligado, nível, silêncio, pausa); a página "Avisos", onde cabe o bloco "como estão meus avisos"; e a lista de tipos desligados, que o ajuste automático usa para pôr um tipo em descanso.
- **`resumo-no-grupo`**: nada muda; o resumo do grupo não segue as preferências de uma pessoa só.
- **Nomes a acrescentar em `costuras.md`**: a área `notify` de `Settings` com seus campos; `services/notify/preferences`; o campo de nível e o nome para a tela em cada tipo do catálogo; a rota da página nova.
- **O que contraria `costuras.md` e os planos anteriores**: "cada pessoa pode trocar o que toca" é feito trocando o grupo em que o aviso sai, não o som do canal; os níveis usam um campo próprio, não a prioridade; a "chave que desliga" de cada tipo, criada em `fila-de-avisos`, deixa de existir depois da Missão 5.

## Aparência

Segue a ordem de [visual.md](../../roadmaps/app-ativo/visual.md): capturas "antes", protótipo, construção, movimento, acabamento e revisão final. Skills além do padrão nesta tarefa: `design-tokens` (interruptor e seletor nos três temas). A tarefa só fica pronta com as capturas "depois" e sem achado que bloqueie.

## Fora do escopo

- Escolher, aparelho por aparelho, qual recebe avisos (a opção C do plano de `entrega-de-avisos`).
- Mudar a hora de cada aviso à mão (a hora dos períodos, do resumo). Só os dois resumos acompanham o silêncio.
- Escolher o toque (a música) de cada grupo; isso se faz nas configurações do Android.
- Preferências do casal ou do grupo de WhatsApp.
- Mostrar os avisos da fila no sino do app.
- Ajuste automático com base no que a pessoa ignora (`medir-avisos`).
- Apagar do banco as chaves antigas.
- Silêncio diferente por dia da semana.

## Publicação (18/12/2026)

Publicada no main às 22h30, deploy ok. Conta Teste: GET /settings traz notify e 8 famílias; pausar 2h e retomar respondem 200; a página /app/configuracoes/avisos abre em 390 px sem erro de script. Sobre o aviso do par preso no silêncio: fica o que já estava decidido em fila-de-avisos e avisos-essenciais (vence na noite e fica no sino). Falta: Missão 17 no celular.
