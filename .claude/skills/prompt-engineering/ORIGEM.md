# Origem — prompt-engineering

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| glittercowboy/taches-cc-resources | skills/create-meta-prompts (SKILL.md, README.md, references/ 9 arquivos) | 1757615 | MIT | fundida (modo `pipeline`) |
| jeffallan/claude-skills | skills/prompt-engineer (SKILL.md, references/ 6 arquivos) | 078a25c | MIT | base (fluxo, regras, avaliação) |
| tronghieu/agent-skills | skills/system-prompt-creator (SKILL.md, README.md, references/ 3 arquivos) | 831d1ae | MIT | fundida (modo `system`) |
| affaan-m/ECC | skills/prompt-optimizer/SKILL.md | d2ef268 | MIT | fundida (modo `optimize`) |

Licenças: `LICENSE-glittercowboy-taches-cc-resources.txt`, `LICENSE-jeffallan-claude-skills.txt`, `LICENSE-tronghieu-agent-skills.txt`, `LICENSE-affaan-m-ECC.txt` (todas MIT). Nenhuma SKILL.md de fonte declara `license: Proprietary`.

## Paridade
| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description: escrever, refatorar, avaliar prompts; templates, schemas, rubricas, suítes | jeffallan | frontmatter | fundido | + gatilhos das 4 fontes (24 termos) |
| 2 | Triggers de metadata (CoT, few-shot, lost-in-the-middle, attention budget, token optimization…) | jeffallan | frontmatter | fundido | movidos para a description, onde disparam |
| 3 | Description: system prompts para qualquer LLM, chatbot, agente, custom instructions, mesmo sem dizer "system prompt" | tronghieu | frontmatter | fundido | mantidos "custom instructions", "persona" |
| 4 | Description: pipelines Claude-to-Claude research → plan → implement | taches | frontmatter | fundido | + "meta-prompt", "prompt chain" |
| 5 | Description: optimize/improve/rewrite prompt, help me prompt, 优化prompt…; não para otimizar código | ECC | frontmatter | fundido | exclusão "not for code/performance" preservada |
| 6 | When to use (8 situações) | jeffallan | SKILL § Pick the mode | melhorado | viraram 6 modos com o arquivo a carregar |
| 7 | Core workflow 1–5 (requisitos, desenho, teste, iterar, documentar) | jeffallan | SKILL § Core workflow 1, 4–7 | melhorado | critério de pronto por etapa |
| 8 | Checkpoint: acurácia < 80% → identificar padrões de falha antes de iterar | jeffallan | SKILL § Core workflow 5 | melhorado | + 4 categorias de falha nomeadas |
| 9 | Uma mudança por vez; reduzir tokens | jeffallan | SKILL § Core workflow 6 | melhorado | + "só fica se a métrica sobe e nada regride" |
| 10 | Tabela de references (6 tópicos × quando carregar) | jeffallan | SKILL § Pick the mode | fundido | integrada à tabela de modos |
| 11 | Exemplo zero-shot × few-shot (sentimento) | jeffallan | SKILL § Example | mantido | condensado; já era o exemplo canônico |
| 12 | Exemplo before/after "Summarize this document" | jeffallan | SKILL § Example | mantido | rotulado bad × good |
| 13 | MUST DO (8 itens) | jeffallan | SKILL § Rules / Must | melhorado | + validação com retry usando o erro |
| 14 | MUST NOT (8 itens) | jeffallan | SKILL § Rules / Must not | mantido | "dados sensíveis" virou "segredos ou dados pessoais reais" |
| 15 | Output templates (5 entregáveis) | jeffallan | SKILL § Deliverable | fundido | + architecture/model notes da tronghieu |
| 16 | Coverage note (técnicas, modelos GPT-4/Claude/Gemini) | jeffallan | SKILL § Pick the mode | generalizado | apontado para model-specific.md |
| 17 | Rodapé do autor e link de documentação | jeffallan | ORIGEM § Fontes | generalizado | autoria fica no ORIGEM e na licença |
| 18 | prompt-patterns.md: guia de seleção, zero-shot, few-shot (seleção estática/dinâmica), CoT (zero-shot, estruturado, variantes, exemplo de debug), ReAct (estrutura, exemplo, implementação), Tree-of-Thoughts (estrutura, arquitetura de cache) | jeffallan | reference/prompt-patterns.md | mantido | cópia; seção "Related Skills" virou "Adjacent disciplines" (não são skills da árvore) |
| 19 | prompt-optimization.md: loop de otimização, baseline + checklist + documento, test set representativo | jeffallan | reference/prompt-optimization.md | mantido | idem; modelo do exemplo de baseline fica rotulado como exemplo |
| 20 | prompt-optimization.md: framework diagnóstico (categorias de falha, perguntas, checklist 4 eixos, template de análise de erro) | jeffallan | reference/prompt-optimization.md | mantido | ponteiro no passo 5 da SKILL |
| 21 | prompt-optimization.md: 4 técnicas (refinar instrução, apertar restrição, calibrar exemplos, scaffolding de saída) | jeffallan | reference/prompt-optimization.md | mantido | já tinham antes/depois |
| 22 | prompt-optimization.md: redução de tokens, medição, compressão de contexto | jeffallan | reference/prompt-optimization.md | mantido | cópia |
| 23 | prompt-optimization.md: A/B (desenho, tamanho de amostra ~783/grupo), versionamento (registry YAML, change record) | jeffallan | reference/prompt-optimization.md | mantido | cópia |
| 24 | evaluation-frameworks.md: hierarquia, métricas por tarefa (classificação, geração, extração) | jeffallan | reference/evaluation-frameworks.md | mantido | cópia; ponteiro no modo `evaluate` |
| 25 | evaluation-frameworks.md: LLM-as-judge (prompt básico 4 critérios, pairwise, implementação, redução de viés) | jeffallan | reference/evaluation-frameworks.md | mantido | cópia |
| 26 | evaluation-frameworks.md: arquitetura de suíte, formato de caso, runner, CI (GitHub Actions, thresholds YAML) | jeffallan | reference/evaluation-frameworks.md | mantido | cópia |
| 27 | evaluation-frameworks.md: avaliação humana (quando, guia de notas, inter-rater) e regressão | jeffallan | reference/evaluation-frameworks.md | mantido | cópia |
| 28 | structured-outputs.md: métodos, JSON por prompt, schema, wrapping | jeffallan | reference/structured-outputs.md | mantido | cópia |
| 29 | structured-outputs.md: JSON mode Claude/OpenAI, tool use / function calling | jeffallan | reference/structured-outputs.md | mantido | cópia |
| 30 | structured-outputs.md: padrões de schema (enum, aninhado, condicional), Pydantic, Zod, retry com correção | jeffallan | reference/structured-outputs.md | mantido | regra "validar contra schema" subiu para a SKILL |
| 31 | structured-outputs.md: extração multi-entidade, hierárquica, formulário; batch; simplificação; pitfalls | jeffallan | reference/structured-outputs.md | mantido | pitfall "sem regra de null" virou anti-padrão na SKILL |
| 32 | system-prompts.md: arquitetura, papel, calibração de expertise, consistência de persona | jeffallan | reference/system-prompts.md | mantido | cópia |
| 33 | system-prompts.md: capacidades × restrições, limites, estilo, tom, incerteza | jeffallan | reference/system-prompts.md | mantido | cópia |
| 34 | system-prompts.md: contexto estático/dinâmico, janela de contexto | jeffallan | reference/system-prompts.md | mantido | cópia |
| 35 | system-prompts.md: guardrails de entrada, defesa contra injection, canary token, guardrails de saída, templates de resposta, Markdown, dicas por modelo | jeffallan | reference/system-prompts.md | melhorado | + anti-padrão: canary detecta, não impede |
| 36 | context-management.md: orçamento, componentes, XML, ordenação | jeffallan | reference/context-management.md | mantido | modo `context` |
| 37 | context-management.md: lost-in-the-middle, poisoning, distraction | jeffallan | reference/context-management.md | mantido | lost-in-the-middle vira anti-padrão na SKILL |
| 38 | context-management.md: four-bucket, compactação, KV-cache, observation masking, refocusing, métricas, checklist, quando não usar | jeffallan | reference/context-management.md | mantido | vizinha `context-budget` citada para sessões longas |
| 39 | Processo de 5 passos (entrevista, análise, estrutura, rascunho, revisão) | tronghieu | SKILL § Core workflow 1–4, 7 | fundido | unificado com o fluxo jeffallan (teste e iteração entram entre rascunho e revisão) |
| 40 | Entrevista: 10 essenciais; defaults sugeridos e confirmados | tronghieu | SKILL § Core workflow 1 | mantido | lista inline |
| 41 | "What else might users ask?" — cenários adjacentes | tronghieu | SKILL § Core workflow 1 | mantido | exemplo do bot de cobrança preservado |
| 42 | Tabela de complexidade (simple/moderate/complex × tamanho) | tronghieu | SKILL § Core workflow 2 | mantido | inline |
| 43 | Seções necessárias (9) e domain playbooks | tronghieu | SKILL § Core workflow 2 | mantido | inline |
| 44 | Estrutura XML de 7 seções e alternativa Markdown; por que estrutura importa | tronghieu | SKILL § Core workflow 3 | melhorado | "nunca misturar" explícito |
| 45 | Ordenação: material longo no topo, ~30%, anchoring | tronghieu | SKILL § Core workflow 3 | mantido | — |
| 46 | P1–P12 com exemplos bad/good (ellipses TTS, markdown) | tronghieu | SKILL § Core workflow 4, § Example; reference/system-prompts/principles.md | mantido | resumo de uma linha por princípio + detalhe na reference |
| 47 | Padrões de domínio: raw data preservation, confidence + notes, operational playbooks | tronghieu | SKILL § Core workflow 4 | mantido | — |
| 48 | Checklist de revisão (estrutura, conteúdo, completude, modelo/validação) | tronghieu | SKILL § Review checklist | mantido | compactado sem perder item |
| 49 | Tabela comparativa Claude 4.6 / GPT-5 / Gemini 3 | tronghieu | reference/system-prompts/model-specific.md | generalizado | versões envelhecem: a SKILL aponta para a reference em vez de fixar a tabela |
| 50 | Ler references seletivamente; SKILL basta para prompts simples | tronghieu | SKILL § Pick the mode | mantido | virou coluna "Load" |
| 51 | Output format: prompt em bloco, notas de arquitetura, notas de modelo, 3–5 test prompts | tronghieu | SKILL § Deliverable | fundido | com os 5 entregáveis jeffallan |
| 52 | principles.md: P1–P12 detalhados | tronghieu | reference/system-prompts/principles.md | mantido | cópia |
| 53 | templates.md: 7 templates (chatbot, agêntico, conteúdo, extrator, código, suporte, pesquisa) + notas de uso | tronghieu | reference/system-prompts/templates.md | mantido | cópia |
| 54 | model-specific.md: Claude, GPT-5, Gemini (forças, quirks, API, padrões), cross-model, open-source | tronghieu | reference/system-prompts/model-specific.md | mantido | cópia |
| 55 | README (en/vi/zh): instalação e o que a skill faz | tronghieu | SKILL § Tool portability; ORIGEM | generalizado | instalação é `skilltree instalar`; READMEs traduzidos não trazem comportamento novo |
| 56 | Objetivo: prompts Claude-to-Claude com XML + metadata, SUMMARY.md, pasta por prompt | taches | SKILL § Mode pipeline | mantido | — |
| 57 | Workflow 1–7 e árvore `.prompts/` | taches | reference/meta-prompts/workflow.md § 2 | mantido | — |
| 58 | Context probe (`!` com find/ls/expr) | taches | workflow.md § 0 | melhorado | + PowerShell; padding de 3 dígitos; `find` com parênteses corretos |
| 59 | Intake: sem contexto → pergunta Purpose (Do/Plan/Research/Refine) | taches | workflow.md § 1 | mantido | — |
| 60 | Inferência por palavras-chave (4 listas) | taches | workflow.md § 1 | melhorado | tabela; + caso de duas finalidades → cadeia |
| 61 | Adaptive analysis: purpose, topic kebab-case, complexidade, estrutura, target | taches | workflow.md § 1 | melhorado | + ASCII/minúsculas |
| 62 | Chain detection com multiSelect e sugestão por tópico | taches | workflow.md § 1 | mantido | — |
| 63 | Perguntas contextuais 2–4 roteadas por finalidade | taches | workflow.md § 1; reference/meta-prompts/question-bank.md | melhorado | + pular o que já foi respondido |
| 64 | Decision gate (Proceed / Ask more / Add context) em loop | taches | workflow.md § 1 | mantido | — |
| 65 | Finalization: mensagem de confirmação | taches | workflow.md § 1 | mantido | + critério de pronto |
| 66 | Estrutura de prompt (7 partes), metadata Research/Plan, SUMMARY obrigatório | taches | workflow.md § 2 | mantido | — |
| 67 | File creation (pasta, completed/, caminhos) | taches | workflow.md § 2 | mantido | — |
| 68 | Apresentação single e multi (decision tree inline) | taches | workflow.md § 3 | mantido | — |
| 69 | Execução single / sequential (progresso) / parallel (todas num só message) / mixed DAG (camadas) | taches | workflow.md § 4 Modes | melhorado | + alternativa sem subagentes (sessão nova por estágio) |
| 70 | Detecção de dependência por @, ciclos, inferência por finalidade, dependência faltante (3 opções) | taches | workflow.md § 4 Dependency | mantido | — |
| 71 | Validação 6 checks e opções de falha | taches | workflow.md § 4 Validation | melhorado | separa checks mecânicos (grep/Select-String) do julgamento |
| 72 | Relatórios de falha sequencial e paralelo | taches | workflow.md § 4 Failure reports | mantido | condensados |
| 73 | Arquivamento (timing sequencial × paralelo, mv) | taches | workflow.md § 4 Archiving | melhorado | + Move-Item |
| 74 | Apresentação de resultado single (SUMMARY inline) e chain | taches | workflow.md § 4 Results | mantido | — |
| 75 | Casos especiais: re-run, conflito, commit, prompts recursivos | taches | workflow.md § 5 | melhorado | commit nomeando caminhos |
| 76 | Success criteria (criação, execução, qualidade de pesquisa) | taches | workflow.md § Success criteria | mantido | + verificação na SKILL |
| 77 | README: problema, solução, comando `/create-meta-prompt`, exemplos de uso e fluxo | taches | SKILL § Mode pipeline; workflow.md | generalizado | comando vira modo da skill |
| 78 | do-patterns.md (template, referência a artefatos, saída explícita, verificação, variações simples/complexo, não-código) | taches | reference/meta-prompts/do-patterns.md | mantido | cópia; links ajustados |
| 79 | plan-patterns.md (template, fases do tamanho de um prompt, execution hints, roadmap / decision framework / process) | taches | reference/meta-prompts/plan-patterns.md | mantido | cópia |
| 80 | research-patterns.md (sessão, escopo, fontes, verification checklist, QA, pre-submission, escrita incremental, tipos de pesquisa) | taches | reference/meta-prompts/research-patterns.md | mantido | cópia |
| 81 | research-pitfalls.md (8 armadilhas, 5 red flags, melhoria contínua, checklist) | taches | reference/meta-prompts/research-pitfalls.md | mantido | cópia |
| 82 | refine-patterns.md (template, preservar, feedback, versionamento, 4 tipos, pastas) | taches | reference/meta-prompts/refine-patterns.md | mantido | cópia |
| 83 | intelligence-rules.md (complexidade, extended thinking, ferramentas paralelas, contexto, streaming, profundidade, why, verificação) | taches | reference/meta-prompts/intelligence-rules.md | mantido | cópia |
| 84 | metadata-guidelines.md, summary-template.md, question-bank.md | taches | reference/meta-prompts/ | mantido | cópia |
| 85 | Advisory only; "just do it" não muda para implementação | ECC | prompt-optimizer.md topo; SKILL § Mode optimize | mantido | — |
| 86 | Do Not Use When (código/performance, configuração, inventário, "just do it") | ECC | prompt-optimizer.md topo | generalizado | configure-ecc → instrucoes-de-projeto; skill-stocktake → skill-audit |
| 87 | Phase 0: CLAUDE.md + 11 marcadores de stack | ECC | prompt-optimizer.md § Phase 0 | melhorado | + AGENTS.md/GEMINI.md/.cursorrules |
| 88 | Phase 1: 9 intenções com palavras-sinal (en + zh) | ECC | prompt-optimizer.md § Phase 1 | mantido | palavras zh preservadas |
| 89 | Phase 2: 5 escopos × heurística × orquestração | ECC | prompt-optimizer.md § Phase 2 | mantido | — |
| 90 | Phase 3: componentes ECC por intenção e por stack | ECC | prompt-optimizer.md § Phase 3 | generalizado | mapeados para skills desta árvore; stacks sem skill viram "convenções do projeto"; checar o instalado antes |
| 91 | Phase 4: 11 itens de contexto faltante; 3+ → até 3 perguntas | ECC | prompt-optimizer.md § Phase 4 | melhorado | + abaixo de 3: assumir dentro do prompt |
| 92 | Phase 5: ciclo de vida, recomendação de modelo, divisão multi-prompt, save/resume-session | ECC | prompt-optimizer.md § Phase 5 | generalizado | modelo por tier (versões envelhecem); session-handoff |
| 93 | Output format 5 seções + rodapé, na língua do usuário | ECC | prompt-optimizer.md § Output format | mantido | — |
| 94 | Quick patterns por intenção | ECC | prompt-optimizer.md § Output format 4 | generalizado | sem slash commands ECC |
| 95 | Exemplos de gatilho e 3 exemplos (zh login, Go PATCH, EPIC monólito) | ECC | prompt-optimizer.md § Examples | generalizado | comandos trocados por skills; + par bad × good |
| 96 | Related components (configure-ecc, skill-stocktake, search-first, blueprint, strategic-compact, cost-aware) | ECC | prompt-optimizer.md § Related | generalizado | skill-audit, deep-research, project-roadmap, context-budget |

