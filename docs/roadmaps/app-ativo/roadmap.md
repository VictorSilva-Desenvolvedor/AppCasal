# Roadmap: AppCasal ativo

**Criado**: 2026-12-17
**Status**: Planejado — as 25 tarefas têm plano escrito; os dez planos da Entrega 1 já levam as respostas do usuário de 17/12/2026 e esperam a validação dele (nenhum código escrito)

## Objetivo

O AppCasal deixa de esperar o usuário e passa a agir. A tela inicial vira o dia de relance mais
uma conversa com um robô, que cria compromissos, tarefas, marcações de hábito, pagamentos e itens
de lista a partir do que se escreve no app ou no grupo de WhatsApp do casal. Ele pergunta o que
faltar ("é todo ano?"), faz e avisa quando tem certeza, e avisa todo dia do que está perto ou
atrasado. Continua sendo o mesmo app, neste repo, para o casal do usuário, em Android e web.

## Como ler este documento

- **Tarefa**: um pedaço do plano que pode ser planejado e entregue sozinho. Cada uma ainda vai
  ganhar seu próprio plano detalhado, numa sessão separada.
- **depends-on**: o que precisa estar pronto antes.
- **Entrega**: um conjunto de tarefas que, juntas, já mudam o uso do app.
- **Espaço do casal**: no código se chama `team`; todo dado já é separado por ele.
- **Lembrete 5/3/1**: os avisos que o app já manda 5, 3 e 1 dia antes de um compromisso.
- **Push**: a notificação que chega no celular ou no navegador com o app fechado.
- **Relógio**: algo que acorda o servidor a cada minuto para ele conferir o que precisa avisar.
- **Evolution**: o programa que mantém um número de WhatsApp conectado e repassa as mensagens.
- **app-familia**: o app de outro casal (repo `felipebrazds/app-familia`), usado só como
  referência. Ele não é alterado e aquele casal não usa este app.

## Decisões

### Base e alcance

- O app novo é o AppCasal, neste repo e nesta stack: React + Vite + Capacitor, Express + MongoDB.
  Sem migração de banco.
- Onde roda: o servidor do app sai da Vercel e vai para uma VPS, junto com o relógio de minuto
  e, depois, a Evolution. A Vercel continua servindo só as telas. O banco (MongoDB Atlas) e as
  fotos (Cloudinary) ficam onde estão. Candidata vista pelo usuário: Hostinger KVM 1 (1 núcleo,
  4 GB de memória, 50 GB de disco); a memória sobra, o núcleo único é o ponto apertado. A VPS
  já foi contratada (Ubuntu 24.04 LTS). O endereço do servidor é o nome que a Hostinger deu,
  `srv2286044.hstgr.cloud`. A sessão do app vale 90 dias. Não há alerta de queda.
- Só o casal do usuário usa. Android e web continuam.
- Prioridade: qualidade e uso no dia a dia. Segurança só a mínima (cada casal vê só o seu
  espaço; chaves fora do app).

### Tela inicial e conversa

- A tela inicial tem três partes: uma faixa "hoje" fixa no topo (compromissos, hábitos e tarefas
  do dia, marcáveis com um toque), a conversa com o robô, e botões rápidos.
- Há uma conversa só, do casal. Os dois veem a mesma, e ela mostra também o que veio do grupo.
- O robô faz e avisa quando tem confiança alta, com opção de desfazer. Com dúvida, pergunta.
- Pergunta sem resposta: depois de 1 hora, o robô grava o palpite e marca o item "confira".
- Mensagem que o robô não entendeu, ou que deu erro, não ganha resposta em texto: fica com uma marca de X.
- Desfazer: com um toque por 3 dias, por qualquer um dos dois; depois disso, o app mostra o que vai mudar e pede confirmação.

### Compromissos e Google Agenda

- O app guarda os compromissos. O Google Agenda só recebe (ida): serve de aviso.
- Todo compromisso é dos dois, e os dois recebem os avisos dele. A exceção é o compromisso dito como de uma pessoa só ("festa da minha mãe, só pra mim"). O convite de compromisso deixa de existir.
- Cada um conecta a própria conta Google e o app escreve nas duas agendas; o compromisso só de uma pessoa vai só para a agenda dela (decisão de 17/12/2026; antes era uma agenda "Casal" numa conta só).
- Correção de compromisso: pelo chat ("muda o dentista para 16h") ou tocando nele no calendário,
  que abre uma edição simples. Nada é trazido de volta do Google.

### Rotina conectada

- Hábito e tarefa continuam sendo coisas separadas, ligadas entre si.
- Um pedido como "ir no psicólogo toda quarta às 15h" cria compromisso, hábito e tarefa
  conectados; marcar um resolve os outros.
- Pular uma semana não conta nem quebra a sequência; fazer em outro dia da mesma semana conta.
- A rotina gera um aviso só: entra no resumo da manhã e avisa 1h antes do horário.
- Na primeira entrega esse pedido cria só o compromisso semanal, e o robô avisa que hábito e
  tarefa ligados chegam depois.
