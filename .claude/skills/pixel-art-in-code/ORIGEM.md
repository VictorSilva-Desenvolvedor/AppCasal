# Origem — pixel-art-in-code

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| Gamezxz/pixel-art-studio | SKILL.md, README.md, references/ (9 + learned/ com 5 cartões, INDEX, TEMPLATE), scripts/{pixelstudio,study,pixelpipe,lpc}.py, examples/ (8), pixel-art/{catmage-lpc,knight-spear-lpc}/build.py | f8c2466 | MIT | base (motor pixelstudio, loop, pipeline híbrido, estudo, LPC) |
| crsolver/claude-pxl | SKILL.md, reference.md, lighting.md, README.md | 21fee41 | MIT | fundida (motor pxl, DSL documentada); CLI TypeScript fica upstream |
| paean-ai/deeptide | skills/pixel-art-code/SKILL.md | b48688d | MIT | fundida (sprites em matriz para Canvas/SVG/CSS) |
| 0x0funky/agent-sprite-forge | skills/codeart2d (SKILL.md, references/*.md, references/runtime/fx-template.mjs, examples/) | 6b3da5c | MIT | fundida (PixelSpec, SVG, rig, FX, autotile, layout, parallax); scripts e schemas ficam upstream |
| NousResearch/hermes-agent | optional-skills/creative/pixel-art (SKILL.md, ATTRIBUTION.md, references/palettes.md, scripts/{__init__,palettes,pixel_art,pixel_art_video}.py) | 7ee3cea | MIT (repo e `license:` do SKILL) | fundida (motor "retro convert": imagem → arte de época, vídeo com efeitos) |
| Synero/pixel-art-studio | via hermes-agent (paletas e 12 animações portadas, conforme ATTRIBUTION.md) | df8c867 | MIT (declarada no README; o repo não tem arquivo LICENSE) | atribuição; nada copiado direto deste repo |
| wanshuiyin/Auto-claude-code-research-in-sleep | skills/pixel-art/SKILL.md | 4ba94ae | MIT (repo; SKILL sem `license:`) | fundida (modo SVG para README/docs/slides) |

Cópias com ajustes mecânicos relidos: `references/` → `reference/` (inclusive nos caminhos de `study.py`, `pixelpipe.py` e `pixelstudio.py`, que gravam o conhecimento aprendido dentro da skill); `python3` → `python`; `sys.path.insert(0, "/Users/game/...")` dos exemplos → caminho relativo a `../scripts`; exemplos que gravavam saídas dentro da pasta da skill (`os.chdir(here)`, `ROOT/pixel-art`) agora gravam na pasta atual; `open()` de texto ganhou `encoding="utf-8"` (cp1252 no Windows); `pixelstudio` reconfigura stdout/stderr com `errors="replace"` (setas e "·" das mensagens de progresso quebravam console cp1252). pxl: links `reference.md`/`lighting.md` → `pxl-api.md`/`pxl-lighting.md`, `examples/` → URL fixada. codeart2d: links para `../scripts/*`, `schemas/*` e skills irmãs (generate2dsprite, generate2dmap, video2dsprite, generate2dmedia) viram URLs fixadas em `6b3da5c`; exemplos copiados para `reference/codeart2d/examples/`.

Marcas: o exemplo de fan-art `tall-iron-man-repulsor.py` virou `tall-armored-hero-repulsor.py` (nomes de função e arquivos genéricos; desenho igual); o cartão 001 cita "popular gacha-RPG chibi style" em vez do nome do jogo.

Testes: `scripts/test_pixelstudio.py` (17 testes: cores, ramp, máscara `only=`, outline, mirror, ruído determinístico, spritesheet JSON estilo Aseprite, round-trip de projeto, GIF, detecção de escala, `from_png`, `strip_checker`, `despeckle`, contrato LPC) → `python -m unittest test_pixelstudio` OK. Todos os 9 exemplos rodados com Pillow local (knight-anim/knight-walkcycle sobre a saída real do `pixelpipe.py` em `knight_hybrid.png`); `study.py` rodado no mesmo arquivo.

Decisão do dono (2026-11-12): títulos de jogos comerciais substituídos por descrições genéricas.

## Paridade
| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description: Claude é o artista, Pillow, sem Aseprite/MCP; sprites, personagens, itens, tiles, animações, paletas, ramps, dither, outlines, export PNG/GIF/sheet+JSON; estudar arquivo | Gamezxz SKILL | frontmatter | fundido | + gatilhos pxl, matriz Canvas, PixelSpec |
| 2 | "PREFER THIS SKILL over pixel-art-creator/animator/professional/exporter" | Gamezxz SKILL | § Pick the engine + Related skills | generalizado | vira roteamento explícito para `sprite-creation` quando há editor/MCP |
| 3 | Gatilhos em tailandês (วาด pixel art, สร้าง sprite…) | Gamezxz SKILL | frontmatter (equivalentes em inglês: "draw pixel art in code", "learn from this sprite") | generalizado | limite de 1024 caracteres; mesmos pedidos cobertos |
| 4 | Requisito Pillow e `pip3 install --user pillow` | Gamezxz SKILL | § 2 Requirement | melhorado | `python -m pip`, nota Windows/macOS/Linux |
| 5 | Loop: Brief (tamanho, paleta com orçamento, estilo, outline, luz) + consultar patterns/palettes/learned | Gamezxz SKILL | § 1 Brief | melhorado | linha de defaults; liga ao brief.md da `sprite-animation` |
| 6 | Build script em `pixel-art/<slug>/build.py`, fonte da verdade, parametrizado | Gamezxz SKILL | § 2 passo 1 | mantido | exemplo com caminho genérico |
| 7 | Exemplo do slime com ramp, ellipse, only="opaque", outline inside, preview, stats | Gamezxz SKILL/README | § 2 passo 1 | mantido | `sys.path` sem caminho de autor |
| 8 | Run `cd pixel-art/<slug> && python3 build.py` | Gamezxz SKILL | § 2 passo 2 | mantido | `python` |
| 9 | LOOK: ler preview, save_silhouette, zoom | Gamezxz SKILL | § 2 passo 3 | mantido | + alternativa sem visão (§ Without vision) |
| 10 | Criticar com validations.md ponto a ponto | Gamezxz SKILL | § 2 passo 4 | melhorado | linha de veredito SHIP/FIX + sharp_edges antes de fechar |
| 11 | Fix e repetir, mínimo 2–3 passadas | Gamezxz SKILL | § 2 passo 5 | mantido | já ideal |
| 12 | Deliver: master 1x + escala 4–8x, GIF/sheet, `open` nos arquivos | Gamezxz SKILL | § 2 passo 6 | melhorado | `open`/`start`/`xdg-open` por SO; listar caminhos se o host não abre |
| 13 | Tamanho real sempre; escala só no export e inteira | Gamezxz SKILL | § 2 (após passos) | mantido | já ideal |
| 14 | Formato de cores e sistema de máscara `only=` | Gamezxz SKILL | § API summary | mantido | já ideal |
| 15 | Tabela da API (Canvas, Draw, ops, Color, Cleanup, Animation, Inspect, Export) | Gamezxz SKILL | § API summary | melhorado | `get` retorna None se transparente; `set_duration` frames=None/"all"/lista (testado) |
| 16 | Tabela de roteamento de conhecimento | Gamezxz SKILL | § Knowledge routing | mantido | caminhos `reference/` |
| 17 | Learning: regra de persistência (só dentro da skill) | Gamezxz SKILL | § 4 | mantido | já ideal |
| 18 | Passos 1–7 do estudo (study.py, ler zoom/swatch, cartão, INDEX, generalizar, save-palette, verificar) | Gamezxz SKILL | § 4 passos 1–7 | mantido | + `--scale`/`--strip-checker` na linha de comando |
| 19 | Ao criar no estilo estudado, abrir o cartão | Gamezxz SKILL | § 1 Brief | mantido | já ideal |
| 20 | Hybrid pipeline (path B) com 3 comandos pixelpipe | Gamezxz SKILL | § 3 | mantido | `python` |
| 21 | O que pixelpipe faz e emite clean.png + build.py; voltar ao loop | Gamezxz SKILL | § 3 | melhorado | lista todas as saídas reais (before_after, report) |
| 22 | Convenções: `./pixel-art/<slug>/`, não editar PNG exportado, aleatoriedade só com seed, abrir entregas | Gamezxz SKILL | § 2 + Anti-patterns + Verify | mantido | viram checklist final |
| 23 | README: por quê (LLM artista vs difusão), dois modos de uso | Gamezxz README | intro + § 3 | fundido | já ideal |
| 24 | README: instalação (clone, cp, pip) e nota de `sys.path` | Gamezxz README | § 2 Requirement + passo 1 | generalizado | skill já instalada na árvore; caminho `<this skill>` |
| 25 | README: tabela "What's inside" (pixelstudio, study, pixelpipe, references, learned, exemplos, lpc) | Gamezxz README | § API summary + exemplos + routing | fundido | já ideal |
| 26 | README: galerias GIF (capybara, slime, LPC, oracle, cast) | Gamezxz README / docs/assets | examples/*.py (regeneram tudo) | generalizado | binários não copiados; exemplos executados e conferidos |
| 27 | README: exemplo LPC com margem para arma longa | Gamezxz README | examples/lpc-*.py + reference/lpc.md | mantido | já ideal |
| 28 | README: fan-art tall tactical 120x72 | Gamezxz README | examples/tall-armored-hero-repulsor.py | generalizado | sem marca registrada |
| 29 | docs/index.html (página de demonstração) | Gamezxz docs | não copiado; conteúdo é o do README | fundido | página de marketing sem regra própria |
| 30 | pixelstudio.py (1386 linhas): paletas, ramp com hue shift, Sprite, primitivas, dither Bayer, cleanup, animação, inspeção, export, import com recuperação de grade | Gamezxz scripts | scripts/pixelstudio.py | melhorado | UTF-8, stdout seguro no Windows, `reference/learned`; 17 testes |
| 31 | study.py: resolução real, checker, paleta/ramps/outline/dither, save-palette | Gamezxz scripts | scripts/study.py | melhorado | UTF-8, caminhos `reference/`; executado |
| 32 | pixelpipe.py: pipeline completo + build.py regenerável + --study | Gamezxz scripts | scripts/pixelpipe.py | melhorado | UTF-8; executado e build.py gerado rodou |
| 33 | lpc.py: LPCSheet, row_of, place, cell, save + JSON, gif | Gamezxz scripts | scripts/lpc.py | melhorado | contrato coberto por teste |
| 34 | Exemplos slime (build e bounce), knight-walkcycle, knight-anim, capybara, anime-cast, tactical-oracle, tall repulsor | Gamezxz examples | examples/ | melhorado | caminhos relativos; saída na pasta atual; todos rodados |
| 35 | build.py do catmage-lpc e knight-spear-lpc (só em pixel-art/) | Gamezxz pixel-art | examples/lpc-catmage.py, lpc-knight-spear.py | melhorado | sem `os.chdir` para a pasta do script |
| 36 | patterns: tabela de tamanhos de canvas; menor tamanho; margem 1px p/ outline | Gamezxz patterns | reference/patterns.md | mantido | citado no Brief; títulos de jogos comerciais viraram descrições genéricas |
| 37 | patterns: proporções chibi/heroic/tall tactical/realistic + orçamento de linhas 32x32 + olhos | Gamezxz patterns | reference/patterns.md | mantido | proporções viram campo do Brief |
| 38 | patterns: ordem silhouette-first em 5 passos | Gamezxz patterns | reference/patterns.md | mantido | já ideal |
| 39 | patterns: legibilidade (teste 1x, clusters, valor vs matiz, quebras de silhueta) | Gamezxz patterns | reference/patterns.md | mantido | já ideal |
| 40 | patterns: simetria, itens/ícones, tiles (shift wrap, bordas quietas, variantes, autotile 16/47, fundos), cenas | Gamezxz patterns | reference/patterns.md | mantido | autotile completo em [tilesets-and-maps](../tilesets-and-maps/SKILL.md) |
| 41 | techniques: ramps (hue 10–25°, valor 15–25%) | Gamezxz techniques | reference/techniques.md | mantido | já ideal |
| 42 | techniques: shading cel/soft, sombra projetada, receita shifted-shape com `only=` | Gamezxz techniques | reference/techniques.md | mantido | citada na API |
| 43 | techniques: anti-padrões pillow shading, banding, preto/branco puros | Gamezxz techniques | reference/techniques.md + sharp_edges | mantido | já ideal |
| 44 | techniques: dithering (quando usar/não usar, checker vs bayer8) | Gamezxz techniques | reference/techniques.md | mantido | + anti-padrão "gradiente em sprite pequeno" (deeptide) |
| 45 | techniques: AA manual (≤16px sem AA, progressões monotônicas) | Gamezxz techniques | reference/techniques.md | mantido | já ideal |
| 46 | techniques: tabela de outlines (selout, preto, nenhum, colorido) | Gamezxz techniques | reference/techniques.md + § 1 Brief | mantido | regra do outline no brief |
| 47 | techniques: receitas de textura (metal, madeira, pedra, tecido, grama) e detalhe sub-pixel | Gamezxz techniques | reference/techniques.md | mantido | + regra "sem ruído de enchimento" do pxl |
| 48 | animation: tabela de frames/timing por ação | Gamezxz animation | reference/animation.md | mantido | já ideal |
| 49 | animation: walk de 4 frames contact-passing, cabeça com atraso | Gamezxz animation | reference/animation.md | mantido | já ideal |
| 50 | animation: idle, puppeting por camada, copy_cel link, movimento secundário com atraso | Gamezxz animation | reference/animation.md | mantido | já ideal |
| 51 | animation: squash/stretch inteiro, antecipação, impacto | Gamezxz animation | reference/animation.md | mantido | já ideal |
| 52 | animation: células de ataque grandes, união das poses, margem 2px, pivô estável, metadados por ação, arco da ponta | Gamezxz animation | reference/animation.md | mantido | exemplo tall repulsor |
| 53 | animation: higiene de loop (3 loops, contato, shimmer, ping-pong vs forward), preview e julgamento | Gamezxz animation | reference/animation.md | mantido | já ideal |
| 54 | palettes: filosofia, orçamentos rígidos por assunto | Gamezxz palettes | reference/palettes.md + § 1 | mantido | orçamento obrigatório no brief |
| 55 | palettes: presets onebit, gameboy, pico8, sweetie16, c64, endesga32 + aprendidas | Gamezxz palettes | reference/palettes.md + PALETTES | mantido | já ideal |
| 56 | palettes: ramps custom, conversão retro (to_palette, quantize), swaps, paletas aprendidas | Gamezxz palettes | reference/palettes.md | mantido | caminho `reference/learned/palettes.json` |
| 57 | export: regras de ouro (PNG, escala inteira, master 1x, preview não é entrega) | Gamezxz export | reference/export.md + § Verify | mantido | já ideal |
| 58 | export: tabela por caso de uso, ressalvas de GIF, tamanho de arquivo | Gamezxz export | reference/export.md | mantido | já ideal |
| 59 | export: Unity, Godot, Phaser, filtro nearest + zoom inteiro | Gamezxz export | reference/export.md | mantido | detalhe de engine também em `sprite-export-and-upscale` |
| 60 | cleanup: pipeline, cada passo (grade, alpha, despeckle, dedupe, dehalo, lock) e quando ajustar | Gamezxz cleanup | reference/cleanup.md | mantido | já ideal |
| 61 | cleanup: tabela de ajuste por tipo de fonte | Gamezxz cleanup | reference/cleanup.md | mantido | já ideal |
| 62 | cleanup: vantagens pós-limpeza (editar, animar, swap, estudar) e limites honestos | Gamezxz cleanup | reference/cleanup.md + § 3 | mantido | já ideal |
| 63 | lpc: grade 64x64, 13x21, ordem up/left/down/right, FEET=58, arte menor centrada | Gamezxz lpc | reference/lpc.md + teste | mantido | testado |
| 64 | lpc: tabela de ações (spellcast…hurt) com frames/ms | Gamezxz lpc | reference/lpc.md | mantido | já ideal |
| 65 | lpc: proporções no cell, regras de pose por ação, canvas com margem contra clipping, workflow 4 passos | Gamezxz lpc | reference/lpc.md | mantido | já ideal |
| 66 | sharp_edges 1–12 (escala não inteira … entregar o preview) | Gamezxz sharp_edges | reference/sharp_edges.md + § Anti-patterns | mantido | resumo em tabela no SKILL |
| 67 | sharp_edges: pegadinhas da biblioteca (ellipse <12px, fill 4-vias, margem do outline, paleta após quantize, >256px lento, copy vs link) | Gamezxz sharp_edges | reference/sharp_edges.md | mantido | já ideal |
| 68 | validations: checklist (silhueta, luz/cor, ofício, animação, export) + veredito | Gamezxz validations | reference/validations.md + § 2 passo 4 | mantido | já ideal |
| 69 | learned/TEMPLATE e INDEX | Gamezxz learned | reference/learned/ | mantido | já ideal |
| 70 | Cartões 001–005 (chibi JRPG, canvas de ataque, espadachim, tactical layered cloth, tall tactical) | Gamezxz learned | reference/learned/00*.md | mantido | 001 e 004 sem nome de marca; títulos de jogos comerciais viraram descrições genéricas |
| 71 | pxl description: sprites, itens, tiles, ícones, cenas, sheets; JS DSL; viewer ao vivo | claude-pxl SKILL | frontmatter + § Pick the engine | fundido | já ideal |
| 72 | pxl: `.px.js` → PNG e previews; mirroring, outline, swap, partes, primitivas, pincéis, tilemaps; Node ≥ 22.18 | claude-pxl SKILL | reference/pxl-workflow.md + § 5 | mantido | instalação fixada no SHA |
| 73 | pxl workflow 5 passos (escrever, --only, olhar _preview, ascii, serve) | claude-pxl SKILL | reference/pxl-workflow.md + § 5 | mantido | já ideal |
| 74 | pxl: erros com arquivo:linha:coluna e sugestões; asset quebrado não para os outros | claude-pxl SKILL | reference/pxl-workflow.md | mantido | já ideal |
| 75 | pxl template completo (pal, ramps, sprite mx/outline, swap, parte, chest, scene, layer shade, sheet) | claude-pxl SKILL | reference/pxl-workflow.md | mantido | já ideal |
| 76 | pxl essentials (cores, ordem dos itens, formas, tom, reuso, pincéis, animação, glow) | claude-pxl SKILL | reference/pxl-workflow.md | mantido | já ideal |
| 77 | pxl hábitos (metade simétrica, base+swap, primitivas p/ áreas grandes, scatter p/ textura orgânica) | claude-pxl SKILL | reference/pxl-workflow.md + § Anti-patterns | mantido | já ideal |
| 78 | pxl "No filler noise": marcas com causa (estrutura, intempérie, objetos); ruído só em material granular; seguir inclinação 3/4 | claude-pxl SKILL | reference/pxl-workflow.md + § Anti-patterns | melhorado | vale para todos os motores |
| 79 | pxl: iluminação com ramps/light/shade, densidade 0.5, chaves mnemônicas, 2–4 tons por material, --only | claude-pxl SKILL | reference/pxl-workflow.md | mantido | já ideal; títulos de jogos comerciais viraram descrições genéricas |
| 80 | reference.md: paleta (use, pal, ramps, paleta por asset) | claude-pxl reference | reference/pxl-api.md | mantido | já ideal |
| 81 | reference.md: assets (sprite, scene, layer, group, sheet), itens em ordem, opções de sprite/scene/layer | claude-pxl reference | reference/pxl-api.md | mantido | já ideal |
| 82 | reference.md: ops (formas, textura e tom, posicionar assets) | claude-pxl reference | reference/pxl-api.md | mantido | já ideal |
| 83 | reference.md: lighting, glow, animação, CLI, uso como biblioteca | claude-pxl reference | reference/pxl-api.md | mantido | links internos ajustados |
| 84 | lighting.md: setup em 3 partes, lamp, lighting(), flags de camada, normal maps, glow sobre luz, dicas | claude-pxl lighting | reference/pxl-lighting.md | mantido | já ideal; títulos de jogos comerciais viraram descrições genéricas |
| 85 | README pxl: quick start (clone, serve, npx), saídas out/, viewer, comandos build/serve/ascii/list, .ts com tipos | claude-pxl README | § 5 pxl + reference/pxl-api.md § CLI | mantido | URL e SHA fixados |
| 86 | README pxl: uso com agentes (clonar em skills; outros agentes apontam ao SKILL.md) | claude-pxl README | § 5 pxl | generalizado | a skill da árvore é o ponto de entrada; CLI continua upstream |
| 87 | README pxl: desenvolvimento (npm check, gallery) e layout do código | claude-pxl README | não necessário para usar; upstream | generalizado | só para contribuir com o pxl |
| 88 | Código pxl (src/, viewer, testes TS) e exemplos .px.js | claude-pxl | upstream fixado em 21fee41 | generalizado | ferramenta Node grande (CONTRIBUTING item 4); DSL toda documentada aqui |
| 89 | deeptide: uso (Canvas sprites, glifos de matriz, CSS pixel UI, ícones, tilemaps, partículas, efeitos) | deeptide SKILL | frontmatter + reference/canvas-matrix-sprites.md | fundido | já ideal |
| 90 | deeptide: objetivo (legível em velocidade de jogo, consistente, editável) | deeptide SKILL | reference/canvas-matrix-sprites.md | mantido | já ideal |
| 91 | deeptide: princípios (grade explícita, paleta semântica, outline antes da luz, bordas duras, animar formas, escala) | deeptide SKILL | reference/canvas-matrix-sprites.md + § 5 | mantido | já ideal |
| 92 | deeptide: PALETTE semântico + matriz PLAYER_IDLE + drawPixelSprite | deeptide SKILL | reference/canvas-matrix-sprites.md | mantido | já ideal |
| 93 | deeptide: ícone SVG com geometria de pixel | deeptide SKILL | reference/canvas-matrix-sprites.md | mantido | já ideal |
| 94 | deeptide: sistemas visuais (registro, modos de paleta, sombras, legibilidade de combate, variação de tile, paridade de UI) | deeptide SKILL | reference/canvas-matrix-sprites.md + § 5 | mantido | já ideal |
| 95 | deeptide: checklist de qualidade (cinza, cores mínimas, outline, espelhável, estados, nitidez, data-driven) | deeptide SKILL | reference/canvas-matrix-sprites.md | mantido | já ideal |
| 96 | deeptide: erros comuns (gradientes, mesma família de matiz, excesso de detalhe, UI flat, smoothing, ícones avulsos) | deeptide SKILL | reference/canvas-matrix-sprites.md + § Anti-patterns | mantido | já ideal |
| 97 | codeart2d description: último recurso explícito; não para pintura/likeness/HD-2D/fogo realista; declarar código | sprite-forge codeart2d | reference/codeart2d/SKILL-codeart2d.md + § Pick + "Not for" | generalizado | sem roteador generate2dmedia aqui: vira opção de motor pedida pelo usuário |
| 98 | codeart2d: Use when / Do not use when / nunca traçar personagem licenciado | sprite-forge codeart2d | SKILL-codeart2d.md + § 4 | mantido | regra de licença vale para todos os motores |
| 99 | codeart2d: checagem de capacidade (route_media, forge_doctor, PYTHONUTF8, svg doctor) | sprite-forge codeart2d | SKILL-codeart2d.md | mantido | links fixados |
| 100 | codeart2d: art source e divulgação "code-drawn, no image model" | sprite-forge codeart2d | SKILL-codeart2d.md + intro "Pick the engine" | melhorado | divulgação estendida a todos os motores |
| 101 | codeart2d: notas de host (Codex, Claude Code, Grok) | sprite-forge codeart2d | SKILL-codeart2d.md | mantido | já ideal |
| 102 | codeart2d: comandos, --output-dir novo, códigos de saída, dependências e rasterizadores proibidos | sprite-forge codeart2d | SKILL-codeart2d.md + § 5 | mantido | já ideal |
| 103 | codeart2d: Hello sprite e tabela do pipeline (11 rotas) + hand-offs | sprite-forge codeart2d | SKILL-codeart2d.md | mantido | já ideal |
| 104 | codeart2d: regras (perfil SVG, prova de seams, frames vazios de FX, contraste de perna, sheet_qc) e aceitação | sprite-forge codeart2d | SKILL-codeart2d.md + § 5 | mantido | "citar WARN/FAIL verbatim" no SKILL |
| 105 | pixelspec.md (hello, campos, rows/segments, layers/poses, outline, variants, clips, checagens, saída, dicas) | sprite-forge refs | reference/codeart2d/pixelspec.md | mantido | schema por URL fixada |
| 106 | svg-profile.md e rasterizers.md (regras, classes de paleta, lint codes, rotas, doctor) | sprite-forge refs | reference/codeart2d/ | mantido | já ideal |
| 107 | rig-animation.md (rig, rig_anim.v1, easing, IK, gaits, contato, rotas, QA, lints) | sprite-forge refs | reference/codeart2d/rig-animation.md | mantido | já ideal |
| 108 | fx-language.md e fx-runtime-contract.md + runtime/fx-template.mjs | sprite-forge refs | reference/codeart2d/ | mantido | template copiado |
| 109 | tiles-and-maps.md (tipos, material spec, seams exatos, QA, repetição, limites) | sprite-forge refs | reference/codeart2d/tiles-and-maps.md | mantido | teoria de autotile também em tilesets-and-maps |
| 110 | layouts-and-parallax.md (layout_build, parallax_build, ambient_bake, falhas) | sprite-forge refs | reference/codeart2d/layouts-and-parallax.md | mantido | já ideal |
| 111 | style-envelope.md (nomear a linha, divulgação, loop de revisão, intencional, limites) | sprite-forge refs | reference/codeart2d/style-envelope.md | mantido | já ideal |
| 112 | Exemplos (pixelspecs, rig SVG, anim, fx, materiais, layout, parallax, plate, paleta, ícones) | sprite-forge examples | reference/codeart2d/examples/ | mantido | já ideal |
| 113 | Scripts Python/Node e schemas JSON (~25 mil linhas) | sprite-forge codeart2d | upstream fixado em 6b3da5c | generalizado | grande e acoplado a skills irmãs; documentação completa aqui |
| 114 | Description hermes: pixel art com paletas de época (NES, Game Boy, PICO-8); quando usar (imagem → retro, estilos de era, animação curta, pôster/capa/post/sprite/avatar) | hermes SKILL | frontmatter + reference/retro-convert.md intro | fundido | gatilhos "turn this photo into pixel art", "Game Boy/NES style", "8-bit poster", "pixel art video" |
| 115 | Dois scripts importáveis ou CLI; presets de hardware × quantização adaptativa | hermes SKILL | retro-convert.md § Scripts | mantido | + `palettes.py` listado como terceiro módulo |
| 116 | Confirmar estilo antes de gerar (regenerar custa) | hermes SKILL | retro-convert.md § Workflow | mantido | já ideal |
| 117 | Passo 1: `clarify` com 4 presets escolhidos pelo pedido; menu padrão arcade/nes/gameboy/snes | hermes SKILL | retro-convert.md passo 1 | generalizado | `clarify` (ferramenta do host Hermes) → ferramenta de pergunta do host ou lista numerada |
| 118 | Pular a pergunta quando o usuário já nomeou a era | hermes SKILL | retro-convert.md passo 1 + SKILL § 5 | mantido | também no resumo do SKILL |
| 119 | Passo 2: oferecer animação (night, urban, snow, skip) só se pedida/útil | hermes SKILL | retro-convert.md passo 2 | mantido | já ideal |
| 120 | No máximo duas perguntas seguidas; nenhuma se estilo e cena vieram na mensagem | hermes SKILL | retro-convert.md passo 2 + Pitfalls | mantido | repetido nos pitfalls |
| 121 | Passo 3: `pixel_art()` e depois `pixel_art_video()` | hermes SKILL | retro-convert.md passo 3 | melhorado | + passo 4: verificar e entregar caminhos |
| 122 | Tabela de 14 presets (era, paleta, bloco, uso) | hermes SKILL | retro-convert.md § Preset catalog | mantido | nomes dos presets iguais |
| 123 | Override de qualquer campo (`palette=`, `block=`) | hermes SKILL | retro-convert.md § Preset catalog | melhorado | exemplo de paleta adaptativa int; enhancers citados |
| 124 | Lista de paletas nomeadas: 18 de hardware com nº de cores e origem | hermes references/palettes.md | retro-convert.md § Named palettes | mantido | contagem conferida no código: 18 + 10 = 28 |
| 125 | 10 paletas artísticas com "feel" | hermes references/palettes.md | retro-convert.md § Named palettes | mantido | condensadas numa lista; todos os nomes e descrições |
| 126 | Uso: nome via `palette=` ou o preset seleciona | hermes references/palettes.md | retro-convert.md § Preset catalog | melhorado | + como usar essas paletas no pixelstudio |
| 127 | Tabela de 12 cenas → efeitos | hermes SKILL | retro-convert.md § Scene catalog | melhorado | + como criar cena/efeito novo (SCENES/_LAYERS) |
| 128 | Invocação Python (sys.path em ~/.hermes, pasta de cache, seed, export_gif) | hermes SKILL | retro-convert.md § Invocation | generalizado | caminho da skill genérico; retorno (mp4, gif) explicitado |
| 129 | Invocação CLI (`cd ~/.hermes/...`; gameboy; snes+PICO_8+block 6; vídeo --gif) | hermes SKILL | retro-convert.md § Invocation | generalizado | sem `cd`: caminho do script, vale em qualquer SO |
| 130 | Racional: realce, posterize, downscale NEAREST, quantize Floyd-Steinberg, upscale NEAREST | hermes SKILL | retro-convert.md § Pipeline rationale | mantido | já ideal |
| 131 | Quantizar depois do downscale alinha o dither à grade final | hermes SKILL | retro-convert.md § Pipeline rationale | mantido | já ideal |
| 132 | Overlay de vídeo: cópia do frame base, partículas por frame, libx264 yuv420p crf 18, GIF palettegen/paletteuse | hermes SKILL + pixel_art_video.py | retro-convert.md § Pipeline rationale | melhorado | + escala 320 neighbor, pasta temporária, subprocess sem shell |
| 133 | Dependências: Python 3.9+, Pillow, ffmpeg no PATH ("o host instala") | hermes SKILL | retro-convert.md § Dependencies | melhorado | instalação do ffmpeg por SO; o que fazer sem ffmpeg |
| 134 | Pitfall: nomes de paleta sensíveis a caixa | hermes SKILL | retro-convert.md § Pitfalls + pixel_art.py | melhorado | agora falha cedo com a lista válida |
| 135 | Pitfall: fonte < 100 px colapsa com blocos 8-10 | hermes SKILL | retro-convert.md § Pitfalls + pixel_art.py | melhorado | aviso automático (< 16 px de arte por lado), testado |
| 136 | Pitfall: block/palette fracionário quebra — usar inteiros positivos | hermes SKILL | pixel_art.py + Pitfalls | melhorado | validação com ValueError, testada |
| 137 | Pitfall: partículas calibradas para ~640x480 | hermes SKILL | retro-convert.md § Pitfalls | melhorado | + alternativa (reduzir a base) |
| 138 | Pitfall: mono_green/mono_amber forçam color=0.0 | hermes SKILL | retro-convert.md § Pitfalls | mantido | já ideal |
| 139 | Pitfall: laço de `clarify` no máximo 2 por turno | hermes SKILL | retro-convert.md § Pitfalls | generalizado | sem nome de ferramenta de host |
| 140 | Verificação: PNG existe, blocos visíveis, nº de cores (`getcolors`), MP4 válido (`ffprobe`) | hermes SKILL | retro-convert.md § Verification | melhorado | checklist; checa cor fora da paleta; seed; comando de teste |
| 141 | Bloco de atribuição a pixel-art-studio no SKILL e nos scripts | hermes SKILL + scripts | LICENSE-Synero-pixel-art-studio.txt + docstrings | mantido | docstrings apontam ORIGEM e licença |
| 142 | ATTRIBUTION: o que foi portado (PALETTES literal; 12 pares init/draw; SCENES → camadas; helpers `_px`, `_pixel_cross`) | hermes ATTRIBUTION.md | scripts/ + Fontes desta ORIGEM | mantido | já ideal |
| 143 | ATTRIBUTION: refatorações (TemporaryDirectory, subprocess check=True, sem Pollinations) | hermes ATTRIBUTION.md | scripts/pixel_art_video.py | mantido | já ideal |
| 144 | ATTRIBUTION: o que não foi portado (Wu, Sobel, Bayer/Atkinson, Pollinations) | hermes ATTRIBUTION.md | retro-convert.md § Pipeline rationale ("Not included") | melhorado | cada lacuna aponta a alternativa (dither do pixelstudio, gerador de imagem) |
| 145 | ATTRIBUTION: compatibilidade de licença; autor do shell (dodo-reach) e contribuidores | hermes ATTRIBUTION.md | LICENSE-NousResearch-hermes-agent.txt + LICENSE-Synero-pixel-art-studio.txt + esta linha | mantido | crédito preservado aqui |
| 146 | `scripts/palettes.py`: 28 paletas + `build_palette_image` | hermes script | scripts/palettes.py | melhorado | **bug corrigido**: o preenchimento com zeros vazava preto em paletas sem preto (reproduzido no original com gameboy, pastel, mono_amber); agora repete a 1ª cor; teste |
| 147 | `scripts/pixel_art.py`: 14 PRESETS, `pixel_art()`, CLI (--preset, --palette int/nome, --block) | hermes script | scripts/pixel_art.py | melhorado | validação de entrada e aviso de fonte pequena; testes |
| 148 | `scripts/pixel_art_video.py`: 12 efeitos, SCENES, `_LAYERS`, `_ensure_ffmpeg`, `pixel_art_video()`, CLI | hermes script | scripts/pixel_art_video.py | melhorado | valida fps/duration; testes de determinismo por efeito e MP4+GIF reais |
| 149 | `scripts/__init__.py` vazio (pacote) | hermes script | scripts/ (imports com fallback `try/except ImportError`) | fundido | os scripts rodam por caminho, sem pacote; a pasta já tem outros módulos |
| 150 | Metadados (version 2.0.0, plataformas, tags, categoria, credits) | hermes SKILL | frontmatter + Fontes | generalizado | multiplataforma documentado; tags viraram gatilhos |
| 151 | Description wanshuiyin: SVG para READMEs, docs, slides; gatilhos "画像素图", "pixel art", "make an SVG illustration", "README hero image", "cute visual" | wanshuiyin SKILL | frontmatter | fundido | "README hero image", "SVG pixel art"; o gatilho chinês fica coberto pelo pedido equivalente (limite de 1024) |
| 152 | `argument-hint`, `$ARGUMENTS`, `allowed-tools` (Write, Edit, Read, `open`) | wanshuiyin SKILL | reference/svg-pixel-art.md § Workflow | generalizado | sem campos específicos de host; preview por SO |
| 153 | Grade: rect 7px, sem gaps, personagem 8-10 × 8-12, `<g translate>` | wanshuiyin SKILL | svg-pixel-art.md § Pixel grid | melhorado | translate múltiplo da unidade; `crispEdges`; fusão em `<path>` por cor |
| 154 | Paleta 3-5 cores por personagem; pele, olhos, cabelo, roupa (cor da marca), sapato, acessórios | wanshuiyin SKILL | svg-pixel-art.md § Colour palette | mantido | em tabela |
| 155 | Template de personagem em 8 linhas | wanshuiyin SKILL | svg-pixel-art.md § Character template | melhorado | exemplo bom × ruim |
| 156 | Composição de diálogo (lados, balões alternados, caudas, setas `orient=auto`, tagline) | wanshuiyin SKILL | svg-pixel-art.md § Scene composition | generalizado | "like our hero image" → "README hero" |
| 157 | Composição: personagem único com rótulo; grupo; viewBox justo | wanshuiyin SKILL | svg-pixel-art.md § Scene composition | mantido | já ideal |
| 158 | Estrutura SVG (defs, fundo rx 12, grupos, balões, setas, rótulos) | wanshuiyin SKILL | svg-pixel-art.md § SVG structure | melhorado | `shape-rendering` e exceção para texto/balões |
| 159 | Receita de balão (azul/laranja, cauda, rect que cobre o traço) | wanshuiyin SKILL | svg-pixel-art.md § Chat bubble recipe | melhorado | emoji do exemplo virou texto + nota sobre emoji por SO |
| 160 | Receita de seta (marker; direita x1<x2; esquerda x1>x2) | wanshuiyin SKILL | svg-pixel-art.md § Arrow recipe | melhorado | o marcador `#ar-o` faltava na fonte: explicado |
| 161 | Workflow 1: entender (o quê, cena, cores/marca, tamanho) | wanshuiyin SKILL | svg-pixel-art.md § Workflow 1 | mantido | já ideal |
| 162 | Workflow 2: gerar, `open` para preview, viewBox justo | wanshuiyin SKILL | svg-pixel-art.md § Workflow 2 | melhorado | open/start/xdg-open; rasterizar e olhar |
| 163 | Workflow 3: iterar com screenshot; correções comuns; Edit × Write; 2-4 iterações | wanshuiyin SKILL | svg-pixel-art.md § Workflow 3 | mantido | já ideal |
| 164 | Workflow 4: sem info pessoal, limpar defs, viewBox, sugerir linha do README | wanshuiyin SKILL | svg-pixel-art.md § Workflow 4 | melhorado | alt text real; exemplos do que é pessoal |
| 165 | Pitfalls: direção da seta, espaçamento 38-44, largura de texto 7.8/14 px, zona ≥ 10 px, viewBox +10, artefato da cauda | wanshuiyin SKILL | svg-pixel-art.md § Common pitfalls | melhorado | + gaps finos, limites do GitHub; checklist Verify |

## Melhorias
- Quatro fontes num seletor de motor (pixelstudio padrão, pxl, Canvas, codeart2d) com o mesmo loop ver→criticar→corrigir e a mesma divulgação "code-drawn".
- pixelstudio vendorizado com 17 testes novos; correções Windows (UTF-8, console cp1252) e caminhos de autor removidos dos exemplos.
- Exemplos não sujam mais a pasta da skill (saídas na pasta atual).
- Caminho sem visão/GUI e sem Python/Node documentado.
- Regra "sem ruído de enchimento" (pxl) e "nunca traçar personagem licenciado" (codeart2d) promovidas a regras gerais.
- Rodada 4b: motor "retro convert" (hermes-agent/Synero) com 28 paletas, 14 presets e 12 efeitos em 12 cenas; bug de preto vazando nas paletas corrigido e testado (`scripts/test_retro.py`, 11 testes, inclui MP4+GIF reais com ffmpeg); validação de entrada.
- Rodada 4b: modo SVG (wanshuiyin) com `crispEdges`, marcador faltante explicado, preview multiplataforma e checklist.

## Decisões de fusão
- **Base = Gamezxz** (motor Python autocontido, testável); pxl e codeart2d ficam upstream por serem ferramentas grandes (TypeScript/Node; ~25 mil linhas acopladas a generate2dmedia), com documentação integral aqui e SHA fixado.
- **Prioridade de codeart2d**: na fonte é "último recurso explícito" atrás de geração por imagem; aqui a skill é justamente a de arte em código, então codeart2d vira um motor escolhido por necessidade (rig, autotile com prova, FX runtime). A preferência por modelo de imagem fica com `ai-2d-asset-pipeline`.
- **Divergência de padrão**: Gamezxz manda preferir Pillow sobre ferramentas com Aseprite; mantido como padrão deste modo, mas a escolha editor×código é feita pelo roteamento entre `sprite-creation` e esta skill.
- **Autotile/tiles**: regras curtas do Gamezxz e codeart2d ficam aqui; teoria completa em `tilesets-and-maps` (sem duplicar).
- **Retro convert × pixelpipe**: ambos reduzem imagem a pixel art, com fins opostos — pixelpipe recupera a grade de algo que já é pixel art e devolve sprite editável; retro convert estiliza qualquer imagem num pôster no tamanho original. Ficam separados e roteados pela tabela "Pick the engine".
- **SVG wanshuiyin × perfil SVG do codeart2d**: o primeiro é ilustração livre para documentação; o segundo, sprite palette-exato com lint. Motores distintos com ponteiro cruzado.
- **Synero**: o repo não tem arquivo LICENSE; a licença MIT vem do README e da ATTRIBUTION do hermes. O arquivo de licença registra isso.
- Description reescrita para caber em 1024 com os gatilhos novos; gatilhos antigos redundantes ("draw pixel art in code", "pixel art with Pillow/Python", "8-bit / 16-bit sprite", "retro game art", "learn from this sprite") ficaram cobertos por frases equivalentes.
