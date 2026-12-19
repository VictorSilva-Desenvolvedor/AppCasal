#!/usr/bin/env bash
# =============================================================================
# Medição de 48 horas (whatsapp-na-vps, Missão 18; servidor-na-vps, Missão 17).
# Roda NA VPS, pelo cron, a cada 5 minutos. Só lê: acrescenta uma linha em
#   /var/log/appcasal-medicao.csv
# Colunas: hora, carga de 1 min, núcleo e memória da Evolution e do Postgres,
# memória usada da máquina (MB), estado do WhatsApp, atraso do relógio (ms
# entre o minuto cheio e o fim da rodada da fila de avisos) e duração da
# última rodada da fila (ms).
# Resumo:  bash /opt/appcasal-evolution/medir.sh resumo
# =============================================================================
set -uo pipefail
ARQ=/var/log/appcasal-medicao.csv

if [ "${1:-}" = resumo ]; then
  awk -F, 'NR>1 {
      n++; l+=$2; if ($2>lm) lm=$2
      gsub(/%/,"",$3); e+=$3; if ($3>em) em=$3
      if ($7>mm) mm=$7; m+=$7
      if ($8!="connected") off++
      if ($9!="" && $9>am) am=$9; a+=$9
      if ($10>dm) dm=$10
    } END {
      if (!n) { print "sem linhas"; exit }
      printf "amostras %d\ncarga média %.2f (máx %.2f)\nEvolution núcleo médio %.1f%% (máx %.1f%%)\nmemória da máquina média %d MB (máx %d MB)\nWhatsApp fora de connected: %d amostras\natraso do relógio médio %d ms (máx %d ms)\nrodada da fila máx %d ms\n", n, l/n, lm, e/n, em, m/n, mm, off+0, a/n, am, dm
    }' "$ARQ"
  exit 0
fi

[ -f "$ARQ" ] || echo "hora,carga1,evo_cpu,evo_mem,pg_cpu,pg_mem,maquina_mb,whatsapp,atraso_ms,rodada_ms" > "$ARQ"

hora=$(date -Iseconds)
carga=$(cut -d' ' -f1 /proc/loadavg)
evo=$(docker stats --no-stream --format '{{.CPUPerc}},{{.MemUsage}}' evolution-api 2>/dev/null | awk -F, '{split($2,a," /"); print $1","a[1]}')
pg=$(docker stats --no-stream --format '{{.CPUPerc}},{{.MemUsage}}' evolution-postgres 2>/dev/null | awk -F, '{split($2,a," /"); print $1","a[1]}')
maq=$(free -m | awk '/^Mem:/ {print $3}')
saude=$(curl -s -m 5 http://127.0.0.1:3000/api/health)
estado=$(printf '%s' "$saude" | grep -o '"whatsapp":{"status":"[^"]*"' | sed 's/.*"status":"//; s/"$//')
# "at" da fila: 2026-12-19T16:39:00.045Z -> 45 ms depois do minuto cheio
fila=$(printf '%s' "$saude" | grep -o '"fila-de-avisos":{"at":"[^"]*"' | sed 's/.*"at":"//; s/Z"$//')
atraso=$(printf '%s' "$fila" | awk -F: '{ if (NF==3) printf "%d", $3*1000 }')
rodada=$(printf '%s' "$saude" | grep -o '"lastTickMs":[0-9]*' | cut -d: -f2)

echo "$hora,$carga,${evo:-,},${pg:-,},$maq,${estado:-sem-resposta},$atraso,$rodada" >> "$ARQ"
