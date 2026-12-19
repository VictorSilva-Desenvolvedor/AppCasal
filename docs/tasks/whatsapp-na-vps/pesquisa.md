# Pesquisa: Evolution API para o WhatsApp do robô

Feita em 19/12/2026 (Missão 1), lendo a documentação oficial e o código-fonte da versão 2.3.8.
**Nada foi testado num número de verdade.** O que vale conferir na VPS está marcado com
"(conferir na instalação)".

Fontes principais:

- Documentação oficial (o endereço antigo `doc.evolution-api.com` hoje redireciona para cá):
  <https://docs.evolutionfoundation.com.br/llms.txt>
- Código-fonte, na etiqueta da versão: <https://github.com/EvolutionAPI/evolution-api/tree/2.3.8>
- Versões publicadas: <https://github.com/EvolutionAPI/evolution-api/releases>
- Imagens: <https://hub.docker.com/r/evoapicloud/evolution-api/tags>

A documentação nova é rasa (vários campos aparecem sem explicação, e o modelo de `sendText` dela
ainda é o da versão 1). Onde ela e o código discordam, vale o código da 2.3.8.

## 1. Versão

- **Estável: `v2.3.8`** (imagem `evoapicloud/evolution-api:v2.3.8`, publicada em 23/11/2026,
  ~400 MB compactada). É a marcada "Latest" nas versões.
- A `latest` da imagem **já aponta para a linha 2.4** (atualizada em 18/12/2026, junto da
  `2.4.0-rc3`). Por isso a etiqueta fica fixa em `v2.3.8`; nunca `latest`.
- A 2.4.0 (rc1, rc2, rc3) traz **ativação de licença** num servidor de fora: sem ela, as rotas
  respondem 503 `LICENSE_REQUIRED`. A rc3 também passa a recusar chamadas para endereços internos
  sem `OUTBOUND_ALLOW_PRIVATE_NETWORK=true`, o que quebraria o aviso para o servidor do app.
  Confirma a decisão do plano: ficar na 2.3.8.
  Fonte: <https://github.com/EvolutionAPI/evolution-api/releases>

## 2. Instalação

- Oficialmente por Docker (`docker compose up -d`), porta interna 8080, volume
  `/evolution/instances` para a sessão. Há também a instalação sem Docker (Node + pm2), que a
  própria documentação diz pedir 4 GB só para ela; não serve aqui.
  Fontes: <https://docs.evolutionfoundation.com.br/evolution-api/install/docker.md>,
  <https://raw.githubusercontent.com/EvolutionAPI/evolution-api/2.3.8/docker-compose.yaml>
- O `docker-compose.yaml` do repositório sobe também o "manager" (tela de administração) **na
  porta 3000**, que na VPS é a do servidor do app. O nosso arquivo não sobe o manager.
- A chave da API (`AUTHENTICATION_API_KEY`) vai no cabeçalho `apikey` de toda chamada.

## 3. Banco e memória rápida

- **Banco: PostgreSQL ou MySQL** (Prisma). MongoDB não é aceito. Usamos `postgres:16-alpine`.
  Fonte: <https://docs.evolutionfoundation.com.br/evolution-api/requirements/database.md>
- **Memória rápida (Redis): opcional.** `CACHE_REDIS_ENABLED=false` e `CACHE_LOCAL_ENABLED=true`
  usam a memória do próprio processo.
  Fonte: <https://docs.evolutionfoundation.com.br/evolution-api/requirements/redis.md>
- **Decisão técnica: sem Redis.** Há um defeito aberto em toda a linha 2.3 (nº 2110): com o Redis
  ligado, mensagens novas são descartadas como "repetidas" e não chegam ao aviso. Quem relatou
  diz que desligar o Redis resolveu. Para o robô, perder a mensagem é o pior defeito possível, e
  sem Redis sobra memória.
  Fonte: <https://github.com/EvolutionAPI/evolution-api/issues/2110>

## 4. Consumo de memória e se cabe na VPS

- A documentação **não publica** consumo de memória para a instalação por Docker. Os números que
  circulam são recomendações de hospedagem, não medições.
- Referência que temos medida de perto: o arquivo do app-familia limita a Evolution a 768 MB, e o
  do VigorHub a 1,5 GB com Redis e mídia.
