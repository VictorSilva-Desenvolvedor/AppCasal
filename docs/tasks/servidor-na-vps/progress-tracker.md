# Tarefa: Servidor do app na VPS, com relógio de minuto

**Status**: Em execução — Troca feita em 18/12/2026; falta a medição de uma semana (Missão 17) e a limpeza (Missão 18, a partir de 25/12/2026) · **Tipo**: Infra · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 1 · **Depende de**: nenhuma

Palavras usadas neste plano:

- **Servidor do app**: o programa que guarda e entrega os dados (compromissos, tarefas, gastos).
  No código é o backend, em `calendario-web/backend`.
- **Telas**: o que a pessoa vê e toca. No código é o frontend, em `calendario-web/frontend`.
- **VPS**: um computador alugado que fica ligado o tempo todo, só para o projeto.
- **Relógio**: um despertador dentro do servidor que toca a cada minuto para ele conferir o que
  precisa avisar. No código de hoje é a biblioteca `node-cron`.
- **Endereço seguro**: um nome de site com cadeado (certificado), começando por `https`.
- **Publicar**: colocar no ar a versão nova do código.
- **Troca**: o momento em que as telas param de falar com o servidor da Vercel e passam a falar
  com o servidor da VPS.

## Problema

Hoje o servidor do app não fica ligado: a Vercel acorda um pedaço dele a cada chamada e o desliga
em seguida. Por isso ele não consegue ter um relógio próprio: a Vercel só agenda uma vez por dia,
e o lembrete de hábito na hora certa simplesmente não acontece em produção. O app que o roadmap
desenha manda de 28 a 40 avisos por pessoa por dia, com precisão de minuto, e isso não cabe nesse
formato. Sem um servidor sempre ligado, nenhuma das tarefas de notificação consegue começar.

## Como funciona hoje

Caso concreto: a Maria tem o hábito "Tomar remédio" com lembrete às 21:00, e abre o app às 20:55.

1. O app Android não tem as telas dentro dele: ele abre o endereço da Vercel
   (`calendario-web/frontend/capacitor.config.json:5-8`). Celular e navegador usam as mesmas telas.
2. As telas chamam o servidor no mesmo endereço de onde vieram, somando `/api`
   (`calendario-web/frontend/src/services/api.js:4`). Existe a variável `VITE_API_URL` para
   apontar para outro lugar; se ela está preenchida na Vercel fica a confirmar no painel (o
   README diz que não é necessário).
3. A Vercel manda tudo que começa com `/api/` para uma função só (`vercel.json:5-8`), que é o
   servidor inteiro embrulhado (`api/index.js:1`). Não há tempo máximo configurado para ela.
4. A cada chamada o servidor confere se já está ligado ao banco, porque a Vercel pode ter
   acabado de acordá-lo (`calendario-web/backend/src/app.js:45-52` e `config/db.js:12-14`).
5. Às 21:00 nada acontece. O lembrete de hábito só é enviado se algo chamar o servidor naquele
   minuto exato (`backend/src/services/habitReminderService.js:23-26`). A função que faria isso
   existe (`api/cron/habit-reminders.js`), mas a Vercel não a agenda: `vercel.json:9-12` só tem
   dois horários por dia. O README pede um serviço de fora, o cron-job.org, para chamar essa
   função a cada minuto (`README.md:152-158`); se isso foi configurado fica a confirmar.
6. Os dois agendamentos que a Vercel faz: lembrete de compromisso às 8h
   (`api/cron/event-reminders.js`) e, às 00:05, a virada do dia, que avalia as sequências de
   hábito e zera as tarefas (`api/cron/midnight-tasks.js:15`). As duas funções são protegidas por
   uma senha, a `CRON_SECRET` (`api/_lib/cronAuth.js:5-15`).
7. O servidor já sabe rodar do outro jeito, sempre ligado: `backend/src/server.js` liga no banco,
   abre a porta (`:13-15`) e arma quatro despertadores no horário de São Paulo: lembrete de
   compromisso às 8h (`:21-27`), lembrete de hábito a cada minuto (`:29-35`), sequências às 00:05
   (`:37-43`) e tarefas às 00:05 (`:45-51`). Ao ligar, ele recupera a virada de tarefas que possa
   ter perdido (`:17-19`). Esse caminho só é usado no computador de quem desenvolve.
8. Publicação: todo envio de código para o ramo `main` no GitHub faz a Vercel publicar telas e
   servidor juntos (`README.md:147`). Não há nenhuma conferência automática de testes: o único
   fluxo em `.github/workflows/` é o que gera o APK, e ele é manual.

## Resultado

- O servidor do app roda numa VPS, ligado o tempo todo, num endereço seguro.
- O relógio de minuto funciona em produção. O lembrete de hábito na hora passa a chegar (hoje
  não chega), e as tarefas `fila-de-avisos` e seguintes têm onde se encaixar.
- As telas continuam na Vercel, no mesmo endereço de hoje. Ninguém precisa instalar APK novo nem
  entrar de novo.
- Cada mudança no código do servidor enviada ao `main` é testada e publicada sozinha na VPS.
- Se o servidor cair ou a máquina reiniciar, ele volta sozinho. Não há alerta de queda (decisão
  do usuário em 17/12/2026): a queda aparece na rota de saúde e na falta dos avisos.
- Os agendamentos da Vercel deixam de existir; o que eles faziam passa a ser feito pelo relógio.

