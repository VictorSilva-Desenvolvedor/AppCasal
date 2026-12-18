# Origem — design-review

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| garrytan/gstack | design-review/ (SKILL.md, sections/craft-audit.md, outside-voices.md, test-bootstrap.md, preamble.md) | a7585d0 | MIT | base (modo Audit) |
| garrytan/gstack | plan-design-review/ (SKILL.md, sections/review-sections.md, checklist.md) | a7585d0 | MIT | fundida (modo Plan) |
| garrytan/gstack | design-consultation/ (SKILL.md, sections/proposal-and-preview.md) | a7585d0 | MIT | fundida (modo Consult) |
| garrytan/gstack | design-shotgun/ (SKILL.md, sections/doctrine.md) | a7585d0 | MIT | fundida (modo Explore) |

Licenças: `LICENSE-garrytan-gstack.txt` (LICENSE da raiz). O gstack declara no `NOTICE.md` trechos derivados de terceiros que entram aqui: o procedimento de escolha de fontes, os reflexos de craft e a calibração das "três aparências" vêm de **pbakaus/impeccable (Apache-2.0)** — texto em `LICENSE-pbakaus-impeccable.txt`; a auditoria de craft, a ordem de correção e a checagem do Tailwind vêm de **elayadesign/ai-design-skills e redesign-skill (MIT)** — `LICENSE-elayadesign-ai-design-skills.txt`. O `NOTICE.md` inteiro vai como `NOTICE-garrytan-gstack.txt`. Exigência da Apache-2.0 de dizer o que mudou: este arquivo (tabela de paridade) é o registro das mudanças; todo o texto foi reescrito e reorganizado. Os `SKILL.md.tmpl`/`*.md.tmpl` são as fontes dos `.md` gerados e não trazem item próprio (conferido: os `.md` gerados contêm tudo deles); os quatro `sections/preamble.md` são idênticos (md5 igual) e foram tratados uma vez; `manifest.json` só lista as seções.

Nenhum programa externo foi copiado. Os binários do gstack (`browse`, `design`, `gstack-design-detect`, `gstack-design-lint`, `gstack-*` de telemetria, aprendizados e logs) e o app Aside continuam como ferramentas upstream opcionais, citadas pelo nome; a skill funciona sem eles com Playwright (ou qualquer driver de navegador) e sem gerador de imagens. Nenhum script foi executado.

## Paridade

| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description: olhar de designer, inconsistência visual, espaçamento, hierarquia, AI slop, interações lentas, e corrige | design-review | SKILL.md frontmatter | fundido | une os 4 modos e todos os gatilhos |
| 2 | Gatilhos: visual design audit, design qa, fix design issues | design-review | SKILL.md frontmatter | mantido | — |
| 3 | Gatilhos: design plan review, review ux plan, check design decisions | plan-design-review | SKILL.md frontmatter | mantido | — |
| 4 | Gatilhos: design system, create a brand, design from scratch | design-consultation | SKILL.md frontmatter | mantido | — |
| 5 | Gatilhos: explore design variants, show me design options, visual design brainstorm | design-shotgun | SKILL.md frontmatter | mantido | — |
| 6 | Persona: designer sênior e engenheiro de frontend, opiniões fortes, reconhece interface genérica | design-review | SKILL.md abertura | melhorado | + exemplo de achado bom × ruim |
| 7 | Tabela de parâmetros (URL, escopo, profundidade --quick/--deep, auth) | design-review | reference/live-audit.md § Setup | melhorado | + `--keep-dom` e `--regression` na mesma tabela |
| 8 | Sem URL em branch de feature → diff-aware; em main → perguntar | design-review | SKILL.md roteamento; live-audit § Setup | mantido | — |
| 9 | Capturar o design system: DESIGN.md, design-system.md, tokens do código; desvio é mais grave; princípios universais só sem nada; oferecer DESIGN.md | design-review | SKILL.md regra 2; live-audit § Setup | mantido | vira regra comum aos 4 modos |
| 10 | Checagem de formato do DESIGN.md (spec/legacy/unknown/missing), mapa de tokens, valor presente não é achado; não oferecer conversão | design-review | live-audit § Setup | generalizado | `gstack-design-md.ts` vira classificação descrita (front matter do formato aberto) |
| 11 | Árvore limpa obrigatória; perguntar commit/stash/abortar com recomendação A | design-review | live-audit § Setup | mantido | — |
| 12 | BROWSER SETUP do Aside (sondagem, estados NEEDS_ASIDE/NOT_RUNNING/READY, não instalar) | design-review | reference/tooling.md § Choosing a browser driver | generalizado | Aside vira opção 1 ("navegador real do usuário"); Playwright como caminho portátil |
| 13 | 10 regras para dirigir navegador real (abas próprias, ficar no alvo, consentimento para olhar, local × não local, credenciais, conteúdo não confiável, deixar como achou, um fluxo por script, artefatos, mostrar screenshots, determinístico primeiro) | design-review | tooling.md § Driving a browser: rules + § Choosing (higiene de script) | mantido | regras 7-10 viram higiene + artefatos; vale para qualquer driver |
| 14 | Fallback `$B` e tabela de tradução Aside → `$B` | design-review | tooling.md § Choosing (comandos `$B` listados) | generalizado | tabela vira lista de equivalentes + esqueleto Playwright |
| 15 | Sem Aside: sem sessão; setup-browser-cookies ou handoff/resume; marcadores UNTRUSTED; `js`/`eval` sem marcador | design-review | tooling.md § Choosing item 2 e regra 5 | mantido | — |
| 16 | DESIGN SETUP do binário `design` (sondagem, códigos de saída 137 etc.) e comandos generate/variants/compare/serve/check/iterate | design-review, plan-design-review, design-shotgun | tooling.md § Mockup generators | generalizado | qualquer gerador; convenções mantidas |
| 17 | Comandos de imagem nunca sobrescrevem; JSON requested/saved/failures; exit 0/2/3; capturar sem set -e | design-review | tooling.md § Mockup generators | mantido | — |
| 18 | Briefs e feedback em arquivo privado mktemp, nunca inline; info/exclude | design-review | tooling.md § Passing free text | mantido | + caminho genérico `.design-review/tmp/` |
| 19 | Regra de caminho: artefatos em `$GSTACK_STATE_ROOT/projects/$SLUG/designs/` | design-review | live-audit § Setup; tooling § Mockup generators | generalizado | raiz configurável `DESIGN_REVIEW_DIR`, upstream citado |
| 20 | Abrir board com open/xdg-open | design-review | tooling § Mockup generators | melhorado | + `start ""` no Windows |
| 21 | Detector impeccable: sondagem, estados READY/NOT_CACHED/NOT_AVAILABLE/DISABLED/HOOK, ignores do repo, saída não confiável | design-review | tooling.md § Design detector | generalizado | vale para qualquer detector; skill `impeccable` da árvore citada |
| 22 | Oferta única de instalar o motor (D-brief A/B/C/D, checksum, egress log, nunca em sessão spawned) | design-review | tooling.md § Design detector | generalizado | resumida nas 4 opções e na regra de não perguntar em execução sem humano |
| 23 | Diretórios de saída REPORT_DIR, RUN_ID, restar literal em cada bloco | design-review | live-audit § Setup | melhorado | + nota PowerShell |
| 24 | Fase 0: modo DOM × fonte, base pelo gh, nunca assumir main | design-review | live-audit § Phase 0 | mantido | — |
| 25 | Cada regra do detector = um FINDING com rule-id; confirmar no render; descartar se token abençoa; sem linhas consultivas | design-review | live-audit § Phase 0 | mantido | — |
| 26 | Códigos de saída do scan (2, 1, 0 vazio, 3 bug) | design-review | tooling § Design detector | mantido | — |
| 27 | Handoff `/impeccable typeset…quieter` em achado adiado | design-review | live-audit § Phase 7 | generalizado | sem prefixo de plugin |
| 28 | Prior Learnings (busca, cross-project com pergunta, "Prior learning applied") | design-review, plan-design-review | live-audit § Setup | generalizado | "se o ambiente mantiver um log de aprendizados" |
| 29 | Krug: escanear, satisfazer, trunk test, clicável parece clicável, goodwill, mobile | design-review, plan-design-review | design-rules § How users behave | fundido | junto com a doutrina completa do shotgun |
| 30 | Modos Full, Quick, Deep, Diff-aware (4 passos), Regression | design-review | live-audit § Modes | melhorado | + porta 5173 (Vite) |
| 31 | Fase 1 First Impression: screenshot, checar URL, 4 frases estruturadas | design-review | live-audit § Phase 1 | mantido | — |
| 32 | Modo narração (primeira pessoa, elemento, posição, peso) | design-review | live-audit § Phase 1 e § Phase 4 | mantido | — |
| 33 | Page Area Test (2 segundos) | design-review | live-audit § Phase 1 | mantido | — |
| 34 | Fase 2: script de fontes, cores, headings, touch targets, navigation timing (limite 500, stringify na página) | design-review | live-audit § Phase 2 | melhorado | + amostra de espaçamento (o upstream pedia espaçamento mas não coletava) |
| 35 | Inferred Design System: >3 fontes, >12 cores, escala, espaçamento; oferta de salvar DESIGN.md | design-review | live-audit § Phase 2 | mantido | — |
| 36 | Fase 3: script de leitura (hook de console, snapshot, annotated, URL, erros, NAV) | design-review | live-audit § Phase 3; tooling § DOM probes | generalizado | hook em JS portátil, esqueleto Playwright |
| 37 | Capturas responsivas 375/768/1440, escala 2, reset | design-review | live-audit § Phase 3; tooling § DOM probes | mantido | — |
| 38 | Copiar arquivos e mostrar todos ao usuário | design-review | live-audit § Phase 3 e regra 10 | mantido | — |
| 39 | DOM dump (clonar, inlinar CSS, remover scripts etc., limites, redação, chmod 600, --keep-dom, quoting seguro) | design-review | tooling § DOM dump | mantido | mensagens DOM_DUMP_* preservadas |
| 40 | Scan único após a última página; frase "static scan of the rendered DOM…"; linhas aproximadas; design-system-* só no app do próprio repo | design-review | live-audit § Phase 3 item 4 | mantido | — |
| 41 | Auth Detection (/login, /signin, /auth, /sso) | design-review | live-audit § Phase 3 | mantido | — |
| 42 | Trunk Test por página, PASS/PARTIAL/FAIL, FAIL = High | design-review | live-audit § Phase 3 | mantido | — |
| 43 | Checklist cat. 1 hierarquia (8 itens) | design-review | live-audit § Checklist 1 | mantido | — |
| 44 | Checklist cat. 2 tipografia (15 itens, inclusive fontes banidas e overused) | design-review | live-audit § Checklist 2; design-rules § Typography lists | mantido | listas centralizadas |
| 45 | Checklist cat. 3 cor e contraste (10 itens) | design-review | live-audit § Checklist 3 | melhorado | + definição de texto grande (14px bold) |
| 46 | Checklist cat. 4 espaçamento e layout (11 itens) | design-review | live-audit § Checklist 4 | mantido | — |
| 47 | Checklist cat. 5 estados de interação (12 itens, mindless choice, superfícies do navegador) | design-review | live-audit § Checklist 5 | mantido | — |
| 48 | Checklist cat. 6 responsivo (6 itens) | design-review | live-audit § Checklist 6 | mantido | — |
| 49 | Checklist cat. 7 movimento (7 itens) | design-review | live-audit § Checklist 7 | mantido | + emular a media query ao checar |
| 50 | Checklist cat. 8 conteúdo e microcopy (8 itens, happy talk com contagem) | design-review | live-audit § Checklist 8 | mantido | — |
| 51 | Cat. 9 AI slop: blacklist de 11 padrões | design-review, plan-design-review, design-consultation | design-rules § AI slop catalog | fundido | uma lista só para os 4 modos |
| 52 | Cat. 9: ids das regras do detector com nome | design-review, plan-design-review | design-rules § AI slop catalog | melhorado | cada id com a descrição em prosa da consultation |
| 53 | Cat. 9: tells de julgamento (14 + content stand-ins, mode by category) | design-review, plan-design-review | design-rules § AI slop catalog | fundido | união das duas listas |
| 54 | Tells de polimento (não pontuam) | design-review, plan-design-review | design-rules § AI slop catalog | mantido | — |
| 55 | Anti-padrões em prosa da consultation (side-tab de costume, card dentro de card, frases de lançamento etc.) | design-consultation | design-rules § AI slop catalog (descrições dos ids) | fundido | cada frase ancorada no id equivalente |
| 56 | Cat. 10 desempenho como design (6 itens) | design-review | live-audit § Checklist 10 | mantido | — |
| 57 | Fase 4: script de fluxo (hook, baseline, clique, diff, erros, screenshots) e encadear passos | design-review | live-audit § Phase 4 | generalizado | localizador por papel/nome recomendado |
| 58 | Avaliar response feel, transições, clareza de feedback, polimento de formulário | design-review | live-audit § Phase 4 | mantido | — |
| 59 | Goodwill reservoir: 70, drenos e recargas com pesos, dashboard, faixas <30/30-60/>60 | design-review | live-audit § Phase 4 | mantido | — |
| 60 | Fase 5 consistência entre páginas (5 itens) | design-review | live-audit § Phase 5 | mantido | — |
| 61 | Baseline JSON schemaVersion 2 com bloco detector; mv atômico; cópia por run | design-review | live-audit § Phase 6 | mantido | — |
| 62 | Scoring: duas notas, graus A-F com definição, A menos uma letra por High, meia por Medium | design-review | live-audit § Phase 6 | melhorado | + conversão letra↔ponto explícita para a média ponderada |
| 63 | Pesos das 10 categorias | design-review | live-audit § Phase 6 | mantido | — |
| 64 | Saída de regressão (baseline anterior, deltas, regras de delta do detector, jitter) | design-review | live-audit § Phase 6 | mantido | — |
| 65 | Formato de crítica I notice / I wonder / What if / I think because | design-review | design-rules § Critique phrasing | melhorado | + exemplo bom × ruim |
| 66 | 10 regras importantes do audit | design-review | live-audit § Audit rules | mantido | — |
| 67 | Classificador Persuade/Operate/Read/Experience/Hybrid | design-review, plan-design-review | design-rules § Classifier | melhorado | vira tabela |
| 68 | Critérios de rejeição dura (7) | design-review, plan-design-review | design-rules § Hard rejection | mantido | — |
| 69 | Litmus checks (7) | design-review, plan-design-review | design-rules § Litmus | mantido | — |
| 70 | Regras de landing page | design-review, plan-design-review | design-rules § Landing page rules | mantido | — |
| 71 | Regras de App UI | design-review, plan-design-review | design-rules § App UI rules | mantido | — |
| 72 | Regras de Read e Experience | design-review, plan-design-review | design-rules § Read / Experience | mantido | — |
| 73 | Regras universais | design-review, plan-design-review | design-rules § Universal rules | mantido | — |
| 74 | Reflexos que nenhum detector pega (6, versão do plan com superfícies do navegador e momento de movimento) | design-review, plan-design-review | design-rules § Reflexes | fundido | usada a versão mais completa (plan) |
| 75 | Calibração das três aparências | design-review, plan-design-review, design-consultation | design-rules § Calibration | fundido | — |
| 76 | Fonte: post da OpenAI "Designing Delightful Frontends with GPT-5.4" | design-review, plan-design-review | design-rules fim | mantido | — |
| 77 | Índice de seções e STOP "leia antes" | design-review, plan-design-review, design-shotgun, design-consultation | SKILL.md tabela de modos e ponteiros "Read …" | generalizado | ponteiros por modo |
| 78 | Estrutura de saída (árvore de arquivos) | design-review | live-audit § Phase 6 | mantido | — |
| 79 | Fase 7 triagem High/Medium/Polish, deferred para não corrigível | design-review | live-audit § Phase 7 | mantido | — |
| 80 | 8a localizar fonte; só arquivos ligados; preferir CSS | design-review | live-audit § Phase 8 | mantido | — |
| 81 | 8a.5 mockup alvo (quando usar, brief reaproveita o sistema, mostrar atual × alvo, pular em correção trivial) | design-review | live-audit § Phase 8 | mantido | — |
| 82 | 8b correção mínima | design-review | live-audit § Phase 8 | mantido | — |
| 83 | 8c um commit por correção, formato `style(design): FINDING-NNN — …` | design-review | live-audit § Phase 8; SKILL.md | mantido | — |
| 84 | 8d re-teste com par antes/depois, erros de console | design-review | live-audit § Phase 8 | mantido | — |
| 85 | 8e verified / best-effort / reverted | design-review | live-audit § Phase 8 | mantido | — |
| 86 | 8e.5 teste de regressão só para mudança de JS; formato `test(design): …` | design-review | live-audit § Phase 8 | mantido | o "mesmo procedimento do /qa" vira passos explícitos |
| 87 | 8f auto-regulação: tabela de risco, >20% para, teto de 30 | design-review | live-audit § Phase 8 | melhorado | + Vue/Svelte na linha de componentes |
| 88 | Fase 9 auditoria final, verify de mockup, recontagem do detector, apagar dumps, alerta se piorou | design-review | live-audit § Phase 9 | mantido | — |
| 89 | Fase 10 relatório, índice do projeto, campos por achado, resumo, linha de PR | design-review | live-audit § Phase 10 | mantido | — |
| 90 | Fase 11 TODOS.md | design-review | live-audit § Phase 11 | mantido | — |
| 91 | Capture Learnings (tipos, fontes, confiança, files, só descobertas genuínas) | design-review, plan-design-review, design-consultation, design-shotgun | live-audit § Learnings | generalizado | sem binário; + "No durable learnings this session" do preâmbulo |
| 92 | Regras adicionais 11-13 (árvore limpa, só testes novos, nunca CI, DESIGN.md só com aceite) | design-review | live-audit § Phase 8 e § Learnings and extra rules | mantido | — |
| 93 | Craft audit: lint da página salva, apagar a cópia, leitura das linhas blocks/ask/polish/waived, casos especiais | design-review craft-audit | reference/craft-audit.md § 1 | generalizado | `gstack-design-lint` ou qualquer lint |
| 94 | Claims vêm do usuário; `[Needs proof: …]` | craft-audit | craft-audit § 2; SKILL.md anti-padrões | mantido | — |
| 95 | Conteúdo ilustrativo realista (pessoas, números redondos, buzzwords, sentence case, erros) | craft-audit | craft-audit § 2 | mantido | — |
| 96 | Ship floor (head tags, skip link, landmarks, alt, rodapé, validação inline, links reais, aria-current, 404, cookie) | craft-audit | craft-audit § 2 | mantido | — |
| 97 | Regras de movimento (visível por padrão, IntersectionObserver, propriedades, scale, stagger, curvas, loops, dvh) | craft-audit | craft-audit § 2 | mantido | — |
| 98 | 5 checagens Persuade + regras de conversão | craft-audit, review-sections Pass 1 | craft-audit § 3; plan-review Pass 1 | fundido | um só lugar, citado pelos dois modos |
| 99 | Ordem de correção e stack (Tailwind v3 × v4) | craft-audit | craft-audit § 4 | mantido | — |
| 100 | Outside voices: consentimento, checagem do Codex, harness mismatch | outside-voices (3 skills) | reference/outside-voices.md § Consent | generalizado | qualquer CLI externo autorizado; + alternativa sem subagente |
| 101 | Prompt Codex de auditoria de fonte com regras duras e litmus | design-review outside-voices | outside-voices § Prompts | mantido | — |
| 102 | Prompt do subagente de consistência | design-review outside-voices | outside-voices § Prompts | mantido | — |
| 103 | Prompt do subagente de completude do plano (5 perguntas) | plan-design-review | outside-voices § Prompts | mantido | — |
| 104 | Prompt Codex de direção e prompt do subagente indie (com lista de defaults proibidos) | proposal-and-preview | outside-voices § Prompts | mantido | — |
| 105 | Mesmo brief para as duas vozes, sem o rascunho próprio | proposal-and-preview | outside-voices § Prompts; consultation Phase 3 | mantido | — |
| 106 | Tratamento de erro (auth, timeout, vazio, single-model, ambas falham) | outside-voices (3) | outside-voices § Failure handling | mantido | — |
| 107 | Cobertura ausente nunca é PASS; P0/P1 externos bloqueiam | outside-voices (3) | outside-voices § Failure handling | mantido | — |
| 108 | Scorecard litmus e integração nos passes (HARD REJECTION primeiro, DISAGREE, CONFIRMED) | plan-design-review | outside-voices § Synthesis | mantido | — |
| 109 | Merge na triagem com tags [codex]/[subagent]/[cross-model] | design-review | outside-voices § Synthesis | generalizado | `[external]` |
| 110 | Log das vozes e tabela de STATUS/SOURCE/OUTSIDE_STATUS | outside-voices, proposal-and-preview | outside-voices § Synthesis (fim) | generalizado | resumido em três campos |
| 111 | Test bootstrap completo (CLAUDE.md primeiro, marcadores como evidência, tabela de candidatos, não bootstrapar com testes, pesquisa, tabela de frameworks, B3-B8) | test-bootstrap | tooling.md § Test bootstrap (13 passos) | mantido | marcador `.gstack/no-test-bootstrap` vira `.design-review/no-test-bootstrap` |
| 112 | Preâmbulo: formato de AskUserQuestion (D-brief, ELI10, Completeness, prós/contras ≥40, Net, recommended) | preamble | tooling.md § Decision briefs | mantido | — |
| 113 | Preâmbulo: 5+ opções divididas, cadeia D<N>.k, Hold | preamble | tooling § Decision briefs | mantido | — |
| 114 | Preâmbulo: fallback em prosa, continuação por letra, confirmação forte de porta de mão única | preamble | tooling § Decision briefs | mantido | — |
| 115 | Preâmbulo: sessões spawned/unattended/headless/Conductor | preamble | tooling § Decision briefs; SKILL.md regra 4 | generalizado | Conductor e MCP AskUserQuestion viram "sem ferramenta de pergunta" |
| 116 | Preâmbulo: não-ASCII sem escape | preamble | tooling § Decision briefs | mantido | — |
| 117 | Preâmbulo: voz (direto, concreto, sem vocabulário de IA, idioma do usuário), bom × ruim, fechamento curto | preamble | tooling § Writing and status | mantido | — |
| 118 | Preâmbulo: Completeness Principle, Confusion Protocol, Claims Need Evidence, Completion Status, Context Health | preamble | tooling § Writing and status; SKILL.md regras 1 e 8 | mantido | — |
| 119 | Preâmbulo: Repo ownership, Search Before Building / escada de reuso | design-review (bloco do preâmbulo) | tooling § Writing and status | mantido | — |
| 120 | Preâmbulo: plan mode seguro (host prevalece) | preamble, plan-design-review | plan-review § Step 0.5 e § Scope gate | mantido | — |
| 121 | Telemetria, question tuning, artifacts sync, context recovery, model patch, Eureka log, brain context/cache/write-back | preamble e corpos | — | generalizado | infraestrutura própria do gstack; o efeito útil (não reperguntar o que o contexto já responde, registrar decisões) está em plan-review § Pre-review e tooling; os binários seguem upstream |
| 122 | Scope gate do plan (pergunta A/B/C, exceções plan mode e alvo nomeado, forma em prosa) | plan-design-review | plan-review § Scope gate | mantido | — |
| 123 | Step 0 base branch (GitHub, GitLab, git nativo) | plan-design-review | plan-review § Base branch | mantido | — |
| 124 | Filosofia: aprovação individual, gaps pendentes, sem código | plan-design-review | plan-review § Posture | mantido | — |
| 125 | 9 princípios de design | plan-design-review | design-rules § Design principles | mantido | + simular usuário / storyboard |
| 126 | Hierarquia de prioridade (não encurtar etapas obrigatórias) | plan-design-review | plan-review § Posture | mantido | — |
| 127 | Pre-review audit (git, arquivos, mapa, retrospectiva, detecção de escopo de UI) | plan-design-review | plan-review § Pre-review | mantido | + PRODUCT.md e doc de design do branch com wireframe |
| 128 | Step 0A-0D | plan-design-review | plan-review § Step 0 | mantido | — |
| 129 | Step 0.5 mockups por padrão, quando pular, plan mode, diretório, brief, variants, round accounting, check | plan-design-review | plan-review § Step 0.5 | mantido | — |
| 130 | Comparison board + loop de feedback (board-images.json, arquivar feedback, BOARD_URL, esperar, feedback.json/pending, regenerar, reload, fallback, resumo, approved.json) | plan-design-review, design-shotgun, proposal-and-preview | variant-exploration § Comparison board | fundido | três cópias quase iguais viram uma; divergência do remixSpec resolvida (ver Decisões) |
| 131 | Método 0-10 (6 passos), gap já listado não é aprovado, re-run | plan-design-review | plan-review § Rating method | mantido | — |
| 132 | "Show me what 10/10 looks like" | plan-design-review | plan-review § Rating method | mantido | — |
| 133 | Anti-skip, anti-shortcut, tabela de carregar decisões | review-sections | plan-review § Carry decisions | mantido | — |
| 134 | Pass 1-7 com FIX TO 10, tabelas ASCII, horizonte 5s/5min/5anos, reescritas de descrições vagas | review-sections | plan-review § The seven passes | mantido | Pass 6 aponta para `accessibility-audit` |
| 135 | Post-pass: atualizar mockups uma vez | review-sections | plan-review § Post-pass | mantido | — |
| 136 | Como perguntar (um issue por chamada, 2-3 opções, princípio, nunca perguntar variante) e Formatting Rules | review-sections | plan-review § How to ask | mantido | — |
| 137 | Required outputs (NOT in scope, What exists, TODOS com What/Why/Pros/Cons/Context/Depends, opções A/B/C) | review-sections, checklist | plan-review § Required outputs | mantido | — |
| 138 | Implementation Tasks (markdown, prioridades, razões de esforço, JSONL, lista anterior) | review-sections | plan-review § Required outputs | generalizado | JSONL só se houver orquestrador |
| 139 | Completion Summary (caixa, nota = menor dos passes 1-6) | review-sections | plan-review § Required outputs | mantido | — |
| 140 | Unresolved Decisions e Approved Mockups | review-sections | plan-review § Required outputs | mantido | — |
| 141 | Plan File Review Report (detectar arquivo, tabela, OUTSIDE COVERAGE, CROSS-MODEL, VERDICT, sentinela final, delete-then-append, read-back) | review-sections | plan-review § Review report | generalizado | `## GSTACK REVIEW REPORT` vira `## DESIGN REVIEW REPORT`; linhas de outras revisões opcionais |
| 142 | Review Log e Review Readiness Dashboard (frescor 7 dias, commits desde) | review-sections | plan-review § Review report (log e nota de frescor) | generalizado | dashboard do ecossistema gstack resumido na regra de frescor |
| 143 | Section self-check e EXIT PLAN MODE GATE (0-5) | plan-design-review | plan-review § Exit gate | mantido | — |
| 144 | Next steps (eng review, CEO review, shotgun, design-html, skip) | review-sections | plan-review § Next steps | generalizado | nomes da árvore (Explore mode, frontend-design, ui-craft) |
| 145 | Checklist do perfil runner (passos e outputs) | checklist | plan-review (mesmas etapas e outputs) | fundido | é o resumo do review-sections; nada novo |
| 146 | Consultation Phase 0 (DESIGN.md existente, update/fresh/cancel, gate só do Update, formato spec/legacy/unknown/missing, converter/manter) | design-consultation | consultation § Phase 0 | generalizado | `gstack-design-md.ts` vira classificação descrita; marcador legacy-keep explicitado |
| 147 | Contexto do código (PRODUCT.md, README, package.json, pastas), office-hours, sugerir explorar antes | design-consultation | consultation § Phase 0 | generalizado | office-hours vira "saída de brainstorming" |
| 148 | Q1 único que confirma contexto e decide pesquisa; frase "drop into chat" | design-consultation | consultation § Phase 1 | mantido | — |
| 149 | Pergunta do "memorable thing" em chamada própria | design-consultation | consultation § Phase 1 | mantido | — |
| 150 | Taste profile (schema v1, decaimento 0,95/semana, top-3, sessões ≤50, fallback legado, conflito, migração) | design-consultation, design-shotgun | consultation § Phase 1 | fundido | uma descrição para os dois modos |
| 151 | Product brief compartilhado com as vozes, sem a direção própria | design-consultation | consultation § Phase 1 | mantido | — |
| 152 | Web research: só leitura, sanitizar consultas, não instalar | design-consultation | consultation § Phase 2 | mantido | — |
| 153 | Pesquisa passo 1 (3 consultas, 5-10 produtos) e passo 2 (confirmar URLs, screenshot, pular login/bot) | design-consultation | consultation § Phase 2 | mantido | — |
| 154 | Síntese em 3 camadas e Eureka | design-consultation | consultation § Phase 2 | mantido | — |
| 155 | Degradação graciosa (5 níveis) | design-consultation | consultation § Phase 2 | mantido | — |
| 156 | Direções estéticas (10), decoração, layout, cor, movimento | proposal-and-preview | consultation § Phase 3 | mantido | — |
| 157 | Procedimento de escolha de fontes (5 passos) e fallback de verificação | proposal-and-preview (impeccable) | consultation § Phase 3 | mantido | — |
| 158 | Listas overused/ok para body/mono/banidas/livres | proposal-and-preview | design-rules § Typography lists; consultation § Phase 3 | mantido | — |
| 159 | Diretiva anti-convergência; claro/escuro pela cena | proposal-and-preview | consultation § Phase 3 | mantido | — |
| 160 | Validação de coerência | proposal-and-preview | consultation § Phase 3 | mantido | — |
| 161 | Q2 com SAFE/RISK, ≥2 riscos, opções A-E, revisões rechecam | proposal-and-preview | consultation § Phase 3 | mantido | — |
| 162 | Phase 4 drill-downs | proposal-and-preview | consultation § Phase 4 | mantido | — |
| 163 | Phase 5 Path A (mockups, brief, check pelo JSON, self-gate, board, approved.json, extract em diretório fora de git, iterate) | proposal-and-preview | consultation § Phase 5 | mantido | — |
| 164 | Phase 5 Path B (preview HTML, 9 requisitos, mockups por tipo de produto, open falha) | proposal-and-preview | consultation § Phase 5 | melhorado | + `start ""` no Windows |
| 165 | Phase 6 confirmar antes de escrever (Q-final A/B/C, invalidação) | proposal-and-preview | consultation § Phase 6 | mantido | — |
| 166 | Template DESIGN.md (front matter de 5 grupos + seções) | proposal-and-preview | consultation § Phase 6 | melhorado | YAML compacto; marcador sem prefixo gstack |
| 167 | Validação pós-escrita e bloco do CLAUDE.md | proposal-and-preview | consultation § Phase 6 | generalizado | validação descrita; + ponte para a skill `design-tokens` |
| 168 | Sugerir design-html depois | proposal-and-preview | consultation § Phase 6 | generalizado | `frontend-design`/`ui-craft` |
| 169 | 8 regras importantes da consultation | design-consultation | consultation § Consult rules | mantido | — |
| 170 | Shotgun: persona de brainstorming | design-shotgun | variant-exploration abertura | mantido | + caminho sem gerador (esboços HTML) |
| 171 | Step 0 detecção de sessões e mensagem de primeira vez | design-shotgun | variant-exploration § Step 0 | mantido | — |
| 172 | Step 1 contexto (5 dimensões, auto-gather, DESIGN.md por padrão, site vivo, uma pergunta, 2 rodadas) | design-shotgun | variant-exploration § Step 1 | mantido | — |
| 173 | Step 2 taste memory + atualização do perfil após a sessão | design-shotgun | variant-exploration § Step 2 | generalizado | atualização descrita; `gstack-taste-update` citado |
| 174 | Step 3a conceitos, anti-convergência, arquétipos de página, teste de troca de headline | design-shotgun | variant-exploration § Step 3 | mantido | — |
| 175 | Step 3b confirmação antes de gastar créditos (A-D, 2 rodadas) | design-shotgun | variant-exploration § Step 3 | mantido | — |
| 176 | Step 3c geração paralela (briefs.json ≤7, evolve por screenshot, staging em temp, status por variante, exit 0/1/2) | design-shotgun | variant-exploration § Step 3 | mantido | — |
| 177 | Publicar sem sobrescrever (claim helper) | design-shotgun | variant-exploration § Step 3 | generalizado | regra de nome com sufixo |
| 178 | Step 3d resultados (round accounting, retry único, fallback sequencial, mostrar inline) | design-shotgun | variant-exploration § Step 3 | mantido | — |
| 179 | Step 5 confirmação de feedback | design-shotgun | variant-exploration § Comparison board item 7 | fundido | — |
| 180 | Step 6 salvar (archetype/sections) e próximos passos A-D | design-shotgun | variant-exploration § Comparison board item 8 e § Step 6 | mantido | — |
| 181 | 6 regras importantes do shotgun | design-shotgun | variant-exploration § Explore rules | mantido | — |
| 182 | Doctrine: três leis da usabilidade | design-shotgun doctrine | design-rules § How users behave | mantido | — |
| 183 | Doctrine: como usuários se comportam (4) | doctrine | design-rules § How users behave | mantido | — |
| 184 | Doctrine: billboard design (5) | doctrine | design-rules § How users behave | mantido | — |
| 185 | Doctrine: navegação como wayfinding e trunk test | doctrine | design-rules § How users behave | mantido | — |
| 186 | Doctrine: goodwill reservoir e mobile | doctrine | design-rules § How users behave | mantido | — |
| 187 | Quando usar × vizinhas | — (novo) | SKILL.md § When to use | melhorado | tabela com accessibility-audit, runtime-ux-audit, design-reviewer, ux-reviewer, ui-reviewer, visual-iterativo, design-tokens, frontend-design, ui-craft, impeccable, motion-design |
| 188 | Verificação de que funcionou | — (novo) | SKILL.md § Verify | melhorado | critério verificável por modo |

