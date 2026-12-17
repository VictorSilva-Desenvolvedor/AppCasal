# Origem — brainstorming

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| obra/superpowers | skills/brainstorming | 22f0b46 | MIT | base |
| EveryInc/compound-engineering-plugin | skills/ce-brainstorm | 173bd33 | MIT | fundida (modo Design profundo) |
| EveryInc/compound-engineering-plugin | skills/ce-ideate | 173bd33 | MIT | fundida (modo Ideate) |
| ayoubben18/ab-method | .agents/skills/grill-me | 93fdad3 | MIT | fundida (modo Grill) |
| tronghieu/agent-skills | skills/brainstorm-coach | 831d1ae | MIT | fundida (modo Coach) |
| robertguss/claude-skills | skills/brainstorm | f7fd35e | Proprietary (declarada na skill) | não copiada |

## Paridade
| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Premissa: você constrói o que acredita que o parceiro quer; descobrir o que e por quê | superpowers | SKILL.md § intro | mantido | texto original já ideal; preservado |
| 2 | Teste 'o que você realmente sabe?' (tarefa clara → faça e diga) | superpowers | § First: What Do You Actually Know? | mantido | original já preciso |
| 3 | Ordem obrigatória: abordagens → design doc → aprovação → writing-plans | superpowers | § First… | generalizado | superpowers:writing-plans → `writing-plans` |
| 4 | Atalho: nada aberto → passos 1–3 na primeira mensagem | superpowers | § First… | mantido | preservado |
| 5 | Duas coisas que não são implementar (spike aceito; opt-out) | superpowers | § First… | mantido | preservado |
| 6 | Look Before You Ask: ler contexto/código antes da 1ª mensagem; nunca perguntar o que o projeto responde | superpowers | § Look Before You Ask | melhorado | + verificar alegações de ausência, regras do projeto, conflito de glossário, scout (do compound) |
| 7 | 1ª mensagem quando já disseram o que querem (~200 palavras, eco, achados, correções, pergunta do porquê) | superpowers | § Your First Message | melhorado | preservado + exemplo bom × ruim |
| 8 | 1ª mensagem quando não disseram: uma pergunta aberta + por que pergunta (exemplo padaria) | superpowers | § Your First Message | mantido | exemplo preservado |
| 9 | Final da mensagem: pediram brainstorming × não pediram (oferta de só mergulhar) | superpowers | § Your First Message | mantido | preservado |
| 10 | Opt-out: declarar escolha de plataforma/linguagem e seguir | superpowers | § Your First Message | mantido | preservado |
| 11 | Regra: perguntar só o que muda o que é construído; resto vira proposta | superpowers | § The Conversation | mantido | preservado |
| 12 | Passos de processo são decisões suas; uma pergunta por vez; linguagem simples; sem jargão | superpowers | § The Conversation | mantido | preservado |
| 13 | Get them describing: perguntas abertas até saber o porquê | superpowers | § The Conversation | mantido | preservado |
| 14 | How it gets made: ler quem quer decidir o como | superpowers | § The Conversation | mantido | preservado |
| 15 | Ground to cover (6 territórios, nunca lidos como perguntas) | superpowers | § The Conversation | mantido | lista preservada |
| 16 | Perguntas específicas, socráticas (exemplo da votação) | superpowers | § The Conversation | mantido | exemplo preservado |
| 17 | Do recon | superpowers | § The Conversation | melhorado | + prompts de pesquisadores opcionais |
| 18 | Lay out the approaches em mensagem própria; 2–3 concretas; recomendar uma | superpowers | § The Conversation | fundido | + ângulo não óbvio, teste anti-genérico, apresentar antes de recomendar, menor escopo (ce-brainstorm approaches) |
| 19 | Show, don't tell + 5 momentos visuais | superpowers | § The Conversation | mantido | preservado |
| 20 | Spike to feel things out | superpowers | § The Conversation | fundido | + critério caro de desfazer do ce-brainstorm (regra 7 de interação) |
| 21 | Play It Back em blocos de 200–300 palavras | superpowers | § Play It Back | mantido | preservado |
| 22 | Só o que disseram entra como deles; resto é proposta | superpowers | § Play It Back | mantido | preservado |
| 23 | Checagem de esboço visual antes do bloco | superpowers | § Play It Back | mantido | preservado |
| 24 | Size the Work: tabela pequeno × projeto | superpowers | § Size the Work | mantido | preservado |
| 25 | Parte Approaches obrigatória no doc | superpowers | § Size the Work | mantido | preservado |
| 26 | Cresceu no meio → pare e suba de tamanho; vários projetos → um por vez | superpowers | § Size the Work | mantido | preservado |
| 27 | Conteúdo do design escrito (6 pontos) | superpowers | § The Written Design | melhorado | + proveniência das decisões e suposições explícitas; + self-review |
| 28 | Onde vai: docs/superpowers/specs/… | superpowers | § The Written Design | generalizado | → docs/specs/ ou convenção do projeto |
| 29 | Builder check com subagente e três pilhas | superpowers | § The Written Design | melhorado | + alternativa sem subagente detalhada (sessão nova) |
| 30 | Prompt do builder check | superpowers | reference/builder-check-prompt.md | mantido | texto do prompt intacto |
| 31 | HARD-GATE (o que é construir, exceções, próximo passo só writing-plans) | superpowers | § HARD-GATE | generalizado | nome da skill sem prefixo |
| 32 | Red flags (6 linhas) | superpowers | § Red Flags | melhorado | +5 linhas (perguntas empilhadas, reabrir decidido, ausência não verificada, escopo extra, UI não é visual) |
| 33 | Visual companion: oferta just-in-time, mensagem própria, texto da oferta | superpowers | § Visual Companion | mantido | preservado |
| 34 | Recusou → não oferecer de novo; por pergunta: ver ajuda? | superpowers | § Visual Companion | melhorado | + fallback sem navegador |
| 35 | visual-companion.md: quando usar navegador × terminal | superpowers | reference/visual-companion.md | mantido | integral |
| 36 | visual-companion.md: fragmentos × documentos completos | superpowers | reference/visual-companion.md | mantido | integral |
| 37 | visual-companion.md: iniciar sessão, chave ?key=, server-info | superpowers | reference/visual-companion.md | generalizado | .superpowers/ → .brainstorm/ |
| 38 | visual-companion.md: lançamento por plataforma (Claude Code, Codex, Gemini, Copilot, outros, host remoto) | superpowers | reference/visual-companion.md | melhorado | + PowerShell/sem bash, notas de portabilidade |
| 39 | visual-companion.md: o loop (6 passos), tela de espera | superpowers | reference/visual-companion.md | mantido | integral |
| 40 | visual-companion.md: classes CSS, eventos, dicas, nomes de arquivo, limpeza | superpowers | reference/visual-companion.md | mantido | integral |
| 41 | scripts/server.cjs (HTTP+WebSocket, chave de sessão, idle timeout, reuso de porta) | superpowers | scripts/server.cjs | melhorado | removidas imagem remota de marca/telemetria e funções mortas; smoke test da nossa cópia (403 sem chave, serve conteúdo com cookie, para) |
| 42 | scripts/start-server.sh e stop-server.sh | superpowers | scripts/ | generalizado | .superpowers → .brainstorm; testados em Git Bash/Windows |
| 43 | scripts/helper.js e frame-template.html | superpowers | scripts/ | generalizado | título sem marca; resto intacto |
| 44 | light-webserver.js (servidor de visual probes) | compound ce-brainstorm | SKILL.md § Visual Companion (scripts/start-server.sh) | fundido | escolhido o server.cjs: autocontido; light-webserver depende de assets/ fora da skill (annotate.js) |
| 45 | interaction-rules.md: princípios + 10 regras de interação + guia de saída | compound ce-brainstorm | reference/requirements/interaction-rules.md | generalizado | integral; nomes ce-*/lfg → nossas skills ou capacidade descrita; caminhos references/ → reference/ |
| 46 | settled-decisions.md: teste de assentamento, classes de proveniência, anotação | compound ce-brainstorm | reference/requirements/settled-decisions.md | generalizado | integral; nomes ce-*/lfg → nossas skills ou capacidade descrita; caminhos references/ → reference/ |
| 47 | phase-0.md: retomada, classificação, tiers Lightweight/Standard/Deep, coerência | compound ce-brainstorm | reference/requirements/phase-0.md | generalizado | integral; nomes ce-*/lfg → nossas skills ou capacidade descrita; caminhos references/ → reference/ |
| 48 | dialogue.md: scan de contexto, scout, Slack opt-in, pressure test, diálogo, saída 1.3 | compound ce-brainstorm | reference/requirements/dialogue.md | generalizado | integral; nomes ce-*/lfg → nossas skills ou capacidade descrita; caminhos references/ → reference/ |
| 49 | product-pressure-test.md: lentes evidência/especificidade/contrafactual/apego/durabilidade | compound ce-brainstorm | reference/requirements/product-pressure-test.md | generalizado | integral; nomes ce-*/lfg → nossas skills ou capacidade descrita; caminhos references/ → reference/ |
| 50 | blindspot-pass.md: gatilho, oferta, mapa 3–7 itens, reentrada | compound ce-brainstorm | reference/requirements/blindspot-pass.md | generalizado | integral; nomes ce-*/lfg → nossas skills ou capacidade descrita; caminhos references/ → reference/ |
| 51 | approaches.md: fase 2, 2.5 síntese, 2.6 verificação de alegações | compound ce-brainstorm | reference/requirements/approaches.md | generalizado | integral; nomes ce-*/lfg → nossas skills ou capacidade descrita; caminhos references/ → reference/ |
| 52 | bakeoff.md: bake-off de mecanismos | compound ce-brainstorm | reference/requirements/bakeoff.md | generalizado | integral; nomes ce-*/lfg → nossas skills ou capacidade descrita; caminhos references/ → reference/ |
| 53 | synthesis-summary.md: rascunho 3 baldes, síntese, Path A/B, soft-cut | compound ce-brainstorm | reference/requirements/synthesis-summary.md | generalizado | integral; nomes ce-*/lfg → nossas skills ou capacidade descrita; caminhos references/ → reference/ |
| 54 | plan-write.md: quando escrever doc, Ready for Planning Check, vocabulário | compound ce-brainstorm | reference/requirements/plan-write.md | generalizado | integral; nomes ce-*/lfg → nossas skills ou capacidade descrita; caminhos references/ → reference/ |
| 55 | brainstorm-sections.md: contrato de seções do documento de requisitos | compound ce-brainstorm | reference/requirements/brainstorm-sections.md | generalizado | integral; nomes ce-*/lfg → nossas skills ou capacidade descrita; caminhos references/ → reference/ |
| 56 | handoff.md: opções de próximo passo, return-to-caller, resumo | compound ce-brainstorm | reference/requirements/handoff.md | generalizado | integral; nomes ce-*/lfg → nossas skills ou capacidade descrita; caminhos references/ → reference/ |
| 57 | visual-probes.md: oferta texto×visual, probes | compound ce-brainstorm | reference/requirements/visual-probes.md | generalizado | integral; nomes ce-*/lfg → nossas skills ou capacidade descrita; caminhos references/ → reference/ |
| 58 | universal-brainstorming.md: facilitador não-software | compound ce-brainstorm | reference/requirements/universal-brainstorming.md | generalizado | integral; nomes ce-*/lfg → nossas skills ou capacidade descrita; caminhos references/ → reference/ |
| 59 | reasoning-elevation.md: elevação de modelo | compound ce-brainstorm | reference/requirements/reasoning-elevation.md | generalizado | integral; nomes ce-*/lfg → nossas skills ou capacidade descrita; caminhos references/ → reference/ |
| 60 | model-tiers.md: tiers extração/geração/teto | compound ce-brainstorm | reference/requirements/model-tiers.md | generalizado | integral; nomes ce-*/lfg → nossas skills ou capacidade descrita; caminhos references/ → reference/ |
| 61 | output-mode.md: precedência md/html | compound ce-brainstorm | reference/requirements/output-mode.md | generalizado | integral; nomes ce-*/lfg → nossas skills ou capacidade descrita; caminhos references/ → reference/ |
| 62 | publishing.md: publicar cópia | compound ce-brainstorm | reference/requirements/publishing.md | generalizado | integral; nomes ce-*/lfg → nossas skills ou capacidade descrita; caminhos references/ → reference/ |
| 63 | html-rendering.md: invariantes HTML | compound ce-brainstorm | reference/requirements/html-rendering.md | generalizado | integral; nomes ce-*/lfg → nossas skills ou capacidade descrita; caminhos references/ → reference/ |
| 64 | markdown-rendering.md: invariantes Markdown | compound ce-brainstorm | reference/requirements/markdown-rendering.md | generalizado | integral; nomes ce-*/lfg → nossas skills ou capacidade descrita; caminhos references/ → reference/ |
| 65 | verdict-routing.md: rota de veredito | compound ce-brainstorm | reference/requirements/verdict-routing.md | generalizado | integral; nomes ce-*/lfg → nossas skills ou capacidade descrita; caminhos references/ → reference/ |
| 66 | Lightweight termina no chat, sem arquivo | compound ce-brainstorm | SKILL.md § Size the Work + reference/requirements/phase-0.md | fundido | trazido para o fluxo principal em forma curta, com ponteiro |
| 67 | Uma pergunta por turno; ferramenta de pergunta bloqueante com fallback numerado | compound ce-brainstorm | SKILL.md § The Conversation (Asking mechanics) | fundido | trazido para o fluxo principal em forma curta, com ponteiro |
| 68 | YAGNI sobre custo de carregamento | compound ce-brainstorm | SKILL.md § Red Flags | fundido | trazido para o fluxo principal em forma curta, com ponteiro |
| 69 | Verificar antes de afirmar ausência | compound ce-brainstorm | SKILL.md § Look Before You Ask | fundido | trazido para o fluxo principal em forma curta, com ponteiro |
| 70 | Checagem de integração antes de sair do diálogo | compound ce-brainstorm | SKILL.md § The Conversation | fundido | trazido para o fluxo principal em forma curta, com ponteiro |
| 71 | Síntese de escopo antes de escrever | compound ce-brainstorm | SKILL.md § Play It Back | fundido | trazido para o fluxo principal em forma curta, com ponteiro |
| 72 | Rota de veredito e não-software | compound ce-brainstorm | SKILL.md § First… | fundido | trazido para o fluxo principal em forma curta, com ponteiro |
| 73 | Artifact root docs_root/config.yaml e camadas de config | compound ce-brainstorm | reference/requirements/ (handoff.md, output-mode.md, plan-write.md) | generalizado | config do plugin vira config opcional do projeto; contrato preservado |
| 74 | mode:return-to-caller | compound ce-brainstorm | reference/requirements/ (handoff.md, output-mode.md, plan-write.md) | generalizado | config do plugin vira config opcional do projeto; contrato preservado |
| 75 | Saída exclusiva md OU html; caminho <root>/plans/…-plan.md com artifact_contract | compound ce-brainstorm | reference/requirements/ (handoff.md, output-mode.md, plan-write.md) | generalizado | config do plugin vira config opcional do projeto; contrato preservado |
| 76 | scripts/packs-resolve.py | compound ce-brainstorm | nota de portabilidade no topo de reference/requirements/dialogue.md, reasoning-elevation.md, bakeoff.md, visual-probes.md | generalizado | infra do plugin não copiada; instalação do plugin documentada + receita genérica |
| 77 | scripts/peer-job-runner.py | compound ce-brainstorm | nota de portabilidade no topo de reference/requirements/dialogue.md, reasoning-elevation.md, bakeoff.md, visual-probes.md | generalizado | infra do plugin não copiada; instalação do plugin documentada + receita genérica |
| 78 | scripts/elevation-dispatch.sh | compound ce-brainstorm | nota de portabilidade no topo de reference/requirements/dialogue.md, reasoning-elevation.md, bakeoff.md, visual-probes.md | generalizado | infra do plugin não copiada; instalação do plugin documentada + receita genérica |
| 79 | agents/slack-researcher.md | compound ce-brainstorm e ce-ideate | reference/agents/slack-researcher.md | generalizado | uma cópia; integral |
| 80 | Fronteiras 1–7 (ancorar, gerar muitos/criticar todos, mandar para brainstorm, não despachar sem assunto, não imprimir taxonomia, avisar e seguir, custo) | compound ce-ideate | SKILL.md § Ideate mode + reference/ideation/scope-gates.md | fundido | virou modo Ideate desta skill |
| 81 | Seis frames de ideação | compound ce-ideate | SKILL.md § Ideate mode + reference/ideation/divergent-ideation.md | fundido | virou modo Ideate desta skill |
| 82 | Contrato por ideia (título, resumo, eixo, basis, por que importa, meeting test) | compound ce-ideate | reference/ideation/divergent-ideation.md e ideation-sections.md | fundido | virou modo Ideate desta skill |
| 83 | Filtragem adversarial e motivos de rejeição; 5–7 sobreviventes | compound ce-ideate | reference/ideation/post-ideation-workflow.md | fundido | virou modo Ideate desta skill |
| 84 | Próximos passos: brainstorm de uma ideia, refinar, done, commit só do doc | compound ce-ideate | reference/ideation/post-ideation-workflow.md | fundido | virou modo Ideate desta skill |
| 85 | ideate decomposition.md | compound ce-ideate | reference/ideation/decomposition.md | generalizado | integral; nomes adaptados |
| 86 | ideate divergent-ideation.md | compound ce-ideate | reference/ideation/divergent-ideation.md | generalizado | integral; nomes adaptados |
| 87 | ideate grounding.md | compound ce-ideate | reference/ideation/grounding.md | generalizado | integral; nomes adaptados |
| 88 | ideate ideation-sections.md | compound ce-ideate | reference/ideation/ideation-sections.md | generalizado | integral; nomes adaptados |
| 89 | ideate issue-intelligence.md | compound ce-ideate | reference/ideation/issue-intelligence.md | generalizado | integral; nomes adaptados |
| 90 | ideate output-mode.md | compound ce-ideate | reference/ideation/output-mode.md | generalizado | integral; nomes adaptados |
| 91 | ideate post-ideation-workflow.md | compound ce-ideate | reference/ideation/post-ideation-workflow.md | generalizado | integral; nomes adaptados |
| 92 | ideate scope-gates.md | compound ce-ideate | reference/ideation/scope-gates.md | generalizado | integral; nomes adaptados |
| 93 | ideate universal-ideation.md | compound ce-ideate | reference/ideation/universal-ideation.md | generalizado | integral; nomes adaptados |
| 94 | ideate user-research-artifacts.md | compound ce-ideate | reference/ideation/user-research-artifacts.md | generalizado | integral; nomes adaptados |
| 95 | ideate web-research-cache.md | compound ce-ideate | reference/ideation/web-research-cache.md | generalizado | integral; nomes adaptados |
| 96 | ideate html-rendering/markdown-rendering/publishing (idênticos aos do ce-brainstorm) | compound ce-ideate | reference/requirements/ | fundido | uma cópia só; ponteiros reescritos |
| 97 | agents/issue-intelligence-analyst.md | compound ce-ideate | reference/agents/issue-intelligence-analyst.md | generalizado | integral; uso com ou sem subagente |
| 98 | agents/learnings-researcher.md | compound ce-ideate | reference/agents/learnings-researcher.md | generalizado | integral; uso com ou sem subagente |
| 99 | agents/web-researcher.md | compound ce-ideate | reference/agents/web-researcher.md | generalizado | integral; uso com ou sem subagente |
| 100 | Entrevistar implacavelmente, ramo a ramo, resolvendo dependências | ab-method grill-me | reference/grill.md | melhorado | + árvore de ramos rastreada, condição de parada, variante não-software |
| 101 | Recomendar resposta a cada pergunta | ab-method grill-me | reference/grill.md | melhorado | + árvore de ramos rastreada, condição de parada, variante não-software |
| 102 | Uma pergunta por vez; explorar o código em vez de perguntar | ab-method grill-me | reference/grill.md | melhorado | + árvore de ramos rastreada, condição de parada, variante não-software |
| 103 | Brief before you ask (4 passos) + 3 regras | ab-method grill-me | reference/grill.md | melhorado | + árvore de ramos rastreada, condição de parada, variante não-software |
| 104 | Presenting choices: diga o que muda + mostre em código | ab-method grill-me | reference/grill.md | melhorado | + árvore de ramos rastreada, condição de parada, variante não-software |
| 105 | Linguagem simples, sem buzzword, opções visivelmente diferentes | ab-method grill-me | reference/grill.md | melhorado | + árvore de ramos rastreada, condição de parada, variante não-software |
| 106 | Recomendação com razão de uma linha | ab-method grill-me | reference/grill.md | melhorado | + árvore de ramos rastreada, condição de parada, variante não-software |
| 107 | Link para EXAMPLES.md de grill-with-docs | ab-method grill-me | reference/grill.md § Example | melhorado | arquivo fora da skill-fonte; substituído por exemplo próprio bom × ruim |
| 108 | Facilitador híbrido: usuário gera primeiro | tronghieu brainstorm-coach | reference/facilitation/coach.md | mantido | texto integral já ideal; só ponteiros ajustados |
| 109 | Ritmo híbrido 4 batidas (prompt, usuário, build 2–4 (AI), devolver com uma pergunta) | tronghieu brainstorm-coach | reference/facilitation/coach.md | mantido | texto integral já ideal; só ponteiros ajustados |
| 110 | Travado: semear 1–2 ideias | tronghieu brainstorm-coach | reference/facilitation/coach.md | mantido | texto integral já ideal; só ponteiros ajustados |
| 111 | Adiar julgamento na divergência | tronghieu brainstorm-coach | reference/facilitation/coach.md | mantido | texto integral já ideal; só ponteiros ajustados |
| 112 | Fluxo de sessão 1–5 (setup, técnica, divergir, convergir, sintetizar) | tronghieu brainstorm-coach | reference/facilitation/coach.md | mantido | texto integral já ideal; só ponteiros ajustados |
| 113 | Quatro buckets (imediatas, futuras, moonshots, insights) + top 3 do usuário | tronghieu brainstorm-coach | reference/facilitation/coach.md | mantido | texto integral já ideal; só ponteiros ajustados |
| 114 | Party mode (3 portas, elenco, digest, contraponto por fase, fan-out ou passe único) | tronghieu brainstorm-coach | reference/facilitation/coach.md | mantido | texto integral já ideal; só ponteiros ajustados |
| 115 | Documento de sessão e estrutura | tronghieu brainstorm-coach | reference/facilitation/coach.md | mantido | texto integral já ideal; só ponteiros ajustados |
| 116 | Anti-padrões (dump, ghostwriter, juiz silencioso, scoring theatre, technique flogging) | tronghieu brainstorm-coach | reference/facilitation/coach.md | mantido | texto integral já ideal; só ponteiros ajustados |
| 117 | Tabela de handoffs da família (problem-solver, design-thinking, market-researcher, strategy-board, critical-thinking) | tronghieu brainstorm-coach | reference/facilitation/coach.md § Handoffs | generalizado | → systematic-debugging, product-discovery, plan-review-board, thinking-models, modo grill; com fallback inline |
| 118 | references/techniques.md | tronghieu brainstorm-coach | reference/facilitation/techniques.md | mantido | integral; menções de família generalizadas |
| 119 | references/creative-expansion.md | tronghieu brainstorm-coach | reference/facilitation/creative-expansion.md | mantido | integral; menções de família generalizadas |
| 120 | references/structured-frameworks.md | tronghieu brainstorm-coach | reference/facilitation/structured-frameworks.md | mantido | integral; menções de família generalizadas |
| 121 | references/collaborative.md | tronghieu brainstorm-coach | reference/facilitation/collaborative.md | mantido | integral; menções de família generalizadas |
| 122 | references/deep-exploration.md | tronghieu brainstorm-coach | reference/facilitation/deep-exploration.md | mantido | integral; menções de família generalizadas |
| 123 | references/advanced.md | tronghieu brainstorm-coach | reference/facilitation/advanced.md | mantido | integral; menções de família generalizadas |
| 124 | references/party-mode.md | tronghieu brainstorm-coach | reference/facilitation/party-mode.md | mantido | integral; menções de família generalizadas |
| 125 | Gatilhos multilíngues da description (vietnamita) | tronghieu brainstorm-coach | SKILL.md frontmatter | generalizado | description em inglês com gatilhos genéricos (limite de 1024) |
| 126 | README.md / README.vi.md / README.zh.md | tronghieu brainstorm-coach | SKILL.md (instalação via SkillTree) | generalizado | três traduções do mesmo conteúdo (74 linhas cada); instalação da fonte substituída pelo instalador do SkillTree |
| 127 | Skill brainstorm (sessões multi-dia, versões, parking lot, métodos) | robertguss brainstorm | não incorporado | pendente | SKILL.md declara license: Proprietary (prevalece sobre o MIT do repositório, CONTRIBUTING item 1) — item no BACKLOG |