## Decisões já tomadas

- O servidor sai da Vercel e vai para uma VPS, junto com o relógio de minuto e, na Entrega 3, a
  Evolution. A Vercel continua servindo só as telas.
- O banco (MongoDB Atlas) e as fotos (Cloudinary) ficam onde estão. Sem migração de banco.
- A máquina já foi contratada: Hostinger KVM 1 (1 núcleo, 4 GB de memória, 50 GB de disco), com
  Ubuntu 24.04 LTS já instalado. A memória sobra; o núcleo único é o ponto apertado.
- Endereço do servidor: o nome que a Hostinger deu à máquina, `srv2286044.hstgr.cloud` (resposta
  do usuário em 17/12/2026). Se esse nome não aceitar certificado, a saída é um domínio próprio.
- Sem alerta de queda (resposta do usuário em 17/12/2026).
- O acesso à máquina é por chave SSH, gerada no computador do usuário e cadastrada pela API da
  Hostinger. A senha de root não é usada.
- A VPS foi antecipada para a primeira entrega porque as notificações viraram o centro do app.
- Só o casal do usuário usa; Android e web continuam.
- Segurança só a mínima: chaves fora do app e do repositório.
- De `costuras.md`: o relógio roda dentro do servidor, na VPS, a cada minuto, e chama a rodada
  da fila; todo cálculo de dia e hora usa o horário de São Paulo.

## O que já é verdade sobre a máquina (17/12/2026)

Confirmado:

- A VPS está contratada e ligada: Hostinger KVM 1, 1 vCPU, 4 GB de memória, 50 GB de disco.
- O sistema é o Ubuntu 24.04 LTS, já instalado.
- O número fixo (IP) da máquina é `189.12.80.162` e o nome é `srv2286044.hstgr.cloud`.
- A API da Hostinger responde. Ela foi testada só em leitura: nada foi alterado por ela ainda.
- Os dados de acesso ficam no arquivo `.env.vps`, na raiz do repositório, que o git ignora
  (a regra `.env*` do `.gitignore`). As variáveis são `HOSTINGER_API_TOKEN`, `VPS_IP`,
  `VPS_HOSTNAME` e `VPS_SSH_PORT`. Esse arquivo nunca vai para o GitHub nem para a VPS.

Ainda não confirmado (cada item é conferido na missão indicada):

- **Acesso por SSH.** Ninguém entrou na máquina ainda. A chave é gerada no computador do usuário
  e cadastrada pela API (missão 7).
- **Certificado no nome da Hostinger.** Não se sabe se `srv2286044.hstgr.cloud` aceita um
  certificado https (missão 8). Se não aceitar, a saída é um domínio próprio.
- **Conferido em 17/12/2026 pela API do Atlas:** a lista de endereços liberados já tem `0.0.0.0/0` (aberto a todos), então a VPS conecta sem liberar nada, e o passo do usuário na Missão 11 deixa de ser necessário. Essa entrada precisa ficar enquanto a Vercel estiver no ar, porque a Vercel não tem IP fixo. O banco está em AWS São Paulo (sa-east-1), plano gratuito. As chaves da API do Atlas estão no `.env.vps` (`ATLAS_PUBLIC_KEY`, `ATLAS_PRIVATE_KEY`, `ATLAS_PROJECT_ID`). O texto abaixo é o de antes dessa conferência.
- **Liberação no MongoDB Atlas.** O usuário ainda precisa liberar o IP da VPS no painel do Atlas
  (missão 11). Sem isso o servidor não liga no banco.
- **Local da máquina.** Em que região a Hostinger pôs a VPS, e a que distância ela fica do banco:
  a confirmar no painel da Hostinger e no do Atlas, e medido no ensaio (missão 15).

## Andamento na VPS (18/12/2026)

| Missão | Situação | O que foi conferido |
|---|---|---|
| 7 | Feita | Chave `~/.ssh/appcasal_vps` (no PC do usuário) cadastrada pela API (`POST /api/vps/v1/virtual-machines/2286044/ssh-keys`). Entrar com senha é recusado; entrada de root só por chave. Firewall da máquina (ufw) só com 22, 80 e 443; 3000 e 27017 não respondem de fora. Atualizações automáticas de segurança ligadas. Hora da máquina sincronizada, fuso de São Paulo (UC7) |
| 8 | Feita | O nome da Hostinger **aceita** certificado: Let's Encrypt emitido em 18/12/2026, válido até 18/03/2027, renovado sozinho pelo Caddy. `http` redireciona para `https`. Domínio próprio não é necessário (UC8) |
| 9 | Feita | Node 22.24, git, usuário `appcasal` sem poderes de administrador, código em `/srv/appcasal/app` (ramo `app-ativo` por enquanto), só dependências de produção (UC9, parte 1) |
| 10 | **Parada** | Precisa das chaves de produção do painel da Vercel. O login da ferramenta da Vercel neste PC é da conta do trabalho, que não enxerga o projeto `app-casal`. O `FCM_SERVICE_ACCOUNT_JSON` do `.env` local está quebrado (caractere de controle), então o `.env` local não serve de fonte |
| 11 | Esperando a 10 | O Atlas já aceita qualquer endereço; não há passo do usuário |
| 12 | Preparada | Serviço `appcasal` criado (reinicia sozinho, desligamento por SIGTERM, 30 s), registros com limite de 500 MB e 1 mês. Ainda desligado; UC10 fica para quando houver chaves |
| 13 | Preparada | Caddy repassa `https://srv2286044.hstgr.cloud` para `127.0.0.1:3000`, aceita envios de até 20 MB. Responde 502 enquanto o app está desligado; UC11 fica para depois |
| 14 | Preparada | Fluxo `.github/workflows/deploy-backend.yml`: testes e, se passarem, publicação. Usuário `deploy` na VPS com chave própria que só roda `/srv/appcasal/deploy.sh` (publica o `main`, confere a saúde, volta à versão anterior se falhar, e recusa publicar sem o arquivo de chaves). Segredos no GitHub: `VPS_DEPLOY_KEY`, `VPS_KNOWN_HOSTS`, `VPS_HOST`. UC12 fica para o primeiro envio ao `main` |