## Melhorias
- Quatro skills de prompt viram uma com seis modos e uma tabela "situação → modo → arquivo a carregar"; vizinhas (skill-creator, subagent-creator, agent-evals, slash-command-creator, context-budget) delimitadas.
- Fluxo único com critério de pronto por etapa, unindo entrevista/estrutura/princípios (tronghieu) com teste/iteração medidos (jeffallan).
- Seção de anti-padrões nova (shouting, regras contraditórias, injection sem delimitador, canary como segurança, JSON sem schema).
- Como verificar o resultado por modo (incluindo grep das tags de metadata).
- Portabilidade: probe em PowerShell, execução sem subagentes, sem `AskUserQuestion`.

## Decisões de fusão
- jeffallan é a base (cobertura mais ampla: padrões, avaliação, otimização, schemas, contexto). tronghieu entra como modo `system`; onde os dois falam de system prompts, os princípios P1–P12 da tronghieu guiam o rascunho e o `system-prompts.md` da jeffallan fica como referência de guardrails/injection — os dois arquivos ficam separados porque cobrem ângulos diferentes (princípios × implementação).
- taches create-meta-prompts entra como modo `pipeline`: técnica de prompt encadeado, mesmo propósito (escrever prompts), sem gatilho próprio fora de "prompt chain".
- ECC prompt-optimizer entra como modo `optimize` (variação: otimizar o prompt do usuário). Tabelas de componentes ECC foram mapeadas para skills da árvore; o resto ficou.
- Divergência: tronghieu fixa uma tabela de modelos (Claude 4.6/GPT-5/Gemini 3) e ECC fixa Sonnet/Opus 5. Escolhido recomendar por tier e manter os detalhes datados em `model-specific.md`, porque nomes de modelo envelhecem mais rápido que a skill.
