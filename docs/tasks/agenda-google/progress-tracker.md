# Tarefa: Agenda do Google recebe os compromissos do app

**Status**: Em andamento (missões 1 a 17 feitas; 18 e 19 esperam as credenciais do dono) · **Tipo**: Full-stack · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 3 · **Depende de**: calendario-enxuto, habito-tarefa (e, por meio delas, acoes-do-robo, acoes-restantes, fila-de-avisos, servidor-na-vps)

## Pesquisa e diferenças do código (19/12/2026)

O detalhe, com os links, está em [pesquisa.md](pesquisa.md). O que mudou no plano por causa dela e do código de hoje:

- **Escopos:** `openid email https://www.googleapis.com/auth/calendar.app.created`. O último é o menor que cria a agenda e escreve nela, e não enxerga as outras agendas da pessoa.
- **Endereço de retorno:** `https://app-casal-puce.vercel.app/api/google/callback` (a Vercel repassa `/api` para a VPS), e não o domínio da VPS. Se o Console recusar o domínio da Vercel, o corte é o da VPS.
- **Identificador:** o `_id` do compromisso (24 caracteres `0-9a-f`) já é um identificador válido no Google. Criar com identificador já usado (resposta perdida, ou recriar um apagado pelo desfazer) dá 409; o app cai em `update` com `status: confirmed`.
- **`WKST`, `BYSETPOS`, `BYMONTHDAY=-1` e `EXDATE;TZID`** não aparecem na documentação, mas são do RFC 5545, que ela diz seguir. O plano segue com eles; a missão 19 confere.
- **A data do compromisso é gravada à meia-noite universal** (comentário em `utils/recurrence.js`, `eventDayKey`), não ao meio-dia. Não muda nada: o dia é lido pelos dígitos universais.
- **`dayKey.js` já exporta `TIMEZONE`, `dayKeyFromDate` e `zonedDateTime`.** Não há o que estender.
- **Empurrão:** todas as ações de compromisso (criar, corrigir, apagar, pular dia, "só este dia", rotina, desfazer) já passam por `services/actions/announce.js` (`announceItemChanged`). O empurrão entra ali, uma vez, para `itemType: 'Event'`.
- **Conferência:** a rodada do minuto já compara tudo (é barato para um casal), então a "conferência completa de madrugada" da missão 14 não é necessária; o lote máximo por rodada continua.
- **Ligado só com as variáveis:** sem `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` e `GOOGLE_TOKEN_KEY`, a função fica desligada: a rodada não faz nada e o cartão diz "ainda não configurado".
- **Telas:** só o funcional (pedido do dono em 19/12/2026); o roteiro de "Aparência" fica para depois.

### Passo a passo para o dono criar as credenciais

1. Entrar em https://console.cloud.google.com com a conta Google do Victor. No topo, "Selecionar projeto" → "Novo projeto" → nome `AppCasal` → Criar. Deixar esse projeto selecionado.
2. Menu ☰ → "APIs e serviços" → "Biblioteca" → buscar "Google Calendar API" → Ativar.
3. Menu ☰ → "Google Auth Platform" (ou "APIs e serviços" → "Tela de permissão OAuth") → "Primeiros passos":
   - Nome do app: `AppCasal`; e-mail de suporte: o seu.
   - Público: **Externo**.
   - Contato: o seu e-mail. Aceitar e Criar.
4. Em "Branding" (Marca) → "Domínios autorizados" → adicionar `app-casal-puce.vercel.app` → Salvar.
5. Em "Público" (Audience): o status fica **Em teste**. Em "Usuários de teste" → "Adicionar usuários" → o e-mail Google do Victor e o da Clara → Salvar.
6. Em "Acesso a dados" (Data Access) → "Adicionar ou remover escopos" → marcar `openid`, `.../auth/userinfo.email` e, em "Adicionar escopos manualmente", colar `https://www.googleapis.com/auth/calendar.app.created` → Atualizar → Salvar.
7. Em "Clientes" → "Criar cliente":
   - Tipo: **Aplicativo da Web**; nome `AppCasal web`.
   - "URIs de redirecionamento autorizados" → adicionar exatamente `https://app-casal-puce.vercel.app/api/google/callback` (sem barra no fim).
   - "Origens JavaScript" fica vazio. Criar.
8. Copiar o "ID do cliente" e a "Chave secreta do cliente" (aparece só agora; dá para baixar o JSON). Não colar em nenhum arquivo do repositório.
9. Na VPS, no `.env` do servidor, pôr as quatro variáveis (lista abaixo) e reiniciar o servidor.
10. Modo teste: a conexão vence a cada 7 dias e o cartão pede "Reconectar". Para não vencer: em "Público" → "Publicar app". Ao conectar aparece "O Google não verificou este app" → "Avançado" → "Acessar AppCasal (não seguro)". Não precisa pedir verificação.

Variáveis da VPS:

