# Origem — agent-evals

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| affaan-m/ECC | skills/eval-harness/SKILL.md | d2ef268 | MIT | base (modo `edd`) |
| affaan-m/ECC | skills/agent-eval/SKILL.md | d2ef268 | MIT | fundida (modo `compare`) |
| affaan-m/ECC | skills/agent-self-evaluation (SKILL.md, references/evaluation-criteria.md, references/hook-integration.md, templates/evaluation-report.md, examples/high-score-example.md, examples/low-score-example.md, scripts/evaluate.py) | d2ef268 | MIT | fundida (modo `self-check`) |

Licença: `LICENSE-affaan-m-ECC.txt` (MIT). Nenhuma das três declara `Proprietary` (agent-eval declara `license: MIT`).

## Paridade
| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description: comparação head-to-head de agentes; pass rate, custo, tempo, consistência | agent-eval | frontmatter | fundido | + gatilhos "compare Claude Code vs Aider vs Codex", "benchmark agents" |
| 2 | Description: EDD, capability/regression, 4 graders, pass@k/pass^k, benchmark entre versões | eval-harness | frontmatter | fundido | todos os gatilhos mantidos |
| 3 | Description: após tarefa não trivial, 5 eixos, scorecard 1–5 | self-evaluation | frontmatter | fundido | + "rate yourself", "how good was that" |
| 4 | When to Activate (4 situações) | agent-eval | SKILL § When to use; compare-agents.md topo | melhorado | + comparar setups do mesmo agente (skill, prompt, modelo) |
| 5 | Instalação: revisar o código antes de instalar | agent-eval | compare-agents.md § Option A | mantido | link do repositório junto |
| 6 | YAML de tarefa (name, description, repo, files, prompt, judge, commit) | agent-eval | compare-agents.md § Task definitions | mantido | — |
| 7 | Isolamento por git worktree, sem Docker | agent-eval | compare-agents.md § Option B | melhorado | protocolo manual completo com comandos e limpeza |
| 8 | Tabela de métricas (4) | agent-eval | compare-agents.md § Metrics | mantido | — |
| 9 | Workflow: definir tarefas, rodar (4 passos por run), comparar | agent-eval | compare-agents.md § Option A/B; SKILL § Mode compare | melhorado | + results.csv e "n/a" em vez de estimar custo |
| 10 | Exemplo de relatório em tabela | agent-eval | compare-agents.md § Option A | mantido | — |
| 11 | Judge types: pytest/command, grep, llm | agent-eval | compare-agents.md § Task definitions | mantido | agrupados num bloco |
| 12 | Best practices (6) | agent-eval | compare-agents.md § Best practices | melhorado | + mesma máquina/janela; worktree não isola rede nem credenciais |
| 13 | Link do repositório | agent-eval | compare-agents.md § Option A | mantido | — |
| 14 | When to Activate (5) | eval-harness | SKILL § When to use | mantido | "Claude Code" generalizado para agentes |
| 15 | Filosofia EDD (4 pontos) | eval-harness | eval-driven-development.md topo | mantido | — |
| 16 | Capability eval (template) | eval-harness | eval-driven-development.md § Eval types | mantido | — |
| 17 | Regression eval (template) | eval-harness | eval-driven-development.md § Eval types | mantido | — |
| 18 | Code grader (3 exemplos bash) | eval-harness | eval-driven-development.md § Graders 1 | melhorado | + equivalentes PowerShell |
| 19 | Model grader (prompt) | eval-harness | eval-driven-development.md § Graders 3 | melhorado | + 4 técnicas contra ruído do juiz |
| 20 | Human grader (template) | eval-harness | eval-driven-development.md § Graders 4 | mantido | — |
| 21 | Rule grader (regex/schema) da seção Product Evals | eval-harness | eval-driven-development.md § Graders 2 | fundido | entrou na lista única de graders, ordenada por determinismo |
| 22 | pass@k (definição, pass@1, pass@3, alvo > 90%) | eval-harness | eval-driven-development.md § Metrics | melhorado | + estimador não enviesado |
| 23 | pass^k (definição, pass^3, caminhos críticos) | eval-harness | eval-driven-development.md § Metrics | melhorado | + fórmula (c/n)^k |
| 24 | Thresholds recomendados (≥0.90, =1.00) e guia pass@k da v1.8 | eval-harness | eval-driven-development.md § Metrics; SKILL § Mode edd | fundido | duplicata entre duas seções da fonte unificada |
| 25 | Workflow 1–4 (definir, implementar, avaliar, reportar) com exemplos | eval-harness | eval-driven-development.md § Workflow; SKILL § Mode edd | mantido | + critério de pronto |
| 26 | Integração `/eval define/check/report` e arquivo em `.claude/evals/` | eval-harness | eval-driven-development.md § Integration points | generalizado | três momentos sem comando; slash-command-creator para criar o comando |
| 27 | Armazenamento (.md, .log, baseline.json) | eval-harness | eval-driven-development.md § Storage | melhorado | + formato de linha do log; `.evals/` neutro |
| 28 | Best practices (7) | eval-harness | eval-driven-development.md § Best practices | mantido | — |
| 29 | Exemplo "Adding Authentication" (4 fases) | eval-harness | eval-driven-development.md § Worked example | mantido | — |
| 30 | Local Framework Utilities (capsule, inspection, replay, receipt, capsule group; execução recusada sem contenção) | eval-harness | eval-driven-development.md § About the source's local utilities; § Anti-patterns | generalizado | ferramentas internas do repositório ECC não copiadas; regras transferíveis (log append-only com SHA, fixtures fixas, fail closed, inspeção ≠ execução) mantidas |
| 31 | Product evals (quando usar, 4 graders) | eval-harness | eval-driven-development.md § Product evals | mantido | + dataset congelado de entradas reais anonimizadas |
| 32 | Eval anti-patterns (4) | eval-harness | eval-driven-development.md § Anti-patterns; SKILL § Anti-patterns | melhorado | + como tratar grader instável |
| 33 | Layout mínimo (definição, log, release snapshot) | eval-harness | eval-driven-development.md § Storage | fundido | junto com Eval Storage |
| 34 | Propósito: reflexão, não gate | self-evaluation | SKILL § Mode self-check | mantido | — |
| 35 | When to Activate (6) | self-evaluation | SKILL § Mode self-check / When | mantido | — |
| 36 | When to Skip (4) | self-evaluation (template) | SKILL § Mode self-check / Skip | mantido | subiu do template para o fluxo |
| 37 | Tabela dos 5 eixos | self-evaluation | SKILL § Mode self-check | mantido | — |
| 38 | Escala 1–5 | self-evaluation | SKILL § Mode self-check | mantido | — |
| 39 | Evidence rule ("show the gap") | self-evaluation | SKILL § Mode self-check | mantido | — |
| 40 | Passo 1 coletar (4 itens) | self-evaluation | SKILL § self-check passo 1 | mantido | — |
| 41 | Passo 2 pontuar cada eixo sem média prévia | self-evaluation | SKILL § self-check passo 2 | mantido | — |
| 42 | Passo 3 relatório (5 elementos) | self-evaluation | SKILL § self-check passo 3 | mantido | — |
| 43 | Passo 4 aplicar melhoria (≤3, < 30 s, flag) | self-evaluation | SKILL § self-check passo 4 | fundido | unido com Post-Evaluation Actions do template |
| 44 | Post-Evaluation Actions (4 faixas) | self-evaluation (template) | SKILL § self-check passo 4 | mantido | — |
| 45 | Exemplos inline good (4.6) e weak (2.8) | self-evaluation | reference/examples/*.md; SKILL § Good × bad | fundido | apontam para os exemplos completos, que cobrem o mesmo caso |
| 46 | Anti-padrões (4: tudo 5, scope creep, re-litigar, preferência) | self-evaluation | SKILL § Anti-patterns | mantido | — |
| 47 | Best practices (6) | self-evaluation | SKILL § Best practices | mantido | condensadas |
| 48 | Related skills (agent-eval, verification-loop, security-review) | self-evaluation | SKILL § When to use | generalizado | verification-loop → verification-before-completion; agent-eval já é modo |
| 49 | evaluation-criteria.md: âncoras 1–5 por eixo (5 tabelas) | self-evaluation | reference/self-evaluation-criteria.md | mantido | cópia integral do conteúdo |
| 50 | evaluation-criteria.md: 4 edge cases | self-evaluation | reference/self-evaluation-criteria.md; SKILL § Edge cases | mantido | resumidos também na SKILL |
| 51 | hook-integration.md: hook Stop de lembrete | self-evaluation | reference/self-evaluation-hooks.md | melhorado | locais de config atuais (settings.json); chave `description` fora do schema de hooks retirada do JSON |
| 52 | hook-integration.md: matcher opcional em Stop etc. | self-evaluation | reference/self-evaluation-hooks.md | mantido | — |
| 53 | hook-integration.md: uso do evaluate.py via pipe/arquivos | self-evaluation | SKILL § Heuristic first pass | melhorado | `python` em vez de `python3` (Windows) |
| 54 | hook-integration.md: PostToolUse Bash; regex com word boundary | self-evaluation | reference/self-evaluation-hooks.md | melhorado | + por que `test` substring falha |
| 55 | hook-integration.md: hooks opt-in; uso manual recomendado | self-evaluation | reference/self-evaluation-hooks.md topo; SKILL § Tool portability | mantido | — |
| 56 | Template de relatório | self-evaluation | templates/self-evaluation-report.md | mantido | referência ao script renomeado |
| 57 | Quick reference: gatilhos de pontuação (14 sinais) | self-evaluation | templates/self-evaluation-report.md | mantido | — |
| 58 | examples/high-score-example.md | self-evaluation | reference/examples/high-score-example.md | mantido | cópia |
| 59 | examples/low-score-example.md | self-evaluation | reference/examples/low-score-example.md | mantido | cópia |
| 60 | evaluate.py: 5 checagens heurísticas, thresholds, relatório, veredito, leitura arquivo/texto/stdin/interativo | self-evaluation | scripts/self_evaluate.py | melhorado | leitura em UTF-8 e saída UTF-8 forçada (cp1252 quebrava as barras █ no Windows); shebang `python`; 9 testes novos em scripts/test_self_evaluate.py |

## Melhorias
- Três skills de avaliação de agente numa só, com tabela de modos e de vizinhas (prompt-engineering, skill-audit, verification-before-completion, test-driven-development).
- `compare` deixa de depender do CLI externo: protocolo manual com worktrees, CSV e limpeza verificável; o CLI continua como opção A.
- Graders numa ordem única por determinismo; estimadores de pass@k/pass^k explícitos.
- Script corrigido para Windows e coberto por testes (`python -m unittest discover -s scripts`, 9 testes verdes).
- "Como verificar" por modo.

## Decisões de fusão
- eval-harness é a base: é o arcabouço (tipos de eval, graders, métricas). agent-eval é a variação "comparar agentes" e agent-self-evaluation é o grader humano/modelo aplicado pelo próprio agente — complementos do mesmo propósito (medir trabalho de agente), viram modos.
- Avaliação de *prompt* fica na skill prompt-engineering (modo `evaluate`); aqui se avalia o trabalho do agente. As duas se citam.
- Divergência: eval-harness tinha thresholds em duas seções (`> 90%` e `>= 0.90`); adotado `≥ 0.90` (a versão mais recente, v1.8).