Cópias do script, do serviço e da configuração do Caddy estão em `docs/tasks/servidor-na-vps/vps/`.

### Missões 10–13 (18/12/2026)

- **10:** as variáveis de produção vieram direto da Vercel (conta pessoal, projeto app-casal) para `/srv/appcasal/app/calendario-web/backend/.env`, leitura só do usuário `appcasal` (600). `CLOCK_ENABLED=false` e sem `CRON_SECRET` (só a Vercel usa). A cópia local foi apagada. A chave do FCM do `.env` local está estragada; a da Vercel é a boa.
- **11:** o Atlas já aceitava qualquer endereço, então não precisou do usuário. Ao ligar: "firebase-admin inicializado", "MongoDB conectado: calendario", relógio desligado. `https://srv2286044.hstgr.cloud/api/health` responde `{"ok":true,"fcm":true,...}` em 0,11 s.
- **12:** serviço `appcasal` ligado com a máquina. Matei o processo com `kill -9` e ele voltou em 5 s; reiniciei a VPS inteira e ele voltou sozinho. Registros limitados a 500 MB / 1 mês.
- **13:** pelo endereço seguro, envio de 8 MB sem login chega ao app (401); envio de 25 MB é barrado pelo Caddy (413). O limite ficou em 20 MB.
- A VPS roda hoje o código do ramo `app-ativo`, com o banco de produção, relógio desligado e sem receber tráfego. O `deploy.sh` atualiza a partir do `main`, então a Missão 14 só é conferida no primeiro envio ao `main`.
- Cada envio ao ramo `app-ativo` já gera uma prévia na Vercel; o ensaio da Missão 15 usa uma dessas prévias com o `/api/` apontando para a VPS.

### Missões 14–15 (18/12/2026)

- **14:** o primeiro envio ao `main` (c1da80b) rodou o fluxo do GitHub: testes ok, a VPS se atualizou para c1da80b e a saúde voltou ok.
- **15:** a conta `Teste` foi apagada e recriada pelo banco (mesmo identificador, equipe `teste`; senha nova no `.env.vps`), sem tocar nas contas principais. Resultados:
  - passe emitido pela Vercel aceito pela VPS; listar compromissos: VPS 0,21 s contra 0,62 s pela Vercel;
  - foto de 7 MB direto na VPS: sobe;
  - numa prévia da Vercel com `/api/` repassado para a VPS (ramo temporário `ensaio-vps`, já apagado): a resposta mostra "Via: Caddy", e fotos de 3 MB e 7 MB sobem (201, ~4 s);
  - aviso de teste: o Firebase está pronto, mas a conta `Teste` não tem celular registrado, então a chegada no aparelho fica para a conferência depois da troca (UC14).

### Missão 16, a troca (18/12/2026, ~09:55)

- Com o ok do usuário (o app não está em uso nestes dias, então as janelas de horário não importaram).
- Primeiro o relógio foi ligado na VPS (`CLOCK_ENABLED=true`); depois `vercel.json` passou a repassar `/api/` para `https://srv2286044.hstgr.cloud` e perdeu os dois agendamentos (commit 8ee6232, no `main`).
- Conferido pelo endereço do app: a resposta mostra "Via: Caddy", a saúde diz relógio ligado e rodando a cada minuto, login e renovação da sessão respondem 200, listar compromissos 200 em 0,46 s, a tela abre.
- O serviço de fora que chamava `/api/cron/habit-reminders` (se ainda existir) agora bate na VPS e recebe 401, então não há aviso em dobro. Cancelar no cron-job.org é opcional e só o usuário tem acesso. O usuário apagou a tarefa do cron-job.org em 18/12/2026. O celular do Victor recebeu e abriu o aviso de teste pela VPS no mesmo dia; falta a Maria abrir o app uma vez.
- Falta da UC14: aviso chegando no celular e um hábito com lembrete para dali a 3 minutos; e, no dia seguinte, o lembrete das 8h uma vez só e as tarefas zeradas.
- Medição inicial (Missão 17): 430 MB usados de 3915;node: 113 MB, 1.0% CPU;load average: 0.00, 0.00, 0.00.

## Restrições e notas

- **Caminho das telas até o servidor: a Vercel repassa.** O plano mantém as telas chamando
  `/api` no próprio endereço e troca só o destino do repasse em `vercel.json:6`: em vez da função
  da Vercel, o endereço da VPS. Motivos: nada muda nas telas nem no Android, não aparece o
  problema de "site A chamando site B" (CORS), a troca e a volta atrás são um ajuste de uma linha,
  e a rotina de fundo das notificações da web continua usando caminho relativo. O custo é toda
  chamada passar pela Vercel, que as telas já exigem de qualquer forma. A alternativa (telas
  chamando a VPS direto, via `VITE_API_URL`) fica como plano B.
