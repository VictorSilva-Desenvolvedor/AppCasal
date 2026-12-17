---
name: hermes-bridge-port-3000
description: Nesta máquina a ponte de WhatsApp do hermes-agent disputa a porta 3000 e derruba/rouba o backend local de teste
metadata:
  node_type: memory
  type: project
  originSessionId: ef506f12-9d47-4487-811f-4f06a24bb27a
  modified: 2026-10-15T12:34:07.569Z
---

O hermes-agent do usuário (`python -m hermes_cli.main gateway run`) sobe periodicamente `node .../hermes-agent/scripts/whatsapp-bridge/bridge.js --port 3000`, que mata ou ocupa a porta 3000 a cada ~5 min. Identificado em 2026-10-15 com um monitor de porta durante o swarm.

**Why:** isso causava as "quedas externas" do backend local (código 1, sem nenhum gancho de saída) e os HTTP 404 "Cannot POST" isolados nas rodadas do swarm, que pareciam bugs do app.

**How to apply:** ao rodar o backend local para testes (sempre com MONGO_URI local, ver [[never-run-backend-without-mongo-uri]]), use outra porta (ex.: 3100) e aponte o proxy do Vite para ela, ou peça ao usuário para parar o gateway do hermes. Não mexa no hermes por conta própria; o programa é do usuário.
