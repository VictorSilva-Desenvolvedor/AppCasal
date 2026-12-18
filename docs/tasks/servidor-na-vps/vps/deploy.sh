#!/bin/bash
# Publica a versão do ramo main no servidor e confere a saúde; se falhar,
# volta para a versão anterior. Chamado pelo fluxo do GitHub (chave própria,
# que só pode rodar este script).
set -uo pipefail
APP=/srv/appcasal/app
BACK=$APP/calendario-web/backend
BRANCH=${1:-main}
as_app() { sudo -u appcasal -H bash -c "$1"; }
health() {
  for i in $(seq 1 20); do
    sleep 3
    curl -fsS -m 5 http://127.0.0.1:3000/api/health >/dev/null 2>&1 && return 0
  done
  return 1
}
if [ ! -f $BACK/.env ]; then echo "sem o arquivo de chaves ($BACK/.env): nada publicado"; exit 1; fi
OLD=$(as_app "cd $APP && git rev-parse HEAD")
echo "versão atual: $OLD"
as_app "cd $APP && git fetch -q origin $BRANCH && git checkout -q --detach origin/$BRANCH" || exit 1
NEW=$(as_app "cd $APP && git rev-parse HEAD")
echo "versão nova: $NEW"
as_app "cd $BACK && npm ci --omit=dev --no-audit --no-fund >/dev/null" || { echo 'falha no npm ci'; as_app "cd $APP && git checkout -q --detach $OLD"; exit 1; }
systemctl restart appcasal
if health; then echo "publicado: $NEW"; exit 0; fi
echo 'saúde falhou; voltando para a versão anterior'
as_app "cd $APP && git checkout -q --detach $OLD && cd $BACK && npm ci --omit=dev --no-audit --no-fund >/dev/null"
systemctl restart appcasal
health && echo "voltou para $OLD"
exit 1
