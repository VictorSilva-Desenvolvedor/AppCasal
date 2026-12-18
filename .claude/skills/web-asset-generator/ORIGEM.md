# Origem — web-asset-generator

## Fontes

| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| alonw0/web-asset-generator | skills/web-asset-generator | c6d56dc | MIT | base |

## Paridade

| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description (favicons, app icons PWA, OG para Facebook/Twitter/WhatsApp/LinkedIn; logo ou texto; meta tags) | web-asset-generator | SKILL.md (frontmatter) | melhorado | + tamanhos, frameworks e 10 gatilhos |
| 2 | Quick start em 4 passos | web-asset-generator | SKILL.md § Workflow | melhorado | 5 etapas com critério de pronto e ponteiros |
| 3 | Usar AskUserQuestion sempre; por quê (5 vantagens); exemplo de fluxo | web-asset-generator | reference/question-patterns.md | generalizado | verbatim + alternativa sem a ferramenta |
| 4 | Padrão 1: tipo de asset | web-asset-generator | reference/question-patterns.md | mantido | verbatim |
| 5 | Padrão 2: material de origem | web-asset-generator | reference/question-patterns.md | mantido | verbatim |
| 6 | Padrão 3: plataformas (multi-select) | web-asset-generator | reference/question-patterns.md | mantido | verbatim |
| 7 | Padrão 4: cores | web-asset-generator | reference/question-patterns.md | mantido | verbatim |
| 8 | Padrão 5: tipo de ícone | web-asset-generator | reference/question-patterns.md | mantido | verbatim |
| 9 | Padrão 6: emoji (descrição → 4 sugestões → fundo) | web-asset-generator | reference/question-patterns.md | mantido | verbatim |
| 10 | Padrão 7: integração de código (auto-detectar / eu digo onde / manual; prioridade de frameworks) | web-asset-generator | reference/question-patterns.md; reference/delivery.md | mantido | verbatim |
| 11 | Padrão 8: links de teste | web-asset-generator | reference/question-patterns.md; reference/delivery.md | melhorado | + nota de que o Card Validator do X não mostra mais prévia |
| 12 | Workflow favicons de logo (argumentos, arquivos gerados) | web-asset-generator | reference/commands.md | generalizado | caminhos /mnt e /home/claude viram uploads/ e output/ |
| 13 | Workflow favicons de emoji (sugestões, --emoji, --emoji-bg, pilmoji) | web-asset-generator | reference/commands.md | mantido | verbatim |
| 14 | Workflow OG de logo (3 arquivos) | web-asset-generator | reference/commands.md | mantido | verbatim |
| 15 | Workflow OG de texto (--logo, --bg-color, --text-color) | web-asset-generator | reference/commands.md | mantido | verbatim |
| 16 | Workflow "tudo" | web-asset-generator | reference/commands.md | mantido | verbatim |
| 17 | Entrega: mover para outputs, mostrar tags (favicons e OG) | web-asset-generator | reference/delivery.md | generalizado | pasta de entrega genérica |
| 18 | Integração auto-detect: detectar framework, arquivos-alvo por framework, confirmar, diff, inserir; exemplos HTML/Next/Astro | web-asset-generator | reference/delivery.md | mantido | verbatim |
| 19 | Integração "eu digo onde" e manual | web-asset-generator | reference/delivery.md | mantido | verbatim |
| 20 | URLs de teste (Facebook, Twitter, LinkedIn, OpenGraph.xyz) | web-asset-generator | reference/delivery.md | melhorado | + nota sobre localhost e o X |
| 21 | Instruções finais e notas (HTTPS, URL absoluta, testar após deploy) | web-asset-generator | reference/delivery.md; SKILL.md § 5 | mantido | também nos sinais de alerta |
| 22 | Best practices: requisitos de imagem | web-asset-generator | reference/validation.md | mantido | verbatim |
| 23 | Best practices: tamanho de texto → fonte (144/120/102/84 px) | web-asset-generator | reference/validation.md | mantido | verbatim |
| 24 | Best practices: cores (4.5:1, marca, claro/escuro) | web-asset-generator | reference/validation.md | mantido | verbatim |
| 25 | Validação: quando usar / opcional | web-asset-generator | reference/validation.md | mantido | verbatim |
| 26 | Validação OG: tamanho (8 MB/5 MB, aviso 80%), dimensões, formato, contraste WCAG | web-asset-generator | reference/validation.md | mantido | verbatim |
| 27 | Validação favicons: tamanho, dimensões, formato | web-asset-generator | reference/validation.md | mantido | verbatim |
| 28 | Como usar --validate; formato e exemplo de saída | web-asset-generator | reference/validation.md | mantido | verbatim |
| 29 | Integrar validação ao fluxo (dica, problemas, sucesso) | web-asset-generator | reference/validation.md; SKILL.md § 4 | mantido | critério de pronto |
| 30 | references/specifications.md | web-asset-generator | reference/specifications.md | mantido | cópia integral |
| 31 | Pedidos comuns (favicon, social, tudo, logo + tagline) | web-asset-generator | reference/question-patterns.md | mantido | verbatim |
| 32 | Dependências (Python, Pillow, pilmoji, emoji, --break-system-packages) | web-asset-generator | SKILL.md § 2 | melhorado | sem --break-system-packages (inseguro fora de sandbox); + check_dependencies.py |
| 33 | scripts/generate_favicons.py | web-asset-generator | scripts/generate_favicons.py | melhorado | console UTF-8: no Windows (cp1252) o original quebrava com ✓/❌; rodado |
| 34 | scripts/generate_og_images.py | web-asset-generator | scripts/generate_og_images.py | melhorado | mesma correção; rodado (texto e logo) |
| 35 | scripts/check_dependencies.py | web-asset-generator | scripts/check_dependencies.py | melhorado | mesma correção; rodado |
| 36 | scripts/emoji_utils.py | web-asset-generator | scripts/emoji_utils.py | mantido | cópia; emoji não testado (pilmoji ausente) |
| 37 | scripts/lib/validators.py | web-asset-generator | scripts/lib/validators.py | mantido | cópia; contraste coberto por teste |
| 38 | CLAUDE.md da skill (arquitetura de cada script, dependências, notas de desenvolvimento) | web-asset-generator | reference/implementation.md | melhorado | antes só "fundido" sem destino; agora cada item (RGBA/LANCZOS, fundo por tipo, 60+ emojis, tamanhos de fonte, 85 %/15 %/20 %, validadores) está escrito |
| 39 | README/PLUGIN_INSTALLATION/CONTRIBUTING/CHANGELOG/demo.mp4 do repositório | web-asset-generator | — (não copiado) | generalizado | instalação de plugin e histórico do projeto; uso equivalente está na skill |
| 40 | LICENSE | web-asset-generator | LICENSE-alonw0-web-asset-generator.txt | mantido | cópia byte a byte |
| 41 | Dependência emoji<2.0.0 (obrigatória para pilmoji) | web-asset-generator CLAUDE.md | SKILL.md § Workflow 2; reference/implementation.md | melhorado | o SKILL.md mandava `pip install emoji` sem trava, o que quebra o pilmoji |
| 42 | Fonte do texto OG só no caminho Linux | web-asset-generator generate_og_images.py | scripts/generate_og_images.py (_load_font) | melhorado | candidatas Linux/macOS/Windows e load_default(size); teste test_text_font_is_scalable |
| 43 | docs/examples/README.md (regenerar imagens de exemplo) | web-asset-generator | reference/implementation.md § Developing | mantido | os 2 comandos preservados |

## Melhorias

- Bug de portabilidade corrigido nos 3 scripts de entrada (console Windows) e coberto
  por teste que simula console cp1252; 3 testes rodados e verdes.
- SKILL.md de 766 para ~60 linhas; todo o texto da fonte preservado em `reference/`.
- Alternativa sem `AskUserQuestion`; nota sobre ferramentas de teste atuais.

## Decisões de fusão

- Fonte única.