- O tipo de hábito "vez alternada" sai do app.

### Módulos

| Módulo | Destino |
|---|---|
| Lobby | Vira a tela "hoje + conversa + botões" |
| Calendário | Fica, enxuto: consulta e edição simples por toque |
| Tarefas | Fica |
| Financeiro | Fica, sem as simulações |
| Hábitos | Fica; a marcação também vem do robô e da faixa "hoje" |
| Veículos | Fica como tela; o robô marca a parcela paga |
| Watchlist | Fica enxuta; o chat cria os itens |
| Resumo da semana | Vira aviso semanal; a tela sai |
| Emoções | Vira popup na primeira abertura do app em cada faixa do dia (manhã, tarde, noite, e uma de madrugada só dentro do app). A tela continua existindo, escondida, fora da lista de módulos |
| Atividades | Vira um registro dentro de Configurações |
| Convites | Sai: todo compromisso passa a ser dos dois, menos o dito como de uma pessoa só |
| Galeria | Sai (não tem dado próprio; só lia os anexos dos compromissos) |
| Doces, Atualizações | Exportar os dados para arquivo e apagar |

### WhatsApp

- O robô lê um grupo dedicado do casal, não a conversa privada.
- Usa o número do próprio usuário, com três ajustes: toda linha do robô leva um prefixo visível;
  o dono do número recebe os avisos por push do app, porque o WhatsApp não toca para as próprias
  mensagens; existe um modo "só app" se o número cair. Risco aceito pelo usuário: uma restrição
  do WhatsApp cairia no número pessoal.
- No grupo o robô responde com reação ✅ e uma linha curta; texto maior só para perguntar.
- A Evolution roda na mesma VPS do servidor, a partir da terceira entrega.
- As notificações pessoais não vão para o grupo: 30 a 40 mensagens automáticas por dia no número
  pessoal aumentariam o risco de restrição, e o grupo é dos dois.

### Notificações

Substitui o que as rodadas anteriores diziam ("um resumo por dia", "no máximo 2 mensagens").

- As notificações são o centro do app: muito ativas, precisas e personalizadas pela situação.
- Volume: 30 a 40 por pessoa por dia é a estimativa do usuário; o piso é algo perto de 28 a 30.
- Canal: push do app, por pessoa. O grupo de WhatsApp fica com as respostas do robô, o resumo e
  os assuntos do casal.
- Conteúdo, as quatro famílias ligadas: lembretes e cobranças; o que o parceiro fez, em tempo
  real; perguntas do robô; incentivo e contexto.
- Todo aviso carrega um fato novo ou uma janela de tempo. Nada de "bom dia" vazio, frase
  motivacional sem fato, ou o mesmo item cobrado sem nada ter mudado.
- Dia com pouco para avisar: o piso é atingido com tipos leves que têm fato (parcial de meta,
  placar do dia, prévia de amanhã, pulso do financeiro, sugestão de filme), nunca repetindo.
- Nível por pessoa: quem quiser menos escolhe um nível mais leve.
- IA: o fato vem do banco e só o tom vem da IA. O título é montado pelo código; a IA escreve a
  segunda linha, descartada se trouxer número, hora ou nome que não veio do banco. Os textos do
  dia são gerados em lote e refeitos quando algo muda; todo tipo tem um texto fixo de reserva.
- Agir pelo aviso: botões "Feito", "Adiar 1h" e "Responder" na própria notificação, no Android
  (código nativo) e na web, desde o início.
- Som: tocam os avisos que pedem atenção (esqueceu uma tarefa, hábito na hora, o parceiro marcou
  algo, compromisso chegando). Chegam em silêncio as respostas do chat e os avisos simples de
  uso do sistema. Nas Configurações cada pessoa muda o que toca e o que não toca.
- Humor do parceiro: o aviso diz qual foi ("ela está se sentindo cansada hoje").
- Silêncio à noite (22h–4h30 por padrão) e "pausar por 2h", ajustáveis por pessoa. Só os avisos de hora marcada de um compromisso (antes e na hora) tocam dentro do silêncio.
- Distância mínima de 5 minutos entre dois avisos para a mesma pessoa; hora marcada passa na frente.
- Tarefa criada para o par avisa na hora. Tarefa concluída não avisa uma a uma: sai um aviso só quando o bloco do dia (manhã, tarde ou noite) fecha.
- Hábito sem horário: o app aprende a hora e o dia em que ele costuma ser marcado e avisa perto disso.
- Quem tem o app no celular recebe só no celular; o navegador é reserva.
- O sino do app lista todos os avisos: os 30 mais recentes e um "listar mais".
- Sem internet, o "Feito" do aviso diz que não registrou e o celular tenta de novo sozinho.

### IA

- Gemini (já configurado no backend) e Claude Haiku são comparados com frases reais antes de
  escolher. A escolha sai da tarefa `frases-de-teste`. O que pesa é o acerto.
- Sem teto de gasto no primeiro mês; uma aba em Configurações mostra o uso da IA.

