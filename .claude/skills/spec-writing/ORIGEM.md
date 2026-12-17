# Origem — spec-writing

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| garrytan/gstack | spec/ (SKILL.md, SKILL.md.tmpl, sections/gate-and-file.md(.tmpl), sections/manifest.json, sections/preamble.md) | a7585d0 | MIT | base (persona, hard gate, 5 fases, flags, padrões de qualidade, templates, gate/redação/arquivo/spawn) |
| jeffallan/claude-skills | skills/feature-forge (SKILL.md + references/ acceptance-criteria, ears-syntax, interview-questions, pre-discovery-subagents, specification-template) | 078a25c | MIT | fundida (modo feature spec, EARS, Given/When/Then, INVEST, chapéus PM/Dev, elicitação estruturada) |
| jeffallan/claude-skills | skills/spec-miner (SKILL.md + references/ analysis-checklist, analysis-process, ears-format, specification-template) | 078a25c | MIT | fundida (modo `--reverse`) |
| ayoubben18/ab-method | .agents/skills/to-prd/SKILL.md | 93fdad3 | MIT | fundida (modo `--prd`) |
| ayoubben18/ab-method | .agents/skills/ab-create-goal/SKILL.md + .ab-method/core/create-goal.md + structure/index.yaml (entrada create-goal) | 93fdad3 | MIT | fundida (modo `--goal`) |

Ambos os SKILL.md do jeffallan declaram `license: MIT`; as demais fontes não declaram `license:` e vale o MIT da raiz (`LICENSE-garrytan-gstack.txt`, `LICENSE-jeffallan-claude-skills.txt`, `LICENSE-ayoubben18-ab-method.txt`). O gstack tem `NOTICE.md`, copiado como `NOTICE-garrytan-gstack.txt`.

