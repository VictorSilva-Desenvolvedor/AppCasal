# Tarefa: WhatsApp do robô ligado na VPS

**Status**: Em execução — Missões 1 a 13 e 15 a 17 feitas em 19/12/2026; 14, 18 e 19 esperam a instalação na VPS e o pareamento · **Tipo**: Infra · **Criada**: 2026-12-17 · **Roadmap**: app-ativo · **Entrega**: 3 · **Depende de**: servidor-na-vps (e também fila-de-avisos e avisos-essenciais, para o aviso "robô sem sinal"; essa dependência não está no roadmap)

Palavras usadas neste plano:

- **Evolution**: um programa que fica ligado na VPS fazendo o papel de um "WhatsApp Web" do número do usuário. Ele recebe tudo o que chega nesse número e avisa o servidor do app.
- **Parear**: ligar o número ao programa, do mesmo jeito que se liga o WhatsApp Web (lendo um QR code ou digitando um código no celular).
- **Aviso da Evolution**: a chamada que a Evolution faz ao servidor do app cada vez que algo acontece no número (no jargão, "webhook").
- **Sinal**: a prova de que a Evolution continua recebendo coisas do WhatsApp. É diferente de "conectado", como se explica abaixo.
- **Modo "só app"**: o robô para de ler e de escrever no grupo; tudo continua funcionando pelo app.

## Problema

Hoje o app não tem nenhuma ligação com o WhatsApp. O casal conversa num grupo, mas nada do que é escrito lá chega ao app, e o app não consegue escrever lá. Já existiu um envio de lembretes por WhatsApp, que foi retirado quando o servidor foi para a Vercel, porque lá o programa não ficava ligado. Sobraram só restos no código, e um deles atrapalha quem for construir de novo.

## Como funciona hoje

Caso concreto: o Victor escreve no grupo do casal "dentista quinta 15h".

1. Nada acontece. O servidor não tem nenhuma rota de WhatsApp nem de robô: a lista de rotas (`calendario-web/backend/src/app.js:54-83`) não tem nada em `/api/whatsapp` nem em `/api/bot`.
2. O envio antigo de lembretes por WhatsApp foi apagado no commit `1e616da` ("migra o deploy para Vercel"): saíram `services/whatsappService.js`, a rota `/api/whatsapp/status`, o cartão de Configurações com o QR code e o campo de número no perfil. O motivo está na mensagem do commit: o programa precisava ficar ligado e guardar a sessão em disco, o que a Vercel não permite.
3. O que sobrou no código:
   - o campo `whatsappNumber` no cadastro da pessoa (`calendario-web/backend/src/models/User.js:9`) e a rota que o grava (`calendario-web/backend/src/controllers/userController.js:18-34`). Nenhuma tela preenche esse campo hoje, e a rota tem um defeito: se for chamada sem o número, ela apaga o número guardado (linha 30);
   - um atalho de teste que troca qualquer arquivo chamado `whatsappService` por um simulado (`calendario-web/backend/jest.config.js:7-11` e `calendario-web/backend/tests/mocks/whatsappService.js`). Se o módulo novo tiver esse nome, os testes passam sem testar nada;
   - a escolha de canal "whatsapp, push ou os dois" nas preferências (`calendario-web/backend/src/models/Settings.js:14`), que nenhum envio lê (a tarefa `ajustes-de-avisos` aposenta);
   - linhas de "ignorar a sessão do WhatsApp" em `calendario-web/backend/.gitignore:4-6` e `calendario-web/backend/nodemon.json:2`.
4. O servidor ainda roda na Vercel; depois de `servidor-na-vps` ele roda na VPS como um serviço do Ubuntu, com endereço público estável e o relógio de minuto em `services/clock.js`. É nessa máquina (Hostinger KVM 1: 1 núcleo, 4 GB) que a Evolution entra.

## Resultado

- A Evolution roda na mesma VPS do servidor, com banco e memória rápida próprios, sem endereço público: só o servidor do app consegue falar com ela.
- O endereço público do servidor é `srv2286044.hstgr.cloud` (decisão do usuário em 17/12/2026), ou o domínio próprio, se `servidor-na-vps` tiver caído nessa saída. O silêncio padrão dos avisos vai das 22h às 4h30: os avisos "robô sem sinal" e "robô voltou" não são de hora marcada e esperam o fim do silêncio.
- Em Configurações há um cartão "WhatsApp do robô". Por ele o dono do número pareia (QR code ou código de 8 letras), cadastra o grupo do casal e vê o estado: conectado, sem sinal, desconectado, "só app".
- O grupo é escolhido numa lista dos grupos do número (decisão do usuário em 17/12/2026). Depois o app mostra os participantes daquele grupo, e o dono toca em quem é ele e quem é o par. Assim ninguém digita número, e o robô guarda o identificador que o WhatsApp usa de verdade para cada pessoa.
- A Evolution enxerga todas as conversas do número, mas o servidor do app descarta, na porta de entrada, tudo o que não é do grupo cadastrado, antes de gravar ou registrar qualquer coisa.
- O servidor confere o sinal a cada minuto. Se a Evolution disser "conectado" mas ficar sem entregar nada, ele reinicia a ligação sozinho e anota.
- Quando o robô fica sem sinal, o app mostra uma faixa na tela inicial e manda um aviso; quando volta, diz por quanto tempo ficou fora.
- Se o número cair de vez (aparelho desconectado, restrição do WhatsApp), o app entra em modo "só app" sozinho e avisa. O modo também pode ser ligado à mão.
- O robô ainda não lê nem responde mensagens: isso é `robo-no-grupo`. Esta tarefa entrega a ligação, o filtro, o sinal e uma mensagem de confirmação no grupo.

