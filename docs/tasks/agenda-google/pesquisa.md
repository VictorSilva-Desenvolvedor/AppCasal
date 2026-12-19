# Pesquisa: Google Agenda (missão 1)

Lido na documentação oficial em 19/12/2026. "Confirmado" quer dizer que a página diz isso; "não confirmado" quer dizer que nenhuma página lida diz, e a conferência fica para a missão 19 (contas reais).

## Permissões (escopos)

- **Confirmado.** `https://www.googleapis.com/auth/calendar.app.created` ("criar agendas secundárias e ver, criar, mudar e apagar os eventos delas") serve para criar a agenda (`calendars.insert`) e para criar e apagar eventos nela (`events.insert`, `events.delete`). É o menor escopo que faz o que o app precisa, e não dá acesso às outras agendas da pessoa.
  - https://developers.google.com/workspace/calendar/api/auth
  - https://developers.google.com/workspace/calendar/api/v3/reference/calendars/insert
  - https://developers.google.com/workspace/calendar/api/v3/reference/events/insert
  - https://developers.google.com/workspace/calendar/api/v3/reference/events/delete
- **Confirmado.** O e-mail da conta vem com `openid email`: o `id_token` devolvido na troca do código traz `email` e `email_verified`. A chave estável da conta é `sub`, não o e-mail. https://developers.google.com/identity/openid-connect/openid-connect
- **Não confirmado.** Se `calendar.app.created` é "sensível". A lista de escopos não marca; o Console mostra ao adicionar. A tela de "app não verificado" aparece no modo produção se for. https://developers.google.com/identity/protocols/oauth2/scopes

Escopos pedidos pelo app: `openid email https://www.googleapis.com/auth/calendar.app.created`.

## Modo teste, produção e verificação

- **Confirmado.** Modo "Teste": até 100 usuários de teste; "as autorizações de um usuário de teste vencem sete dias depois do consentimento" (o refresh token também). https://support.google.com/cloud/answer/15549945
- **Confirmado.** Modo "Em produção" sem verificação: o Google mostra a tela "app não verificado" quando há escopo sensível ou restrito, e há um teto de 100 usuários novos em toda a vida do projeto. Para um casal, cabe. https://support.google.com/cloud/answer/15549945 · https://support.google.com/cloud/answer/13463073 · https://support.google.com/cloud/answer/13464321
- Consequência no app: em modo teste, a renovação falha uma vez por semana com `invalid_grant`, o cartão mostra "Reconectar" e nada se perde (missão 9). Publicar tira o vencimento semanal.

## Fluxo de autorização (servidor web)

Fonte: https://developers.google.com/identity/protocols/oauth2/web-server

- **Confirmado.** Endereço de consentimento `https://accounts.google.com/o/oauth2/v2/auth`; troca e renovação em `https://oauth2.googleapis.com/token`; revogação em `https://oauth2.googleapis.com/revoke`.
- **Confirmado.** `access_type=offline` devolve o refresh token; ele só vem na primeira autorização, por isso o app manda `prompt=consent` (a tela aparece toda vez e o refresh token sempre volta).
- **Confirmado.** `state` protege contra pedido forjado: o app confere que o `state` que voltou é o que mandou. O app manda um `state` assinado, com a pessoa e validade de 10 minutos.
- **Confirmado.** Renovação recusada (`invalid_grant`): o token venceu ou foi retirado; o caminho é pedir consentimento de novo. Motivos listados: acesso retirado, 6 meses sem uso, 7 dias no modo teste, mais de 100 refresh tokens por conta e cliente (o mais velho cai sem aviso). https://developers.google.com/identity/protocols/oauth2
- **Confirmado.** Endereço de retorno: igualdade exata (esquema, maiúsculas, barra final); https obrigatório; sem IP. Todo domínio usado precisa estar em "Domínios autorizados" antes de cadastrar o endereço. https://support.google.com/cloud/answer/10311615
- **Não confirmado.** Se `app-casal-puce.vercel.app` é aceito como domínio autorizado (`vercel.app` é sufixo público, então o domínio privado é o próprio `app-casal-puce.vercel.app`). Conferir no Console; se recusar, o corte é usar o domínio da VPS (`srv2286044.hstgr.cloud`) como retorno.