- **A confirmar na troca**: o limite de tamanho e de tempo que a Vercel impõe a chamadas
  repassadas para fora. O app aceita anexos de até 10 MB (`backend/src/middleware/upload.js:21`).
- **A ordem de quem atende** na Vercel: arquivos dentro de `api/` são atendidos antes da regra de
  repasse (a confirmar numa publicação de prévia). Enquanto a pasta `api/` existir, as funções de
  agendamento continuam publicadas, só que sem ninguém chamando. Isso é útil para voltar atrás.
- **As chaves têm que ser as mesmas da Vercel**, copiadas do painel da Vercel e não do `.env` do
  computador. Três delas quebram o uso se mudarem: `JWT_SECRET` (todo mundo é deslogado),
  `VAPID_PUBLIC_KEY`/`VAPID_PRIVATE_KEY` (os avisos do navegador param) e
  `FCM_SERVICE_ACCOUNT_JSON` (os avisos do Android param). A lista completa está em
  `backend/.env.example`; `CRON_SECRET` deixa de ser necessária.
- **O servidor lê o arquivo de variáveis da pasta de onde é iniciado** (`server.js:1`). O serviço
  na VPS precisa iniciar de dentro de `calendario-web/backend`. `FCM_SERVICE_ACCOUNT_JSON` é um
  texto longo numa linha só; conferir no primeiro boot se a mensagem "[FCM] ... inicializado"
  aparece (`backend/src/services/fcmService.js:14-26`).
- **Rodar o servidor num computador qualquer hoje já liga os quatro despertadores contra o banco
  que estiver configurado.** O `.env` local aponta para o banco de produção. Com o relógio
  virando o centro do app, isso mandaria avisos de verdade, em dobro. Por isso o relógio passa a
  ligar só quando uma variável de ambiente manda (desligado por padrão).
- **Um processo só.** O relógio fica dentro do servidor; duas cópias do servidor rodando dariam
  dois relógios e avisos em dobro. Nada de modo "várias cópias" do gerenciador de processos.
- **Rodada que demora mais de um minuto não pode se sobrepor à seguinte.** Com um núcleo só, uma
  importação de planilha ou um login (o cálculo da senha é pesado) atrasam o relógio.
- **A região da máquina pesa mais do que o tamanho dela.** Cada tela faz várias consultas ao
  banco; se a VPS ficar longe do Atlas, cada consulta atravessa o oceano. A máquina já está
  contratada, então a região não é mais uma escolha desta tarefa: a região da VPS e a do Atlas
  ficam a confirmar nos dois painéis, e o ensaio (missão 15) mede o efeito.
- **O Atlas só aceita ligações de endereços liberados.** O servidor já trata esse erro com uma
  mensagem de "tente de novo" (`app.js:97-107`). O IP da VPS (`189.12.80.162`) precisa ser
  liberado lá, e esse passo é do usuário, no painel do Atlas; a regra atual fica a confirmar.
- **O nome da Hostinger não é nosso.** Ele vem com a máquina e muda se a máquina for trocada. O
  nome fica escrito num ponto só (o repasse em `vercel.json` e a configuração do programa do
  endereço seguro), para que trocar por um domínio próprio depois seja uma mudança pequena. Se
  uma autoridade de certificados aceita emitir certificado para esse nome: a confirmar na
  missão 8, antes de qualquer outra coisa depender do endereço.
- **Chave SSH e API.** A chave é gerada no computador do usuário; a parte secreta nunca sai dele.
  A parte pública é cadastrada pela API da Hostinger. Como exatamente a API associa a chave a uma
  máquina que já está instalada: a confirmar na missão 7 (a API só foi usada em leitura). O fluxo
  de publicação do GitHub usa outra chave, separada, só dele.
- **O servidor força o uso de DNS público** (`config/db.js:7`). Se a rede da VPS bloquear isso, a
  ligação com o banco falha no primeiro boot. A confirmar.
- **O servidor abre a porta para qualquer um** (`server.js:15`). Na VPS, só o programa que cuida
  do endereço seguro pode alcançá-la; de fora, só as portas do site e do acesso remoto ficam
  abertas.
- **O programa do endereço seguro precisa aceitar envios de 10 MB ou mais**, senão as fotos
  falham mesmo com o servidor certo.
- **Publicação**: instalar na VPS só as dependências de produção. Os testes usam um banco em
  memória (`mongodb-memory-server`) que baixa um programa grande; isso fica só na máquina de
  testes do GitHub.
- **Mudança que a pessoa vai notar na troca**: o lembrete de hábito na hora começa a chegar, só
  pelo aviso do navegador (`habitReminderService.js:59`), para quem tem hábito com horário. Quem
  não quiser já pode silenciar nas Configurações (`habitReminderService.js:41-45`).
- **Esta tarefa não muda o conteúdo de nenhum aviso.** Os quatro despertadores continuam fazendo
  o que fazem; quem os leva para a fila são `fila-de-avisos` e `avisos-essenciais`.
