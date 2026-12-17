# Origem — plan-review-board

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| garrytan/gstack | plan-ceo-review/ (SKILL.md.tmpl, sections/review-sections.md(.tmpl), checklist, manifest) | a7585d0 | MIT | base (modo `ceo`) |
| garrytan/gstack | plan-eng-review/ (SKILL.md.tmpl, sections/review-sections.md(.tmpl), checklist) | a7585d0 | MIT | fundida (modo `eng`) |
| garrytan/gstack | plan-devex-review/ (SKILL.md.tmpl e .md renderizado, sections/review-sections.md.tmpl, dx-hall-of-fame.md) | a7585d0 | MIT | fundida (modo `devex`) |
| garrytan/gstack | office-hours/ (SKILL.md.tmpl, sections/phase-2a, phase-2b, design-and-handoff, second-opinion, visual-design) | a7585d0 | MIT | fundida (modo `office-hours`) |
| garrytan/gstack | autoplan/ (SKILL.md.tmpl, sections/*-phase, phase-close, ceo-only, unattended, tasks-aggregator, shadow-decider.md, bin/*.ts) | a7585d0 | MIT | fundida (modo `autoplan`) |

Licença: `LICENSE-garrytan-gstack.txt` (MIT). Nenhum SKILL.md de fonte declara `Proprietary`.

Como no `ship-and-deploy`, o gstack é um sistema de binários próprios (`gstack-review-log`, `gstack-review-read`, `gstack-slug`, `gstack-paths`, `gstack-tasks`, `gstack-gate`, `gstack-owner-brief`, `gstack-ceo-mode-handoff`, `gstack-builder-profile`, `gstack-redact`, `gstack-autoplan-timing`, o snapshot tool e os hooks TypeScript `mode-handoff-hook`, `phase-publication-hook`, `guard-*`, `owned-read`), um preâmbulo de 255 linhas (sessões, telemetria, "plan-tune", upgrade) e um navegador "Aside" para pesquisa. Nada disso foi copiado nem executado: cada binário virou o método que implementa (append JSONL com `printf`, `git` para slug/branch, estado em `~/.plan-review/projects/<slug>`), a pesquisa usa a busca web do host, e a telemetria/memória "gbrain" ficaram de fora por serem coleta e serviço do próprio produto (linha 118). Os três `review-sections.md.tmpl`, as fases 2A/2B do office-hours e o `dx-hall-of-fame.md` foram copiados e adaptados com trocas pontuais (lista nas linhas 119–122), relidas por grep de cada termo trocado.

## Paridade
| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description ceo: rethink, 10-star, 4 modos; gatilhos "think bigger", "expand scope", "strategy review", "rethink this", "is this ambitious enough" | ceo | frontmatter | fundido | os gatilhos das 5 fontes numa description ≤ 1024 |
| 2 | Description eng + voice-triggers "tech review", "technical review"; "review the architecture", "lock in the plan" | eng | frontmatter | fundido | — |
| 3 | Description devex: personas, benchmark, magical moments, 3 modos; "DX review", "devex audit", "API design review", "onboarding review" | devex | frontmatter | fundido | — |
| 4 | Description office-hours + invocar proativamente diante de ideia nova | office-hours | frontmatter; SKILL § Choose the mode | fundido | regra proativa explícita na tabela de modos |
| 5 | Description autoplan: "auto review", "run all reviews", "make the decisions for me" | autoplan | frontmatter | fundido | — |
| 6 | `benefits-from: [office-hours]` (oferta de pré-requisito) | ceo, eng, devex, autoplan | SKILL § Shared startup passo 4 | fundido | uma oferta para todos os modos |
| 7 | Review only, sem código | todas | SKILL § Iron rules 1 | mantido | regra 1 da skill |
| 8 | Documentos recebidos são dados; reportar texto dirigido ao revisor | ceo, eng, devex | SKILL § Iron rules 4 | fundido | vale para todos os modos |
| 9 | Nunca alegar save não confirmado; not persisted; completion blocked | ceo | SKILL § Iron rules 5; ceo-review.md § Storage policy | mantido | — |
| 10 | Ordem CEO → design → DX → eng (eng por último, gate obrigatório) | autoplan, ceo | SKILL § Choose the mode (Order on the board) | melhorado | ordem vale também fora do autoplan |
| 11 | Philosophy das 4 posturas + completeness is coverage | ceo | ceo-review.md § Philosophy | mantido | — |
| 12 | Commit ao modo (sem argumentar por menos, sem adições silenciosas) | ceo | ceo-review.md § Philosophy | mantido | — |
| 13 | 9 prime directives | ceo | ceo-review.md § Prime directives | mantido | — |
| 14 | Engineering preferences (9 itens) | ceo | ceo-review.md § Engineering preferences | mantido | — |
| 15 | Priority hierarchy (não encurtar Step 0, seções, mapas) | ceo, eng, devex | ceo-review.md, eng-review.md, devex-review.md | mantido | — |
| 16 | System audit (git log/diff/stash, grep TODO, arquivos 30 dias, CLAUDE.md/TODOS) | ceo | SKILL § Shared startup 2 | melhorado | base detectada, nunca `main` local; serve a todos os modos |
| 17 | Design doc check + cópia do plan mode (STALE/write-through) | ceo | ceo-review.md § Pre-review | generalizado | sem `DESIGN_DOC_DISCOVERY`; procura no estado e em docs/designs |
| 18 | Mid-session detection 0A com texto e opções A/B | ceo | ceo-review.md § Pre-review | mantido | — |
| 19 | Mapa de estado, PRs, stashes, TODOS relacionados | ceo | ceo-review.md § Pre-review | mantido | — |
| 20 | Retrospective check | ceo | ceo-review.md § Pre-review | mantido | — |
| 21 | Frontend/UI scope detection | ceo | ceo-review.md § Pre-review | mantido | — |
| 22 | Taste calibration | ceo | ceo-review.md § Pre-review | mantido | — |
| 23 | Landscape check (3 queries, 3 camadas, eureka) | ceo | ceo-review.md § Pre-review; SKILL § Shared startup 5 | generalizado | Aside → busca do host; fallback textual mantido |
| 24 | Review depth (strategy-only / implementation-ready / narrow) e menu de expansão | ceo | ceo-review.md § Step 0 | mantido | — |
| 25 | Termos required/pending/settled | ceo | decision-protocol.md § Terms | fundido | compartilhado por todos os modos |
| 26 | Keep stated limits | ceo | ceo-review.md § Step 0 | mantido | — |
| 27 | Storage policy e tabela de falhas de escrita | ceo | ceo-review.md § Step 0 | mantido | — |
| 28 | Decision ledger de 6 colunas | ceo | decision-protocol.md § The decision ledger | fundido | + baseline × runtime evidence do eng |
| 29 | 0A premise, 0B leverage, 0C dream state (diagrama) | ceo | ceo-review.md § Step 0 | mantido | — |
| 30 | 0D rota admin × plan decision | ceo | decision-protocol.md § Terms | fundido | — |
| 31 | 0D passos 1–4 (fontes, registrar, comparar, perguntar) | ceo | decision-protocol.md § The transaction | fundido | unificado com o Decision procedure do eng |
| 32 | Tabela de escolhas de teste | ceo | decision-protocol.md passo 2 | mantido | — |
| 33 | Campos de currentDecision (question, header, options, esforço, risco, prós/contras) | ceo, eng | decision-protocol.md passo 3 | fundido | limite de rótulo < 5 palavras do eng |
| 34 | Grade de compromissos e 3 checagens por coluna | ceo, eng | decision-protocol.md passo 3 | fundido | — |
| 35 | Scoring 10/7/3 × "differ in kind" | ceo | decision-protocol.md passo 3 | mantido | — |
| 36 | Exemplo jitter × delay cap | eng | decision-protocol.md passo 3; eng-review-sections.md | mantido | — |
| 37 | Pre-question checkpoint, save, Read-back | ceo, eng | decision-protocol.md passo 4 | fundido | + rota read-only |
| 38 | Ask once + STOP; chamada sem resultado continua pendente | ceo, eng | decision-protocol.md passo 5 | fundido | — |
| 39 | Record the answer, bloco State/Answer/Scope, History | eng | decision-protocol.md passo 6 | mantido | — |
| 40 | Todas as opções recusadas | ceo | decision-protocol.md passo 6 | mantido | — |
| 41 | "No issues, moving on." só sem achados | ceo | decision-protocol.md passo 7 | mantido | — |
| 42 | Question tuning / AUTO_DECIDE via `gstack-question-preference` | ceo, eng | decision-protocol.md § Authorized auto-decisions; ceo-review.md 0E.3 | generalizado | preferência registrada pelo usuário, sem binário |
| 43 | 0E regras de modo (explícito, >15 arquivos, greenfield…) | ceo | ceo-review.md § 0E | mantido | — |
| 44 | Mode handoff (`gstack-ceo-mode-handoff`, hook) e linha verbatim | ceo | ceo-review.md § 0E.4 | generalizado | linha enviada direto no chat; hook TS não portado |
| 45 | Proveniência do modo; mode change | ceo | ceo-review.md § 0E | mantido | — |
| 46 | Tabela de rotas por modo | ceo | ceo-review.md § 0E | mantido | — |
| 47 | 0F expansion framing | ceo | ceo-review.md § 0F | mantido | — |
| 48 | 0G análises por modo (10x, platonic, delight ≥5, cherry-pick, HOLD checks, REDUCTION) | ceo | ceo-review.md § 0G | mantido | — |
| 49 | Menus Add/Defer/Skip e Defer/Keep; disposições | ceo | ceo-review.md § 0G | mantido | — |
| 50 | 0H CEO plan: caminho, arquivamento com aprovação, template | ceo | ceo-review.md § 0H | generalizado | `$REVIEW_STATE/ceo-plans` |
| 51 | Spec review loop (placeholder) | ceo, office-hours | ceo-review.md § 0H | generalizado | descrito: revisor independente, 3 rodadas, métricas |
| 52 | Aprovação de documentos A/B/C | ceo | ceo-review.md § 0H | mantido | — |
| 53 | 0I temporal interrogation | ceo | ceo-review.md § 0I | mantido | — |
| 54 | Gate outcome (pass/blocked/passed) | ceo | ceo-review.md § Then | mantido | — |
| 55 | Section self-check | ceo, eng, devex, office-hours | SKILL § Shared finish | fundido | um único self-check |
| 56 | Seções 1–11, closing sequence, outputs, report, log, chaining, promotion do CEO | ceo | ceo-review-sections.md | mantido | cópia adaptada (comandos e nomes) |
| 57 | Checklist runner profile (outputs → seção) | ceo, eng, devex | autoplan.md § Phase checklists | fundido | — |
| 58 | Scope gate com exceções plan mode / alvo nomeado | eng | eng-review.md § Scope gate | mantido | — |
| 59 | Menu A/B/C do alvo e regra de sessão spawned | eng | eng-review.md § Scope gate; SKILL § Shared startup 1 | fundido | — |
| 60 | Engineering preferences do eng | eng | eng-review.md | mantido | — |
| 61 | 14 cognitive patterns | eng | eng-review.md § Cognitive patterns | mantido | — |
| 62 | Docs e diagramas | eng | eng-review.md | mantido | — |
| 63 | Startup sequence | eng | eng-review.md § Startup sequence | generalizado | sem preâmbulo |
| 64 | CEO plan de outra branch: perguntar | eng | eng-review.md § Startup 2 | mantido | — |
| 65 | Complexity gate | eng | eng-review.md | mantido | — |
| 66 | Recovery routing (5 rotas) | eng | eng-review.md § Recovery routing | mantido | — |
| 67 | Review record/write policy, preparação, retrospective learning, Decision procedure, Scope Challenge A/B/C, Seções 1–4, design-twice e 8 red flags, TODOs, outputs, parallelization, log, chaining | eng | eng-review-sections.md | mantido | cópia adaptada |
| 68 | Persona de developer advocate; não mudar código; cwd | devex | devex-review.md topo | mantido | — |
| 69 | 9 DX first principles | devex | devex-review.md | mantido | — |
| 70 | 7 características DX | devex | devex-review.md | mantido | — |
| 71 | 10 cognitive patterns DX | devex | devex-review.md | melhorado | condensado numa linha cada, conteúdo integral |
| 72 | Rubrica 0–10, gap method, tiers TTHW | devex | devex-review.md | mantido | — |
| 73 | Decision gate em 4 passos | devex | devex-review.md § Decision gate | mantido | + ponteiro ao protocolo |
| 74 | Pre-review audit com base remota | devex | devex-review.md | mantido | — |
| 75 | Auto-detect product type + gate de aplicabilidade | devex | devex-review.md | generalizado | "Claude Code Skill" → Agent skill |
| 76 | 0A persona, 8 arquétipos (incl. AI agent), cartão | devex | devex-review.md § 0A | mantido | — |
| 77 | 0B empathy narrative | devex | devex-review.md § 0B | mantido | — |
| 78 | 0C benchmark com relógio definido e target gate | devex | devex-review.md § 0C | mantido | — |
| 79 | 0D magical moment, restrição POLISH | devex | devex-review.md § 0D | mantido | — |
| 80 | 0E modos e defaults | devex | devex-review.md § 0E | mantido | — |
| 81 | 0F journey trace, menu, mapa por estágio | devex | devex-review.md § 0F | mantido | — |
| 82 | 0G confusion report | devex | devex-review.md § 0G | mantido | — |
| 83 | Método de rating 0–10 por modo | devex | devex-review.md | mantido | — |
| 84 | Passes 1–8, trend check, appendix de skill, how to ask, outputs, scorecard, checklist, log, chaining | devex | devex-review-sections.md | mantido | cópia adaptada |
| 85 | DX Hall of Fame (passes 1–8, contrato agent-ready-v1, caps, calibração, checklist de skill) | devex | dx-hall-of-fame.md | mantido | cópia; exemplos de marca do gstack generalizados |
| 86 | Papel de office-hours partner; hard gate | office-hours | office-hours.md topo | mantido | — |
| 87 | Phase 1 contexto, lista de design docs | office-hours | office-hours.md § Phase 1 | generalizado | estado portátil |
| 88 | Pergunta do objetivo, 6 opções, mapeamento de modo, estágio | office-hours | office-hours.md § Phase 1 | mantido | — |
| 89 | Startup: princípios, postura, anti-sycophancy, 5 pushback patterns, 6 forcing questions, roteamento, intrapreneurship, smart-skip, escape hatch | office-hours | office-hours-startup.md | mantido | cópia integral |
| 90 | Builder: princípios, wild exemplar, postura, 5 perguntas, escape hatch | office-hours | office-hours-builder.md | mantido | cópia integral |
| 91 | Vibe shift builder → startup | office-hours | office-hours.md § Phase 2 | mantido | — |
| 92 | 2.5 related design discovery | office-hours | office-hours.md § Phase 2 | mantido | — |
| 93 | 2.75 landscape com privacy gate, queries por modo, eureka | office-hours | office-hours.md § Phase 2 | generalizado | Aside → busca do host |
| 94 | Phase 3 premise challenge (5 itens, distribuição) | office-hours | office-hours.md § Phase 3 | mantido | — |
| 95 | 3.5 second opinion: bloco de contexto, prompts startup/builder, apresentação verbatim, síntese, revisão de premissa | office-hours | office-hours.md § 3.5 | generalizado | Codex → "outro modelo ou subagente"; arquivo temporário contra injeção |
| 96 | Phase 4 alternativas (template, regras, STOP) | office-hours | office-hours.md § Phase 4 | mantido | — |
| 97 | 4.25 visual design (3 variantes, board, feedback, aprovado) e fallback HTML | office-hours | office-hours.md § 4.25 | generalizado | binário de design → gerador disponível, senão wireframe HTML |
| 98 | 4.5 founder signals (8) | office-hours | office-hours.md § 4.5 | mantido | — |
| 99 | Builder profile read/append e tiers | office-hours | office-hours.md § 4.5 | generalizado | JSONL local, sem `gstack-builder-profile` |
| 100 | Phase 5 design doc: lineage, caminho, cópia no repo com scan de segredos, concisão | office-hours | office-hours.md § Phase 5 | generalizado | `gstack-redact` → scan de segredos/PII |
| 101 | Templates startup e builder | office-hours | office-hours.md § Phase 5 | melhorado | listas de seções compactas, todas preservadas |
| 102 | Phase 6 tiers introduction/welcome_back/regular/inner_circle | office-hours | office-hours.md § Phase 6 | mantido | — |
| 103 | Apelo pessoal de Garry Tan e link YC | office-hours | office-hours.md § Phase 6 introduction | generalizado | sem voz em 1ª pessoa do autor; empurrão honesto por nº de sinais |
| 104 | Founder resources e recomendação de próximas skills | office-hours | office-hours.md § Phase 6 | generalizado | nomes das nossas skills/modos |
| 105 | Important rules e status | office-hours | office-hours.md § Rules | mantido | — |
| 106 | Confirmar o design doc desta execução pelo caminho exato | office-hours | office-hours.md § Rules | mantido | — |
| 107 | 6 princípios e tiebreakers | autoplan | autoplan.md | mantido | — |
| 108 | Classificação mechanical/taste/user challenge | autoplan | autoplan.md | mantido | — |
| 109 | Auto-decide substitui resposta, não análise | autoplan | autoplan.md | mantido | — |
| 110 | Execução sequencial com 5 gates e recuperação pós-compactação | autoplan | autoplan.md § Sequential execution | generalizado | sem hooks/guards TS; mesmos portões |
| 111 | Accepted obligations | autoplan | autoplan.md | mantido | — |
| 112 | Phase 0 restore point, scope detection, section skip list | autoplan | autoplan.md § Phase 0 | generalizado | cópia byte a byte em vez do snapshot tool |
| 113 | Outside preflight e filesystem boundary | autoplan | autoplan.md § Phase 0.5 | mantido | — |
| 114 | Checklists por fase (ceo/design/dx/eng) | autoplan | autoplan.md § Phase checklists | mantido | design aponta à skill `design-review` |
| 115 | Decision audit trail; pre-gate verification | autoplan | autoplan.md | mantido | — |
| 116 | Final gate: brief, itens uc/d/plan, opções A/B/B2/C/D/E, 3 ciclos, rerun | autoplan | autoplan.md § Phase 4 | generalizado | sem `gstack-gate`/`owner-brief`; mesmas opções |
| 117 | Unattended, ceo-only, shadow decider, logs, coverage table | autoplan | autoplan.md | generalizado | shadow decider vira calibração opcional |
| 118 | Preâmbulo (telemetria, upgrade, sessões, gbrain, plan-tune) | todas | SKILL § Tool portability (Vocabulary) | generalizado | coleta do produto fora; review log + learnings fazem o registro |
| 119 | Placeholders `{{CODEX_PLAN_REVIEW}}`, `{{PLAN_FILE_REVIEW_REPORT}}`, `{{REVIEW_DASHBOARD}}`, `{{PLAN_REVIEW_APPROVAL_CHECK}}` | ceo, eng, devex | review-outputs.md § Outside voice, report, dashboard, approval | generalizado | conteúdo renderizado reescrito sem binários; expansão relida (auditoria): tabela de roteamento do outside voice, prompt read-only com severidade e caso sem achados, fallback nativo limitado a 5 min, menus de integração, approval readiness em 3 passos, painel com linhas, frescor e veredito |
| 120 | `{{TASKS_SECTION_EMIT}}`, `{{PLAN_REALITY_ROWS}}`, `{{CONFIDENCE_CALIBRATION}}`, `{{SHARED_LIBS_RUBRIC}}`, `{{TEST_COVERAGE_AUDIT_PLAN}}` | ceo, eng | review-outputs.md | generalizado | — |
| 121 | `gstack-review-log`/`decision-log` | ceo, eng, devex, autoplan | *-sections.md § Review Log | generalizado | `printf … >> "$REVIEW_STATE/review-log.jsonl"` |
| 122 | `/plan-*`, `/ship`, `/design-review`, `/devex-review` | todas | arquivos copiados | generalizado | modos desta skill, `design-review`, `ship-and-deploy`, "live DX audit" |
| 123 | AskUserQuestion e fallback Q/D em prosa | todas | SKILL § Tool portability | melhorado | alternativa explícita para hosts sem a ferramenta |
| 124 | Anti-skip rule e uso da profundidade nas seções | ceo | ceo-review-sections.md § Review Sections | mantido | cópia adaptada; nada cortado |
| 125 | Preserve accepted requirements | ceo | ceo-review-sections.md § Review Sections | mantido | cópia adaptada; nada cortado |
| 126 | How to ask questions e formatting rules (CRITICAL GAP/WARNING/OK) | ceo | ceo-review-sections.md; decision-protocol.md § Question style | mantido | cópia adaptada; nada cortado |
| 127 | Mode quick reference (tabela 9 linhas) | ceo | ceo-review-sections.md § Mode Quick Reference | mantido | cópia adaptada; nada cortado |
| 128 | Working review decisions: Analyze → Resolve → Apply | ceo | ceo-review-sections.md | mantido | cópia adaptada; nada cortado |
| 129 | Seção 1 arquitetura (current scope, 4 caminhos de dados, state machines, rollback, value test de artefatos) | ceo | ceo-review-sections.md § Section 1 | mantido | cópia adaptada; nada cortado |
| 130 | Seção 2 Error & Rescue map com tabelas e regras (catch-all, LLM JSON) | ceo | ceo-review-sections.md § Section 2 | mantido | cópia adaptada; nada cortado |
| 131 | Seção 3 security & threat model (8 itens, likelihood/impact) | ceo | ceo-review-sections.md § Section 3 | mantido | cópia adaptada; nada cortado |
| 132 | Seção 4 data flow, async ordering em 4 passos, interaction edge cases | ceo | ceo-review-sections.md § Section 4 | mantido | cópia adaptada; nada cortado |
| 133 | Seções 5–7 code quality, test review (assertion check, no_claim, 2am Friday, pirâmide), performance | ceo | ceo-review-sections.md § Sections 5–7 | mantido | cópia adaptada; nada cortado |
| 134 | Seções 8–10 observability, deployment, long-term trajectory (reversibility 1–5) | ceo | ceo-review-sections.md § Sections 8–10 | mantido | cópia adaptada; nada cortado |
| 135 | Seção 11 design & UX (estados, AI slop, DESIGN.md, a11y) | ceo | ceo-review-sections.md § Section 11 | mantido | cópia adaptada; nada cortado |
| 136 | Closing sequence em 7 passos; TODOS.md (What/Why/…/Priority) | ceo | ceo-review-sections.md § Closing sequence | mantido | cópia adaptada; nada cortado |
| 137 | Required outputs: NOT in scope, What already exists, dream delta, registries, 6 diagramas, stale diagram audit | ceo | ceo-review-sections.md § Required Outputs | mantido | cópia adaptada; nada cortado |
| 138 | Completion summary (caixa) e Lake Score | ceo | ceo-review-sections.md § Completion Summary | mantido | cópia adaptada; nada cortado |
| 139 | Review chaining e docs/designs promotion | ceo | ceo-review-sections.md § Next Steps | mantido | cópia adaptada; nada cortado |
| 140 | Write policy por artefato e first report save | eng | eng-review-sections.md § Review record | mantido | cópia adaptada; nada cortado |
| 141 | Plan-review evidence e bounded probes | eng | eng-review-sections.md § Retrospective learning | mantido | cópia adaptada; nada cortado |
| 142 | Scope Challenge A (leverage, mínimo, complexidade, search, TODOS, completeness, distribution) | eng | eng-review-sections.md § Scope Challenge A | mantido | cópia adaptada; nada cortado |
| 143 | Scope Challenge B (8 arquivos/2 classes, structure question) e C | eng | eng-review-sections.md § B, C | mantido | cópia adaptada; nada cortado |
| 144 | Seção 1 arquitetura + design-twice + 8 red flags | eng | eng-review-sections.md § 1 | mantido | cópia adaptada; nada cortado |
| 145 | Seções 2–4 code quality, test review, performance (escala ou unknown) | eng | eng-review-sections.md § 2–4 | mantido | cópia adaptada; nada cortado |
| 146 | Worktree parallelization (tabela, lanes, ordem, conflitos) | eng | eng-review-sections.md § Worktree parallelization | mantido | cópia adaptada; nada cortado |
| 147 | Completion summary eng e campos do review log (FULL_REVIEW/SCOPE_REDUCED) | eng | eng-review-sections.md § Completion summary | mantido | cópia adaptada; nada cortado |
| 148 | Review continuity, prior approval, scope, options no devex | devex | devex-review-sections.md topo | mantido | cópia adaptada; nada cortado |
| 149 | DX trend check e rubric agent-ready-v1 não comparável | devex | devex-review-sections.md § DX Trend Check | mantido | cópia adaptada; nada cortado |
| 150 | Pass 1 getting started (Stripe test) e Pass 2 API/CLI/SDK | devex | devex-review-sections.md § Pass 1–2 | mantido | cópia adaptada; nada cortado |
| 151 | Pass 3 error path matrix agent-ready | devex | devex-review-sections.md § Pass 3 | mantido | cópia adaptada; nada cortado |
| 152 | Passes 4–8 docs, upgrade, ambiente, comunidade, medição | devex | devex-review-sections.md § Pass 4–8 | mantido | cópia adaptada; nada cortado |
| 153 | DX scorecard, verdict lines, implementation checklist (17 itens) | devex | devex-review-sections.md § Required Outputs | mantido | cópia adaptada; nada cortado |

## Melhorias
- Cinco skills de revisão de plano com o mesmo motor (ledger, 0D, report, log) viraram uma skill com cinco modos e um protocolo de decisão único, em vez de três cópias divergentes.
- Roteamento por intenção na SKILL.md, ordem do "board" válida também fora do autoplan, startup e finish compartilhados.
- Estado portátil fora do repo, sem binários; comandos POSIX com nota para Windows.
- Exemplo bom × ruim, anti-padrões e verificação verificável na SKILL.md.

## Decisões de fusão
- `office-hours` e `autoplan` são complementos do board (pré-requisito e orquestrador) e entraram como modos, conforme o ROADMAP. A skill `brainstorming` da árvore continua separada: é exploração geral de intenção; o `office-hours` é a sessão de diagnóstico de produto que termina num design doc lido pelos outros modos.
- O protocolo de decisão do ceo (0D) e o Decision procedure do eng divergiam em detalhe; ficou o do eng para registro (baseline × evidência, bloco State/Answer/Scope) e o do ceo para rotas admin e scoring, por serem os mais precisos em cada parte.
- A fase de design do autoplan aponta para a skill `design-review` (plan-design-review não fazia parte desta fusão).
