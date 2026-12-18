# Origem — sprite-export-and-upscale

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| willibrandon/pixel-plugin | skills/pixel-art-exporter (SKILL.md, examples.md, export-formats.md) + commands/pixel-export.md | dee3506 | MIT | base (formatos, layouts, JSON, engines) |
| curiositech/some_claude_skills | .claude/skills/pixel-art-scaler (SKILL.md, scripts/scale_epx.py, batch_scale.py, compare_algorithms.py, .claude-plugin/plugin.json) | d47e2e5 | MIT | fundida (upscaling edge-aware) |
| kyh/vibedgames | plugins/vibedgames/skills/aseprite (SKILL.md, references/aseprite-format-cheatsheet.md, references/inference-recipes.md, scripts/aseprite-inspect.mjs, scripts/_lib/asset-tools.mjs) | 5f3ae97 | MIT (repo; SKILL sem `license:`) | fundida (leitura de .ase/.aseprite sem Aseprite → JSON de engine; regras de export para Phaser) |

Cópias íntegras do pixel-plugin em `reference/` com cabeçalho de origem; ajustes: frontmatter retirado, título do comando `/pixel-export` virou "Quick export" e "Parse $ARGUMENTS" virou instrução genérica (a gramática `/pixel-export ...` ficou como exemplo de pedido). Os três scripts do scaler foram reescritos num único `scripts/sprite_export.py` (Pillow puro, sem numpy) com 19 testes (`python -m unittest discover -s scripts`, 19/19 OK no Windows).

Observação: o SKILL.md do scaler cita `scale_hqx.py`, `scale_xbr.py`, `references/*.md` e `assets/` que **não existem** no repositório da fonte. hqx/xBR foram cobertos pelos filtros `hqx`/`xbr` do ffmpeg e pelo py-super-xbr; o conteúdo prometido das references foi escrito em `reference/upscaling-algorithms.md`.

Decisão do dono (2026-11-12): títulos de jogos comerciais substituídos por descrições genéricas.

