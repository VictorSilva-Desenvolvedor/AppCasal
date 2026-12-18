# Origem — sprite-animation

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| willibrandon/pixel-plugin | skills/pixel-art-animator (SKILL.md, reference.md, examples.md) | dee3506 | MIT | base (frames, timing, tags, linked cels via MCP) |
| claude-dev-suite/claude-dev-suite | skills/gamedev/2d-art/animation-frames (+ quick-ref/) | 133ba99 | MIT | fundida (contagens, 3 batidas, bugs, layouts) |
| melodic-software/claude-code-plugins | plugins/pixel-art/skills/animate + reference/{craft-animation,engine-layouts,brief,backends,craft-static}.md + scripts/ + palettes/ + examples/{walker,campfire/hero_mz.py} | 45777be | MIT | fundida (brief com critérios, renderizador stdlib, kit procedural, layouts de engine) |

Cópias íntegras (MIT) com ajustes mecânicos relidos (28 linhas): `${CLAUDE_PLUGIN_ROOT}/…` → caminhos relativos à skill; `python3` → `python` (no Windows `python3` é o stub da loja); `/pixel-art:sprite` → `sprite-creation`, `/pixel-art:scene` → `tilesets-and-maps`; `palette.py` procura presets em `assets/palettes/`; links de irmãs do claude-dev-suite → nomes das nossas skills. `test_backends.py` ganhou um lançador `.cmd` para o Aseprite falso no Windows (shebang não executa lá): 4 testes falhavam, agora 32/32 passam.