### Regra geral dada pelo usuário (17/12/2026)

- O que só funciona bem numa entrega futura fica para ela. Prazo não importa.

## Suposições, já confirmadas pelo usuário (17/12/2026)

- Uma rotina conectada é sempre de uma pessoa; quando o pedido é dos dois, o robô cria duas
  rotinas, uma de cada um. Os hábitos de casal seguem como hoje.
- A contagem regressiva é de 10, 5, 3 e 1 dia (o usuário acrescentou os 10 dias).
- Dentro de uma rotina dá para marcar qualquer dia da semana corrente, com a sequência
  recalculada.

As demais respostas da segunda rodada estão em
[perguntas-em-aberto.md](perguntas-em-aberto.md), seção "Respostas da segunda rodada".

## Entregas e tarefas

### Entrega 1 — robô no app e base das notificações

- [x] **sessao-login** (publicada) — a sessão renova sozinha; quando o servidor recusa, o app volta para a
      tela de entrar em vez de mostrar telas vazias
      depends-on: []
- [x] **servidor-na-vps** (publicada; medida e limpa em 20/12/2026) — o servidor do app passa a rodar na VPS, com endereço seguro,
      publicação a cada mudança e reinício automático; relógio de minuto ligado; as telas seguem
      na Vercel apontando para ele
      depends-on: []
- [x] **entrega-de-avisos** (publicada; APK instalado e funcionando nos dois celulares) — um caminho só para avisar a pessoa (Android + web), sem aviso em
      dobro para quem tem os dois. Registro do aparelho também na tela inicial. Cada aviso ganha
      identificador, etiqueta por item (o novo substitui o velho em vez de empilhar) e validade
      (aviso atrasado não é entregue). O toque abre o item, não só a tela. Grupos de som no
      Android
      depends-on: []
- [x] **fila-de-avisos** (publicada) — fila por pessoa: tipo, item, hora, validade, chave única e estado. O
      relógio envia o que venceu desde a última rodada. Na hora de enviar, relê o item: feito
      (por qualquer um dos dois), apagado ou alterado cancela. Um aviso por pessoa por rodada,
      com distância mínima e ordem de prioridade. Todas as horas em horário de São Paulo
      depends-on: [servidor-na-vps, entrega-de-avisos]
- [x] **botoes-no-aviso** (publicada; APK instalado e funcionando) — "Feito", "Adiar 1h" e "Responder" na própria notificação: código
      nativo no Android, botões na web, e a rota do servidor que recebe a ação sem abrir o app
      depends-on: [fila-de-avisos]
- [x] **avisos-essenciais** (publicada; falta um dia de uso conferido) — os lembretes de hoje passam para a fila, com texto fixo:
      compromisso (véspera, 1h antes, 15 min antes, na hora, contagem regressiva), hábito (na
      hora e só nos dias certos, hora de costume para o hábito sem horário, sequência em risco),
      tarefas (abre e fecha cada período; bloco fechado para o par), resumo da manhã e
      fechamento do dia às 21h45
      depends-on: [fila-de-avisos]
- [x] **frases-de-teste** (50/53, 94%, sem erro grave; fechada 20/12/2026) — 36 mensagens, revisadas pelo usuário, com o resultado esperado, incluindo
      "aniversário da X amanhã" (pergunta se é todo ano), "saindo da academia", "amanhã vou na
      academia" e "parcela da moto paga"; placar de acerto e preço por IA
      depends-on: []
- [x] **acoes-do-robo** (publicada) — quatro regras saem de dentro das rotas e viram funções que o robô
      chama, cada uma com seu desfazer: criar compromisso, criar tarefa, concluir tarefa, marcar
      hábito. Antes de mexer, escrever os testes das rotas de compromisso e de hábito, que hoje
      não têm. Cada ação avisa a fila, para cancelar ou criar avisos. Cria o campo "é só de
      fulano" no compromisso e tira o aviso de tarefa concluída uma a uma
      depends-on: []
- [x] **cerebro-do-robo** (publicada) — o motor, só com texto: recebe a mensagem, decide as ações, guarda a
      pergunta pendente (uma por pessoa, com prazo de 1 hora e palpite "confira"), registra o
      que fez para desfazer, não grava a mesma coisa duas vezes e conta o uso da IA
      depends-on: [frases-de-teste, acoes-do-robo]
- [x] **chat-inicio** (publicada; acabamento feito no redesenho Lagoa, 20/12/2026) — a tela nova: faixa "hoje" marcável, conversa do casal, desfazer, contador
      de itens "confira", e botões rápidos que abrem os formulários que já existem (Compromisso,
      Tarefa, Gasto, Como estou, Desfazer último). Tira o convite do app (o formulário passa a
      perguntar "de quem é") e cria a aba "Uso da IA" em Configurações
      depends-on: [cerebro-do-robo, sessao-login, entrega-de-avisos]

### Entrega 2 — notificações vivas, rotina e limpeza