- **A avaliação de sequência só olha "ontem"**
  (`backend/src/services/habitStreakService.js:223-236`). Se o servidor estiver desligado às
  00:05, aquele dia nunca é avaliado. A avaliação é segura de repetir (`:155`), então o boot pode
  refazê-la.
- **A VPS não guarda dado nenhum nesta tarefa.** Fotos vão direto para o Cloudinary
  (`backend/src/config/storage.js`), dados para o Atlas. Se a máquina for perdida, basta montar
  outra; o único item a guardar fora dela é o arquivo de variáveis.
- **Escolhas técnicas do plano** (podem mudar na execução sem afetar o resultado): serviço do
  próprio Ubuntu para manter o servidor ligado e guardar os registros; um programa de endereço
  seguro que renova o certificado sozinho; Node na mesma versão usada no fluxo do APK (22; a
  versão que a Vercel usa hoje fica a confirmar). Contêineres ficam para `whatsapp-na-vps`, se a
  Evolution pedir.
- Ordem recomendada, sem ser dependência: entregar `sessao-login` antes da troca. Se a chave dos
  passes for copiada errada, as pessoas caem na tela de entrar em vez de ver telas vazias.

## Perguntas em aberto

As três perguntas abaixo foram respondidas em 17/12/2026. As opções ficam registradas para
consulta.

- **Pergunta 1 (endereço) — respondida:** o nome que a Hostinger deu, `srv2286044.hstgr.cloud`.
  A missão 8 confirma se ele aceita certificado; se não aceitar, vale a opção "domínio próprio".
- **Pergunta 2 (região) — não se aplica mais:** a VPS já foi contratada.
- **Pergunta 3 (alerta de queda) — respondida:** sem alerta. A missão de vigia saiu do plano.

**1. Qual vai ser o endereço do servidor?** O certificado (o cadeado) exige um nome de site.

- **Domínio próprio (recomendado)** — custo: cerca de R$ 40 por ano num `.com.br` e alguns
  minutos de configuração. É estável, é seu, e serve depois para a tela de autorização do Google
  e para o WhatsApp.
- **Subdomínio gratuito de um serviço de terceiros** — custo: zero em dinheiro; depende de um
  serviço que pode sair do ar ou mudar as regras, e o nome aparece estranho na tela do Google.
- **O nome que a Hostinger dá à máquina** — custo: zero; fica a confirmar se ele aceita
  certificado, e o nome muda se a máquina for trocada.

Decisão: **o nome que a Hostinger dá à máquina**. Onde o plano escreve "o endereço da VPS",
leia-se `srv2286044.hstgr.cloud`, salvo se a missão 8 cair na saída "domínio próprio".

**2. Em que região a VPS é contratada?**

- **Na mesma região do banco Atlas (recomendado)** — custo: se o banco estiver nos Estados
  Unidos, o celular fala com um servidor um pouco mais longe; em troca, servidor e banco ficam
  lado a lado e cada tela carrega mais rápido.
- **São Paulo** — custo: se o banco não estiver em São Paulo, cada consulta atravessa o
  continente e as telas com muitas consultas ficam lentas. Só é a melhor opção se o banco também
  estiver lá.
- **A mais barata disponível** — custo: pode ficar longe dos celulares e do banco ao mesmo tempo.

Sem decisão a tomar: a máquina já foi contratada. Fica só a conferência de distância no ensaio.

**3. Por onde chega o alerta de "servidor fora do ar"?** Não pode ser pelo próprio app, que
depende do servidor.

- **E-mail (recomendado para começar)** — custo: zero; pode demorar a ser visto.
- **Aplicativo de mensagens com notificação (Telegram, por exemplo)** — custo: criar conta e
  configurar; toca no celular na hora.
- **Sem alerta** — custo: zero trabalho; a queda só é descoberta quando os avisos param.

Decisão: **sem alerta**.

## Onde cada coisa mora

- **Ligar o servidor sempre ligado** — reaproveitar `backend/src/server.js` e o comando `start`
  de `backend/package.json:7`.
- **Os despertadores** — extrair de `server.js:21-51` para um módulo próprio do relógio
  (`backend/src/services/clock.js`, nome proposto), com ligar, desligar e um ponto para outras
  tarefas registrarem o que roda a cada minuto.
- **Chave liga/desliga do relógio** — novo, lido de uma variável de ambiente (`CLOCK_ENABLED`,
  nome proposto), listada em `backend/.env.example`.
- **Recuperar o que foi perdido com o servidor desligado** — estender o que `server.js:17-19` já
  faz para as tarefas, incluindo a avaliação de sequências.
- **Dizer se o servidor está bem** — reaproveitar `GET /api/health` (`app.js:85`), que já passa
  pela ligação com o banco (`app.js:45-52`); estender com a situação do relógio.
- **Ligação com o banco** — reaproveitar `config/db.js` sem mudanças; a conferência por chamada
  continua inofensiva num servidor sempre ligado.
- **Fotos e anexos** — reaproveitar o Cloudinary (`config/storage.js`); o envio fica só em
  memória (`middleware/upload.js:19`), sem usar o disco da VPS.
- **Lista de variáveis** — reaproveitar `backend/.env.example`; estender com a do relógio e
  tirar `CRON_SECRET` na limpeza.
- **Publicar a cada mudança** — novo fluxo em `.github/workflows/`, ao lado de
  `build-android.yml`.
