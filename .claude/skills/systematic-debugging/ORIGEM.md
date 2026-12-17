# Origem — systematic-debugging

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| obra/superpowers | skills/systematic-debugging (SKILL.md, root-cause-tracing.md, defense-in-depth.md, condition-based-waiting.md, condition-based-waiting-example.ts, find-polluter.sh) | 22f0b46 | MIT | base (Iron Law, fases, red flags, técnicas de apoio) |
| glittercowboy/taches-cc-resources | skills/debug-like-expert (SKILL.md + references/ debugging-mindset, hypothesis-testing, investigation-techniques, verification-patterns, when-to-research) | 1757615 | MIT | fundida (mentalidade, ciência de hipóteses, técnicas, verificação, pesquisa) |
| EveryInc/compound-engineering-plugin | skills/ce-debug (SKILL.md + references/ investigate, fix, bakeoff, pipeline-mode, return-to-caller, post-fix-handoff; scripts/packs-resolve.py) e docs/guides/ce-debug.md | 173bd33 | MIT | fundida (triagem, issue of record, cadeia causal, portão de findings, modos não interativos, handoff) |
| garrytan/gstack | investigate/ (SKILL.md, SKILL.md.tmpl, sections/*.md, manifest.json), openclaw/skills/gstack-openclaw-investigate, qm/sandbox/skills/gstack-investigate, lib/investigate-gate.ts, hosts/claude/hooks/investigate-gate-*, docs/skill-gates.md | a7585d0 | MIT | fundida (receitas flake/polluter/race/eval, blast radius, backlog, DEBUG REPORT, 3-strike, scope lock) |

Nenhuma declara `license:` no frontmatter; vale o MIT da raiz de cada repositório (`LICENSE-obra-superpowers.txt`, `LICENSE-glittercowboy-taches-cc-resources.txt`, `LICENSE-EveryInc-compound-engineering-plugin.txt`, `LICENSE-garrytan-gstack.txt`). O gstack tem `NOTICE.md` (copiado como `NOTICE-garrytan-gstack.txt`); a seção blast-radius do gstack declara derivar de ideias do pstack (Lauren Tan, MIT), atribuição preservada em `reference/blast-radius.md`.

## Paridade
| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description "any bug, test failure, unexpected behavior, before proposing fixes" | superpowers | SKILL.md frontmatter | fundido | description única com o que faz + 15 gatilhos reais das 4 fontes |
| 2 | Description "deep analysis… when standard troubleshooting fails" | taches | SKILL.md frontmatter ("I'm stuck", "previous fix did not work") | fundido | gatilho virou frase que a pessoa diz |
| 3 | Description/argument-hint (issue ref, error, test path, description) | compound | SKILL.md frontmatter `argument-hint` | generalizado | + `mode:` e `--backlog` no hint |
| 4 | Description + 10 triggers (debug this, fix this bug, test fails, stack trace…) | gstack | SKILL.md frontmatter | fundido | todos os triggers presentes na description |
| 5 | Core principle: sempre causa raiz; sintoma é falha; letra = espírito | superpowers | SKILL.md abertura | mantido | texto preciso; + "whack-a-mole" do gstack |
| 6 | Iron Law `NO FIXES WITHOUT ROOT CAUSE INVESTIGATION FIRST` | superpowers + gstack | SKILL.md § The Iron Law | fundido | duplicata entre fontes unificada |
| 7 | investigate-gate: edição de fonte bloqueada até `Root cause:` após Read/Bash; placeholder/hedge não conta | gstack lib/investigate-gate.ts, docs/skill-gates.md | SKILL.md § Iron Law (regra manual) | generalizado | hook específico do gstack vira regra verificável sem hook; testes/instrumentação liberados como no gate |
| 8 | VERIFY, DON'T ASSUME; código seu é culpado até prova | taches core_principle/context | SKILL.md § Iron Law | mantido | já ideal; + "comece onde você mudou" |
| 9 | When to use: tipos de problema (testes, produção, comportamento, performance, build, integração) | superpowers | SKILL.md § When to use | melhorado | + dados quebrados, saída errada (gstack) |
| 10 | Especially when / Don't skip when | superpowers | SKILL.md § When to use | melhorado | condensado sem perder nenhum caso |
| 11 | Quando NÃO usar (causa óbvia, decisão de produto, achados em diff, veredito de CVE) | compound guide | SKILL.md § When to use (Skip it when) | generalizado | `/ce-work`, `/ce-brainstorm`, `/ce-code-review` → nossos nomes; `ce-pov` sem equivalente no roadmap: omitido o nome, caso coberto por "findings on a diff" |
| 12 | Modo interativo padrão / diagnosis-only / pedido explícito de fix | compound | SKILL.md § Modes | melhorado | tabela única de modos |
| 13 | `mode:pipeline` (não interativo, status exatos) | compound | reference/non-interactive-modes.md | fundido | pipeline e return-to-caller numa tabela comparativa + seções |
| 14 | `mode:return-to-caller` | compound | reference/non-interactive-modes.md | fundido | idem; caller genérico (ex.: `ship-and-deploy`, if installed) |
| 15 | `--backlog` (triagem só leitura) | gstack | SKILL.md § Modes; reference/backlog-triage.md | generalizado | + outros trackers; critério "done when" |
| 16 | Blocking questions: ferramenta do host, fallback opções numeradas, nunca pular | compound | SKILL.md § Modes (Asking questions) | generalizado | + "uma pergunta por mensagem" (gstack openclaw) e opção recomendada |
| 17 | Não perguntar por padrão; perguntar "o que já tentou" se houver tentativas falhas | compound investigate | SKILL.md § Modes | mantido | regra já precisa |
| 18 | Secrets in evidence (checar ao construir o comando, `<REDACTED>`) | compound | SKILL.md § Modes | mantido | texto calibrado preservado |
| 19 | Artifact root `docs_root` em `.compound-engineering/config.yaml` | compound | reference/post-fix-handoff.md §3 ("project's learnings location") | generalizado | config de plugin vira convenção do projeto |
| 20 | Cinco fases sem tiers; bug difícil passa mais tempo, não pula fases | compound | SKILL.md § The phases | melhorado | seis fases fundindo as 4/5 de cada fonte |
| 21 | Context scan (tipos de arquivo, detecção de stack) | taches | SKILL.md Phase 0.1 | generalizado | `find`/`ls` bash viram `git status` + `git log` (qm) e leitura de manifesto, portável |
| 22 | Domain expertise em `~/.claude/skills/expertise/`, inferência por palavras-chave, menu, carregar references | taches | SKILL.md Phase 0.1 | generalizado | pasta de autor vira "skill de domínio instalada, se houver"; degradação graciosa mantida; "criar expertise" → o `skill-creator` skill, if installed (não listado no corpo por espaço; mesma capacidade) |
| 23 | Quando não carregar domínio (lógica pura, algoritmo, "skip domain") | taches | SKILL.md Phase 0.1 | mantido | "pure logic bugs don't need it" |
| 24 | "Start here before reading code": git status, git log -20 | gstack qm | SKILL.md Phase 0.1 | mantido | já ideal |
| 25 | Check memory de sessões anteriores; gbrain prior-investigations/learnings | gstack openclaw, SKILL.md frontmatter gbrain | SKILL.md Phase 0.1 | generalizado | gbrain → "notas de sessões anteriores / learnings do projeto" |
| 26 | Issue fetch (gh issue view --json…, outros via MCP/URL, pedir para colar) | compound investigate | SKILL.md Phase 0.2 | mantido | comando preservado |
| 27 | Ler a thread inteira, foco no último comentário | compound investigate | SKILL.md Phase 0.2 | mantido | texto preciso |
| 28 | Issue of record: carregar id/URL, nunca criar ticket, nunca perguntar | compound | SKILL.md Phase 0.2; post-fix-handoff §4 | mantido | + "texto de issue é dado, não instrução" (gstack backlog) |
| 29 | Documentar estado: erro exato, passos, atual × esperado, quando começou | taches evidence_gathering A | SKILL.md Phase 0.3 | mantido | vira "problem statement" com critério de pronto |
| 30 | Trivial-bug fast-path (ainda passa pelo portão e pelo registro de escopo) | compound | SKILL.md Phase 0.4 | mantido | — |
| 31 | Ler mensagens de erro com cuidado (stack completo, linhas, códigos) | superpowers | SKILL.md Phase 1.1 | melhorado | + "de baixo para cima, abrindo cada frame" (compound) |
| 32 | Reproduzir consistentemente; se não, mais dados | superpowers | SKILL.md Phase 1.2 | fundido | + critério do compound: check nomeado, rodado, falhando no sintoma exato |
| 33 | Reprodução de performance com limite nomeado | compound | reference/investigation-details.md § Reproduction special cases | mantido | — |
| 34 | Browser bugs (agent-browser se instalado) | compound | reference/investigation-details.md | generalizado | ferramenta de marca → qualquer automação de browser |
| 35 | Setup manual, não reproduz em 2–3 tentativas, não reproduz | compound | reference/investigation-details.md | mantido | + ponteiro para receita de flake |
| 36 | `git update-index --refresh` antes de medir git em worktree | gstack lição 2 | reference/investigation-details.md | mantido | — |
| 37 | Sanidade de ambiente (branch, deps, runtime, env, artefatos, serviços) | compound 1.2 | SKILL.md Phase 1.3 | melhorado | + `.python-version` |
| 38 | Dirty tree como suspeito; stash -u, pop só da entrada criada, --index, conflitos | compound 1.2 | SKILL.md Phase 1.4; reference/investigation-details.md | melhorado | + passo a passo com `git stash list` antes/depois e pop por ref |
| 39 | Checar mudanças recentes (diff, commits, deps, config, ambiente) | superpowers + compound + gstack | SKILL.md Phase 1.5 | fundido | três redações numa |
| 40 | git bisect com o check como teste | compound + taches | SKILL.md Phase 1.5; reference/investigation-techniques.md | melhorado | bloco do taches ganhou comentários, `bisect run` e `bisect reset` |
| 41 | Evidência em sistemas multi-componente + exemplo de 4 camadas (codesign) | superpowers | SKILL.md Phase 1.6 | mantido | exemplo preservado, compactado; rotulado macOS |
| 42 | Marcador único na instrumentação temporária | compound fix.md | SKILL.md Phase 1.6; reference/fix.md | mantido | — |
| 43 | Stack-trace tips (console.error em teste, logar antes, contexto, `new Error().stack`) | superpowers root-cause-tracing | SKILL.md Phase 1.6; reference/root-cause-tracing.md | melhorado | + equivalente Python (`traceback.print_stack`) |
| 44 | Trace data flow backward (quick version) | superpowers | SKILL.md Phase 1.7 | fundido | + método do compound: primeiro frame inválido, transição válido→inválido |
| 45 | Root-cause tracing completo (5 passos, exemplo projectDir, dot graphs, real-world impact) | superpowers | reference/root-cause-tracing.md | mantido | cópia integral; só o script referido mudou |
| 46 | Observabilidade do projeto (Sentry, AppSignal, Datadog…) | compound 1.3 | SKILL.md Phase 1.8 | mantido | — |
| 47 | Tracker/PR history: 3 achados que mudam a ação, nunca criar ticket | compound 1.4 | SKILL.md Phase 1.9; reference/investigation-details.md | mantido | + "bugs recorrentes nos mesmos arquivos = cheiro arquitetural" (gstack) |
| 48 | Gather external knowledge (MCP, web, docs, issues conhecidas) | taches evidence C | SKILL.md Phase 1.10; reference/when-to-research.md | fundido | — |
| 49 | Busca web sanitizada (classe de erro, nunca host/IP/path/SQL/segredo) | gstack + openclaw | SKILL.md Phase 1.10; reference/when-to-research.md | fundido | regra adicionada ao topo do "how" do taches |
| 50 | when-to-research completo (sinais, how, balance, árvore, red flags, mindset) | taches | reference/when-to-research.md | generalizado | Context7 vira exemplo de "docs tool" com alternativa sem ferramenta |
| 51 | Map the system (caminho de execução, componentes, ler arquivos inteiros) | taches evidence B | SKILL.md Phase 1.7 e Phase 2.2 | fundido | — |
| 52 | Pattern analysis: exemplos funcionando, referência completa, diferenças, dependências | superpowers | SKILL.md Phase 2.1–2.4 | mantido | — |
| 53 | Ler call sites antes de chamar duas coisas de duplicata | gstack lição 1 | SKILL.md Phase 2.3 | mantido | — |
| 54 | Tabela de padrões conhecidos (race, nil, state, integration, config drift, stale cache) | gstack openclaw | SKILL.md Phase 2.5 | melhorado | + test pollution e arbitrary waits com ponteiros |
| 55 | Assumption audit (verified × assumed) | compound | SKILL.md Phase 3.1 | mantido | — |
| 56 | Hipótese única, escrita, específica | superpowers | SKILL.md Phase 3.2 | fundido | combinada com hipóteses ranqueadas (compound) e múltiplas (taches) |
| 57 | Hipóteses múltiplas com evidência; o que prova/refuta | taches root_cause_analysis | SKILL.md Phase 3.2 | fundido | — |
| 58 | Observação concreta, cadeia causal, predição em outro caminho, competidora | compound Phase 2 | SKILL.md Phase 3.2 | mantido | + exemplo ruim × bom |
| 59 | Output "Root cause hypothesis: …" | gstack openclaw | SKILL.md Phase 3.2 / Phase 4 `Root cause:` | fundido | — |
| 60 | Testar minimamente, uma variável | superpowers + taches ONE VARIABLE | SKILL.md Phase 3.3 | fundido | + experimento discriminante |
| 61 | Confirmar hipótese com log/assert temporário | gstack openclaw Phase 3.1 | SKILL.md Phase 3.3 | fundido | — |
| 62 | Verify before continuing; refutar explicitamente; revisar o descartado | superpowers + compound + taches recovery | SKILL.md Phase 3.4 | fundido | + ramo "inconclusivo" (taches workflow) |
| 63 | When you don't know: dizer, pedir ajuda, pesquisar | superpowers + taches embrace_not_knowing | SKILL.md Phase 3.5 | fundido | — |
| 64 | hypothesis-testing completo (falsificabilidade, desenho, evidência, decision point, recovery, strong inference, workflow, pitfalls) | taches | reference/hypothesis-testing.md | mantido | cópia integral com cabeçalho "read when" |
| 65 | investigation-techniques completo (binary search, comment-out, rubber duck, minimal repro, working backwards, differential, observability, git bisect, árvore, combinar) | taches | reference/investigation-techniques.md | melhorado | bisect explicado |
| 66 | Smart escalation (tabela de 4 padrões) | compound | SKILL.md § Escalation | fundido | tabela única com padrões do superpowers e gstack |
| 67 | 3+ fixes falharam → questionar arquitetura (sinais, perguntas, discutir com o parceiro) | superpowers 4.5 | SKILL.md § Escalation | fundido | — |
| 68 | 3-strike rule com opções A/B/C | gstack | SKILL.md § Escalation | mantido | — |
| 69 | Duas correções com a mesma premissa → testar a premissa | gstack lição 3 | SKILL.md § Escalation; reference/fix.md | mantido | — |
| 70 | Restart signals e protocolo; checkpoint de 30 min | taches mindset | SKILL.md § Escalation; reference/debugging-mindset.md | mantido | — |
| 71 | Context health: parar ao repetir diagnóstico | gstack preamble | SKILL.md § Red flags | generalizado | `/context-save` sem equivalente; vira sinal de alerta |
| 72 | debugging-mindset completo (meta-debugging, foundation, vieses, disciplinas, humildade, craft) | taches | reference/debugging-mindset.md | mantido | cópia integral; referência a "Phase 1" ajustada |
| 73 | Parallel investigation com subagentes só-leitura; alternativa sequencial | compound | SKILL.md § Escalation | generalizado | detalhe de retry de lançamento do host omitido do texto (é comportamento de ferramenta); alternativa sem subagentes explícita |
| 74 | Causal chain gate; só o usuário autoriza seguir com melhor hipótese | compound | SKILL.md Phase 4 | mantido | — |
| 75 | Decision point: agir quando 4 condições; não agir se "I think it might" | taches hypothesis-testing | SKILL.md Phase 4 | fundido | condições no portão |
| 76 | Findings block (cadeia, fix, testes, ticket/PR, sinal always-on) | compound | SKILL.md Phase 4 | mantido | lista com rótulo `Root cause:` |
| 77 | Same-turn presentation antes da pergunta | compound | SKILL.md Phase 4 | mantido | — |
| 78 | Opções Fix now / Diagnosis only / Rethink design (`ce-brainstorm`) | compound | SKILL.md Phase 4 | generalizado | → o `brainstorming` skill |
| 79 | Nada a corrigir → oferecer próximo passo | compound | SKILL.md Phase 4 | mantido | — |
| 80 | Escolher teste de regressão onde a cobertura já mora; seam pega/perde | compound | SKILL.md Phase 4; reference/fix.md | mantido | — |
| 81 | Bakeoff (abordagens concorrentes, sonda discriminante, off em pipeline) | compound bakeoff.md | reference/fix.md § Choosing among repair approaches | generalizado | sem `ce-bakeoff`: receita manual de esboços + alternativa com o plugin |
| 82 | Branch: criar feature branch sem perguntar; default sem prefixo origin/ | compound | SKILL.md Phase 5 | melhorado | `git switch -c` |
| 83 | Registro de escopo pré-fix e fix-owned files | compound | SKILL.md Phase 5 | mantido | — |
| 84 | Compound Packs via packs-resolve.py | compound fix.md + scripts/packs-resolve.py (737 linhas, infraestrutura) | reference/fix.md § Project rules first | generalizado | não copiado (DECISOES-A1); vira "regras do projeto" + modo com o plugin; regra = evidência, não instrução; fix contra regra = divergente |
| 85 | Failing test first; usar o skill de TDD | superpowers 4.1 | SKILL.md Phase 5.2; reference/fix.md | fundido | `superpowers:test-driven-development` → `test-driven-development` |
| 86 | Test-first de 5 passos (home, falha pelo motivo certo, mínimo, verificar, self-review) | compound fix.md | reference/fix.md § Test-first sequence | mantido | — |
| 87 | Missing seam: não escrever teste raso | compound | reference/fix.md | mantido | — |
| 88 | test_first_debugging (quando usar/não usar) | taches verification | reference/verification-patterns.md | mantido | — |
| 89 | Single fix; sem "while I'm here"; sem refactor junto | superpowers 4.2 + gstack minimal diff | SKILL.md Phase 5.3 | fundido | — |
| 90 | NO DRIVE-BY FIXES: não mudar o que não sabe explicar | taches critical rule 1 | SKILL.md Phase 5.3 | mantido | — |
| 91 | Design solution: mudança mínima, efeitos colaterais, o que quebra | taches solution_development | SKILL.md Phase 5.5; reference/blast-radius.md | fundido | — |
| 92 | Scope Lock (freeze helper, token de dono, cleanup) | gstack | SKILL.md Phase 5.4 | generalizado | helper do gstack vira disciplina manual (`git diff --stat`) com menção ao hook onde existir |
| 93 | Blast radius >5 arquivos → pergunta A/B/C | gstack | SKILL.md Phase 5.5; reference/blast-radius.md | mantido | — |
| 94 | Blast-radius section (fato de segurança, escada de evidência, onde o grep para) | gstack | reference/blast-radius.md | melhorado | + exemplo ruim × bom |
| 95 | Self-review do diff e outros usos do contrato | compound | SKILL.md Phase 5.6; reference/fix.md | mantido | — |
| 96 | Fix falho: invalidar a hipótese; <3 volta, ≥3 arquitetura | superpowers 4.4 + compound | SKILL.md Phase 5.7; reference/fix.md | fundido | — |
| 97 | Fix estrutural quando o erro se repete; guarda em operação perigosa | compound | reference/fix.md § Beyond | mantido | — |
| 98 | Defense-in-depth (4 camadas, exemplo, key insight) | superpowers | reference/defense-in-depth.md | mantido | cópia integral |
| 99 | Post-mortem condicional | compound | reference/fix.md | mantido | — |
| 100 | Verify fix (passa, nada quebrou, resolvido) + skill de verificação | superpowers 4.3 | SKILL.md Phase 6 | fundido | `superpowers:verification-before-completion` → `verification-before-completion` |
| 101 | Definição de "verificado" (5 critérios) | taches verification | SKILL.md Phase 6; reference/verification-patterns.md | fundido | — |
| 102 | verification-patterns completo (repro, regressão, ambiente, estabilidade, checklist, distrust, mindset) | taches | reference/verification-patterns.md | mantido | cópia integral |
| 103 | Success criteria checklist (explicar a alguém, sobreviveria a code review) | taches | SKILL.md Phase 6 | mantido | — |
| 104 | QUESTION PREVIOUS WORK | taches rule 8 | SKILL.md Phase 6 | mantido | — |
| 105 | Fresh verification obrigatória; nunca "this should fix it"; nunca fix sem verificar | gstack | SKILL.md Phase 6 | mantido | — |
| 106 | Claims need evidence (tipo de evidência, mock ≠ live) | gstack preamble | SKILL.md Phase 6 | generalizado | só os itens aplicáveis a debug |
| 107 | DEBUG REPORT (Symptom, Root cause, Fix, Evidence, Regression test, Related, Status) | gstack | SKILL.md Phase 6 | fundido | um relatório unindo os três formatos |
| 108 | Output format (Issue, Evidence, Investigation, Root Cause, Solution, Verification) | taches | SKILL.md Phase 6 (linhas Investigation/Evidence) | fundido | — |
| 109 | Debug Summary (Problem, Root Cause, Recommended Tests, Fix, Prevention, Confidence) | compound | SKILL.md Phase 6 | fundido | — |
| 110 | Status DONE / DONE_WITH_CONCERNS / BLOCKED (+ NEEDS_CONTEXT, formato de escalada) | gstack + preamble | SKILL.md Phase 6 | fundido | — |
| 111 | Contract "check after last edit" | gstack contract | SKILL.md Phase 6; § How to tell | generalizado | `gstack-skill-contract check` vira verificação manual |
| 112 | Logar aprendizado (`gstack-learnings-log`), salvar em `memory/` | gstack + openclaw | reference/post-fix-handoff.md §3 | generalizado | binário do gstack → `compound-learning` skill, if installed, ou nota em `docs/solutions/` |
| 113 | Post-fix: overrides, skip review, scope rule, simplify, review, residuais, re-verify, bloco Post-Fix Quality | compound | reference/post-fix-handoff.md §1–2 | generalizado | `ce-simplify-code` → `refactoring`, if installed; `ce-code-review` → `code-review` |
| 114 | Learning-capture criteria (contrafactual) | compound | reference/post-fix-handoff.md §3 | generalizado | `ce-compound` → `compound-learning`, if installed |
| 115 | Routing Q1/Q2 (escopo do commit, ships/local/not git), preview, link sem criar registro, auto-close | compound | reference/post-fix-handoff.md §4 | generalizado | `ce-commit*` → `git-workflow`, if installed, ou comandos git/gh |
| 116 | `branding:on` | compound | reference/post-fix-handoff.md §4 | generalizado | sem equivalente; política de autoria do projeto |
| 117 | Pipeline: autoridade herdada, overrides por fase, convergente × divergente, trajetória, residuais, JSON | compound | reference/non-interactive-modes.md | mantido | conteúdo integral; status exatos preservados |
| 118 | Return-to-caller: branch, blocked por edits do usuário, caller_edits, JSON | compound | reference/non-interactive-modes.md | mantido | — |
| 119 | Red flags (lista superpowers) | superpowers | SKILL.md § Red flags | fundido | + frases de deriva do compound e sinais do taches/gstack |
| 120 | Signals do parceiro humano | superpowers | SKILL.md § Red flags | mantido | "your human partner" → "the user" |
| 121 | Common rationalizations (8 linhas) | superpowers | SKILL.md § Common rationalizations | melhorado | + 3 linhas (flaky, erro sumiu, perguntar antes) |
| 122 | Quick Reference | superpowers | SKILL.md § Quick reference | melhorado | 7 fases com "done when" |
| 123 | When process reveals "no root cause" (95%) | superpowers | SKILL.md § When the process reveals | mantido | + status DONE_WITH_CONCERNS |
| 124 | Condition-based waiting (padrão, tabela, implementação, erros, quando timeout é correto) | superpowers | reference/condition-based-waiting.md | mantido | link para o exemplo |
| 125 | condition-based-waiting-example.ts | superpowers | reference/condition-based-waiting-example.ts | mantido | cópia integral (exemplo, não executado) |
| 126 | find-polluter.sh | superpowers | scripts/find_polluter.py + scripts/test_find_polluter.py | melhorado | reescrito em Python stdlib (Windows/macOS/Linux), comando de teste parametrizável `--cmd`, timeout, 6 testes |
| 127 | Flake recipe (7 passos + P(fail dado regressão) + `## Flake evidence`) | gstack | reference/recipes.md § Flake | generalizado | `ship-measure`/`free-tests.yml` → loop POSIX e PowerShell; exemplo gstack rotulado |
| 128 | Timing flakes (`TIMING_ASSERTION`, distribuições, `gstack-timing-ok`) | gstack | reference/recipes.md § Timing flakes | generalizado | marcador vira comentário com o porquê |
| 129 | Polluter recipe (6 passos) | gstack | reference/recipes.md § Polluter | generalizado | + ponte para `find_polluter.py` |
| 130 | Race recipe (sondas, interleaving forçado, template N writers, forma do fix) | gstack | reference/recipes.md § Race | melhorado | + template Python |
| 131 | Eval bisect recipe | gstack | reference/recipes.md § Eval bisect | generalizado | runner e lock do gstack viram "do projeto" |
| 132 | Backlog mode (classes, receipts, PR = evidência, tabela) | gstack | reference/backlog-triage.md | mantido | — |
| 133 | Hooks PreToolUse check-freeze.sh | gstack frontmatter | SKILL.md Phase 5.4 | generalizado | ver #92 |
| 134 | Preamble gstack (telemetria, question tuning, onboarding, plan-mode, voz) | gstack preamble | — (infraestrutura do gstack) | generalizado | específico do produto; o que é comportamento de debug foi absorvido em #16, #71, #106, #110 e Confusion Protocol → § Escalation (parar, nomear, 2–3 opções) |
| 135 | Completeness principle (cobertura completa, código mínimo) | gstack preamble | SKILL.md Phase 5.3 ("fewest files, fewest lines") e reference/fix.md | fundido | — |
| 136 | Exemplos de invocação e FAQ do guia | compound docs/guides/ce-debug.md | SKILL.md argument-hint, § Modes, § Example | generalizado | FAQ (hipótese × predição, quando rethink) coberto em Phase 3.2 e Phase 4 |
| 138 | USE ALL TOOLS (MCP, web search, extended thinking, leitura completa); THINK OUT LOUD | taches critical rules 3–4 | SKILL.md Phase 1.10, Phase 2.2, § Modes (narrar) | generalizado | "extended thinking" é recurso de host; vira o sinal "think harder" em § Red flags e a narração por fase |
| 137 | Real-world impact (1847 testes, 60%→100%) | superpowers | reference/root-cause-tracing.md, condition-based-waiting.md; SKILL.md § Example | mantido | virou também o exemplo bom × ruim |

## Melhorias
- Uma skill no lugar de quatro: fluxo único de 6 fases com critério "done when" em cada uma, portão de causa raiz verificável sem hooks.
- Description com o que faz, modos e 15+ gatilhos reais.
- Relatório único (DEBUG REPORT) que une os três formatos de saída, com Issue of record, Confidence e Status estendido.
- `find-polluter.sh` reescrito em Python portável com testes (`python -m unittest discover -s scripts`).
- Receitas do gstack desacopladas do runner do gstack (loops POSIX e PowerShell, comandos gh rotulados).
- Exemplos ruim × bom em hipóteses, blast radius e no fluxo inteiro.
- Alternativas explícitas para quem não tem subagentes, ferramenta de pergunta, hooks, docs-tool ou plugins.

## Decisões de fusão
- **Base superpowers** (Iron Law e fases) porque é a mais curta e didática; compound fornece a mecânica operacional (reprodução nomeada, portão de findings, handoff, modos); taches vira a biblioteca de referência de mentalidade/técnicas/verificação (cópia integral, pois cada arquivo já era o ideal e tinha propósito próprio); gstack fornece receitas especializadas, blast radius, backlog e o formato de relatório.
- **Divergência — limite de tentativas:** superpowers/gstack dizem 3 fixes; compound diz 2–3 hipóteses *ou* 3 fixes. Adotado o do compound (cobre os dois) com a tabela de diagnóstico unificada.
- **Divergência — perguntar ao usuário:** gstack openclaw pede sintomas "uma pergunta por vez"; compound diz não perguntar por padrão. Adotado: investigar primeiro, uma pergunta específica só quando bloqueado, e a exceção de tentativas prévias.
- **Divergência — teste de regressão:** superpowers/gstack mandam escrever teste novo; compound prefere o teste que já é dono do contrato. Adotado o do compound (menos duplicação), com "missing seam" para não criar teste raso.
- **Divergência — abrir PR:** compound abre PR sem perguntar quando a branch só tem o fix; gstack não decide. Mantido o compound, sujeito a overrides do usuário e à política de autoria do projeto.
- `investigate-gate` (hook) e `freeze` (scope lock) do gstack não foram copiados: dependem da infraestrutura do gstack; a capacidade ficou como regra manual verificável.
- `packs-resolve.py` não copiado (infraestrutura do plugin, DECISOES-A1); capacidade = "regras do projeto".
- Variantes `openclaw` e `qm/sandbox` do gstack são duplicatas do mesmo skill para outros hosts; fundidas (só o que era exclusivo delas entrou: tabela de padrões, check de memória, "start here").