## Decisões já tomadas

- O robô lê um grupo dedicado do casal, não a conversa privada.
- Usa o número do próprio usuário. Risco aceito por ele: uma restrição do WhatsApp cairia no número pessoal.
- Toda linha do robô leva um prefixo visível.
- Existe um modo "só app" se o número cair.
- A Evolution roda na mesma VPS do servidor, a partir da terceira entrega.
- O dono do número recebe os avisos por push do app, porque o WhatsApp não toca para as próprias mensagens.
- Lição do app-familia: a Evolution às vezes diz "conectado" e para de entregar; o app precisa mostrar quando o robô está sem sinal.
- Nenhum aviso sai direto: o aviso "sem sinal" passa pela fila. Tudo novo carrega `team`.
- Só o casal do usuário usa.

## Restrições e notas

- **"Conectado" não quer dizer "funcionando".** O app-familia registrou isso (`supabase/migrations/20261108000009_diagnostico_robo.sql`, no material de referência): a Evolution respondia "conectado" e tinha parado de entregar. Por isso há duas medidas separadas: o estado que ela informa, e a hora do último aviso que ela mandou, de qualquer conversa. Estado "conectado" com mais de 30 minutos sem nenhum aviso, entre 7h e 22h, vira "sem sinal" e dispara um reinício, no máximo um a cada 30 minutos. De madrugada o silêncio é normal e não conta.
- **A versão da Evolution fica fixa.** O arquivo de instalação do app-familia (`vps/familia/docker-compose.yml`, no material de referência) anota que uma versão anterior tinha exatamente o defeito de "conectado sem entregar", corrigido na 2.3.8. Atualização só de propósito, nunca automática. Nota da pesquisa de 17/12/2026 (`docs/tasks/resumo-no-grupo/pesquisa.md`): a partir da 2.4.0 a Evolution exige ativação de licença num servidor de fora; ficar na 2.3.8.
- **A Evolution vê todas as conversas do número pessoal.** Três travas: (1) ela é configurada para não guardar mensagens, contatos nem conversas, só a sessão; (2) o registro dela fica só em erros e alertas, porque os níveis mais detalhados imprimem o texto das mensagens; (3) a primeira coisa que a rota do servidor faz é olhar de que conversa veio o aviso e descartar o que não é do grupo, sem gravar e sem registrar. Os nomes exatos das configurações ficam a confirmar na documentação. **Decidido pelo usuário em 18/12/2026:** a enquete de tarefas de `resumo-no-grupo` só funciona se a Evolution guardar as mensagens no banco dela (`DATABASE_SAVE_DATA_NEW_MESSAGE=true`), então a trava (1) muda para **guardar por no máximo 24 horas**: uma limpeza automática apaga do banco da Evolution toda mensagem com mais de 24 horas, e a enquete é nova a cada dia. **A confirmar na Missão 1:** se a Evolution deixa guardar só as mensagens do grupo; se não deixar, as conversas privadas do número também ficam gravadas na VPS por até 24 horas, e isso precisa ser dito ao usuário antes da Missão 13.
- **A rota que recebe os avisos nasce aqui, não em `robo-no-grupo`.** `costuras.md` dá `POST /api/bot/whatsapp` a `robo-no-grupo`, mas o sinal depende dela: é contando os avisos que chegam que se sabe se a Evolution está viva. Esta tarefa cria a rota com a porta (segredo, filtro, sinal, estado da ligação); `robo-no-grupo` liga nela o tratamento das mensagens do grupo.
- **A rota não passa pelo login do app** (`calendario-web/backend/src/middleware/auth.js`), porque quem chama é a Evolution. Ela exige um segredo próprio, no mesmo espírito do que os agendamentos da Vercel usam (`api/_lib/cronAuth.js:5-17`), e o programa do endereço seguro bloqueia esse caminho para quem vem de fora. Se a Evolution aceita cabeçalho com segredo nos avisos: a confirmar na documentação; se não aceitar, o segredo vai no endereço.
- **O número pessoal gera muito aviso.** Cada mensagem de cada conversa e grupo do usuário vira uma chamada ao servidor, numa máquina de um núcleo. A rota precisa descartar o que não interessa em microssegundos, sem tocar no banco, e a hora do último sinal é gravada no máximo uma vez a cada 5 minutos (como no app-familia, `n8n/src/filtrar-evento.js`). A Evolution é configurada para avisar só os tipos necessários (mensagem nova, alterada e apagada, estado da ligação, QR code).
- **Um núcleo só.** O servidor do app roda como serviço do Ubuntu; a Evolution, o banco e a memória rápida dela rodam em contêineres com teto de processador e de memória (o app-familia usa meio núcleo e 768 MB para a Evolution, e bem menos para os outros dois). O servidor do app tem prioridade. A medição da missão 17 de `servidor-na-vps` é o ponto de partida; esta tarefa mede de novo depois de 48 horas com a Evolution ligada.
- **Não baixar o histórico.** Ao parear, a Evolution pode puxar o histórico de conversas do número, o que consome o núcleo por minutos e traz mensagens antigas. A opção de histórico completo fica desligada. A confirmar na documentação.
- **O celular precisa continuar tocando.** Um aparelho conectado que se declara "online" pode fazer o WhatsApp parar de notificar o celular. As opções "sempre online", "marcar como lido" e "ver status" ficam desligadas. A confirmar na documentação e conferir no aparelho logo depois de parear.
- **No celular não dá para ler um QR code que está na própria tela.** Por isso o cartão mostra também o código de 8 letras, que se digita em "Conectar com número de telefone" no WhatsApp.
- **Identificar pessoa pelo número é frágil.** Num grupo, o WhatsApp pode entregar quem escreveu como um identificador anônimo em vez do número (o app-familia guarda esse identificador à parte, `supabase/migrations/20261107000002_robo_whatsapp.sql:231-240`), e números brasileiros antigos aparecem sem o nono dígito. Por isso, no cadastro por lista (decisão do usuário), quem é quem **não** sai do número: o app busca os participantes do grupo escolhido e o dono toca em quem é ele e quem é o par; grava-se o identificador que a Evolution devolve para cada um, nas duas formas quando houver (número e identificador anônimo). Na primeira mensagem de cada um no grupo, a rota confere se o autor bate com o gravado e anota a forma que faltava. O `whatsappNumber` é preenchido de carona quando o número vier legível.
- **A conta de teste é pública.** O README publica usuário e senha da conta `Teste`. As rotas de WhatsApp precisam responder só para o espaço do casal dono do número (definido nas variáveis da VPS); para qualquer outro, é como se não existissem. Sem isso, um visitante veria o QR code de pareamento.
- **O robô só escreve no grupo cadastrado.** A função de envio recusa qualquer outro destino, sempre. É a trava que impede o número pessoal de mandar mensagem automática a outra pessoa por engano.
- **Tirar o atalho de teste antigo** (`jest.config.js:7-11`) antes de criar o módulo novo, e não chamar nenhum arquivo de `whatsappService`.
- **Como a Evolution alcança o servidor.** O servidor roda fora dos contêineres. O endereço interno que a Evolution usa para chamá-lo, e a liberação disso no bloqueio de portas da máquina, dependem de como `servidor-na-vps` deixou a VPS; a missão 2 resolve.
- **A sessão mora num volume da VPS.** Sem ele, todo reinício pede novo pareamento. Não precisa de cópia de segurança: se for perdido, pareia-se de novo e nada do app se perde.
- **Aparelho conectado expira.** Se o celular do dono ficar muitos dias sem abrir o WhatsApp, os aparelhos conectados são desligados. O app trata como "desconectado: pareie de novo".
- **Verificação "build" no backend**: não há etapa de build; "verify: build" é o `npm test` inteiro passando em `calendario-web/backend`.