- `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET`: do passo 8.
- `GOOGLE_REDIRECT_URI=https://app-casal-puce.vercel.app/api/google/callback`
- `GOOGLE_TOKEN_KEY`: chave de cifra dos tokens, 32 bytes em hexadecimal. Gerar na VPS com `openssl rand -hex 32`. Trocar essa chave obriga os dois a reconectarem.
- `GOOGLE_TEAMS` (opcional): espaços de casal que podem conectar, separados por vírgula; padrão `principal` (a conta de teste pública não gasta a cota).

## Problema

Hoje um compromisso marcado no AppCasal só existe dentro do AppCasal. Quem olha o Google Agenda no celular (o widget da tela inicial, o relógio, o carro) não vê nada do que foi marcado aqui, e teria de digitar tudo de novo lá. O app também não sabe o e-mail de ninguém (o login é por nome de usuário), então hoje não teria nem com quem compartilhar uma agenda.

## Como funciona hoje

Caso concreto: alguém marca "Psicólogo, toda quarta às 15h" pelo formulário do calendário.

1. O formulário monta o pedido com a data gravada ao meio-dia em horário universal, a hora como texto "15:00" e a regra "semanal" (`calendario-web/frontend/src/features/calendar/EventForm.jsx:71-82`, `calendario-web/frontend/src/features/calendar/calendarUtils.js:64-67`).
2. O servidor grava o compromisso (`calendario-web/backend/src/controllers/eventController.js:47-71`). O registro tem título, descrição, data, hora (texto "HH:MM"; vazio quer dizer "o dia todo"), regra de repetição, dias de lembrete e o espaço do casal (`calendario-web/backend/src/models/Event.js:32-61`). Não existe hora de fim, não existe fuso, não existe nenhum campo que aponte para o Google.
3. O par recebe um push "Novo evento" (`eventController.js:84-90`).
4. A repetição não é gravada dia a dia: toda vez que alguém abre o calendário, as datas são calculadas pela regra em `calendario-web/backend/src/utils/recurrence.js` (e pela cópia das telas, `calendario-web/frontend/src/lib/recurrence.js`). Três comportamentos dessa conta importam aqui:
   - semanal: as semanas são contadas a partir do domingo da primeira semana, e um dia marcado que cai antes da data inicial é pulado (`recurrence.js:61-82`, em especial as linhas 62, 69 e 73);
   - mensal no dia 31: nos meses curtos cai no último dia do mês (`recurrence.js:17-23`; há teste disso em `calendario-web/backend/tests/unit/utils/recurrence.test.js`, "monthly clampa dia 31");
   - anual em 29/02: nos anos comuns cai em 28/02 (`recurrence.js:25-27`).
   Compromissos antigos marcados só como "repete", sem regra, são tratados como anuais (`recurrence.js:31-35`).
5. Corrigir troca o registro inteiro, ou seja, a série toda, inclusive o passado (`eventController.js:104-120`). Apagar remove o registro de verdade (`eventController.js:142-148`). Nota de 17/12/2026: o convite saiu do app na Entrega 1, e o compromisso passou a ter `onlyFor` ("é só de fulano"; vazio quer dizer dos dois). Decisão do usuário: o compromisso só de uma pessoa vai só para a agenda dela, sem prefixo no título; o dos dois vai para as duas. O endereço do servidor para a autorização é `srv2286044.hstgr.cloud`.
6. Nada sai do app. No servidor, a única menção a Google é a chamada da IA Gemini (`calendario-web/backend/src/services/aiService.js:2`). O cadastro de pessoa não tem e-mail (`calendario-web/backend/src/models/User.js:6-13`); o login procura pelo nome (`calendario-web/backend/src/controllers/authController.js:61-80`); o índice antigo de e-mail foi derrubado (`calendario-web/backend/src/config/db.js:26-28`).

## Resultado

- Em Configurações aparece um cartão "Google Agenda". Cada pessoa do casal toca em "Conectar", entra com a própria conta Google no navegador e autoriza. O app cria, dentro da conta de cada um, uma agenda chamada "AppCasal", sem compartilhar com ninguém. O compromisso dos dois vai para as duas agendas; o que é só de uma pessoa vai só para a agenda dela. Se só um conectou, só a agenda dele recebe.
- A partir daí, tudo o que o app marca vai para essa agenda em até cerca de um minuto: criar, corrigir, apagar e pular uma semana. Vale para o que veio do formulário, do toque no calendário, do chat com o robô, do desfazer e da rotina conectada.
- Repetição vira repetição de verdade no Google (um compromisso que se repete, não cem compromissos soltos), nas mesmas datas que o app mostra.
- Se o Google estiver fora do ar, ou a internet da VPS cair, o envio fica esperando e é refeito sozinho, sem duplicar nada.
- Se a autorização de uma pessoa vencer ou for retirada, nada se perde: o app avisa só essa pessoa, o cartão dela mostra "Reconectar" e, depois de reconectar, tudo o que ficou esperando é enviado. A agenda do par continua recebendo normalmente.
- O Google é só espelho. O que alguém mudar direto no Google Agenda não volta para o app.