## Paridade
| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description e gatilhos (animation, frames, keyframes, FPS, timing, duration, walk/run/idle/attack, jump, motion, loop, ping-pong, duplicate frame, linked cels…) | pixel-plugin animator | frontmatter | fundido | + gatilhos do melodic (RPG Maker, 4 direções, sprite sheet) e sintomas do cds (stiff, floaty, hitch) |
| 2 | allowed-tools pixel-mcp (add/delete/duplicate frame, duration, tags, link_cel, desenho) | pixel-plugin | § Tooling | generalizado | opção entre três caminhos |
| 3 | Conceitos: frame, duração (padrão 100 ms), tag, linked cel, direções forward/reverse/ping-pong | pixel-plugin | § Workflow passos 3 e 7 + reference/pixel-mcp-animator-workflow.md | mantido | íntegro na cópia |
| 4 | Frames 1-indexados, novos como cópia, não apagar o último | pixel-plugin | § Tooling | mantido | já objetivo |
| 5 | Contagens comuns (idle 2–4, walk 4–8, run 6–8, attack 3–6, jump 4–6) | pixel-plugin | § Frame counts | fundido | tabela única com cds e melodic |
| 6 | Conversões ms ↔ fps | pixel-plugin | § Frame counts | mantido | + piso de 20 ms em GIF (melodic) |
| 7 | Timing uniforme, variável, holds (ápice 200 ms, impacto) | pixel-plugin | § Workflow passo 6 + tabela | fundido | com faixas do cds e melodic |
| 8 | Tags: nome, de/até inclusivo, direção; exemplos idle/walk/attack | pixel-plugin | § Workflow passo 7 | mantido | + "frame sem tag é inútil para a engine" |
| 9 | Linked cels: quando usar, fluxo | pixel-plugin | § Workflow passo 3 | mantido | já ideal |
| 10 | Workflows 1–3 (walk 4 frames, idle 2 frames, multi-animação) | pixel-plugin | workflow.md | mantido | íntegros |
| 11 | Exemplos 1–4 (idle 2 frames, walk 4, ataque com timing variável, fundo linkado) | pixel-plugin | workflow.md | mantido | íntegros |
| 12 | Detalhes técnicos: numeração, limites de duração (1–65535 ms), tags sem limite e sobrepostas, cel linkado, performance | pixel-plugin | workflow.md | mantido | íntegros |
| 13 | Padrões: breathing idle, basic walk, run, jump | pixel-plugin | workflow.md + § Frame counts | mantido | íntegros |
| 14 | Integração (creator, professional, exporter) | pixel-plugin | introdução | generalizado | `sprite-creation`, `pixel-art-fundamentals`, `sprite-export-and-upscale` |
| 15 | Tratamento de erro e indicadores de sucesso | pixel-plugin | workflow.md + § Verification | melhorado | verificação por critério de pronto |
| 16 | reference.md: conversões, ciclos clássicos (walk 4, run 8, idle 2–4) | pixel-plugin | reference/pixel-mcp-animator-reference.md | mantido | íntegro |
| 17 | reference.md: princípios (timing, antecipação, follow-through, ease, arcos, squash) | pixel-plugin | reference.md + § Principles | mantido | íntegro |
| 18 | reference.md: limites de frames em NES, Game Boy, SNES | pixel-plugin | reference.md | mantido | íntegro |
| 19 | reference.md: diretrizes de contagem, nomes e organização de tags, direções de playback | pixel-plugin | reference.md | mantido | íntegro |
| 20 | reference.md: estratégias de linked cel, performance, padrões de timing (uniforme, hold first/last, rápido, buildup) | pixel-plugin | reference.md | mantido | íntegro |
| 21 | reference.md: export de sheet e integração Unity, Godot, Phaser, GameMaker | pixel-plugin | reference.md | mantido | export aprofundado em `sprite-export-and-upscale` |
| 22 | examples.md: breathing, moeda, piscar | pixel-plugin | reference/pixel-mcp-animator-examples.md | mantido | íntegros |
| 23 | examples.md: walk 4 e 8 frames, pulo, fundo estático, idle+walk+attack | pixel-plugin | examples.md | mantido | íntegros |
| 24 | Tabela de contagens com fps e tempo total (idle sutil/ativo, walk, run, sprint, jump, ataques, dano, morte) | cds | § Frame counts + reference/animation-frames-core.md | fundido | + notas sourced do melodic |
| 25 | "Números aproximados; pesado mais lento, criança mais rápida" | cds | § Frame counts | mantido | já objetivo |
| 26 | Cadência do walk: 2 contatos, 2 passagens, 8 chaves com espelho; 6 frames = remover os downs | cds | § Walk cycle | fundido | com nomes Saint11/Slynyrd |
| 27 | Antecipação, impacto (hitstop), recuperação; ataque leve em 5 frames | cds | § Frame counts + core.md | mantido | íntegro |
| 28 | Limites de squash/stretch em pixel (1–2 px sempre; 4+ cartoon; sem subpixel) | cds | § Principles | mantido | + massa constante (Saint11) |
| 29 | Loop sem emenda e teste F1–F8–F1 com onion skin | cds | § Cycle checks | mantido | já ideal |
| 30 | Timing constante vs com easing; exemplo de ataque pesado em ms | cds | § Workflow passo 6 + core.md | mantido | íntegro |
| 31 | Problema do subpixel na câmera e 3 soluções | cds | § Principles + core.md | mantido | distinguido da animação subpixel |
| 32 | Layouts: tags do Aseprite + JSON, TexturePacker, grade manual, atlas vs por frame | cds | § Sprite sheet layout | mantido | já objetivo |
| 33 | Bugs comuns (walk duro, pulo flutuante, hitch, contato inconsistente, shimmer, deriva, animação maior que a janela) | cds | § Anti-patterns + § Cycle checks | fundido | causa → correção |
| 34 | quick-ref walk: ciclo de 8, bob, braços, ajustes por personagem (pesado, leve, furtivo, confiante), espelho, easing, onion, teste, erros, contato | cds | reference/cds-walk-cycle-keyframes.md | mantido | íntegro |
| 35 | quick-ref ataque: duração da antecipação, checklist, poses (espada vertical/horizontal, soco, chute giratório, martelo, magia), princípios, telegrafia, cancelar, carregar, erros | cds | reference/cds-attack-anticipation.md | mantido | íntegro |
| 36 | USE WHEN / DO NOT USE (esqueletal → outra skill) | cds | frontmatter ("Not for skeletal") | generalizado | Unity → `unity-animation-and-camera` |
| 37 | Brief do animate (ciclos e propósito, direções, layout alvo; estender brief existente) | melodic | § Workflow passo 1 | mantido | critério de pronto |
| 38 | Planejar ciclos em tabela = rubrica da revisão; layout da engine vence a teoria | melodic | § Workflow passo 2 | mantido | já ideal |
| 39 | Autorar com gerador procedural; kit.py (presets, cabeça, cabelo, rampas, extra); exemplos blacksmith e hero_mz | melodic | § Workflow passo 4 + scripts/kit.py + examples/ | mantido | rodam com `python`; testes 32/32 |
| 40 | Espelhar só design simétrico; o kit sombreia depois do espelho | melodic | § Principles (Mirroring) | mantido | já ideal |
| 41 | PNG de outro backend: `render.py --snap` | melodic | assets/palettes/README.md + § Reference map | mantido | íntegro |
| 42 | Nomes de frame, `sheet.order`, `animations` com fps ou durations_ms | melodic | § Workflow passo 7 | mantido | já ideal |
| 43 | Render: backends.py + gallery.py; regra de backend (native por padrão) | melodic | § Tooling | mantido | caminhos relativos |
| 44 | Loop de revisão (preview.png, GIF mostra só o 1º frame, critérios pass/fail, checks do ciclo, orçamento 2–4) | melodic | § Workflow passo 8 + § Cycle checks | fundido | com checks do cds e validate expect do aseprite-ai-artist |
| 45 | Entrega (sheet 1x, JSON, GIFs, gallery; MZ `$<nome>.png`) | melodic | § Workflow passo 9 | mantido | já ideal |
| 46 | Next: scene | melodic | introdução | generalizado | `tilesets-and-maps` |
| 47 | Gotchas (GIF em centésimos, piso 20 ms; Read mostra 1º frame; subpixel exige rampas) | melodic | § Frame counts + § Tooling + § Principles | mantido | já objetivos |
| 48 | Frontmatter argument-hint / user-invocable / metadata | melodic | — | generalizado | chaves de plugin; o fluxo cobre os argumentos (personagem, ciclos, direções, engine) |
| 49 | craft-animation: geral (chaves, cortar frames, clusters, contagens consistentes) | melodic | reference/craft-animation.md + SKILL | mantido | íntegro |
| 50 | craft-animation: idle, walk, run, attack, jump, hurt, death, squash, smears, subpixel, direções, espelho, iso 2:1 | melodic | craft-animation.md + § Frame counts + § Principles | mantido | íntegro; resumo no SKILL |
| 51 | craft-animation: divergência Saint11 vs Slynyrd sobre a pose mais alta | melodic | craft-animation.md + Decisões | mantido | decisão registrada |
| 52 | engine-layouts.md (MZ personagens/battlers, U2U, Aseprite json, Godot, PICO-8, Pyxel, registros de verificação) | melodic | reference/engine-layouts.md | mantido | íntegro |
| 53 | brief.md (campos, defaults, critérios de pronto, arquivo, revisão, entrevista opcional) | melodic | reference/brief.md + passo 1 | mantido | íntegro |
| 54 | backends.md (contrato de artefato, regra de seleção, native, Aseprite CLI, demais adapters) | melodic | reference/backends.md | mantido | íntegro |
| 55 | craft-static.md (referenciado pelo brief) | melodic | reference/craft-static.md | mantido | íntegro |
| 56 | palettes/ (README, pico-8, nes, game-boy, retro-8-bit, deep-sea, cosmic-space) | melodic | assets/palettes/ | mantido | caminho ajustado em palette.py |
| 57 | scripts render, palette, backends, aseprite_backend, image_pipeline, gallery, kit + testes | melodic | scripts/ | melhorado | correção de teste no Windows |
| 58 | evals (an-mz-walker-dollar, animate/evals.json), probes/animate.json, prerequisites.* | melodic | § Cycle checks + § Verification | generalizado | infraestrutura de teste do plugin; as asserções viraram checks (kit usado, `$` no nome, backends rodaram) |
| 59 | Fluxo e regras do animate do aseprite-ai-artist (contact/down/pass/up, storyboard, look nas chaves) | aseprite-ai-artist (via `sprite-creation`) | § Workflow + § Walk cycle | fundido | a cópia íntegra vive em `sprite-creation` (reference/modes/animate.md e rules 40–47) |