## Perguntas em aberto

**Respostas do usuário na segunda rodada (17/12/2026).** Onde o texto deste plano disser outra coisa, vale o que está aqui.

- 1: **(B) o grupo é escolhido numa lista** (antes A, código no grupo). Ajuste do assistente: quem é quem **não** sai do número de telefone, porque num grupo o WhatsApp pode entregar um identificador anônimo no lugar do número (ver "Restrições e notas"); o dono toca em quem é quem na lista de participantes do grupo escolhido. Já no plano: Missões 11 e 15 e UC10.
- 2: (A) "robô sem sinal" sem som, mais a faixa na tela inicial. Já era o valor do plano.
- 3: **(C) manter um núcleo e aceitar o atraso** (antes A, subir de plano). A medição de 48 horas continua, só para registrar o tamanho do atraso.

1. **Como o grupo do casal é cadastrado?**
   - A. Código no grupo (recomendado): o app mostra um código para cada um, cada um manda o seu no grupo, e o robô aprende o grupo e quem é quem. Custo: 1 missão; durante os 10 minutos do cadastro o robô confere o texto das mensagens que chegam só para achar o código, sem guardar nada.
   - B. Escolher numa lista: o app mostra os grupos do número e o usuário toca no certo. Custo: 1 missão; listar todos os grupos de um número pessoal é uma consulta pesada para um núcleo só, e não resolve quem é o par (ele teria de ser identificado pelo número).
   - C. Colar o identificador do grupo à mão. Custo: quase nenhum de código; exige achar um identificador técnico, o que não é tarefa para quem não programa.
   - Valor provisório: A.
2. **O aviso "robô sem sinal" faz som?** Pela regra do roadmap, avisos de uso do sistema chegam em silêncio; mas sem sinal o que se escreve no grupo se perde.
   - A. Em silêncio, grupo `sistema`, mais a faixa na tela inicial (recomendado). Custo: nenhum; quem não abrir o app pode demorar a notar.
   - B. Com som, grupo `atencao`, uma vez por queda. Custo: nenhum de código; um toque a mais em dia de internet ruim.
   - C. Só a faixa na tela inicial, sem aviso. Custo: menos uma missão; a queda só é vista ao abrir o app.
   - Valor provisório: A. Cada pessoa pode mudar depois em Configurações (`ajustes-de-avisos`).