- [x] **catalogo-completo** — (18/12/2026; publicada) as famílias que faltam: dinheiro e veículo (conta vencendo,
      manutenção, meta, reembolso, mês aberto); casal (o que o parceiro fez, agrupado; empurrão;
      humor do parceiro; reação); lazer (sugestão de filme, falta a sua nota); robô (pergunta
      pendente, "confira"); placar do meio-dia e resumo semanal. Inclui as fontes novas para dia
      parado: parcial de meta, prévia de amanhã, pulso do financeiro, marcos de sequência
      depends-on: [avisos-essenciais, cerebro-do-robo]
- [x] **texto-por-ia** (19/12/2026; publicada com NOTIFY_AI_ENABLED=false até a conferência com a IA de verdade) — a IA escreve a segunda linha dos avisos, em lote por pessoa e refeito
      quando algo muda, com o contexto do dia (o que já foi feito, sequências, humor, o que o
      parceiro fez, os últimos textos enviados) e o tom escolhido
      depends-on: [avisos-essenciais, frases-de-teste]
- [x] **ajustes-de-avisos** — (18/12/2026; publicada) por pessoa, em Configurações: famílias ligadas e desligadas, o que
      toca e o que não toca, nível, tom (direto, carinhoso, brincalhão), silêncio à noite e
      pausar por 2h
      depends-on: [avisos-essenciais]
- [x] **medir-avisos** — (18/12/2026; publicada, APK 3; falta a medição de 2 semanas) para cada aviso: foi tocado, virou "feito" em até 30 minutos, o grupo
      de som está silenciado. O motor usa isso para mover horários e trocar tipo ignorado por
      outro, mantendo o total
      depends-on: [catalogo-completo]
- [x] **sem-vez-alternada** — tirar o tipo de hábito "vez alternada" (18/12/2026: 0 alternados na produção; campo da vez limpo de 7 hábitos); decidir na tarefa o que
      vira cada hábito que hoje é desse tipo
      depends-on: []
- [x] **habito-tarefa** — (18/12/2026; falta a conferência no celular) a rotina conectada, conforme a seção "Desenho", com um aviso só por
      rotina. Recebe da Entrega 1 o aviso "foi?" completo e o desfazer de marcação de hábito
      depois que o dia virou
      depends-on: [acoes-do-robo, sem-vez-alternada, fila-de-avisos]
- [x] **acoes-restantes** — pagar parcela de veículo, lançar gasto, salvar filme na watchlist,
      corrigir e apagar compromisso pelo chat (18/12/2026; também a conta que se repete, como a
      VPS. Pendente: o placar com a IA de verdade, quando a cota do Gemini voltar)
      depends-on: [cerebro-do-robo]
- [x] **watchlist-enxuta** — tela reduzida; os itens passam a ser criados pela conversa
      depends-on: [acoes-restantes]
- [x] **calendario-enxuto** — o calendário vira consulta com edição simples por toque
      (18/12/2026; visual no redesenho Lagoa em 20/12/2026; filtros ficaram como estão)
      depends-on: [acoes-restantes]
- [x] **emocoes-popup** — Emoções sai da lista de módulos (a tela continua, escondida) e ganha
      uma folha de baixo que aparece depois de a faixa "hoje" carregar, some com um toque e
      não aparece se o app abriu por um aviso; há uma faixa "de madrugada" só dentro do app
      (19/12/2026; visual e conferência em aparelho ficam para depois)
      depends-on: [chat-inicio]
- [x] **enxugar-modulos** (19/12/2026; publicada, Doces e Atualizações apagados) — Galeria e simulações saem (os dados das simulações ficam no
      banco); Doces e Atualizações são exportados e apagados; Atividades vira registro em Configurações; a tela Resumo sai e o resumo deixa
      de ler Doces (o convite já saiu em `chat-inicio`)
      depends-on: [chat-inicio]

### Entrega 3 — Google e WhatsApp

- [x] **agenda-google** (19/12/2026; código publicado e desligado; o dono deixou as credenciais do Google para o fim, junto do Extra) — cada um conecta a própria conta, e o app envia para as duas agendas
      o que marca (criar, corrigir, apagar, pular uma semana), com repetição de verdade
      depends-on: [calendario-enxuto, habito-tarefa]
- [x] **whatsapp-na-vps** (19/12/2026; instalada e pareada, grupo cadastrado) — a Evolution sobe na VPS, conectada no número do usuário; cadastro do
      grupo e de quem é cada número; aviso no app quando o robô está sem sinal; modo "só app"
      depends-on: [servidor-na-vps]
- [x] **robo-no-grupo** (19/12/2026; publicada, falta conferir depois do pareamento) — as mensagens do grupo entram no motor; reação + linha curta com prefixo
      visível; o robô não lê as próprias mensagens
      depends-on: [cerebro-do-robo, whatsapp-na-vps]
