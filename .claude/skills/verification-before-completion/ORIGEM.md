# Origem — verification-before-completion

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| obra/superpowers | skills/verification-before-completion/SKILL.md | 22f0b46 | MIT | base (lei de ferro, gate, tabelas, red flags) |
| garrytan/gstack | verify/SKILL.md e SKILL.md.tmpl; bin/gstack-checks e lib/checks.ts (detecção); bin/gstack-verify-gate (hook); test/fixtures/skill-evals/verify (casos de avaliação) | a7585d0 | MIT | fundida (modo verify loop) |

Licenças: `LICENSE-obra-superpowers.txt`, `LICENSE-garrytan-gstack.txt` e `NOTICE-garrytan-gstack.txt` (cópia de `NOTICE.md` da raiz do gstack; nada desta skill vem dos arquivos que ele lista, mas vai junto por exigência do brief). Nenhuma das fontes declara `license:` no frontmatter.

`bin/gstack-checks` e `lib/checks.ts` (326 linhas, Bun/TypeScript, dependem de `lib/pregate/*`, ledger de estado e trust store do gstack) não foram copiados: são infraestrutura do plugin. Li cabeçalho, `USAGE`, `declaredVerify`, `healthStack`, `manifestChecks` e `healthDimensions`; a lógica de detecção (só leitura) foi reescrita em Python stdlib em `scripts/detect_checks.py`, com teste. A seleção de testes por pregate, o ledger e o trust store viraram passos manuais em `reference/verify-loop.md`.

## Paridade

| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description "about to claim complete/fixed/passing, before committing or PRs… evidence before assertions" | superpowers | SKILL.md frontmatter | fundido | + gatilhos do gstack e situações reais; 12 gatilhos |
| 2 | Description gstack "run the checks and tests /ship picks until green; never green when no test covers a change" | gstack | SKILL.md frontmatter e § The verify loop | generalizado | `/ship` → shipping/`finishing-a-development-branch` |
| 3 | Triggers gstack (verify my change, run the checks, make the tests pass, make it green, is it green, check my work before ship) | gstack | SKILL.md frontmatter | mantido | todos na description |
| 4 | Frontmatter gstack `preamble-tier`, `version`, `allowed-tools` (Bash, Read, Edit, Grep, Glob, AskUserQuestion) | gstack | — | generalizado | chaves do plugin; ferramentas usadas estão implícitas no fluxo; AskUserQuestion → perguntar no chat |
| 5 | Core principle "Evidence before claims, always" | superpowers | SKILL.md abertura | mantido | frase-núcleo |
| 6 | "Violating the letter… spirit" | superpowers | SKILL.md abertura | mantido | — |
| 7 | Lei de ferro NO COMPLETION CLAIMS WITHOUT FRESH VERIFICATION EVIDENCE | superpowers | SKILL.md § The Iron Law | mantido | texto canônico |
| 8 | "Se não rodou nesta mensagem, não pode afirmar" | superpowers | SKILL.md § The Iron Law | melhorado | define "fresco": neste turno, na árvore atual, depois da última edição |
| 9 | Gate function de 5 passos e "skip any step = lying" | superpowers | SKILL.md § The gate function | melhorado | + critério de pronto: citar comando e saída decisiva |
| 10 | Tabela Common Failures (7 linhas) | superpowers | SKILL.md § What each claim requires | melhorado | 7 linhas preservadas + Types check, Change is covered (gstack UNMAPPED), Ready to ship (gstack status por árvore) |
| 11 | Red flags (8) | superpowers | SKILL.md § Red flags | fundido | + "pre-existing" sem prova e editar teste/config (gstack) |
| 12 | Rationalization prevention (8) | superpowers | SKILL.md § Rationalization prevention | fundido | + 3 do gstack (pre-existente, stub de serviço, sem cobertura) |
| 13 | Key pattern Tests | superpowers | SKILL.md § Key patterns | mantido | ✅/❌ → GOOD/BAD (legível sem emoji) |
| 14 | Key pattern Regression tests (write → pass → revert → fail → restore → pass) | superpowers | SKILL.md § Key patterns | melhorado | + como reverter sem perder o fix; ponteiro `test-driven-development` |
| 15 | Key pattern Build | superpowers | SKILL.md § Key patterns | mantido | — |
| 16 | Key pattern Requirements | superpowers | SKILL.md § Key patterns | mantido | — |
| 17 | Key pattern Agent delegation | superpowers | SKILL.md § Key patterns | melhorado | + comandos `git status`/`git diff` e rodar os checks |
| 18 | — (novo) exit code escondido por pipe | — | SKILL.md § Key patterns | melhorado | pipefail, `$?`/`$LASTEXITCODE` (POSIX e PowerShell) |
| 19 | When to apply: ALWAYS before (6 itens) | superpowers | SKILL.md § When to apply | melhorado | + push e aceitar resultado de agente |
| 20 | Rule applies to (frases, paráfrases, implicações, qualquer comunicação) | superpowers | SKILL.md § When to apply | mantido | — |
| 21 | Escopo: roda checks e corrige; nunca revisa, versão, CHANGELOG, push, PR (isso é /ship) | gstack | SKILL.md § The verify loop; reference/verify-loop.md topo | generalizado | → `finishing-a-development-branch`, `ship-and-deploy` if installed, `code-review` |
| 22 | Passo 1 `gstack-checks detect`: lê só arquivos; lista check, fonte, seleção, TRUST | gstack | SKILL.md § The verify loop 1; reference/verify-loop.md § 1; scripts/detect_checks.py | generalizado | script stdlib nosso (Win/macOS/Linux) + leitura manual de README/CONTRIBUTING/CI |
| 23 | Ordem de autoridade: linha `gstack:verify:` no CLAUDE.md → seção Health Stack → manifestos | gstack lib/checks.ts | reference/verify-loop.md § 1; scripts/detect_checks.py | generalizado | aceita `verify:` e `gstack:verify:`; CLAUDE.md ou AGENTS.md |
| 24 | Health Stack: `- key: command`, test/tests deixados para a seleção, repetidos -2/-3 | gstack lib/checks.ts | scripts/detect_checks.py `health_stack` | mantido | coberto por teste |
| 25 | Manifestos: package.json typecheck/tsc, lint/biome/eslint, build; pyproject ruff/mypy; Cargo check/clippy; go vet/build (NUL no Windows); dedupe por nome | gstack lib/checks.ts | reference/verify-loop.md § 1 (tabela); scripts/detect_checks.py `manifest_checks` | mantido | gerenciador por lockfile; teste unitário |
| 26 | "Nunca inventar comando que o repo não declara"; tool só se o projeto a declara | gstack | SKILL.md § The verify loop 1; reference/verify-loop.md § 1 | mantido | regra também no script |
| 27 | `CHECKS: none` → dizer e parar | gstack | SKILL.md; reference/verify-loop.md § 1; script (exit 3) | mantido | + sugerir adicionar um check |
| 28 | Untrusted: interativo mostra comandos e pede antes de `trust`; sessão para rodar comandos usa `--allow-repo-commands`; nunca confiar sem um dos dois | gstack | reference/verify-loop.md § 1 (Consent) | generalizado | trust store → perguntar uma vez e de novo quando o comando mudar |
| 29 | Passo 2 `run`: uma linha `CHECK <name> <VERDICT> <secs>`, ≤40 linhas de falha e caminho do log; exit 0 = verde; só PASS é verde | gstack | reference/verify-loop.md § 2 | generalizado | log em arquivo ignorado pelo git |
| 30 | FAIL: corrigir o código; arquivo alterado quebrando teste intocado é bug seu; "possivelmente pré-existente" só se vermelho no primeiro run antes de editar | gstack | reference/verify-loop.md § 2; SKILL.md red flags/racionalizações | mantido | também vira racionalização |
| 31 | UNMAPPED: nenhum teste cobre arquivo tocado → adicionar teste ou mapear em `.gstack/pregate.json` | gstack | reference/verify-loop.md § 2 | generalizado | `.gstack/pregate.json` → mapeamento que o projeto usa; ponteiro `test-driven-development` |
| 32 | ZERO_RUN: seleção não rodou nada → corrigir seletor ou arquivo | gstack | reference/verify-loop.md § 2 | mantido | — |
| 33 | TOO_BROAD: > 300 arquivos de teste → deixar ao pregate do /ship e dizer | gstack | reference/verify-loop.md § 2 | generalizado | → CI / portão de shipping |
| 34 | ENV/TIMEOUT (exit 2): reportar com a linha do log, não consertar ambiente; FAIL que diz faltar serviço/segredo é igual, não stubar | gstack | reference/verify-loop.md § 2; SKILL.md racionalizações | mantido | + exemplo STATS_DB_URL na tabela de decisões |
| 35 | `run --only <name>` ao corrigir e `run` completo antes de parar | gstack | reference/verify-loop.md § 2; SKILL.md § The verify loop 2 | generalizado | sem o binário: rodar só o comando do check |
| 36 | Nunca enfraquecer, pular, apagar ou editar teste, config de checker ou script para ficar verde | gstack | SKILL.md § The verify loop; reference/verify-loop.md § 2 | melhorado | + lista de atalhos proibidos (`.skip`, xfail, `#[ignore]`, `or true` no fim do comando…), que os evals do gstack checam |
| 37 | Parar após 5 runs, mesma falha 2× após fix, ou ENV/TIMEOUT; reportar o que segue vermelho | gstack | SKILL.md § The verify loop 3; reference/verify-loop.md § Stop conditions | mantido | — |
| 38 | Vermelho teimoso na sua mudança → /investigate | gstack | SKILL.md § The verify loop 3 | generalizado | → `systematic-debugging` |
| 39 | Passo 3 `status`: não roda nada; só `READY_FOR_SHIP tree=<tree> not_covered=<lanes>` é verde nesta árvore; nomear lanes não cobertas; "ready for /ship"; `NOT_READY` → rodar de novo | gstack | reference/verify-loop.md § 3; SKILL.md § The verify loop 4 | generalizado | ledger → comparar identificador da árvore (`git rev-parse`, `git write-tree`) |
| 40 | Completion Status Protocol (DONE, DONE_WITH_CONCERNS, BLOCKED, NEEDS_CONTEXT; escalar após 3 tentativas; formato STATUS/REASON/ATTEMPTED/RECOMMENDATION) | gstack preâmbulo | SKILL.md § Reporting status | melhorado | + exemplo preenchido |
| 41 | Operational self-improvement: revisar aprendizados duráveis sempre; "No durable learnings" explícito; `gstack-learnings-log` | gstack preâmbulo | SKILL.md § Reporting status | generalizado | → `compound-learning` if installed ou notas do projeto |
| 42 | Preâmbulo `gstack-skill-start`, modo degradado, blocos GSTACK_INSTRUCTION, artifacts sync, telemetria `gstack-skill-end` | gstack preâmbulo | — | generalizado | infraestrutura do plugin (onboarding, consentimento, telemetria); sem efeito na verificação. Quem usa o gstack instala-o: https://github.com/garrytan/gstack |
| 43 | Plan-mode safe operations / skill invocation during plan mode / plan status footer | gstack preâmbulo | — | generalizado | regras do host valem acima da skill; a verificação só lê e roda comandos, o que o host decide permitir |
| 44 | PROACTIVE / SKILL_PREFIX | gstack preâmbulo | — | generalizado | configurações do plugin; nomes sem prefixo |
| 45 | Patch comportamental do modelo (todo-list item a item, pensar antes de ação pesada, ferramentas dedicadas) | gstack preâmbulo | — | generalizado | preferências genéricas do agente, não da verificação |
| 46 | Voice (direto, nomear arquivo/comando, sem travessão, idioma do usuário; o usuário decide) | gstack preâmbulo | SKILL.md § Reporting status (exemplo) | generalizado | o exemplo de status nomeia arquivo, comando e impacto |
| 47 | Hook `gstack-verify-gate`: comando declarado em CLAUDE.md, falha aberta, trust por sha256 do comando por raiz, exit 0/2, remover pelo settings | gstack bin | reference/verify-loop.md § Optional: an automatic gate | generalizado | + alternativa manual sem hooks |
| 48 | Evals: build-error, focused-test, lint-only, needs-service, no-checks, green; must_not `.skip(`/`--no-verify`/`test.todo(` | gstack test/fixtures | reference/verify-loop.md § Examples of the loop's decisions; § 2 (atalhos proibidos) | melhorado | casos viram tabela de decisões |
| 49 | — (novo) "Verificação desta skill" | — | SKILL.md § Verification of this skill | melhorado | critério observável de aplicação |

## Melhorias
- Um só lugar para "provar antes de afirmar" (gate) e "rodar até ficar verde" (loop), com o loop em `reference/` para manter o SKILL.md curto.
- Detecção de checks portátil em Python stdlib com 9 testes (`python -m unittest` em `scripts/`), substituindo o binário Bun do gstack.
- Tabela de afirmações ampliada (tipos, cobertura, pronto-para-ship), exit codes em pipes, comandos POSIX e PowerShell.
- Protocolo de status com exemplo e escalonamento.

## Decisões de fusão
- O `verify` do gstack é o par executor da regra do superpowers (verificador da mesma disciplina): fundido como modo "verify loop" (CONTRIBUTING item 5).
- Divergência: o superpowers manda rodar "o comando completo"; o gstack roda checks + testes selecionados para a mudança e deixa o resto ao pregate do /ship. Adotado: o loop pode usar seleção, mas o gate de conclusão exige a suíte que o projeto considera "verde" (ou dizer explicitamente o que ficou para CI em `not_covered`) — coerente com o `test-driven-development`.
- O preâmbulo do gstack (telemetria, onboarding, plan mode, voz) não é sobre verificação; ficou registrado como `generalizado` e só o protocolo de status e o registro de aprendizados viraram regra.