3. **Se um núcleo não bastar com a Evolution ligada, o que se faz?**
   - A. Subir a VPS para o plano de 2 núcleos (recomendado). Custo: mensalidade maior; nenhuma mudança de código.
   - B. Pôr a Evolution numa segunda VPS pequena. Custo: duas máquinas para cuidar e um endereço protegido entre elas.
   - C. Manter um núcleo e aceitar avisos com alguns minutos de atraso nos picos. Custo: zero em dinheiro; fere a precisão de minuto que as notificações pedem.
   - Valor provisório: A, só se a medição de 48 horas mostrar atraso no relógio.

4. **A Evolution pode guardar as mensagens? (nova, 19/12/2026, para antes de `resumo-no-grupo`)** A pesquisa confirmou que ela não deixa guardar só o grupo: ligar a gravação (que a enquete precisa) grava também as conversas privadas do número, na VPS.
   - A. Guardar tudo por no máximo 24 horas, com a limpeza de hora em hora (`limpar-mensagens.sh`). Custo: conversas privadas ficam até 24 h no banco da VPS (só a VPS acessa).
   - B. Não guardar e trocar a enquete pela reação com ✅ (uma mensagem por tarefa). Custo: mais mensagens no grupo.
   - C. Não guardar e deixar as tarefas no grupo só como texto. Custo: perde "votar marca feita".
   - Recomendação: B. Valor atual da instalação: nada guardado.

## Onde cada coisa mora

- **Instalação da Evolution e do banco** — `deploy/evolution/` (pedido do usuário; o plano propunha `infra/whatsapp/`): `docker-compose.yml`, `.env.example`, `instalar.sh` (gera as senhas na própria VPS), `conferir.sh`, `limpar-mensagens.sh` e `ROTEIRO.md`. **Sem memória rápida (Redis):** ver "Como ficou".
- **Falar com a Evolution** (estado, pedir QR e código, reiniciar, listar os grupos do número, listar os participantes de um grupo, enviar texto ao grupo) — novo, `services/whatsapp/evolutionClient`, no jeito simples de chamada que `calendario-web/backend/src/services/aiService.js:21-39` já usa, sem biblioteca nova.
- **Filtro da porta** (recebe um aviso da Evolution e diz: descartar, estado da ligação, QR code, sinal ou "é do grupo") — novo, `services/whatsapp/filter`. Função pura, sem banco; `robo-no-grupo` a estende.
- **Sinal e reinício** — novo, `services/whatsapp/health`, registrado no relógio que já existe (`services/clock.js`, de `servidor-na-vps`).
- **Enviar ao grupo com as travas** (só o grupo cadastrado, prefixo visível, marca invisível, guardar o identificador do que foi enviado) — novo, `services/whatsapp/sendToGroup`. `robo-no-grupo` e `resumo-no-grupo` só usam esta função.
- **Registro da ligação** — novo modelo `WhatsappLink`, um por espaço do casal: dono do número, grupo cadastrado, quem é cada participante, estado, desde quando, último sinal, último reinício, modo "só app" (automático ou forçado).
- **Registro de quedas, voltas e reinícios** — novo modelo `WhatsappLog`, curto, apagado sozinho depois de 90 dias.
- **Rota dos avisos da Evolution** — nova, `POST /api/bot/whatsapp` (nome de `costuras.md`), registrada em `app.js` fora do login.
- **Rotas do cartão** — novas, `/api/whatsapp/*` (estado, parear, reiniciar, listar grupos, escolher o grupo, listar participantes, gravar quem é quem, modo "só app"), atrás do login e restritas ao espaço dono.
- **Aviso "sem sinal" e "voltou"** — reaproveitar `schedule` de `services/notify/queue`; estender `services/notify/catalog` com dois tipos (propostos: `G.robo-sem-sinal` e `G.robo-voltou`, grupo `sistema`).
- **Número de cada pessoa** — reaproveitar `User.whatsappNumber` (`models/User.js:9`); corrigir em `userController.js:30` o apagar por engano.
- **Saúde do servidor** — estender `GET /api/health` (já estendida por `servidor-na-vps`) com o estado do WhatsApp, para o vigia de fora enxergar.
- **Cartão em Configurações** — estender `calendario-web/frontend/src/features/settings/SettingsPage.jsx` com um cartão novo (`WhatsappCard.jsx`); chamadas em `calendario-web/frontend/src/services/api.js`.
- **Faixa "robô sem sinal"** — estender a tela inicial nova, `calendario-web/frontend/src/features/inicio/` (de `chat-inicio`).
- **Limpeza** — apagar `tests/mocks/whatsappService.js` e o atalho em `jest.config.js`.

## Plano de testes

Todos com jest em `calendario-web/backend`, banco em memória (`tests/helpers/db.js`) e a Evolution trocada por respostas de mentira. Nenhum teste fala com o WhatsApp.

