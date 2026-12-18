# Origem — ui-craft

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| educlopez/ui-craft | skills/ui-craft (SKILL.md + 34 references), commands/ (25), skills/ui-craft-{minimal,editorial,dense-dashboard}, agents/, examples/ | 9dd5f45 | MIT | base |

Licença: `LICENSE-educlopez-ui-craft.txt` (LICENSE da raiz; sem `NOTICE`).

Cópias por ferramenta: `.agents/skills`, `.codex/skills`, `.gemini/skills`, `.opencode/skills`, `.cursor` e `cli/assets/<harness>/` são espelhos gerados (`scripts/sync-mirrors.mjs`). Conferido com `diff`: `skills/ui-craft` é idêntico a `.agents/skills/ui-craft`; cada `commands/<x>.md` difere do espelho `<harness>/skills/<x>/SKILL.md` só no frontmatter, no comentário HARNESS MIRROR e numa linha de contexto; `.agents` e `.codex` são idênticos entre si. Portou-se o canônico (`skills/` + `commands/`) uma vez. O ROADMAP fala em "~28 lentes": são 25 comandos + 3 variantes.

## Paridade

| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description: anti-slop, discovery antes de codar, layout/tipo/cor/motion/a11y/dashboards/tabelas/landing/temas/polish; gatilhos de edição de UI | SKILL.md | SKILL.md frontmatter | melhorado | + nomes das 25 lentes, 3 variantes e 11 frases reais do usuário |
| 2 | argument-hint [build/animate/review/polish/audit] | SKILL.md | SKILL.md frontmatter | melhorado | inclui as lentes |
| 3 | Persona design engineer: toda decisão deliberada e defensável | SKILL.md | SKILL.md abertura | mantido | frase-núcleo, já ideal |
| 4 | — (novo) como rodar uma lente; $ARGUMENTS | — | SKILL.md § How to run a lens | melhorado | slash commands viram arquivos de lente; funciona em qualquer ferramenta |
| 5 | — (novo) quando usar × impeccable × frontend-design | — | SKILL.md § How to run a lens | melhorado | pedido do dono; evita disparo duplo |
| 6 | Ladder de 4 degraus (Ask, Direct, Persist, Enforce) e tabela | SKILL.md | SKILL.md § The Ladder | generalizado | comandos `/x` viram "the `x` lens" |
| 7 | sddesign não é degrau; próximos passos naturais | SKILL.md | SKILL.md § The Ladder | mantido | — |
| 8 | Knobs CRAFT_LEVEL, MOTION_INTENSITY, VISUAL_DENSITY, DESIGN_VARIANCE com defaults e comportamento por faixa | SKILL.md | SKILL.md § Knobs | mantido | — |
| 9 | Quick Start Top 12 (regras 0–12) | SKILL.md | SKILL.md § Quick Start | mantido | texto preservado |
| 10 | Antes de codar: brief e tokens; token set mínimo | SKILL.md | SKILL.md § Quick Start | mantido | — |
| 11 | Roteamento via MCP route_task e tabela de fallback (40 linhas) | SKILL.md | SKILL.md § Routing | generalizado | + alternativa sem MCP explicada em § Tooling |
| 12 | Sobreposição com outras skills (copy de marketing, SEO) | SKILL.md | SKILL.md § Routing | mantido | — |
| 13 | Fora de escopo (editor de código, nativo, colaboração realtime, e-mail HTML) com alternativa | SKILL.md | SKILL.md § Routing | mantido | nativo aponta também para `impeccable` na tabela nova |
| 14 | Stack Detection: sinais, regras, traduções Tailwind, anti-slop Tailwind | SKILL.md | SKILL.md § Stack Detection | mantido | — |
| 15 | Discovery passo 1: `.ui-craft/` (always-load brief/tokens; lazy decisions/patterns/surfaces); ausente → seguir | SKILL.md | SKILL.md § Discovery | mantido | — |
| 16 | Learned constraints; inventário de tokens; lente tokens se incompleto | SKILL.md | SKILL.md § Discovery | mantido | — |
| 17 | Passo 2: Quick Ask de 4 perguntas e 6 estilos | SKILL.md | SKILL.md § Discovery | mantido | — |
| 18 | Passo 3: aplicar decisões; atalho se o prompt já traz tudo | SKILL.md | SKILL.md § Discovery | mantido | — |
| 19 | Craft Read: forma exata e por quê; carregar a receita antes do código | SKILL.md | SKILL.md § Craft Read | mantido | — |
| 20 | Anti-Slop Test: pergunta-núcleo; 6 críticos; 23 maiores; menores | SKILL.md | SKILL.md § Core Rules | mantido | todas as listas preservadas |
| 21 | Craft Test geral, landing e dashboards | SKILL.md | SKILL.md § Core Rules | mantido | — |
| 22 | When Rules Break: 6 inversões e princípio geral | SKILL.md | SKILL.md § When Rules Break | mantido | — |
| 23 | Convergence; Self-Correction (learned constraint, why, escopo de projeto) | SKILL.md | SKILL.md § Convergence / Self-Correction | mantido | — |
| 24 | Animation Decision Ladder; Design Rules core | SKILL.md | SKILL.md § Core Rules | mantido | — |
| 25 | Review Format: tabela Before/After/Why, 3 exemplos, prioridade em 3 níveis | SKILL.md | SKILL.md § Review Format | mantido | — |
| 26 | Should This Animate? (frequência) e Motion Budget | SKILL.md | SKILL.md § Quick Decision Frameworks | mantido | — |
| 27 | Reference Files Tier 1, 1b (com nota do que foi medido), 2, 3, 4 | SKILL.md | SKILL.md § Reference Files | mantido | links para `reference/` |
| 28 | — (novo) Verification | — | SKILL.md § Verification | melhorado | critério de pronto e honestidade sobre gates não rodados |
| 29 | Comando /adapt (frontmatter, passos, saída) | commands/adapt.md | reference/lenses/adapt.md | generalizado | cópia integral; `/x` → "the `x` lens", `references/` → `reference/`; indexado em lenses/README.md |
| 30 | Comando /animate (frontmatter, passos, saída) | commands/animate.md | reference/lenses/animate.md | generalizado | cópia integral; `/x` → "the `x` lens", `references/` → `reference/`; indexado em lenses/README.md |
| 31 | Comando /audit (frontmatter, passos, saída) | commands/audit.md | reference/lenses/audit.md | generalizado | cópia integral; `/x` → "the `x` lens", `references/` → `reference/`; indexado em lenses/README.md |
| 32 | Comando /bolder (frontmatter, passos, saída) | commands/bolder.md | reference/lenses/bolder.md | generalizado | cópia integral; `/x` → "the `x` lens", `references/` → `reference/`; indexado em lenses/README.md |
| 33 | Comando /brief (frontmatter, passos, saída) | commands/brief.md | reference/lenses/brief.md | generalizado | cópia integral; `/x` → "the `x` lens", `references/` → `reference/`; indexado em lenses/README.md |
| 34 | Comando /clarify (frontmatter, passos, saída) | commands/clarify.md | reference/lenses/clarify.md | generalizado | cópia integral; `/x` → "the `x` lens", `references/` → `reference/`; indexado em lenses/README.md |
| 35 | Comando /colorize (frontmatter, passos, saída) | commands/colorize.md | reference/lenses/colorize.md | generalizado | cópia integral; `/x` → "the `x` lens", `references/` → `reference/`; indexado em lenses/README.md |
| 36 | Comando /craft (frontmatter, passos, saída) | commands/craft.md | reference/lenses/craft.md | generalizado | cópia integral; `/x` → "the `x` lens", `references/` → `reference/`; indexado em lenses/README.md |
| 37 | Comando /critique (frontmatter, passos, saída) | commands/critique.md | reference/lenses/critique.md | generalizado | cópia integral; `/x` → "the `x` lens", `references/` → `reference/`; indexado em lenses/README.md |
| 38 | Comando /delight (frontmatter, passos, saída) | commands/delight.md | reference/lenses/delight.md | generalizado | cópia integral; `/x` → "the `x` lens", `references/` → `reference/`; indexado em lenses/README.md |
| 39 | Comando /distill (frontmatter, passos, saída) | commands/distill.md | reference/lenses/distill.md | generalizado | cópia integral; `/x` → "the `x` lens", `references/` → `reference/`; indexado em lenses/README.md |
| 40 | Comando /extract (frontmatter, passos, saída) | commands/extract.md | reference/lenses/extract.md | generalizado | cópia integral; `/x` → "the `x` lens", `references/` → `reference/`; indexado em lenses/README.md |
| 41 | Comando /finalize (frontmatter, passos, saída) | commands/finalize.md | reference/lenses/finalize.md | generalizado | cópia integral; `/x` → "the `x` lens", `references/` → `reference/`; indexado em lenses/README.md |
| 42 | Comando /harden (frontmatter, passos, saída) | commands/harden.md | reference/lenses/harden.md | generalizado | cópia integral; `/x` → "the `x` lens", `references/` → `reference/`; indexado em lenses/README.md |
| 43 | Comando /heuristic (frontmatter, passos, saída) | commands/heuristic.md | reference/lenses/heuristic.md | generalizado | cópia integral; `/x` → "the `x` lens", `references/` → `reference/`; indexado em lenses/README.md |
| 44 | Comando /polish (frontmatter, passos, saída) | commands/polish.md | reference/lenses/polish.md | generalizado | cópia integral; `/x` → "the `x` lens", `references/` → `reference/`; indexado em lenses/README.md |
| 45 | Comando /quieter (frontmatter, passos, saída) | commands/quieter.md | reference/lenses/quieter.md | generalizado | cópia integral; `/x` → "the `x` lens", `references/` → `reference/`; indexado em lenses/README.md |
| 46 | Comando /redesign (frontmatter, passos, saída) | commands/redesign.md | reference/lenses/redesign.md | generalizado | cópia integral; `/x` → "the `x` lens", `references/` → `reference/`; indexado em lenses/README.md |
| 47 | Comando /remember (frontmatter, passos, saída) | commands/remember.md | reference/lenses/remember.md | generalizado | cópia integral; `/x` → "the `x` lens", `references/` → `reference/`; indexado em lenses/README.md |
| 48 | Comando /sddesign (frontmatter, passos, saída) | commands/sddesign.md | reference/lenses/sddesign.md | generalizado | cópia integral; `/x` → "the `x` lens", `references/` → `reference/`; indexado em lenses/README.md |
| 49 | Comando /shape (frontmatter, passos, saída) | commands/shape.md | reference/lenses/shape.md | generalizado | cópia integral; `/x` → "the `x` lens", `references/` → `reference/`; indexado em lenses/README.md |
| 50 | Comando /start (frontmatter, passos, saída) | commands/start.md | reference/lenses/start.md | generalizado | cópia integral; `/x` → "the `x` lens", `references/` → `reference/`; indexado em lenses/README.md |
| 51 | Comando /tokens (frontmatter, passos, saída) | commands/tokens.md | reference/lenses/tokens.md | generalizado | cópia integral; `/x` → "the `x` lens", `references/` → `reference/`; indexado em lenses/README.md |
| 52 | Comando /typeset (frontmatter, passos, saída) | commands/typeset.md | reference/lenses/typeset.md | generalizado | cópia integral; `/x` → "the `x` lens", `references/` → `reference/`; indexado em lenses/README.md |
| 53 | Comando /unhappy (frontmatter, passos, saída) | commands/unhappy.md | reference/lenses/unhappy.md | generalizado | cópia integral; `/x` → "the `x` lens", `references/` → `reference/`; indexado em lenses/README.md |
| 54 | Espelhos .agents/.codex/.gemini/.opencode/.cursor e cli/assets/* dos 25 comandos | espelhos | reference/lenses/ | fundido | diff conferido: idênticos ao canônico salvo frontmatter, comentário HARNESS MIRROR e linha de contexto; portado o canônico uma vez |
| 55 | Linha de contexto dos espelhos: a sub-skill é uma lente do ui-craft; ler o SKILL.md primeiro | .agents/skills/*/SKILL.md | SKILL.md § How to run a lens | fundido | vira a regra geral das lentes |
| 56 | Reference accessibility.md | skills/ui-craft/references/accessibility.md | reference/accessibility.md | mantido | cópia integral; links internos preservados |
| 57 | Reference agents.md | skills/ui-craft/references/agents.md | reference/agents.md | mantido | cópia integral; links internos preservados |
| 58 | Reference ai-chat.md | skills/ui-craft/references/ai-chat.md | reference/ai-chat.md | mantido | cópia integral; links internos preservados |
| 59 | Reference brief.md | skills/ui-craft/references/brief.md | reference/brief.md | mantido | cópia integral; links internos preservados |
| 60 | Reference color.md | skills/ui-craft/references/color.md | reference/color.md | mantido | cópia integral; links internos preservados |
| 61 | Reference components.md | skills/ui-craft/references/components.md | reference/components.md | mantido | cópia integral; links internos preservados |
| 62 | Reference copy.md | skills/ui-craft/references/copy.md | reference/copy.md | mantido | cópia integral; links internos preservados |
| 63 | Reference coverage.md | skills/ui-craft/references/coverage.md | reference/coverage.md | mantido | cópia integral; links internos preservados |
| 64 | Reference craft-intent.md | skills/ui-craft/references/craft-intent.md | reference/craft-intent.md | mantido | cópia integral; links internos preservados |
| 65 | Reference dashboard.md | skills/ui-craft/references/dashboard.md | reference/dashboard.md | mantido | cópia integral; links internos preservados |
| 66 | Reference dataviz.md | skills/ui-craft/references/dataviz.md | reference/dataviz.md | mantido | cópia integral; links internos preservados |
| 67 | Reference finish-bar.md | skills/ui-craft/references/finish-bar.md | reference/finish-bar.md | mantido | cópia integral; links internos preservados |
| 68 | Reference forms.md | skills/ui-craft/references/forms.md | reference/forms.md | mantido | cópia integral; links internos preservados |
| 69 | Reference heuristics.md | skills/ui-craft/references/heuristics.md | reference/heuristics.md | mantido | cópia integral; links internos preservados |
| 70 | Reference inspiration.md | skills/ui-craft/references/inspiration.md | reference/inspiration.md | mantido | cópia integral; links internos preservados |
| 71 | Reference layout.md | skills/ui-craft/references/layout.md | reference/layout.md | mantido | cópia integral; links internos preservados |
| 72 | Reference loops.md | skills/ui-craft/references/loops.md | reference/loops.md | mantido | cópia integral; links internos preservados |
| 73 | Reference metadata.md | skills/ui-craft/references/metadata.md | reference/metadata.md | mantido | cópia integral; links internos preservados |
| 74 | Reference modern-css.md | skills/ui-craft/references/modern-css.md | reference/modern-css.md | mantido | cópia integral; links internos preservados |
| 75 | Reference motion.md | skills/ui-craft/references/motion.md | reference/motion.md | mantido | cópia integral; links internos preservados |
| 76 | Reference personas.md | skills/ui-craft/references/personas.md | reference/personas.md | mantido | cópia integral; links internos preservados |
| 77 | Reference principles-catalog.md | skills/ui-craft/references/principles-catalog.md | reference/principles-catalog.md | mantido | cópia integral; links internos preservados |
| 78 | Reference recipe-auth.md | skills/ui-craft/references/recipe-auth.md | reference/recipe-auth.md | mantido | cópia integral; links internos preservados |
| 79 | Reference recipe-dashboard.md | skills/ui-craft/references/recipe-dashboard.md | reference/recipe-dashboard.md | mantido | cópia integral; links internos preservados |
| 80 | Reference recipe-landing.md | skills/ui-craft/references/recipe-landing.md | reference/recipe-landing.md | mantido | cópia integral; links internos preservados |
| 81 | Reference responsive.md | skills/ui-craft/references/responsive.md | reference/responsive.md | mantido | cópia integral; links internos preservados |
| 82 | Reference review.md | skills/ui-craft/references/review.md | reference/review.md | mantido | cópia integral; links internos preservados |
| 83 | Reference sound.md | skills/ui-craft/references/sound.md | reference/sound.md | mantido | cópia integral; links internos preservados |
| 84 | Reference spec.md | skills/ui-craft/references/spec.md | reference/spec.md | mantido | cópia integral; links internos preservados |
| 85 | Reference stack.md | skills/ui-craft/references/stack.md | reference/stack.md | mantido | cópia integral; links internos preservados |
| 86 | Reference state-design.md | skills/ui-craft/references/state-design.md | reference/state-design.md | mantido | cópia integral; links internos preservados |
| 87 | Reference themes.md | skills/ui-craft/references/themes.md | reference/themes.md | mantido | cópia integral; links internos preservados |
| 88 | Reference tokens.md | skills/ui-craft/references/tokens.md | reference/tokens.md | mantido | cópia integral; links internos preservados |
| 89 | Reference typography.md | skills/ui-craft/references/typography.md | reference/typography.md | mantido | cópia integral; links internos preservados |
| 90 | Skill ui-craft-minimal (CRAFT 8/MOTION 3/DENSITY 2, âncoras de estilo, gatilhos) | skills/ui-craft-minimal/SKILL.md | reference/variants/minimal.md; SKILL.md § Variants | fundido | variação da mesma técnica vira preset com tabela de gatilhos |
| 91 | Skill ui-craft-editorial (CRAFT 9/MOTION 4/DENSITY 3, âncoras de estilo, gatilhos) | skills/ui-craft-editorial/SKILL.md | reference/variants/editorial.md; SKILL.md § Variants | fundido | variação da mesma técnica vira preset com tabela de gatilhos |
| 92 | Skill ui-craft-dense-dashboard (CRAFT 7/MOTION 3/DENSITY 9, âncoras de estilo, gatilhos) | skills/ui-craft-dense-dashboard/SKILL.md | reference/variants/dense-dashboard.md; SKILL.md § Variants | fundido | variação da mesma técnica vira preset com tabela de gatilhos |
| 93 | examples/presets brutalist e playful | examples/presets | reference/presets/ | mantido | agora citados no SKILL.md (antes órfãos) |
| 94 | examples/animation-storyboard.md | examples | reference/animation-storyboard.md | mantido | link do SKILL.md corrigido |
| 95 | Agente design-reviewer (read-only, Read/Grep/Glob) | agents/design-reviewer.md | agents/ui-craft-design-reviewer.md | generalizado | renomeado para não colidir com o design-reviewer da casa; alternativa inline sem subagentes |
| 96 | Agente a11y-auditor | agents/a11y-auditor.md | agents/ui-craft-a11y-auditor.md | generalizado | idem |
| 97 | Servidor MCP ui-craft-mcp (route_task, check_anti_slop, score_ui, tokens_lint, ux_coverage, acceptance_bar, fold) | mcp/ | SKILL.md § How to run a lens (Tooling) | generalizado | programa externo (npx -y ui-craft-mcp@0.9.0) com fallback manual para cada ferramenta |
| 98 | Detector ui-craft-detect (scripts/detect.mjs + detect/, ~4.8k linhas) e hook preToolUse em Write | scripts/detect*, hooks/hooks.json | SKILL.md § Tooling | generalizado | CLI externa (npx ui-craft-detect); o hook é do Cursor — alternativa portátil: rodar o detector na lente finalize |
| 99 | Instalador Go/CLI (curl, irm, brew, scoop, ui-craft install) e plugin Claude | README.md, cli/ | SKILL.md § Tooling | generalizado | documentado com link |
| 100 | rules/*.mdc (Cursor): ponteiros para o SKILL.md | rules/ | — | generalizado | só apontam para o SKILL.md; sem conteúdo próprio |
| 101 | scripts/fold/classes.mjs (6 classes de composição de fold, ranking drawClasses com semente FNV-1a, classifyFold por geometria) citado na lente craft | scripts/fold | reference/fold-classes.md; reference/lenses/craft.md | melhorado | portado como reference na auditoria A10: tabela das 6 classes (estrutura/exige/sacrifica), sorteio manual com as mesmas regras de ranking e classificação manual no lugar de `check_fold` sem o MCP |
| 102 | .claude/skills/friction-log, evals/, e2e/, docs/ (ferramental do repositório) | repo | — | generalizado | manutenção do próprio repositório, sem efeito para quem usa a skill |

## Melhorias
- Comandos de barra e espelhos por ferramenta viram 25 arquivos de lente com índice por degrau; funcionam em qualquer agente que leia markdown.
- Tabela de escolha `ui-craft` × `impeccable` × `frontend-design` e seção de verificação.
- Ferramental upstream (MCP, detector, instalador) documentado com o fallback manual de cada ferramenta.
- Variantes e presets antes espalhados (três skills e exemplos órfãos) agora acessíveis por uma tabela de gatilhos.
- Agentes renomeados com prefixo para não colidir com os revisores da casa.

## Decisões de fusão
- As três skills `ui-craft-minimal/editorial/dense-dashboard` são a mesma técnica com knobs travados: entram como `reference/variants/` (CONTRIBUTING item 5).
- Os 25 comandos só existem para servir à skill principal (lentes): entram como `reference/lenses/`.
- References e lentes foram copiados integralmente (MIT) para não perder nenhum limite numérico; a melhoria ficou na entrada, no roteamento sem MCP e na fronteira com as outras skills.
- `impeccable` (pbakaus) tem comandos de mesmo nome (`polish`, `critique`, `bolder`…); não foram fundidos porque são fontes e skills com gatilho próprio e já estão na árvore — a tabela de escolha resolve a sobreposição.
