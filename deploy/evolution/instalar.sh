#!/usr/bin/env bash
# =============================================================================
# Instala a Evolution API (WhatsApp do robô) na VPS do AppCasal.
# whatsapp-na-vps. Roteiro completo: deploy/evolution/ROTEIRO.md.
#
# Roda NA VPS, como root:   bash instalar.sh
#
# O que faz, nesta ordem (cada passo diz o que fez):
#   1. instala o Docker, se faltar (pacotes do Ubuntu: docker.io e
#      docker-compose-v2);
#   2. copia docker-compose.yml e .env.example para /opt/appcasal-evolution;
#   3. gera o .env com segredos novos (só se ainda não existir: regerar
#      trocaria a chave e o servidor do app deixaria de conseguir falar);
#   4. libera a porta 3000 (servidor do app) só para a rede dos contêineres;
#   5. bloqueia /api/bot/whatsapp no endereço público (Caddy), com cópia de
#      segurança e conferência antes de recarregar;
#   6. sobe a Evolution e o Postgres e espera responder em 127.0.0.1:8080;
#   7. mostra as linhas que vão no .env do backend.
#
# NÃO mexe no serviço appcasal nem no .env do backend, e não pareia nada.
# Pode rodar de novo: o que já está feito fica como está.
# =============================================================================
set -euo pipefail

SRC="$(cd "$(dirname "$0")" && pwd)"
DEST=/opt/appcasal-evolution
CADDYFILE=/etc/caddy/Caddyfile
NET_SUBNET=172.31.240.0/24
NET_IFACE=br-appcasal-wa
APP_PORT=3000

passo() { echo; echo "==> $*"; }
falha() { echo "ERRO: $*" >&2; exit 1; }

[ "$(id -u)" -eq 0 ] || falha "rode como root (sudo bash instalar.sh)"
[ -f "$SRC/docker-compose.yml" ] && [ -f "$SRC/.env.example" ] || falha "docker-compose.yml e .env.example precisam estar ao lado deste script"

# --- 1. Docker ---------------------------------------------------------------
passo "1/7 Docker"
if command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then
  echo "já instalado: $(docker --version)"
else
  apt-get update -q
  DEBIAN_FRONTEND=noninteractive apt-get install -y -q docker.io docker-compose-v2
  systemctl enable --now docker
  echo "instalado: $(docker --version)"
fi

# Conferência de memória antes de subir (a VPS tem ~3,9 GB; os tetos somam ~1 GB).
free -m | awk '/^Mem:/ { printf "memória: %s MB usados de %s MB; disponível %s MB\n", $3, $2, $7; if ($7 < 1200) { print "ATENÇÃO: menos de 1,2 GB disponíveis" } }'

# --- 2. Arquivos -------------------------------------------------------------
passo "2/7 Arquivos em $DEST"
mkdir -p "$DEST"
install -m 644 "$SRC/docker-compose.yml" "$DEST/docker-compose.yml"
install -m 644 "$SRC/.env.example" "$DEST/.env.example"
[ -f "$SRC/limpar-mensagens.sh" ] && install -m 755 "$SRC/limpar-mensagens.sh" "$DEST/limpar-mensagens.sh"
[ -f "$SRC/conferir.sh" ] && install -m 755 "$SRC/conferir.sh" "$DEST/conferir.sh"
echo "copiados"

# --- 3. Segredos -------------------------------------------------------------
passo "3/7 Segredos (.env)"
if [ -f "$DEST/.env" ]; then
  echo ".env já existe: mantido (a chave continua a mesma)"
else
  command -v openssl >/dev/null 2>&1 || apt-get install -y -q openssl
  API_KEY="$(openssl rand -hex 32)"
  PG_PASS="$(openssl rand -hex 24)"
  WEBHOOK_SECRET="$(openssl rand -hex 32)"
  umask 077
  cp "$DEST/.env.example" "$DEST/.env"
  sed -i "s|^AUTHENTICATION_API_KEY=.*|AUTHENTICATION_API_KEY=${API_KEY}|" "$DEST/.env"
  sed -i "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=${PG_PASS}|" "$DEST/.env"
  sed -i "s|SENHA_AQUI|${PG_PASS}|" "$DEST/.env"
  # O segredo dos avisos não é da Evolution (o servidor do app o entrega a ela
  # ao parear); fica guardado aqui só para ser mostrado no passo 7.
  echo "# Segredo dos avisos (vai no .env do backend como WHATSAPP_WEBHOOK_SECRET)" >> "$DEST/.env"
  echo "APPCASAL_WEBHOOK_SECRET=${WEBHOOK_SECRET}" >> "$DEST/.env"
  chmod 600 "$DEST/.env"
  umask 022
  echo ".env criado (modo 600)"