- [x] **resumo-no-grupo** (19/12/2026; publicada desligada; enquete conferida no grupo real com o Victor) (19/12/2026; código pronto e desligado por padrão, falta a conferência no grupo real e a semana de uso) — o resumo da manhã, os assuntos do casal e as tarefas do dia (em
      enquete: votar marca como feita) também vão para o grupo
      depends-on: [robo-no-grupo, avisos-essenciais]

### Entrega 4 — pedidos do uso real

- [ ] **consultas-do-robo** — o robô responde perguntas sobre os dados do app (compromissos,
      tarefas, contas e parcelas, gastos do mês, hábitos, watchlist), no app e no grupo; a IA só
      diz o assunto e o período, e o código busca e responde com frases prontas. O "não entendi"
      seco passa a dizer o que o robô sabe fazer (pedido de 21/12/2026: "Quais eventos dessa
      semana?" deu "não entendi")
      depends-on: [acoes-restantes, robo-no-grupo]
- [x] **acoes-completas** (26/12/2026; falta deploy e conferência) — o robô corrige e apaga
      tarefa e hábito, arquiva hábito, pausa hábito ou tarefa por um tempo ("sem academia essa
      semana"), corrige gasto, marca filme como visto, anota km e manutenção e muda avisos e
      aparência; tudo com Desfazer
      depends-on: [acoes-restantes, consultas-do-robo]
- [x] **robo-autonomo** (28/12/2026; falta deploy e conferência) — o robô deixa de ser um
      classificador de uma chamada e pensa em passos: vê a conversa recente, a mensagem marcada
      (de quem for), as mensagens seguidas da mesma pessoa e a memória do casal; consulta os
      dados com ferramentas só de leitura antes de decidir; corrige ("não, era ganho") com
      desfazer e refazer; responde reação e conversa; na dúvida faz o palpite com "confira" e
      Desfazer (pergunta antes só se apaga ou mexe em dinheiro); aprende sozinho (anotações em
      Configurações) e guarda o que falhou para revisão
      depends-on: [acoes-completas, consultas-do-robo]

### Extra — no fim, depois de todas as entregas

- [x] **contexto-no-drive** (19/12/2026; código publicado e desligado; falta o Google Cloud e a conferência, junto das credenciais do Google Agenda) — as conversas com o robô (app e grupo) e o contexto do casal viram
      arquivos `.md` numa pasta do Drive do Victor, para outro assistente (como o Hermes) ler
      depends-on: [cerebro-do-robo]

## Planos das tarefas

A aparência de cada tarefa segue o [plano de aparência](visual.md), que diz as skills de visual e a ordem delas.

Cada tarefa tem um plano em `docs/tasks/<tarefa>/progress-tracker.md`, com: o problema, como
funciona hoje, o resultado, onde cada coisa mora, o plano de testes, as missões em ordem, como
saber que ficou pronto, os riscos e as perguntas em aberto. São 471 missões no total. Os nomes
que as tarefas compartilham estão em [costuras.md](costuras.md); as perguntas que só o usuário
pode responder, com o valor provisório que cada plano assumiu, em
[perguntas-em-aberto.md](perguntas-em-aberto.md).

| Entrega | Tarefa | Missões | Plano |
|---|---|---|---|
| 1 | acoes-do-robo | 18 | [plano](../../tasks/acoes-do-robo/progress-tracker.md) |
| 1 | avisos-essenciais | 19 | [plano](../../tasks/avisos-essenciais/progress-tracker.md) |
| 1 | botoes-no-aviso | 16 | [plano](../../tasks/botoes-no-aviso/progress-tracker.md) |
| 1 | cerebro-do-robo | 21 | [plano](../../tasks/cerebro-do-robo/progress-tracker.md) |
| 1 | chat-inicio | 26 | [plano](../../tasks/chat-inicio/progress-tracker.md) |
| 1 | entrega-de-avisos | 14 | [plano](../../tasks/entrega-de-avisos/progress-tracker.md) |
| 1 | fila-de-avisos | 16 | [plano](../../tasks/fila-de-avisos/progress-tracker.md) |
| 1 | frases-de-teste | 14 | [plano](../../tasks/frases-de-teste/progress-tracker.md) |
| 1 | servidor-na-vps | 18 | [plano](../../tasks/servidor-na-vps/progress-tracker.md) |
| 1 | sessao-login | 12 | [plano](../../tasks/sessao-login/progress-tracker.md) |
| 2 | acoes-restantes | 23 | [plano](../../tasks/acoes-restantes/progress-tracker.md) |
| 2 | ajustes-de-avisos | 17 | [plano](../../tasks/ajustes-de-avisos/progress-tracker.md) |
| 2 | calendario-enxuto | 17 | [plano](../../tasks/calendario-enxuto/progress-tracker.md) |
| 2 | catalogo-completo | 26 | [plano](../../tasks/catalogo-completo/progress-tracker.md) |
| 2 | emocoes-popup | 12 | [plano](../../tasks/emocoes-popup/progress-tracker.md) |
| 2 | enxugar-modulos | 20 | [plano](../../tasks/enxugar-modulos/progress-tracker.md) |
| 2 | habito-tarefa | 32 | [plano](../../tasks/habito-tarefa/progress-tracker.md) |
| 2 | medir-avisos | 16 | [plano](../../tasks/medir-avisos/progress-tracker.md) |
| 2 | sem-vez-alternada | 13 | [plano](../../tasks/sem-vez-alternada/progress-tracker.md) |
| 2 | texto-por-ia | 16 | [plano](../../tasks/texto-por-ia/progress-tracker.md) |
| 2 | watchlist-enxuta | 11 | [plano](../../tasks/watchlist-enxuta/progress-tracker.md) |
| 3 | agenda-google | 19 | [plano](../../tasks/agenda-google/progress-tracker.md) |
| Extra | contexto-no-drive | 7 | [plano](../../tasks/contexto-no-drive/progress-tracker.md) |
| 3 | resumo-no-grupo | 17 | [plano](../../tasks/resumo-no-grupo/progress-tracker.md) |
| 3 | robo-no-grupo | 23 | [plano](../../tasks/robo-no-grupo/progress-tracker.md) |
| 3 | whatsapp-na-vps | 19 | [plano](../../tasks/whatsapp-na-vps/progress-tracker.md) |
| 4 | consultas-do-robo | 16 | [plano](../../tasks/consultas-do-robo/progress-tracker.md) |
| 4 | acoes-completas | — | [plano](../../tasks/acoes-completas/progress-tracker.md) |
| 4 | robo-autonomo | — | [plano](../../tasks/robo-autonomo/progress-tracker.md) |

Dependências descobertas ao planejar, além das listadas nas tarefas acima:

- `botoes-no-aviso` também depende de `acoes-do-robo` e `avisos-essenciais`.
- `medir-avisos` também depende de `ajustes-de-avisos` e `botoes-no-aviso`.
- `whatsapp-na-vps` também depende de `fila-de-avisos` e `avisos-essenciais`.
- `sem-vez-alternada` limpa restos que a Entrega 1 cria; o plano cobre as duas ordens.
- `enxugar-modulos` só tira a tela Resumo depois que o aviso semanal de `catalogo-completo` existir.
- `avisos-essenciais` usa o campo `onlyFor`, de `acoes-do-robo`; sem ele, trata todo compromisso como dos dois.

Antes de executar: o plano de `catalogo-completo` foi escrito antes dos planos de que depende e
tem cinco referências defasadas (listadas em costuras.md e nos planos vizinhos); e os planos de
Google e WhatsApp começam por uma missão de pesquisa, porque nada sobre esses serviços foi
conferido na documentação.

## Desenho

### O motor do robô

- Fica numa pasta nova, `calendario-web/backend/src/services/bot/` (nomes combinados em `costuras.md`).
- Uma entrada só, usada pelo chat do app e, depois, pelo WhatsApp: recebe de onde veio, de quem,
  e o texto.
- Devolve as ações feitas, uma pergunta (se houver) e a resposta em texto.
- Grava nos modelos que já existem (`Event`, `TaskItem`, `HabitCheckin`, `VehiclePayment`,
  `WatchlistItem`, `FinanceEntry`).
- Três registros novos: toda mensagem recebida (com o identificador de origem, para não gravar
  duas vezes); a pergunta pendente de cada pessoa; e o que cada mensagem criou ou mudou, com o
  valor de antes, que é o que permite desfazer.
- Confiança alta faz e avisa; média pergunta; baixa ignora.
- Um "sim" só responde a uma pergunta ainda válida; pergunta velha não é respondida por
  conversa de outro assunto.

### A rotina conectada

- Um registro novo, **Rotina**, guarda a regra uma vez só (dias, hora, de quem é, semanas
  puladas) e escreve no compromisso, no hábito e na tarefa. O desfazer aponta para ele.
- O "feito" verdadeiro é o registro diário do hábito, o único com histórico por dia e sequência.
  A tarefa mostra "feita" lendo esse registro; o compromisso não tem "feito".
- Na faixa "hoje" a rotina aparece uma vez só ("15:00 Psicólogo", com a sequência).
- O que o robô cria:
  - tem hora marcada → compromisso;
  - repete pelo menos toda semana e é algo que a pessoa faz → hábito;
  - a tarefa só acompanha quando há hábito com compromisso.
- Exemplos: "beber água todo dia" é só hábito; "aniversário da X" é só compromisso anual;
  "parcela dia 10" é conta; "academia seg/qua/sex 7h" são os três.
- Ele pergunta só quando falta a hora ou quando não dá para saber de quem é.
- Apagar a rotina remove compromisso e tarefa e arquiva o hábito, sem perder o histórico.

### O motor de notificações

- Uma **fila por pessoa** é a única porta de saída: nenhum aviso é enviado direto.
- Cada item da fila tem tipo, item a que se refere, hora, validade, chave única e estado.
- O relógio roda a cada minuto e envia o que venceu desde a última rodada.
- Antes de enviar, o motor relê o item no banco. Se foi feito, apagado ou mudou, o aviso é
  cancelado. Um aviso já entregue que perdeu o sentido é trocado por outro com a mesma etiqueta.
- Prioridade quando dois caem juntos: hora marcada, dinheiro vencendo, robô, parceiro, hábito e
  tarefa, resumo, lazer.
- Famílias de aviso (o catálogo levantado tem 33 tipos): compromissos, hábitos, tarefas,
  dinheiro e veículo, casal, lazer, robô e resumos.
- Um dia de exemplo com 34 avisos, sem repetir informação, foi montado na rodada 5: resumo às
  7h, abertura e fechamento de cada período de tarefas, avisos de 1h e de 15 min antes do
  compromisso, "foi?" depois dele, o que o parceiro fez ao longo do dia, placar ao meio-dia,
  contas, sequência em risco às 21h e fechamento às 21h45. (O "foi?" só entra na Entrega 2.)

### Ao abrir o app

1. Faixa "hoje", sem nada por cima.
2. Popup de emoções como folha de baixo, depois de a faixa carregar.
3. Campo da conversa sem abrir o teclado sozinho.
4. "Confira" como contador, não como faixa.

## O que o código de hoje faz e as tarefas precisam resolver

Achados da leitura do código pelos agentes; nada foi executado nem testado em aparelho.
Caminhos relativos a `calendario-web/`, salvo `api/` e `vercel.json`, que ficam na raiz.

| Achado | Onde | Tarefa |
|---|---|---|
| O token vale 7 dias e nada o renova; a recusa do servidor vira erro comum e ninguém é deslogado | `backend/src/controllers/authController.js`, `frontend/src/services/api.js`, `frontend/src/context/AuthContext.jsx` | sessao-login |
| Lembretes de evento e de hábito só usam o push da web; o app Android é um WebView e não deve recebê-los | `backend/src/services/reminderService.js`, `habitReminderService.js` | entrega-de-avisos |
| O registro do aparelho para push só roda dentro da moldura das telas internas; a tela inicial fica fora dela | `frontend/src/App.jsx` | entrega-de-avisos |
| As regras de marcar hábito e concluir tarefa vivem dentro das rotas | `backend/src/controllers/habitCheckinController.js`, `taskItemController.js` | acoes-do-robo |
| Testes: tarefa bem coberta; hábito só a sequência; compromisso só horário e repetição; login, avisos e IA sem nenhum; frontend só funções puras | `backend/tests` | acoes-do-robo, sessao-login |
| O lobby não carrega tarefas e hábitos do dia, só mostra atalhos | `frontend/src/features/lobby/LobbyPage.jsx` | chat-inicio |
| O registro de hábito só vale para hoje ou ontem, e a sequência é julgada à meia-noite sem recálculo | `habitCheckinController.js`, `backend/src/server.js`, `habitStreakService.js` | habito-tarefa |
| A tarefa semanal não tem dia: zera na segunda e fica pendente a semana toda | `backend/src/models/TaskItem.js`, `taskItemResetService.js` | habito-tarefa |
| Compromisso semanal avisaria 5, 3 e 1 dia antes toda semana, e nunca no dia | `backend/src/models/Event.js` | habito-tarefa |
| O compromisso não tem "só esta ocorrência"; editar troca a série inteira, inclusive o passado | `backend/src/controllers/eventController.js` | habito-tarefa, calendario-enxuto |
| O compromisso conta o dia em horário universal; hábito e tarefa, em São Paulo. A semana do hábito começa no domingo e a da tarefa na segunda | `reminderService.js`, `utils/recurrence.js` | habito-tarefa |
| Criar os três dispararia até 3 avisos ao par; o resumo semanal contaria a mesma coisa duas vezes | controllers de evento, check-in e tarefa; `weeklySummaryController.js` | habito-tarefa |
| Apagar um hábito hoje apaga todo o histórico dele | `backend/src/controllers/habitController.js` | habito-tarefa |
| "Parcela paga" só muda a parcela, sem lançar no Financeiro; "conta vencendo" precisa ler parcelas e despesas fixas | `vehiclePaymentController.js` | acoes-restantes, catalogo-completo |
| O resumo semanal lê Emoções e Doces | `weeklySummaryController.js` | enxugar-modulos |
| O compromisso não guarda identificador do Google, hora de fim nem fuso; mensal no dia 31 e 29/02 se comportam diferente do Google | `Event.js`, `utils/recurrence.js` | agenda-google |
| O lembrete de hábito só dispara no minuto exato, todo dia, e não está agendado na Vercel | `habitReminderService.js`, `api/cron/habit-reminders.js`, `vercel.json` | servidor-na-vps, avisos-essenciais |
| Tudo passa por uma função só na Vercel, sem tempo máximo configurado; o servidor já tem um relógio de minuto que só funciona fora da Vercel | `api/index.js`, `vercel.json`, `backend/src/server.js` | servidor-na-vps |
| O aviso ao par usa os dois caminhos de push: quem tem app e navegador recebe em dobro | `backend/src/services/notificationService.js` | entrega-de-avisos |
| O Android recebe o aviso pronto, desenhado pelo sistema: sem botões, sem validade, sem etiqueta por item, sem medir entrega, e num canal só, com som | `backend/src/services/fcmService.js`, `frontend/src/hooks/useFcmRegistration.js`, `frontend/android` (só `MainActivity.java`) | entrega-de-avisos, botoes-no-aviso |
| Na web o aviso não tem botões, etiqueta nem dados, e o toque abre sempre a tela inicial | `frontend/public/sw.js` | entrega-de-avisos, botoes-no-aviso |
| O registro de avisos exige "quem fez" e só guarda "lido"; não serve de fila | `backend/src/models/Notification.js` | fila-de-avisos |
| "Hoje" dos lembretes é calculado em horário universal: das 21h à meia-noite já é amanhã | `reminderService.js` | fila-de-avisos |
| A tarefa não tem hora nem prazo, só período; o hábito tem um horário de lembrete só, que ignora os dias; o compromisso não tem hora de fim | `TaskItem.js`, `Habit.js`, `Event.js` | avisos-essenciais, catalogo-completo |
| As preferências de aviso são 5 chaves liga/desliga; o campo de canal é gravado e nenhum envio o lê | `backend/src/models/Settings.js` | ajustes-de-avisos |
| Não existe rota para agir a partir de um aviso; só listar e marcar como lido | `backend/src/routes/notificationRoutes.js` | botoes-no-aviso |
| As instruções da IA mandam ignorar perguntas sobre a agenda; pergunta vira "não entendi" sem texto, no app e no grupo | `backend/src/services/bot/instructions.js`, `receive.js` | consultas-do-robo |

## O que copiar do app-familia

Só como referência, reescrito aqui:

- As instruções e o formato de resposta da IA do robô (`n8n/src/montar-pedido-ia.js`).
- O filtro de mensagens do grupo e a marca invisível nas mensagens do próprio robô
  (`n8n/src/filtrar-evento.js`).
- A montagem do resumo da manhã (`n8n/src/resumo-montar.js`).
- A regra "o que alguém já mexeu no app não se desfaz".
- A lição do diagnóstico: a Evolution às vezes diz "conectado" e para de entregar, então o app
  precisa mostrar quando o robô está sem sinal.

## A decidir dentro das tarefas

- **entrega-de-avisos** e **botoes-no-aviso**: testar em aparelho real o que a leitura do código
  não mostra — app encerrado e economia de bateria, agrupamento automático do Android, som
  reduzido em rajadas, permissão de notificação no Android 13 ou mais novo.
- **servidor-na-vps**: se 1 núcleo basta quando a Evolution subir na mesma máquina.
- **texto-por-ia**: custo e demora reais do lote diário, medidos no placar de `frases-de-teste`.
- **robo-no-grupo**: áudio entra, transcrito por IA (respondida em 17/12/2026).
- **sem-vez-alternada**: para que tipo vão os hábitos que hoje são de vez alternada.

## Fora do escopo

- Ler a conversa privada do casal.
- Trazer para o app o que for criado ou editado direto no Google Agenda.
- Outro casal usando o app; abrir cadastro para qualquer casal.
- Apagar uma mensagem no grupo para desfazer; leitura de foto no grupo.
- Rotina conectada para os hábitos de casal, na primeira versão.

## Ideias para depois deste roadmap

- **Hermes no PC comandado pelo WhatsApp** (ideia do usuário, 2026-12-17): o hermes-agent
  continua no computador de casa e se conecta à VPS; uma mensagem no grupo ("abre o programa X")
  é repassada a ele, que executa no PC e responde. A VPS só repassa, sem peso extra. Pontos a
  resolver quando virar tarefa: o PC é quem liga para a VPS (nada aberto na rede de casa); só a
  Evolution ouve o grupo, para não haver dois programas respondendo; de quem o robô aceita esse
  tipo de comando; o que ele responde com o PC desligado.

## Regras do planejamento

- Nada de código até a tarefa ter seu próprio plano.
- Cada decisão em aberto passa por uma rodada com dois agentes (um defende, um critica) antes de
  ir ao usuário.
- Pergunta ao usuário: uma por vez, três opções com custo, uma recomendação.
- Cada tarefa é planejada numa sessão nova, na ordem das dependências.

## Próximo passo

O usuário valida os dez planos da Entrega 1. Depois começa a execução. Não dependem de nada e
podem começar em paralelo: `sessao-login`, `servidor-na-vps`, `entrega-de-avisos`,
`frases-de-teste`, `acoes-do-robo`. Depois: `fila-de-avisos`, `avisos-essenciais`,
`botoes-no-aviso`, `cerebro-do-robo`, `chat-inicio`. O estado do trabalho e o que falta antes
disso estão em [continuar-aqui.md](continuar-aqui.md).

A Entrega 1 passou de 6 para 10 tarefas na rodada 5, porque as notificações viraram o centro
do app e os botões nativos entram desde o início.
