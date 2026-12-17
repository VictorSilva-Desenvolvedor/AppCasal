# Origem — writing-plans

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| obra/superpowers | skills/writing-plans | 22f0b46 | MIT | base |
| EveryInc/compound-engineering-plugin | skills/ce-plan | 173bd33 | MIT | fundida (modos Direct/Chat/Durable, deepening, agentes) |
| glittercowboy/taches-cc-resources | skills/create-plans | 1757615 | MIT | fundida (modo projeto) |
| ayoubben18/ab-method | .agents/skills/critique-plan | 93fdad3 | MIT | fundida (etapa de crítica) |

## Paridade
| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Overview: plano para engenheiro sem contexto; documentar decisões (arquivos, nomes, valores, testes) | superpowers | SKILL.md § Overview | mantido | texto já calibrado; preservado na íntegra |
| 2 | DRY, YAGNI, TDD, commits frequentes | superpowers | SKILL.md § Overview | mantido | princípio central, sem perda |
| 3 | Anunciar uso da skill no início | superpowers | SKILL.md § Overview | mantido | frase de anúncio mantida |
| 4 | Contexto: worktree criado pela skill de worktrees | superpowers | SKILL.md § Overview | generalizado | superpowers:using-git-worktrees → `using-git-worktrees` |
| 5 | Local padrão docs/superpowers/plans/ (preferência do usuário vence) | superpowers | SKILL.md § Overview | generalizado | → docs/plans/ ou convenção do projeto |
| 6 | Scope check: dividir spec com subsistemas independentes | superpowers | SKILL.md § Durable plan workflow 2 | melhorado | + critério de pronto |
| 7 | File structure: unidades com fronteira e interface claras | superpowers | SKILL.md § Durable plan workflow 4 | mantido | regra preservada |
| 8 | Arquivos menores e focados (contexto) | superpowers | SKILL.md § Durable plan workflow 4 | mantido | regra preservada |
| 9 | Arquivos que mudam juntos ficam juntos; dividir por responsabilidade | superpowers | SKILL.md § Durable plan workflow 4 | mantido | regra preservada |
| 10 | Seguir padrões existentes; split razoável se arquivo cresceu | superpowers | SKILL.md § Durable plan workflow 4 | melhorado | + critério de pronto (mapa de arquivos) |
| 11 | Task right-sizing: menor unidade com ciclo de teste e gate de revisor | superpowers | SKILL.md § Task right-sizing | mantido | texto preservado |
| 12 | Step granularity: um passo = uma ação verificável (5 exemplos) | superpowers | SKILL.md § Task right-sizing | melhorado | + 2–5 min explícito e orçamento de contexto da taches |
| 13 | Header obrigatório: Goal, Architecture, Tech Stack, Spec | superpowers | SKILL.md § Plan document header | generalizado | sub-skills superpowers → `executing-plans` (modos) |
| 14 | Global Constraints com valores literais do spec | superpowers | SKILL.md § Plan document header | mantido | preservado |
| 15 | Review Focus: 5 classes de entrada não cobertas | superpowers | SKILL.md § Plan document header | mantido | preservado |
| 16 | Task structure: Files Create/Modify/Test com linhas | superpowers | SKILL.md § Task structure | mantido | preservado |
| 17 | Interfaces Consumes/Produces | superpowers | SKILL.md § Task structure | mantido | preservado |
| 18 | Passos 1–5 (teste falho, rodar, implementar, rodar, commit) com comandos e saída esperada | superpowers | SKILL.md § Task structure | melhorado | commit com escopo Conventional Commits + nota de política de autoria |
| 19 | What a step contains: teste, código, verificação, referência | superpowers | SKILL.md § What a step contains | mantido | preservado |
| 20 | Plano maior que o código = transcrição; linhas que não decidem nada | superpowers | SKILL.md § What a step contains | melhorado | + tabela ruim × bom |
| 21 | Self-review 1: cobertura do spec | superpowers | SKILL.md § Self-review | mantido | preservado |
| 22 | Self-review 2: step scan | superpowers | SKILL.md § Self-review | mantido | preservado |
| 23 | Self-review 3: consistência de tipos (exemplo clearLayers) | superpowers | SKILL.md § Self-review | mantido | preservado |
| 24 | Self-review 4: Review Focus | superpowers | SKILL.md § Self-review | mantido | preservado |
| 25 | Self-review 5: proporção | superpowers | SKILL.md § Self-review | mantido | preservado |
| 26 | Corrigir inline, sem re-revisão | superpowers | SKILL.md § Self-review | mantido | preservado |
| 27 | Handoff: pedir revisão; método já fornecido vs não | superpowers | SKILL.md § Execution handoff | mantido | preservado |
| 28 | Opções Subagent-driven × Native com recomendação justificada | superpowers | SKILL.md § Execution handoff | generalizado | sub-skills → modos de `executing-plans`; + fallback sem subagente |
| 29 | Outcome: WHAT (brainstorm) / HOW (plan) / execute (work) | compound ce-plan | SKILL.md § Overview | generalizado | nomes ce-* → brainstorming/writing-plans/executing-plans |
| 30 | Pesquisar, decidir e escrever — nunca implementar | compound ce-plan | SKILL.md § Overview | mantido | regra forte preservada |
| 31 | Invocação explícita sempre produz plano | compound ce-plan | SKILL.md § Choose the mode first | mantido | preservado |
| 32 | Mandatory completion contract (menu apresentado e ação executada) | compound ce-plan | SKILL.md § Execution handoff | fundido | fundido ao handoff da superpowers |
| 33 | Interaction method: uma pergunta por vez, ferramenta do host ou números; sim aceita a recomendação | compound ce-plan | SKILL.md § Interaction | generalizado | agnóstico de ferramenta |
| 34 | Output contract Direct/Chat brief/Durable e pinos de Durable | compound ce-plan | SKILL.md § Choose the mode first | melhorado | + fluxograma dot e tabela de pronto |
| 35 | Fase 0: output-mode, resume, intake | compound ce-plan | reference/deep/output-mode.md, resume.md, intake.md | generalizado | cópia adaptada; nomes de plugin trocados |
| 36 | Fases 1–4: research, structure, plan-sections | compound ce-plan | reference/deep/research.md, structure.md, plan-sections.md | generalizado | cópia adaptada + nota de portabilidade |
| 37 | Fase 5: final-review, reasoning-elevation, plan-handoff | compound ce-plan | reference/deep/*.md; SKILL.md § Durable plan workflow 8–9 | generalizado | cópia adaptada |
| 38 | Pipeline: settled-decision-invalidated | compound ce-plan | SKILL.md § Execution handoff | mantido | regra preservada |
| 39 | Referência obrigatória ilegível → blocked com recovery_path | compound ce-plan | SKILL.md § Execution handoff | mantido | preservado |
| 40 | references/approach-altitude.md — approach altitude explícita/proativa | compound ce-plan | reference/deep/approach-altitude.md | generalizado | cópia integral; ce-* → nomes do roadmap |
| 41 | references/bakeoff.md — bakeoff de planos | compound ce-plan | reference/deep/bakeoff.md | generalizado | cópia integral; ce-* → nomes do roadmap |
| 42 | references/deepening-workflow.md — deepening 5.3.3–5.3.7 | compound ce-plan | reference/deep/deepening-workflow.md | generalizado | cópia integral; ce-* → nomes do roadmap |
| 43 | references/final-review.md — revisão pré-escrita e confidence check | compound ce-plan | reference/deep/final-review.md | generalizado | cópia integral; ce-* → nomes do roadmap |
| 44 | references/html-rendering.md — renderização HTML | compound ce-plan | reference/deep/html-rendering.md | generalizado | cópia integral; ce-* → nomes do roadmap |
| 45 | references/intake.md — fonte, bloqueios, profundidade, síntese de escopo | compound ce-plan | reference/deep/intake.md | generalizado | cópia integral; ce-* → nomes do roadmap |
| 46 | references/markdown-rendering.md — renderização markdown | compound ce-plan | reference/deep/markdown-rendering.md | generalizado | cópia integral; ce-* → nomes do roadmap |
| 47 | references/output-contracts.md — Direct e Chat brief | compound ce-plan | reference/deep/output-contracts.md | generalizado | cópia integral; ce-* → nomes do roadmap |
| 48 | references/output-mode.md — tokens output:, renderer, local do artefato | compound ce-plan | reference/deep/output-mode.md | generalizado | cópia integral; ce-* → nomes do roadmap |
| 49 | references/plan-handoff.md — doc review e menu 5.4 | compound ce-plan | reference/deep/plan-handoff.md | generalizado | cópia integral; ce-* → nomes do roadmap |
| 50 | references/plan-sections.md — catálogo de seções | compound ce-plan | reference/deep/plan-sections.md | generalizado | cópia integral; ce-* → nomes do roadmap; + nota de portabilidade dos scripts do plugin |
| 51 | references/publishing.md — publicação/compartilhamento | compound ce-plan | reference/deep/publishing.md | generalizado | cópia integral; ce-* → nomes do roadmap |
| 52 | references/reasoning-elevation.md — elevação de modelo | compound ce-plan | reference/deep/reasoning-elevation.md | generalizado | cópia integral; ce-* → nomes do roadmap; + nota de portabilidade dos scripts do plugin |
| 53 | references/research.md — pesquisa e packs | compound ce-plan | reference/deep/research.md | generalizado | cópia integral; ce-* → nomes do roadmap; + nota de portabilidade dos scripts do plugin |
| 54 | references/resume.md — resume/deepen/altitude/domínio | compound ce-plan | reference/deep/resume.md | generalizado | cópia integral; ce-* → nomes do roadmap |
| 55 | references/settled-decisions.md — decisões assentadas | compound ce-plan | reference/deep/settled-decisions.md | generalizado | cópia integral; ce-* → nomes do roadmap |
| 56 | references/structure.md — estrutura e unidades | compound ce-plan | reference/deep/structure.md | generalizado | cópia integral; ce-* → nomes do roadmap |
| 57 | references/synthesis-summary.md — síntese de escopo | compound ce-plan | reference/deep/synthesis-summary.md | generalizado | cópia integral; ce-* → nomes do roadmap |
| 58 | references/universal-planning.md — planejamento não-software | compound ce-plan | reference/deep/universal-planning.md | generalizado | cópia integral; ce-* → nomes do roadmap |
| 59 | references/agents/agent-native-planning-strategist.md — prompt de subagente | compound ce-plan | reference/agents/agent-native-planning-strategist.md | generalizado | + nota de despacho sem subagente; Packs → regras do projeto |
| 60 | references/agents/architecture-strategist.md — prompt de subagente | compound ce-plan | reference/agents/architecture-strategist.md | generalizado | + nota de despacho sem subagente; Packs → regras do projeto |
| 61 | references/agents/best-practices-researcher.md — prompt de subagente | compound ce-plan | reference/agents/best-practices-researcher.md | generalizado | + nota de despacho sem subagente; Packs → regras do projeto |
| 62 | references/agents/data-integrity-guardian.md — prompt de subagente | compound ce-plan | reference/agents/data-integrity-guardian.md | generalizado | + nota de despacho sem subagente; Packs → regras do projeto |
| 63 | references/agents/framework-docs-researcher.md — prompt de subagente | compound ce-plan | reference/agents/framework-docs-researcher.md | generalizado | + nota de despacho sem subagente; Packs → regras do projeto |
| 64 | references/agents/git-history-analyzer.md — prompt de subagente | compound ce-plan | reference/agents/git-history-analyzer.md | generalizado | + nota de despacho sem subagente; Packs → regras do projeto |
| 65 | references/agents/learnings-researcher.md — prompt de subagente | compound ce-plan | reference/agents/learnings-researcher.md | generalizado | + nota de despacho sem subagente; Packs → regras do projeto |
| 66 | references/agents/pattern-recognition-specialist.md — prompt de subagente | compound ce-plan | reference/agents/pattern-recognition-specialist.md | generalizado | + nota de despacho sem subagente; Packs → regras do projeto |
| 67 | references/agents/performance-oracle.md — prompt de subagente | compound ce-plan | reference/agents/performance-oracle.md | generalizado | + nota de despacho sem subagente; Packs → regras do projeto |
| 68 | references/agents/repo-research-analyst.md — prompt de subagente | compound ce-plan | reference/agents/repo-research-analyst.md | generalizado | + nota de despacho sem subagente; Packs → regras do projeto |
| 69 | references/agents/security-sentinel.md — prompt de subagente | compound ce-plan | reference/agents/security-sentinel.md | generalizado | + nota de despacho sem subagente; Packs → regras do projeto |
| 70 | references/agents/slack-researcher.md — prompt de subagente | compound ce-plan | reference/agents/slack-researcher.md | generalizado | + nota de despacho sem subagente; Packs → regras do projeto |
| 71 | references/agents/spec-flow-analyzer.md — prompt de subagente | compound ce-plan | reference/agents/spec-flow-analyzer.md | generalizado | + nota de despacho sem subagente; Packs → regras do projeto |
| 72 | references/agents/web-researcher.md — prompt de subagente | compound ce-plan | reference/agents/web-researcher.md | generalizado | + nota de despacho sem subagente; Packs → regras do projeto |
| 73 | scripts/peer-job-runner.py (infraestrutura do plugin) | compound ce-plan | reference/deep/reasoning-elevation.md, research.md, plan-sections.md (nota de portabilidade) | generalizado | não copiado (programa do plugin); instalação + receita genérica com outra CLI documentadas |
| 74 | scripts/packs-resolve.py (infraestrutura do plugin) | compound ce-plan | reference/deep/reasoning-elevation.md, research.md, plan-sections.md (nota de portabilidade) | generalizado | não copiado (programa do plugin); instalação + receita genérica com outra CLI documentadas |
| 75 | scripts/elevation-dispatch.sh (infraestrutura do plugin) | compound ce-plan | reference/deep/reasoning-elevation.md, research.md, plan-sections.md (nota de portabilidade) | generalizado | não copiado (programa do plugin); instalação + receita genérica com outra CLI documentadas |
| 76 | Princípio solo developer + agente | taches create-plans | reference/project/overview.md; SKILL.md § Project mode | generalizado | Claude → agente; AskUserQuestion → ferramenta do host ou chat; /run-plan → `executing-plans` |
| 77 | Plans are prompts | taches create-plans | reference/project/overview.md; SKILL.md § Project mode | generalizado | Claude → agente; AskUserQuestion → ferramenta do host ou chat; /run-plan → `executing-plans` |
| 78 | Scope control ~50% de contexto e curva de degradação | taches create-plans | reference/project/overview.md; SKILL.md § Project mode | generalizado | Claude → agente; AskUserQuestion → ferramenta do host ou chat; /run-plan → `executing-plans` |
| 79 | 2–3 tarefas por plano, planos atômicos | taches create-plans | reference/project/overview.md; SKILL.md § Project mode | generalizado | Claude → agente; AskUserQuestion → ferramenta do host ou chat; /run-plan → `executing-plans` |
| 80 | Checkpoints human-verify/decision/human-action; automatizar tudo que tem CLI | taches create-plans | reference/project/overview.md; SKILL.md § Project mode | generalizado | Claude → agente; AskUserQuestion → ferramenta do host ou chat; /run-plan → `executing-plans` |
| 81 | 5 regras de desvio | taches create-plans | reference/project/overview.md; SKILL.md § Project mode | generalizado | Claude → agente; AskUserQuestion → ferramenta do host ou chat; /run-plan → `executing-plans` |
| 82 | Ship fast iterate fast; marcos | taches create-plans | reference/project/overview.md; SKILL.md § Project mode | generalizado | Claude → agente; AskUserQuestion → ferramenta do host ou chat; /run-plan → `executing-plans` |
| 83 | Anti-enterprise patterns | taches create-plans | reference/project/overview.md; SKILL.md § Project mode | generalizado | Claude → agente; AskUserQuestion → ferramenta do host ou chat; /run-plan → `executing-plans` |
| 84 | Context awareness 25/15/10% | taches create-plans | reference/project/overview.md; SKILL.md § Project mode | generalizado | Claude → agente; AskUserQuestion → ferramenta do host ou chat; /run-plan → `executing-plans` |
| 85 | User gates obrigatórios | taches create-plans | reference/project/overview.md; SKILL.md § Project mode | generalizado | Claude → agente; AskUserQuestion → ferramenta do host ou chat; /run-plan → `executing-plans` |
| 86 | Git versioning: commitar resultados | taches create-plans | reference/project/overview.md; SKILL.md § Project mode | generalizado | Claude → agente; AskUserQuestion → ferramenta do host ou chat; /run-plan → `executing-plans` |
| 87 | Context scan (git, .planning, continue-here) | taches create-plans | reference/project/overview.md; SKILL.md § Project mode | generalizado | Claude → agente; AskUserQuestion → ferramenta do host ou chat; /run-plan → `executing-plans` |
| 88 | Domain expertise: inferência e carregamento seletivo | taches create-plans | reference/project/overview.md; SKILL.md § Project mode | generalizado | Claude → agente; AskUserQuestion → ferramenta do host ou chat; /run-plan → `executing-plans` |
| 89 | Intake contextual (3 menus) | taches create-plans | reference/project/overview.md; SKILL.md § Project mode | generalizado | Claude → agente; AskUserQuestion → ferramenta do host ou chat; /run-plan → `executing-plans` |
| 90 | Tabela de roteamento | taches create-plans | reference/project/overview.md; SKILL.md § Project mode | generalizado | Claude → agente; AskUserQuestion → ferramenta do host ou chat; /run-plan → `executing-plans` |
| 91 | Hierarquia BRIEF→ROADMAP→RESEARCH→FINDINGS→PLAN→SUMMARY | taches create-plans | reference/project/overview.md; SKILL.md § Project mode | generalizado | Claude → agente; AskUserQuestion → ferramenta do host ou chat; /run-plan → `executing-plans` |
| 92 | Estrutura .planning/ e convenção de nomes | taches create-plans | reference/project/overview.md; SKILL.md § Project mode | generalizado | Claude → agente; AskUserQuestion → ferramenta do host ou chat; /run-plan → `executing-plans` |
| 93 | Success criteria | taches create-plans | reference/project/overview.md; SKILL.md § Project mode | generalizado | Claude → agente; AskUserQuestion → ferramenta do host ou chat; /run-plan → `executing-plans` |
| 94 | README.md | taches create-plans | reference/project/README-overview.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 95 | references/checkpoints.md | taches create-plans | reference/project/checkpoints.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 96 | references/cli-automation.md | taches create-plans | reference/project/cli-automation.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 97 | references/context-management.md | taches create-plans | reference/project/context-management.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 98 | references/domain-expertise.md | taches create-plans | reference/project/domain-expertise.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 99 | references/git-integration.md | taches create-plans | reference/project/git-integration.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 100 | references/hierarchy-rules.md | taches create-plans | reference/project/hierarchy-rules.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 101 | references/milestone-management.md | taches create-plans | reference/project/milestone-management.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 102 | references/plan-format.md | taches create-plans | reference/project/plan-format.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 103 | references/research-pitfalls.md | taches create-plans | reference/project/research-pitfalls.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 104 | references/scope-estimation.md | taches create-plans | reference/project/scope-estimation.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 105 | references/user-gates.md | taches create-plans | reference/project/user-gates.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 106 | workflows/complete-milestone.md | taches create-plans | reference/project/workflows/complete-milestone.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 107 | workflows/create-brief.md | taches create-plans | reference/project/workflows/create-brief.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 108 | workflows/create-roadmap.md | taches create-plans | reference/project/workflows/create-roadmap.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 109 | workflows/execute-phase.md | taches create-plans | reference/project/workflows/execute-phase.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 110 | workflows/get-guidance.md | taches create-plans | reference/project/workflows/get-guidance.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 111 | workflows/handoff.md | taches create-plans | reference/project/workflows/handoff.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 112 | workflows/plan-chunk.md | taches create-plans | reference/project/workflows/plan-chunk.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 113 | workflows/plan-phase.md | taches create-plans | reference/project/workflows/plan-phase.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 114 | workflows/research-phase.md | taches create-plans | reference/project/workflows/research-phase.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 115 | workflows/resume.md | taches create-plans | reference/project/workflows/resume.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 116 | workflows/transition.md | taches create-plans | reference/project/workflows/transition.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 117 | templates/brief.md | taches create-plans | templates/project/brief.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 118 | templates/continue-here.md | taches create-plans | templates/project/continue-here.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 119 | templates/issues.md | taches create-plans | templates/project/issues.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 120 | templates/milestone.md | taches create-plans | templates/project/milestone.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 121 | templates/phase-prompt.md | taches create-plans | templates/project/phase-prompt.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 122 | templates/research-prompt.md | taches create-plans | templates/project/research-prompt.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 123 | templates/roadmap.md | taches create-plans | templates/project/roadmap.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 124 | templates/summary.md | taches create-plans | templates/project/summary.md | generalizado | cópia integral; caminhos ~/.claude/skills/create-plans → caminhos da skill; /run-plan → `executing-plans`; create-agent-skills → `skill-creator` |
| 125 | Crítico pré-implementação: pushbacks, não sugestões | ab-method critique-plan | reference/critique.md; SKILL.md § Durable plan workflow 7 | mantido | regra já ideal, preservada |
| 126 | Silêncio é o resultado esperado | ab-method critique-plan | reference/critique.md; SKILL.md § Durable plan workflow 7 | mantido | regra já ideal, preservada |
| 127 | Achar o modelo de domínio via índice configurável | ab-method critique-plan | reference/critique.md; SKILL.md § Durable plan workflow 7 | generalizado | caminhos .ab-method e skills ab → genéricos/`code-review`/`brainstorming`; alternativa sem subagente |
| 128 | Carregar glossário, CONTEXT, ADRs, arquitetura; pular ausentes | ab-method critique-plan | reference/critique.md; SKILL.md § Durable plan workflow 7 | generalizado | caminhos .ab-method e skills ab → genéricos/`code-review`/`brainstorming`; alternativa sem subagente |
| 129 | UM crítico read-only em subagente | ab-method critique-plan | reference/critique.md; SKILL.md § Durable plan workflow 7 | generalizado | caminhos .ab-method e skills ab → genéricos/`code-review`/`brainstorming`; alternativa sem subagente |
| 130 | 5 tipos de conflito (terminologia, contexto, ADR, seam, reinvenção) | ab-method critique-plan | reference/critique.md; SKILL.md § Durable plan workflow 7 | melhorado | + tabela e exemplo ruim × bom |
| 131 | Formato What/Conflicts with/Why/Resolution + exemplo archiveOrder | ab-method critique-plan | reference/critique.md; SKILL.md § Durable plan workflow 7 | melhorado | + tabela e exemplo ruim × bom |
| 132 | Pergunta estacionada (UQ-n) não é lacuna | ab-method critique-plan | reference/critique.md; SKILL.md § Durable plan workflow 7 | generalizado | caminhos .ab-method e skills ab → genéricos/`code-review`/`brainstorming`; alternativa sem subagente |
| 133 | Fora de escopo → revisão pós-implementação | ab-method critique-plan | reference/critique.md; SKILL.md § Durable plan workflow 7 | generalizado | caminhos .ab-method e skills ab → genéricos/`code-review`/`brainstorming`; alternativa sem subagente |
| 134 | Aceitar/descartar; ADR para razão estrutural; atualizar CONTEXT | ab-method critique-plan | reference/critique.md; SKILL.md § Durable plan workflow 7 | generalizado | caminhos .ab-method e skills ab → genéricos/`code-review`/`brainstorming`; alternativa sem subagente |
| 135 | Gate de passada única, silencioso por padrão | ab-method critique-plan | reference/critique.md; SKILL.md § Durable plan workflow 7 | mantido | regra já ideal, preservada |

## Melhorias
- Description com o que faz, quando usar e 13 gatilhos.
- Escolha de modo num fluxograma dot e tabela com critério de pronto por modo (Direct, Chat brief, Durable, Projeto, Approach).
- Workflow Durable numerado com critério de pronto por etapa; crítica de domínio vira a etapa 7.
- Tabela ruim × bom para passos que não decidem nada; seção Red flags; seção de verificação com grep.
- Alternativas sem subagente, sem ferramenta de pergunta e sem os scripts do plugin.
- Commits em Conventional Commits e sem assinatura de IA.

- Auditoria (rodada 1): corrigidas frases quebradas pela substituição automática — `the question tool (...)` em título/tabela/frase, "the the document-review pass (...) skill", "the agent Agent SDK", "a fresh the agent session", minúsculas em início de frase; skills do plugin sem equivalente no ROADMAP (`bakeoff`, `pov`, `noslop`, `explain`, `optimize`, `prototype`) viraram capacidade descrita (com `avoid-ai-writing` para o passe anti-slop); LFG → pipeline autônomo genérico; caminhos `references/` de skills de domínio externas voltaram a `references/` (não são arquivos desta skill).

## Decisões de fusão
- superpowers é a base do SKILL.md (texto normativo preservado quase literal).
- ce-plan e create-plans são sistemas grandes; o SKILL.md resume e roteia, e as references vão inteiras para `reference/deep/` e `reference/project/` (templates em `templates/project/`).
- critique-plan é verificador do plano → etapa do workflow (CONTRIBUTING item 5).
- A execução de fase da taches (`execute-phase.md`) fica aqui como parte do modo projeto; `executing-plans` é a rota padrão.
- Divergência: superpowers manda só assinaturas + testes nas tarefas; taches e ce-plan aceitam pseudo-código direcional. Vale a regra da superpowers para tarefas; pseudo-código só para comunicar design.
- Scripts de infraestrutura do compound não copiados (decisão comum do A1).