## Janela embutida (app Android)

- **Confirmado.** A política proíbe o pedido de autorização dentro de um navegador embutido controlado pelo app; o erro é `disallowed_useragent`. O exemplo da página é o WKWebView do iOS; o WebView do Android não é citado por nome, mas cai na mesma regra (biblioteca que deixa o app injetar script). https://developers.google.com/identity/protocols/oauth2/policies · https://developers.google.com/identity/protocols/oauth2/web-server
- Decisão mantida: conectar pela versão web, no navegador; o app Android só mostra o estado e orienta.

## Eventos

Fonte: https://developers.google.com/workspace/calendar/api/v3/reference/events

- **Confirmado.** Identificador escolhido pelo app: letras `a` a `v` e dígitos (base32hex), de 5 a 1024 caracteres, único por agenda. O `_id` do MongoDB (24 caracteres `0-9a-f`) cabe nessa regra sem conversão.
- **Confirmado.** Criar com identificador já usado dá `409 duplicate`; a orientação é usar `update`. https://developers.google.com/calendar/api/guides/errors
- **Não confirmado.** Recriar um identificador apagado. A doc só diz que eventos apagados "acabam sumindo". O app trata igual ao 409: cai em `update` com `status: confirmed`, o que reativa o evento se o Google permitir; a missão 19 confere.
- **Confirmado.** Evento que se repete exige `start.timeZone` (é o fuso em que a repetição é expandida). Dia inteiro usa `start.date` e `end.date`, com o fim exclusivo (dia seguinte).
- **Confirmado.** Lembretes são "da pessoa autenticada"; `reminders: { useDefault: false, overrides: [] }` deixa o evento sem lembrete.

## Repetição

Fontes: https://developers.google.com/calendar/api/concepts/events-calendars · https://developers.google.com/calendar/api/guides/recurringevents

- **Confirmado.** `recurrence` é uma lista de linhas `RRULE`, `EXRULE`, `RDATE`, `EXDATE` do RFC 5545; `DTSTART` não vai (vem de `start`). `COUNT` ou `UNTIL`, não os dois.
- **Confirmado.** Dia inteiro: `EXDATE;VALUE=DATE:20150610`, `RDATE;VALUE=DATE:...`; "EXDATE e RDATE podem ter fuso e precisam ser datas (não data e hora) nos eventos de dia inteiro"; a data excluída precisa ser uma ocorrência da regra.
- **Não confirmado.** `WKST`, `BYSETPOS`, `BYMONTHDAY=-1` e `EXDATE;TZID=...` não aparecem nos exemplos (a doc cita FREQ, INTERVAL, COUNT, UNTIL, BYDAY, BYMONTH). Fazem parte do RFC 5545, que a doc diz seguir. O app envia assim, com o teste de comparação (UC8) provando que a regra dá as mesmas datas do app; a missão 19 confere no Google de verdade e os cortes do plano continuam valendo.

## Limites e erros

Fontes: https://developers.google.com/workspace/calendar/api/guides/quota · https://developers.google.com/calendar/api/guides/errors

- **Confirmado.** 10.000 pedidos por minuto por projeto; 600 por minuto por usuário. Folgado para um casal; o lote por rodada é só para não ocupar o núcleo da VPS.
- **Confirmado.** `403 rateLimitExceeded`/`userRateLimitExceeded` e `429`: esperar com espera crescente (2^n segundos mais até 1 s ao acaso, teto de 32 a 64 s).
- **Confirmado.** Apagar o que já foi apagado: `410 deleted`, "nenhuma ação necessária". `404`: nunca existiu ou a agenda não está acessível. O app conta os dois como apagado.

## Resultado na conta real (missão 19)

Pendente: o dono ainda não criou o projeto no Google Cloud.