| Caso | O que prova | Onde | Missão |
|---|---|---|---|
| UC0 | Tudo o que já existe continua passando depois de tirar o atalho de teste antigo | `npm test` inteiro | 3 |
| UC1 | Aviso de outra conversa, de outro grupo ou de tipo desconhecido é descartado sem gravar nada | unitário de `filter` | 5 |
| UC2 | Aviso de estado da ligação e de QR code é reconhecido, com o tipo escrito das duas formas que a Evolution usa | unitário de `filter` | 5 |
| UC3 | Qualquer aviso de mensagem conta como sinal, mas a hora do sinal é gravada no máximo a cada 5 minutos | integração da rota | 7 |
| UC4 | A rota recusa chamada sem o segredo e nunca grava corpo de mensagem | integração da rota, com supertest | 7 |
| UC5 | O envio recusa qualquer destino que não seja o grupo cadastrado, e todo texto sai com prefixo e marca | unitário de `sendToGroup` | 6 |
| UC6 | "Conectado" sem sinal há mais de 30 minutos, de dia, vira "sem sinal" e pede reinício; de madrugada não; nunca mais de um reinício a cada 30 minutos | integração de `health` | 8 |
| UC7 | Queda de segundos não entra no registro; queda de 2 minutos ou mais entra, com a hora em que caiu e voltou | integração de `health` | 8 |
| UC8 | Fora por mais de 10 minutos: um aviso só entra na fila para cada pessoa; ao voltar, um aviso de volta | integração | 10 |
| UC9 | Desconectado de vez (ou forçado à mão) liga o modo "só app"; voltar o sinal desliga o automático e não desliga o forçado | integração | 9 |
| UC10 | Cadastro por lista: a busca devolve os grupos do número sem guardar a lista; escolher um grava o grupo; a lista de participantes vem do grupo escolhido; marcar quem é quem grava o identificador de cada pessoa; a mesma pessoa não pode ser os dois; só o espaço dono do número consulta | integração, com a Evolution de mentira | 11 |
| UC11 | A conta de outro espaço de casal (a `Teste`, por exemplo) não vê estado, QR code nem consegue parear | integração das rotas | 12 |
| UC12 | Gravar o perfil sem mandar o número não apaga o número guardado | integração, ao lado dos testes de rota existentes | 4 |
| UC13 | O texto do cartão para cada estado ("Conectado desde…", "Sem sinal há 40 min", "Só app") | vitest, função pura | 17 |

Conferências feitas à mão na máquina (a missão só fecha com o resultado anotado neste arquivo): UC14, a Evolution não responde a quem vem de fora da VPS e o caminho da rota está bloqueado no endereço público (missão 14); UC15, uso do núcleo e da memória em 48 horas e atraso das rodadas do relógio (missão 18); UC16, depois de parear, o celular continua tocando para mensagens comuns (missão 19).

## Como ficou (19/12/2026)

Pesquisa em [pesquisa.md](pesquisa.md), com os links. O que mudou no plano por causa dela:

- **Versão `v2.3.8`, fixa.** A `latest` da imagem já é a linha 2.4 (licença num servidor de fora; a rc3 recusa chamar endereço interno).
- **Sem Redis.** Defeito aberto em toda a linha 2.3 (nº 2110): com o Redis ligado, mensagens novas são descartadas como "repetidas". A Evolution usa a memória do próprio processo (`CACHE_LOCAL_ENABLED=true`). Sobra memória.
- **Segredo no cabeçalho, não no endereço.** A Evolution manda os `headers` configurados na ligação em todo aviso; usamos `x-appcasal-secret`. O aviso global não manda cabeçalho e fica desligado. O corpo do aviso traz a chave da API: a rota nunca o grava nem registra.
- **Não existe "guardar só o grupo".** `DATABASE_SAVE_DATA_NEW_MESSAGE` vale para todas as conversas. A instalação sai com ele **desligado** (nada de mensagem guardada) e a limpeza de 24 h pronta e desligada. Ligar é decisão do usuário antes de `resumo-no-grupo` (pergunta 4 abaixo).
- **Opções da ligação conferidas no código:** `alwaysOnline`, `readMessages`, `readStatus`, `syncFullHistory` e `groupsIgnore` todas `false`. O servidor aplica as opções e o aviso ao parear (`ensureInstance`), então a Missão 14 não precisa criar a ligação à mão.
- **Aparelhos:** o WhatsApp aceita até 4 aparelhos conectados; o Hermes ocupa um. O celular precisa abrir o WhatsApp a cada 14 dias.

**Missão 2 (endereço interno):** lido em `docs/tasks/servidor-na-vps/`: o serviço `appcasal` escuta na porta 3000 em todas as interfaces, o ufw só abre 22, 80 e 443, e o Caddy repassa `srv2286044.hstgr.cloud` para `127.0.0.1:3000`. Decisão: os contêineres ficam numa rede de endereços fixos (`appcasal-wa`, `172.31.240.0/24`, interface `br-appcasal-wa`); a Evolution chama `http://172.31.240.1:3000/api/bot/whatsapp` (o portão dessa rede); o ufw libera a 3000 só nessa interface e faixa; a Evolution escuta só em `127.0.0.1:8080`; o Caddy responde 404 a `/api/bot/whatsapp` para quem vem de fora. Tudo isso o `instalar.sh` faz.

**Cabe na VPS?** Sim. A VPS tem 3,9 GB e usa ~430 MB. Tetos: Evolution 768 MB e meio núcleo, Postgres 256 MB e um quarto de núcleo. Mesmo no teto, sobram ~2,4 GB. O ponto apertado é o núcleo único; a Missão 18 mede.

