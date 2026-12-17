---
name: skilltree-local-skills
description: Onde ficam as skills do usuário (SkillTree) e como instalar no projeto
metadata:
  node_type: memory
  type: reference
  originSessionId: 41c6c3b9-156c-4932-ba51-27d9a34e42f2
  modified: 2026-12-17T12:46:22.577Z
---

As skills do usuário ficam em `C:\Users\victo\Repos\Pessoal\SkillTree\SkillTree` (225 skills, catálogo em `CATALOGO.md`). Instalar no projeto com `python scripts/skilltree.py instalar <nome> --destino <repo>/.claude/skills`.

O "grillme" que o usuário pede é o modo Grill da skill `brainstorming` (`reference/grill.md`): uma pergunta por vez, com briefing e recomendação. As regras em `SkillTree/regras/` pedem 3 opções + custo + 1 recomendação ao perguntar.

Em 2026-12-17 o usuário pediu para pegar dali as skills necessárias para planejar e construir; ver também [[github-contas-gh]].