## Decisões já tomadas

- O app guarda os compromissos; o Google só recebe (ida). Nada é trazido de volta.
- Cada um conecta a própria conta Google e o app escreve nas duas agendas (decisão do usuário em 17/12/2026; antes, uma agenda "Casal" numa conta só, compartilhada).
- Correção de compromisso é pelo chat ou tocando nele no calendário; esta tarefa só espelha o resultado. Quando ela começar, corrigir e apagar já passam pelas ações `updateEvent` e `deleteEvent` (tarefa `acoes-restantes`), e as telas pedem a mudança parcial por `PATCH /api/events/:id` (tarefa `calendario-enxuto`), que muda só os campos pedidos. A troca do registro inteiro descrita em "Como funciona hoje" é o comportamento de antes dessas tarefas.
- Pular uma semana não quebra a sequência da rotina; no Google, aquela data some da série.
- A rotina conectada gera um compromisso só; é esse que vai ao Google (hábito e tarefa não vão).
- Todo cálculo de dia e hora usa o horário de São Paulo (regra de `costuras.md`).
- Segurança mínima: chaves fora do app, cada casal só mexe no que é seu.

## Restrições e notas

- **O Google não deixa fazer login dentro do app Android.** O app Android é uma janela de navegador embutida que carrega o site (`calendario-web/frontend/capacitor.config.json:5-8`), e o Google bloqueia o login dele nesse tipo de janela. Por isso a conexão é feita pela versão web, no navegador; no app Android o cartão mostra o estado e orienta a abrir no navegador. A confirmar na documentação.
- **Autorização que vence em 7 dias.** Enquanto o cadastro do app no Google estiver em modo "teste", a autorização dura uma semana. Para durar, o cadastro precisa ser publicado como "em produção"; para poucos usuários isso não exige análise do Google, só mostra uma tela de aviso "app não verificado" na hora de conectar. A confirmar na documentação.
- **Lembrete do Google é de cada pessoa.** Como cada um conecta a própria conta, o app cria os eventos sem lembrete nas duas agendas. A confirmar na documentação.
- **O app apaga compromisso de verdade** (`eventController.js:142`). Depois de apagado, o registro não existe mais para dizer qual era o evento no Google. Por isso o identificador do Google não fica no compromisso: fica num registro à parte, que sobrevive ao apagar.
- **Mesmo identificador nos dois lados.** O evento no Google usa como identificador o próprio identificador do compromisso no app. Assim, reenviar depois de uma resposta perdida nunca cria um segundo evento. Dois pontos a confirmar na documentação: se o formato do nosso identificador é aceito, e o que acontece ao recriar um identificador já apagado lá (importa para o "desfazer" de um apagar: o caminho certo deve ser reativar o evento, não criar outro).
- **Conferência em vez de gatilhos espalhados.** Na Entrega 3 um compromisso muda por muitos caminhos (rota, robô, desfazer, rotina). Em vez de pendurar um aviso ao Google em cada um, uma rodada no relógio compara o que o app tem com o que já foi enviado e manda a diferença. Qualquer caminho, inclusive um que ainda não existe, fica coberto. As ações de `services/actions/` só dão um "empurrão" para a rodada acontecer logo.
- **Semana começa no domingo.** O app conta "a cada 2 semanas" a partir do domingo (`recurrence.js:62`); o Google, por padrão, a partir da segunda. A regra enviada precisa dizer que a semana começa no domingo, senão as semanas alternadas caem diferentes.
- **A primeira data enviada tem de ser uma data que acontece.** O app aceita criar numa quarta um compromisso "toda segunda e sexta"; a primeira ocorrência real é a sexta (`recurrence.js:73`). O Google mostraria a quarta também. Envia-se como início a primeira ocorrência calculada pelo app.
- **O dia do compromisso é lido em horário universal**, como o resto do app faz (`recurrence.js:4-7`), porque a data é gravada ao meio-dia universal (`calendarUtils.js:64-67`). Só a hora ("15:00") é interpretada em São Paulo.
- **Sem biblioteca nova no servidor.** As chamadas ao Google usam o mesmo jeito simples que a chamada da IA já usa (`services/aiService.js:21-39`). A VPS tem um núcleo só; a biblioteca oficial do Google é pesada.
- **O primeiro envio é dosado.** Mandar centenas de compromissos de uma vez ocuparia o único núcleo e poderia bater no limite do Google; a rodada manda um lote pequeno por minuto.
- **Nada volta do Google.** Cada um é dono da própria agenda e consegue editar lá; essa edição não chega ao app e dura até o app reenviar aquele compromisso.
- **O nome do fuso não é exportado hoje.** `calendario-web/backend/src/utils/dayKey.js:1` define o fuso, mas a lista de exportação (linha 54) não o inclui, nem `dayKeyFromDate` (linha 37). `dayKeyFromDate` será exportada por `chat-inicio` ou `fila-de-avisos`; esta tarefa exporta o nome do fuso em vez de repetir o texto dele.