## Paridade
| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description e gatilhos (export, save, output, PNG, GIF, spritesheet, atlas, tile sheet, Unity/Godot/Phaser/Unreal/GameMaker, layouts, 2x/4x, upscale, pixel-perfect, JSON/XML, for web/game/itch.io, optimized) | pixel-plugin | frontmatter | fundido | + gatilhos do scaler; "for Twitter" → "for social media" (marca de terceiro); Unreal/XML cobertos pelo formato genérico |
| 2 | allowed-tools pixel-mcp (export_png, export_gif, export_spritesheet, get_sprite_info) | pixel-plugin | § Tooling | generalizado | MCP opcional; Aseprite CLI e script Pillow equivalentes |
| 3 | Capacidades: PNG, GIF, sheets, JSON, escala, transparência/fundo | pixel-plugin | § Tooling + § Workflow | mantido | tabela por ferramenta |
| 4 | Quando usar + gatilhos de exemplo | pixel-plugin | frontmatter + reference/pixel-mcp-exporter-workflow.md | mantido | íntegro |
| 5 | PNG: get_sprite_info primeiro; frame, layer, scale; fundo transparente/sólido | pixel-plugin | § Workflow 1–3 + § Tooling | mantido | numeração 0/1-based explicitada |
| 6 | GIF: verificar 2+ frames, tag, loop, escala; limite 256 cores; timing preservado; bordas de transparência; sugerir otimizar >1 MB | pixel-plugin | § GIF rules | melhorado | centissegundos, piso 20 ms, paleta exata global, alpha 1-bit com aviso |
| 7 | Sheets: layouts horizontal/vertical/grid/packed, padding, include_json | pixel-plugin | § Spritesheet rules + script `sheet` | melhorado | packed real (shelf) + trim com spriteSourceSize |
| 8 | Estrutura JSON (frames, spriteSourceSize, sourceSize, duration, meta) | pixel-plugin | script `--json aseprite-array` + export-formats.md | mantido | testado |
| 9 | Guia de layout por uso (CSS, mobile, Unity/Godot, Phaser/LibGDX) | pixel-plugin | § Workflow tabela de destino | fundido | por destino |
| 10 | Metadados por engine (Unity grid, Godot FPS, Phaser TexturePacker, genérico) | pixel-plugin | script `--json unity/godot/texturepacker/generic` | melhorado | Unity com rect bottom-left; Godot em segundos |
| 11 | Snippets Phaser `load.atlas`, Unity Sprite Editor | pixel-plugin | reference/pixel-mcp-exporter-workflow.md | mantido | íntegros |
| 12 | Quando escalar (retina 2x/4x, engine nativo, web 2x, print 4x+) | pixel-plugin | § Workflow tabela de destino | mantido | já objetivo na fonte; mantido íntegro |
| 13 | Boas práticas: só inteiro, nearest, escalar antes de exportar | pixel-plugin | § Workflow 4 + § Anti-patterns | mantido | já objetivo na fonte; mantido íntegro |
| 14 | Recomendações 1x/2x/4x/8x+ | pixel-plugin | tabela de destino | mantido | já objetivo na fonte; mantido íntegro |
| 15 | Workflows: sprite estático web, animação de jogo, ícones, GIF social, tileset | pixel-plugin | tabela de destino + workflow.md | mantido | íntegros |
| 16 | Integração Unity (settings, passos de import, código) | pixel-plugin | workflow.md + export-formats.md | mantido | ponte para `unity-2d` |
| 17 | Integração Godot (settings, AnimatedSprite, SpriteFrames) | pixel-plugin | workflow.md + export-formats.md | mantido | nota sobre segundos/FPS |
| 18 | Integração Phaser (atlas, anims.create) | pixel-plugin | workflow.md | mantido | já objetivo na fonte; mantido íntegro |
| 19 | Engine genérica (JSON simples, padrão de integração) | pixel-plugin | `--json generic` | mantido | já objetivo na fonte; mantido íntegro |
| 20 | Especificação PNG (RGBA 8 bits, sRGB, lossless) | pixel-plugin | export-formats.md | mantido | já objetivo na fonte; mantido íntegro |
| 21 | Especificação GIF e limitações; quando usar | pixel-plugin | § GIF rules + export-formats.md | mantido | já objetivo na fonte; mantido íntegro |
| 22 | Diagramas de layouts e dimensões | pixel-plugin | export-formats.md + workflow.md | mantido | já objetivo na fonte; mantido íntegro |
| 23 | Campos do frame (rotated, trimmed etc.) e meta com frameTags | pixel-plugin | script + workflow.md | mantido | `--tag nome:de-até:direção` |
| 24 | Padrões 1–6 (frame único, GIF completo, sheet de jogo, tag, multi-resolução, por layer) | pixel-plugin | § Tooling linhas + workflow.md | mantido | equivalentes CLI |
| 25 | Integração com creator/animator/professional | pixel-plugin | introdução | generalizado | `sprite-creation`, `sprite-animation`, `pixel-art-fundamentals` |
| 26 | Erros: caminho inválido, frame/tag inexistente, arquivo grande, limite de formato, escala não inteira | pixel-plugin | § Workflow 1, 3 + § GIF rules + CLI (`--factor`) | melhorado | script recusa fator inválido |
| 27 | Indicadores de sucesso e relatório ao usuário | pixel-plugin | § Workflow 5 + § Verification | melhorado | checklist com contagem de cores |
| 28 | Orientação pós-export | pixel-plugin | § Workflow 5 | mantido | já objetivo na fonte; mantido íntegro |
| 29 | examples.md: exemplos 1–4 (PNG simples, com fundo, escalado, por layer) | pixel-plugin | reference/pixel-mcp-exporter-examples.md | mantido | íntegros |
| 30 | examples.md: exemplos 5–7 (GIF básico, cores reduzidas, faixa de frames) | pixel-plugin | examples.md | mantido | já objetivo na fonte; mantido íntegro |
| 31 | examples.md: exemplos 8–11 (strip, grid+JSON, packed, tags) | pixel-plugin | examples.md | mantido | já objetivo na fonte; mantido íntegro |
| 32 | examples.md: exemplos 12–15 (Unity, Godot, Phaser JSON hash, animações separadas) e resumo | pixel-plugin | examples.md | mantido | Lua para uma sheet por tag em aseprite-cli.md |
| 33 | export-formats.md: transparência (alpha total, binária, nenhuma), fundos, profundidade de cor, compressão 0–9 | pixel-plugin | reference/export-formats.md | mantido | íntegro |
| 34 | export-formats.md: timing GIF, loops (NETSCAPE2.0), quantização, dithering, disposal, delta, checklist de tamanho, faixas de tamanho | pixel-plugin | export-formats.md + § GIF rules | mantido | já objetivo na fonte; mantido íntegro |
| 35 | export-formats.md: layouts detalhados e formatos JSON (Aseprite, TexturePacker, Unity, Godot) | pixel-plugin | export-formats.md + script | mantido | já objetivo na fonte; mantido íntegro |
| 36 | export-formats.md: nearest, por que bilinear/bicubic/Lanczos borram, fatores, pixel-perfect (coordenadas inteiras, viewport, filtro Point) | pixel-plugin | export-formats.md + § Anti-patterns | mantido | já objetivo na fonte; mantido íntegro |
| 37 | export-formats.md: exemplos de engine (Unity, Godot, Phaser, genéricos) | pixel-plugin | export-formats.md | mantido | já objetivo na fonte; mantido íntegro |
| 38 | Comando: formatos png/gif/sheet/json, opções scale, transparent, background, fps, loop, optimize, layout, padding, trim, format, include-layers | pixel-plugin | reference/quick-export-command.md + subcomandos do script | fundido | todas as opções têm flag no script ou no CLI |
| 39 | Comando: formatos JSON e usos; padrões de nome; dicas jogo/web/print/portfólio; erros; notas (sobrescreve sem aviso) | pixel-plugin | quick-export-command.md + § Workflow 3 | mantido | aviso de sobrescrita no fluxo |
| 40 | Description do scaler (EPX/Scale2x, hq2x/hq4x, xBR; NOT AI/foto/nearest simples) | curiositech | frontmatter + § Upscaling | fundido | nearest passa a ser o padrão para jogo (diverge, ver Decisões) |
| 41 | allowed-tools `python3`, `pip` | curiositech | § Tooling | generalizado | `python` (Windows) |
| 42 | metadata pairs-with (win31-pixel-art-designer, pixel-art-infographic-creator, native-app-designer) | curiositech | § Upscaling tabela (ícones, app icons) | generalizado | skills inexistentes aqui; o uso virou linha da tabela |
| 43 | Quando usar / não usar | curiositech | reference/upscaling-algorithms.md § Use | mantido | já objetivo na fonte; mantido íntegro |
| 44 | EPX: como funciona, quando usar, histórico | curiositech | upscaling-algorithms.md | melhorado | regras oficiais de Mazzoleni em pseudocódigo; títulos de jogos comerciais viraram descrições genéricas (só o estúdio do histórico do EPX) |
| 45 | hqx: padrões 256, YUV, quando, histórico | curiositech | upscaling-algorithms.md | mantido | execução real via ffmpeg `hqx` |
| 46 | xBR/Super-xBR | curiositech | upscaling-algorithms.md | mantido | ffmpeg `xbr` + py-super-xbr |
| 47 | Anti-padrão nearest para display (com linha do tempo e exceção) | curiositech | upscaling-algorithms.md § Anti-patterns | mantido | exceção ampliada para assets de jogo |
| 48 | Anti-padrão IA para pixel art + tabela por tipo de fonte | curiositech | upscaling-algorithms.md + § Anti-patterns | mantido | já objetivo na fonte; mantido íntegro |
| 49 | Anti-padrão algoritmo errado + tabela por contexto; "compare sempre" | curiositech | § Upscaling + upscaling-algorithms.md | mantido | já objetivo na fonte; mantido íntegro |
| 50 | Quick start (pip, scale_epx, hqx, xbr, batch, compare) | curiositech | § Tooling + § Upscaling | melhorado | um script; pasta de entrada = lote |
| 51 | Árvore de decisão e fluxo típico em 5 passos | curiositech | upscaling-algorithms.md | mantido | + ramo "vai para o jogo → nearest" |
| 52 | Tabela de scripts; CLI `--help`, alpha, erros, progresso | curiositech | scripts/sprite_export.py | fundido | progresso `[i/n]`, lote continua após falha, código de saída 1 |
| 53 | Espaço de cor por algoritmo; tratamento de transparência | curiositech | upscaling-algorithms.md | melhorado | transparentes com RGB diferente comparam iguais; nota de alpha no ffmpeg |
| 54 | Benchmarks M4 Max e regra de bolso | curiositech | upscaling-algorithms.md | mantido | hardware nomeado como na fonte (M4 Max); tempo do nosso script |
| 55 | Validação (identify, open, compare) e problemas comuns | curiositech | upscaling-algorithms.md § Validating | melhorado | comandos Windows/macOS/Linux e Pillow |
| 56 | Links de pesquisa (Wikipedia, scale2x.it, hqx, py-super-xbr) | curiositech | upscaling-algorithms.md § Sources | mantido | + página do algoritmo e filtros do ffmpeg |
| 57 | References e assets citados (inexistentes na fonte) | curiositech | upscaling-algorithms.md | generalizado | conteúdo escrito; amostras de teste viraram testes unitários |
| 58 | Changelog 2026-02-05 | curiositech | esta ORIGEM | mantido | histórico fica no git |
| 59 | scale_epx.py: scale2x_epx | curiositech | `scale2x()` | melhorado | condição oficial (`B!=H e D!=F`), testada |
| 60 | scale_epx.py: scale3x "simplificado" | curiositech | `scale3x()` | melhorado | regra AdvMAME3x completa; a da fonte gerava cantos errados |
| 61 | scale_epx.py: conversão RGBA, PNG optimize/compress 9, mkdir de saída, validação de entrada | curiositech | `cmd_scale` | mantido | já objetivo na fonte; mantido íntegro |
| 62 | batch_scale.py: lote, `--double` para 4x, aviso 3x+double, resumo com tempos | curiositech | `scale DIR DIR --method scale4x` | fundido | ordenação natural; método nomeado no lugar de flag |
| 63 | compare_algorithms.py: original, nearest, EPX 2x, EPX 4x, tempos, legenda, HTML pixelated | curiositech | `compare` | melhorado | + Scale3x, mesmo tamanho de exibição, xadrez de transparência, modo escuro, UTF-8 (cp1252 no Windows) |
| 64 | plugin.json (nome, description) | curiositech | frontmatter | fundido | já objetivo na fonte; mantido íntegro |
| 65 | Description: parse de .ase/.aseprite (layers, cels, tags, slices, paletas, tilesets) em JSON, durações e bounds para engines | vibedgames SKILL | frontmatter + § Tooling (linha "Read a .ase") | fundido | gatilhos "parse .aseprite", "createFromAseprite", "frame durations", "slices to hitboxes" |
| 66 | Ler e verificar o arquivo, sem expectativas fixas; dizer o que sabe e o que supôs | vibedgames SKILL | reference/aseprite-inference.md intro | melhorado | `ase_to_engine.py` materializa as suposições em `assumptions[]` |
| 67 | Perguntas antes de inferir (autoria × render; pixels × estrutura; modo de cor) | vibedgames SKILL | aseprite-inference.md § Before inferring | mantido | já ideal |
| 68 | Princípios: chunk-driven, tempo por frame, modos de decodificação separados | vibedgames SKILL | aseprite-inference.md § Core principles | mantido | já ideal |
| 69 | Quick start: localizar a pasta da skill (`CLAUDE_SKILL_DIR`, `.agents/skills`, `vg init`) | vibedgames SKILL | aseprite-inference.md § Quick start | generalizado | `<skill>` genérico, sem variável de host nem CLI `vg` |
| 70 | `aseprite-inspect.mjs --json`, `--decode-cels`, `--pretty`, `--max-decompress-mib` (64) | vibedgames SKILL + script | aseprite-inference.md § Quick start | melhorado | + `--palette-entries`, `--treat-index0-transparent`, códigos de saída, nota de UTF-16 no PowerShell 5.1 |
| 71 | O que dá para inferir só com estrutura (frames, layers, cels, tags, slices, tilesets, paletas, user data) | vibedgames SKILL | aseprite-inference.md § What you can infer | melhorado | + perfil de cor e arquivos externos, que o parser também lê |
| 72 | Com `--decode-cels`: bounds justos, detecção de frame vazio, dicas de empacotamento | vibedgames SKILL | aseprite-inference.md § What you can infer + scripts/ase_to_engine.py | melhorado | o parser só entrega bounds por cel; união por frame e frames vazios agora são calculados de fato (testado) |
| 73 | Workflow 1: metadados de engine (frames, layers, tags, slices, frameMs); ordem por z-index; validar pé contra alpha do PNG exportado | vibedgames SKILL | aseprite-inference.md workflow 1 + ase_to_engine.py | melhorado | "via asset-pipeline" (skill do plugin) → checagem genérica; gerador pronto |
| 74 | Workflow 2: depurar "por que está invisível" (visibilidade, opacidade, cel linkado, índice transparente) | vibedgames SKILL | aseprite-inference.md workflow 2 | melhorado | + grupo oculto |
| 75 | Workflow 3: slices → hitboxes/âncoras; pivot ou fallback registrado | vibedgames SKILL | aseprite-inference.md workflow 3 + ase_to_engine.py `pivotSource` | melhorado | fallback escolhível (`--pivot-fallback`) e registrado |
| 76 | Export para Phaser: `aseprite -b` → png+json, `load.aseprite`, `createFromAseprite` | vibedgames SKILL | aseprite-inference.md § Exporting for Phaser + SKILL tabela de destino | fundido | nova linha "Phaser animated sprite" na tabela de destinos |
| 77 | Esconder camadas de editor com Lua, não `--ignore-layer`; nomes usuais | vibedgames SKILL + recipes §9 | aseprite-inference.md § Phaser + SKILL anti-padrões | melhorado | nota sobre camadas dentro de grupos e que o script não salva o arquivo |
| 78 | Frame 0 costuma ser espaçador vazio: tirar do tag ou do export | vibedgames SKILL + recipes §9 | aseprite-inference.md § Phaser + `assumptions[]` | melhorado | detecção automática com aviso |
| 79 | `--format json-array`, packed ou rows, sem `--trim` (frames por índice; trim faz o pé derivar) | vibedgames SKILL + recipes §9 | aseprite-inference.md § Phaser + SKILL tabela de destino | melhorado | divergência com a linha antiga "Phaser: packed + trim" resolvida (ver Decisões) |
| 80 | Animações a partir das `duration` por frame; anims manuais sem `frameRate` | vibedgames SKILL | aseprite-inference.md § Phaser | mantido | já ideal |
| 81 | Nunca `duration` em `play()`; usar `anims.timeScale`; ponteiro à skill `phaser` | vibedgames SKILL | aseprite-inference.md § Phaser + SKILL anti-padrões | generalizado | skill `phaser` do plugin não existe aqui: regra trazida inteira |
| 82 | Anti-padrões (speed autoritativo, paleta sempre 256, falhar em chunk desconhecido, descomprimir tudo, indexado como RGBA, ignorar cel linkado, grupo de UI = render, autoria × render) | vibedgames SKILL | aseprite-inference.md § Anti-patterns | mantido | em tabela crença × realidade |
| 83 | Lista de referências e scripts | vibedgames SKILL | aseprite-inference.md intro | mantido | + `ase_to_engine.py` |
| 84 | Cheatsheet: estrutura, header de 128 bytes (frames, tamanho, colorDepth, flags 1/2/4, speed, transparentIndex) | vibedgames cheatsheet | reference/aseprite-format-cheatsheet.md | mantido | cópia íntegra |
| 85 | Cheatsheet: header de frame (bytes, magic 0xF1FA, chunkCount antigo/novo, duração) | vibedgames cheatsheet | aseprite-format-cheatsheet.md | mantido | cópia íntegra |
| 86 | Cheatsheet: regra do chunk (tamanho inclui 6 bytes; pular desconhecido) | vibedgames cheatsheet | aseprite-format-cheatsheet.md | mantido | cópia íntegra |
| 87 | Cheatsheet: tipos de chunk 0x2004/2005/2018/2022/2019/2023/2020/2006 | vibedgames cheatsheet | aseprite-format-cheatsheet.md | melhorado | + chunks de paleta antigos não lidos, flags de layer, link para a spec oficial |
| 88 | Cheatsheet: tipos de cel 0-3 | vibedgames cheatsheet | aseprite-format-cheatsheet.md | mantido | cópia íntegra |
| 89 | Cheatsheet: zlib row-major, bpp por profundidade, comprimento esperado, bounds | vibedgames cheatsheet | aseprite-format-cheatsheet.md | mantido | cópia íntegra |
| 90 | Cheatsheet: armadilhas (duração variável, cels linkados, paleta parcial, 0xFFFF, tilemap não é RGBA) | vibedgames cheatsheet | aseprite-format-cheatsheet.md | melhorado | + magic do header 0xA5E0, direção/repeat de tag |
| 91 | Receita 1: timeline efetiva (fallback de speed só em 0 ms; raw × efetivo) | vibedgames recipes | aseprite-inference.md receita 1 + ase_to_engine.py | melhorado | implementado e testado (`rawDurationMs`) |
| 92 | Receita 2: caminhos de layer por childLevel; grupos não são pastas de render | vibedgames recipes | aseprite-inference.md receita 2 + ase_to_engine.py | melhorado | implementado e testado |
| 93 | Receita 3: ordem de render por layerIndex+zIndex, desempate zIndex | vibedgames recipes | aseprite-inference.md receita 3 + ase_to_engine.py `renderOrder` | melhorado | implementado |
| 94 | Receita 4: bounds justos (quando; alpha>0; índice ≠ transparente; heurística índice 0; união; dizer a origem) | vibedgames recipes | aseprite-inference.md receita 4 + ase_to_engine.py | melhorado | só camadas visíveis; `boundsSource` |
| 95 | Receita 5: cels linkados (post-pass no frame referenciado) | vibedgames recipes | aseprite-inference.md receita 5 + ase_to_engine.py | melhorado | também herda a posição do cel alvo (o parser só copiava bounds/dimensões) |
| 96 | Receita 6: tags → clips `{name, from, to, direction, repeat, frameMs[]}` | vibedgames recipes | aseprite-inference.md receita 6 + ase_to_engine.py | melhorado | direção em texto; clip "all" quando não há tags (registrado) |
| 97 | Receita 7: slices por frame (carregar a última chave), pivot ou fallback | vibedgames recipes | aseprite-inference.md receita 7 + ase_to_engine.py | melhorado | pivot convertido para espaço do sprite |
| 98 | Receita 8: tilemaps (IDs únicos, flips separados, ID 0 só vazio se a flag disser) | vibedgames recipes | aseprite-inference.md receita 8 | mantido | resumo vem de `decodedTilemapSummary` do parser |
| 99 | Receita 9: export Phaser headless (Lua, comando, checagens, load/play/timeScale) | vibedgames recipes | aseprite-inference.md § Exporting for Phaser | mantido | Lua e comando íntegros |
| 100 | Script `aseprite-inspect.mjs` (uso, argumentos, saída JSON) | vibedgames script | scripts/aseprite/aseprite-inspect.mjs | mantido | cópia íntegra; testes com .aseprite sintético (estrutura, decode, magic ruim, limite de descompressão) |
| 101 | `_lib/asset-tools.mjs` (build gerado: args, png, parser aseprite, presets de sprite, normalize-factory) | vibedgames script | scripts/aseprite/_lib/asset-tools.mjs | mantido | cópia íntegra do build (não editar); partes não usadas pelo inspector ficam por fidelidade ao upstream |