- **Endereço do servidor nas telas** — reaproveitar `frontend/src/services/api.js:4` como está;
  mudar só o repasse em `vercel.json:6`.
- **App Android** — reaproveitar `frontend/capacitor.config.json:5-8`; nada muda.
- **Disparo manual do lembrete de compromisso** — reaproveitar `POST /api/reminders/run-now`
  (`backend/src/routes/reminderRoutes.js:9`).
- **Funções da Vercel** — `api/index.js`, `api/cron/*` e `api/_lib/cronAuth.js` são apagadas na
  limpeza, junto com os `crons` de `vercel.json:9-12` e a instalação do servidor em
  `vercel.json:2`.

## Plano de testes

Já existem e precisam continuar passando (UC0): todo o `npm test` do backend (jest), em especial
`tests/unit/services/habitStreakService.test.js`,
`tests/integration/services/taskItemResetService.test.js` e
`tests/integration/controllers/taskItemResetOnRead.test.js`, que cobrem o que os despertadores
chamam. No frontend, `npm test` e `npm run build` continuam passando; esta tarefa não mexe nas
telas.

Testes automatizados novos (jest, em `calendario-web/backend`):

| Caso | O que prova | Onde | Missão |
|---|---|---|---|
| UC1 | O relógio arma os quatro despertadores de hoje, nos mesmos horários, em horário de São Paulo | `tests/unit/services/clock.test.js` (novo) | 1 |
| UC2 | Com a chave desligada (o padrão), nenhum despertador é armado; com ela ligada, são | mesmo arquivo | 2 |
| UC3 | Se a rodada do minuto anterior ainda não terminou, a seguinte é pulada; uma rodada que falha não derruba o servidor nem impede a próxima | mesmo arquivo | 3 |
| UC4 | Ao ligar, o servidor refaz a virada de tarefas e a avaliação de sequências de ontem, e repetir não muda nada | `tests/integration/services/clockBoot.test.js` (novo) | 4 |
| UC5 | `GET /api/health` informa se o relógio está ligado e quando foi a última rodada | `tests/integration/controllers/health.test.js` (novo) | 5 |
| UC6 | Ao desligar, o relógio para de armar rodadas e espera a rodada em andamento terminar | `tests/unit/services/clock.test.js` | 6 |

Conferências feitas à mão na máquina (não existe teste automatizado para infraestrutura; a missão
só fecha com o resultado anotado neste arquivo):

| Caso | O que é conferido | Missão |
|---|---|---|
| UC7 | A chave cadastrada pela API entra na máquina; entrar com senha é recusado; de fora, só as portas do site e do acesso remoto respondem; a hora da máquina está certa | 7 |
| UC8 | `https://srv2286044.hstgr.cloud` abre com cadeado válido numa página de teste, e a renovação automática do certificado passa no ensaio do próprio programa. Se o certificado for recusado, a missão fecha com a saída "domínio próprio" anotada aqui | 8 |
| UC9 | Em três partes: o Node está na versão certa e o repositório está na máquina (missão 9); o arquivo de variáveis só é lido pelo usuário do app e o relógio está desligado nele (missão 10); o servidor liga à mão, conecta no banco e mostra FCM e avisos do navegador ativos (missão 11) | 9, 10, 11 |
| UC10 | Matar o processo: ele volta sozinho. Reiniciar a máquina: ele volta sozinho. Os registros aparecem e têm limite de tamanho | 12 |
| UC11 | `https://<endereço da VPS>/api/health` abre com cadeado e responde ok, e um envio de 8 MB passa pelo programa do endereço seguro | 13 |
| UC12 | Uma mudança pequena enviada ao `main` aparece na VPS sem ninguém entrar na máquina; com um teste quebrado, nada é publicado | 14 |
| UC13 | Pelo endereço da VPS, com a conta `Teste`: um passe emitido pela Vercel é aceito, listar compromissos funciona, uma foto de 8 MB sobe, o aviso de teste chega | 15 |
| UC14 | Depois da troca: celular e navegador funcionam sem entrar de novo; um hábito com lembrete para dali a 3 minutos avisa na hora; no dia seguinte o lembrete das 8h chegou uma vez só e as tarefas diárias zeraram | 16 |
| UC15 | Uso do núcleo e da memória durante uma semana, anotado neste arquivo | 17 |

## Missões

