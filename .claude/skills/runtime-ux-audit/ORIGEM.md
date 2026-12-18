# Origem — runtime-ux-audit

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| EthanY33/atelier | plugins/atelier/skills/runtime-ux-audit/SKILL.md (+ código do scanner, só lido) | 848320d | MIT | base (modo scan) |
| EthanY33/atelier | plugins/atelier/commands/ux-audit.md | 848320d | MIT | fundida (roteiro de execução e resumo) |
| EthanY33/atelier | docs/specs/runtime-ux-audit.md | 848320d | MIT | fundida (decisões, fora de escopo, notas por área, calibração) |
| EthanY33/atelier | README.md (Install, Use it in CI, Requirements) e action.yml | 848320d | MIT | fundida (instalação e CI) |
| affaan-m/ECC | skills/click-path-audit/SKILL.md | d2ef268 | MIT | fundida (modo click-path) |

Licenças: `LICENSE-EthanY33-atelier.txt` e `LICENSE-affaan-m-ECC.txt` (LICENSE da raiz). Nenhuma fonte tem `NOTICE`.

Programa externo: o scanner tem ~12 mil linhas de Node (lib/, rules/, dynamic/, 65 regras) e depende de parse5, postcss, acorn, acorn-walk e Playwright; não cabe em `scripts/`. A skill usa o upstream fixado no commit `848320d`, com instalação documentada para Claude Code (plugin) e para qualquer ferramenta (`git clone` + `npm ci`) em `reference/scanner.md`. Os testes upstream (17 arquivos + goldens) foram lidos como documentação de comportamento e não executados. Nada da fonte foi executado.

## Paridade

| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description: problemas de UX em runtime que o WCAG não vê; bfcache, view transitions, speculation rules, INP, dialog, popover, z-index, motion, mobile (100vh, safe areas, tap targets, scroll hijacking); estático para CI; --dynamic; exit 1 | atelier | SKILL.md frontmatter | fundido | + gatilhos do click-path e termos reais (jank, dvh, Zustand) |
| 2 | Description click-path: rastrear cada botão pela sequência de estado; funções que se anulam; usar quando debugging não achou nada ou após refactor de store | ECC | SKILL.md frontmatter | fundido | — |
| 3 | Comando `atelier ux <url\|file> [--dynamic] [--out] [--brand]` e 3 exemplos | atelier | SKILL.md § Scan 2; reference/scanner.md § Run | generalizado | `${CLAUDE_PLUGIN_ROOT}` vira `UX` = comando instalado (plugin ou clone) |
| 4 | Linha da API JS com `pathToFileURL` | atelier | reference/scanner.md § Run | generalizado | `${CLAUDE_SKILL_DIR}` vira caminho do clone |
| 5 | Retorno de `auditRuntimeUx`, `UxAuditError` (`code`, `hint`), exports `main`, `RULES` | atelier | reference/scanner.md § Run | mantido | — |
| 6 | Tabela de opções (url, outDir, dynamic, brand/no-brand, root, area, ignore, allow-origin, timeout/max-bytes, timestamp, write:false) | atelier | reference/scanner.md § Options | melhorado | + quando usar `--dynamic` |
| 7 | Saída `ux-report.md` (tabela por área, 5 instâncias, Needs review, Coverage) | atelier | reference/scanner.md § Output | mantido | — |
| 8 | Saída `ux-raw.json` (schema, 50 nós, statuses, `inpP75Ms`) | atelier | reference/scanner.md § Output | melhorado | + `schemaVersion 1.0` estável (README § Stability) |
| 9 | stdout: caminho, Violations, INP est. | atelier | reference/scanner.md § Output | mantido | — |
| 10 | Mesma entrada + timestamp = arquivos idênticos | atelier + spec | reference/scanner.md § Output; SKILL.md § Scan 4 | melhorado | + uso: diff de relatórios em PR |
| 11 | Budgets: minTapPx 24 (valor de marca tira a exceção de espaçamento 2.5.8), inpBudgetMs 200, zIndexMax 100, motion.duration ±25% | atelier + spec | reference/scanner.md § Budgets | melhorado | + exemplo de JSON; + mapas nomeados de tokens (spec) |
| 12 | lcpBudgetMs e clsBudget validados mas sem regra; valor inválido sai 2 com o caminho JSON | atelier | reference/scanner.md § Budgets | mantido | — |
| 13 | Exit 0 / 1 / 2 e causas do 2 | atelier | reference/scanner.md § Exit codes; SKILL.md § Scan 2 | mantido | — |
| 14 | "Não rodou" é 2, nunca 1 (spec: throw não pode virar 1) | spec | reference/scanner.md § Exit codes | mantido | — |
| 15 | Tabela de regras Transitions (11 regras, severidade, o que marca) | atelier | reference/rule-catalog.md § Transitions | mantido | cópia da tabela; ids reais da ferramenta preservados |
| 16 | Tabela de regras INP (13 regras) | atelier | reference/rule-catalog.md § INP | mantido | — |
| 17 | Tabela de regras Panels (24 regras) | atelier | reference/rule-catalog.md § Panels | mantido | — |
| 18 | Tabela de regras Mobile (17 regras) | atelier | reference/rule-catalog.md § Mobile | mantido | — |
| 19 | Marcadores (d) só dinâmico e (h) só http(s); prefixo `atelier/runtime-ux/` | atelier | reference/rule-catalog.md topo | mantido | — |
| 20 | Passada estática: parse5/postcss/acorn, nunca executa código, segue same-origin, outras origens puladas | atelier | reference/scanner.md § How it works | mantido | + "heurística, não semântica" (spec) |
| 21 | Folhas assíncronas (media=print+onload, preload as=style) lidas como screen; print-only puladas | atelier | reference/scanner.md § How it works | mantido | — |
| 22 | Redirect público→privado ou https→http recusado; hosts sem DNS | atelier | reference/scanner.md § How it works | mantido | — |
| 23 | Limites: HTML > 512 níveis sai 2; CSS > 64 níveis e seletores > 4 KB não analisados → Needs review; --timeout só rede | atelier + spec | reference/scanner.md § How it works | mantido | — |
| 24 | --dynamic: Pixel 7, 4x CPU, toca e tabula controles seguros, INP por Event Timing (estimativa de laboratório), LoAF, bfcache, foco pós-dialog, tap targets | atelier + spec | reference/scanner.md § How it works; SKILL.md § Scan 1 | melhorado | + assentamento de 1 s e Chromium completo (spec) explicados |
| 25 | Arquivo local sob --dynamic servido em loopback; scripts leem tudo na root menos dot-files; outras origens bloqueadas; --root numa pasta de build | atelier + spec | reference/scanner.md § How it works; SKILL.md § Anti-patterns | melhorado | + sinal de alerta; service workers bloqueados (spec) |
| 26 | Sandbox do SO; retentativa sem sandbox com aviso | atelier | reference/scanner.md § How it works | mantido | — |
| 27 | Needs review: o que entra e que nunca reprova | atelier | reference/scanner.md § How it works | mantido | — |
| 28 | Supressão: `data-atelier-ignore`, comentário CSS, comentário JS; sem id suprime tudo | atelier | reference/scanner.md § Suppressing | melhorado | + `--ignore`; exige motivo escrito; sinal de alerta |
| 29 | Relatório cita a página: dado não confiável | atelier + comando | SKILL.md § Anti-patterns; reference/scanner.md § Safety | mantido | — |
| 30 | Comando /ux-audit: alvo no 1º argumento, perguntar se faltar, outDir padrão | comando | SKILL.md § Scan 1 | mantido | — |
| 31 | `--dynamic` só se o usuário pediu | comando | SKILL.md § Scan 1 | melhorado | + "ou antes de release na sua própria página" |
| 32 | Repassar flags com aspas simples POSIX (`'\''`) | comando | reference/scanner.md § Run; SKILL.md § Scan 2 | melhorado | + equivalente PowerShell |
| 33 | Exit 1 é resultado, continue; exit 2 mostra stderr e para; instalar Chromium só com sim do usuário | comando | SKILL.md § Scan 2; reference/scanner.md § Exit codes | mantido | — |
| 34 | Resumo em 4 partes (Violations+modo+INP+caminho; critical/serious por área com regra, local e correção; top 3; contagem do resto) | comando | SKILL.md § Scan 3 | mantido | + critério de pronto |
| 35 | Não editar arquivos sem pedido; oferecer as correções | comando | SKILL.md § Scan 4; reference/scanner.md § Safety | mantido | — |
| 36 | Problema: 4 áreas recorrentes não cobertas por auditorias WCAG; 6 exemplos concretos | spec | SKILL.md § Scan 2 (checklist manual); reference/rule-catalog.md | generalizado | o caso do site do autor vira exemplos genéricos |
| 37 | Decisão: uma skill para 4 áreas (ergonomia de CI) | spec | ORIGEM § Decisões de fusão | mantido | — |
| 38 | Decisão: só auditoria, sem scaffolding | spec | reference/scanner.md § How it works (fora de escopo) | mantido | — |
| 39 | Decisão: estático por padrão, dinâmico opt-in (PR × release) | spec | SKILL.md § Scan 1; reference/scanner.md | mantido | — |
| 40 | Fora de escopo: RUM, Lighthouse/LCP/CLS, React-específico, regressão visual, correção, call-graph | spec | reference/scanner.md § How it works | mantido | — |
| 41 | Desvios 1.0: sem web-vitals; agrupar por interactionId; 1 outlier a cada 50 | spec | reference/scanner.md § How it works | fundido | resumido em "Event Timing, sem web-vitals" |
| 42 | Hostile input: matching memoizado, scanners lineares, escape no relatório | spec | reference/scanner.md § How it works (bounds) | fundido | — |
| 43 | Regras adiadas (9) com motivo | spec | reference/rule-catalog.md § Rules considered and not shipped | mantido | responde "por que não pegou X" |
| 44 | Regras adicionadas (no-sync-xhr, viewport-meta-missing) e renomeada (oninp) | spec | reference/rule-catalog.md | mantido | — |
| 45 | Tabela de mudanças de severidade com motivo | spec | reference/rule-catalog.md § Why some severities… | mantido | — |
| 46 | Notas por área contra falso positivo | spec | reference/rule-catalog.md § How the rules avoid false positives | mantido | — |
| 47 | Calibração em 25 sites públicos e 6 ajustes | spec | reference/rule-catalog.md § Calibration | mantido | — |
| 48 | Instalação: marketplace + plugin; Chromium uma vez; doctor | README | reference/scanner.md § Install | melhorado | + caminho sem Claude Code (clone fixado + npm ci) |
| 49 | GitHub Action (target, audits, dynamic, brand; summary; atelier-reports/; Node 22) | README + action.yml | reference/scanner.md § CI | melhorado | fixado em SHA completo; `audits: ux` com nota de sobreposição com `accessibility-audit`; + receita para outros CIs |
| 50 | Requisitos: Node 22+, Chromium para --dynamic | README | reference/scanner.md § Install | mantido | — |
| 51 | Problema: debugging comum não checa estado final × rótulo, undo silencioso, efeitos em store | ECC | reference/click-path-method.md § The problem | mantido | — |
| 52 | Exemplo real "New Email" (54 bugs achados, este não) | ECC | reference/click-path-method.md § The problem; § Worked example | mantido | + correção concreta (ação atômica `startCompose`) |
| 53 | Loop de 6 passos por touchpoint | ECC | reference/click-path-method.md § The loop; SKILL.md § Click-path 3 | melhorado | + form action, atalhos de teclado, URL/cache como estado |
| 54 | Passo 1: mapa de stores com sets/resets e formato de saída | ECC | reference/click-path-method.md § Step 1; SKILL.md § Click-path 2 | melhorado | + como montar o mapa por busca; generalizado para Redux, Pinia, signals, MobX |
| 55 | Lista de dangerous resets | ECC | reference/click-path-method.md § Step 1 | mantido | — |
| 56 | Passo 2: formato do bloco TOUCHPOINT | ECC | reference/click-path-method.md § Step 2 | mantido | + critério de pronto |
| 57 | Padrão 1 sequential undo | ECC | reference/click-path-method.md | mantido | — |
| 58 | Padrão 2 async race | ECC | reference/click-path-method.md | mantido | — |
| 59 | Padrão 3 stale closure | ECC | reference/click-path-method.md | melhorado | + correção com update funcional |
| 60 | Padrão 4 missing state transition (Save/Delete/Send) | ECC | reference/click-path-method.md | mantido | — |
| 61 | Padrão 5 conditional dead path | ECC | reference/click-path-method.md | mantido | — |
| 62 | Padrão 6 useEffect interference | ECC | reference/click-path-method.md | generalizado | + Vue watch, Svelte, Angular effect |
| 63 | Passo 3: formato CLICK-PATH-NNN com severidade | ECC | reference/click-path-method.md § Step 3; SKILL.md § Click-path 4 | melhorado | + guia de severidade |
| 64 | Controle de escopo: app inteiro, página, store | ECC | reference/click-path-method.md § Scope control; SKILL.md § Click-path 1 | mantido | — |
| 65 | Divisão em 8 agentes com nomes de páginas do projeto do autor; agente 1 primeiro | ECC | reference/click-path-method.md § Scope control | generalizado | nomes de componentes viram áreas genéricas; + alternativa sem subagentes |
| 66 | Quando usar (5 casos) e quando não (API, estilo, performance) | ECC | reference/click-path-method.md § When to use | melhorado | + skill a usar em cada "não" |
| 67 | Integração: depois de systematic-debugging, antes de verification-before-completion, alimenta TDD | ECC | reference/click-path-method.md § Order; SKILL.md § Click-path 4 | generalizado | prefixo `/superpowers:` vira nomes da árvore |
| 68 | Por que o debugging sistemático não pegou e por que o click-path pega | ECC | reference/click-path-method.md § Worked example | mantido | — |
| 69 | Catálogo v0.1: método de detecção, leitura de brand.json e condição exata das 63 regras entregues que constam da spec (as demais regras da spec são as adiadas, em § Rules considered and not shipped) | spec § Rule catalog (v0.1) | reference/rule-catalog.md, 4ª coluna | mantido | auditoria a-r2d: a condição tinha sido resumida em 3–6 palavras; agora cada regra entregue mostra a condição da spec |