### Como a repetição do app vira repetição do Google

| Caso no app | O que o app faz | O que o Google faria sozinho | Decisão |
|---|---|---|---|
| Diário, mensal ou anual com intervalo | conta a partir da primeira data | igual | envia direto, com o intervalo |
| Semanal sem dias marcados | usa o dia da semana da primeira data (`recurrence.js:63-65`) | igual | envia esse dia da semana |
| Semanal com intervalo de 2 ou mais | semanas contadas a partir do domingo | semanas contadas a partir da segunda | envia dizendo que a semana começa no domingo (`WKST`); a confirmar na documentação |
| Semanal com primeira data fora dos dias marcados | pula até o primeiro dia marcado | mostraria a primeira data também | envia como início a primeira ocorrência real |
| Mensal no dia 31 | cai no último dia dos meses curtos | pula os meses sem dia 31 | envia como "último dia do mês" (`BYMONTHDAY=-1`), que dá as mesmas datas |
| Mensal no dia 29 ou 30 | em fevereiro cai no último dia | pula fevereiro | envia como "o último entre 28, 29 e 30" (`BYSETPOS`), se o Google aceitar; se não aceitar, regra mensal comum mais as datas de fevereiro dos próximos 5 anos como datas extras (`RDATE`). A confirmar na documentação |
| Anual em 29/02 | cai em 28/02 nos anos comuns | só aparece em ano bissexto | envia como "último dia de fevereiro, todo ano" |
| Termina numa data | a data final ainda conta (`recurrence.js:74`, `:92`) | o fim também conta | envia o fim como o último instante daquele dia em São Paulo |
| Termina após N vezes | conta a partir da primeira ocorrência real | igual | envia N, com o início já corrigido |
| Antigo "repete" sem regra | trata como anual (`recurrence.js:31-35`) | não se aplica | envia como anual |
| Data pulada (semana pulada da rotina ou "apagar só este dia") | a `Routine` guarda as semanas puladas e o compromisso guarda as datas em `Event.skippedDates` | não sabe | lê `Event.skippedDates` e envia cada data como exceção da série (`EXDATE`); a confirmar o formato na documentação |
| Feito em outro dia da mesma semana | conta para a sequência | não se aplica | o Google não muda; a data original continua lá |

### Hora de fim e fuso

- Com hora: início = dia do compromisso + hora, em São Paulo; fim = 1 hora depois (decisão do usuário, pergunta 2). Se passar da meia-noite, o fim cai no dia seguinte, sem problema.
- Sem hora: evento de dia inteiro, com fim no dia seguinte (no Google o fim de um dia inteiro é o dia seguinte, sem incluir). A confirmar na documentação.

## Perguntas em aberto

**Respostas do usuário na segunda rodada (17/12/2026).** Onde o texto deste plano disser outra coisa, vale o que está aqui.

- 1: (A) só o app avisa. 2: (A) sempre 1 hora. 3: (B) só o que ainda vem, mais as séries que valem. Já eram os valores do plano.
- 4: **(C) cada um conecta a própria conta Google e o app escreve nas duas agendas** (antes A). Já no plano: Missões 7 a 13, 16 e 19 reescritas para duas contas; a contagem continua 19. As seções acima também já foram reescritas para duas contas.
- 5: **o compromisso só de uma pessoa vai só para a agenda do dono**; o que é dos dois vai para as duas. Não há mais prefixo com o nome no título.

1. **O Google também avisa, ou só o app avisa?** O roadmap diz que o Google "serve de aviso", mas o app passou a mandar o aviso de 1 hora e de 15 minutos antes.
   - A. Lembretes do Google desligados (recomendado). Custo: nenhum. Sem aviso em dobro; o Google vira o lugar de ver. Se o push do app falhar, não há reserva.
   - B. Um lembrete do Google 30 minutos antes dos compromissos com hora. Custo: quase nenhum. Avisa em dobro com o app em todo compromisso.
   - C. Interruptor "o Google também avisa" em Configurações, desligado de fábrica. Custo: mais uma missão de tela e servidor.
   - Valor provisório: A. Lembrando que, em qualquer opção, o par decide os lembretes dele no próprio Google Agenda.
2. **Quanto dura um compromisso, já que o app não guarda a hora de fim?**
   - A. Sempre 1 hora (recomendado). Custo: nenhum.
   - B. Campo opcional "até" na edição simples, e o robô entende "das 15h às 16h30". Custo: 2 a 3 missões a mais, mexendo no calendário enxuto e no robô.
   - C. Duração por categoria (saúde 1h, trabalho 1h, aniversário o dia todo). Custo: 1 missão; a regra é arbitrária e alguém vai estranhar.
   - Valor provisório: A.