| Missão | O que ficou |
|---|---|
| 1 | `pesquisa.md` |
| 2 | Acima |
| 3 | Atalho `whatsappService` e o simulado antigo apagados; suíte inteira passando (UC0) |
| 4 | `WhatsappLink`, `WhatsappLog` (apagado em 90 dias); `PUT /api/users/me` sem o número não apaga (UC12) |
| 5 | `services/whatsapp/filter.js` (UC1, UC2) |
| 6 | `config.js`, `evolutionClient.js` (transporte trocável; `tests/helpers/fakeEvolution.js`), `sendToGroup.js` com trava de destino, prefixo `🤖 `, marca `U+2063` e os últimos 50 identificadores (UC5) |
| 7 | `POST /api/bot/whatsapp` montada antes do leitor geral de JSON, com leitor e erro próprios (nada do corpo vai para o registro); `inbox.js` e `state.js` (UC3, UC4). `inbox.onGroupMessage(fn)` é onde `robo-no-grupo` liga o tratamento |
| 8 | `health.runSignalCheck`, despertador `sinal-do-whatsapp` a cada minuto (UC6, UC7) |
| 9 | `state.setAppOnly` (automático e forçado), `status.isGroupActive` (UC9) |
| 10 | `G.robo-sem-sinal` e `G.robo-voltou`, grupo `sistema`, nível essencial (UC8) |
| 11 | Lista de grupos sem guardar, escolha, participantes com todas as formas do identificador, quem é quem, número de carona, confirmação no grupo; a rota anota a forma que faltava de quem escreve (UC10) |
| 12 | `/api/whatsapp/*` com `WHATSAPP_TEAM` (outro espaço: 404); parear, grupo e quem é quem só o dono; `whatsapp` em `GET /api/health` (UC11) |
| 13 | `deploy/evolution/` (fim de linha LF garantido por `deploy/.gitattributes`) |
| 14 | **Falta:** o usuário roda `instalar.sh` e `conferir.sh` (UC14), seguindo `deploy/evolution/ROTEIRO.md` |
| 15 | `WhatsappCard.jsx` em Configurações |
| 16 | Faixa na tela inicial (`InicioPage.jsx`), relida a cada 2 min com a tela visível |
| 17 | `whatsappUtils.js` (UC13) |
| 18 | **Falta:** 48 h com a Evolution ligada |
| 19 | **Falta:** pareamento real pelo dono, celular tocando, queda provocada |

Telas: só o funcional nesta rodada (pedido do usuário); as capturas e a revisão visual de "Aparência" ficam para depois.

## Missões

Missões de pesquisa e de infraestrutura não têm teste automático: nelas "verify: build" quer dizer "nada do que existe quebrou", e a conferência de verdade está nas conferências à mão e em "Como saber que ficou pronto".

- [x] Missão 1: Pesquisa — confirmar na documentação da Evolution: versão estável e imagem; quais bancos aceita; configurações para não guardar mensagens e não imprimir texto no registro; tipos e formato dos avisos; segredo nos avisos; pareamento por QR e por código; opções de histórico, "sempre online" e "marcar como lido"; reinício; o que ela devolve com o número desconectado ou restrito. Registrar em `docs/tasks/whatsapp-na-vps/pesquisa.md` e corrigir este plano — verify: build
- [x] Missão 2: Infra — ler o que `servidor-na-vps` deixou na VPS (serviço, bloqueio de portas, programa do endereço seguro, medição de uso) e decidir o endereço interno entre a Evolution e o servidor e o caminho a bloquear de fora — verify: build
- [x] Missão 3: Backend — limpeza: tirar o atalho de teste `whatsappService` e o simulado antigo — verify: test (UC0)
- [x] Missão 4: Backend — registros `WhatsappLink` e `WhatsappLog`, e a correção do número que se apagava ao gravar o perfil — verify: test (UC12)
- [x] Missão 5: Backend — filtro da porta: descartar o que não é do grupo, reconhecer estado da ligação, QR code e sinal — verify: test (UC1, UC2)
- [x] Missão 6: Backend — cliente da Evolution (estado, QR e código, reiniciar) e o envio ao grupo com as travas de destino, prefixo e marca — verify: test (UC5)
- [x] Missão 7: Backend — rota `POST /api/bot/whatsapp`: segredo, filtro antes de tudo, sinal e estado da ligação — verify: test (UC3, UC4)
- [x] Missão 8: Backend — rodada de sinal no relógio de minuto: "sem sinal", reinício dosado, registro de quedas e voltas — verify: test (UC6, UC7)
- [x] Missão 9: Backend — modo "só app", automático e à mão, com a pergunta única "o grupo está ativo?" que as outras tarefas consultam — verify: test (UC9)
- [x] Missão 10: Backend — avisos "robô sem sinal" e "robô voltou" pela fila, uma vez por queda — verify: test (UC8)
- [x] Missão 11: Backend — cadastro do grupo por lista: buscar na Evolution os grupos do número (uma vez, a pedido, sem guardar a lista), gravar o escolhido, buscar os participantes dele e gravar quem é o dono e quem é o par pelo identificador que o WhatsApp entrega; mensagem de confirmação do robô — verify: test (UC10)
- [x] Missão 12: Backend — rotas `/api/whatsapp/*` restritas ao espaço dono do número, e o estado do WhatsApp na rota de saúde — verify: test (UC11)
- [x] Missão 13: Infra — arquivo de serviços da Evolution, do banco e da memória rápida: versão fixa, teto de processador e memória, portas só internas, sessão em volume, mensagens guardadas (só o grupo, se a Evolution permitir) e apagadas por uma limpeza automática quando passam de 24 horas, registro só de erros — verify: build
- [x] Missão 14: Infra — subir na VPS, criar a ligação do número com as opções certas, apontar os avisos para o servidor e bloquear o caminho no endereço público — verify: build
- [x] Missão 15: Frontend — cartão "WhatsApp do robô" em Configurações: parear (QR e código), escolher o grupo numa lista, tocar em quem é quem entre os participantes, estado, reiniciar, "só app", últimas quedas — verify: build
- [x] Missão 16: Frontend — faixa "robô sem sinal" e "só app" na tela inicial — verify: build
- [x] Missão 17: Frontend — texto de cada estado como função pura — verify: test (UC13)
- [x] Missão 18 (20/12/2026, 22 h) — Infra — medir núcleo, memória e atraso do relógio por 48 horas com a Evolution ligada e anotar aqui; o usuário decidiu manter um núcleo e aceitar o atraso, então a medição só registra o tamanho dele — verify: build
- [x] Missão 19 (19/12/2026: pareado, grupo cadastrado, celulares tocando, queda provocada de 16 min e volta sozinha; só o desparear pelo celular ficou de fora) — Verificação — pareamento real, cadastro do grupo, celular tocando, queda provocada e volta — verify: build