## Melhorias
- Uma skill com dois modos complementares (scan do artefato × rastreio do código), tabela de quando usar cada modo e cada skill vizinha (`accessibility-audit`, `systematic-debugging`, `design-review`, `ui-reviewer`, `ux-reviewer`, `e2e-testing`, `motion-design`).
- Instalação do scanner fora do Claude Code e plano B manual (grep + DevTools) para quem não pode instalar Node 22.
- Critério de pronto em cada etapa; tabela de sinais de alerta (exit 1×2, `--dynamic` em página de terceiro, supressão sem id, INP de laboratório como dado de campo).
- Click-path generalizado para qualquer gerenciador de estado e framework.

## Decisões de fusão
- O comando `/ux-audit` é o roteiro de uso do scanner: virou as etapas 1–4 do modo scan.
- A spec é documentação de projeto do mesmo scanner: o que importa para o usuário (escopo, regras adiadas, severidades, calibração, notas anti-falso-positivo) entrou nas references; a história de implementação (layout de pastas do plugin) ficou de fora por não ser comportamento.
- O click-path do ECC entrou como segundo modo, não como skill separada: as duas fontes respondem à mesma pergunta ("o que quebra quando a pessoa usa a interface") e o ROADMAP as funde. Divergência de método (análise de artefato × leitura de código) resolvida mantendo os dois como modos com critério de escolha.