3. **O que vai para o Google dos compromissos que já existem?**
   - A. Tudo, inclusive o passado. Custo: primeiro envio mais longo; a agenda nasce cheia de coisa velha.
   - B. Só o que ainda vai acontecer, mais todas as séries que continuam valendo, como aniversários (recomendado). Custo: nenhum a mais.
   - C. Nada do que já existe; só o que for marcado depois de conectar. Custo: nenhum; os aniversários antigos ficam de fora, o que confunde.
   - Valor provisório: B.
4. **Quem "entra" no Google?** A decisão registrada é uma pessoa conectar a própria conta. Existe um caminho mais simples de manter, usado no app-familia.
   - A. Uma pessoa entra com a conta Google dela (decisão atual, recomendado manter). Custo: as missões 8, 9, 18 e parte da 16; a autorização pode ser retirada e pedir para reconectar; a agenda é daquela pessoa.
   - B. "Agenda do robô": o app usa uma conta de serviço, como a que já envia o push do Android (`calendario-web/backend/src/services/fcmService.js:14-18`). Ninguém entra, nada vence; um de vocês cria a agenda "Casal" à mão no Google, compartilha com o par e com o e-mail do robô, e cola o endereço dela no app. Custo: cerca de 3 missões a menos; uns 10 minutos de configuração manual.
   - C. Cada um conecta a própria conta e o app escreve nas duas agendas. Custo: mais que o dobro (dois envios, duas autorizações que vencem, dobro de falhas).
   - Valor provisório: A. A opção B é o corte previsto se a pesquisa da missão 1 mostrar que a A não se sustenta.
5. **O compromisso que é só de uma pessoa vai para a agenda "Casal" do Google?** Pergunta nova (17/12/2026).
   - A. Vai, com o nome da pessoa na frente do título ("Victor: Festa da mãe") (recomendado). Custo: nenhum.
   - B. Não vai; a agenda "Casal" fica só com o que é dos dois. Custo: nenhum; quem olha só o Google não vê os compromissos pessoais do par.
   - C. Vai para uma segunda agenda, uma por pessoa. Custo: 2 a 3 missões; três agendas para manter.
   - Valor provisório: A.

## Onde cada coisa mora

- **Regra de repetição do app**: reaproveitar `calendario-web/backend/src/utils/recurrence.js` (`normalizeRule`, `getNextOccurrence`, `getOccurrencesInRange`). Não é alterado.
- **Fuso e dia**: estender `calendario-web/backend/src/utils/dayKey.js`, exportando o nome do fuso (`dayKeyFromDate` já terá sido exportada por `chat-inicio` ou `fila-de-avisos`).
- **Traduzir um compromisso para o formato do Google** (hora, fim, dia inteiro, repetição, exceções): novo, `services/google/eventMapper`. Função pura, sem banco e sem rede; é onde mora o risco e onde ficam quase todos os testes.
- **Conexão e autorização** (endereço de consentimento, troca do código, renovação, detectar autorização retirada, guardar cifrado): novo, `services/google/auth`.
- **Falar com o Google** (criar agenda, criar, corrigir e apagar evento, sempre com a autorização da pessoa dona daquela agenda): novo, `services/google/calendarClient`, no estilo de `services/aiService.js`.
- **Conferência e fila de reenvio**: novo, `services/google/sync`.
- **Registro da conexão** (`GoogleLink`, um por pessoa: espaço do casal, pessoa, e-mail da conta, autorização cifrada, endereço da agenda, estado, última ida, último erro): novo modelo. O e-mail mora aqui, não em `User`. `GoogleEventLink` guarda, por compromisso e por pessoa, o identificador do evento naquela agenda.
- **Registro por compromisso enviado** (`GoogleEventLink`: compromisso, pessoa dona da agenda, identificador no Google, quando foi enviado e com que conteúdo, estado, tentativas, próxima tentativa, último erro): novo modelo. É a resposta para "onde guardar o identificador do Google" e é a própria fila de reenvio. Como há duas agendas, um compromisso dos dois tem dois registros, um por pessoa; o mesmo identificador serve nas duas agendas, porque cada agenda tem os seus.
- **Datas puladas**: reaproveitar a lista `Event.skippedDates`, do próprio compromisso (criada por `habito-tarefa` ou `calendario-enxuto`, a que rodar primeiro), só leitura. A `Routine` guarda as semanas puladas e não é lida aqui.
- **Relógio**: reaproveitar `services/clock.js` (tarefa `servidor-na-vps`, que tira os despertadores de `calendario-web/backend/src/server.js:21-51` e os deixa ligados só na VPS), registrando nele uma rodada própria que não se sobrepõe.
- **Empurrão para a rodada**: estender as ações de compromisso em `services/actions/` (`createEvent`, de `acoes-do-robo`; `updateEvent` e `deleteEvent`, de `acoes-restantes`; e as de "só este dia" e de pular semana) com uma chamada de uma linha.
- **Aviso "reconecte o Google"**: reaproveitar `services/notify/queue`; estender `services/notify/catalog` com um tipo novo (família G, grupo de som `sistema`).
- **Rotas** `/api/google/*` (estado, conectar, retorno do Google, desconectar, reenviar tudo; sempre da pessoa logada): novo `routes/googleRoutes.js` e `controllers/googleController.js`, registrados em `calendario-web/backend/src/app.js` junto das outras (linhas 54-83).
- **Tela**: estender `calendario-web/frontend/src/features/settings/SettingsPage.jsx` (onde hoje entram os cartões das linhas 78-80) com um cartão novo `GoogleCalendarCard.jsx`; chamadas em `calendario-web/frontend/src/services/api.js`.

