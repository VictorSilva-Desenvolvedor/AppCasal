#!/usr/bin/env bash
# =============================================================================
# Conferências da Evolution na VPS (whatsapp-na-vps, UC14 e UC15).
# Roda NA VPS, como root:   bash /opt/appcasal-evolution/conferir.sh
# Só lê: não muda nada.
# =============================================================================
set -uo pipefail

HOST=srv2286044.hstgr.cloud
ok() { echo "  ok   $*"; }
ruim() { echo "  FALHA $*"; FALHOU=1; }
FALHOU=0

echo "1. A Evolution responde dentro da VPS"
curl -fsS -m 5 http://127.0.0.1:8080/ >/dev/null 2>&1 && ok "127.0.0.1:8080" || ruim "127.0.0.1:8080 não responde"

echo "2. A Evolution e o Postgres não escutam para fora"
if ss -ltnH | awk '{print $4}' | grep -Eq '^(0\.0\.0\.0|\[::\]|\*):(8080|5432)$'; then
  ruim "8080 ou 5432 aberta para fora: $(ss -ltnH | awk '{print $4}' | grep -E ':(8080|5432)$' | tr '\n' ' ')"
else
  ok "8080 só em 127.0.0.1; 5432 sem porta publicada"
fi

echo "3. O caminho dos avisos está fechado no endereço público"
code=$(curl -s -o /dev/null -w '%{http_code}' -m 10 -X POST "https://$HOST/api/bot/whatsapp" -H 'Content-Type: application/json' -d '{}')
[ "$code" = 404 ] && ok "https://$HOST/api/bot/whatsapp -> 404" || ruim "https://$HOST/api/bot/whatsapp -> $code (esperado 404)"

echo "4. A Evolution alcança o servidor do app pela rede interna"
code=$(docker exec evolution-api sh -c 'wget -q -S -O /dev/null --post-data="{}" --header="Content-Type: application/json" http://172.31.240.1:3000/api/bot/whatsapp 2>&1 | awk "/^ *HTTP\//{print \$2}" | head -1')
case "$code" in
  401) ok "172.31.240.1:3000 responde (401 sem o segredo, como devia)" ;;
  404) ruim "o servidor do app responde 404: faltam as variáveis do WhatsApp no .env do backend" ;;
  *) ruim "172.31.240.1:3000 -> '${code:-sem resposta}' (bloqueio de portas? serviço appcasal?)" ;;
esac

echo "5. Estado do WhatsApp visto pelo servidor do app"
curl -fsS -m 5 http://127.0.0.1:3000/api/health | grep -o '"whatsapp":[^}]*}' || echo "  (sem o campo whatsapp: variáveis não configuradas)"

echo "6. Núcleo e memória agora"
docker stats --no-stream --format '  {{.Name}}: {{.CPUPerc}} núcleo, {{.MemUsage}}' evolution-api evolution-postgres
free -m | awk '/^Mem:/ { printf "  máquina: %s MB usados de %s MB\n", $3, $2 }'
uptime | sed 's/^/  /'

echo
[ "$FALHOU" = 0 ] && echo "Tudo certo." || { echo "Há falhas acima."; exit 1; }
