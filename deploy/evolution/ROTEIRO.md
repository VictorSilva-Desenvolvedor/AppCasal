# Roteiro: instalar a Evolution na VPS e parear o número

Tarefa `whatsapp-na-vps`. Quem faz cada passo está no título. A pesquisa por trás das escolhas
está em `docs/tasks/whatsapp-na-vps/pesquisa.md`.

Antes de começar:

- o código desta tarefa precisa estar publicado na VPS (o `deploy.sh` publica o `main`);
- a VPS é `srv2286044.hstgr.cloud`; a chave de acesso é `~/.ssh/appcasal_vps`, no PC;
- nada aqui mexe no Hermes (ele roda no PC, porta 3000 de lá; a VPS não tem nada dele).

## 1. Copiar os arquivos para a VPS (você, no PC)

```bash
scp -i ~/.ssh/appcasal_vps -r deploy/evolution root@srv2286044.hstgr.cloud:/root/evolution-instalar
```

## 2. Instalar (você, na VPS)

```bash
ssh -i ~/.ssh/appcasal_vps root@srv2286044.hstgr.cloud
bash /root/evolution-instalar/instalar.sh
```

O script instala o Docker (se faltar), gera os segredos em `/opt/appcasal-evolution/.env`,
libera a porta 3000 só para a rede dos contêineres, fecha `/api/bot/whatsapp` no Caddy, sobe a
Evolution e o Postgres e, no fim, mostra seis linhas `EVOLUTION_*` e `WHATSAPP_*`.

## 3. Ligar o app à Evolution (você, na VPS)

```bash
nano /srv/appcasal/app/calendario-web/backend/.env   # colar as seis linhas no fim
systemctl restart appcasal
```

Se o passo 5 do script avisou que não achou o Caddyfile, ponha à mão, logo depois da linha
`srv2286044.hstgr.cloud {`:

```
	@whatsappEvolution path /api/bot/whatsapp /api/bot/whatsapp/*
	respond @whatsappEvolution 404
```

e rode `caddy validate --config /etc/caddy/Caddyfile && systemctl reload caddy`.

## 4. Conferir (você, na VPS)

```bash
bash /opt/appcasal-evolution/conferir.sh
```

Espera-se "Tudo certo.": a Evolution responde só por dentro, o caminho dos avisos dá 404 de fora,
a Evolution alcança o app (401 sem o segredo) e a rota de saúde mostra `"whatsapp"`. Anote o
resultado na Missão 14 do plano.

## 5. Parear (o dono do número, no app)

1. **Antes, no celular:** WhatsApp → Configurações → Aparelhos conectados. O WhatsApp aceita
   **até 4 aparelhos** além do celular. O Hermes ocupa um. Se já houver 4, tire um (um WhatsApp
   Web esquecido, por exemplo). Parear a Evolution não derruba o Hermes enquanto houver vaga.
2. Entrar no app com a conta do dono (não a `Teste`) → Configurações → cartão "WhatsApp do robô"
   → **Parear**. Quem toca primeiro vira o dono do número.
3. Duas formas:
   - **Pelo computador:** abrir o app no computador, e no celular ir em Aparelhos conectados →
     Conectar um aparelho → ler o QR code do cartão.
   - **Só pelo celular:** escrever o número no cartão (com DDD) e tocar em "Pedir código". No
     WhatsApp: Aparelhos conectados → Conectar um aparelho → "Conectar com número de telefone" →
     digitar o código de 8 letras.
4. O cartão passa a dizer "Conectado". Em Aparelhos conectados aparece **AppCasal**.
5. **Conferir na hora** (UC16): pedir para alguém mandar uma mensagem comum ao número. O celular
   precisa tocar como sempre. Se não tocar, despareie (remova o AppCasal em Aparelhos conectados)
   e avise: a tarefa para até achar a causa.

## 6. Cadastrar o grupo (o dono do número, no app)

1. Ter um grupo só do casal no WhatsApp (os dois, e só os dois).
2. No cartão: **Escolher grupo** → tocar no grupo do casal.
3. Na lista de participantes, tocar em quem é você e em quem é o par → **Salvar**.
4. O robô manda no grupo uma linha com 🤖 dizendo "Grupo cadastrado". O cartão mostra o nome
   do grupo e os dois nomes.

## 7. Medir por 48 horas (você, na VPS)

Rode `bash /opt/appcasal-evolution/conferir.sh` algumas vezes ao longo de dois dias (de manhã,
à noite) e anote o item 6 (núcleo e memória) na Missão 18 do plano. A rota de saúde
(`curl -s http://127.0.0.1:3000/api/health`) mostra em `clock.jobs` se as rodadas do relógio
estão atrasando.

## 8. Queda provocada (você e o dono)

1. Na VPS: `docker stop evolution-api`. Esperar 15 minutos (de dia).
2. No app: a faixa "robô sem sinal" aparece, e chega o aviso (em silêncio).
3. `docker start evolution-api`. Assim que chegar uma mensagem qualquer ao número, a faixa some
   e o cartão registra "ficou fora por 15 min"; chega o aviso "Robô voltou".
4. No celular, remover o AppCasal em Aparelhos conectados: o app entra em "só app", avisa, e o
   cartão oferece parear de novo.

## Se um dia guardar mensagens (só com decisão do usuário)

A enquete de `resumo-no-grupo` precisa que a Evolution guarde as mensagens. Ela não deixa guardar
só o grupo: as conversas privadas do número também ficam gravadas na VPS. Se o usuário aceitar:

```bash
sed -i 's/^DATABASE_SAVE_DATA_NEW_MESSAGE=false/DATABASE_SAVE_DATA_NEW_MESSAGE=true/' /opt/appcasal-evolution/.env
echo '17 * * * * root /opt/appcasal-evolution/limpar-mensagens.sh' > /etc/cron.d/appcasal-evolution-limpeza
cd /opt/appcasal-evolution && docker compose up -d
```

## Desfazer tudo

```bash
cd /opt/appcasal-evolution && docker compose down -v   # -v apaga a sessão e o banco
ufw delete allow in on br-appcasal-wa from 172.31.240.0/24 to any port 3000 proto tcp
cp /etc/caddy/Caddyfile.antes-evolution-* /etc/caddy/Caddyfile && systemctl reload caddy
```

e tirar as seis linhas do `.env` do backend (`systemctl restart appcasal`). No celular, remover o
AppCasal de Aparelhos conectados.

## Atualizar a versão da Evolution

Só de propósito. Trocar `v2.3.8` em `docker-compose.yml` pela versão nova **depois** de ler as
notas dela (a 2.4 exige licença e recusa chamar endereço interno sem
`OUTBOUND_ALLOW_PRIVATE_NETWORK=true`), e rodar `docker compose pull && docker compose up -d`.