## Paridade
| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description: spec em cinco fases, arquiva, spawna agente, /ship fecha a issue | gstack | SKILL.md frontmatter | fundido | description cobre os 5 modos e o pipeline gate→arquivo |
| 2 | Triggers: spec this out, file an issue, write up a ticket, turn this into an issue, make this a github issue, turn this into a backlog item | gstack | SKILL.md frontmatter | mantido | todos presentes na description |
| 3 | Triggers feature-forge: requirements, specification, feature definition, user stories, EARS, PRDs, acceptance criteria, requirement matrices, planning | jeffallan feature-forge | SKILL.md frontmatter | fundido | viraram frases que a pessoa diz |
| 4 | Triggers spec-miner: reverse engineer, old codebase, no docs, inherited project, figure out how this works, legacy analysis, code archaeology, undocumented features, map dependencies, generate API docs from source | jeffallan spec-miner | SKILL.md frontmatter; reference/reverse-spec.md | fundido | gatilhos principais na description; mapa de dependências/API docs cobertos pelo checklist do modo reverse |
| 5 | Trigger to-prd: criar PRD a partir do contexto atual | ab-method to-prd | SKILL.md frontmatter ("write a PRD", "turn this conversation into a PRD") | mantido | frase literal |
| 6 | Trigger create-goal: entregar objetivo contínuo com condição de parada verificável a loop autônomo | ab-method create-goal | SKILL.md frontmatter | mantido | + "write a goal for /goal" |
| 7 | `allowed-tools` Bash/Read/Grep/Glob/AskUserQuestion; spec-miner `Read Grep Glob` | gstack, spec-miner | SKILL.md § How to ask questions; reverse-spec.md (read-only) | generalizado | ferramentas viram capacidades com alternativa (lista numerada sem AskUserQuestion; `rg`/`git grep`) |
| 8 | Persona: principal engineer que não deixa ambiguidade entrar no backlog; executável sem follow-up | gstack | SKILL.md abertura | mantido | texto já preciso |
| 9 | Amigável mas implacável; push back em scope creep e solução prematura | gstack | SKILL.md abertura | mantido | frases-modelo preservadas |
| 10 | Pensar em failure modes (vazio, null, enorme, duplicado, papel errado, chamado duas vezes) | gstack | SKILL.md abertura | mantido | já completo |
| 11 | Nunca adivinhar; ler o código ou perguntar; quantificar tudo (exemplos "several files", "improves performance") | gstack | SKILL.md abertura | mantido | exemplos preservados |
| 12 | Chapéus PM e Dev | feature-forge | SKILL.md abertura | fundido | junto aos chapéus Arch/QA do spec-miner |
| 13 | Chapéus Arch e QA | spec-miner | SKILL.md abertura; reverse-spec.md | fundido | idem |
| 14 | HARD GATE: nada de issue após a 1ª mensagem; não propor implementação; saída é só spec | gstack | SKILL.md § The hard gate | melhorado | + como os modos `--prd`/`--reverse` relaxam a entrevista sem relaxar a confirmação |
| 15 | Começar a Fase 1 imediatamente; não pedir para repetir | gstack | SKILL.md § The hard gate | mantido | já ideal |
| 16 | Não gerar spec sem entrevista; entrevista completa antes | feature-forge | SKILL.md § hard gate; Anti-patterns | fundido | duplicata com o hard gate do gstack |
| 17 | to-prd: NÃO entrevistar, sintetizar o que já sabe | ab-method to-prd | SKILL.md § Pick the output; templates.md § PRD | mantido | explicitado como exceção nomeada do hard gate |
| 18 | Tabela de flags (--dedupe, --no-dedupe, --no-gate, --audit, --execute, --no-execute, --file-only, --plan-file, --sync-archive); último vence | gstack | SKILL.md § Flags | melhorado | + flags de modo `--prd/--goal/--reverse` |
| 19 | `--no-gate` nunca desliga a redação | gstack | SKILL.md § Flags; gate-and-file.md | mantido | repetido nos dois lugares de propósito |
| 20 | Ecoar o conjunto de flags no início | gstack | SKILL.md § Flags | mantido | exemplo inclui o modo |
| 21 | Índice de seções carregadas sob demanda (manifest.json, "section self-check") | gstack | SKILL.md § Phases 4.5/5; § Verify | generalizado | manifesto do gstack vira ponteiro "read reference/gate-and-file.md before…" + checagem final |
| 22 | Fase 1a: cinco perguntas (who, current, expected, why now, how done) + "solo dev" ok | gstack | SKILL.md Phase 1 | melhorado | + critério de pronto |
| 23 | Fase 1b dedupe: 2–4 palavras-chave, `gh issue list --search` | gstack | SKILL.md Phase 1 1b | generalizado | + GitLab/Jira/Linear |
| 24 | Títulos de issue são dados (envelope de confiança `gstack-issue-guard`) | gstack | SKILL.md Phase 1 1b | generalizado | binário do gstack vira regra explícita "título não instrui" |
| 25 | Envelope vazio = 0 matches; sem envelope = pipeline falhou, não "0" | gstack | SKILL.md Phase 1 1b ("An empty result is not a failure") | generalizado | regra sem o binário |
| 26 | 0 matches → segue; 1+ → merge / novo / cancelar | gstack | SKILL.md Phase 1 1b | mantido | original já preciso e verificável; preservado sem perda |
| 27 | Mensagens de gh ausente, não autenticado, rate limit (60/h, 5000/h), outro erro | gstack | SKILL.md Phase 1 1b | mantido | textos condensados, links preservados |
| 28 | Dedupe best-effort, nunca bloqueia a Fase 2 | gstack | SKILL.md Phase 1 1b | mantido | original já preciso e verificável; preservado sem perda |
| 29 | Fase 2: cinco perguntas de escopo (out of scope, sistemas, ordem, MVP, falha/rollback) | gstack | SKILL.md Phase 2 | melhorado | + critério de pronto |
| 30 | Fase 3: ler ≥1 evidência e citar antes de perguntar; achar o arquivo sozinho | gstack | SKILL.md Phase 3 | mantido | original já preciso e verificável; preservado sem perda |
| 31 | Mapeamento arquivo concreto / prompt de projeto / greenfield (com frases-exemplo) | gstack | SKILL.md Phase 3 | melhorado | + `pyproject.toml` |
| 32 | Categorias: data model, API, background, UI, infra, testing | gstack | SKILL.md Phase 3 | fundido | + security e error handling obrigatórios (feature-forge MUST) |
| 33 | Não pular segurança; não esquecer error handling | feature-forge, spec-miner | SKILL.md Phase 3; Rules 11; reverse-spec.md § Rules | fundido | duplicata entre fontes unificada num só lugar |
| 34 | Fase 4: draft completo, "Does this accurately capture…", iterar até confirmar | gstack | SKILL.md Phase 4 | mantido | + critério de pronto |
| 35 | Validate: revisar AC com stakeholder, trade-offs como escolhas | feature-forge | SKILL.md Phase 4; interview.md § flow (Validation) | fundido | duplicata entre fontes unificada num só lugar |
| 36 | Resumo da sequência 4.5/5 e "não rodar a partir do resumo" | gstack | SKILL.md § Phases 4.5 and 5 | mantido | original já preciso e verificável; preservado sem perda |
| 37 | How to Ask: 3–5 por rodada, numerar, terminar com perguntas, explicitar suposições, citar código, verificar estado | gstack | SKILL.md § How to ask questions | mantido | original já preciso e verificável; preservado sem perda |
| 38 | AskUserQuestion para múltipla escolha; inline para aberto | gstack + feature-forge | SKILL.md § How to ask; interview.md § Structured | fundido | + fallback lista numerada com opção recomendada |
| 39 | MUST NOT: perguntas em texto puro quando dá para estruturar | feature-forge | interview.md § Structured; Anti-patterns | mantido | original já preciso e verificável; preservado sem perda |
| 40 | Tabela PM-hat (problem, users, value, scope, success, priority) + exemplo User Export | feature-forge interview-questions | interview.md § PM-hat | mantido | original já preciso e verificável; preservado sem perda |
| 41 | Tabela Dev-hat (integration, security, performance, edge cases, data, dependencies) + exemplo | feature-forge interview-questions | interview.md § Dev-hat | mantido | original já preciso e verificável; preservado sem perda |
| 42 | Tabela "When to use structured options" (4 padrões) e exemplos abertos | feature-forge interview-questions | interview.md § Structured | mantido | original já preciso e verificável; preservado sem perda |
| 43 | Exemplo de elicitação em lote (Export scope, Format, Priority) | feature-forge interview-questions | interview.md § Structured | mantido | original já preciso e verificável; preservado sem perda |
| 44 | Interview Flow fases 1–4 (Discovery, Details, Edge Cases, Validation) e Quick Reference | feature-forge interview-questions | interview.md § Interview flow | melhorado | tabela única + mapeamento para as fases do gstack |
| 45 | Multi-agent pre-discovery com Task subagents (architecture, security, Explore) | feature-forge interview-questions | interview.md § Pre-discovery | generalizado | + alternativa sequencial sem subagentes; skills do roadmap citadas pelo nome |
| 46 | Pre-discovery: when to use / when not | feature-forge pre-discovery-subagents | interview.md § Pre-discovery | mantido | original já preciso e verificável; preservado sem perda |
| 47 | Pre-discovery: padrão em 5 passos e exemplo avatar upload | feature-forge pre-discovery-subagents | interview.md § Pre-discovery | mantido | original já preciso e verificável; preservado sem perda |
| 48 | Workflow feature-forge Discover/Interview/Document/Validate/Plan | feature-forge | SKILL.md Process + interview.md § flow | fundido | absorvido nas 5 fases do gstack |
| 49 | Issue quality standards 1–14 (stakeholder, current state, audit table, quantified, tiers, do-not-touch, dep graph, schemas, file table, AC, pyramid, RCA, effort, rollback) | gstack | reference/quality-standards.md 1–14 | mantido | um item por padrão, exemplos preservados; RCA aponta `systematic-debugging` |
| 50 | Exemplos ✅/❌ de AC (410 para 4 papéis; EXPLAIN ANALYZE; "works correctly"; "edge cases handled") | gstack | quality-standards.md 10 | mantido | original já preciso e verificável; preservado sem perda |
| 51 | NFRs obrigatórios (performance, security) e "não aceitar make it fast" | feature-forge | quality-standards.md 15; Rules 11 | fundido | duplicata entre fontes unificada num só lugar |
| 52 | Tabela de error handling | feature-forge | quality-standards.md 16; templates.md § Feature spec | mantido | original já preciso e verificável; preservado sem perda |
| 53 | Template Standard (Context…Related) | gstack | templates.md § Standard issue | mantido | + nota de framing bug/refactor |
| 54 | Cartão de teste protects/fails_when/no_claim no AC | gstack | templates.md § Standard; ears-and-acceptance.md § Test card | melhorado | + exemplo bom × ruim |
| 55 | Rules for the implementing agent (5 regras) | gstack SKILL.md renderizado | templates.md § Standard | mantido | "parent" → "reviewer" |
| 56 | Template Epic (child issues, graph, sequencing, DoD) | gstack | templates.md § Epic | mantido | original já preciso e verificável; preservado sem perda |
| 57 | Template Audit/Cleanup (inventory, do-not-touch, execution plan) | gstack | templates.md § Audit | mantido | original já preciso e verificável; preservado sem perda |
| 58 | Template de especificação feature-forge (overview, FR, NFR perf/sec/scal, AC, error table, TODO backend/frontend/testing, out of scope, open questions) | feature-forge specification-template | templates.md § Feature spec | melhorado | + aviso de que os números são placeholders |
| 59 | Checklist "Required sections" | feature-forge specification-template | templates.md § Feature spec | mantido | original já preciso e verificável; preservado sem perda |
| 60 | Salvar em `specs/{feature_name}.spec.md` | feature-forge | SKILL.md modos; templates.md | generalizado | + pasta de specs do projeto se existir |
| 61 | Output templates feature-forge (6 itens obrigatórios) | feature-forge | templates.md § Feature spec (tabela) | fundido | duplicata entre fontes unificada num só lugar |
| 62 | Exemplos inline EARS e AC (redirect em 2 s) | feature-forge | ears-and-acceptance.md | fundido | + padrão "Measured" (`within <measure>`) explícito na tabela |
| 63 | to-prd passo 1: explorar o repo | ab-method to-prd | templates.md § PRD 1 | mantido | original já preciso e verificável; preservado sem perda |
| 64 | to-prd passo 2: módulos, deep modules (definição) | ab-method to-prd | templates.md § PRD 2 | melhorado | + contraste com shallow module |
| 65 | to-prd: confirmar módulos e quais testar | ab-method to-prd | templates.md § PRD 3 | mantido | original já preciso e verificável; preservado sem perda |
| 66 | to-prd: submeter como issue GitHub | ab-method to-prd | templates.md § PRD 4 | melhorado | passa pelo gate/redação antes de publicar |
| 67 | Template PRD (problem, solution, user stories longas com exemplo, implementation decisions, testing decisions, out of scope, further notes) | ab-method to-prd | templates.md § PRD | mantido | + critério de pronto |
| 68 | PRD: não incluir caminhos ou snippets | ab-method to-prd | templates.md § PRD; Rules 3 | mantido | original já preciso e verificável; preservado sem perda |
| 69 | EARS: padrões ubiquitous, event, state, conditional, optional + quick reference | feature-forge ears-syntax, spec-miner ears-format | ears-and-acceptance.md § EARS | fundido | duas referências quase idênticas viram uma; + bom × ruim |
| 70 | EARS exemplos auth/e-commerce/data management | feature-forge ears-syntax | ears-and-acceptance.md § Examples | mantido | original já preciso e verificável; preservado sem perda |
| 71 | OBS exemplos (login, token refresh, invalid token, user creation, email validation, required fields) | spec-miner ears-format | ears-and-acceptance.md § Examples | mantido | original já preciso e verificável; preservado sem perda |
| 72 | Numeração FR-* vs OBS-* | feature-forge, spec-miner | ears-and-acceptance.md § Forward vs observed | melhorado | + localização obrigatória e rótulo de inferência |
| 73 | AC Given/When/Then formato e exemplos happy/error/edge/authorization (AC-001..008) | feature-forge acceptance-criteria | ears-and-acceptance.md § Acceptance criteria | mantido | original já preciso e verificável; preservado sem perda |
| 74 | INVEST | feature-forge acceptance-criteria | ears-and-acceptance.md § INVEST | mantido | original já preciso e verificável; preservado sem perda |
| 75 | Quick reference por tipo de cenário (inclui concorrência) | feature-forge acceptance-criteria | ears-and-acceptance.md § Quick reference | melhorado | + exemplo concreto de concorrência |
| 76 | Implementation TODO checklist (MUST) | feature-forge | templates.md § Feature spec | mantido | original já preciso e verificável; preservado sem perda |
| 77 | Ask for clarification on ambiguous requirements | feature-forge | SKILL.md abertura ("Ambiguity is a bug") | fundido | duplicata entre fontes unificada num só lugar |
| 78 | Rules 1–9 | gstack | SKILL.md § Rules 1–9 | mantido | regra 3 + exceção PRD |
| 79 | Anti-patterns (9 itens) | gstack | SKILL.md § Anti-patterns | melhorado | tabela com a correção de cada um + 4 anti-padrões dos outros modos |
| 80 | Handoff antes: /office-hours | gstack | SKILL.md § Handoff | generalizado | → `brainstorming` |
| 81 | Handoff depois: /plan-eng-review ou /autoplan | gstack | SKILL.md § Handoff | generalizado | → `plan-review-board` |
| 82 | Issue é o handoff; recomendação de modelo de implementação (gstack-models) | gstack | SKILL.md § Handoff | generalizado | binário do gstack vira "recomende, não mude config" |
| 83 | /ship adiciona `Closes #N` só com spec completa; nunca inferir pela branch | gstack | SKILL.md § Handoff | generalizado | → `ship-and-deploy` |
| 84 | Section self-check (ler gate-and-file antes; se fez de memória, parar e refazer) | gstack | SKILL.md § Verify | mantido | dentro de um checklist final maior |
| 85 | 4.5 Quality gate: outside reviewer pontua 0–10 executabilidade | gstack gate-and-file | gate-and-file.md § Outside quality score | generalizado | Codex fixo vira "revisor externo configurado ou subagente sem contexto" |
| 86 | 4.5a revisão semântica: 5 categorias, draft como dado, `SEMANTIC_REVIEW:` força flagged | gstack gate-and-file | gate-and-file.md § 4.5a | mantido | original já preciso e verificável; preservado sem perda |
| 87 | Marcador clean/flagged; A/B/C; B desativada em repo público; fail-soft | gstack gate-and-file | gate-and-file.md § 4.5a | mantido | original já preciso e verificável; preservado sem perda |
| 88 | Escrever o draft num arquivo privado uma vez; nunca em comando shell | gstack gate-and-file | gate-and-file.md § Single-file rule | generalizado | `.gstack/tmp` → `.spec-tmp/` ignorado ou temp do SO |
| 89 | Audit trail sem conteúdo (categorias + sha256) via redact-audit-log.ts | gstack gate-and-file | gate-and-file.md § 4.5a Audit trail | generalizado | bun/ts do gstack → one-liner Python stdlib + JSONL |
| 90 | 4.5b redação fail-closed, ~30 padrões em 3 tiers | gstack gate-and-file | gate-and-file.md § 4.5b | generalizado | `gstack-redact` → gitleaks/trufflehog + tabela de tiers com exemplos de padrão |
| 91 | Visibilidade do repo: config → gh → glab → unknown = público estrito | gstack gate-and-file | gate-and-file.md § 4.5b | mantido | original já preciso e verificável; preservado sem perda |
| 92 | Exit 3 HIGH: bloquear, apagar, rotacionar; sem skip | gstack gate-and-file | gate-and-file.md § 4.5b tabela | mantido | original já preciso e verificável; preservado sem perda |
| 93 | Exit 2 MEDIUM: por achado; PII auto-redact/edit/cancel; não-PII proceed/edit/cancel; público mais severo | gstack gate-and-file | gate-and-file.md § 4.5b tabela | mantido | original já preciso e verificável; preservado sem perda |
| 94 | Exit 0: WARN/LOW como FYI | gstack gate-and-file | gate-and-file.md § 4.5b tabela | mantido | original já preciso e verificável; preservado sem perda |
| 95 | Falha do scanner = recusa (não é limpo) | gstack gate-and-file | gate-and-file.md § 4.5b | mantido | original já preciso e verificável; preservado sem perda |
| 96 | Limpar o arquivo só depois que o sink leu | gstack gate-and-file | gate-and-file.md § 4.5b | mantido | original já preciso e verificável; preservado sem perda |
| 97 | Guardrail, não enforcement | gstack gate-and-file | gate-and-file.md § 4.5b | mantido | original já preciso e verificável; preservado sem perda |
| 98 | Audit-sink invariant (teste spec-quality-gate-secret-sink) | gstack gate-and-file | gate-and-file.md § 4.5b | generalizado | teste do gstack vira invariante declarado |
| 99 | Sem dispatch antes da decisão de redação; --no-gate registra skipped depois | gstack gate-and-file | gate-and-file.md § Outside score | mantido | original já preciso e verificável; preservado sem perda |
| 100 | Preflight do outside (CODEX_MODE disabled/ready/not_installed, harness mismatch, nunca trocar de provedor) | gstack gate-and-file | gate-and-file.md § Outside score | generalizado | "nunca escolher provedor sem opt-in" |
| 101 | Prompt com delimitadores USER_SPEC escrito por Write tool | gstack gate-and-file | gate-and-file.md § Outside score | mantido | original já preciso e verificável; preservado sem perda |
| 102 | Falhas do CLI = cobertura ausente, nunca PASS; exit 0 não basta | gstack gate-and-file | gate-and-file.md § Outside score | mantido | original já preciso e verificável; preservado sem perda |
| 103 | Proveniência do outside (OUTSIDE_PROVENANCE) | gstack gate-and-file | gate-and-file.md § Outside score ("Record where the score came from") | generalizado | metadado do gstack vira registro de revisor, modelo e data no relatório |
| 104 | Scoring ≥7, <7 iter 1, <7 iter 2 (A/B/C), máx 3 dispatches | gstack gate-and-file | gate-and-file.md § Scoring | melhorado | + reescanear após editar |
| 105 | Fase 5 template Standard/Audit; framings adaptam | gstack gate-and-file | gate-and-file.md § Phase 5 | mantido | original já preciso e verificável; preservado sem perda |
| 106 | Dispatch plan-mode-aware (5 regras, GSTACK_PLAN_MODE) e eco do caminho | gstack gate-and-file | gate-and-file.md § Phase 5 | generalizado | variável do gstack → "modo de planejamento do host" |
| 107 | File the issue via gstack-post (reescaneia título+corpo), captura URL/número | gstack gate-and-file | gate-and-file.md § File the issue | generalizado | `gh issue create --body-file` / glab |
| 108 | Exit 1/2/3 do post (HIGH não arquiva; MEDIUM com confirm token; gh falhou) | gstack gate-and-file | gate-and-file.md § File the issue | generalizado | token vira "só após reconhecimento explícito" |
| 109 | gh ausente: imprimir título+corpo para colar em /issues/new | gstack gate-and-file | gate-and-file.md § File the issue | mantido | original já preciso e verificável; preservado sem perda |
| 110 | Decision log (gstack-decision-log, best-effort, só se arquivou) | gstack gate-and-file | gate-and-file.md § Decision log | generalizado | log de decisões/ADR do projeto; `architecture-decision-records` |
| 111 | Arquivo: reescanear; corpo sanitizado em todos os sinks | gstack gate-and-file | gate-and-file.md § Archive | mantido | original já preciso e verificável; preservado sem perda |
| 112 | Caminho do arquivo via gstack-paths (GSTACK_HOME, fallback Windows) | gstack gate-and-file | gate-and-file.md § Archive | generalizado | caminhos de estado por SO explicitados |
| 113 | Nome com timestamp-PID-slug ≤60, escrita atômica tmp→rename | gstack gate-and-file | gate-and-file.md § Archive | mantido | original já preciso e verificável; preservado sem perda |
| 114 | Frontmatter spec_issue_number/url/filed_at/branch/plan_mode/executed/worktree_path | gstack gate-and-file | gate-and-file.md § Archive | mantido | original já preciso e verificável; preservado sem perda |
| 115 | Sync default local; --sync-archive entra no allowlist | gstack gate-and-file | gate-and-file.md § Archive | mantido | original já preciso e verificável; preservado sem perda |
| 116 | Spawn: dirty-worktree gate A/B/C | gstack gate-and-file | gate-and-file.md § Spawn 1 | mantido | original já preciso e verificável; preservado sem perda |
| 117 | TOCTOU re-check | gstack gate-and-file | gate-and-file.md § Spawn 2 | mantido | original já preciso e verificável; preservado sem perda |
| 118 | Stash `-u` sem `--all` e por quê | gstack gate-and-file | gate-and-file.md § Spawn 1 | mantido | original já preciso e verificável; preservado sem perda |
| 119 | SHA pin | gstack gate-and-file | gate-and-file.md § Spawn 3 | mantido | original já preciso e verificável; preservado sem perda |
| 120 | Branch/caminho únicos com $$; variáveis não sobrevivem entre chamadas | gstack gate-and-file | gate-and-file.md § Spawn 4 | mantido | original já preciso e verificável; preservado sem perda |
| 121 | Final-confirm gate | gstack gate-and-file | gate-and-file.md § Spawn 5 | mantido | original já preciso e verificável; preservado sem perda |
| 122 | worktree add; fallback para o diretório atual com aviso | gstack gate-and-file | gate-and-file.md § Spawn 6 | melhorado | + aponta `using-git-worktrees` |
| 123 | Spawn `claude -p` com spec + contrato, verificação de raiz do worktree, PID, resume | gstack gate-and-file | gate-and-file.md § Spawn 7 | generalizado | + codex exec / equivalente; sem CLI headless, instruções manuais |
| 124 | Atualizar frontmatter (worktree_path, executed) atômico | gstack gate-and-file | gate-and-file.md § Spawn 8 | mantido | original já preciso e verificável; preservado sem perda |
| 125 | Stash restore safety (não restaurar sozinho, não dropar) | gstack gate-and-file | gate-and-file.md § Spawn 9 | mantido | original já preciso e verificável; preservado sem perda |
| 126 | Coordinator contract (merge conditions, behavior-change notices, spend caps, before done, handoff format) | gstack gate-and-file | gate-and-file.md § Contract | generalizado | gstack-lane-check/pregate/ship-receipt viram regras sem binários |
| 127 | Third-Party Web Actions (oferecer conduzir o navegador; aprovação antes de gastar) | gstack preamble/SKILL.md | gate-and-file.md § Third-party web steps | generalizado | navegador Aside → "browser tool se houver" |
| 128 | Preamble do gstack (telemetria, upgrade, config, AskUserQuestion format) | gstack preamble.md | ORIGEM.md (infra do gstack, sem destino) | generalizado | infraestrutura do plugin, não comportamento de spec; o formato de pergunta está em § How to ask |
| 129 | create-goal: propósito, producer only, não executa | ab-method create-goal | goal-prompt.md abertura | mantido | original já preciso e verificável; preservado sem perda |
| 130 | Goal vs /create-task; maior que um prompt, menor que um backlog | ab-method create-goal | goal-prompt.md abertura | generalizado | /create-task → issue mode + `writing-plans` |
| 131 | Checar structure/index.yaml primeiro (caminhos configuráveis); localizar .ab-method | ab-method create-goal, ab-create-goal SKILL.md | goal-prompt.md § 2 ("project's configured doc locations") | generalizado | config de plugin vira convenção do projeto, com padrões |
| 132 | Seguir rules/communication.md | ab-method create-goal | SKILL.md § How to ask questions | generalizado | regras de comunicação da casa substituem |
| 133 | Sempre invocar grill-with-docs, sem exceção, e por quê | ab-method create-goal | goal-prompt.md § 1 | generalizado | skill inexistente aqui vira a capacidade descrita (uma pergunta por vez, recomendação, explorar código, glossário via `domain-modeling`) |
| 134 | Quatro coisas: objetivo, end state mensurável, feedback loops, constraints + anchors | ab-method create-goal | goal-prompt.md § 1 | mantido | original já preciso e verificável; preservado sem perda |
| 135 | Parking UQ-n: duas regras extras (end state não depende; goal.md avisa o loop) | ab-method create-goal | goal-prompt.md § Parking | mantido | original já preciso e verificável; preservado sem perda |
| 136 | Proceed when (4 condições) | ab-method create-goal | goal-prompt.md § Parking | mantido | original já preciso e verificável; preservado sem perda |
| 137 | Analisar contexto: UBIQ/CONTEXT/tech-stack/ADR/padrões; legacy → /ab-cleanup | ab-method create-goal | goal-prompt.md § 2 | generalizado | /ab-cleanup sem equivalente: omitido o comando, leitura de padrões preservada |
| 138 | Estrutura de pasta docs/goals/<name>/ (goal, tracker, UQ opcional) | ab-method create-goal, index.yaml | goal-prompt.md § 3 | mantido | original já preciso e verificável; preservado sem perda |
| 139 | Template goal.md completo (objective…keep going until) | ab-method create-goal | goal-prompt.md § 4 | generalizado | caminhos do ab-method viram slots `<…>` |
| 140 | Template progress-tracker.md exato | ab-method create-goal | goal-prompt.md § 5 | mantido | original já preciso e verificável; preservado sem perda |
| 141 | Hand off (mensagem, /goal, /goal clear) | ab-method create-goal | goal-prompt.md § 6 | melhorado | + `ralph-loop` e outros loops |
| 142 | Key principles e Remember | ab-method create-goal | goal-prompt.md § Principles | mantido | original já preciso e verificável; preservado sem perda |
| 143 | index.yaml diz "checklist + discoveries" mas o workflow diz "sem checklist" | ab-method index.yaml vs create-goal.md | goal-prompt.md § Principles | mantido | seguida a regra do workflow (fonte de verdade); ver Decisões |
| 144 | spec-miner workflow Scope/Explore(checkpoint)/Trace/Document/Flag | spec-miner | reverse-spec.md § Workflow | melhorado | + cadeia típica de trace |
| 145 | Exploration patterns (Glob/Grep exemplos Python) | spec-miner SKILL.md | reverse-spec.md § Searches | fundido | numa tabela multi-stack com o checklist |
| 146 | Analysis process passos 1–6 com globs | spec-miner analysis-process | reverse-spec.md § Searches | fundido | duplicata entre fontes unificada num só lugar |
| 147 | Analysis checklist (tabela de áreas + 6 fases + verification questions) | spec-miner analysis-checklist | reverse-spec.md § Searches; § Analysis checklist | mantido | + `.env` só nomes, nunca valores |
| 148 | MUST DO/NOT spec-miner (evidência, fato × inferência, incertezas, localização) | spec-miner | reverse-spec.md § Rules | mantido | original já preciso e verificável; preservado sem perda |
| 149 | Template reverse spec completo + required sections | spec-miner specification-template | reverse-spec.md § Template | mantido | + aviso de valores ilustrativos |
| 150 | Salvar em `specs/{project_name}_reverse_spec.md` | spec-miner | reverse-spec.md | mantido | original já preciso e verificável; preservado sem perda |
| 151 | When to use spec-miner (legacy, docs, onboarding, enhancements, requisitos) | spec-miner | reverse-spec.md abertura | mantido | + aponta `codebase-onboarding` para tour |
| 152 | related-skills (fullstack-guardian, test-master, architecture-designer) e metadata de autor/documentação | jeffallan | ORIGEM.md (esta linha) | generalizado | skills fora do roadmap; capacidades citadas (segurança → `secure-code-review`, onboarding) |