- [x] Missão 1: backend — extração: os quatro despertadores saem de `server.js` para um módulo próprio do relógio, com ligar e desligar, sem mudar horários nem o que cada um faz — verify: test (UC1)
- [x] Missão 2: backend — o relógio só liga quando a variável de ambiente manda; desligado por padrão, para um computador de desenvolvimento não mandar avisos de verdade — verify: test (UC2)
- [x] Missão 3: backend — rodada de minuto que ainda não terminou faz a seguinte ser pulada, e uma rodada com erro não derruba o servidor — verify: test (UC3)
- [x] Missão 4: backend — ao ligar, o servidor refaz a virada de tarefas e a avaliação de sequências que possa ter perdido enquanto estava desligado — verify: test (UC4)
- [x] Missão 5: backend — a rota de saúde passa a dizer se o relógio está ligado e quando rodou pela última vez — verify: test (UC5)
- [x] Missão 6: backend — desligamento ordenado: ao receber a ordem de parar, o servidor deixa de aceitar chamadas, espera a rodada em andamento e fecha a ligação com o banco — verify: test (UC6)
- [x] Missão 7: infra — primeiro acesso à VPS já contratada: gerar a chave SSH no computador do usuário, cadastrá-la pela API da Hostinger, entrar, desligar a entrada por senha, fechar as portas menos as do site e do acesso remoto, ligar as atualizações de segurança automáticas e conferir a hora — verify: test (UC7)
- [x] Missão 8: infra — confirmar se o nome da Hostinger (`srv2286044.hstgr.cloud`) aceita certificado https: instalar o programa do endereço seguro e pedir o certificado com renovação automática; se for recusado, parar, anotar aqui e seguir pela saída "domínio próprio" — verify: test (UC8)
- [x] Missão 9: infra — instalar o Node, criar um usuário sem poderes de administrador para o app e baixar o repositório na máquina — verify: test (UC9)
- [x] Missão 10: infra — criar na VPS o arquivo de variáveis com os mesmos valores do painel da Vercel, relógio desligado, leitura restrita ao usuário do app, e guardar uma cópia num cofre de senhas — verify: test (UC9)
- [x] Missão 11: infra — o usuário libera o IP da VPS no painel do Atlas; depois, ligar o servidor à mão uma vez para ver banco, FCM e avisos do navegador ativos — verify: test (UC9)
- [x] Missão 12: infra — registrar o servidor como serviço do sistema: liga com a máquina, volta sozinho se cair, e os registros ficam guardados com limite de tamanho — verify: test (UC10)
- [x] Missão 13: infra — ligar o endereço seguro ao servidor: o programa do endereço seguro repassa as chamadas para a porta do app e aceita envio de até 10 MB — verify: test (UC11)
- [x] Missão 14: infra — fluxo no GitHub que, a cada mudança do servidor no `main`, roda os testes, atualiza a VPS, reinicia o serviço e confere a saúde, voltando à versão anterior se a conferência falhar — verify: test (UC12)
- [x] Missão 15: infra — ensaio antes da troca: usar o servidor da VPS pelo endereço dele com a conta `Teste`, numa publicação de prévia da Vercel apontando para a VPS — verify: test (UC13)
- [x] Missão 16: repo — a troca: num envio só, `vercel.json` passa a repassar `/api/` para a VPS e perde os dois agendamentos; o relógio da VPS é ligado na mesma hora e o serviço de fora que chamava o lembrete de hábito é cancelado, se existir — verify: test (UC14)
- [x] Missão 17 (20/12/2026): infra — medir o uso do núcleo e da memória por uma semana com o relógio ligado e anotar aqui, para `whatsapp-na-vps` decidir se 1 núcleo basta — verify: test (UC15)
- [x] Missão 18 (20/12/2026): repo — limpeza depois de uma semana estável: apagar a pasta `api/`, tirar a instalação do servidor do `vercel.json`, tirar `CRON_SECRET` da lista de variáveis e reescrever a seção "Deploy e cron jobs" do README — verify: build

## Como saber que ficou pronto

1. Abrir `https://srv2286044.hstgr.cloud/api/health` (ou o domínio próprio, se a missão 8 tiver
   caído nessa saída) no navegador: aparece o cadeado, a resposta diz
   que está tudo bem, que o relógio está ligado e que a última rodada foi há menos de 2 minutos.
2. Usar o app por um dia no celular e no navegador: entrar, criar um compromisso, anexar uma
   foto. Nada mudou para quem usa, ninguém precisou entrar de novo nem instalar nada.
3. Criar um hábito com lembrete para dali a 3 minutos, com os avisos do navegador ligados: o
   aviso chega no minuto certo.
4. Reiniciar a máquina pelo painel da Hostinger: em cerca de 2 minutos o passo 1 volta a
   funcionar sem ninguém entrar na máquina.
5. Enviar uma mudança pequena do servidor para o `main`: em poucos minutos ela está no ar; o
   histórico do fluxo no GitHub mostra os testes rodando antes.
6. No dia seguinte: o painel da Vercel não lista mais agendamentos, o lembrete das 8h chegou uma
   vez só e as tarefas diárias amanheceram zeradas.

## Riscos

- **Chave copiada errada** (todo mundo deslogado, ou avisos mudos). Corte: UC13 confere, antes da
  troca, que um passe emitido pela Vercel é aceito pela VPS e que o aviso de teste chega.
- **Avisos em dobro enquanto os dois servidores existem.** Corte: o relógio da VPS fica desligado
  até a troca, e os agendamentos da Vercel saem no mesmo envio. Os registros de "já avisei" têm
  trava de unicidade (`backend/src/models/ReminderLog.js` e `HabitReminderLog.js`), que segura um
  eventual encontro. A troca é feita fora das janelas 23:50–00:20 e 07:50–08:10.
- **Servidor longe do banco, app mais lento que hoje.** Corte: no ensaio (missão 15), comparar o
  tempo de abrir o calendário com o de hoje; se piorar de forma visível, a troca não acontece e a
  decisão volta ao usuário (mudar a máquina de lugar na Hostinger, se o painel permitir, a
  confirmar; ou conviver com a diferença).
- **O nome da Hostinger não aceita certificado.** Corte: a missão 8 descobre isso antes de
  qualquer outra coisa depender do endereço; a saída é um domínio próprio (cerca de R$ 40 por ano
  num `.com.br`), apontado para o mesmo IP.
