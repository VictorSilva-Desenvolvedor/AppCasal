#!/usr/bin/env bash
# =============================================================================
# Apaga do banco da Evolution toda mensagem com mais de 24 horas.
# whatsapp-na-vps / resumo-no-grupo.
#
# DESLIGADO por padrão: hoje a Evolution não guarda mensagem nenhuma
# (DATABASE_SAVE_DATA_NEW_MESSAGE=false). Só passa a valer se o usuário
# decidir guardar mensagens (a enquete de resumo-no-grupo precisa); aí, as
# conversas privadas do número também são guardadas, porque a Evolution não
# filtra por grupo. Para ligar (ROTEIRO.md, "Se um dia guardar mensagens"):
#
#   echo '17 * * * * root /opt/appcasal-evolution/limpar-mensagens.sh' > /etc/cron.d/appcasal-evolution-limpeza
#
# Roda de hora em hora e não imprime conteúdo, só quantas linhas apagou.
# Tabela e coluna do esquema Prisma da 2.3.8 ("Message", "messageTimestamp" em
# segundos): conferir na instalação com
#   docker exec evolution-postgres psql -U evolution -d evolution -c '\d evolution_api."Message"'
# =============================================================================
set -euo pipefail

SQL='DELETE FROM evolution_api."Message" WHERE "messageTimestamp" < extract(epoch from now() - interval '"'"'24 hours'"'"')::int;'

docker exec evolution-postgres psql -q -U evolution -d evolution -t -c "$SQL" \
  | sed 's/^/limpeza da Evolution: /' | logger -t appcasal-evolution
