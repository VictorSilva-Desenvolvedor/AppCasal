# Origem — pixel-art-fundamentals

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| claude-dev-suite/claude-dev-suite | skills/gamedev/2d-art/pixel-art-fundamentals (+ quick-ref/) | 133ba99 | MIT | base |
| claude-dev-suite/claude-dev-suite | skills/gamedev/2d-art/palettes (+ quick-ref/) | 133ba99 | MIT | fundida |
| omer-metin/skills-for-antigravity | skills/pixel-art (+ references/) | e8dcf4e | Apache-2.0 | fundida |
| omer-metin/skills-for-antigravity | skills/pixel-art-sprites (+ references/) | e8dcf4e | Apache-2.0 | fundida |
| willibrandon/pixel-plugin | skills/pixel-art-professional (SKILL, reference, examples, dithering-patterns) | dee3506 | MIT | fundida |
| meodai/skill.color-expert | SKILL.md (regras de dithering e palette cycling) + references/techniques/{pixel-art-color-palettes, pixel-parmesan-color-theory-pixel-artists, kensler-palette-generation-mapping-dithering, color-cycling-indexed-palette-animation} | 5bf7c77 | CC-BY-4.0 | complemento (atribuição em `reference/color-for-pixel-artists.md`) |

Apache-2.0 (omer-metin): as mudanças são as desta tabela — arquivos concatenados em `reference/`, títulos rebaixados um nível, links quebrados viraram texto, títulos de jogos comerciais viraram descrições genéricas (2026-11-12); conteúdo sem outra alteração.

Decisão do dono (2026-11-12): títulos de jogos comerciais substituídos por descrições genéricas.

