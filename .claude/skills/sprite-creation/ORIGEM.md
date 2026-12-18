# Origem — sprite-creation

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| willibrandon/pixel-plugin | skills/pixel-art-creator (SKILL.md, reference.md, examples.md) | dee3506 | MIT | base do fluxo de criação (canvas, camadas, primitivas) |
| with-pebbly/aseprite-ai-artist | skills/ (14 workflows), agents/ (4), rules/ (62 + README), docs/{TOOLS,INSTALL,PALETTES,RESEARCH}.md, knowledge/, templates/, hooks/, scripts/rule-templates.ts, README.md | 9def814 | MIT | fundida (pipeline studio, rulebook, crítico, grade de texto) |
| melodic-software/claude-code-plugins | plugins/pixel-art/skills/sprite (SKILL.md, evals) | 45777be | MIT | fundida depois (fluxo sem MCP com renderizador stdlib; renderizador, kit e paletas ficam na `sprite-animation`) |
| mankidev/codixel | SKILL.md, core/pixel.js, README.md | 604a9dc | MIT | fundida (modo de imagem de referência com check-in por passo; core Node copiado) |
| MalloyTheDev/aseprite-mcp | README.md (seções do método de verificação, instalação), docs/TOOLS.md (assess_sprite, diff_sprites, validate_loop, validate_asset_against_spec) | ebf1f2b | MIT | fundida (método de verificação: diff de edição, avaliação, checagem de loop) |
| mattt/aseprite-mcp | .agents/skills/aseprite-lua (SKILL.md, references/*.md), README.md | 0cd6aac | Apache-2.0 (repo e frontmatter) | fundida (modo opcional: sprite inteiro num script Lua em batch) |

Cópias íntegras (MIT): `reference/modes/*.md` (os 14 `skills/*/SKILL.md`), `reference/rules/*.md`, `agents/*.md`, `templates/AGENTS.section.md`, `reference/aseprite-ai-artist-*.md`, `reference/palette-presets.md`, `reference/aseprite-mcp-landscape.md`, `reference/pixel-mcp-creator-*.md`, `assets/palettes.json`, `assets/fonts/pixel5x7.json` (CC0 segundo o próprio arquivo). Únicas alterações mecânicas, relidas linha a linha (445 linhas tocadas, lista conferida): `aseprite:<nome>` e `skill://<nome>` → `reference/modes/<nome>.md`; `rules://NN-x` → `reference/rules/NN-x.md`; `rules://index` → `reference/rules/README.md`; prefixo `mcp__plugin_aseprite_aseprite__` → `mcp__aseprite-artist__`; links relativos para docs/ADR do upstream → URL fixada em `9def814`. Os documentos que descrevem o servidor (TOOLS, INSTALL, RESEARCH, PALETTES, AGENTS.section) ficaram **sem** troca de nomes, porque ali `rules://` e `/aseprite:draw` são os nomes reais de recursos e prompts do servidor. Alteração editorial posterior (2026-11-12): em `reference/rules/*.md` e `reference/pixel-mcp-creator-examples.md`, títulos de jogos comerciais, personagens e estúdios viraram descrições genéricas; os números e a lição de cada citação ficaram iguais. `assets/palettes.json` não foi tocado (nomes de paleta do catálogo Lospec, com URL de origem).

Codixel (MIT): `reference/codixel-reference-workflow.md` é o SKILL.md íntegro (o frontmatter virou comentário no topo; `core/pixel.js` → `scripts/codixel/pixel.js`, 3 ocorrências) e `scripts/codixel/pixel.js` é o core sem alteração. Títulos de jogos citados pela fonte ficam como estão (autorização do dono, 2026-11-19).

MalloyTheDev (MIT): `reference/verification-method.md` reúne trechos íntegros do README e do TOOLS.md (só os links relativos viraram URLs fixadas em `ebf1f2b`). O servidor não tem SKILL.md; o código dele não foi copiado: `scripts/sprite_verify.py` é um port nosso, com Pillow, das checagens documentadas.

mattt (Apache-2.0, `LICENSE-mattt-aseprite-mcp.txt` + `NOTICE-mattt-aseprite-mcp.txt`; o upstream não tem NOTICE, o nosso lista as derivações): `reference/aseprite-lua.md` é o SKILL.md íntegro (frontmatter em comentário; links `references/` → `aseprite-lua/`, 6 ocorrências) e `reference/aseprite-lua/*.md` são as 5 referências sem alteração. `scripts/build_sprite.lua` é nosso.

Decisão do dono (2026-11-12): títulos de jogos comerciais substituídos por descrições genéricas.

## Paridade
| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description: criar sprite do zero, canvas, camadas, primitivas | pixel-plugin creator | SKILL.md frontmatter | fundido | + gatilhos de revisão, correção, rig, conceito, headless (aseprite-ai-artist) |
| 2 | Gatilhos: create/new/make/draw/sprite/canvas/icon/tile/character/background, WxH, from scratch, blank canvas, Game Boy, NES, retro, RGB/indexed/grayscale, circle/rectangle/line/pixel/fill/outline | pixel-plugin creator | frontmatter | fundido | condensados em frases reais ("create a 32x32 knight", "draw a circle/rectangle/line") |
| 3 | allowed-tools do MCP pixel-mcp | pixel-plugin creator | SKILL.md § Tooling (linha pixel-mcp) | generalizado | ferramentas listadas como opção, não exigência |
| 4 | Modos de cor RGB / Grayscale / Indexed e quando usar | pixel-plugin creator | Workflow passo 5 + reference/pixel-mcp-creator-workflow.md | melhorado | + Grayscale como estudo de valor |
| 5 | Tamanhos recomendados (ícones, personagens, tiles, cenas) | pixel-plugin creator | SKILL.md § Canvas quick table | fundido | + o que cabe em cada tamanho (00-core-principles) |
| 6 | create_canvas: largura/altura 1–65535, color_mode | pixel-plugin creator | reference/pixel-mcp-creator-workflow.md | mantido | íntegro; limite prático <1024 citado |
| 7 | Camadas: Background/Character/Effects/Detail; fluxo de camadas | pixel-plugin creator | Workflow passo 5 + workflow.md | fundido | com o rig padrão do aseprite-ai-artist |
| 8 | Não é possível apagar a última camada | pixel-plugin creator | § Canvas quick table | mantido | já objetivo |
| 9 | draw_pixels em lote, hex ou índice, snap à paleta | pixel-plugin creator | § Tooling + workflow.md | melhorado | lote vira regra geral (uma chamada = um undo) |
| 10 | draw_line, draw_rectangle, draw_circle, draw_contour, fill_area | pixel-plugin creator | § Tooling + workflow.md | mantido | mapeados para equivalentes sem MCP |
| 11 | Formatos de cor (hex, RGB, índice) e cores comuns | pixel-plugin creator | workflow.md | mantido | íntegro |
| 12 | Paleta antes de desenhar em Indexed | pixel-plugin creator | Workflow passo 5 | mantido | vale para todo modo, não só Indexed |
| 13 | Fluxo típico em 7 passos (requisitos → canvas → camadas → paleta → formas → verificar → exportar) | pixel-plugin creator | § Workflow | fundido | 12 passos com critério de pronto, look e crítica fria |
| 14 | Exemplos 1–4 (círculo vermelho, fundo azul + personagem, Game Boy 48x48, árvore) | pixel-plugin creator | workflow.md § Examples | mantido | íntegros |
| 15 | Detalhes técnicos: limites, coordenadas (origem topo-esquerda), performance | pixel-plugin creator | § Canvas quick table + workflow.md | mantido | coordenadas no SKILL.md |
| 16 | Padrão Quick Sprite (64x64 RGB + placeholder + pedir refinamento) | pixel-plugin creator | § Canvas quick table | mantido | já objetivo |
| 17 | Padrões Retro Game Sprite e Icon Creation | pixel-plugin creator | workflow.md + Workflow passo 6 | mantido | retro → paleta preset |
| 18 | Integração: animator, professional, exporter | pixel-plugin creator | SKILL.md introdução + Routing | generalizado | nomes da árvore: `sprite-animation`, `pixel-art-fundamentals`, `sprite-export-and-upscale` |
| 19 | Tratamento de erro (dimensões, cor, coordenadas, camada) | pixel-plugin creator | workflow.md § Error Handling | mantido | íntegro |
| 20 | Indicadores de sucesso | pixel-plugin creator | SKILL.md § Verification | melhorado | + crítica fria e auditoria verificável |
| 21 | reference.md: modos de cor em detalhe | pixel-plugin reference | reference/pixel-mcp-creator-tools.md | mantido | íntegro |
| 22 | reference.md: dimensões de consoles e modernas | pixel-plugin reference | tools.md | mantido | íntegro |
| 23 | reference.md: sistema de coordenadas | pixel-plugin reference | tools.md | mantido | íntegro |
| 24 | reference.md: especificação de cor hex/RGB | pixel-plugin reference | tools.md | mantido | íntegro |
| 25 | reference.md: lote de pixels e boas práticas de formas | pixel-plugin reference | tools.md | mantido | íntegro |
| 26 | reference.md: velocidades e dicas de otimização | pixel-plugin reference | tools.md | mantido | íntegro |
| 27 | reference.md: paletas Game Boy, NES, PICO-8, C64 | pixel-plugin reference | tools.md + assets/palettes.json | mantido | + 2006 presets consultáveis via `pixel_grid.py palette` |
| 28 | reference.md: convenção de nomes de camada | pixel-plugin reference | tools.md | mantido | íntegro |
| 29 | reference.md: círculo e linha pixelados manuais, rampas | pixel-plugin reference | tools.md | mantido | íntegro |
| 30 | examples.md: coração 8x8, estrela 16x16, espada, gema | pixel-plugin examples | reference/pixel-mcp-creator-examples.md | mantido | íntegros; títulos de jogos comerciais viraram descrições genéricas |
| 31 | examples.md: personagem com fundo, moeda com sombra | pixel-plugin examples | examples.md | mantido | íntegros |
| 32 | examples.md: Game Boy, inimigo NES | pixel-plugin examples | examples.md | mantido | íntegros |
| 33 | examples.md: tile de grama, baú do tesouro, resumo | pixel-plugin examples | examples.md | mantido | íntegros |
| 34 | README: desenha na janela aberta, cada passo um Ctrl+Z | aseprite-ai-artist | § Tooling (live vs headless) | mantido | regra "nunca editar o arquivo por trás" explícita |
| 35 | README: instalação (extensão, plugin por agente, doctor) | aseprite-ai-artist | reference/aseprite-ai-artist-install.md + Workflow passo 1 | mantido | doctor e porta do bridge no passo 1 |
| 36 | README: modo headless, nunca como fallback | aseprite-ai-artist | § Tooling | mantido | já ideal |
| 37 | README: pipeline em 7 etapas (connect, brief, concept, draw, animate, review, export) | aseprite-ai-artist | § Workflow | fundido | com os passos do creator e critérios de pronto |
| 38 | README: grid loop (escrever o quadro como texto, ler de volta, mudar só os caracteres errados) | aseprite-ai-artist | Workflow passos 7 e 10 + scripts/pixel_grid.py | melhorado | funciona sem MCP: `write`/`read`/`render`/`check` |
| 39 | README: glifo = entrada da paleta, estável entre leituras | aseprite-ai-artist | reference/aseprite-ai-artist-tools.md | mantido | `pixel_grid.py read` estável por região na mesma leitura (registrado nas decisões) |
| 40 | README: base de conhecimento 62 regras, ~400 templates, 2006 paletas | aseprite-ai-artist | reference/rules + assets/palettes.json | mantido | templates validados por teste |
| 41 | README: revisão por olhos novos, 7/10 sem BLOCKING, A/B cego | aseprite-ai-artist | § The fix loop | mantido | já ideal; condensado |
| 42 | README: tabela de skills e exemplos de chamada | aseprite-ai-artist | § Routing + § Reference map | generalizado | `/aseprite:x` vira modo `reference/modes/x.md` |
| 43 | README: quatro especialistas | aseprite-ai-artist | § Specialists + agents/ | mantido | + alternativa sem subagentes |
| 44 | README: 18 ferramentas por substantivo, segurança (undo, recusa desconectado, 127.0.0.1) | aseprite-ai-artist | tools.md + § Tooling | mantido | íntegro |
| 45 | README: escolha de modelo, galeria e benchmark | aseprite-ai-artist | reference/modes/submit.md + install.md | generalizado | opcional; links upstream |
| 46 | studio: escolher live/headless e preflight | aseprite-ai-artist studio | Workflow passo 1 + § Tooling | mantido | tabela de modo resumida |
| 47 | studio: ler a sala com sprite_info | studio | Workflow passo 1 | mantido | já ideal |
| 48 | studio: classificar e escrever a cadeia | studio | Workflow passo 2 + § Routing | mantido | já ideal |
| 49 | studio: decidir uma vez se pergunta | studio | Workflow passo 3 | mantido | + defaults citados |
| 50 | studio: design antes do desenho (oferta de conceito) | studio | Workflow passo 4 | mantido | já ideal |
| 51 | studio: rodar a cadeia lendo cada workflow | studio | § Routing | mantido | já ideal |
| 52 | studio: look após cada etapa | studio | Workflow passo 10 + introdução | mantido | equivalentes sem MCP |
| 53 | studio: julgado por quem não desenhou; 7/10; até 3 rodadas | studio | Workflow passo 11 + § The fix loop | mantido | já ideal |
| 54 | studio: snapshot, consertar sem redesenhar (¼ dos pixels), comparação cega | studio | § The fix loop | mantido | já ideal |
| 55 | studio: rodadas esgotadas → relatar e perguntar; headless → parar | studio | § The fix loop | mantido | já ideal |
| 56 | studio: relatório final | studio | Workflow passo 12 | mantido | + modo usado |
| 57 | studio: tabela Live or headless e regra "modo vem do pedido, nunca da falha" | studio | § Tooling + reference/modes/studio.md | mantido | íntegro |
| 58 | studio: tabela Routing (13 linhas) | studio | § Routing | generalizado | animação, tiles e export apontam para as skills irmãs da rodada 4 |
| 59 | studio: tabela Subject rules | studio | § Subject rules | mantido | + linhas de animação e turnaround |
| 60 | studio: especialistas, um de cada vez, briefing do agente | studio | § Specialists | mantido | já ideal |
| 61 | studio: o que não fazer (6 itens) | studio | § Anti-patterns | fundido | com os do draw, fix e AGENTS.section |
| 62 | brief: o que precisa saber (tabela de decisões) | brief | reference/modes/brief.md + Workflow passo 3 | mantido | íntegro |
| 63 | brief: 6 passos (preflight, ler o que existe, rascunhar, uma mensagem, só o que bloqueia, registrar) | brief | modes/brief.md + passo 3 | mantido | íntegro |
| 64 | brief: decisões como afirmações, não perguntas | brief | Workflow passo 3 | mantido | já ideal |
| 65 | concept: dois modos (gerar referências / continuar sem) | concept | Workflow passo 4 + modes/concept.md | mantido | íntegro |
| 66 | concept: art spec, prompt, oferta única | concept | modes/concept.md §§ 1–4 | mantido | íntegro |
| 67 | concept: ler a referência em PixelSpec (landmarks, mapeamento de paleta, desvios) | concept | modes/concept.md § 5 + passo 4 | mantido | critério de pronto |
| 68 | concept: importar em camada travada; remover antes do export | concept | modes/concept.md § 6 | mantido | íntegro |
| 69 | concept: o que não fazer (pixelizar referência) | concept | § Anti-patterns | mantido | já ideal |
| 70 | new: 6 passos (preflight, canvas, paleta, camadas num lote, salvar, confirmar) | new | Workflow passo 5 + modes/new.md | mantido | íntegro |
| 71 | palette: escolha em 4 casos (nomeada, era, projeto, nada = PICO-8) | palette | Workflow passo 6 | mantido | já ideal |
| 72 | palette: construir rampas | palette | modes/palette.md | mantido | teoria em `pixel-art-fundamentals` |
| 73 | palette: reparar paleta espalhada (diagnosticar, alvo, snap, rechecar) | palette | modes/palette.md | mantido | íntegro |
| 74 | palette: contraste | palette | modes/palette.md | mantido | íntegro |
| 75 | draw: olhar antes de desenhar, PixelSpec, regras do assunto | draw | Workflow passos 1 e 7 | mantido | já ideal |
| 76 | draw: silhueta em grade de texto (≤32x32), uma por parte acima disso | draw | Workflow passo 7 | melhorado | + `pixel_grid.py write` sem MCP |
| 77 | draw: formas para grandes formas regulares | draw | modes/draw.md § 2 | mantido | íntegro |
| 78 | draw: checar silhueta; compare com referência (3–5 maiores diferenças) | draw | Workflow passo 7 + modes/draw.md § 3 | mantido | íntegro |
| 79 | draw: materiais planos, sombra, outline (transform outline), texto | draw | Workflow passos 7–8 | mantido | fonte `assets/fonts/pixel5x7.json` copiada |
| 80 | draw: verificar com ascii e editar a grade da região | draw | Workflow passo 10 | melhorado | + `pixel_grid.py read --region` |
| 81 | draw: validar e relatar avisos não corrigidos | draw | Workflow passo 10 | mantido | já ideal |
| 82 | draw: regras de lote (ordem, paletteLock ΔE>12, label = entrada de undo) | draw | § Anti-patterns + modes/draw.md | mantido | íntegro |
| 83 | shade: a regra (hue shift, não só escurecer) | shade | Workflow passo 8 | mantido | já ideal |
| 84 | shade: 7 passos (luz, flat certo, sombra, look, luz, look, sombra profunda só se precisa) | shade | Workflow passo 8 + modes/shade.md | mantido | íntegro |
| 85 | shade: rampas, dithering, checks | shade | modes/shade.md | mantido | íntegro |
| 86 | rig: rig padrão, construir do zero, separar sprite pronto, sobreposição nas juntas | rig | Workflow passo 9 + modes/rig.md | mantido | íntegro |
| 87 | animate: storyboard, poses-chave, quadros, look nas chaves, in-betweens, timing, tags, revisão | animate | reference/modes/animate.md | mantido | íntegro; a skill `sprite-animation` usa como fonte |
| 88 | animate: contato/down/pass/up do walk | animate | modes/animate.md | mantido | íntegro |
| 89 | tileset: grade primeiro, tiles contínuos, autotile, de mockup pintado, export Tiled/Godot | tileset | reference/modes/tileset.md | mantido | íntegro; `tilesets-and-maps` aprofunda |
| 90 | review: leitura fria, checagens mecânicas, `validate expect` (layerFrames, mustNotOverlap) | review | Workflow passo 11 + modes/review.md | mantido | íntegro |
| 91 | review: olhar (checklist), olhar de perto, animação, relatório | review | modes/review.md | mantido | íntegro |
| 92 | review: "por que parece estranho" | review | modes/review.md | mantido | íntegro |
| 93 | fix: entender antes de mudar, nunca supor nomes de camada (caminho de grupo) | fix | § The fix loop | mantido | já ideal |
| 94 | fix: anunciar a mudança, escopo por seleção/camada | fix | § The fix loop | mantido | já ideal |
| 95 | fix: interpretar pedidos vagos (tabela) | fix | modes/fix.md | mantido | íntegro |
| 96 | fix: o que não fazer | fix | § Anti-patterns | fundido | lista única |
| 97 | export: perguntar o consumidor, antes de exportar, salvar o fonte, relatar | export | reference/modes/export.md | mantido | íntegro; `sprite-export-and-upscale` aprofunda |
| 98 | submit: precondições, metadados, modo benchmark, export, generation.yaml, validar no clone, PR, falhas | submit | reference/modes/submit.md | generalizado | rotulado como opcional, específico da galeria upstream |
| 99 | skills/README: um diretório, três consumidores; regras referenciadas por nome | aseprite-ai-artist | § Tooling (nota de vocabulário) | generalizado | mapeamento de nomes explícito |
| 100 | agente animation-director: procedimento, conteúdo do plano, templates de ciclo, saída | agents | agents/animation-director.md | mantido | prefixo MCP neutro |
| 101 | agente palette-smith: escolha, rampas, limpeza, saída | agents | agents/palette-smith.md | mantido | prefixo MCP neutro |
| 102 | agente pixel-critic: leitura fria antes do brief, 10 falhas em ordem, saída pontuada | agents | agents/pixel-critic.md | mantido | prefixo MCP neutro |
| 103 | agente pixel-critic: modo comparação (A/B cego) | agents | agents/pixel-critic.md + § The fix loop | mantido | já ideal |
| 104 | agente rig-builder: procedimento, rig padrão, separar arte, saída | agents | agents/rig-builder.md | mantido | prefixo MCP neutro |
| 105 | templates/AGENTS.section.md (preflight, sprite_info, lote, look, paleta, validate) | aseprite-ai-artist | templates/AGENTS.section.md | mantido | citado em § Specialists |
| 106 | hook SessionStart: status do bridge (porta 9932, headless sem bridge, doctor) | hooks/session-status.mjs + shared.mjs | Workflow passo 1 | generalizado | vira passo do fluxo; vale para quem não tem hooks |
| 107 | hook PostToolUse look-nudge (uma vez por sessão) | hooks/look-nudge.mjs | § Specialists (hook opcional) + passo 10 | generalizado | texto do lembrete preservado; regra no fluxo |
| 108 | shared.mjs: carregador de comandos para omp/OpenCode | hooks/shared.mjs | reference/aseprite-ai-artist-install.md | mantido | parte do programa upstream (instalação documentada) |
| 109 | scripts/rule-templates.ts: parse de blocos grid, problemas (linha irregular, glifo ausente, glifo não usado), render PNG com xadrez | aseprite-ai-artist | scripts/pixel_grid.py (`check`, `render`) | melhorado | Python stdlib, + `write`, `read`, `palette`, teste de todos os templates |
| 110 | scripts/fetch-lospec-palettes.ts | aseprite-ai-artist | reference/palette-presets.md (procedência e atualização) | mantido | o resultado (palettes.json) vem copiado; atualizar segue o upstream |
| 111 | knowledge/palettes.json (2006 presets com autor e fonte) | aseprite-ai-artist | assets/palettes.json | mantido | consultável por `pixel_grid.py palette` (chave, nome, tag, trecho) |
| 112 | knowledge/fonts/pixel5x7.json | aseprite-ai-artist | assets/fonts/pixel5x7.json | mantido | íntegro |
| 113 | docs/TOOLS.md (18 ferramentas, ops, grid, fonte, run_lua, recursos) | aseprite-ai-artist | reference/aseprite-ai-artist-tools.md | mantido | links de ADR fixados no commit |
| 114 | docs/INSTALL.md (por agente, Steam, Windows, headless) | aseprite-ai-artist | reference/aseprite-ai-artist-install.md | mantido | íntegro |
| 115 | docs/PALETTES.md | aseprite-ai-artist | reference/palette-presets.md | mantido | íntegro |
| 116 | docs/RESEARCH.md (servidores Aseprite MCP existentes e o que foi aproveitado) | aseprite-ai-artist | reference/aseprite-mcp-landscape.md | mantido | ajuda a escolher servidor |
| 117 | extension/ai-artist.lua (4291 linhas), src/ (servidor MCP + bridge TS), headless/runner.lua, bin/, omp/, opencode/, examples/mcp-configs | aseprite-ai-artist | § Tooling + install.md | mantido | programa externo grande: usado via `npx @pebbly/aseprite-ai-artist`, não copiado; sem ele a skill funciona por `pixel_grid.py` |
| 118 | apps/web, gallery/, tests/, CHANGELOG, AGENTS.md (desenvolvimento do upstream) | aseprite-ai-artist | — (links em install.md/landscape) | generalizado | infraestrutura do projeto, não comportamento da skill; galeria acessível pelo modo submit |
| 119 | rules/README: bandas 0x–9x, consumido por Claude/MCP/ferramentas | rules | reference/rules/README.md | mantido | link de ADR fixado |
| 120 | 00: o loop inspecionar → decidir → desenhar em lote → olhar → corrigir → validar | rules 00 | reference/rules/00 + Workflow | mantido | é o esqueleto do fluxo |
| 121 | 00: resolução é orçamento (tabela 8/16/32/48+) | rules 00 | rules/00 + § Canvas quick table | mantido | resumo no SKILL.md |
| 122 | 00: restrições antes de esperteza (tamanho, paleta, luz, outline, vista) | rules 00 | rules/00 + passo 3 | mantido | íntegro |
| 123 | 00: o que denuncia arte gerada | rules 00 | rules/00 + § Anti-patterns | mantido | íntegro |
| 124 | 00: nunca mudar o que não foi pedido | rules 00 | rules/00 + § Anti-patterns | mantido | íntegro |
| 125 | 01: paleta primeiro, tamanho, rampas não gradientes, trava de paleta, contraste | rules 01 | reference/rules/01-palette-and-color.md | mantido | íntegro |
| 126 | 02: uma direção de luz, hue shift sempre, ordem do trabalho, dithering, AA | rules 02 | reference/rules/02-shading-and-light.md | mantido | íntegro |
| 127 | 03: teste de silhueta, proporções, vista 3/4, conjuntos de direção, volume consistente | rules 03 | reference/rules/03-silhouette-and-form.md | mantido | íntegro |
| 128 | 04: um estilo de outline, linhas limpas, doubles e cantos, banding | rules 04 | reference/rules/04-outlines-and-edges.md | mantido | íntegro |
| 129 | 05: timing é a atuação, poses-chave, princípios a 16 px, método, checagens entre quadros, ferramentas | rules 05 | reference/rules/05-animation.md | mantido | íntegro |
| 130 | 06: separar antes de animar, rig padrão, grupos, cels, hábitos não destrutivos | rules 06 | reference/rules/06-layers-and-rigging.md | mantido | íntegro |
| 131 | 07: checagem mecânica (validate) | rules 07 | reference/rules/07-review-checklist.md + § Tooling (equivalente pixel_audit) | mantido | equivalente sem MCP |
| 132 | 07: por olho — preview, ascii, filmstrip | rules 07 | rules/07 | mantido | íntegro |
| 133 | 07: antes de entregar e como relatar | rules 07 | rules/07 + passo 12 | mantido | íntegro |
| 134 | 10: linhas e curvas — regras, por tamanho, templates, procedimento, erros, revisão, fontes | rules 10 | reference/rules/10-lines-and-curves.md | mantido | templates validados por teste |
| 134.1 | 10 § Rules | rules 10 § Rules | reference/rules/10-lines-and-curves.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 134.2 | 10 § By size | rules 10 § By size | reference/rules/10-lines-and-curves.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 134.3 | 10 § Templates | rules 10 § Templates | reference/rules/10-lines-and-curves.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 134.4 | 10 § Procedure | rules 10 § Procedure | reference/rules/10-lines-and-curves.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 134.5 | 10 § Mistakes | rules 10 § Mistakes | reference/rules/10-lines-and-curves.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 134.6 | 10 § Review | rules 10 § Review | reference/rules/10-lines-and-curves.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 134.7 | 10 § Sources | rules 10 § Sources | reference/rules/10-lines-and-curves.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 135 | 11: clusters e ruído (mesma estrutura) | rules 11 | reference/rules/11-clusters-and-noise.md | mantido | idem |
| 135.1 | 11 § Rules | rules 11 § Rules | reference/rules/11-clusters-and-noise.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 135.2 | 11 § By size | rules 11 § By size | reference/rules/11-clusters-and-noise.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 135.3 | 11 § Templates | rules 11 § Templates | reference/rules/11-clusters-and-noise.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 135.4 | 11 § Procedure | rules 11 § Procedure | reference/rules/11-clusters-and-noise.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 135.5 | 11 § Mistakes | rules 11 § Mistakes | reference/rules/11-clusters-and-noise.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 135.6 | 11 § Review | rules 11 § Review | reference/rules/11-clusters-and-noise.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 135.7 | 11 § Sources | rules 11 § Sources | reference/rules/11-clusters-and-noise.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 136 | 12: anti-aliasing (mesma estrutura) | rules 12 | reference/rules/12-anti-aliasing.md | mantido | teoria-base em `pixel-art-fundamentals` |
| 136.1 | 12 § Rules | rules 12 § Rules | reference/rules/12-anti-aliasing.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 136.2 | 12 § By size | rules 12 § By size | reference/rules/12-anti-aliasing.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 136.3 | 12 § Templates | rules 12 § Templates | reference/rules/12-anti-aliasing.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 136.4 | 12 § Procedure | rules 12 § Procedure | reference/rules/12-anti-aliasing.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 136.5 | 12 § Mistakes | rules 12 § Mistakes | reference/rules/12-anti-aliasing.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 136.6 | 12 § Review | rules 12 § Review | reference/rules/12-anti-aliasing.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 136.7 | 12 § Sources | rules 12 § Sources | reference/rules/12-anti-aliasing.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 137 | 13: dithering e textura | rules 13 | reference/rules/13-dithering-and-texture.md | mantido | idem |
| 137.1 | 13 § Rules | rules 13 § Rules | reference/rules/13-dithering-and-texture.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 137.2 | 13 § By size | rules 13 § By size | reference/rules/13-dithering-and-texture.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 137.3 | 13 § Templates | rules 13 § Templates | reference/rules/13-dithering-and-texture.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 137.4 | 13 § Procedure | rules 13 § Procedure | reference/rules/13-dithering-and-texture.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 137.5 | 13 § Mistakes | rules 13 § Mistakes | reference/rules/13-dithering-and-texture.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 137.6 | 13 § Review | rules 13 § Review | reference/rules/13-dithering-and-texture.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 137.7 | 13 § Sources | rules 13 § Sources | reference/rules/13-dithering-and-texture.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 138 | 14: legibilidade e escala | rules 14 | reference/rules/14-readability-and-scale.md | mantido | idem |
| 138.1 | 14 § Rules | rules 14 § Rules | reference/rules/14-readability-and-scale.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 138.2 | 14 § By size | rules 14 § By size | reference/rules/14-readability-and-scale.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 138.3 | 14 § Templates | rules 14 § Templates | reference/rules/14-readability-and-scale.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 138.4 | 14 § Procedure | rules 14 § Procedure | reference/rules/14-readability-and-scale.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 138.5 | 14 § Mistakes | rules 14 § Mistakes | reference/rules/14-readability-and-scale.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 138.6 | 14 § Review | rules 14 § Review | reference/rules/14-readability-and-scale.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 138.7 | 14 § Sources | rules 14 § Sources | reference/rules/14-readability-and-scale.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 139 | 20: cor para pixel art + receitas de rampa HSV → hex | rules 20 | reference/rules/20-color-for-pixel-art.md | mantido | íntegro; títulos de jogos comerciais viraram descrições genéricas |
| 139.1 | 20 § Rules | rules 20 § Rules | reference/rules/20-color-for-pixel-art.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 139.2 | 20 § Ramp recipes (HSV → hex) | rules 20 § Ramp recipes (HSV → hex) | reference/rules/20-color-for-pixel-art.md § Ramp recipes (HSV → hex) | mantido | cópia íntegra conferida por diff no 9def814 |
| 139.3 | 20 § By size | rules 20 § By size | reference/rules/20-color-for-pixel-art.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 139.4 | 20 § Templates | rules 20 § Templates | reference/rules/20-color-for-pixel-art.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 139.5 | 20 § Procedure | rules 20 § Procedure | reference/rules/20-color-for-pixel-art.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 139.6 | 20 § Mistakes | rules 20 § Mistakes | reference/rules/20-color-for-pixel-art.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 139.7 | 20 § Review | rules 20 § Review | reference/rules/20-color-for-pixel-art.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 139.8 | 20 § Sources | rules 20 § Sources | reference/rules/20-color-for-pixel-art.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 140 | 21: paletas limitadas — limites de plataforma, paletas em hex na ordem publicada | rules 21 | reference/rules/21-limited-and-platform-palettes.md | mantido | íntegro; títulos de jogos comerciais viraram descrições genéricas |
| 140.1 | 21 § Rules | rules 21 § Rules | reference/rules/21-limited-and-platform-palettes.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 140.2 | 21 § Platform limits | rules 21 § Platform limits | reference/rules/21-limited-and-platform-palettes.md § Platform limits | mantido | cópia íntegra conferida por diff no 9def814 |
| 140.3 | 21 § By size | rules 21 § By size | reference/rules/21-limited-and-platform-palettes.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 140.4 | 21 § Palettes (hex, published order) | rules 21 § Palettes (hex, published order) | reference/rules/21-limited-and-platform-palettes.md § Palettes (hex, published order) | mantido | cópia íntegra conferida por diff no 9def814 |
| 140.5 | 21 § Templates | rules 21 § Templates | reference/rules/21-limited-and-platform-palettes.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 140.6 | 21 § Procedure | rules 21 § Procedure | reference/rules/21-limited-and-platform-palettes.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 140.7 | 21 § Mistakes | rules 21 § Mistakes | reference/rules/21-limited-and-platform-palettes.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 140.8 | 21 § Review | rules 21 § Review | reference/rules/21-limited-and-platform-palettes.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 140.9 | 21 § Sources | rules 21 § Sources | reference/rules/21-limited-and-platform-palettes.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 141 | 22: materiais duros + receitas escuro → claro | rules 22 | reference/rules/22-materials-hard.md | mantido | íntegro |
| 141.1 | 22 § Rules | rules 22 § Rules | reference/rules/22-materials-hard.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 141.2 | 22 § Material recipes (dark → light) | rules 22 § Material recipes (dark → light) | reference/rules/22-materials-hard.md § Material recipes (dark → light) | mantido | cópia íntegra conferida por diff no 9def814 |
| 141.3 | 22 § By size | rules 22 § By size | reference/rules/22-materials-hard.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 141.4 | 22 § Templates | rules 22 § Templates | reference/rules/22-materials-hard.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 141.5 | 22 § Procedure | rules 22 § Procedure | reference/rules/22-materials-hard.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 141.6 | 22 § Mistakes | rules 22 § Mistakes | reference/rules/22-materials-hard.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 141.7 | 22 § Review | rules 22 § Review | reference/rules/22-materials-hard.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 141.8 | 22 § Sources | rules 22 § Sources | reference/rules/22-materials-hard.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 142 | 23: materiais macios + receitas | rules 23 | reference/rules/23-materials-soft.md | mantido | íntegro |
| 142.1 | 23 § Rules | rules 23 § Rules | reference/rules/23-materials-soft.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 142.2 | 23 § Material recipes (dark → light) | rules 23 § Material recipes (dark → light) | reference/rules/23-materials-soft.md § Material recipes (dark → light) | mantido | cópia íntegra conferida por diff no 9def814 |
| 142.3 | 23 § By size | rules 23 § By size | reference/rules/23-materials-soft.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 142.4 | 23 § Templates | rules 23 § Templates | reference/rules/23-materials-soft.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 142.5 | 23 § Procedure | rules 23 § Procedure | reference/rules/23-materials-soft.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 142.6 | 23 § Mistakes | rules 23 § Mistakes | reference/rules/23-materials-soft.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 142.7 | 23 § Review | rules 23 § Review | reference/rules/23-materials-soft.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 142.8 | 23 § Sources | rules 23 § Sources | reference/rules/23-materials-soft.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 143 | 24: cenários de iluminação (tabela) | rules 24 | reference/rules/24-lighting-scenarios.md | mantido | íntegro |
| 143.1 | 24 § Rules | rules 24 § Rules | reference/rules/24-lighting-scenarios.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 143.2 | 24 § Scenario table | rules 24 § Scenario table | reference/rules/24-lighting-scenarios.md § Scenario table | mantido | cópia íntegra conferida por diff no 9def814 |
| 143.3 | 24 § By size | rules 24 § By size | reference/rules/24-lighting-scenarios.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 143.4 | 24 § Templates | rules 24 § Templates | reference/rules/24-lighting-scenarios.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 143.5 | 24 § Procedure | rules 24 § Procedure | reference/rules/24-lighting-scenarios.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 143.6 | 24 § Mistakes | rules 24 § Mistakes | reference/rules/24-lighting-scenarios.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 143.7 | 24 § Review | rules 24 § Review | reference/rules/24-lighting-scenarios.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 143.8 | 24 § Sources | rules 24 § Sources | reference/rules/24-lighting-scenarios.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 144 | 30: proporções por tamanho | rules 30 | reference/rules/30-proportions-by-size.md | mantido | íntegro |
| 144.1 | 30 § Rules | rules 30 § Rules | reference/rules/30-proportions-by-size.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 144.2 | 30 § By size | rules 30 § By size | reference/rules/30-proportions-by-size.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 144.3 | 30 § Templates | rules 30 § Templates | reference/rules/30-proportions-by-size.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 144.4 | 30 § Procedure | rules 30 § Procedure | reference/rules/30-proportions-by-size.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 144.5 | 30 § Mistakes | rules 30 § Mistakes | reference/rules/30-proportions-by-size.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 144.6 | 30 § Review | rules 30 § Review | reference/rules/30-proportions-by-size.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 144.7 | 30 § Sources | rules 30 § Sources | reference/rules/30-proportions-by-size.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 145 | 31: anatomia e pose | rules 31 | reference/rules/31-anatomy-and-pose.md | mantido | íntegro |
| 145.1 | 31 § Rules | rules 31 § Rules | reference/rules/31-anatomy-and-pose.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 145.2 | 31 § By size | rules 31 § By size | reference/rules/31-anatomy-and-pose.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 145.3 | 31 § Templates | rules 31 § Templates | reference/rules/31-anatomy-and-pose.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 145.4 | 31 § Procedure | rules 31 § Procedure | reference/rules/31-anatomy-and-pose.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 145.5 | 31 § Mistakes | rules 31 § Mistakes | reference/rules/31-anatomy-and-pose.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 145.6 | 31 § Review | rules 31 § Review | reference/rules/31-anatomy-and-pose.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 145.7 | 31 § Sources | rules 31 § Sources | reference/rules/31-anatomy-and-pose.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 146 | 32: cabeças e rostos | rules 32 | reference/rules/32-heads-and-faces.md | mantido | íntegro |
| 146.1 | 32 § Rules | rules 32 § Rules | reference/rules/32-heads-and-faces.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 146.2 | 32 § By size | rules 32 § By size | reference/rules/32-heads-and-faces.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 146.3 | 32 § Templates | rules 32 § Templates | reference/rules/32-heads-and-faces.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 146.4 | 32 § Procedure | rules 32 § Procedure | reference/rules/32-heads-and-faces.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 146.5 | 32 § Mistakes | rules 32 § Mistakes | reference/rules/32-heads-and-faces.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 146.6 | 32 § Review | rules 32 § Review | reference/rules/32-heads-and-faces.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 146.7 | 32 § Sources | rules 32 § Sources | reference/rules/32-heads-and-faces.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 147 | 33: olhos e expressões + receitas de expressão | rules 33 | reference/rules/33-eyes-and-expressions.md | mantido | íntegro; títulos de jogos comerciais viraram descrições genéricas |
| 147.1 | 33 § Rules | rules 33 § Rules | reference/rules/33-eyes-and-expressions.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 147.2 | 33 § By size | rules 33 § By size | reference/rules/33-eyes-and-expressions.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 147.3 | 33 § Expression recipes | rules 33 § Expression recipes | reference/rules/33-eyes-and-expressions.md § Expression recipes | mantido | cópia íntegra conferida por diff no 9def814 |
| 147.4 | 33 § Templates | rules 33 § Templates | reference/rules/33-eyes-and-expressions.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 147.5 | 33 § Procedure | rules 33 § Procedure | reference/rules/33-eyes-and-expressions.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 147.6 | 33 § Mistakes | rules 33 § Mistakes | reference/rules/33-eyes-and-expressions.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 147.7 | 33 § Review | rules 33 § Review | reference/rules/33-eyes-and-expressions.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 147.8 | 33 § Sources | rules 33 § Sources | reference/rules/33-eyes-and-expressions.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 148 | 34: mãos e pés (templates 8/16 px etc.) | rules 34 | reference/rules/34-hands-and-feet.md | mantido | íntegro |
| 148.1 | 34 § Rules | rules 34 § Rules | reference/rules/34-hands-and-feet.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 148.2 | 34 § By size | rules 34 § By size | reference/rules/34-hands-and-feet.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 148.3 | 34 § Templates | rules 34 § Templates | reference/rules/34-hands-and-feet.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 148.4 | 34 § Procedure | rules 34 § Procedure | reference/rules/34-hands-and-feet.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 148.5 | 34 § Mistakes | rules 34 § Mistakes | reference/rules/34-hands-and-feet.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 148.6 | 34 § Review | rules 34 § Review | reference/rules/34-hands-and-feet.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 148.7 | 34 § Sources | rules 34 § Sources | reference/rules/34-hands-and-feet.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 149 | 35: cabelo e roupa | rules 35 | reference/rules/35-hair-and-clothing.md | mantido | íntegro; títulos de jogos comerciais viraram descrições genéricas |
| 149.1 | 35 § Rules | rules 35 § Rules | reference/rules/35-hair-and-clothing.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 149.2 | 35 § By size | rules 35 § By size | reference/rules/35-hair-and-clothing.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 149.3 | 35 § Templates | rules 35 § Templates | reference/rules/35-hair-and-clothing.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 149.4 | 35 § Procedure | rules 35 § Procedure | reference/rules/35-hair-and-clothing.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 149.5 | 35 § Mistakes | rules 35 § Mistakes | reference/rules/35-hair-and-clothing.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 149.6 | 35 § Review | rules 35 § Review | reference/rules/35-hair-and-clothing.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 149.7 | 35 § Sources | rules 35 § Sources | reference/rules/35-hair-and-clothing.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 150 | 36: design de personagem | rules 36 | reference/rules/36-character-design.md | mantido | íntegro |
| 150.1 | 36 § Rules | rules 36 § Rules | reference/rules/36-character-design.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 150.2 | 36 § By size | rules 36 § By size | reference/rules/36-character-design.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 150.3 | 36 § Templates | rules 36 § Templates | reference/rules/36-character-design.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 150.4 | 36 § Procedure | rules 36 § Procedure | reference/rules/36-character-design.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 150.5 | 36 § Mistakes | rules 36 § Mistakes | reference/rules/36-character-design.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 150.6 | 36 § Review | rules 36 § Review | reference/rules/36-character-design.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 150.7 | 36 § Sources | rules 36 § Sources | reference/rules/36-character-design.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 151 | 37: vistas e direções | rules 37 | reference/rules/37-views-and-directions.md | mantido | íntegro |
| 151.1 | 37 § Rules | rules 37 § Rules | reference/rules/37-views-and-directions.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 151.2 | 37 § By size | rules 37 § By size | reference/rules/37-views-and-directions.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 151.3 | 37 § Templates | rules 37 § Templates | reference/rules/37-views-and-directions.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 151.4 | 37 § Procedure | rules 37 § Procedure | reference/rules/37-views-and-directions.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 151.5 | 37 § Mistakes | rules 37 § Mistakes | reference/rules/37-views-and-directions.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 151.6 | 37 § Review | rules 37 § Review | reference/rules/37-views-and-directions.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 151.7 | 37 § Sources | rules 37 § Sources | reference/rules/37-views-and-directions.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 152 | 38: retratos | rules 38 | reference/rules/38-portraits.md | mantido | íntegro; títulos de jogos comerciais viraram descrições genéricas |
| 152.1 | 38 § Rules | rules 38 § Rules | reference/rules/38-portraits.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 152.2 | 38 § By size | rules 38 § By size | reference/rules/38-portraits.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 152.3 | 38 § Templates | rules 38 § Templates | reference/rules/38-portraits.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 152.4 | 38 § Procedure | rules 38 § Procedure | reference/rules/38-portraits.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 152.5 | 38 § Mistakes | rules 38 § Mistakes | reference/rules/38-portraits.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 152.6 | 38 § Review | rules 38 § Review | reference/rules/38-portraits.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 152.7 | 38 § Sources | rules 38 § Sources | reference/rules/38-portraits.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 153 | 40: timing e espaçamento | rules 40 | reference/rules/40-timing-and-spacing.md | mantido | íntegro; títulos de jogos comerciais viraram descrições genéricas |
| 153.1 | 40 § Rules | rules 40 § Rules | reference/rules/40-timing-and-spacing.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 153.2 | 40 § By size | rules 40 § By size | reference/rules/40-timing-and-spacing.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 153.3 | 40 § Templates | rules 40 § Templates | reference/rules/40-timing-and-spacing.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 153.4 | 40 § Procedure | rules 40 § Procedure | reference/rules/40-timing-and-spacing.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 153.5 | 40 § Mistakes | rules 40 § Mistakes | reference/rules/40-timing-and-spacing.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 153.6 | 40 § Review | rules 40 § Review | reference/rules/40-timing-and-spacing.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 153.7 | 40 § Sources | rules 40 § Sources | reference/rules/40-timing-and-spacing.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 154 | 41: idle e respiração | rules 41 | reference/rules/41-idle-and-breathing.md | mantido | íntegro; títulos de jogos comerciais viraram descrições genéricas |
| 154.1 | 41 § Rules | rules 41 § Rules | reference/rules/41-idle-and-breathing.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 154.2 | 41 § By size | rules 41 § By size | reference/rules/41-idle-and-breathing.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 154.3 | 41 § Templates | rules 41 § Templates | reference/rules/41-idle-and-breathing.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 154.4 | 41 § Procedure | rules 41 § Procedure | reference/rules/41-idle-and-breathing.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 154.5 | 41 § Mistakes | rules 41 § Mistakes | reference/rules/41-idle-and-breathing.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 154.6 | 41 § Review | rules 41 § Review | reference/rules/41-idle-and-breathing.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 154.7 | 41 § Sources | rules 41 § Sources | reference/rules/41-idle-and-breathing.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 155 | 42: andar e correr | rules 42 | reference/rules/42-walk-and-run.md | mantido | íntegro; títulos de jogos comerciais viraram descrições genéricas |
| 155.1 | 42 § Rules | rules 42 § Rules | reference/rules/42-walk-and-run.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 155.2 | 42 § By size | rules 42 § By size | reference/rules/42-walk-and-run.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 155.3 | 42 § Templates | rules 42 § Templates | reference/rules/42-walk-and-run.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 155.4 | 42 § Procedure | rules 42 § Procedure | reference/rules/42-walk-and-run.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 155.5 | 42 § Mistakes | rules 42 § Mistakes | reference/rules/42-walk-and-run.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 155.6 | 42 § Review | rules 42 § Review | reference/rules/42-walk-and-run.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 155.7 | 42 § Sources | rules 42 § Sources | reference/rules/42-walk-and-run.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 156 | 43: pulo, queda, aterrissagem | rules 43 | reference/rules/43-jump-fall-land.md | mantido | íntegro; títulos de jogos comerciais viraram descrições genéricas |
| 156.1 | 43 § Rules | rules 43 § Rules | reference/rules/43-jump-fall-land.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 156.2 | 43 § By size | rules 43 § By size | reference/rules/43-jump-fall-land.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 156.3 | 43 § Templates | rules 43 § Templates | reference/rules/43-jump-fall-land.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 156.4 | 43 § Procedure | rules 43 § Procedure | reference/rules/43-jump-fall-land.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 156.5 | 43 § Mistakes | rules 43 § Mistakes | reference/rules/43-jump-fall-land.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 156.6 | 43 § Review | rules 43 § Review | reference/rules/43-jump-fall-land.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 156.7 | 43 § Sources | rules 43 § Sources | reference/rules/43-jump-fall-land.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 157 | 44: ataques e impactos + tabelas de timing | rules 44 | reference/rules/44-attacks-and-impacts.md | mantido | íntegro; títulos de jogos comerciais viraram descrições genéricas |
| 157.1 | 44 § Rules | rules 44 § Rules | reference/rules/44-attacks-and-impacts.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 157.2 | 44 § By size | rules 44 § By size | reference/rules/44-attacks-and-impacts.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 157.3 | 44 § Timing tables | rules 44 § Timing tables | reference/rules/44-attacks-and-impacts.md § Timing tables | mantido | cópia íntegra conferida por diff no 9def814 |
| 157.4 | 44 § Templates | rules 44 § Templates | reference/rules/44-attacks-and-impacts.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 157.5 | 44 § Procedure | rules 44 § Procedure | reference/rules/44-attacks-and-impacts.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 157.6 | 44 § Mistakes | rules 44 § Mistakes | reference/rules/44-attacks-and-impacts.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 157.7 | 44 § Review | rules 44 § Review | reference/rules/44-attacks-and-impacts.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 157.8 | 44 § Sources | rules 44 § Sources | reference/rules/44-attacks-and-impacts.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 158 | 45: movimento secundário + tabelas de atraso e amplitude (figura de 30 px) | rules 45 | reference/rules/45-secondary-motion.md | mantido | íntegro; títulos de jogos comerciais viraram descrições genéricas |
| 158.1 | 45 § Rules | rules 45 § Rules | reference/rules/45-secondary-motion.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 158.2 | 45 § By size | rules 45 § By size | reference/rules/45-secondary-motion.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 158.3 | 45 § Lag and amplitude tables (30 px figure) | rules 45 § Lag and amplitude tables (30 px figure) | reference/rules/45-secondary-motion.md § Lag and amplitude tables (30 px figure) | mantido | cópia íntegra conferida por diff no 9def814 |
| 158.4 | 45 § Templates | rules 45 § Templates | reference/rules/45-secondary-motion.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 158.5 | 45 § Procedure | rules 45 § Procedure | reference/rules/45-secondary-motion.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 158.6 | 45 § Mistakes | rules 45 § Mistakes | reference/rules/45-secondary-motion.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 158.7 | 45 § Review | rules 45 § Review | reference/rules/45-secondary-motion.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 158.8 | 45 § Sources | rules 45 § Sources | reference/rules/45-secondary-motion.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 159 | 46: animação subpixel | rules 46 | reference/rules/46-subpixel-animation.md | mantido | íntegro; títulos de jogos comerciais viraram descrições genéricas |
| 159.1 | 46 § Rules | rules 46 § Rules | reference/rules/46-subpixel-animation.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 159.2 | 46 § By size | rules 46 § By size | reference/rules/46-subpixel-animation.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 159.3 | 46 § Templates | rules 46 § Templates | reference/rules/46-subpixel-animation.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 159.4 | 46 § Procedure | rules 46 § Procedure | reference/rules/46-subpixel-animation.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 159.5 | 46 § Mistakes | rules 46 § Mistakes | reference/rules/46-subpixel-animation.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 159.6 | 46 § Review | rules 46 § Review | reference/rules/46-subpixel-animation.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 159.7 | 46 § Sources | rules 46 § Sources | reference/rules/46-subpixel-animation.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 160 | 47: animação top-down | rules 47 | reference/rules/47-top-down-animation.md | mantido | íntegro; títulos de jogos comerciais viraram descrições genéricas |
| 160.1 | 47 § Rules | rules 47 § Rules | reference/rules/47-top-down-animation.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 160.2 | 47 § By size | rules 47 § By size | reference/rules/47-top-down-animation.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 160.3 | 47 § Templates | rules 47 § Templates | reference/rules/47-top-down-animation.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 160.4 | 47 § Procedure | rules 47 § Procedure | reference/rules/47-top-down-animation.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 160.5 | 47 § Mistakes | rules 47 § Mistakes | reference/rules/47-top-down-animation.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 160.6 | 47 § Review | rules 47 § Review | reference/rules/47-top-down-animation.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 160.7 | 47 § Sources | rules 47 § Sources | reference/rules/47-top-down-animation.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 161 | 50: quadrúpedes + proporções | rules 50 | reference/rules/50-quadrupeds.md | mantido | íntegro |
| 161.1 | 50 § Rules | rules 50 § Rules | reference/rules/50-quadrupeds.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 161.2 | 50 § Proportions | rules 50 § Proportions | reference/rules/50-quadrupeds.md § Proportions | mantido | cópia íntegra conferida por diff no 9def814 |
| 161.3 | 50 § By size | rules 50 § By size | reference/rules/50-quadrupeds.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 161.4 | 50 § Templates | rules 50 § Templates | reference/rules/50-quadrupeds.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 161.5 | 50 § Procedure | rules 50 § Procedure | reference/rules/50-quadrupeds.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 161.6 | 50 § Mistakes | rules 50 § Mistakes | reference/rules/50-quadrupeds.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 161.7 | 50 § Review | rules 50 § Review | reference/rules/50-quadrupeds.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 161.8 | 50 § Sources | rules 50 § Sources | reference/rules/50-quadrupeds.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 162 | 51: andaduras + gráficos de pisada + timing | rules 51 | reference/rules/51-animal-gaits.md | mantido | íntegro |
| 162.1 | 51 § Rules | rules 51 § Rules | reference/rules/51-animal-gaits.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 162.2 | 51 § Footfall charts | rules 51 § Footfall charts | reference/rules/51-animal-gaits.md § Footfall charts | mantido | cópia íntegra conferida por diff no 9def814 |
| 162.3 | 51 § By size | rules 51 § By size | reference/rules/51-animal-gaits.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 162.4 | 51 § Timing | rules 51 § Timing | reference/rules/51-animal-gaits.md § Timing | mantido | cópia íntegra conferida por diff no 9def814 |
| 162.5 | 51 § Templates | rules 51 § Templates | reference/rules/51-animal-gaits.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 162.6 | 51 § Procedure | rules 51 § Procedure | reference/rules/51-animal-gaits.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 162.7 | 51 § Mistakes | rules 51 § Mistakes | reference/rules/51-animal-gaits.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 162.8 | 51 § Review | rules 51 § Review | reference/rules/51-animal-gaits.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 162.9 | 51 § Sources | rules 51 § Sources | reference/rules/51-animal-gaits.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 163 | 52: aves e voo + timing | rules 52 | reference/rules/52-birds-and-flight.md | mantido | íntegro |
| 163.1 | 52 § Rules | rules 52 § Rules | reference/rules/52-birds-and-flight.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 163.2 | 52 § By size | rules 52 § By size | reference/rules/52-birds-and-flight.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 163.3 | 52 § Timing | rules 52 § Timing | reference/rules/52-birds-and-flight.md § Timing | mantido | cópia íntegra conferida por diff no 9def814 |
| 163.4 | 52 § Templates | rules 52 § Templates | reference/rules/52-birds-and-flight.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 163.5 | 52 § Procedure | rules 52 § Procedure | reference/rules/52-birds-and-flight.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 163.6 | 52 § Mistakes | rules 52 § Mistakes | reference/rules/52-birds-and-flight.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 163.7 | 52 § Review | rules 52 § Review | reference/rules/52-birds-and-flight.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 163.8 | 52 § Sources | rules 52 § Sources | reference/rules/52-birds-and-flight.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 164 | 53: criaturas pequenas | rules 53 | reference/rules/53-small-creatures.md | mantido | íntegro |
| 164.1 | 53 § Rules | rules 53 § Rules | reference/rules/53-small-creatures.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 164.2 | 53 § By size | rules 53 § By size | reference/rules/53-small-creatures.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 164.3 | 53 § Templates | rules 53 § Templates | reference/rules/53-small-creatures.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 164.4 | 53 § Procedure | rules 53 § Procedure | reference/rules/53-small-creatures.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 164.5 | 53 § Mistakes | rules 53 § Mistakes | reference/rules/53-small-creatures.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 164.6 | 53 § Review | rules 53 § Review | reference/rules/53-small-creatures.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 164.7 | 53 § Sources | rules 53 § Sources | reference/rules/53-small-creatures.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 165 | 54: design de monstro | rules 54 | reference/rules/54-monster-design.md | mantido | íntegro |
| 165.1 | 54 § Rules | rules 54 § Rules | reference/rules/54-monster-design.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 165.2 | 54 § By size | rules 54 § By size | reference/rules/54-monster-design.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 165.3 | 54 § Templates | rules 54 § Templates | reference/rules/54-monster-design.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 165.4 | 54 § Procedure | rules 54 § Procedure | reference/rules/54-monster-design.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 165.5 | 54 § Mistakes | rules 54 § Mistakes | reference/rules/54-monster-design.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 165.6 | 54 § Review | rules 54 § Review | reference/rules/54-monster-design.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 165.7 | 54 § Sources | rules 54 § Sources | reference/rules/54-monster-design.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 166 | 60: céus e atmosfera | rules 60 | reference/rules/60-skies-and-atmosphere.md | mantido | íntegro |
| 166.1 | 60 § Rules | rules 60 § Rules | reference/rules/60-skies-and-atmosphere.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 166.2 | 60 § By size | rules 60 § By size | reference/rules/60-skies-and-atmosphere.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 166.3 | 60 § Templates | rules 60 § Templates | reference/rules/60-skies-and-atmosphere.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 166.4 | 60 § Procedure | rules 60 § Procedure | reference/rules/60-skies-and-atmosphere.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 166.5 | 60 § Mistakes | rules 60 § Mistakes | reference/rules/60-skies-and-atmosphere.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 166.6 | 60 § Review | rules 60 § Review | reference/rules/60-skies-and-atmosphere.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 166.7 | 60 § Sources | rules 60 § Sources | reference/rules/60-skies-and-atmosphere.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 167 | 61: paisagens e terreno | rules 61 | reference/rules/61-landscapes-and-terrain.md | mantido | íntegro |
| 167.1 | 61 § Rules | rules 61 § Rules | reference/rules/61-landscapes-and-terrain.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 167.2 | 61 § By size | rules 61 § By size | reference/rules/61-landscapes-and-terrain.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 167.3 | 61 § Templates | rules 61 § Templates | reference/rules/61-landscapes-and-terrain.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 167.4 | 61 § Procedure | rules 61 § Procedure | reference/rules/61-landscapes-and-terrain.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 167.5 | 61 § Mistakes | rules 61 § Mistakes | reference/rules/61-landscapes-and-terrain.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 167.6 | 61 § Review | rules 61 § Review | reference/rules/61-landscapes-and-terrain.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 167.7 | 61 § Sources | rules 61 § Sources | reference/rules/61-landscapes-and-terrain.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 168 | 62: fundos com parallax | rules 62 | reference/rules/62-parallax-backgrounds.md | mantido | íntegro; títulos de jogos comerciais viraram descrições genéricas |
| 168.1 | 62 § Rules | rules 62 § Rules | reference/rules/62-parallax-backgrounds.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 168.2 | 62 § By size | rules 62 § By size | reference/rules/62-parallax-backgrounds.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 168.3 | 62 § Templates | rules 62 § Templates | reference/rules/62-parallax-backgrounds.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 168.4 | 62 § Procedure | rules 62 § Procedure | reference/rules/62-parallax-backgrounds.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 168.5 | 62 § Mistakes | rules 62 § Mistakes | reference/rules/62-parallax-backgrounds.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 168.6 | 62 § Review | rules 62 § Review | reference/rules/62-parallax-backgrounds.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 168.7 | 62 § Sources | rules 62 § Sources | reference/rules/62-parallax-backgrounds.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 169 | 63: árvores e folhagem | rules 63 | reference/rules/63-trees-and-foliage.md | mantido | íntegro |
| 169.1 | 63 § Rules | rules 63 § Rules | reference/rules/63-trees-and-foliage.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 169.2 | 63 § By size | rules 63 § By size | reference/rules/63-trees-and-foliage.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 169.3 | 63 § Templates | rules 63 § Templates | reference/rules/63-trees-and-foliage.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 169.4 | 63 § Procedure | rules 63 § Procedure | reference/rules/63-trees-and-foliage.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 169.5 | 63 § Mistakes | rules 63 § Mistakes | reference/rules/63-trees-and-foliage.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 169.6 | 63 § Review | rules 63 § Review | reference/rules/63-trees-and-foliage.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 169.7 | 63 § Sources | rules 63 § Sources | reference/rules/63-trees-and-foliage.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 170 | 64: água | rules 64 | reference/rules/64-water.md | mantido | íntegro |
| 170.1 | 64 § Rules | rules 64 § Rules | reference/rules/64-water.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 170.2 | 64 § By size | rules 64 § By size | reference/rules/64-water.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 170.3 | 64 § Templates | rules 64 § Templates | reference/rules/64-water.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 170.4 | 64 § Procedure | rules 64 § Procedure | reference/rules/64-water.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 170.5 | 64 § Mistakes | rules 64 § Mistakes | reference/rules/64-water.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 170.6 | 64 § Review | rules 64 § Review | reference/rules/64-water.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 170.7 | 64 § Sources | rules 64 § Sources | reference/rules/64-water.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 171 | 65: chão, pedras, grama | rules 65 | reference/rules/65-ground-rocks-grass.md | mantido | íntegro |
| 171.1 | 65 § Rules | rules 65 § Rules | reference/rules/65-ground-rocks-grass.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 171.2 | 65 § By size | rules 65 § By size | reference/rules/65-ground-rocks-grass.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 171.3 | 65 § Templates | rules 65 § Templates | reference/rules/65-ground-rocks-grass.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 171.4 | 65 § Procedure | rules 65 § Procedure | reference/rules/65-ground-rocks-grass.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 171.5 | 65 § Mistakes | rules 65 § Mistakes | reference/rules/65-ground-rocks-grass.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 171.6 | 65 § Review | rules 65 § Review | reference/rules/65-ground-rocks-grass.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 171.7 | 65 § Sources | rules 65 § Sources | reference/rules/65-ground-rocks-grass.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 172 | 66: tiles e autotiling | rules 66 | reference/rules/66-tiles-and-autotiling.md | mantido | íntegro |
| 172.1 | 66 § Rules | rules 66 § Rules | reference/rules/66-tiles-and-autotiling.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 172.2 | 66 § By size | rules 66 § By size | reference/rules/66-tiles-and-autotiling.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 172.3 | 66 § Templates | rules 66 § Templates | reference/rules/66-tiles-and-autotiling.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 172.4 | 66 § Procedure | rules 66 § Procedure | reference/rules/66-tiles-and-autotiling.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 172.5 | 66 § Mistakes | rules 66 § Mistakes | reference/rules/66-tiles-and-autotiling.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 172.6 | 66 § Review | rules 66 § Review | reference/rules/66-tiles-and-autotiling.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 172.7 | 66 § Sources | rules 66 § Sources | reference/rules/66-tiles-and-autotiling.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 173 | 67: arquitetura e interiores | rules 67 | reference/rules/67-architecture-and-interiors.md | mantido | íntegro |
| 173.1 | 67 § Rules | rules 67 § Rules | reference/rules/67-architecture-and-interiors.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 173.2 | 67 § By size | rules 67 § By size | reference/rules/67-architecture-and-interiors.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 173.3 | 67 § Templates | rules 67 § Templates | reference/rules/67-architecture-and-interiors.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 173.4 | 67 § Procedure | rules 67 § Procedure | reference/rules/67-architecture-and-interiors.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 173.5 | 67 § Mistakes | rules 67 § Mistakes | reference/rules/67-architecture-and-interiors.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 173.6 | 67 § Review | rules 67 § Review | reference/rules/67-architecture-and-interiors.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 173.7 | 67 § Sources | rules 67 § Sources | reference/rules/67-architecture-and-interiors.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 174 | 70: perspectiva | rules 70 | reference/rules/70-perspective.md | mantido | íntegro |
| 174.1 | 70 § Rules | rules 70 § Rules | reference/rules/70-perspective.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 174.2 | 70 § By size | rules 70 § By size | reference/rules/70-perspective.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 174.3 | 70 § Templates | rules 70 § Templates | reference/rules/70-perspective.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 174.4 | 70 § Procedure | rules 70 § Procedure | reference/rules/70-perspective.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 174.5 | 70 § Mistakes | rules 70 § Mistakes | reference/rules/70-perspective.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 174.6 | 70 § Review | rules 70 § Review | reference/rules/70-perspective.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 174.7 | 70 § Sources | rules 70 § Sources | reference/rules/70-perspective.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 175 | 71: isométrico | rules 71 | reference/rules/71-isometric.md | mantido | íntegro |
| 175.1 | 71 § Rules | rules 71 § Rules | reference/rules/71-isometric.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 175.2 | 71 § By size | rules 71 § By size | reference/rules/71-isometric.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 175.3 | 71 § Templates | rules 71 § Templates | reference/rules/71-isometric.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 175.4 | 71 § Procedure | rules 71 § Procedure | reference/rules/71-isometric.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 175.5 | 71 § Mistakes | rules 71 § Mistakes | reference/rules/71-isometric.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 175.6 | 71 § Review | rules 71 § Review | reference/rules/71-isometric.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 175.7 | 71 § Sources | rules 71 § Sources | reference/rules/71-isometric.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 176 | 72: formas 3D | rules 72 | reference/rules/72-3d-forms.md | mantido | íntegro |
| 176.1 | 72 § Rules | rules 72 § Rules | reference/rules/72-3d-forms.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 176.2 | 72 § By size | rules 72 § By size | reference/rules/72-3d-forms.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 176.3 | 72 § Templates | rules 72 § Templates | reference/rules/72-3d-forms.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 176.4 | 72 § Procedure | rules 72 § Procedure | reference/rules/72-3d-forms.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 176.5 | 72 § Mistakes | rules 72 § Mistakes | reference/rules/72-3d-forms.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 176.6 | 72 § Review | rules 72 § Review | reference/rules/72-3d-forms.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 176.7 | 72 § Sources | rules 72 § Sources | reference/rules/72-3d-forms.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 177 | 73: props e itens | rules 73 | reference/rules/73-props-and-items.md | mantido | íntegro |
| 177.1 | 73 § Rules | rules 73 § Rules | reference/rules/73-props-and-items.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 177.2 | 73 § By size | rules 73 § By size | reference/rules/73-props-and-items.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 177.3 | 73 § Templates | rules 73 § Templates | reference/rules/73-props-and-items.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 177.4 | 73 § Procedure | rules 73 § Procedure | reference/rules/73-props-and-items.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 177.5 | 73 § Mistakes | rules 73 § Mistakes | reference/rules/73-props-and-items.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 177.6 | 73 § Review | rules 73 § Review | reference/rules/73-props-and-items.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 177.7 | 73 § Sources | rules 73 § Sources | reference/rules/73-props-and-items.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 178 | 74: veículos e máquinas | rules 74 | reference/rules/74-vehicles-and-machines.md | mantido | íntegro |
| 178.1 | 74 § Rules | rules 74 § Rules | reference/rules/74-vehicles-and-machines.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 178.2 | 74 § By size | rules 74 § By size | reference/rules/74-vehicles-and-machines.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 178.3 | 74 § Templates | rules 74 § Templates | reference/rules/74-vehicles-and-machines.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 178.4 | 74 § Procedure | rules 74 § Procedure | reference/rules/74-vehicles-and-machines.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 178.5 | 74 § Mistakes | rules 74 § Mistakes | reference/rules/74-vehicles-and-machines.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 178.6 | 74 § Review | rules 74 § Review | reference/rules/74-vehicles-and-machines.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 178.7 | 74 § Sources | rules 74 § Sources | reference/rules/74-vehicles-and-machines.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 179 | 75: rotação e turnarounds | rules 75 | reference/rules/75-rotation-and-turnarounds.md | mantido | íntegro; títulos de jogos comerciais viraram descrições genéricas |
| 179.1 | 75 § Rules | rules 75 § Rules | reference/rules/75-rotation-and-turnarounds.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 179.2 | 75 § By size | rules 75 § By size | reference/rules/75-rotation-and-turnarounds.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 179.3 | 75 § Templates | rules 75 § Templates | reference/rules/75-rotation-and-turnarounds.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 179.4 | 75 § Procedure | rules 75 § Procedure | reference/rules/75-rotation-and-turnarounds.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 179.5 | 75 § Mistakes | rules 75 § Mistakes | reference/rules/75-rotation-and-turnarounds.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 179.6 | 75 § Review | rules 75 § Review | reference/rules/75-rotation-and-turnarounds.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 179.7 | 75 § Sources | rules 75 § Sources | reference/rules/75-rotation-and-turnarounds.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 180 | 80: VFX fogo, fumaça, magia | rules 80 | reference/rules/80-vfx-fire-smoke-magic.md | mantido | íntegro |
| 180.1 | 80 § Rules | rules 80 § Rules | reference/rules/80-vfx-fire-smoke-magic.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 180.2 | 80 § By size | rules 80 § By size | reference/rules/80-vfx-fire-smoke-magic.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 180.3 | 80 § Templates | rules 80 § Templates | reference/rules/80-vfx-fire-smoke-magic.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 180.4 | 80 § Procedure | rules 80 § Procedure | reference/rules/80-vfx-fire-smoke-magic.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 180.5 | 80 § Mistakes | rules 80 § Mistakes | reference/rules/80-vfx-fire-smoke-magic.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 180.6 | 80 § Review | rules 80 § Review | reference/rules/80-vfx-fire-smoke-magic.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 180.7 | 80 § Sources | rules 80 § Sources | reference/rules/80-vfx-fire-smoke-magic.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 181 | 81: impactos e game feel | rules 81 | reference/rules/81-impacts-and-game-feel.md | mantido | íntegro; títulos de jogos comerciais viraram descrições genéricas |
| 181.1 | 81 § Rules | rules 81 § Rules | reference/rules/81-impacts-and-game-feel.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 181.2 | 81 § By size | rules 81 § By size | reference/rules/81-impacts-and-game-feel.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 181.3 | 81 § Templates | rules 81 § Templates | reference/rules/81-impacts-and-game-feel.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 181.4 | 81 § Procedure | rules 81 § Procedure | reference/rules/81-impacts-and-game-feel.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 181.5 | 81 § Mistakes | rules 81 § Mistakes | reference/rules/81-impacts-and-game-feel.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 181.6 | 81 § Review | rules 81 § Review | reference/rules/81-impacts-and-game-feel.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 181.7 | 81 § Sources | rules 81 § Sources | reference/rules/81-impacts-and-game-feel.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 182 | 82: partículas e clima | rules 82 | reference/rules/82-particles-and-weather.md | mantido | íntegro; títulos de jogos comerciais viraram descrições genéricas |
| 182.1 | 82 § Rules | rules 82 § Rules | reference/rules/82-particles-and-weather.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 182.2 | 82 § By size | rules 82 § By size | reference/rules/82-particles-and-weather.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 182.3 | 82 § Templates | rules 82 § Templates | reference/rules/82-particles-and-weather.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 182.4 | 82 § Procedure | rules 82 § Procedure | reference/rules/82-particles-and-weather.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 182.5 | 82 § Mistakes | rules 82 § Mistakes | reference/rules/82-particles-and-weather.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 182.6 | 82 § Review | rules 82 § Review | reference/rules/82-particles-and-weather.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 182.7 | 82 § Sources | rules 82 § Sources | reference/rules/82-particles-and-weather.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 183 | 83: UI e ícones | rules 83 | reference/rules/83-ui-and-icons.md | mantido | íntegro |
| 183.1 | 83 § Rules | rules 83 § Rules | reference/rules/83-ui-and-icons.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 183.2 | 83 § By size | rules 83 § By size | reference/rules/83-ui-and-icons.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 183.3 | 83 § Templates | rules 83 § Templates | reference/rules/83-ui-and-icons.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 183.4 | 83 § Procedure | rules 83 § Procedure | reference/rules/83-ui-and-icons.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 183.5 | 83 § Mistakes | rules 83 § Mistakes | reference/rules/83-ui-and-icons.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 183.6 | 83 § Review | rules 83 § Review | reference/rules/83-ui-and-icons.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 183.7 | 83 § Sources | rules 83 § Sources | reference/rules/83-ui-and-icons.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 184 | 84: fontes bitmap | rules 84 | reference/rules/84-bitmap-fonts.md | mantido | íntegro |
| 184.1 | 84 § Rules | rules 84 § Rules | reference/rules/84-bitmap-fonts.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 184.2 | 84 § By size | rules 84 § By size | reference/rules/84-bitmap-fonts.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 184.3 | 84 § Templates | rules 84 § Templates | reference/rules/84-bitmap-fonts.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 184.4 | 84 § Procedure | rules 84 § Procedure | reference/rules/84-bitmap-fonts.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 184.5 | 84 § Mistakes | rules 84 § Mistakes | reference/rules/84-bitmap-fonts.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 184.6 | 84 § Review | rules 84 § Review | reference/rules/84-bitmap-fonts.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 184.7 | 84 § Sources | rules 84 § Sources | reference/rules/84-bitmap-fonts.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 185 | 90: estilos de plataforma | rules 90 | reference/rules/90-platform-styles.md | mantido | íntegro; títulos de jogos comerciais viraram descrições genéricas |
| 185.1 | 90 § Rules | rules 90 § Rules | reference/rules/90-platform-styles.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 185.2 | 90 § By size | rules 90 § By size | reference/rules/90-platform-styles.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 185.3 | 90 § Templates | rules 90 § Templates | reference/rules/90-platform-styles.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 185.4 | 90 § Procedure | rules 90 § Procedure | reference/rules/90-platform-styles.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 185.5 | 90 § Mistakes | rules 90 § Mistakes | reference/rules/90-platform-styles.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 185.6 | 90 § Review | rules 90 § Review | reference/rules/90-platform-styles.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 185.7 | 90 § Sources | rules 90 § Sources | reference/rules/90-platform-styles.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 186 | 91: composição e cenas | rules 91 | reference/rules/91-composition-and-scenes.md | mantido | íntegro |
| 186.1 | 91 § Rules | rules 91 § Rules | reference/rules/91-composition-and-scenes.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 186.2 | 91 § By size | rules 91 § By size | reference/rules/91-composition-and-scenes.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 186.3 | 91 § Templates | rules 91 § Templates | reference/rules/91-composition-and-scenes.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 186.4 | 91 § Procedure | rules 91 § Procedure | reference/rules/91-composition-and-scenes.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 186.5 | 91 § Mistakes | rules 91 § Mistakes | reference/rules/91-composition-and-scenes.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 186.6 | 91 § Review | rules 91 § Review | reference/rules/91-composition-and-scenes.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 186.7 | 91 § Sources | rules 91 § Sources | reference/rules/91-composition-and-scenes.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 187 | 92: sinais de arte gerada — catálogo com detecção | rules 92 | reference/rules/92-generated-art-tells.md + § Anti-patterns | mantido | resumo no SKILL.md |
| 187.1 | 92 § Rules | rules 92 § Rules | reference/rules/92-generated-art-tells.md § Rules | mantido | cópia íntegra conferida por diff no 9def814 |
| 187.2 | 92 § Catalogue | rules 92 § Catalogue | reference/rules/92-generated-art-tells.md § Catalogue | mantido | cópia íntegra conferida por diff no 9def814 |
| 187.3 | 92 § What validate cannot see | rules 92 § What validate cannot see | reference/rules/92-generated-art-tells.md § What validate cannot see | mantido | cópia íntegra conferida por diff no 9def814 |
| 187.4 | 92 § By size | rules 92 § By size | reference/rules/92-generated-art-tells.md § By size | mantido | cópia íntegra conferida por diff no 9def814 |
| 187.5 | 92 § Templates | rules 92 § Templates | reference/rules/92-generated-art-tells.md § Templates | mantido | cópia íntegra conferida por diff no 9def814 |
| 187.6 | 92 § Procedure | rules 92 § Procedure | reference/rules/92-generated-art-tells.md § Procedure | mantido | cópia íntegra conferida por diff no 9def814 |
| 187.7 | 92 § Mistakes | rules 92 § Mistakes | reference/rules/92-generated-art-tells.md § Mistakes | mantido | cópia íntegra conferida por diff no 9def814 |
| 187.8 | 92 § Review | rules 92 § Review | reference/rules/92-generated-art-tells.md § Review | mantido | cópia íntegra conferida por diff no 9def814 |
| 187.9 | 92 § Sources | rules 92 § Sources | reference/rules/92-generated-art-tells.md § Sources | mantido | cópia íntegra conferida por diff no 9def814 |
| 188 | 92: o que o validate não vê | rules 92 | rules/92 | mantido | íntegro |
| 189 | SKILL do sprite estático: brief, backend, autoria, render, revisão, entrega | melodic sprite | reference/melodic-sprite-workflow.md | mantido | caminhos para a `sprite-animation` em vez de duplicar scripts |
| 190 | Gatilhos "make a sprite", "pixel art of X", "draw a 32x32 icon", "character portrait", "RPG Maker face", "item icons", "pixel-art character design" | melodic sprite | frontmatter | fundido | description reescrita em 1000 caracteres |
| 191 | Brief com 2–6 critérios de pronto em `brief.md` ao lado da spec; defaults em uma linha; oferta opcional de interview | melodic sprite | § Workflow (brief) + melodic-sprite-workflow.md | fundido | junta-se ao modo brief do aseprite-ai-artist |
| 192 | Backend native padrão; aseprite só se pedido/configurado; mesmo contrato de artefatos | melodic sprite | § Tooling (linha "No MCP, engine sheet wanted") | mantido | vira terceira opção sem MCP |
| 193 | Autoria por grade à mão (até ~24x24, ícones, rostos) ou gerador procedural com rampas por material; kit.py para humanoides de corpo inteiro | melodic sprite | § Tooling + melodic-sprite-workflow.md | mantido | kit.py referenciado na irmã |
| 194 | Paleta do projeto (`pixel-art-palette.json` ou CLAUDE.md) > preset > inline; nunca redigitar preset; `render.py --snap` | melodic sprite | melodic-sprite-workflow.md | mantido | presets em `sprite-animation/assets/palettes` |
| 195 | craft-static: silhueta, uma luz, rampas com hue shift, outline seletivo, sem pillow, banding ou dither em sprite pequeno | melodic sprite | melodic-sprite-workflow.md → sprite-animation/reference/craft-static.md | mantido | complementa reference/rules/ |
| 196 | Pasta de saída: caminho explícito > declarado no projeto > configuração > perguntar antes de renderizar | melodic sprite | melodic-sprite-workflow.md | mantido | já ideal |
| 197 | Render backends.py --scale 8 + gallery.py; `source.aseprite` no backend aseprite | melodic sprite | § Tooling + melodic-sprite-workflow.md | mantido | `python` no lugar de `python3` |
| 198 | Loop de revisão: critérios pass/fail por rodada, checks do craft-static, orçamento 2–4 | melodic sprite | melodic-sprite-workflow.md | fundido | soma-se ao fix loop e ao critic |
| 199 | Entrega: sheet.png 1x, sheet.json, preview, gallery; `wslpath -w` | melodic sprite | melodic-sprite-workflow.md | mantido | já ideal |
| 200 | Next: animate | melodic sprite | melodic-sprite-workflow.md | generalizado | `sprite-animation` |
| 201 | Gotchas: sheet 1x; chaves de 1 caractere e `.` transparente; espelhar inverte a luz; tamanhos "derived" do engine-layouts | melodic sprite | melodic-sprite-workflow.md | mantido | já ideal |
| 202 | Evals do sprite (9: poção 32x32 com defaults numa linha e entrega sheet 1x; rosto RPG Maker pelo engine-layouts; família de espadas 64x64 por gerador procedural; near-misses walk cycle → animate, title screen → scene, ilustração a tinta → fora; brief.md com critérios pass/fail e releitura; pedido vago com defaults; ícone PICO-8 8x8) | melodic sprite | melodic-sprite-workflow.md (brief, modos, engine-layouts, loop) + SKILL.md (roteamento e description) | generalizado | viram regras do fluxo; formato de eval do plugin não copiado; descrição da linha corrigida na auditoria R4 |
| 203 | Description: em vez de desenhar da imaginação, pedir referência, pixelizar, rigar, animar e checar cada passo; vale para qualquer pixel art | codixel SKILL.md | frontmatter + § Reference-image mode | fundido | gatilhos "pixelate this image", "turn this picture into a sprite" |
| 204 | Premissa: o agente escreve código, não pinta; assunto complexo da imaginação fica ruim | codixel | § Reference-image mode (Why) | mantido | separa explicitamente assunto simples (cadeia normal) de complexo |
| 205 | Mostrar imagem: salvar PNG (e GIF), abrir com Read, dar caminho completo | codixel § Showing | § Reference-image mode ("Show") | mantido | já objetivo |
| 206 | Read mostra só o 1º quadro do GIF: checar movimento na folha numerada | codixel § Showing | § Reference-image mode | mantido | já objetivo |
| 207 | Uma imagem de prévia por trabalho, `P.sheet`, sobrescrita a cada versão | codixel § Showing | § Reference-image mode | mantido | já objetivo |
| 208 | Usar o core `core/pixel.js` em vez de escrever código de imagem; Node e browser (`P.blit`) | codixel § core | scripts/codixel/pixel.js + reference/codixel-reference-workflow.md | mantido | cópia íntegra; caminho ajustado; 5 testes `node --test` |
| 209 | Buffers `P.Buf` com offset de mundo e métodos (pset, rect, line, poly, blob, ring, sprite, field, dither, scaled, clear) | codixel § core | codixel-reference-workflow.md | mantido | íntegro |
| 210 | Imagens: load/save (só PNG não entrelaçado; converter antes) | codixel § core | codixel-reference-workflow.md + teste de ida e volta | melhorado | testado |
| 211 | `P.removeBg` (tol, flood, erode) e `P.erode` | codixel § core | § Reference-image mode passo 3 + teste | melhorado | testado |
| 212 | trim, crop, bounds | codixel § core | codixel-reference-workflow.md | mantido | íntegro |
| 213 | `P.resize` (média; `mode: true` mantém a cor mais comum) | codixel § core | passo 3 + teste | mantido | já objetivo |
| 214 | `P.quantize` (n, palette, dither) | codixel § core | passo 3 + teste | mantido | já objetivo |
| 215 | `P.cleanup` (tol ≤ 20 após dither, keepLone) | codixel § core | passo 3 | mantido | já objetivo |
| 216 | `P.smoothEdge` / `P.smoothMask` por parte sobreposta | codixel § core | passo 3 + workflow.md | mantido | já objetivo |
| 217 | `P.edgeCheck` (nubs, strips, holes) | codixel § core | workflow.md § 7 + teste | melhorado | teste exige zero após o pipeline |
| 218 | `P.outline` cresce 2 px e desloca 1 (juntas lidas antes ficam erradas) | codixel § core | workflow.md + teste | melhorado | testado |
| 219 | `P.selout` (contorno seletivo de duas cores da rampa) | codixel § core | workflow.md | mantido | íntegro |
| 220 | `P.rimLight` antes de `P.selout` | codixel § core | workflow.md | mantido | íntegro |
| 221 | Ossos `P.Rig` (bone, bind com joint e paint, pose, draw, drawBones) | codixel § Bones | passo 3 + workflow.md | mantido | já objetivo |
| 222 | `P.ruler` para ler juntas; não adivinhar | codixel § Bones | passo 3 | mantido | já objetivo |
| 223 | `rig.ownerMap()` + `rig.legend()` antes de animar | codixel § Bones | passo 3 | mantido | já objetivo |
| 224 | Corpos longos: `P.bend`, `P.wave` | codixel § Bones | passo 3 | mantido | já objetivo |
| 225 | Mostrar trabalho: `P.sheet`, `P.text`, `P.gif`, `P.pack` (folha do jogo ≠ folha de prévia) | codixel § Showing work | passo 3 + teste (gif, pack) | melhorado | testado |
| 226 | Cor e movimento: palette, ramp, mix, ditherIndex, noise, fbm, rng, ease, hueRamp, hsl, band, hueRampFrom, toHsl, colorCount, pixelPerfect, partAreas, balanceParts | codixel § Color | workflow.md | mantido | íntegro |
| 227 | Cenas e props: sky, clouds, rockHeight, surface, branchTree (carvalho, choupo, salgueiro), conifer, tree, foliage, grass, reflect, mist, solid/cap/ell, ik, Gem, loopNoise, WBuf, tile, wrapBlit, blitScaled, leafFlicker | codixel § Scenes | workflow.md | mantido | íntegro |
| 228 | Efeitos: novaSmoke, Breath, HellFire, volley/beams, Flame, Smoke, Flow (profile, value, warp, calm, alpha); tempo; cores padrão só para rodar, perguntar | codixel § Effects | § Reference-image mode + workflow.md | mantido | íntegro |
| 229 | §1 Antes de desenhar: simples vs complexo; perguntar (texto modelo); esperar a resposta | codixel §1 | passo 1 | mantido | já objetivo |
| 230 | §1 Perguntar tamanho e uso | codixel §1 | passo 1 | mantido | já objetivo |
| 231 | §1 Versões anteriores: procurar e casar; palavra ambígua (trevo de 3 ou 4 folhas) | codixel §1 | passo 1 + workflow.md | mantido | já objetivo |
| 232 | §1 Quem traz referência: o usuário; não buscar na web; o que é desenhado em código não precisa de foto | codixel §1 | passo 2 + anti-padrão | mantido | vira anti-padrão verificável |
| 233 | §1 Origem da referência: licença; arte alheia publicada → avisar uma vez | codixel §1 | passo 2 | mantido | + CC0/CC BY citados |
| 234 | §1 Usuário com pressa: todos os passos de uma vez, uma folha | codixel §1 | passo 4 | mantido | já objetivo |
| 235 | §1 Prévia primeiro: arquivos do jogo só após aprovação | codixel §1 | passo 5 + anti-padrão | mantido | já objetivo |
| 236 | §2 Um passo por vez, ao lado da referência; opções só se pedidas | codixel §2 | passo 3 | mantido | já objetivo |
| 237 | §2 Passos 1–6 (fundo, pixels, ossos, animar, cena, salvar) com detalhes | codixel §2 | passo 3 | mantido | condensado; íntegro no workflow.md |
| 238 | §2 Sprite pequeno ou giro grande: rigar em tamanho cheio e pixelizar cada quadro | codixel §2 | passo 3 | mantido | já objetivo |
| 239 | §2 Montado de várias imagens: rigar cheio, quantizar o 1º quadro e reaproveitar a paleta | codixel §2 | workflow.md | mantido | íntegro |
| 240 | §2 Pergunta após cada passo | codixel §2 | passo 3 | mantido | já objetivo |
| 241 | §3 Estilo: fazer exatamente o pedido; bandas planas com faixa de dither | codixel §3 | workflow.md + § Reference-image mode | mantido | íntegro; complementa `pixel-art-fundamentals` |
| 242 | §3 Hue shifting com `P.hueRamp`; checar uso da rampa com colorCount | codixel §3 | workflow.md | mantido | íntegro |
| 243 | §3 Plano vs volume; relevo por campo de altura com checagem numérica de sinal e espalhamento | codixel §3 | workflow.md | mantido | íntegro |
| 244 | §3 Formas, ordem, linhas pixel-perfect, partes ao redor do centro, estrutura interna, nervuras como árvore, silhueta, contorno e rim (3 versões) | codixel §3 | workflow.md | mantido | íntegro |
| 245 | §4 Efeitos construídos em código, nunca de foto/vídeo; receita (valor, rampa, dither, faíscas, fogo de grade, explosão, feixes) | codixel §4 | workflow.md | mantido | íntegro; rules/80 continua como teoria |
| 246 | §4 "Realista": 8 passos (forma + ruído, corte, bandas, fumaça translúcida, poucas partículas) | codixel §4 | workflow.md | mantido | íntegro |
| 247 | §5 Cenas e realismo: 10 regras (realidade primeiro, camadas, uma luz, árvores reais, água, loops sem costura, câmera, movimento pequeno, gemas, loops longos em MP4) | codixel §5 | workflow.md | mantido | íntegro |
| 248 | §5 Animais e veículos sem referência: pesquisar a marcha, proporções reais, pé no chão, 3–4× maior, rodas | codixel §5 | workflow.md | mantido | íntegro; rules/50–51 complementam |
| 249 | Materiais realistas: 12 regras | codixel | workflow.md | mantido | íntegro |
| 250 | §6 Personagens do zero: poucos pixels | codixel §6 | passo 1 | mantido | já objetivo |
| 251 | Física real: unidades, leis (ondas, queda, subida, plantas, animais), movimento misto, transições, tamanhos, px/quadro | codixel | workflow.md | mantido | íntegro |
| 252 | Velocidade do movimento: px/quadro antes; fração de pixels alterados por região depois (>20% em área calma = rápido); 4 quadros em linha | codixel | workflow.md | mantido | íntegro |
| 253 | §7 Checar antes de mostrar: olhar, folha numerada, último ao lado do primeiro, 1x | codixel §7 | workflow.md + § Verification | fundido | com o look obrigatório da skill |
| 254 | §7 Contar pixels mudados por passo; zero = o passo não funcionou | codixel §7 | workflow.md + § The fix loop | fundido | igual ao "nada mudou é falha" |
| 255 | §7 Medir: edgeCheck, colorCount, faixa de dither, partAreas ±15% | codixel §7 | workflow.md | mantido | íntegro |
| 256 | §7 Ser o próprio crítico: perguntas da lista; nunca mostrar versão sabidamente ruim | codixel §7 | workflow.md + § The fix loop | fundido | soma-se à crítica fria |
| 257 | §7 "Demais/de menos" → mudar ~metade; só o pedido; uma coisa por passo medido | codixel §7 | workflow.md | mantido | íntegro |
| 258 | README: passos com várias imagens e com uma só: ossos antes ou depois dos pixels | codixel README | passo 3 | mantido | regra do tamanho cheio |
| 259 | README: espinhas de animais | codixel README | `P.bend` no passo 3 | mantido | já objetivo |
| 260 | README: quatro formas de dither (suave, bandas, dither total, bandas + faixa) | codixel README | workflow.md §3 | mantido | a regra do SKILL cobre |
| 261 | README: som — não gerar com IA, buscar na internet | codixel README | — | generalizado | fora do escopo de sprite; não altera procedimento |
| 262 | README: nunca "faça isso" e saia; conferir cada passo | codixel README | passo 3 | mantido | já objetivo |
| 263 | README: instalação por clone em ~/.claude/skills | codixel README | — | generalizado | aqui o core já vem em `scripts/codixel/` |
| 264 | README: galeria de exemplos (imagens) | codixel README | — | generalizado | imagens não copiadas; não ensinam procedimento |
| 265 | Método: o agente não vê o próprio sprite; cada falha volta como linha dizendo o que é e qual ferramenta corrige | Malloy README (Work you can check) | § Measure, don't eyeball + reference/verification-method.md | melhorado | funciona sem o servidor: `sprite_verify.py` sobre PNG exportado |
| 266 | assess_sprite: cores em uso e rampas aproximadas | Malloy TOOLS assess_sprite | `sprite_verify.py assess` (`colours`) | generalizado | contagem de rampas não portada (heurística do servidor); cores contadas |
| 267 | assess_sprite: pixels sem vizinho da mesma cor (ruído) | Malloy assess_sprite | `assess` (`isolated_pixels` + finding) | mantido | limiar explícito (> 2% do desenho) |
| 268 | assess_sprite: diagonais serrilhadas | Malloy assess_sprite | `pixel-art-fundamentals`' `pixel_audit.py` (jaggies) | fundido | já coberto pelo auditor da árvore |
| 269 | assess_sprite: bbox, ocupação do canvas, centralização, simetria pelo espelho | Malloy assess_sprite | `assess` (`bbox`, `canvas_fill`, `centre_offset`, `mirror_mismatch`) | mantido | testado |
| 270 | assess_sprite: row_structure (ar entre membros) | Malloy assess_sprite (core/quality.py `row_structure`, `_waists`, `_gutters`) | `sprite_verify.py assess` (`row_structure` + finding "fused") | fundido | portado com os mesmos limiares (0.70 da largura, ar < 40% ou soldadas > 30%, cintura ≥ 2 px, folha com calhas excluída); testado |
| 271 | assess_sprite: edge_contact (silhueta cortada pela borda) | Malloy assess_sprite | `assess` (`edge_contact` + finding) | mantido | testado |
| 272 | assess_sprite: tone_shares (um tom cobrindo grande parte = preenchimento) | Malloy assess_sprite | `assess` (`top_tone` + finding > 50%) | fundido | limiar de 50% do codixel (§3, "uma cor > metade") |
| 273 | assess_sprite: separator (participação e escuridão da cor mais escura / keyline) | Malloy assess_sprite | `assess` (`darkest`) | mantido | já objetivo |
| 274 | assess_sprite: ramp_chroma (hue span, piso de saturação HLS, passos sem croma) | Malloy assess_sprite (core/quality.py `ramp_chroma`) | `assess --ramp` (`ramp_chroma` + finding de passos cinza) | fundido | mesmo cálculo (extremos excluídos com ≥ 4 passos, piso 0.10 HLS); testado |
| 275 | Leituras de silhueta/forma omitidas para arte que enche o canvas ou com < 3 cores | Malloy assess_sprite | `assess` (mesma regra) | mantido | já objetivo |
| 276 | ramp → conformidade de paleta (fração exata na rampa); omitida sem rampa; nota sobre indexed | Malloy assess_sprite | `assess --ramp` (`palette_conformance`, `off_ramp_colours`) | melhorado | lista as cores fora da rampa; testado |
| 277 | check_tiling: borda de wrap vs interior por eixo (≈1 emenda, ≫1 costura) | Malloy assess_sprite | `assess --tile` (`tile_seam_ratio`, finding > 2) | mantido | limiar explícito; testado |
| 278 | layer: medir uma camada | Malloy assess_sprite | § Measure ("per layer") | generalizado | exportar a camada e medir o PNG |
| 279 | standing: centroide sobre a base de apoio | Malloy assess_sprite (core/figure.py `base_of_support`) | `assess --standing` (`support`: centroide, base, margem, `naive_base`) | fundido | faixa inferior de 6%, contato ≥ 2 px (membro pendurado não alarga a base); finding se margem < 0; testado |
| 280 | check_cvd: cores que colapsam em daltonismo | Malloy assess_sprite (core/ramplint.py `cvd_recheck`, `simulate_cvd`, `ciede2000`) | `assess --cvd` (`cvd`: pares que se tocam, colapsados por deuteranopia/protanopia) | melhorado | matrizes Viénot em RGB linear, CIEDE2000 ≥ 2.3 antes e < 1.3 depois; vira finding acionável; o `notan` sob simulação não foi portado (o próprio upstream o declara fraco; o par é o que detecta); testado |
| 281 | Barato o bastante para chamar após cada passe | Malloy assess_sprite | § Measure (após cada passe) | mantido | já objetivo |
| 282 | diff_sprites: "fez o que eu quis?"; nada mudou é o resultado mais alto, com causas | Malloy README + TOOLS diff_sprites | `sprite_verify.py diff` (`warning` NOTHING CHANGED) | mantido | testado |
| 283 | diff_sprites: quatro baldes que somam changed_pixels (silhueta +/−, interior, cobertura) + cores e caixa | Malloy diff_sprites | `diff` | mantido | testado |
| 284 | diff_sprites: diferente não é errado; `expect` vira veredito | Malloy diff_sprites | `diff --expect` (exit 1 se falha) | mantido | testado |
| 285 | diff_sprites: comparar camada, não composto | Malloy diff_sprites | § Measure ("per layer") | generalizado | por PNG de camada |
| 286 | diff_sprites: tamanhos diferentes recusados (questão de offset) | Malloy diff_sprites | `diff` (ValueError, exit 2) | mantido | testado |
| 287 | diff_sprites: modos de cor diferentes comparam como RGBA | Malloy diff_sprites | `load()` converte para RGBA | mantido | já objetivo |
| 288 | validate_loop: hashes, bbox, centroides, linha de contato, espaçamento, durações | Malloy TOOLS validate_loop | `sprite_verify.py loop` | mantido | testado; aceita folha (`--sheet --frame`) |
| 289 | validate_loop: último = primeiro (erro em ciclo, aviso em one-shot) | Malloy validate_loop | `loop` (+ `--one-shot`) | mantido | testado |
| 290 | validate_loop: quadros adjacentes idênticos (pose segurada por duplicação) | Malloy validate_loop | `loop` (aviso) | mantido | conselho de alongar a duração |
| 291 | validate_loop: durações uniformes (timing provisório) | Malloy validate_loop | `loop --durations` (aviso) | mantido | testado |
| 292 | validate_loop: espaçamento que oscila em vez de suavizar; jitter_tolerance 1 px | Malloy validate_loop | `loop --jitter` (aviso) | mantido | já objetivo |
| 293 | validate_loop: borda de contato que se move | Malloy validate_loop | `loop` (aviso) | mantido | testado |
| 294 | validate_loop: quadros vazios | Malloy validate_loop | `loop` (erro) | mantido | testado |
| 295 | validate_loop: tag e repeats decidem se é ciclo; passed só para falhas erradas sempre; resto aviso | Malloy validate_loop + add_tag | `loop` (errors × warnings; `--one-shot`) | generalizado | sem tags em PNG, a flag substitui `repeats` |
| 296 | Exemplo do arremesso (spacing simétrico no ápice, extremos segurados 2,5×) | Malloy README | reference/verification-method.md | mantido | íntegro |
| 297 | Easing em um só lugar (espaçamento ou duração, não os dois) | Malloy README (catálogo de animação) | reference/verification-method.md (contexto) + `sprite-animation` | generalizado | regra de animação; citada aqui |
| 298 | Calls you can check: o resultado diz o que aconteceu (pixels fora da seleção, região atingida, passos distintos) | Malloy README | § Measure (diff por camada) | generalizado | sem servidor, o diff é a checagem da chamada |
| 299 | draw_pixel_map recusa grade irregular e glifo indefinido | Malloy README | `pixel_grid.py check` (já faz) | fundido | igual ao nosso grid loop |
| 300 | validate_asset_against_spec: estrutura (canvas, camadas, quadros, tags, slices, capacidade de paleta) com `checked` e `verifiable` | Malloy TOOLS (core/asset_spec.py `compare_to_built`) | `sprite_verify.py spec SPEC.json\|yaml ASSET` | melhorado | funciona sem o servidor: PNG (+ `--frame` para folha, paleta de PNG indexado), `--data` do JSON do Aseprite, `.aseprite` via Aseprite CLI quando presente (senão erro com o comando de exportação); acrescenta `unverifiable` para o que o PNG não mostra; exit 1 se não verificável; testado |
| 301 | Instalação do servidor (Aseprite 1.3+, Python 3.10+, uv sync) | Malloy README | reference/verification-method.md (cabeçalho) | mantido | já objetivo |
| 302 | Medida de velocidade do codixel (fração de pixels mudados por passo; > 20% em área calma) | codixel (Motion speed) | `loop --calm` (aviso) | fundido | a medida que o codixel fazia à mão vira checagem do loop |
| 303 | Description: criar, editar, animar e exportar escrevendo scripts Lua via execute_lua/inspect_export; gatilhos sprites, sheets, tilesets, paletas, quadros, `.aseprite`, PNG para Godot/Unity | mattt aseprite-lua SKILL.md | frontmatter ("Aseprite Lua script", ".aseprite file") + § Whole-sprite Lua mode | fundido | sheets/tilesets/paletas/quadros já eram gatilhos da skill ou das irmãs |
| 304 | license Apache-2.0 e compatibility (servidor + Aseprite 1.3+ licenciado à parte; batch sem GUI) | mattt SKILL.md frontmatter | LICENSE/NOTICE-mattt + reference/aseprite-lua.md (comentário) | mantido | NOTICE nosso lista os arquivos derivados |
| 305 | Um programa Lua constrói o sprite inteiro; depois olhar; nada de muitas chamadas pequenas | mattt SKILL.md | § Whole-sprite Lua mode | mantido | quando usar: sprite especificado ou batch/CI |
| 306 | Confiança e escopo: execute_lua roda Lua real com acesso total; escrever só no workspace | mattt SKILL.md | § Whole-sprite Lua mode (Rules) | mantido | já objetivo |
| 307 | Checklist de 5 passos (ler referência, escrever, rodar, exportar e olhar, corrigir) | mattt SKILL.md | § Whole-sprite Lua mode | mantido | + medir com `sprite_verify.py` |
| 308 | Ler só a referência do passo, não todas | mattt SKILL.md | § Whole-sprite Lua mode | mantido | já objetivo |
| 309 | Workspace via `app.params["aseprite_mcp_workspace"]` e caminhos juntados a ele | mattt SKILL.md | § Whole-sprite Lua mode + scripts/build_sprite.lua | melhorado | template aceita também `--script-param out=` para rodar sem MCP |
| 310 | Saída não zero volta como erro com stdout/stderr | mattt SKILL.md | reference/aseprite-lua.md + build_sprite.lua (`pcall`, `os.exit(1)`) | mantido | já objetivo |
| 311 | Exportar PNG escalado e chamar inspect_export; manter o `.aseprite` | mattt SKILL.md | § Whole-sprite Lua mode + build_sprite.lua (`_8x.png`) | mantido | já objetivo |
| 312 | Exemplo mínimo (32x32, drawPixel, saveAs, saveCopyAs, print) | mattt SKILL.md | reference/aseprite-lua.md + build_sprite.lua | melhorado | template completo: grade + legenda validadas, quadros, tag, sheet + JSON |
| 313 | Roteamento das 5 referências | mattt SKILL.md | § Whole-sprite Lua mode + Reference map | mantido | já objetivo |
| 314 | Regras: saveAs × saveCopyAs; transaction; print final; sem diálogo/alert; sem API de texto | mattt SKILL.md | § Whole-sprite Lua mode (Rules) | mantido | já objetivo |
| 315 | Documentação oficial (API e CLI) | mattt SKILL.md | reference/aseprite-lua.md | mantido | íntegro |
| 316 | core-api: Sprite (criar, abrir, membros, resize, crop, modos de cor) | mattt references/core-api.md | reference/aseprite-lua/core-api.md | mantido | íntegro |
| 317 | core-api: Layer, grupos, stackIndex | core-api.md | aseprite-lua/core-api.md | mantido | íntegro |
| 318 | core-api: Cel (newCel, position, image, layer:cel) | core-api.md | aseprite-lua/core-api.md + build_sprite.lua | mantido | íntegro |
| 319 | core-api: Image (coordenadas locais, drawPixel, getPixel, clear, resize, pixelColor) | core-api.md | aseprite-lua/core-api.md | mantido | íntegro |
| 320 | core-api: Palette e Color (formas aceitas) | core-api.md | aseprite-lua/core-api.md | mantido | íntegro |
| 321 | core-api: transações e undo | core-api.md | aseprite-lua/core-api.md + build_sprite.lua | mantido | íntegro |
| 322 | core-api: parâmetros de script (`--script-param`) | core-api.md | aseprite-lua/core-api.md + comando sem MCP no SKILL.md | melhorado | comando CLI completo por SO no template |
| 323 | drawing: pixels diretos (o mais previsível em batch), valor bruto num laço | mattt references/drawing.md | aseprite-lua/drawing.md + build_sprite.lua | mantido | íntegro |
| 324 | drawing: app.useTool (ferramentas comuns, camada/quadro ativos) | drawing.md | aseprite-lua/drawing.md | mantido | íntegro |
| 325 | drawing: em batch algumas ferramentas mudam → drawPixel | drawing.md | § Whole-sprite Lua mode (Rules) | mantido | já objetivo |
| 326 | drawing: seleção e balde | drawing.md | aseprite-lua/drawing.md | mantido | íntegro |
| 327 | drawing: cor indexada (índices, índice 0 transparente) | drawing.md | aseprite-lua/drawing.md | mantido | íntegro |
| 328 | drawing: dither xadrez e dither ordenado na conversão | drawing.md | aseprite-lua/drawing.md | mantido | íntegro; teoria em `pixel-art-fundamentals` |
| 329 | animation: frames (newEmptyFrame, newFrame, duration em segundos) | mattt references/animation.md | aseprite-lua/animation.md + build_sprite.lua | mantido | íntegro |
| 330 | animation: cel em cada quadro visível | animation.md | aseprite-lua/animation.md + build_sprite.lua | mantido | íntegro |
| 331 | animation: tags (nome, aniDir) viram nomes de animação no import | animation.md | aseprite-lua/animation.md + build_sprite.lua (`idle`) | mantido | íntegro |
| 332 | animation: ciclo de quatro quadros | animation.md | aseprite-lua/animation.md | mantido | íntegro |
| 333 | export: saveAs × saveCopyAs; formato pela extensão | mattt references/export.md | aseprite-lua/export.md | mantido | íntegro |
| 334 | export: prévia escalada por clone com vizinho mais próximo | export.md | aseprite-lua/export.md + build_sprite.lua | mantido | íntegro |
| 335 | export: ExportSpriteSheet com JSON (ui=false, tipos, JSON_ARRAY × JSON_HASH, listTags) | export.md | aseprite-lua/export.md + build_sprite.lua | mantido | íntegro; engine → `sprite-export-and-upscale` |
| 336 | export: entrega para Godot (Aseprite Wizard, tags = animações, tamanho nativo) | export.md | aseprite-lua/export.md | mantido | íntegro |
| 337 | headless: sem GUI (isUIAvailable falso, Dialog/alert travam), status por print | mattt references/headless.md | aseprite-lua/headless.md + Rules | mantido | íntegro |
| 338 | headless: sem API de texto (pixels ou importar imagem) | headless.md | Rules + fonte bitmap `assets/fonts/pixel5x7.json` | melhorado | a fonte 5x7 da skill vira caminho de texto |
| 339 | headless: useTool depende do estado do editor | headless.md | Rules | mantido | já objetivo |
| 340 | headless: erros, pcall, salvar em etapas | headless.md | build_sprite.lua + Rules | mantido | já objetivo |
| 341 | headless: notas de versão (1.3+, conferir flags na doc instalada) | headless.md | aseprite-lua/headless.md | mantido | íntegro |
| 342 | README: servidor de duas ferramentas (execute_lua, inspect_export), uma execução por chamada | mattt README | § Whole-sprite Lua mode | mantido | já objetivo |
| 343 | README: instalação (Go 1.25+, go install), uso `--workspace`, configuração (ASEPRITE_PATH, timeout, limites) | mattt README | § Whole-sprite Lua mode | mantido | flags restantes no upstream |
| 344 | README: configuração de cliente MCP (stdio, env ASEPRITE_PATH) | mattt README | § Whole-sprite Lua mode (instalação) | generalizado | a config JSON segue o padrão de todo servidor stdio |
| 345 | README: segurança (Lua arbitrário; workspace não é sandbox; container) | mattt README | Rules ("run only code you trust") | mantido | já objetivo |
| 346 | README: Aseprite licenciado à parte, não incluído | mattt README | NOTICE-mattt-aseprite-mcp.txt | mantido | já objetivo |

## Melhorias
- Um único ponto de entrada (`sprite-creation`) com fluxo de 12 passos e critério de pronto em cada um, roteando para 14 modos e 62 regras sem repeti-los.
- Funciona em três ambientes: servidor aseprite-ai-artist, pixel-mcp, ou nenhum MCP (`scripts/pixel_grid.py`, stdlib, testado com 9 testes, incluindo a validação de todos os templates ` ```grid ` das regras).
- Tabela de tradução do vocabulário MCP (`look`, `draw grid`, `validate`) para editor/CLI/Python.
- Alternativa para quem não tem subagentes (crítica fria em contexto novo) e para quem não tem hooks.
- Modo de imagem de referência (codixel) com o core Node copiado e 5 testes (`node --test scripts/codixel/pixel.test.js`): PNG ida e volta, remoção de fundo, pipeline de pixelização sem nubs, outline, GIF e pack.
- Etapa de medição em toda passada que muda pixels: `scripts/sprite_verify.py` (`diff`, `assess`, `loop`), com 12 testes; roda sobre PNG de qualquer editor ou MCP.
- Modo Lua de sprite inteiro com template `scripts/build_sprite.lua` que roda com o servidor do mattt ou direto no CLI do Aseprite (sem MCP), valida a grade antes de desenhar e exporta .aseprite, PNG, prévia 8x e sheet + JSON com tags.

## Decisões de fusão
- melodic `sprite` (não atribuído no ROADMAP) fundido como terceiro caminho sem MCP: quem quer a folha da engine pronta usa o renderizador stdlib da `sprite-animation`; os scripts não são duplicados aqui.
- O pixel-art-creator é a parte "primitivas e setup" do pipeline do aseprite-ai-artist; fundido como passo 5 e como caminho pixel-mcp, com o SKILL.md original preservado em `reference/pixel-mcp-creator-workflow.md`.
- Os 14 workflows do aseprite-ai-artist são complementos de um roteador (`studio`): viraram modos em `reference/modes/`. `animate`, `tileset` e `export` ficam copiados aqui (paridade) e também são fonte das skills irmãs `sprite-animation`, `tilesets-and-maps` e `sprite-export-and-upscale`, para onde o roteamento aponta.
- Divergência: pixel-plugin desenha com formas (círculo, retângulo, contorno); aseprite-ai-artist prefere grade de texto até 32x32 e formas só para grandes formas regulares. Vence a grade (silhueta visível enquanto se escreve, edição sem vazar), mantendo as formas para céu, chão e círculos grandes.
- Divergência: pixel-plugin default 64x64 RGB e pergunta depois; aseprite-ai-artist exige brief em pedido aberto. Ambos mantidos: brief quando aberto, default 64x64 só para "crie um sprite" sem mais nada.
- `pixel_grid.py read` atribui glifos por ordem de aparição na leitura, não pelo índice da paleta do documento (não há documento sem o servidor); por isso é estável dentro de uma leitura, e a regra "leia a região inteira que vai editar" vale.
- Os hooks .mjs, o carregador de comandos e a extensão Lua dependem do layout do plugin upstream; viraram passos do fluxo e instalação documentada, não cópias.
- Divergência: aseprite-ai-artist manda nunca pixelizar a referência no canvas; codixel manda pixelizar a referência do usuário. Valem as duas, por caso: assunto complexo com imagem do usuário → modo de imagem de referência (pixelizar é o método, com limpeza, rig e check-in); referência só como guia → cadeia normal. O anti-padrão virou "pixelizar sem limpeza, rig e check-in".
- O core JS (2021 linhas) é autocontido (só `fs` e `zlib` do Node); foi copiado em vez de reescrito em Python, porque o método inteiro do codixel fala a API `P.*`.
- MalloyTheDev: só o método de verificação entrou (é o que o ROADMAP pede); as 156 ferramentas do servidor ficam no upstream e o `reference/aseprite-mcp-landscape.md` já o situa entre os servidores Aseprite.
- Limiar de tom dominante: o servidor não fixa número; usamos > 50% (regra do codixel) para os dois casos.
- Velocidade (codixel) e loop (Malloy) viraram uma checagem só: `loop` mede a fração de pixels mudados por passo além dos hashes e do espaçamento.
- mattt: o modo Lua é opcional e convive com os servidores já fundidos (aseprite-ai-artist ao vivo, pixel-mcp); a regra "um script, depois olhar" é a mesma do lote em grade, só que em Lua.
- Description: para caber os gatilhos novos em 1024, saíram frases descritivas ("62 rulebooks, ~400 templates", "fix art without wrecking it" virou "safe fixes"); nenhum gatilho entre aspas foi removido, exceto o "turn this picture into a sprite" que esta mesma rodada tinha acrescentado e que "pixelate this image" cobre.