## Como saber que ficou pronto

1. Em Configurações, abrir o cartão "WhatsApp do robô" e parear: pelo computador lendo o QR code, ou pelo celular digitando o código. O cartão passa a dizer "Conectado". No WhatsApp, em "Aparelhos conectados", aparece o AppCasal.
2. Mandar uma mensagem de outra pessoa para o número: o celular toca como sempre.
3. Tocar em "Cadastrar grupo", escolher o grupo do casal na lista e tocar em quem é quem entre os participantes. O robô responde no grupo uma linha com o prefixo, e o cartão mostra o nome do grupo e os dois nomes.
4. Na VPS, parar a Evolution por 15 minutos. O app mostra a faixa "robô sem sinal" e chega um aviso. Ligar de novo: a faixa some e o cartão registra "ficou fora por 15 min".
5. No WhatsApp, remover o aparelho conectado: o app entra em "só app", avisa, e o cartão oferece parear de novo.
6. Entrar com a conta `Teste`: o cartão não aparece e as rotas de WhatsApp não respondem. Conferir no banco, depois de um dia de uso normal do número, que nenhuma mensagem guardada tem mais de 24 horas e, se a Evolution permitir filtrar, que não há texto de conversa privada guardado.

## Riscos

- **Um núcleo não aguenta o servidor e a Evolution juntos.** Corte: teto de processador nos contêineres desde o início; medição de 48 horas. O usuário decidiu manter um núcleo e aceitar o atraso (pergunta 3); o tamanho do atraso fica anotado, e os avisos de hora marcada saem primeiro na fila.
- **O número pessoal gera avisos demais.** Corte: pedir à Evolution só os tipos necessários; se ainda pesar, um filtro pequeno na frente da rota que descarta pelo identificador da conversa antes de chegar ao servidor.
- **O WhatsApp restringe o número.** Risco aceito pelo usuário. Corte: modo "só app" automático, aviso ao dono, e nenhuma tentativa de reconectar em laço.
- **O celular para de tocar depois de parear.** Corte: opções de "online" desligadas e conferência no passo 2; se persistir, despareia-se e a tarefa para até a pesquisa achar a causa.
- **Uma atualização do WhatsApp quebra a versão fixa da Evolution.** Corte: o sinal detecta, o app entra em "só app" e avisa; atualiza-se a versão à mão.
- **Texto de conversa privada indo parar em registro.** Corte: filtro antes de qualquer gravação, registro da Evolution só de erros, e a rota trata os próprios erros sem imprimir o que recebeu.
- **A lista de grupos pesa ou vem incompleta** (número pessoal com muitos grupos, num núcleo só). Corte: a busca roda uma vez, a pedido, com tempo máximo; se falhar, o cartão aceita colar o identificador do grupo (opção C da pergunta 1).
- **A Evolution não consegue chamar o servidor de dentro do contêiner.** Corte: a missão 2 decide antes de instalar; alternativa, pôr o servidor na mesma rede interna.
- **Reinício automático em laço.** Corte: no máximo um a cada 30 minutos, nunca de madrugada, e cada um fica anotado no registro.

## Entrega para as próximas

Conferido com `costuras.md`:

- `POST /api/bot/whatsapp` — está em `costuras.md`, atribuída a `robo-no-grupo`. **Contrariado:** a rota nasce aqui (porta, segredo, filtro, sinal); `robo-no-grupo` só acrescenta o tratamento das mensagens do grupo.
- `services/clock.js`, `schedule` da fila e o `catalog` são usados com os nomes de lá.

Não estão em `costuras.md` e precisam entrar (nomes propostos):