fi
for chave in AUTHENTICATION_API_KEY POSTGRES_PASSWORD APPCASAL_WEBHOOK_SECRET; do
  grep -qE "^${chave}=.+" "$DEST/.env" || falha "$chave vazio em $DEST/.env"
done
grep -q SENHA_AQUI "$DEST/.env" && falha "a senha do banco não foi posta em DATABASE_CONNECTION_URI"
grep -q '^WEBHOOK_GLOBAL_ENABLED=false' "$DEST/.env" || falha "WEBHOOK_GLOBAL_ENABLED precisa ficar false"
grep -q '^DATABASE_SAVE_DATA_NEW_MESSAGE=false' "$DEST/.env" || echo "ATENÇÃO: DATABASE_SAVE_DATA_NEW_MESSAGE não está false (mensagens de todas as conversas serão guardadas; ligue a limpeza de 24 h)"

# --- 4. Bloqueio de portas ---------------------------------------------------
passo "4/7 Porta $APP_PORT liberada só para a rede dos contêineres"
if command -v ufw >/dev/null 2>&1 && ufw status | grep -q "Status: active"; then
  if ufw status | grep -q "$NET_SUBNET"; then
    echo "regra já existe"
  else
    ufw allow in on "$NET_IFACE" from "$NET_SUBNET" to any port "$APP_PORT" proto tcp comment 'Evolution -> servidor do app'
  fi
  ufw status | grep -E "^(22|80|443|$APP_PORT)" || true
else
  echo "ufw não está ativo: nada a fazer (confira o bloqueio de portas à mão)"
fi

# --- 5. Caddy ----------------------------------------------------------------
passo "5/7 Caddy: /api/bot/whatsapp fechado para quem vem de fora"
if [ ! -f "$CADDYFILE" ]; then
  echo "ATENÇÃO: $CADDYFILE não encontrado; feche o caminho à mão (ROTEIRO.md, passo 3)"
elif grep -q '@whatsappEvolution' "$CADDYFILE"; then
  echo "bloqueio já existe"
else
  BACKUP="$CADDYFILE.antes-evolution-$(date +%Y%m%d-%H%M%S)"
  cp "$CADDYFILE" "$BACKUP"
  # Entra logo depois da primeira linha (o nome do endereço e a chave).
  awk 'NR==1 { print; print "\t# whatsapp-na-vps: os avisos da Evolution chegam por dentro da VPS."; print "\t@whatsappEvolution path /api/bot/whatsapp /api/bot/whatsapp/*"; print "\trespond @whatsappEvolution 404"; next } { print }' "$BACKUP" > "$CADDYFILE"
  if caddy validate --config "$CADDYFILE" --adapter caddyfile >/dev/null 2>&1; then
    systemctl reload caddy
    echo "bloqueio posto (cópia em $BACKUP)"
  else
    cp "$BACKUP" "$CADDYFILE"
    falha "a configuração nova do Caddy não passou na conferência; a antiga foi restaurada"
  fi
fi

# --- 6. Subir ----------------------------------------------------------------
passo "6/7 Subindo a Evolution (a primeira vez baixa ~400 MB)"
cd "$DEST"
docker compose pull -q
docker compose up -d
echo -n "esperando responder em 127.0.0.1:8080"
for _ in $(seq 1 60); do
  if curl -fsS -m 3 http://127.0.0.1:8080/ >/dev/null 2>&1; then echo " ok"; OK=1; break; fi
  echo -n "."
  sleep 3
done
[ "${OK:-0}" = 1 ] || falha "a Evolution não respondeu em 3 minutos: veja 'docker compose -f $DEST/docker-compose.yml logs --tail 50 evolution-api'"
docker stats --no-stream --format 'table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}' evolution-api evolution-postgres

# --- 7. O que vai no backend --------------------------------------------------
passo "7/7 Linhas para o .env do backend"
API_KEY="$(grep -E '^AUTHENTICATION_API_KEY=' "$DEST/.env" | cut -d= -f2-)"
WEBHOOK_SECRET="$(grep -E '^APPCASAL_WEBHOOK_SECRET=' "$DEST/.env" | cut -d= -f2-)"
cat <<EOF

Acrescente no fim de /srv/appcasal/app/calendario-web/backend/.env
(e depois: systemctl restart appcasal):

# WhatsApp do robô (whatsapp-na-vps)
EVOLUTION_URL=http://127.0.0.1:8080
EVOLUTION_API_KEY=${API_KEY}
EVOLUTION_INSTANCE=appcasal
WHATSAPP_WEBHOOK_SECRET=${WEBHOOK_SECRET}
WHATSAPP_WEBHOOK_URL=http://172.31.240.1:${APP_PORT}/api/bot/whatsapp
WHATSAPP_TEAM=principal

Os segredos ficam guardados em $DEST/.env (só o root lê).
Próximo passo: ROTEIRO.md, passo 4 (conferir) e passo 5 (parear pelo app).
EOF