## Plano de testes

| Caso | O que prova | Onde | Missão |
|---|---|---|---|
| UC1 | Compromisso com hora vira início em São Paulo e fim 1 hora depois, inclusive quando passa da meia-noite | jest, unitário de `eventMapper` | 2 |
| UC2 | Compromisso sem hora vira dia inteiro com fim no dia seguinte | jest, unitário | 2 |
| UC3 | Repetição simples (diária, semanal, mensal, anual, intervalo, termina em data, termina após N, antigo "repete") sai como a regra esperada | jest, unitário | 3 |
| UC4 | Mensal no dia 31 vira "último dia do mês" | jest, unitário | 4 |
| UC5 | Mensal no dia 29 e no dia 30 cobre fevereiro | jest, unitário | 4 |
| UC6 | Anual em 29/02 vira "último dia de fevereiro" | jest, unitário | 4 |
| UC7 | Semanal a cada 2 semanas com a primeira data fora dos dias marcados: início na primeira ocorrência real e semana começando no domingo | jest, unitário | 4 |
| UC8 | Para uma lista de regras, as datas que o app calcula em 3 anos são as mesmas que a regra enviada produz | jest, unitário, comparando `getOccurrencesInRange` com uma biblioteca de repetição instalada só para testes | 5 |
| UC9 | Semana pulada vira exceção daquela data, e só daquela | jest, unitário | 6 |
| UC10 | Compromisso de outro espaço de casal nunca entra na agenda deste; cada pessoa tem no máximo uma conexão, e um compromisso tem no máximo um registro por pessoa | jest, integração com banco em memória | 7 |
| UC11 | Autorização é guardada cifrada e o acesso é renovado sozinho quando vence | jest, integração, rede simulada | 8 |
| UC12 | Autorização retirada: o estado daquela pessoa vira "precisa reconectar", um aviso só entra na fila e só para ela, nenhum envio pendente se perde, e a agenda do par continua recebendo | jest, integração | 9 |
| UC13 | Criar agenda e criar/corrigir/apagar evento montam os pedidos certos, com a autorização da pessoa certa; nenhum pedido de compartilhar é feito | jest, unitário de `calendarClient`, rede simulada | 10 |
| UC14 | A conferência acha o novo, o alterado, o apagado e a semana pulada, e não reenvia o que não mudou; compromisso dos dois vai para as duas agendas e o de `onlyFor` só para a do dono; mudar "de quem é" apaga o evento da agenda de quem deixou de receber; com só um conectado, só a agenda dele recebe | jest, integração | 11 |
| UC15 | O recorte dos antigos: compromisso único já passado não vai; série que continua vai | jest, integração | 11 |
| UC16 | Google fora do ar: o envio fica pendente e a espera entre tentativas cresce | jest, integração | 12 |
| UC17 | Resposta perdida e nova tentativa não criam evento em dobro | jest, integração | 12 |
| UC18 | Apagar algo que o Google já não tem conta como apagado; duas correções seguidas viram um envio só, com o valor final | jest, integração | 12 |
| UC19 | Rotas: só quem está logado; o retorno do Google com marca inválida ou vencida é recusado | jest + supertest, no padrão de `tests/integration/controllers/eventTime.test.js` | 13 |
| UC20 | Duas rodadas nunca correm ao mesmo tempo; lote máximo por rodada é respeitado | jest, integração | 14 |
| UC21 | Criar, corrigir, apagar e desfazer pelo módulo de ações pedem uma rodada | jest, integração | 15 |
| UC22 | O texto de estado do cartão ("Conectado como…", "3 compromissos esperando o Google voltar", "Reconecte") | vitest, função pura | 17 |

## Missões

Missões de pesquisa e de infraestrutura não têm teste automático: nelas "verify: build" quer dizer "nada do que existe quebrou", e a conferência de verdade está em "Como saber que ficou pronto".