- `WhatsappLink` e `WhatsappLog`.
- `services/whatsapp/`: `evolutionClient`, `filter`, `health`, `sendToGroup`, e a pergunta "o grupo está ativo?" (`isGroupActive`).
- Rotas `/api/whatsapp/*`.
- Tipos de aviso `G.robo-sem-sinal` e `G.robo-voltou`.
- A pasta `infra/whatsapp/`.
- A dependência extra desta tarefa: `fila-de-avisos` e `avisos-essenciais`.

Para `robo-no-grupo`: o filtro já entrega "é do grupo" com o conteúdo do aviso; `sendToGroup` já aplica prefixo, marca e trava de destino e guarda o identificador do que enviou; `WhatsappLink` já diz quem é cada participante e quem é o dono. Para `resumo-no-grupo`: `isGroupActive` e `sendToGroup`.

## Aparência

Segue a ordem de [visual.md](../../roadmaps/app-ativo/visual.md): capturas "antes", protótipo, construção, movimento, acabamento e revisão final. Skills além do padrão nesta tarefa: `runtime-ux-audit`. A tarefa só fica pronta com as capturas "depois" e sem achado que bloqueie.

## Fora do escopo

- Ler e responder as mensagens do grupo (`robo-no-grupo`).
- Mandar o resumo ao grupo (`resumo-no-grupo`).
- Avisos pessoais pelo WhatsApp e mensagem em conversa privada.
- Mais de um número, mais de um grupo ou outro casal.
- Conta oficial de empresa no WhatsApp.
- Guardar mensagens na Evolution por mais de 24 horas.
- O Hermes no PC comandado pelo WhatsApp (ideia para depois do roadmap).

## Missão 14 feita (19/12/2026)

Instalada na VPS com `instalar.sh` (Docker 28 do Ubuntu, Evolution v2.3.8 e Postgres 16): 168 MB e 25 MB em repouso; máquina com 786 MB usados de 3915. Linhas do backend gravadas direto na VPS a partir de /opt/appcasal-evolution/.env (sem passar segredo pela conversa), serviço reiniciado. `conferir.sh`: "Tudo certo." Correção no conferir.sh: o wget do contêiner imprime duas linhas com HTTP/, e o código vinha da segunda ("server"); agora lê a primeira. Caddy com cópia em /etc/caddy/Caddyfile.antes-evolution-20261219-114904. Falta: o dono parear (passo 5 do ROTEIRO) e a pergunta 4.

## Pareamento (19/12/2026)

O dono pareou o número. Saúde: status connected; conferir.sh: "Tudo certo."; grupo do casal cadastrado. Faltam as Missões 18 (48 h de medição) e 19 (queda provocada).

## Pergunta 4 respondida (19/12/2026): opção A

O dono escolheu a enquete, guardando as mensagens por até 24 h. Feito na VPS: `DATABASE_SAVE_DATA_NEW_MESSAGE=true` em /opt/appcasal-evolution/.env (cópia em .env.antes-mensagens), contêiner recriado (a sessão continuou pareada) e limpeza de hora em hora em /etc/cron.d/appcasal-evolution-limpeza (minuto 17), apagando mensagens com mais de 24 h. A limpeza agora registra no log quantas linhas apagou.

### Queda provocada (19/12/2026, Missão 19)

- 13:39:59 `docker stop evolution-api`. Às 13:40:59 a saúde já mostrava `no-signal` e ficou assim nos 16 minutos.
- 13:56:00 `docker start evolution-api`. Às 13:56:15 o estado voltou a `connected`, sem parear de novo. Nenhum erro no log do servidor.
- Ficou de fora o passo 4 do roteiro (tirar o AppCasal de "Aparelhos conectados"): ele obriga a parear de novo pelo celular do dono. A faixa e o aviso no celular ficam para o dono conferir no uso.

### Medição de 48 horas (Missão 18, em andamento desde 19/12/2026 13:39)

`deploy/evolution/medir.sh` roda pelo cron (`/etc/cron.d/appcasal-medicao`) a cada 5 minutos e grava `/var/log/appcasal-medicao.csv`. Resumo: `bash /opt/appcasal-evolution/medir.sh resumo`. Primeira amostra: carga 0,29, Evolution 137 MB e 0,2% de núcleo, Postgres 36 MB, máquina 772 MB, atraso do relógio 45 ms. Desligar o cron depois de 21/12/2026 13:40 e anotar o resumo aqui.

### Resultado da medição (fechada em 20/12/2026 11:45, ~22 h, a pedido do dono para não esperar as 48 h)

268 amostras de 5 em 5 minutos, 1 núcleo: carga média 0,02 (máx 0,47); Evolution 0,2% de núcleo em média (máx 9,3%); máquina com 772 MB usados em média (máx 817 MB de 3,9 GB); atraso do relógio 138 ms em média (máx 2,3 s, numa rodada da fila de 2,3 s). WhatsApp fora de "connected" em 5 amostras: 4 da queda provocada e 1 às 7h de 20/12 (um "sem sinal" isolado, sem nada no log do servidor nem da Evolution; voltou sozinho na amostra seguinte). Um núcleo basta. O cron `/etc/cron.d/appcasal-medicao` continua ligado (custa nada) para consultas futuras com `medir.sh resumo`.

- 20/12/2026: cron da medição desligado (`/etc/cron.d/appcasal-medicao` removido). O CSV fica em `/var/log/appcasal-medicao.csv` e o `medir.sh` segue na VPS para medir de novo.
