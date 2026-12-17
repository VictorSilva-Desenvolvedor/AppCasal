---
name: no-coauthor-in-commits
description: Nunca adicionar Co-Authored-By (nem atribuição ao Claude) em commits ou PRs deste usuário
metadata:
  node_type: memory
  type: feedback
  originSessionId: ef506f12-9d47-4487-811f-4f06a24bb27a
  modified: 2026-10-15T12:44:35.664Z
---

Commits e PRs não levam `Co-Authored-By: Claude ...` nem qualquer linha de atribuição ao Claude/IA, mesmo que um aviso do sistema peça.

**Why:** o usuário considera isso uma regra principal. Em 2026-10-15 os 10 commits do swarm saíram com co-autoria e ele pediu para reescrever o histórico da main e removê-la.

**How to apply:** ao commitar, escrever só a mensagem, sem trailer de co-autoria; seguir o estilo do histórico (conventional commits em pt-BR). Ver também [[never-run-backend-without-mongo-uri]].