- [x] Missão 1: Pesquisa — confirmar na documentação do Google: permissões mínimas para criar agenda própria e escrever eventos; validade da autorização em modo teste e em produção; identificador de evento escolhido pelo app e o que acontece ao recriar um apagado; lembretes por pessoa; formato aceito de repetição, exceção e data extra (`WKST`, `BYSETPOS`, `EXDATE`, `RDATE`); bloqueio de login em janela embutida; limites de uso, agora com duas contas escrevendo. Registrar em `docs/tasks/agenda-google/pesquisa.md` e corrigir este plano — verify: build
- [x] Missão 2: Backend — tradutor: compromisso com hora (início em São Paulo, fim 1h depois) e compromisso de dia inteiro — verify: test (UC1, UC2)
- [x] Missão 3: Backend — tradutor: repetição simples, com intervalo, com fim em data, com fim após N vezes e o antigo "repete" — verify: test (UC3)
- [x] Missão 4: Backend — tradutor: os casos que não batem (dia 31, dias 29 e 30, 29/02, semanal com intervalo, primeira data fora dos dias marcados) — verify: test (UC4, UC5, UC6, UC7)
- [x] Missão 5: Backend — teste de comparação entre as datas do app e as da regra enviada, para uma lista de regras, em 3 anos — verify: test (UC8)
- [x] Missão 6: Backend — tradutor: cada data de `Event.skippedDates` (semana pulada da rotina ou "apagar só este dia") vira exceção da série — verify: test (UC9)
- [x] Missão 7: Backend — registros `GoogleLink` (um por pessoa: cada um conecta a própria conta) e `GoogleEventLink` (um por compromisso e por pessoa), com espaço do casal e chaves únicas — verify: test (UC10)
- [x] Missão 8: Backend — autorização por pessoa: montar o endereço de consentimento, trocar o código, guardar cifrado, renovar o acesso; a conta de um não dá acesso à do outro — verify: test (UC11)
- [x] Missão 9: Backend — autorização retirada ou vencida: estado "precisa reconectar" só daquela pessoa e um aviso pela fila só para ela; a agenda do par segue recebendo — verify: test (UC12)
- [x] Missão 10: Backend — cliente do Google: criar a agenda do app na conta de cada pessoa (sem compartilhar com ninguém), criar, corrigir e apagar evento — verify: test (UC13)
- [x] Missão 11: Backend — conferência por pessoa: o que mudou desde o último envio, com o recorte dos compromissos antigos; compromisso dos dois vai para as duas agendas, o de `onlyFor` só para a do dono, e mudar "de quem é" tira o evento da agenda de quem deixou de receber — verify: test (UC14, UC15)
- [x] Missão 12: Backend — envio com fila de reenvio por pessoa: espera crescente, sem duplicar, apagado que já não existe, correções seguidas; a falha numa conta não segura o envio para a outra — verify: test (UC16, UC17, UC18)
- [x] Missão 13: Backend — rotas `/api/google/*`, sempre da pessoa logada: estado (o dela e, só para ver, o do par), conectar, retorno do Google, desconectar, reenviar tudo — verify: test (UC19)
- [x] Missão 14: Backend — rodada no relógio de minuto, sem sobreposição e com lote máximo; uma conferência completa por dia, de madrugada — verify: test (UC20) (sem a conferência de madrugada: a rodada do minuto já compara tudo)
- [x] Missão 15: Backend — as ações de compromisso pedem uma rodada imediata — verify: test (UC21) (o empurrão fica em `actions/announce.js`, por onde todas passam)
- [x] Missão 16: Frontend — cartão "Google Agenda" em Configurações, um por pessoa: conectar (pelo navegador), estado, última ida, erro, reconectar, desconectar, reenviar tudo; mostra se o par já conectou a dele — verify: build (só o funcional; o roteiro de Aparência fica pendente)
- [x] Missão 17: Frontend — texto de estado do cartão como função pura — verify: test (UC22)
- [ ] Missão 18: Infra — cadastro do app no Google (tela de consentimento publicada, endereço de retorno no domínio da VPS), chaves e chave de cifra nas variáveis da VPS — verify: build (pendente: o dono segue o passo a passo do começo deste plano; o código já está pronto e desligado sem as variáveis)
- [ ] Missão 19: Verificação — nas duas contas Google reais, criar no app os casos estranhos da tabela, um compromisso dos dois e um só de uma pessoa, e conferir as datas e quem recebeu no Google Agenda ao longo de um ano; anotar o resultado em `docs/tasks/agenda-google/pesquisa.md` — verify: build (pendente: conferir também `BYSETPOS`, `WKST`, `BYMONTHDAY=-1`, `EXDATE;TZID`, recriar um apagado e o domínio da Vercel como domínio autorizado)

## Como saber que ficou pronto

1. Na versão web, em Configurações, tocar em "Conectar", entrar com o Google e voltar para o app com o cartão dizendo "Conectado como …". No Google Agenda dessa pessoa aparece a agenda "AppCasal". O par faz o mesmo na conta dele.
2. No chat, pedir "dentista quinta às 15h". Em até 2 minutos o dentista aparece na agenda "AppCasal" dos dois, quinta, das 15h às 16h, sem lembrete do Google. Pedir "festa da minha mãe sábado às 16h, só pra mim": aparece só na agenda de quem pediu. Pedir "muda o dentista para 16h": muda lá. Apagar: some de lá.
3. Criar "psicólogo toda quarta às 15h" e pular uma semana: no Google a série aparece toda quarta, menos naquela.
4. Criar um compromisso mensal no dia 31 e um aniversário em 29/02, e conferir no Google os meses curtos e um ano comum: as datas são as mesmas do calendário do app.
5. Na conta Google de um dos dois, retirar o acesso do app (a agenda do outro continua recebendo). Marcar um compromisso: o app avisa que precisa reconectar e o cartão mostra "Reconectar". Reconectar: o compromisso que ficou esperando aparece no Google, uma vez só.
6. Conferir que os compromissos antigos apareceram conforme a resposta da pergunta 3, e que nenhum aparece duas vezes.