## Paridade
| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description: resolução, AA, dithering Bayer/FS/manual, outlines, sub-pixel, erros comuns | cds fundamentals | SKILL.md frontmatter | fundido | + gatilhos das 5 fontes, editores alternativos, MCP opcional |
| 2 | USE WHEN / DO NOT USE (vetor, pintura; geração por IA) | cds fundamentals | frontmatter + § Tooling | generalizado | geração por IA aponta para a skill `ai-2d-asset-pipeline` do roadmap pelo nome |
| 3 | Tabela de resoluções nativas (160x144 … 480x270) com exemplos | cds fundamentals | SKILL.md § Resolution and display | mantido | já era o ideal; formato preservado; títulos de jogos comerciais viraram descrições genéricas |
| 4 | Menor = retrô/barato, maior = expressivo/trabalhoso | cds fundamentals | § Resolution and display | mantido | já objetivo |
| 5 | Escala só inteira (x6, x5 ok; x4.5 borra) | cds fundamentals | § Resolution and display | melhorado | + letterbox como alternativa à escala fracionária |
| 6 | Pixel Perfect Camera (Unity), stretch mode (Godot), nearest no present custom | cds fundamentals | § Resolution and display | fundido | + filtros web/WebGL/Phaser das validations do omer |
| 7 | AA: sem AA (1-bit), seletivo, por rampa | cds fundamentals | § Anti-aliasing + reference/antialiasing.md | mantido | árvore de decisão subiu para o SKILL.md |
| 8 | Dithering Bayer, Floyd-Steinberg, xadrez manual; quando sim/não | cds fundamentals | § Dithering — when | melhorado | + regra de luz linear (color-expert) e padrão em espaço do sprite |
| 9 | Filosofia de outline: completo, selout, inline/nenhum, gradiente | cds fundamentals | Workflow passo 6 | melhorado | escolha única para o jogo, critério de pronto; quando usar cada estilo reposto (auditoria R4) |
| 10 | Sub-pixel: câmera inteira, rotação pré-renderizada (8 x 45°), floor em easing | cds fundamentals | § Subpixel rules + § Resolution | melhorado | + subpixel animation como técnica (omer) distinguida do bug |
| 11 | Erros: pillow shading, banding, jaggies, PSD-soft, AA fora da rampa, grade inconsistente | cds fundamentals | § Anti-patterns | fundido | lista única com os anti-padrões do omer e do pixel-plugin |
| 12 | Workflow em 7 passos (silhueta → flats → sombra → luz → selout → AA → comparar) | cds fundamentals | § Workflow | melhorado | + passo de paleta antes de desenhar, critério de pronto por passo, auditoria final |
| 13 | quick-ref antialiasing-rules: onde AA (diagonais, curvas, talvez silhueta, não reto/alto contraste/interior) | cds fundamentals | reference/antialiasing.md | mantido | íntegro; resumo no SKILL.md |
| 14 | Cor do AA: da rampa, para o fundo, para tom escuro | cds | reference/antialiasing.md | mantido | íntegro |
| 15 | Selout combinado com AA (diagrama) | cds | reference/antialiasing.md | mantido | íntegro |
| 16 | AA em curvas: diagrama de pontos nos degraus | cds | reference/antialiasing.md | mantido | íntegro |
| 17 | Quando pular AA (<16x16, 1-bit, estilos duros) | cds | reference/antialiasing.md + SKILL.md árvore | mantido | repetido na árvore de decisão; títulos de jogos comerciais viraram descrições genéricas |
| 18 | Erros de AA (fora da paleta, em massa, cantos, entre frames, fundo variável) | cds | reference/antialiasing.md | mantido | íntegro |
| 19 | Árvore de decisão de AA | cds | SKILL.md § Anti-aliasing | mantido | + ramo "sprite pequeno/estilo" |
| 20 | Ferramentas: AA manual no Aseprite; nada automático presta | cds | reference/antialiasing.md | mantido | divergência com pixel-plugin (AA automático "com cautela") registrada nas decisões |
| 21 | quick-ref dithering: 50/25/75%, Bayer 4x4 e 2x2 | cds | reference/dithering.md parte 1 | mantido | íntegro |
| 22 | Formas manuais: listras V/H, diagonais, pontos, tijolos | cds | reference/dithering.md parte 1 | mantido | íntegro |
| 23 | Onde dither sim/não (inclui UI) | cds | reference/dithering.md + SKILL.md | mantido | íntegro |
| 24 | Dither + animação: padrão alinhado ao sprite, shader em coordenada local | cds | reference/dithering.md + SKILL.md | mantido | íntegro |
| 25 | Ferramentas de dither (Aseprite brush, Photoshop, mão) | cds | reference/dithering.md | mantido | + Pillow e Lua no SKILL.md § Tooling |
| 26 | Erros de dither (FS em arte, aleatório, na silhueta, em sprite minúsculo) | cds | reference/dithering.md | mantido | íntegro |
| 27 | Teoria de cor prática (complementar, análoga, triádica, split) | cds palettes | reference/palettes-and-ramps.md | mantido | íntegro |
| 28 | Tabela de humor → paleta | cds palettes | reference/palettes-and-ramps.md | mantido | íntegro |
| 29 | Tabela de paletas restritas (DMG, PICO-8, DB16/32, AAP-64, NES, C64, EGA, Resurrect, Sweetie) | cds palettes | reference/palettes-and-ramps.md | mantido | íntegro |
| 30 | Trade-offs de nº de cores; 32–48 por projeto, ~16 por cena | cds palettes | SKILL.md § Palette size guide | fundido | junto com os tamanhos por hardware do pixel-plugin |
| 31 | Hue shifting: regra frio na sombra/quente na luz, exemplos hex | cds palettes | SKILL.md § Shading + reference | mantido | + croma mantido na sombra |
| 32 | Rampas exemplo (folhagem, pedra, pele, água) | cds palettes | reference/palettes-and-ramps.md | mantido | íntegro |
| 33 | Convenções de palette swap (variantes, facções, status, hora, flash de dano) | cds palettes | reference/palettes-and-ramps.md | mantido | íntegro |
| 34 | Swap por modo indexado vs shader de troca | cds palettes | reference/palettes-and-ramps.md | mantido | íntegro |
| 35 | Fluxo dia/noite (4 passos, emissivos fora) | cds palettes | reference/palettes-and-ramps.md | mantido | íntegro |
| 36 | Formatos de paleta (.gpl, .ase, .pal, .json, .hex, .png) | cds palettes | reference/palettes-and-ramps.md | mantido | `pixel_audit.py` lê .hex e .gpl |
| 37 | Erros de paleta (cores demais, sem reuso, sem hue shift, buraco de meio-tom, outline preto, sombra sem croma, supersaturado) | cds palettes | reference + SKILL.md § Anti-patterns | mantido | "puxe 20% do máximo" explicitado |
| 38 | Receitas de hue shift: pele, folhagem, pedra, água, fogo, tecido, metal | cds hue-shift-recipes | reference/palettes-and-ramps.md | mantido | íntegro |
| 39 | Dica prática no picker (−30% L, +20° frio; +20% L, +15° quente) | cds hue-shift-recipes | reference/palettes-and-ramps.md | mantido | íntegro |
| 40 | Quando não hue-shiftar (monocromo, PICO-8, alto contraste) | cds hue-shift-recipes | reference/palettes-and-ramps.md | mantido | íntegro |
| 41 | Erros de hue shift (sem, exagerado, sombra cinza, rampas descoordenadas) | cds hue-shift-recipes | reference/palettes-and-ramps.md | mantido | íntegro |
| 42 | Paletas Lospec: hardware (DMG, Pocket, NES, C64, MSX/EGA, CGA) | cds lospec | reference/palettes-and-ramps.md | mantido | íntegro |
| 43 | Paletas indie (PICO-8 + secreta, DB16/32, Resurrect, Endesga, Sweetie, AAP-64, Vinik24, Pear36, Apollo) | cds lospec | reference/palettes-and-ramps.md | mantido | íntegro; títulos de jogos comerciais viraram descrições genéricas |
| 44 | Tabela de escolha por nº de cores; workflow Lospec em 5 passos | cds lospec | reference/palettes-and-ramps.md | mantido | íntegro |
| 45 | "Modifique, não substitua" / "não reinvente" | cds lospec | reference + SKILL.md Workflow passo 2 | mantido | virou regra do passo 2 |
| 46 | Identidade e filosofia (cada pixel justifica; 1x zoom; menos cores/frames) | omer pixel-art | SKILL.md introdução | melhorado | persona trocada por princípios verificáveis |
| 47 | Cicatrizes (detalhe que vira 2 px, walk de 12 frames, emendas de tile, halo de AA, 32 vs 16 px, dither demais) | omer pixel-art + sprites | SKILL.md § Anti-patterns | generalizado | cada cicatriz virou anti-padrão com remédio em sharp-edges |
| 48 | Opiniões fortes (pillow amador; subpixel é cor; outline define o jogo) | omer pixel-art | SKILL.md § Subpixel, Workflow passo 6 | melhorado | viraram regras |
| 49 | Sistema de referências: patterns para criar, sharp_edges para diagnosticar, validations para revisar | omer | SKILL.md § Reference map | mantido | tabela "leia quando" |
| 50 | Pattern: Pixel Cluster Control | omer pixel-art | reference/craft-patterns.md parte 1 | mantido | íntegro |
| 51 | Pattern: Hue Shifting in Limited Palettes | omer pixel-art | reference/craft-patterns.md | mantido | íntegro |
| 52 | Pattern: Dithering Patterns | omer pixel-art | reference/craft-patterns.md | mantido | íntegro |
| 53 | Pattern: Subpixel Animation | omer pixel-art | reference/craft-patterns.md | mantido | íntegro |
| 54 | Pattern: Selective Outlining | omer pixel-art | reference/craft-patterns.md | mantido | íntegro; títulos de jogos comerciais viraram descrições genéricas |
| 55 | Pattern: Retro Hardware Constraints | omer pixel-art | reference/craft-patterns.md | mantido | íntegro; títulos de jogos comerciais viraram descrições genéricas |
| 56 | Pattern: HD-2D Technique | omer pixel-art | reference/craft-patterns.md | mantido | íntegro; títulos de jogos comerciais viraram descrições genéricas |
| 57 | Pattern: Tileset Design and Autotiling | omer pixel-art | reference/craft-patterns.md | mantido | aprofundado na skill `tilesets-and-maps` |
| 58 | Pattern: Character Sprite Proportions | omer pixel-art | reference/craft-patterns.md | mantido | íntegro; títulos de jogos comerciais viraram descrições genéricas |
| 59 | Pattern: Animation Frame Economy | omer pixel-art | reference/craft-patterns.md | mantido | aprofundado na skill `sprite-animation` |
| 60 | Anti-patterns: Pillow, Banding, Too Many Colors, Mixed Scales, Auto AA, Outline-to-BG AA, Frame Count Obsession, Thin Protrusions, Insufficient Contrast, Doubles in Lines | omer pixel-art | reference/craft-patterns.md + SKILL.md lista | mantido | cada um listado no resumo do SKILL.md |
| 61 | Pattern: Character Sprite Structure | omer sprites | reference/craft-patterns.md parte 2 | mantido | íntegro |
| 62 | Pattern: Walk Cycle Animation | omer sprites | reference/craft-patterns.md | mantido | íntegro |
| 63 | Pattern: Color Palette Design | omer sprites | reference/craft-patterns.md | mantido | íntegro |
| 64 | Pattern: Tileset Design | omer sprites | reference/craft-patterns.md | mantido | íntegro |
| 65 | Pattern: Sprite Sheet Export | omer sprites | reference/craft-patterns.md | mantido | íntegro |
| 66 | Pattern: Attack Animation | omer sprites | reference/craft-patterns.md | mantido | íntegro |
| 67 | Anti-patterns: Too Much Detail, Pillow, Wrong Aspect Pixels, AA to BG, Inconsistent Scale, Frame Count, Ignoring Silhouette | omer sprites | reference/craft-patterns.md + SKILL.md | mantido | silhueta virou passo 3 do workflow |
| 68 | Sharp edge: rotation-breaks-pixels | omer pixel-art | reference/sharp-edges.md | mantido | + regra no SKILL.md |
| 69 | Sharp edge: mixed pixel resolutions | omer pixel-art | reference/sharp-edges.md | mantido | íntegro |
| 70 | Sharp edge: non-integer scaling (2 fontes) | omer pixel-art + sprites | reference/sharp-edges.md | mantido | íntegro nas duas partes |
| 71 | Sharp edge: software AA infecting art | omer pixel-art | reference/sharp-edges.md | mantido | `pixel_audit.py` detecta alfa parcial |
| 72 | Sharp edge: color count exploding (2 fontes) | omer | reference/sharp-edges.md | mantido | `--max-colors` automatiza |
| 73 | Sharp edge: subpixel jitter | omer pixel-art | reference/sharp-edges.md | mantido | íntegro |
| 74 | Sharp edge: too much dithering | omer pixel-art | reference/sharp-edges.md | mantido | íntegro |
| 75 | Sharp edge: Aseprite export settings | omer pixel-art | reference/sharp-edges.md | mantido | íntegro |
| 76 | Sharp edge: character slides instead of walking | omer pixel-art | reference/sharp-edges.md | mantido | íntegro |
| 77 | Sharp edges: pillow flat, AA halos, speed vs game feel, outline thickness, wrong export format | omer sprites | reference/sharp-edges.md parte 2 | mantido | íntegro; títulos de jogos comerciais viraram descrições genéricas |
| 78 | Validations: AA disabled, non-integer scale, rotation, Phaser config, color count, JPEG, frame duration, Canvas 2D, spritesheet dims, position rounding, image-rendering, WebGL linear, Unity filter, Godot filter | omer pixel-art | reference/validations.md parte 1 | mantido | regras de imagem automatizadas no script |
| 79 | Validations: rendering mode, integer scaling, sheet config, timing, PNG, no JPEG, frame sizes, loop | omer sprites | reference/validations.md parte 2 | mantido | íntegro |
| 80 | Description com gatilhos (dithering, Bayer, FS, palette, reduce colors, shading, AA, ramp, polish, NES/GB/C64/PICO-8, metal/fabric/stone/wood, professional) | pixel-plugin | frontmatter | fundido | todos presentes |
| 81 | allowed-tools mcp__aseprite__* | pixel-plugin | § Tooling | generalizado | MCP opcional + alternativas sem MCP |
| 82 | Dithering: quando usar; ordered vs error diffusion; padrões (xadrez, Bayer 2/4/8, FS) | pixel-plugin | SKILL.md § Dithering + reference/dithering.md | fundido | divergência FS (ver decisões) |
| 83 | Quantização e fluxo de otimização de paleta (4 passos) | pixel-plugin | § Request recipes | melhorado | + auditoria após quantizar |
| 84 | Tamanhos de paleta por hardware (4/8/16/32/64/256) | pixel-plugin | § Palette size guide | fundido | unido aos trade-offs do cds |
| 85 | Teoria: rampas, hue shift, saturação nos meios-tons, contraste | pixel-plugin | § Shading styles | mantido | íntegro |
| 86 | Tipos de sombreamento: flat, cell, soft, clusters | pixel-plugin | § Shading styles | mantido | em tabela |
| 87 | Workflow de sombreamento em 7 passos (inclui luz refletida) | pixel-plugin | Workflow passo 5 | fundido | critério de pronto (cobrir lados) |
| 88 | Erros de sombra (preto puro, branco puro, sem hue shift, pillow) | pixel-plugin | § Shading + Anti-patterns | mantido | íntegro |
| 89 | AA: quando sim/não, técnica manual em 5 passos, automático com cautela | pixel-plugin | árvore + § Request recipes | fundido | ver decisões |
| 90 | HSV, criação de rampa de 5 cores, harmonias (mono, análoga, complementar, triádica) | pixel-plugin | reference/palettes-and-ramps.md + SKILL.md | mantido | íntegro |
| 91 | Workflows 1–4 (reduzir com dither, sombrear auto/manual, suavizar bordas, converter para paleta retrô) | pixel-plugin | § Request recipes | melhorado | independentes de ferramenta |
| 92 | Aviso quantize_palette vs set_palette | pixel-plugin | § Tooling | melhorado | generalizado para todo editor |
| 93 | Padrões 2 cores (xadrez, 25%, 75%), Bayer 2x2/4x4 | pixel-plugin | reference/dithering.md | mantido | íntegro |
| 94 | Detalhes técnicos (2–256 cores, modos RGB/indexado/grayscale, tempos) | pixel-plugin | § Errors + reference/palettes-and-ramps.md | mantido | tempos mantidos como referência de ordem de grandeza |
| 95 | Padrões Quick Polish, Retro Conversion, Smooth Gradient | pixel-plugin | § Request recipes | mantido | íntegro |
| 96 | Integração creator → animator → exporter | pixel-plugin | introdução | generalizado | nomes das nossas skills |
| 97 | Error handling (quantize, dither, paleta) | pixel-plugin | § Errors and edge cases | mantido | + caso de AA em fundo variado |
| 98 | Success indicators | pixel-plugin | § Verification | melhorado | + comando de auditoria com exit code |
| 99 | reference.md: algoritmos Bayer e difusão de erro (FS, Atkinson etc.) | pixel-plugin | reference/dithering.md parte 3 | mantido | íntegro |
| 100 | reference.md: rampas suaves, sombreamento de metal e tecido | pixel-plugin | reference/palettes-and-ramps.md | mantido | íntegro |
| 101 | reference.md: paletas clássicas NES, Game Boy, SNES, C64 com hex | pixel-plugin | reference/palettes-and-ramps.md | mantido | íntegro; títulos de jogos comerciais viraram descrições genéricas |
| 102 | reference.md: AA de 1 px, 2 px, seletivo | pixel-plugin | reference/antialiasing.md | mantido | íntegro |
| 103 | reference.md: luz top-left, top-down, rim, múltiplas | pixel-plugin | reference/palettes-and-ramps.md | mantido | íntegro |
| 104 | reference.md: texturas com dither (pedra, metal, tecido, madeira) | pixel-plugin | reference/palettes-and-ramps.md | mantido | íntegro |
| 105 | reference.md: benchmarks de desempenho | pixel-plugin | reference/palettes-and-ramps.md | mantido | íntegro |
| 106 | reference.md: erros e correções (pillow, preto puro, banding, over-AA) | pixel-plugin | reference/palettes-and-ramps.md | mantido | íntegro |
| 107 | reference.md: exemplos hex de harmonias | pixel-plugin | reference/palettes-and-ramps.md | mantido | íntegro |
| 108 | dithering-patterns.md: 50% (xadrez, diagonal, crosshatch), 25%, 75%, 3 cores, Bayer 2/4/8 | pixel-plugin | reference/dithering.md parte 2 | mantido | íntegro |
| 109 | dithering-patterns.md: artísticos (hatching, cross, stippling, linhas, tijolo, tecido) | pixel-plugin | reference/dithering.md parte 2 | mantido | íntegro |
| 110 | dithering-patterns.md: estilos NES, Game Boy, SNES; guia de seleção; tabela de mistura; notas | pixel-plugin | reference/dithering.md parte 2 | generalizado | chamadas MCP sem prefixo, marcadas opcionais |
| 111 | examples.md: exemplos 1–4 (FS, Bayer, retrô, sutil) | pixel-plugin | reference/worked-examples.md | generalizado | chamadas como pseudocódigo sem prefixo; títulos de jogos comerciais viraram descrições genéricas |
| 112 | examples.md: exemplos 5–7 (quantização, paleta unificada, palette swap) | pixel-plugin | reference/worked-examples.md | generalizado | idem |
| 113 | examples.md: exemplos 8–10 (cell, soft, oclusão ambiente) | pixel-plugin | reference/worked-examples.md | generalizado | idem |
| 114 | examples.md: exemplos 11–12 (AA de borda, AA seletivo) | pixel-plugin | reference/worked-examples.md | generalizado | idem |
| 115 | examples.md: exemplos 13–15 (rascunho a polido, retrô, indie moderno) e resumo | pixel-plugin | reference/worked-examples.md | generalizado | idem; títulos de jogos comerciais viraram descrições genéricas |
| 116 | Dithering em sRGB linear (exemplo amarelo sobre azul) | color-expert SKILL.md | reference/color-for-pixel-artists.md + SKILL.md | mantido | com atribuição |
| 117 | Palette cycling com rampa perceptualmente uniforme | color-expert SKILL.md | reference/color-for-pixel-artists.md | mantido | com atribuição |
| 118 | Paletas para pixel art (técnica) | color-expert | reference/color-for-pixel-artists.md | mantido | íntegro com atribuição CC-BY |
| 119 | Pixel Parmesan: teoria de cor para pixel artists | color-expert | reference/color-for-pixel-artists.md | mantido | íntegro |
| 120 | Kensler: geração de paleta, mapeamento e dithering | color-expert | reference/color-for-pixel-artists.md | mantido | íntegro |
| 121 | Color cycling em paleta indexada | color-expert | reference/color-for-pixel-artists.md | mantido | íntegro; títulos de jogos comerciais viraram descrições genéricas |
| 122 | Script: inexistente nas fontes | — | scripts/pixel_audit.py + test | melhorado | auditoria stdlib (cores, alfa parcial, fora da paleta, upscale) com 7 testes |

