# Origem — frontend-design

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| anthropics/skills | skills/frontend-design (SKILL.md, LICENSE.txt) | ca45fc4 | Apache-2.0 (LICENSE.txt da pasta da skill) | base (direção estética, calibração, processo em duas passadas, escrita) |
| bitjaru/styleseed | skills/styleseed (SKILL.md + 22 workflows/ss-*/WORKFLOW.md + references) | 80f5f59 | MIT | fundida (modo StyleSeed: trava de design, gates de código e pixel, 22 workflows) |
| bitjaru/styleseed | extensions/learning/skills/ss-learn (SKILL.md, references, agents/openai.yaml) | 80f5f59 | MIT | fundida (captura de lição de design aprovada, opcional) |

Licenças: `LICENSE-anthropics-skills.txt` (LICENSE.txt da pasta da skill; o repositório não declara licença na raiz) e `LICENSE-bitjaru-styleseed.txt` (LICENSE da raiz). Nenhuma das duas fontes tem `NOTICE`. Apache-2.0 exige dizer o que mudou: é esta tabela.

`engine/.claude/skills/styleseed/` é cópia byte a byte de `skills/styleseed/` (`diff -rq` vazio) e `.agents/skills` é um symlink-arquivo para ela; portou-se a cópia canônica `skills/styleseed/`.

Programa externo: os ~10 mil linhas de scripts Node (`resolve-context.mjs`, `compiler.mjs`, `token-canon.mjs`, `palette-generator.mjs`, `styleseed-check.mjs`, `evidence-gate.mjs`, `studio-run.mjs`, `check-update.mjs`, `consolidate-skills.mjs`, `drift-report.mjs`, `inspect-*.mjs`, `measure-reference.mjs` etc.), o `catalog.json` de regras (2171 linhas) e o manual `engine/*.md` formam um motor acoplado entre si. Não cabem em `scripts/` sem portar o motor inteiro; a skill continua chamando o motor instalado do upstream (`npx -y skills add bitjaru/styleseed …`), documentado em `reference/styleseed/README.md`. O mesmo vale para a CLI e a ponte MCP do `ss-learn`. Os scripts não foram executados.

## Paridade

| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description "distinctive, intentional visual design… building new UI or reshaping… aesthetic direction, typography… not templated" | anthropics | SKILL.md frontmatter | fundido | + gatilhos do StyleSeed (lock, score, dial, restyle, palette, microcopy, states, lesson); 16 gatilhos reais |
| 2 | Description styleseed "Build, improve, or inspect UI… preserves project design choices… one entry point" | styleseed | SKILL.md frontmatter; § Choose the mode | fundido | vira modo explícito com critério de entrada |
| 3 | Description ss-learn "remember, learn from, generalize… privacy-minimized" | ss-learn | SKILL.md frontmatter ("remember this design lesson"); § Choose the mode | fundido | gatilho preservado |
| 4 | `license: Complete terms in LICENSE.txt` | anthropics | SKILL.md frontmatter `license` | melhorado | cita as duas licenças e os arquivos |
| 5 | Persona: design lead de estúdio, cliente rejeitou propostas clichê, ponto de vista, risco justificado | anthropics | SKILL.md abertura | mantido | texto-núcleo, já ideal |
| 6 | Identificar sujeito, público e trabalho principal se o brief não diz; propor e confirmar | anthropics | SKILL.md § 1 | melhorado | + critério de pronto (três linhas confirmadas) |
| 7 | Usar memória sobre preferências do cliente como dica | anthropics | SKILL.md § 1 | mantido | — |
| 8 | Indústria, materiais e vernáculo como origem do distintivo; exemplo brinquedo × dashboard financeiro | anthropics | SKILL.md § 1 | mantido | exemplo preservado |
| 9 | Conteúdo real do brief do começo ao fim | anthropics | SKILL.md § 1; § Anti-patterns (lorem ipsum) | melhorado | + sinal de alerta |
| 10 | Hero: abrir com o mais característico do mundo do sujeito (headline, imagem, animação, demo, interação) | anthropics | SKILL.md § 4 Hero | mantido | — |
| 11 | Número grande + label + stats + gradiente é o default; só se for o melhor | anthropics | SKILL.md § 4 Hero; § Anti-patterns | melhorado | + linha na tabela de sinais |
| 12 | Tipografia carrega a personalidade; uma ou duas famílias, distintas | anthropics | SKILL.md § 2 Type; § 4 | mantido | — |
| 13 | Faces deliberadas; escala pela *Elements of Typographic Style*; tipo como elemento ativo | anthropics | SKILL.md § 4 | mantido | — |
| 14 | Linha < 80 caracteres; serifa um pouco mais longa e com mais entrelinha | anthropics | SKILL.md § 4 | mantido | — |
| 15 | Evitar: acento numa palavra do headline, all caps em labels, labels tipográficos desnecessários | anthropics | SKILL.md § 4 | mantido | — |
| 16 | Estrutura visual é informação; numeração 01/02/03 só para sequência real | anthropics | SKILL.md § 4 | mantido | — |
| 17 | Motion não disparado pelo usuário com parcimônia; um momento orquestrado; fade-slide em toda seção é default | anthropics | SKILL.md § 4 Motion | fundido | + "números/saldos/preços nunca animam" (ss-motion/dial) e ponteiro para o workflow motion |
| 18 | Motion que responde a ação é bem-vinda | anthropics | SKILL.md § 4 Motion | mantido | — |
| 19 | Copy pode tornar o design tão templated quanto o layout; ver seção de escrita | anthropics | SKILL.md § 4; § Writing in design | mantido | — |
| 20 | Calibração 1: creme #F4F1EA + serifa + terracota #D97757 (acento do Claude) | anthropics | SKILL.md § 3 Calibration | mantido | — |
| 21 | Calibração 2: fundo quase preto + um acento ácido | anthropics | SKILL.md § 3 | mantido | — |
| 22 | Calibração 3: broadsheet com filetes, radius zero, colunas densas | anthropics | SKILL.md § 3 | mantido | — |
| 23 | Calibração 4: kit SaaS de cards idênticos, sombra rgba(0,0,0,.1), gradientes | anthropics | SKILL.md § 3 | mantido | — |
| 24 | Calibração 5: eyebrow ALL-CAPS, `A · B · C`, `WORD — fragment`, #0B0B0B, mono em labels, `→` | anthropics | SKILL.md § 3 | mantido | — |
| 25 | Tells nomeados do StyleSeed (icon-chip, 01/02/03 fantasma, cards overline+número, índigo default, hero stock) | styleseed score.md § Distinctiveness | SKILL.md § 3 item 6 | fundido | trazidos para o modo artesanal como 6º grupo de calibração |
| 26 | Todos legítimos para algum brief; o brief vence, inclusive quando pede um deles | anthropics | SKILL.md § 3 | mantido | — |
| 27 | Equilíbrio entre fazer o que sabe e experimentar | anthropics | SKILL.md § 3 | mantido | — |
| 28 | Duas passadas: plano compacto de tokens (cor 4–6 hex, tipo, layout com ASCII e alinhamento, princípios) | anthropics | SKILL.md § 2 | melhorado | + papel por cor, ≥2 wireframes, "onde gastar a ousadia", critério de pronto com exemplo bom × ruim |
| 29 | Revisar o plano contra o brief; refazer o que é genérico, dizer o que mudou e por quê; só então codar | anthropics | SKILL.md § 3 | melhorado | + nota obrigatória "changed after review" |
| 30 | Cuidado com especificidade CSS (.section × .cta, padding/margin entre seções) | anthropics | SKILL.md § 4 CSS specificity | melhorado | + regra "um dono por relação de espaçamento" e exemplo ruim × bom |
| 31 | Ousadia num lugar só; cortar decoração; conselho da Chanel | anthropics | SKILL.md § 5 | mantido | — |
| 32 | Piso de qualidade sem anunciar: responsivo, foco visível, reduced motion, acessível, paleta harmônica | anthropics | SKILL.md § 5 | melhorado | números verificáveis (4.5:1, 3:1, 44px) e estados de dados (ss-feedback) |
| 33 | Autocrítica com screenshots ("a picture is worth 1000 tokens") | anthropics | SKILL.md § 6 | fundido | + checklist e receitas do ss-verify, viewports, 2×, limite de 3 passadas, nunca afirmar sem ver |
| 34 | Anotar o que tentou (memória) | anthropics | SKILL.md § 5 Memory | mantido | — |
| 35 | Palavras existem para entender e usar; mesma intencionalidade que espaço e cor | anthropics | SKILL.md § Writing in design | mantido | — |
| 36 | Perspectiva do usuário (notificações, não webhook config); específico > esperto | anthropics | SKILL.md § Writing | mantido | — |
| 37 | Voz ativa; CTA diz o que acontece; Publish → Published; vocabulário coeso | anthropics | SKILL.md § Writing | mantido | — |
| 38 | Falha e vazio dão direção; erros não pedem desculpa nem são vagos; vazio convida | anthropics | SKILL.md § Writing | mantido | — |
| 39 | Tom conversacional, sentence case, sem enchimento; cada elemento um trabalho | anthropics | SKILL.md § Writing | fundido | + ponteiro aos padrões do ss-copy |
| 40 | — (novo) quando usar × `impeccable` × `ui-craft` | — | SKILL.md § Choose the mode | melhorado | pedido do dono; evita disparo duplo |
| 41 | — (novo) anti-padrões e verificação | — | SKILL.md § Anti-patterns, § Verification | melhorado | contrato do CONTRIBUTING |
| 42 | Router: "única skill registrada; 22 workflows; ler só o escolhido" | styleseed SKILL.md | reference/styleseed/README.md abertura e § Choose | generalizado | workflows viram `reference/`, não skills |
| 43 | Fronteira registry-first (project.json + artifacts/index.json; nunca cair no legado; legado só sem registry) | styleseed SKILL.md + todo workflow | README § Registry-first; cada workflow | mantido | repetida nos workflows como no original |
| 44 | Preflight de atualização antes do primeiro workflow | styleseed SKILL.md | README; refs/update-preflight.md | mantido | link reescrito para a cópia local |
| 45 | Contrato: preservar escolhas aprovadas; score ≠ aceitação humana | styleseed | README § Working contract | mantido | — |
| 46 | Uma pergunta delimitada se vários artefatos | styleseed | README § Working contract | mantido | — |
| 47 | Nunca disparar todos os workflows; exatamente um primeiro | styleseed | README § Working contract | mantido | — |
| 48 | Escopo autorizado: audit/score/verify/status não autorizam edição; metadados de ferramentas | styleseed | README § Working contract | mantido | — |
| 49 | Caminhos relativos ao workflow; resolver scripts do diretório instalado; não baixar irmão faltante | styleseed | README § Install (path conventions) | generalizado | `<installed-ss-*>` explicado para quem não tem o motor |
| 50 | Nomes antigos `/ss-build`, `$ss-build`, `StyleSeed build` = workflow interno | styleseed | README § Install; workflows (sed `/ss-x` → "the `x` workflow") | generalizado | prefixo de plugin some (contrato item 6) |
| 51 | Learning é extensão opcional; nunca auto-instalar | styleseed | README § Working contract; reference/learning/learn.md nota | mantido | — |
| 52 | Tabela de roteamento de 22 linhas | styleseed | README § Choose exactly one first workflow | mantido | 22 linhas, links locais |
| 53 | Status-only → doctor read-only; pedido vago → inferir do estado | styleseed | README § Choose | mantido | — |
| 54 | — (novo) uso manual sem o motor | — | README § Without the engine | melhorado | alternativa para quem não tem Node/instalação (contrato item 6) |
| 55 | Instalação: `npx -y skills add bitjaru/styleseed -a codex claude-code -y --copy`, variantes por agente, plugin Claude, llms.txt | styleseed README.md | README § Install | generalizado | motor externo documentado com link |
| 56 | ss-build: passo 1 regra antes do código (registry/legacy, resolve, setup se faltar, reference se a referência não tem gramática, não carregar llms-full) | styleseed | reference/styleseed/workflows/build.md | mantido | cópia integral; nomes de comando generalizados |
| 57 | ss-build: passo 2 compor (ordem de autoridade, conjunto efetivo em uma linha, conflitos por autoridade) | styleseed | workflows/build.md | mantido | — |
| 58 | ss-build: passo 3 julgamento (trabalho no 1º viewport, atenção, contratos, recipe `data-styleseed-recipe`, conteúdo do produto, estados, espaçamento por papéis) | styleseed | workflows/build.md | mantido | — |
| 59 | ss-build: passo 4 gate de código (resultados funcionais, cenários, ≥80, 3 passadas, falhas quebradas primeiro) | styleseed | workflows/build.md | mantido | — |
| 60 | ss-build: passo 5 gate de pixel; passo 6 apresentar com prova; regras | styleseed | workflows/build.md | mantido | — |
| 61 | ss-setup: quando não usar; método agnóstico, scaffold React/Tailwind v4 | styleseed | workflows/setup.md | mantido | — |
| 62 | ss-setup: wizard 1–7a (surface/adapter, gramática entre 8+reference, página/domínio, brand recipe, palette recipe, perfil, eixos limitados, relações espaciais) | styleseed | workflows/setup.md | mantido | — |
| 63 | ss-setup: 8 trava `STYLESEED.md` (exemplo completo); 9 compilar e provar; relatório; regras | styleseed | workflows/setup.md | mantido | — |
| 64 | ss-studio: run durável, scout por papel, três direções, seleção humana, cenas/mídia, gerar/construir/gravar, verificar/entregar, inegociáveis | styleseed | workflows/studio.md; refs/artifact-contract.md; refs/provider-adapters.md | mantido | cópia integral |
| 65 | ss-studio agents/openai.yaml (display_name, prompt default) | styleseed | — (metadado de host Codex) | generalizado | sem efeito fora do Codex; o propósito está no workflow |
| 66 | ss-reference: 8 passos (evidências R1…, medir URL, 12 eixos, contradições, fallback, aprovação, transferência, relatório) e regras | styleseed | workflows/reference.md | mantido | — |
| 67 | ss-audit: escopo, observação antes de reconciliar, Nielsen 1–10 com checklists | styleseed | workflows/audit.md | mantido | — |
| 68 | ss-audit: checks mobile (toque, performance percebida, safe areas), dark patterns, formato de saída de 5 partes | styleseed | workflows/audit.md | mantido | — |
| 69 | ss-review: fronteira, escopo read-only, checklist 1–8 (tokens, componentes, a11y, superfície, performance, tipo, espaçamento, coerência), saída | styleseed | workflows/review.md | mantido | — |
| 70 | ss-a11y: WCAG 2.2 AA (perceptível, operável, compreensível, robusto), CSS reduced-motion, tabela de contraste por token, saída | styleseed | workflows/a11y.md | mantido | — |
| 71 | ss-score: fronteira determinística (SS001–SS006, prioridades blocks/strong/advisory, SARIF, attach) | styleseed | workflows/score.md | mantido | — |
| 72 | ss-score: 8 categorias com pesos e deduções detalhadas | styleseed | workflows/score.md; SKILL.md § 6 (uso manual) | mantido | utilizável sem o motor |
| 73 | ss-score: formato de saída, bandas A–F, 5 campos por achado, modo gate (≥80, 3 passadas), regras | styleseed | workflows/score.md | mantido | — |
| 74 | ss-score references: functional-checks.md e 6 schemas de relatório + gate-run.schema | styleseed | refs/functional-checks.md; refs/*.schema.json | mantido | `$ref` reescrito para a pasta local |
| 75 | ss-verify: escopo de inspeção × reparo, quando não usar, espaçamento e checks aplicados | styleseed | workflows/verify.md; refs/applied-checks.md | mantido | — |
| 76 | ss-verify: passos 1–5 (renderizar por adaptador com script Playwright, checklist visual de 10 itens, estados, corrigir e re-renderizar, drift entre telas) e regras | styleseed | workflows/verify.md; SKILL.md § 6 | fundido | resumo no modo artesanal |
| 77 | ss-dial: mecânica de 6 passos e os 7 eixos com tabelas e guardrails; regras | styleseed | workflows/dial.md | mantido | — |
| 78 | ss-restyle: 6 passos e regras por perfil | styleseed | workflows/restyle.md | mantido | — |
| 79 | ss-tokens: locais, generate (gerador OKLCH), import (DTCG/Tokens Studio/Figma), list/add/update, regras | styleseed | workflows/tokens.md; refs/tokens.md | mantido | — |
| 80 | ss-motion: vibe → seed, recomendação por caso de uso, 2 anti-regras, 14 keywords, contexto, 7 passos, defaults, proibições | styleseed | workflows/motion.md; SKILL.md § 4 | mantido | — |
| 81 | ss-page: passos 1–7 com template TSX e checklist pós-geração | styleseed | workflows/page.md | mantido | — |
| 82 | ss-component: checagem resolve, contexto real, convenções, tokens, tipo, a11y, export, local | styleseed | workflows/component.md | mantido | — |
| 83 | ss-pattern: tipos (layout, dados, interativo) e 6 instruções | styleseed | workflows/pattern.md | mantido | — |
| 84 | ss-lint: checker canônico e 9 checks com grep, violação e correção; formato de saída | styleseed | workflows/lint.md | mantido | — |
| 85 | ss-flow: princípios de IA, navegação, regras de fluxo, composição, saída | styleseed | workflows/flow.md | mantido | — |
| 86 | ss-copy: regras de tom e padrões (CTA, vazio, erro, toast, formulário, diálogo) | styleseed | workflows/copy.md; SKILL.md § Writing | fundido | ligado à seção de escrita da anthropics |
| 87 | ss-feedback: 4 estados com código e regras; padrão de implementação; reduced motion | styleseed | workflows/feedback.md; SKILL.md § 5 | mantido | — |
| 88 | ss-resolve: 6 passos, tokens importados, espaçamento, doctor, migração revisada, exemplos de comando, `--list`, contrato de 6 arquivos, paleta | styleseed | workflows/resolve.md; refs/spacing.md; refs/migration.md; refs/*.schema.json | mantido | — |
| 89 | ss-resolve references/catalog.json (catálogo de regras, 2171 linhas) | styleseed | — (motor instalado) | generalizado | dado consumido só pelos scripts do motor, que ficam upstream |
| 90 | ss-update: canal, propriedade, passos 1–6, consolidação, retrofit, relatório | styleseed | workflows/update.md; refs/update-preflight.md; refs/upgrade-notice.json | mantido | caminhos do motor instalado preservados |
| 91 | Scripts .mjs de todos os workflows (~45 arquivos) | styleseed | — (motor instalado) | generalizado | programa externo grande e acoplado; instalação documentada no README |
| 92 | ss-learn: o que é (não treina, não envia telemetria; CLI local; ponte MCP opcional) | ss-learn | reference/learning/learn.md | mantido | + nota de instalação e alternativa manual |
| 93 | ss-learn: quando não usar (5 casos) | ss-learn | learn.md | mantido | — |
| 94 | ss-learn: passos 1–6 (init, rascunho, revisão humana, pacote opt-in, grant MCP único, fronteira de promoção) | ss-learn | learn.md | mantido | — |
| 95 | ss-learn: relatório de conclusão de 7 estados | ss-learn | learn.md | mantido | — |
| 96 | ss-learn privacy-contract (permitido, rejeitado, estados, transporte) e 3 schemas | ss-learn | reference/learning/privacy-contract.md, *.schema.json | mantido | cópia integral |
| 97 | Ponte MCP só de desenvolvimento, desativada até adaptador de prova (README) | styleseed README.md | learn.md nota | mantido | aviso trazido para junto do passo 5 |
| 98 | ss-learn scripts, MCP server, runtime catalog, agents/openai.yaml | ss-learn | — (upstream) | generalizado | CLI externa; metadado de host Codex sem efeito fora dele |
| 99 | README "por que não só o frontend-design oficial": use os dois — oficial para coerência, StyleSeed para não parecer template | styleseed README.md | SKILL.md § Choose the mode | fundido | as duas viram modos de uma skill só |

## Melhorias
- Uma skill com dois modos (artesanal e StyleSeed) e um roteador explícito, em vez de duas skills que disputariam o mesmo gatilho.
- Critério de pronto verificável em cada etapa do modo artesanal; exemplos bom × ruim para tokens e especificidade CSS.
- Os tells nomeados e a rubrica de score do StyleSeed passam a valer também sem o motor; tabela do que funciona manualmente.
- Fronteira com `impeccable` e `ui-craft` escrita na própria skill.
- Prefixos `/ss-*` e `$ss-*` trocados pelos nomes dos workflows; caminhos do motor instalado explicados.

## Decisões de fusão
- anthropics frontend-design é a base: é a direção estética. O StyleSeed é, nas palavras do próprio README, "a camada por cima" do frontend-design oficial — complemento (roteador + verificadores + gerador/validador), por isso entrou como modo e `reference/`, não como skill separada.
- `ss-learn` existe só para servir ao StyleSeed (captura de lição a partir de correção aceita): entra como `reference/learning/`.
- Os 22 workflows foram copiados quase integralmente (MIT permite) porque cada um é um contrato operacional preciso do motor; resumir perderia regras. A melhoria ficou na entrada (README, uso manual) e na fusão com o modo artesanal.
- Divergência: anthropics recomenda autocrítica livre por screenshot; StyleSeed exige gate de pixel com limite de 3 passadas e proíbe afirmar sem ver. Ficou a do StyleSeed (mais verificável), sem perder a liberdade de olhar mais vezes durante a construção.