- Os tetos que este repositório põe: Evolution 768 MB, Postgres 256 MB. Soma máxima ~1 GB.
- A VPS tem 3,9 GB e usa ~430 MB (medição da Missão 17 de `servidor-na-vps`). **Cabe:** mesmo
  com os dois contêineres no teto, ficam ~2,4 GB livres. O ponto apertado continua sendo o núcleo
  único; por isso a Evolution tem teto de 0,5 núcleo e o Postgres de 0,25. O disco (50 GB) aguenta
  a imagem (~1,2 GB descompactada) com folga.

## 5. Pareamento

- **QR code:** `GET /instance/connect/{instância}` devolve `{ pairingCode, code, base64, count }`;
  `base64` é a imagem do QR pronta (`data:image/png;base64,...`).
  Fonte: <https://docs.evolutionfoundation.com.br/evolution-api/connect-instance.md>
- **Código de 8 letras:** a mesma rota com `?number=5511999999999` (só dígitos, com o país).
  No código, quando o WhatsApp manda o QR e há número, a Evolution espera 1 s e pede o código ao
  WhatsApp (`requestPairingCode`); ele aparece em `pairingCode` (na mesma resposta ou na próxima
  chamada). Fonte: `whatsapp.baileys.service.ts` e `instance.controller.ts` da 2.3.8.
- O QR expira e é renovado; depois de `QRCODE_LIMIT` renovações a Evolution desiste e manda
  `connection.update` com `state: "refused"`. Ficamos com 10.
- Já conectado, a mesma rota devolve só o estado (`{ instance: { state: "open" } }`).

## 6. Opções da ligação (o celular continuar tocando, sem histórico)

`POST /settings/set/{instância}` com `rejectCall`, `groupsIgnore`, `alwaysOnline`,
`readMessages`, `readStatus`, `syncFullHistory` (todos obrigatórios). Fonte:
`src/validate/settings.schema.ts` da 2.3.8. No código:

- `alwaysOnline` vira `markOnlineOnConnect` do WhatsApp: **false**, para o aparelho não se
  declarar "online" e o celular continuar tocando (conferir na instalação).
- `readMessages` e `readStatus`: **false** (não marca nada como lido).
- `syncFullHistory`: **false** (não baixa o histórico ao parear).
- `groupsIgnore`: **false** (com true, a Evolution descarta justamente as mensagens de grupo).
- `rejectCall`: false (não mexe nas chamadas do dono).

## 7. Avisos da Evolution (webhook) e como se autentica

- `POST /webhook/set/{instância}` com `{ webhook: { enabled, url, headers, byEvents, base64, events } }`.
  Fonte: `src/api/integrations/event/webhook/webhook.schema.ts` da 2.3.8.
- **Autenticação: não há assinatura (HMAC).** O que existe é **cabeçalho próprio**: o que for
  posto em `headers` vai em todo aviso daquela instância. Usamos `x-appcasal-secret`. (Se houver
  `jwt_key` em `headers`, ela manda um `Authorization: Bearer` assinado; não precisamos.) O aviso
  **global** (`WEBHOOK_GLOBAL_*`) não manda cabeçalho nenhum: fica desligado.
  Fonte: `src/api/integrations/event/webhook/webhook.controller.ts` da 2.3.8.
- Corpo do aviso: `{ event, instance, data, destination, date_time, sender, server_url, apikey }`.
  `event` vem como `"messages.upsert"`, `"connection.update"`, `"qrcode.updated"`; com
  `byEvents` o caminho ganha `/messages-upsert` etc. (não usamos). **O corpo leva a chave da API
  (`apikey`)**: a rota nunca grava nem registra o corpo.
- Tipos pedidos: `MESSAGES_UPSERT`, `MESSAGES_UPDATE`, `MESSAGES_EDITED`, `MESSAGES_DELETE`,
  `CONNECTION_UPDATE`, `QRCODE_UPDATED`. Menos tipos também é o contorno relatado no defeito 2110.
- `connection.update` traz `state` (`open`, `connecting`, `close`, `refused`) e `statusReason`.
  A Evolution **não tenta reconectar** quando o motivo é 401 (desconectado no celular), 403
  (proibido), 402 ou 406; nesses casos o número caiu de vez. Fonte: `whatsapp.baileys.service.ts`.
- Reenvio: até 10 tentativas, sem reenviar 400/401/403/404/422 (`WEBHOOK_RETRY_*` no
  `.env.example` da 2.3.8). A rota responde 200 a tudo o que descarta, para não gerar reenvio.
- A partir de onde a Evolution chama: ela roda num contêiner e o servidor do app fora. Endereço
  `http://host.docker.internal:3000/api/bot/whatsapp` (com `extra_hosts: host-gateway`), numa rede
  de endereços fixos liberada só para a porta 3000 no bloqueio de portas da máquina (Missão 2).