## Melhorias

- Quatro skills do gstack viram **uma** com quatro modos e um roteador; o regulamento de design (classificador, rejeições, litmus, regras por modo, reflexos, três aparências, catálogo de slop, listas de fontes, doutrina Krug) estava repetido em três ou quatro arquivos e agora vive em `reference/design-rules.md`.
- O loop de board/feedback, copiado quase igual em três skills, ficou num lugar só.
- Independência de ferramenta: Aside, `$B`, `design`, detector e lint viram opcionais; há esqueleto Playwright portátil (Windows/macOS/Linux), hook de console em JS, abertura de arquivo no Windows e caminho sem gerador de imagem (esboços HTML) e sem subagente (revisão em contexto novo, `[single-model]`).
- A extração do design system agora coleta espaçamento (antes só pedia); a nota ponderada ganhou a conversão letra↔ponto.
- Tabela de quando usar × vizinhas e critério de verificação por modo.

## Decisões de fusão

- **Base:** design-review (o modo mais completo e que corrige); os outros três são modos.
- **Reflexos:** design-review tinha 4, plan-design-review 6 (com superfícies do navegador e momento de movimento). Ficou a lista de 6.
- **Tells de julgamento:** a lista em prosa do design-review e a lista de ids do plan-design-review divergiam (o plan tem "content stand-ins" e "mode picked by category"). Ficou a união.
- **remixSpec:** plan-design-review e design-shotgun dizem que o board grava `remixSpec`; a consultation diz que o board manda texto e não emite `remixSpec`. Ficou a versão da consultation (mais recente e defensiva): honrar um mapa colado, pedir detalhe quando faltar.
- **Outside voices no audit × plan/consult:** o audit roda sem perguntar e o plan/consult perguntam. Mantido como no upstream, mas o audit avisa uma vez que contexto será enviado.
- **Infraestrutura do gstack** (telemetria, question tuning, brain, dashboard de prontidão com linhas CEO/Eng/DX, logs JSONL) ficou como opcional/genérica: o comportamento (registrar decisões, não reperguntar, frescor de revisões) está descrito; os binários seguem upstream.