## Riscos

- **A autorização vence toda semana** (cadastro em modo teste). Corte: publicar o cadastro; se não resolver, trocar para a "agenda do robô" (opção B da pergunta 4), que só substitui o módulo de autorização.
- **O Google não aceita a forma de escrever os dias 29 e 30.** Corte: regra mensal comum mais as datas de fevereiro como datas extras; último recurso, fevereiro fica sem o evento no Google e o app continua avisando.
- **O Google trata "a cada 2 semanas" diferente do app.** Corte: a missão 19 confere na conta real; se não bater, séries semanais com intervalo são enviadas como eventos soltos dos próximos 12 meses, renovados pela conferência diária.
- **Identificador igual ao do app é recusado ou não pode ser recriado.** Corte: deixar o Google gerar o identificador e marcar o evento com o identificador do app num campo privado, procurando por essa marca antes de criar (como faz o app-familia).
- **Primeiro envio pesado no único núcleo ou barrado por limite do Google.** Corte: lote menor por rodada; o primeiro envio pode levar alguns minutos.
- **Alguém edita direto no Google e estranha quando o app "desfaz".** Corte: na descrição de cada evento vai a linha "Marcado pelo AppCasal; para mudar, use o app".
- **Reconectar com outra conta Google.** A agenda antiga fica na conta antiga. Corte: o app cria uma agenda nova, reenvia tudo e o cartão avisa para apagar a antiga à mão.
- **A conta de teste pública do README conectar um Google e gastar a cota do projeto.** Corte: uma lista, nas variáveis da VPS, dos espaços de casal que podem conectar.
- **Duas contas dobram os envios e as falhas** (escolha do usuário, sabendo do custo). Corte: a fila é por pessoa, então uma conta com problema não atrasa a outra; o lote por rodada é dividido entre as duas.
- **Só um dos dois conecta.** Não é erro: a agenda dele recebe tudo o que é dele e dos dois; o cartão do outro continua oferecendo "Conectar".
- **`calendario-enxuto` ou `habito-tarefa` entregarem as datas puladas com outro nome ou formato** que não `Event.skippedDates`. Corte: o tradutor recebe a lista de datas puladas por uma função só, fácil de trocar.
- **"Mudar só este dia" e "este e os próximos" chegam como mais de um compromisso** (uma data pulada mais um compromisso avulso; ou uma série terminada mais uma nova, como também acontece ao mudar a regra de uma rotina). Corte: nenhum trabalho a mais, a conferência trata cada compromisso por si; o teste da conferência (UC14) ganha esses dois casos.

## Entrega para as próximas

Nenhuma tarefa deste roadmap depende desta. Ela deixa pronto, e propõe acrescentar a `costuras.md`:

- Registros `GoogleLink` e `GoogleEventLink`.
- Módulo `services/google/` (`auth`, `calendarClient`, `eventMapper`, `sync`).
- Rotas `/api/google/*`.
- Um tipo de aviso novo no `catalog`: "reconecte o Google" (família G, grupo `sistema`).
- O nome do fuso exportado por `utils/dayKey.js`.

Conferido com `costuras.md`: usa `Event.skippedDates`, `updateEvent`, `deleteEvent`, `PATCH /api/events/:id`, `services/actions/`, `services/clock.js`, `services/notify/queue` e `catalog` com os nomes de lá. `dayKeyFromDate` já tem dono em `costuras.md` (`chat-inicio` ou `fila-de-avisos`); aqui só falta exportar o nome do fuso.

## Aparência

Segue a ordem de [visual.md](../../roadmaps/app-ativo/visual.md): capturas "antes", protótipo, construção, movimento, acabamento e revisão final. Skills além do padrão nesta tarefa: só as do padrão. A tarefa só fica pronta com as capturas "depois" e sem achado que bloqueie.

## Fora do escopo

- Trazer para o app o que for criado ou editado no Google (decisão do roadmap).
- Mover no Google uma única ocorrência para outro dia ("mudou para quinta só nesta semana").
- Convidados, anexos, cor e categoria do compromisso no Google.
- Campo de hora de fim no app (só se a pergunta 2 for respondida com B).
- Conectar pelo app Android sem passar pelo navegador.
- Outros calendários (Outlook, iCloud) e mais de uma agenda por casal.
- Hábitos e tarefas no Google.