## Melhorias
- Fluxo único de 9 passos com critério de pronto e auditoria automática (`scripts/pixel_audit.py`, só stdlib, Windows/macOS/Linux, testado com `python -m unittest`).
- Funciona sem o MCP do Aseprite: tabela de ferramentas (editor, Aseprite CLI/Lua, Pillow, script próprio) e MCP como opção.
- Receitas por pedido ("reduzir a N cores", "deixar retrô", "suavizar bordas") independentes de ferramenta.
- Tabela "leia quando" para as 8 referências.

## Decisões de fusão
- Cinco fontes de fundamentos (cds fundamentals + palettes, omer pixel-art + pixel-art-sprites, pixel-plugin professional) cobrem a mesma teoria: viraram uma skill. As partes de criação, animação, tiles e exportação ficam nas skills irmãs do roadmap.
- Divergência sobre Floyd-Steinberg: pixel-plugin o recomenda para gradientes; cds e omer o rejeitam em arte autoral. Fica: FS para **conversão de imagem**, ordenado/manual para arte desenhada — as duas posições estão nas referências.
- Divergência sobre AA automático: pixel-plugin aceita "com cautela", cds diz que nenhum presta. Fica: manual por padrão; automático só como rascunho a revisar.
- color-expert é uma skill geral de cor (centenas de referências); só as partes de pixel art entram aqui. O restante não pertence a esta skill e é candidato a uma skill própria de teoria de cor (sugerido ao BACKLOG pelo relatório).
- As referências do omer foram mantidas inteiras (formato id/severidade/detecção) porque o formato é útil para revisão; a sobreposição com o cds está indicada na tabela.