## Melhorias
- Uma só skill cobre "tirar do editor" e "aumentar": export sem MCP (Aseprite CLI, Lua, Pillow) com o MCP como opção.
- `sprite_export.py`: sheet (4 layouts, trim, padding, tags, 6 formatos JSON), GIF com paleta exata e aviso de alpha parcial, upscalers corretos, comparação HTML; 19 testes.
- Tabela por destino decide formato, escala e layout antes de exportar; checklist de verificação numérica.
- hqx/xBR realmente executáveis (ffmpeg), coisa que a fonte prometia sem entregar.
- Links para `animated-gif-creator` (GIF desenhado em código) e `pixel-art-in-code` (export de arte procedural) em vez de duplicar.
- Rodada 4b: leitura de `.ase/.aseprite` sem Aseprite (parser Node da vibedgames, vendorizado) + `ase_to_engine.py` novo (stdlib) que aplica as receitas de inferência e lista suposições; 7 testes novos com um `.aseprite` gerado byte a byte (sem binário no repo).
- Rodada 4b: regras de export para Phaser `createFromAseprite` (json-array, sem trim, Lua para esconder camadas, frame-espaçador, `timeScale`) na tabela de destinos e nos anti-padrões.

## Decisões de fusão
- Nearest vs edge-aware: o scaler diz que nearest "parece tosco"; o exporter diz que nearest é obrigatório. Ficou: nearest inteiro é o padrão para assets de jogo e entrega pixel-perfect; edge-aware só para cópias de exibição (ícones retina, promo). Motivo: Scale2x/hqx/xBR alteram a arte e a engine deve escalar a câmera.
- Três scripts do scaler → um script com subcomandos e sem numpy (o loop por pixel não usava vetorização; Pillow basta e reduz dependências).
- Formatos JSON do comando e do exporter unificados num só gerador; Unity ganhou retângulo com origem embaixo-esquerda porque o Sprite Editor usa essa origem.
- **Phaser com ou sem trim**: a linha antiga dizia "Phaser / web atlas: packed + trim"; a vibedgames mostra que, para animação com `createFromAseprite`, trim faz o pé derivar e o hash quebra a busca por índice. Ficaram duas linhas: sprite animado (json-array, sem trim) e atlas de quadros estáticos (hash, trim). Motivo: as duas regras estão certas, cada uma no seu caso.
- **Node em vez de portar para Python**: o parser é autocontido, MIT e testado upstream; portar 800 linhas criaria divergência. O complemento novo (`ase_to_engine.py`) é Python para casar com `sprite_export.py`, e lê o JSON do parser.