## Melhorias
- Um ponto de entrada com tabela de modos (Design, Ideate, Coach, Grill, Design profundo) e fluxograma dot.
- Exemplo bom × ruim de primeira mensagem; red flags ampliadas; seção "Verify it worked" com evidências verificáveis.
- Self-review do design antes de entregar; proveniência de decisões (do compound) no doc.
- Visual companion sem telemetria/imagem remota, sem código morto, com notas de Windows/PowerShell; testado localmente.
- Toda dependência de subagente, ferramenta de pergunta ou plugin com alternativa explícita.
- Auditoria (rodada 1): corrigidas frases quebradas pela substituição automática em bakeoff.md, handoff.md (pipeline autônomo), verdict-routing.md, blindspot-pass.md, settled-decisions.md e html-rendering.md ("invoke the a verdict pass (...) skill", "to the an explanation pass (...) skill", parênteses aninhados, minúscula em início de frase).

## Decisões de fusão
- superpowers é a base e manteve seu texto normativo; compound entra como regras curtas no fluxo + `reference/requirements/` integral para trabalho Standard/Deep.
- ce-ideate virou o modo Ideate em vez de skill separada: ideação termina sempre no modo Design.
- grill-me e brainstorm-coach viraram modos (variações da mesma técnica de diálogo).
- Servidor visual: server.cjs (superpowers) em vez de light-webserver.js (compound) — autocontido, com chave de sessão e reuso de porta; o do compound depende de assets fora da skill.
- Arquivos idênticos entre ce-brainstorm e ce-ideate (html/markdown-rendering, publishing, slack-researcher) ficaram numa cópia só.
- robertguss/brainstorm não foi copiada: a skill declara `license: Proprietary`, que prevalece sobre o MIT do repositório. Nenhum texto dela entrou aqui.