## 8. Grupos e participantes

- `GET /group/fetchAllGroups/{instância}?getParticipants=false` (o parâmetro é obrigatório):
  lista com `id` (`...@g.us`), `subject`, `size`, `owner`, `creation`, `desc`...
- `GET /group/participants/{instância}?groupJid=...@g.us`: `{ participants: [...] }`, cada um com
  `id` e o que o WhatsApp entregar (`phoneNumber`, `lid`, `admin`), mais `name` e `imgUrl`.
  O `id` pode ser o número (`...@s.whatsapp.net`) ou o identificador anônimo (`...@lid`); o app
  guarda as duas formas quando vierem.
- `GET /group/findGroupInfos/{instância}?groupJid=...`: dados de um grupo.
  Fontes: `src/api/routes/group.router.ts` e `src/validate/group.schema.ts` da 2.3.8;
  <https://docs.evolutionfoundation.com.br/evolution-api/get-participants.md>

## 9. Enviar mensagem e reação

- `POST /message/sendText/{instância}` com `{ number, text }` (a documentação nova mostra
  `textMessage.text`, que é da versão 1; a 2.3.8 valida `number` e `text`). Para grupo, `number`
  é o `...@g.us`. A resposta traz `key.id`, que o app guarda para reconhecer a própria fala.
- `POST /message/sendReaction/{instância}` com `{ key: { id, remoteJid, fromMe }, reaction: "✅" }`.
  Fonte: `src/validate/message.schema.ts` da 2.3.8.

## 10. Estado, reinício, desconectar

- `GET /instance/connectionState/{instância}` → `{ instance: { instanceName, state } }`.
- `POST /instance/restart/{instância}`: fecha e reabre a ligação. **Com o estado `close` ela
  recusa** (400 "not connected"); aí o caminho é `connect` de novo.
- `DELETE /instance/logout/{instância}`: desconecta o aparelho.
- `POST /instance/create` com `{ instanceName, integration: "WHATSAPP-BAILEYS", qrcode: false }`.
  Fonte: `instance.controller.ts` e `instance.router.ts` da 2.3.8.

## 11. Guardar mensagens

- `DATABASE_SAVE_DATA_NEW_MESSAGE` liga ou desliga **para todas as conversas**. **Não existe
  opção para guardar só as mensagens de um grupo**: a única chave por tipo de conversa é
  `groupsIgnore`, que faz o contrário (descarta os grupos). Fonte: `whatsapp.baileys.service.ts`.
- Não há limpeza automática por idade na Evolution; a limpeza de 24 horas teria de ser nossa
  (um `DELETE` no Postgres dela, por agendamento).
- Consequência, como o plano previa: se a enquete de `resumo-no-grupo` precisar de mensagens
  guardadas, **as conversas privadas do número também ficam gravadas na VPS por até 24 horas**.
  Por isso esta tarefa instala com `DATABASE_SAVE_DATA_NEW_MESSAGE=false` (nada de mensagem
  guardada) e deixa a limpeza pronta, desligada. Ligar é decisão do usuário, antes de
  `resumo-no-grupo` (ver o plano, "Perguntas em aberto").
- Registro: `LOG_LEVEL=ERROR,WARN` e `LOG_BAILEYS=error`. Os níveis acima imprimem o conteúdo.
- `TELEMETRY_ENABLED=false`: a Evolution manda telemetria para fora por padrão.

## 12. Quantos aparelhos o WhatsApp aceita (o Hermes e o robô juntos)

- **Até 4 aparelhos conectados** ao mesmo número, além do celular principal. Cada um é uma
  ligação separada: parear a Evolution não derruba o Hermes, e vice-versa, desde que haja vaga.
- **O celular precisa abrir o WhatsApp pelo menos a cada 14 dias**, senão os aparelhos
  conectados caem.
  Fonte: <https://faq.whatsapp.com/1317564962315842>
- Antes de parear, o dono confere em "Aparelhos conectados" quantos já existem (o Hermes conta
  um; WhatsApp Web ou Desktop contam também). Com 4, é preciso tirar um antes.
- Cuidado próprio das duas pontes: as duas enxergam o grupo. Enquanto `robo-no-grupo` não
  existir, só o Hermes responde; quando existir, o Hermes não pode responder no grupo do casal
  (anotado no roadmap, "Hermes no PC comandado pelo WhatsApp").