- **A chave SSH não entra, ou a API não cadastra chave em máquina já instalada.** Corte: a
  missão 7 é a primeira de infra justamente por isso; a saída é cadastrar a chave pelo painel da
  Hostinger, à mão.
- **O Atlas ou a rede da VPS bloqueiam a ligação com o banco.** Corte: a missão 11 descobre isso
  antes de qualquer pessoa depender da máquina.
- **A Vercel limita o tamanho ou o tempo das chamadas repassadas.** Corte: a foto de 8 MB do
  ensaio mostra. Se falhar, só o envio de arquivos passa a ir direto ao endereço da VPS; se o
  repasse inteiro se mostrar ruim, plano B com `VITE_API_URL`.
- **Uma máquina só: se ela parar, o app para, e ninguém é avisado.** Corte: volta sozinho
  (missão 12) e, na primeira semana, volta atrás em um envio, porque a pasta `api/` continua lá.
  Voltar atrás devolve o app ao estado de hoje, sem relógio de minuto. Não há alerta, por decisão
  do usuário: a queda é percebida quando os avisos param ou ao abrir a rota de saúde.
- **Cada publicação derruba chamadas por um instante.** Corte: desligamento ordenado (missão 6) e
  publicação só quando arquivos do servidor mudam.
- **Um núcleo só: tarefa pesada atrasa o relógio.** Corte: rodada não se sobrepõe (missão 3) e a
  medição da missão 17 mostra se é problema antes de a Evolution chegar.
- **Disco cheio de registros.** Corte: limite de tamanho definido na missão 12.
- **A chave de publicação vaza.** Corte: chave usada só para isso, de um usuário que só consegue
  atualizar e reiniciar o próprio serviço.
- **Servidor desligado por mais de um dia na virada.** Corte parcial: o boot refaz só "ontem"
  (missão 4); dias anteriores ficam sem avaliação de sequência. Aceito nesta tarefa; o recálculo
  de sequência é assunto de `habito-tarefa`.
- **O lembrete de hábito começa a chegar e incomoda.** Corte: avisar o casal antes da troca; o
  silenciar por pessoa já existe.

## Entrega para as próximas

Conferido com `costuras.md`:

- **"Relógio: roda dentro do servidor, na VPS, a cada minuto, e chama a rodada da fila."** Esta
  tarefa entrega o relógio e o ponto de encaixe; a rodada da fila (`queue`, em
  `services/notify/`) é de `fila-de-avisos`, que só precisa registrá-la.
- **"Dia e hora em horário de São Paulo."** Os despertadores continuam armados nesse fuso, como
  em `server.js` hoje.

Não estão em `costuras.md` e precisam entrar lá (nomes propostos):

- `services/clock.js` — ligar o relógio, desligar, e registrar uma função para rodar a cada
  minuto.
- `CLOCK_ENABLED` — a variável que liga o relógio. Ligada só na VPS.
- A rota de saúde com a situação do relógio: `fila-de-avisos` pode acrescentar ali o tamanho da
  fila.
- O endereço seguro da VPS (`srv2286044.hstgr.cloud`, ou o domínio próprio se a missão 8 mandar):
  `agenda-google` precisa dele para a autorização do Google, e é esse nome que aparece na tela do
  Google (se o Google aceita esse nome na autorização: a confirmar naquela tarefa);
  `whatsapp-na-vps` instala a Evolution na mesma máquina; `botoes-no-aviso` usa, no código nativo
  do Android, o endereço das telas somado a `/api`, que continua valendo.
- O fluxo de publicação com testes: toda tarefa de servidor passa a ser publicada por ele.
- Os números da missão 17: resposta para a dúvida do roadmap "se 1 núcleo basta quando a
  Evolution subir na mesma máquina".

## Fora do escopo

- Instalar a Evolution e ligar o WhatsApp (`whatsapp-na-vps`).
- A fila de avisos e qualquer mudança no texto, na hora ou no caminho dos avisos
  (`fila-de-avisos`, `avisos-essenciais`, `entrega-de-avisos`).
- Corrigir o "hoje" calculado em horário universal no lembrete de compromisso
  (`reminderService.js:49`), que é de `fila-de-avisos`.
- Tirar as telas da Vercel ou mudar o endereço que o app Android abre.
- Trocar de banco, mover o banco de região ou guardar dados na VPS.
- Segunda máquina, balanceamento ou ambiente de homologação.
- Alerta de "servidor fora do ar" (decisão do usuário: sem alerta).
- Contratar a máquina ou escolher a região: a VPS já existe.
- Restringir o Atlas a aceitar só a VPS e restringir quais sites podem chamar o servidor
  (`app.js:39` aceita qualquer um); segurança além da mínima.
- Recalcular sequências de dias anteriores a ontem.

### Medição e limpeza (20/12/2026, adiantadas a pedido do dono)

- Missão 17: a medição de `whatsapp-na-vps` (22 h, 268 amostras) cobre o servidor com o relógio ligado: carga média 0,02, máquina com 772 MB em média de 3,9 GB, atraso do relógio de 138 ms em média. Um núcleo basta.
- Missão 18: pasta `api/` apagada (funções da Vercel, já sem uso desde o repasse para a VPS), `vercel.json` instala só o frontend, `CRON_SECRET` saiu do `.env.example` e do README, seção "Deploy e cron jobs" reescrita. Só arquivos do repositório; nenhum dado do banco foi tocado.