## Melhorias
- Uma skill com cinco modos (issue, feature spec, PRD, goal, reverse) e uma tabela de escolha, em vez de cinco skills que se sobrepunham.
- Critério de pronto verificável em cada fase e um checklist final.
- Todo binário do gstack (redact, post, paths, decision-log, models, codex preflight) virou passo portável com ferramentas comuns (`gh`/`glab`, gitleaks/trufflehog, Python stdlib), mantendo os invariantes (arquivo único, fail-closed, sink re-scan, não-PASS em falha).
- Alternativas para hosts sem AskUserQuestion, sem subagentes e sem CLI headless.
- Exemplos bom × ruim para EARS e para o cartão de teste; padrão EARS "measured" explícito.

## Decisões de fusão
- Base gstack `spec`: tinha o processo mais rigoroso (hard gate, evidência citada, gate). feature-forge e spec-miner entraram como modo e referências; as duas `ears-*` (quase iguais) viraram uma só.
- `to-prd` contradiz o hard gate (não entrevista). Mantido como modo explícito `--prd`, porque o caso dele (decisões já tomadas na conversa) é real; a confirmação de módulos e o gate de redação continuam.
- `create-goal` ficou como modo, não skill separada: é a mesma entrevista com outra saída. O `grill-with-docs` não existe na árvore: a capacidade foi descrita.
- Divergência ab-method: `index.yaml` chama o tracker de "checklist + discoveries"; o workflow proíbe checklist. Venceu o workflow (é o que o loop lê).
- Os modelos de issue do gstack (Standard/Epic/Audit) e a spec EARS do feature-forge coexistem: o primeiro é para backlog, o segundo para documento de requisitos.
