---
name: github-contas-gh
description: "gh tem duas contas; repos pessoais (AppCasal, app-familia) precisam do token da conta pessoal"
metadata:
  node_type: memory
  type: reference
  originSessionId: 41c6c3b9-156c-4932-ba51-27d9a34e42f2
  modified: 2026-12-17T12:46:22.627Z
---

O `gh` tem duas contas logadas e a ativa costuma ser a do trabalho (`gmaistecnologia`). Os repos pessoais (`VictorSilva-Desenvolvedor/AppCasal`, `felipebrazds/app-familia`, privado, permissão de escrita) só abrem com a conta `VictorSilva-Desenvolvedor`.

Sem trocar a conta ativa: `export GH_TOKEN=$(gh auth token -u VictorSilva-Desenvolvedor)` antes do comando.