## Melhorias
- Três caminhos de ferramenta (pixel-mcp, aseprite-ai-artist, nenhum MCP com renderizador stdlib testado) com a mesma sequência de 9 passos e critérios de pronto.
- Tabela única de contagens/tempos reconciliando três fontes, com piso de GIF e conversões.
- Checklist de revisão de ciclo fundindo cds (loop, deriva, janela de gameplay), melodic (contato/passagem, bob, volume) e aseprite-ai-artist (`validate expect`).
- Testes do backend passam no Windows.

## Decisões de fusão
- As três fontes fazem a mesma coisa (animar frame a frame) com ferramentas diferentes: viraram uma skill com três caminhos de ferramenta; cópias íntegras em `reference/`.
- Pose mais alta do walk: Saint11 diz "up", Slynyrd e aseprite-ai-artist dizem "pass", cds diz "up position". Mantido "up = subindo após o impulso" e "passing = pernas juntas" sem afirmar qual é a mais alta, como o próprio melodic faz; a tabela da fonte fica em `craft-animation.md`.
- Idle: pixel-plugin usa 500 ms por frame; melodic 150–250 ms (julgamento). Faixa 150–500 ms, com hold no frame baixo.
- O kit procedural e o renderizador vêm do melodic (stdlib, sem dependência) em vez de escrever um novo: já tinham testes.
- O workflow `animate` do aseprite-ai-artist não foi duplicado aqui: está íntegro em `sprite-creation` e é citado pelo nome.
