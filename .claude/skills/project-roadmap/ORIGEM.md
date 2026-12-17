# Origem — project-roadmap

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| ayoubben18/ab-method | .ab-method/core/create-roadmap.md + .agents/skills/ab-create-roadmap | 93fdad3 | MIT | base (roadmap) |
| ayoubben18/ab-method | .ab-method/core/start-roadmap.md + .agents/skills/ab-start-roadmap | 93fdad3 | MIT | fundida (modo start-roadmap) |
| ayoubben18/ab-method | .agents/skills/reconcile-roadmap/SKILL.md | 93fdad3 | MIT | fundida (modo reconcile) |
| ayoubben18/ab-method | .ab-method/core/create-task.md + .agents/skills/ab-create-task | 93fdad3 | MIT | fundida (modo create-task) |
| ayoubben18/ab-method | .ab-method/core/start-task.md, resume-task.md + skills ab-start-task, ab-resume-task | 93fdad3 | MIT | fundida (executores) |
| ayoubben18/ab-method | .ab-method/core/extend-task.md, extend-goal.md + skills ab-extend-task, ab-extend-goal | 93fdad3 | MIT | fundida (modos extend) |
| ayoubben18/ab-method | .ab-method/rules/communication.md, rules/code.md, structure/index.yaml (seções tasks/goals/roadmaps/relationships) | 93fdad3 | MIT | fundida (regras e layout) |
| automazeio/ccpm | skill/ccpm (SKILL.md, references/*.md, references/scripts/*.sh), README.md, docs/guides/using-ccpm-with-a-database.md | 0bcfabb | MIT | fundida (layout GitHub + scripts + banco) |

Licenças: `LICENSE-ayoubben18-ab-method.txt` e `LICENSE-automazeio-ccpm.txt` (MIT, fusão permitida).

Mudanças em relação às fontes: texto reescrito em inglês nos arquivos de `reference/`; os 13 scripts bash de leitura do ccpm (`lib.sh`, `status`, `standup`, `next`, `blocked`, `in-progress`, `epic-list`, `epic-show`, `epic-status`, `prd-list`, `prd-status`, `search`, `validate`) e `init.sh`/`help.sh` viraram um único `scripts/pm.py` (stdlib, Windows/macOS/Linux) com testes; `neon-branch.sh` copiado com duas trocas (fallback `python3`→`python` em `discover_children`; cabeçalho e coluna "CCPM unit" → "Unit"). Nomes `/ab-*`, `/pm:*`, `ccpm` e skills do ab-method trocados por modos desta skill ou por skills da árvore: grill-with-docs/grill → `brainstorming`; critique-plan → crítica do `writing-plans`; tdd → `test-driven-development`; handoff → `session-handoff`; review-implementation → `code-review`; change-map → `improve-codebase-architecture` (modo change-map); domain-model → `domain-modeling`; ADR → `architecture-decision-records`; create-goal → `spec-writing`; /goal → `ralph-loop`; prototype-ui e sync-architecture → capacidade descrita (sem skill equivalente).

## Paridade
| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description: roadmap de tarefas ordenado por dependência, camada acima de create-task | ab-create-roadmap | frontmatter | fundido | + gatilhos de todas as 9 fontes, 974 caracteres |
| 2 | Descriptions de create/start/resume/extend-task, extend-goal, start-roadmap, reconcile | ab skills | frontmatter; SKILL.md § Modes | fundido | um modo por skill com o que produz |
| 3 | Description ccpm: PRD→epic→issues→agentes; gatilhos "write a PRD", "standup", "what's next/blocked", "start working on issue N" | ccpm SKILL.md | frontmatter | fundido | gatilhos preservados |
| 4 | Não usar para debug, testes, revisão de PR, operações cruas de issue | ccpm SKILL.md | SKILL.md § When to use (tabela de vizinhas) | melhorado | vira tabela "quando usar × vizinhas" com a skill certa |
| 5 | Localizar `.ab-method/`: cópia do projeto vence; bundled só leitura; caminhos relativos à raiz | ab skills (todas) | SKILL.md intro (convenções do projeto primeiro) | generalizado | qualquer índice/convenção do projeto; defaults declarados |
| 6 | Checar `index.yaml` primeiro; nunca hardcode | ab core (todos) | SKILL.md intro; roadmap.md § Remember | generalizado | idem |
| 7 | Forma fractal roadmap→tasks / task→missions | create-roadmap | SKILL.md § The fractal shape; roadmap.md topo | mantido | já era o ideal: diagrama curto |
| 8 | Producer only: create-roadmap não executa | create-roadmap | roadmap.md topo; SKILL.md § Modes | mantido | regra exata |
| 9 | Quando roadmap × create-task × create-goal | create-roadmap | roadmap.md § When a roadmap | melhorado | + exemplo ruim × bom |
| 10 | Grill uma vez, mirando decomposição, breadth-first | create-roadmap §1 | roadmap.md § 1 | generalizado | sem grill-with-docs: pergunta por vez com resposta recomendada |
| 11 | Nomear o destino primeiro; fixa o escopo | create-roadmap §1 | roadmap.md § 1 passo 1 | mantido | já preciso |
| 12 | Perguntas: tarefas discretas, seams, depends-on, independentes | create-roadmap §1 | roadmap.md § 1 passo 2 | mantido | já preciso |
| 13 | Ler UBIQUITOUS_LANGUAGE/CONTEXT para slugs canônicos | create-roadmap §1 | roadmap.md § 1 passo 3 | melhorado | "se existir" |
| 14 | Tarefas grossas, sem missões | create-roadmap §1 | roadmap.md § 1 passo 4 | melhorado | + critério de pronto |
| 15 | Tabela tarefa / decisão aberta / fog / fora de escopo | create-roadmap | roadmap.md § Chart what you can see | mantido | tabela já ideal |
| 16 | Teste decisão × fog: dá para enunciar agora? Não pré-fatiar fog | create-roadmap | roadmap.md § Chart | mantido | regra exata |
| 17 | Fog só em direção ao destino; nada nebuloso é o normal; seções omitidas vazias | create-roadmap | roadmap.md § Chart; SKILL.md § Anti-patterns | mantido | + anti-padrão |
| 18 | UQ pertence à tarefa; decisão aberta ao roadmap; pergunta que muda o grafo nunca é UQ | create-roadmap | roadmap.md § Unresolved questions | mantido | já preciso |
| 19 | Template roadmap.md (Objective, Tasks, Open decisions, Decisions, Not yet specified, Out of scope) | create-roadmap §2 | roadmap.md § 2 | melhorado | exemplo coerente de ponta a ponta (Payments v2) |
| 20 | Regras do grafo: raiz, independentes, DAG (ciclo = fundir), plan/status | create-roadmap §2 | roadmap.md § 2 Graph rules | melhorado | + `pm.py roadmap` detecta ciclo e aresta desconhecida |
| 21 | Status Planning→Ready→In dev→Completed; Ready exige tudo planejado e nenhuma decisão bloqueando | create-roadmap §2 | roadmap.md § 2 | mantido | já preciso |
| 22 | Tipos de decisão grilling/research/prototype/task com "com o usuário?" | create-roadmap §2b | roadmap.md § 2b tabela | generalizado | prototype-ui descrito como variantes HTML descartáveis |
| 23 | No máximo uma decisão grilling/prototype por sessão; research isenta | create-roadmap §2b | roadmap.md § 2b | mantido | + porquê |
| 24 | Ao resolver: ADR/termo/escopo; mover para Decisions apontando; graduar fog; além do destino → Out of scope | create-roadmap §2b | roadmap.md § 2b passos 1–4 | melhorado | aponta skills ADR e domain-modeling |
| 25 | Graduação é ato de planejamento; start-roadmap só reporta candidatos | create-roadmap §2b | roadmap.md § 2b; execution.md start-roadmap passo 2 | mantido | regra exata |
| 26 | Crítica pré-implementação do DAG (critique-plan): pushbacks em forma de grafo; silenciosa | create-roadmap §2.5 | roadmap.md § 2.5 | generalizado | crítica do writing-plans ou passada própria sem subagente |
| 27 | Planejar cada tarefa em ordem topológica, foundational-first | create-roadmap §3 | roadmap.md § 3 | mantido | já preciso |
| 28 | Prompt de create-task semeado com slug, escopo, Objective, deps, roadmap | create-roadmap §3 | roadmap.md § 3 | melhorado | + exemplo de prompt pronto |
| 29 | Sessão nova por tarefa (recomendado) × inline (desencorajado, avisar) | create-roadmap §3 | roadmap.md § 3; SKILL.md § Anti-patterns | mantido | + anti-padrão |
| 30 | Bloco de hand-off (Tasks, Graph, Open decisions, Fog) e quando omitir linhas | create-roadmap §4 | roadmap.md § 4 | mantido | formato preservado |
| 31 | Recomendar reconcile antes de start-roadmap | create-roadmap §4 | roadmap.md § 4 | mantido | link para reconcile.md |
| 32 | Sincronia com create-task (roadmap-aware, flip plan ✅) | create-roadmap; index relationships | roadmap.md § Staying in sync; task.md § 0 | mantido | já preciso |
| 33 | Key Principles / Remember do create-roadmap | create-roadmap | roadmap.md § Remember | mantido | condensado sem perder item |
| 34 | start-roadmap: executor, nunca reformula | start-roadmap | execution.md topo | mantido | tabela dos 3 executores |
| 35 | Identificar roadmap; ler Objective, arestas, plan/status, seções | start-roadmap §1 | execution.md start-roadmap passo 1 | mantido | já preciso |
| 36 | status é dica; tracker é a verdade (inclui done reaberto) | start-roadmap §1 | SKILL.md regra 1; execution.md | melhorado | `pm.py` implementa a regra |
| 37 | Portão de verificação: runnable = plano real + deps feitas + sem decisão bloqueando | start-roadmap §2 | execution.md passo 2; scripts/pm.py `assess` | melhorado | automatizado e testado |
| 38 | Paradas: dep não planejada, decisão bloqueando fronteira, ciclo/aresta inválida (mensagens) | start-roadmap §2 | execution.md passo 2 | mantido | mensagens preservadas |
| 39 | Fog nunca para; run nunca gradua; prefixo parcial ok | start-roadmap §2 | execution.md passo 2 | mantido | já preciso |
| 40 | Anunciar e começar (sem Proceed?); sequencial default, worktrees opt-in | start-roadmap §3 | execution.md passo 3 | melhorado | aponta `using-git-worktrees` |
| 41 | Forma aninhada no Claude, plana no Codex, desconhecido → plana | start-roadmap §4 | execution.md passo 4 | melhorado | + sem subagentes → inline |
| 42 | Por tarefa: in-dev, missões por start-task, nunca prototype-ui, done ao fim | start-roadmap §4 | execution.md passo 4 | mantido | já preciso |
| 43 | Herdado: UQs, review, sync, change-map, limpeza prototype | start-roadmap §4 | execution.md passo 4 | generalizado | skills da árvore |
| 44 | Drift coletado entre tarefas → improve-codebase-architecture/domain-model | start-roadmap §4 | execution.md passo 4 | mantido | nomes da árvore |
| 45 | Worktrees: um por tarefa, merge com suíte completa; merge sujo para | start-roadmap §4 | execution.md passo 4 | mantido | já preciso |
| 46 | Re-execução após extensão (4 passos) | start-roadmap §4b | execution.md passo 5 | mantido | já preciso |
| 47 | Relatórios de conclusão total e parcial | start-roadmap §5 | execution.md passo 6 | mantido | formatos preservados |
| 48 | Falha: para alto, nunca commita vermelho, worktree fica para inspeção | start-roadmap §6 | execution.md passo 7; SKILL.md regra 8 | mantido | já preciso |
| 49 | Reconcile: propósito, silêncio esperado | reconcile-roadmap | reconcile.md topo | mantido | já preciso |
| 50 | Três críticos em três momentos | reconcile-roadmap | reconcile.md § Where it sits | generalizado | nomes da árvore |
| 51 | Read-only, consultivo, standalone | reconcile-roadmap | reconcile.md § Where it sits | mantido | já preciso |
| 52 | Carregar material (roadmap, trackers confirmados, UQs, modelo de domínio); faltantes em silêncio | reconcile-roadmap §2 | reconcile.md passo 2 | melhorado | `pm.py roadmap` confirma trackers |
| 53 | Planejamento parcial: "couldn't check", seam não verificável | reconcile-roadmap §3 | reconcile.md passo 3 | mantido | já preciso |
| 54 | Um subagente reconciler read-only; fan-out por seam opcional | reconcile-roadmap §4 | reconcile.md passo 4 | melhorado | + alternativa sem subagente |
| 55 | 8 classes de discrepância (seam, cobertura, sobreposição, ordem, termos, suposições, mapa × planos, UQ vazando) | reconcile-roadmap §4 | reconcile.md passo 4 itens 1–8 | mantido | lista completa |
| 56 | Formato do achado + exemplo de pushback | reconcile-roadmap §4 | reconcile.md passo 4 | mantido | exemplo preservado |
| 57 | Fora do escopo do crítico | reconcile-roadmap §4 | reconcile.md passo 4 | generalizado | nomes da árvore |
| 58 | Resoluções: emendar tracker, redesenhar aresta, renomear, dispensar (ADR se load-bearing) | reconcile-roadmap §5 | reconcile.md passo 5 | mantido | já preciso |
| 59 | Reportar couldn't-check; resultado limpo em uma linha | reconcile-roadmap §5 | reconcile.md passo 5 | melhorado | + critério de pronto |
| 60 | create-task §0 roadmap-awareness (7 passos, standalone, ambíguo) | create-task | task.md § 0 | mantido | já preciso |
| 61 | §1 grill sempre; cobre framing, escopo, comportamento, restrições, âncoras | create-task | task.md § 1 | generalizado | `brainstorming` |
| 62 | Tangentes → handoff; UQ raro, nunca pelo usuário | create-task §1 | task.md § 1 | generalizado | `session-handoff` |
| 63 | §2 contexto de projeto (glossário, tech-stack, padrões por tópico, legado, ADRs, busca no código) | create-task | task.md § 2 | melhorado | + docs ausentes: seguir pelo código |
| 64 | §3 placement reuse/extend/extract; extração = missão de refactor primeiro | create-task; rules/code.md | task.md § 3; SKILL.md regra 4 | mantido | já preciso |
| 65 | Regras de código: deletion test, sem generalidade especulativa, sem checagens impossíveis, casar com o entorno, comentários só do porquê, legibilidade | rules/code.md | task.md § 3 | mantido | todas as regras listadas |
| 66 | §4 portão de protótipo de UI (quando pular) | create-task | task.md § 4 | generalizado | prototype-ui descrito como capacidade |
| 67 | §5 test plan: só regras de domínio, fluxos críticos, bugs; fronteira e missão | create-task | task.md § 5 | mantido | já preciso |
| 68 | §6 template do tracker | create-task | task.md § 6 | mantido | exemplo preservado |
| 69 | Regras de missão (uma linha, verify, backend primeiro, ⚠️ UQ, sem docs) e status flow | create-task §6 | task.md § 6 | melhorado | + exemplo ruim × bom; untagged = test |
| 70 | §7 grupos [pp-x] só com sim | create-task | task.md § 7; SKILL.md regra 7 | mantido | já preciso |
| 71 | §8 critique-plan + change-map planned (nunca editado) | create-task | task.md § 8 | generalizado | skills da árvore |
| 72 | §9 confirmar (missões, placement, test plan, blast radius, placeholders) | create-task | task.md § 9 | melhorado | + critério de pronto |
| 73 | §10 executar: verify test (TDD primeiro), verify build, toda missão (UQ, UI spec, focados, subagente, resumo, CLAUDE.md, perguntar) | create-task | task.md § 10 | melhorado | CLAUDE.md/AGENTS.md |
| 74 | Execução de grupo paralelo (5 passos; pai único escritor) | create-task §10 | task.md § 10 Parallel group | melhorado | + alternativa sem subagentes; `dispatching-parallel-agents` |
| 75 | §11 pós-implementação (suíte, review, sync in-place, change-map actual, apagar prototype, Completed) | create-task | task.md § 11 | generalizado | `code-review`; sync descrito |
| 76 | UQs abertos não bloqueiam conclusão | create-task §11 | task.md § 11; SKILL.md regra 6 | mantido | já preciso |
| 77 | Formato de unresolved-questions.md (Marker, placeholder, If the answer differs) | create-task, extend-task, index.yaml | task.md § Unresolved questions | melhorado | template explícito (o formato da fonte vive no grill-with-docs, fora desta fusão) |
| 78 | resume-task: identificar, ler tracker, tela de retomada, pp-x é permissão | resume-task §1–3 | execution.md resume-task 1 | mantido | formato preservado |
| 79 | UQs abertos: perguntar uma vez, resolver ou seguir | resume-task §3 | execution.md resume-task 2 | mantido | mensagem preservada |
| 80 | TDD primeiro só para verify test | resume-task §4 | execution.md resume-task 3 | mantido | já preciso |
| 81 | Contexto e execução da missão; grupo aprovado | resume-task §5–6 | execution.md resume-task 4–5 | mantido | já preciso |
| 82 | Conclusão, review interativo, change-map actual com drift walk | resume-task §7–9 | execution.md resume-task 6–7 | generalizado | skills da árvore |
| 83 | start-task: propósito; quando usar × resume-task | start-task | execution.md tabela | mantido | tabela dos executores |
| 84 | Portões: vagueza, UQ não é vagueza, sem prototipagem | start-task §2 | execution.md start-task | mantido | já preciso |
| 85 | Anúncio e início imediato | start-task §3 | execution.md start-task | mantido | formato preservado |
| 86 | Carregar TDD e contexto uma vez; git log | start-task §4 | execution.md Shared + start-task | mantido | já preciso |
| 87 | Prompt do subagente sequencial (8 itens); subagente atualiza o tracker | start-task §5 | execution.md start-task loop | melhorado | + alternativa inline |
| 88 | Grupo: irmãos não escrevem tracker | start-task §5 | execution.md start-task loop | mantido | já preciso |
| 89 | Verificar, vermelho para, commitar por missão/grupo | start-task §5 | execution.md start-task loop | mantido | exemplos de mensagem preservados |
| 90 | 5a suíte completa; 5b review autônomo; 5c sync autônomo; 5d change-map actual | start-task §5a–d | execution.md After the last mission 1–4 | generalizado | `code-review`; sync descrito |
| 91 | Conclusão e relatório (Drift, Black boxes) | start-task §6 | execution.md After 5 | mantido | formato preservado |
| 92 | Falha: parar alto | start-task §7 | execution.md start-task falha | mantido | já preciso |
| 93 | extend-task: identificar, mostrar missões | extend-task §1–2 | extend.md passo 1 | mantido | já preciso |
| 94 | Resolver UQ: grill, dimensionar troca (constante × trabalho real), fechar, ADR | extend-task §2.5 | extend.md passo 2 | mantido | já preciso |
| 95 | Requisitos e planejamento (placement, test plan, protótipo) | extend-task §3–3.5 | extend.md passos 3–4 | mantido | já preciso |
| 96 | Anexar missões + pp-x em grupo pendente | extend-task §4 | extend.md passo 5 | mantido | exemplo preservado |
| 97 | Status e reabrir no roadmap (downstream não reabre) | extend-task §5 | extend.md passo 6 | mantido | já preciso |
| 98 | Crítica das novas missões; bloco datado de change-map, original nunca editado | extend-task §5.5–5.6 | extend.md passos 7–8 | mantido | já preciso |
| 99 | Confirmar; standalone × roadmap | extend-task §6 | extend.md passo 9 | mantido | já preciso |
| 100 | extend-goal: producer; identificar; ler goal.md, tracker, UQs e conferir o código | extend-goal §1–2 | extend.md extend-goal 1–2 | mantido | já preciso |
| 101 | Grill sempre: extensão, novo end state verificável, feedback loops, restrições; black boxes oferecidos | extend-goal §3 | extend.md extend-goal 3 | mantido | critérios de prosseguir preservados |
| 102 | Atualizar goal.md no lugar + Already implemented | extend-goal §4 | extend.md extend-goal 4 | melhorado | + forma do goal.md resumida (vinda do create-goal) |
| 103 | Mesmo progress-tracker; hand-off | extend-goal §5–6 | extend.md extend-goal 5–6 | melhorado | + alternativa sem /goal (`ralph-loop`) |
| 104 | Regras de comunicação (7) | rules/communication.md | SKILL.md regra 10; task.md topo | mantido | todas listadas |
| 105 | Filosofia: requisitos em arquivos; no vibe coding; 5 fases | ccpm SKILL, README | github.md topo | mantido | já preciso |
| 106 | Estrutura de diretórios `.claude/` | ccpm conventions | github.md § Conventions | melhorado | + raiz configurável |
| 107 | Schemas de frontmatter PRD/Epic/Task/Progress | ccpm conventions | github.md § Conventions | mantido | já preciso |
| 108 | Regra de datetime real | ccpm conventions | github.md § Conventions | melhorado | + PowerShell e Python |
| 109 | Padrão de update de campo (sed -i.bak) | ccpm conventions | github.md § Conventions | melhorado | + editor; nota GNU/BSD |
| 110 | Strip frontmatter: awk, nunca o sed GNU que apaga tudo | ccpm conventions, sync | github.md § Conventions; `pm.py body` | melhorado | comando portátil + teste |
| 111 | Repository safety check contra o repo template | ccpm conventions, sync, init | github.md § Conventions | generalizado | template/upstream parametrizado |
| 112 | Auth: não pré-checar | ccpm conventions | github.md § Conventions | mantido | já preciso |
| 113 | Git/worktree: branch epic/, ../epic-<name>, main atualizada, `Issue #N:`, nunca --force | ccpm conventions | github.md § Conventions; SKILL.md regra 9 | mantido | já preciso |
| 114 | Nomes kebab-case, 001.md→número da issue, labels | ccpm conventions, README | github.md § Conventions | mantido | + label bug |
| 115 | Cálculo de progresso do epic | ccpm conventions | github.md § Conventions | mantido | já preciso |
| 116 | PRD: preflight, brainstorm (5 perguntas), template, quality gates, mensagem | ccpm plan.md | github.md § 1 | melhorado | aponta `spec-writing` para a versão profunda |
| 117 | PRD→epic: preflight, template, ≤10 tarefas, reaproveitar, paralelismo; editar | ccpm plan.md | github.md § 1 | mantido | já preciso |
| 118 | Decomposição: preflight, tipos de tarefa, estratégia por tamanho, Task tool | ccpm structure.md | github.md § 2 | melhorado | + sem subagentes |
| 119 | Formato do arquivo de tarefa; numeração; resumo no epic; regras de dependência | ccpm structure.md | github.md § 2 | melhorado | ciclo detectado por `pm.py validate` |
| 120 | Epic sync 6 passos (URL→número, github: imediato, skip já sincronizados, sub-issue, mktemp por agente, renomear, frontmatter, worktree, Neon, mapping) | ccpm sync.md | github.md § 3 | mantido | todos os passos |
| 121 | Issue sync: preflight, formato do comentário, SYNCED marker | ccpm sync.md | github.md § 3 | mantido | já preciso |
| 122 | Fechar issue (6 passos) | ccpm sync.md | github.md § 3 | mantido | já preciso |
| 123 | Merge do epic (preflight, testes, merge, Neon cleanup, worktree, archive, close) | ccpm sync.md | github.md § 3 | melhorado | + confirmar push em main quando o repo exige revisão |
| 124 | Bug contra issue concluída (4 passos, template, Fixes #) | ccpm sync.md | github.md § 3 | melhorado | + `bug-reproduction` |
| 125 | Issues não são atômicas; contexto limpo | ccpm README | github.md § 4 | mantido | já preciso |
| 126 | Análise de issue: preflight, perguntas, streams comuns, template, mensagem | ccpm execute.md | github.md § 4 | mantido | template preservado |
| 127 | Iniciar issue: preflight (5), progress, stream files, brief do agente, assign, execution.md | ccpm execute.md | github.md § 4 | melhorado | brief com regra de banco embutida; sem subagentes |
| 128 | Iniciar epic completo (categorias, conflicts/parallel false, execution-status, próximos) | ccpm execute.md | github.md § 4 | mantido | já preciso |
| 129 | Regras de coordenação entre agentes (6 + arquivos compartilhados) | ccpm execute.md | github.md § 4 | mantido | já preciso |
| 130 | Script-first: tabela de gatilhos → script | ccpm SKILL, track.md | github.md § 5; SKILL.md § Scripts | melhorado | um `pm.py` multiplataforma |
| 131 | Quando scripts falham: explicar só depois de rodar; init se não houver .claude | ccpm track.md | github.md § 5 | mantido | já preciso |
| 132 | lib.sh: is_task_file, is_archive_dir, frontmatter_field/list, is_done, unmet_deps, active_conflicts | ccpm scripts | scripts/pm.py helpers | melhorado | frontmatter lido só no bloco ---; testes |
| 133 | status.sh, standup.sh, next.sh, blocked.sh, in-progress.sh | ccpm scripts | scripts/pm.py | melhorado | mesma lógica; saída sem dependência de bash |
| 134 | epic-list/show/status, prd-list/status, search | ccpm scripts | scripts/pm.py | melhorado | idem; bug `echo -n` do epic-show corrigido |
| 135 | validate.sh (estrutura, órfãos, refs, frontmatter, exit 1) | ccpm scripts | scripts/pm.py validate | melhorado | + detecção de ciclo |
| 136 | init.sh (instala gh, auth, gh-sub-issue, diretórios, labels, CLAUDE.md, banner) | ccpm scripts | scripts/pm.py init; github.md § Conventions | generalizado | não instala com sudo nem cria CLAUDE.md sem pedir; orienta o comando; banner de marca omitido como específico do autor |
| 137 | help.sh (lista de comandos /pm:) | ccpm scripts | scripts/pm.py help | generalizado | comandos desta skill |
| 138 | neon-branch.sh completo | ccpm scripts | scripts/neon-branch.sh | melhorado | fallback python3→python (stub do Windows); `scripts/.gitattributes` força LF no checkout |
| 139 | Guia de banco: o que já isola, um banco por escritor, sem Neon, setup, create, issue, migrations, cleanup, exemplo, comandos, expiração, reset, schema-only, MCP, referências | ccpm database guide | reference/database.md | mantido | todas as seções, condensado |
| 140 | Instalação como Agent Skill / harnesses / v1 | ccpm README | SKILL.md (instalação via árvore) | generalizado | instalação é a do repositório (`skilltree.py instalar`) |
| 141 | Números de "Proven Results"/benchmark | ccpm README | github.md topo | generalizado | resumidas e rotuladas como relato não auditado da fonte |
| 142 | Tabela Local × Remote | ccpm README | github.md topo | mantido | já preciso |

## Melhorias
- Uma skill com 9 modos e dois layouts no lugar de 8 workflows + 1 critic + 1 skill de PM; tabela "quando usar × vizinhas".
- `scripts/pm.py` (stdlib, testado com 14 testes) substitui 15 scripts bash e acrescenta `roadmap`, que aplica o portão do start-roadmap ao `roadmap.md` (estado por tarefa, ciclos, arestas desconhecidas, plano sem tracker).
- Alternativas explícitas para ferramentas sem subagentes, worktrees ou loop de goal.
- Exemplos coerentes (Payments v2), exemplo ruim × bom de missão e de roadmap, seção de verificação.

## Decisões de fusão
- ab-method e ccpm fazem a mesma coisa (decompor trabalho em DAG e executar em paralelo com rastreabilidade): viraram uma skill com dois layouts que compartilham as regras centrais. O layout local (ab-method) é o default por ser mais rigoroso (portão de verificação, UQs, test plan); o GitHub (ccpm) é o modo para equipes.
- reconcile-roadmap entrou como modo (é verificador do roadmap). create-goal ficou em `spec-writing` (rodada 2); aqui só extend-goal, conforme o ROADMAP.
- Divergência de execução paralela: ccpm lança streams em paralelo por padrão; ab-method exige sim do usuário. Venceu o ab-method (regra 7) — paralelismo é permissão, com o ccpm preservado quando invocado ("start the epic").
