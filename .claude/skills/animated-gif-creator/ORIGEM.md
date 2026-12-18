# Origem — animated-gif-creator

## Fontes

| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| anthropics/skills | skills/slack-gif-creator | ca45fc4 | Apache-2.0 (LICENSE.txt da pasta) | base, generalizada para qualquer destino |

## Paridade

| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description: GIFs para Slack, restrições, validação, conceitos | slack-gif-creator | SKILL.md (frontmatter) | generalizado | Slack vira um destino entre vários; + 8 gatilhos |
| 2 | Toolkit = conhecimento + utilitários | slack-gif-creator | SKILL.md (abertura) | mantido | mesma ideia, uma frase |
| 3 | Dimensões: emoji 128×128, mensagem 480×480 | slack-gif-creator | SKILL.md § Destination presets | mantido | tabela de presets |
| 4 | Parâmetros: FPS 10–30, cores 48–128, emoji < 3 s | slack-gif-creator | SKILL.md § Destination presets | mantido | na tabela |
| 5 | Core workflow (builder, frames, save) | slack-gif-creator | SKILL.md § Workflow 3 | melhorado | exemplo completo que roda (gradiente + bounce com easing) |
| 6 | Imagens enviadas: usar direto × inspiração | slack-gif-creator | SKILL.md § Workflow 1 e 3 | mantido | vira decisão do briefing |
| 7 | Primitivas PIL (ellipse, polygon, line, rectangle) | slack-gif-creator | SKILL.md § Workflow 3 | mantido | resumo das assinaturas |
| 8 | Não usar emoji fonts nem supor gráficos embutidos | slack-gif-creator | SKILL.md § Red flags | mantido | sinal de alerta |
| 9 | Linhas grossas (width ≥ 2) | slack-gif-creator | reference/craft.md | melhorado | verbatim + checklist |
| 10 | Profundidade (gradiente, camadas) | slack-gif-creator | reference/craft.md | melhorado | verbatim + checklist |
| 11 | Formas mais interessantes (brilho, anéis, glow, combinações) | slack-gif-creator | reference/craft.md | melhorado | verbatim + checklist |
| 12 | Cores (vibrantes, complementares, contraste, composição) | slack-gif-creator | reference/craft.md | melhorado | verbatim + checklist |
| 13 | Formas complexas (coração, floco de neve) | slack-gif-creator | reference/craft.md | mantido | verbatim |
| 14 | "Be creative and detailed" | slack-gif-creator | reference/craft.md | generalizado | "Slack GIF" → "GIF"; + checagem no tamanho real |
| 15 | GIFBuilder (add_frame, add_frames, save com num_colors/optimize_for_emoji/remove_duplicates) | slack-gif-creator | scripts/gifkit/gif_builder.py; SKILL.md § Utilities | melhorado | salva com Pillow (sem imageio/ffmpeg); emoji mode preserva a duração; sem caractere ✓ que quebrava console cp1252 no Windows |
| 16 | gif_builder: paleta global por amostragem, quantização com dither | slack-gif-creator | scripts/gifkit/gif_builder.py | mantido | lógica intacta, coberta por teste |
| 17 | gif_builder: deduplicate_frames(threshold 0.9995) | slack-gif-creator | scripts/gifkit/gif_builder.py | mantido | coberto por teste |
| 18 | gif_builder: clear() | slack-gif-creator | scripts/gifkit/gif_builder.py | mantido | sem mudança |
| 19 | Validators: validate_gif, is_slack_ready | slack-gif-creator | scripts/gifkit/validators.py | melhorado | `except:` nu → exceções específicas; + `validate_for` com presets e CLI com código de saída |
| 20 | Easing: interpolate + 7 nomes documentados (e os demais do módulo) | slack-gif-creator | scripts/gifkit/easing.py; SKILL.md § Utilities | melhorado | lista completa dos nomes; teste dos extremos 0 e 1 |
| 21 | Frame helpers (blank, gradient, circle, text, star) | slack-gif-creator | scripts/gifkit/frame_composer.py | mantido | cópia; usado no exemplo |
| 22 | Conceito Shake/Vibrate | slack-gif-creator | reference/animation-concepts.md | mantido | verbatim |
| 23 | Conceito Pulse/Heartbeat | slack-gif-creator | reference/animation-concepts.md | mantido | verbatim |
| 24 | Conceito Bounce | slack-gif-creator | reference/animation-concepts.md | mantido | verbatim |
| 25 | Conceito Spin/Rotate | slack-gif-creator | reference/animation-concepts.md | mantido | verbatim |
| 26 | Conceito Fade In/Out | slack-gif-creator | reference/animation-concepts.md | mantido | verbatim |
| 27 | Conceito Slide | slack-gif-creator | reference/animation-concepts.md | mantido | verbatim |
| 28 | Conceito Zoom | slack-gif-creator | reference/animation-concepts.md | mantido | verbatim |
| 29 | Conceito Explode/Particle Burst | slack-gif-creator | reference/animation-concepts.md | mantido | verbatim |
| 30 | Otimização só quando pedido; 5 estratégias + exemplo máximo | slack-gif-creator | SKILL.md § Optimization | mantido | mesma lista |
| 31 | Filosofia: fornece / não fornece | slack-gif-creator | SKILL.md (abertura) | mantido | condensado |
| 32 | Nota sobre uploads | slack-gif-creator | SKILL.md § Workflow 1 | mantido | no briefing |
| 33 | Combinar conceitos | slack-gif-creator | reference/animation-concepts.md § Seamless loops | mantido | + loop sem emenda e tempo em centésimos |
| 34 | Dependências (pillow, imageio, numpy; requirements.txt) | slack-gif-creator | SKILL.md § Workflow 2 | melhorado | só pillow + numpy (imageio/ffmpeg deixaram de ser necessários) |
| 35 | LICENSE.txt | slack-gif-creator | LICENSE-anthropics-skills.txt | mantido | cópia byte a byte |

## Melhorias

- Generalizada para qualquer destino com presets (`slack-emoji`, `slack-message`,
  `discord-emoji`, `web`) e CLI de validação com código de saída.
- Correções nos scripts: duração preservada no modo emoji (antes, cortar quadros sem
  baixar o fps acelerava a animação); saída sem caractere que quebra console Windows;
  `except:` nu removido; dependência de imageio/ffmpeg eliminada.
- 6 testes (`python -m unittest discover -s scripts`), rodados e verdes.
- Fluxo com critério de pronto, notas de loop sem emenda e de tempo de quadro.

## Decisões de fusão

- Fonte única. Os limites que não vêm da fonte (Discord, web) estão marcados para
  conferir na documentação atual do destino.
