# Origem — motion-design

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| affaan-m/ECC | skills/motion-foundations/SKILL.md | d2ef268 | MIT | base (sistema de tokens e regras) |
| affaan-m/ECC | skills/motion-patterns/SKILL.md | d2ef268 | MIT | fundida (padrões de UI) |
| affaan-m/ECC | skills/motion-advanced/SKILL.md | d2ef268 | MIT | fundida (padrões avançados) |
| iart-ai/motion-skills | README.md, tools/verify/ (README.md, seek-shot.sh, contact-sheet.sh, probe-mp4.sh), tools/showcase-to-gif.mjs, showcase.html | 238dfc5 | MIT | fundida (loop de entrega e verificação, índice de pacotes) |

Licenças: `LICENSE-affaan-m-ECC.txt` e `LICENSE-iart-ai-motion-skills.txt`. Nenhuma tem `NOTICE`.

O repositório iart-ai/motion-skills é um índice: as 56 skills ficam em 19 repositórios separados que não estão no ROADMAP nem foram clonados; o índice dos pacotes foi preservado em `reference/verify-loop.md` como ponteiro externo. `showcase.gif` (18 mil linhas binárias) e `showcase.html` são material de divulgação (reel GSAP da marca); a técnica que demonstram (timeline global pausada e buscada quadro a quadro) entrou no harness `?t=N` e no subcomando `gif`.

Scripts: os três `.sh` e o `showcase-to-gif.mjs` viraram um único `scripts/motion_verify.py` (stdlib, roda em Windows sem bash). Testes: 10 em `scripts/test_motion_verify.py` (Python 3, Windows). `probe` e `contact-sheet` foram executados de verdade com ffmpeg 9 sobre arquivos gerados (`testsrc`); `seek-shot` e `gif` **não** foram executados (exigem baixar o Chromium do Playwright).

## Paridade

| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description: tokens, springs, performance, adaptação a dispositivo, acessibilidade, SSR com motion/react | foundations | SKILL.md frontmatter | fundido | + gatilhos das 4 fontes (framer-motion, AnimatePresence, layoutId, GSAP, frame a frame) |
| 2 | Description: padrões button, modal, toast, stagger, page transition, exit, scroll, layout | patterns | SKILL.md frontmatter | fundido | — |
| 3 | Description: drag, gestos, texto, SVG, hooks, useAnimate, loaders, árvore de decisão | advanced | SKILL.md frontmatter | fundido | — |
| 4 | "Camada base; carregar antes de qualquer animação" | foundations | SKILL.md § 3.1; reference/foundations.md topo | mantido | — |
| 5 | Quando ativar (5 casos, inclui avaliar se a animação deve existir) | foundations | reference/foundations.md; SKILL.md § 1 | melhorado | "deve existir?" vira etapa 1 com critério de pronto |
| 6 | Outputs: motionTokens, springs, shouldAnimate, useReducedMotion, SSR sem warning | foundations | reference/foundations.md § Outputs | mantido | — |
| 7 | Princípio: guiar atenção, comunicar estado, continuidade espacial, ou remover | foundations | SKILL.md abertura e § 1 | mantido | — |
| 8 | Responsividade acima de suavidade | foundations | SKILL.md abertura | mantido | — |
| 9 | Regra 1: só motion/react, nunca misturar com framer-motion | foundations | reference/foundations.md § Rules; SKILL.md § 3 | melhorado | + nota de que é o mesmo pacote renomeado e comando de instalação |
| 10 | Regra 2: initial igual ao servidor | foundations | idem | mantido | — |
| 11 | Regra 3: reduced motion vence tudo; só opacidade ≤ 0.2 s | foundations | idem | mantido | — |
| 12 | Regra 4: nunca animar propriedades de layout | foundations | idem | melhorado | + exceção controlada `height: "auto"` em painel pequeno (patterns § Accordion) |
| 13 | Regra 5: valores de motionTokens | foundations | idem | melhorado | + token `stagger` (o upstream violava a própria regra com 0.08 inline) |
| 14 | Regra 6: springs do mapa | foundations | idem | mantido | — |
| 15 | Regra 7: "use client" | foundations | idem | mantido | — |
| 16 | Regra 8: não ler window/navigator no módulo | foundations | idem | mantido | — |
| 17 | Tabela de durações (instant…crawl) | foundations | reference/foundations.md § Decision Guidance | mantido | — |
| 18 | Tabela de springs (snappy, gentle, bouncy, instant, release) | foundations | idem | mantido | — |
| 19 | Quando desligar animação (4 casos) | foundations | idem; SKILL.md § 1 | mantido | — |
| 20 | Código do token system e springs | foundations | reference/foundations.md § Token system | melhorado | + `stagger` |
| 21 | motionConfig: isLowEnd, prefersReduced, shouldAnimate, duration | foundations | reference/foundations.md § Runtime flags | melhorado | isLowEnd também lê `saveData` e tolera `hardwareConcurrency` ausente; marcado como heurística |
| 22 | Prioridade de acessibilidade (reduce > low-end > design); degradar sem layout shift | foundations | reference/foundations.md § Accessibility | mantido | — |
| 23 | Hook useSafeMotion; CSS de reduce; classes Tailwind motion-safe/reduce | foundations | idem | mantido | — |
| 24 | SSR: initial errado × mount guard | foundations | reference/foundations.md § SSR | melhorado | + nota do "pisca" do guard e alternativa CSS `@starting-style` |
| 25 | Exemplo ponta a ponta FadeInCard | foundations | reference/foundations.md § Code Examples | mantido | — |
| 26 | Não-objetivos (padrões, avançado, CSS-only, GSAP, decisões de design) | foundations | reference/foundations.md § Constraints | melhorado | cada item aponta onde a skill cobre (SKILL.md § 1, § 2, § CSS) |
| 27 | Tabela de anti-padrões das 8 regras | foundations | reference/foundations.md § Anti-Patterns; SKILL.md § Anti-patterns | mantido | — |
| 28 | Related skills entre as três | foundations/patterns/advanced | seções "Related files" das references | generalizado | viram links entre arquivos da mesma skill |
| 29 | Patterns: quando ativar (6) e outputs (5) | patterns | reference/patterns.md | mantido | — |
| 30 | Princípios: importar tokens, AnimatePresence com key, exit junto, layout só em mudanças pequenas | patterns | reference/patterns.md § Principles; SKILL.md § 3 | mantido | — |
| 31 | Regras 1–8 de patterns (key, exit, mode wait, layout ≤ ~5 filhos, stagger 0.05–0.10, modal acessível, once:true, tokens) | patterns | reference/patterns.md § Rules | mantido | — |
| 32 | Tabela "qual padrão" e tabela mode wait/sync/popLayout | patterns | reference/patterns.md § Decision Guidance | mantido | — |
| 33 | Contrato do AnimatePresence (3 condições) | patterns | reference/patterns.md § Core Concepts; SKILL.md § 3 | mantido | — |
| 34 | layout × layoutId; layout="position" em texto | patterns | idem | mantido | — |
| 35 | Exemplo button feedback | patterns | reference/patterns.md | mantido | — |
| 36 | Exemplo stagger list | patterns | reference/patterns.md | melhorado | stagger vem do token |
| 37 | Exemplo modal com overlay e painel | patterns | reference/patterns.md | melhorado | corrige bug: transform do motion apaga `-translate-y-1/2`; + `aria-labelledby`; + primitivas para focus trap |
| 38 | Exemplo toast stack | patterns | reference/patterns.md | mantido | — |
| 39 | Exemplo page transition App Router | patterns | reference/patterns.md | melhorado | + aviso: exit não roda no App Router; `template.tsx` ou View Transitions |
| 40 | Exemplos scroll reveal e scroll progress | patterns | reference/patterns.md | mantido | — |
| 41 | Exemplo expanding card | patterns | reference/patterns.md | mantido | — |
| 42 | Exemplo shared-element crossfade | patterns | reference/patterns.md | mantido | — |
| 43 | Exemplo accordion com scaleY | patterns | reference/patterns.md | melhorado | + aviso de distorção e espaço ocupado; alternativas height auto / grid-rows; aria-expanded |
| 44 | Exemplo ponta a ponta AnimatedList | patterns | reference/patterns.md § End-to-End | melhorado | stagger do token |
| 45 | Não-objetivos e anti-padrões de patterns (8) | patterns | reference/patterns.md | mantido | — |
| 46 | Advanced: quando ativar (6), outputs (7) | advanced | reference/advanced.md | melhorado | os hooks prometidos e não mostrados (useInViewOnce, useHoverScale, useNavigationDirection, pinch, icon morph) ganharam código ou receita |
| 47 | Princípios: física para manipulação direta; useMotionValue sem re-render; useAnimate interrompível; motion values SSR-safe | advanced | reference/advanced.md § Principles | mantido | — |
| 48 | Regras 1–8 de advanced (toque, pausar infinito, limiar de swipe, scope montado, não recriar motion values, tokens, cleanup, morph com comandos iguais) | advanced | reference/advanced.md § Rules; SKILL.md § 3 | mantido | — |
| 49 | Árvore de decisão de API (13 cenários) | advanced | reference/advanced.md § Decision Guidance | mantido | — |
| 50 | useSpring × transition spring | advanced | idem | mantido | — |
| 51 | Conceitos useMotionValue+useTransform e useAnimate | advanced | reference/advanced.md § Core Concepts | mantido | — |
| 52 | Exemplos draggable card, bottom sheet, reorder, swipe, long press | advanced | reference/advanced.md | mantido | — |
| 53 | Exemplo word-by-word reveal | advanced | reference/advanced.md | melhorado | + `aria-label` no parágrafo e `aria-hidden` nas palavras; tokens no lugar de 12 e 0.05 |
| 54 | Exemplos counter, SVG draw-on, progress ring, useScrollReveal | advanced | reference/advanced.md | mantido | — |
| 55 | Exemplo cursor follower | advanced | reference/advanced.md | melhorado | corrige `-translate-*` sobrescrito; só em ponteiro fino e sem reduce |
| 56 | Exemplos shimmer, loading button, pulse dot com pausa por visibilidade | advanced | reference/advanced.md | mantido | — |
| 57 | Exemplo ponta a ponta DismissibleSheet | advanced | reference/advanced.md § End-to-End | mantido | — |
| 58 | Não-objetivos (canvas/WebGL, dnd-kit, game loop…) e anti-padrões de advanced (8) | advanced | reference/advanced.md | melhorado | canvas/WebGL aponta SKILL.md § 2 |
| 59 | Motion é difícil por prompt: timing, safe areas, render exato, marca, loop que fecha | iart README | reference/verify-loop.md topo | mantido | — |
| 60 | Loop deliver-and-verify (renderizar quadro → screenshot → checar) | iart README | SKILL.md § 4; reference/verify-loop.md | melhorado | + 5 checagens do contact sheet com critério de pronto |
| 61 | seek-shot.sh: `?t=N`, Playwright screenshot, padrão 0/1.5/3, frame-<t>.png | iart verify | scripts/motion_verify.py `seek-shot` | melhorado | Python multiplataforma; + viewport e espera configuráveis; + pasta de saída |
| 62 | Harness `?t=N` (tl.pause(); tl.seek(t)) | iart verify | reference/verify-loop.md § harness | melhorado | + variante CSS/WAAPI (`document.getAnimations()`) |
| 63 | contact-sheet.sh: hstack, mesma altura, 1 quadro = cópia | iart verify | scripts/motion_verify.py `contact-sheet` | melhorado | + checa quadros ausentes; + teste |
| 64 | probe-mp4.sh: resolução, codec, fps, duração; assert WxH e fps ±0.5; aviso se não h264 | iart verify | scripts/motion_verify.py `probe` | melhorado | parse por chave (ordem-independente); validação do WxH; executado de verdade |
| 65 | Tiers Light (HTML) × Heavy (Remotion stills/render, Manim -s/-n) com comandos | iart verify | reference/verify-loop.md § Loop by tier | mantido | + ponteiros para `remotion-video` e `manim-animation` |
| 66 | Requisitos: npx+Chromium, ffmpeg/ffprobe; bash POSIX | iart verify | reference/verify-loop.md § toolkit | generalizado | bash vira Python; + comandos de instalação por SO |
| 67 | showcase-to-gif.mjs: pausar timeline global, buscar cada quadro, palettegen, --fps --width --max --vw --vh | iart tools | scripts/motion_verify.py `gif` | generalizado | via harness `?t=N` em vez de GSAP global; `--max` vira `--duration` |
| 68 | 19 pacotes por público com contagem, instalação `npx skills add` / plugin | iart README | reference/verify-loop.md § Specialized motion packs | generalizado | ponteiro externo com aviso de ler antes de instalar |
| 69 | "O que é uma skill" e lista "Built for every kind of motion" | iart README | SKILL.md § 2 (meios) e tabela de skills vizinhas | generalizado | os formatos viram escolha de meio e encaminhamento |
| 70 | Showcase (reel GSAP da marca) | iart showcase.html/.gif | ORIGEM (nota) e reference/verify-loop.md § harness | generalizado | material de marketing; a técnica foi preservada |

## Melhorias
- Etapa 1 "deve se mexer?" e etapa 2 "qual meio" antes do código, que nas fontes eram não-objetivos.
- Regras para CSS e JS puro, para quem não usa React.
- Quatro bugs reais corrigidos nos exemplos (transform do motion sobrescreve classes Tailwind em dois lugares; exit no App Router; accordion com scaleY) e acessibilidade no texto animado.
- Hooks prometidos e não entregues pelo upstream escritos.
- Verificação multiplataforma em Python com testes, executada com ffmpeg real.

## Decisões de fusão
- As três skills do ECC são camadas de um único sistema (fundação → padrões → avançado) que se referenciam mutuamente; viraram uma skill com três references. O ROADMAP as funde.
- O loop de verificação do iart-ai serve a qualquer animação; entrou como etapa 4 e reference própria.
- Divergência de stack: o ECC exclui GSAP e CSS-only; o iart-ai usa GSAP. A skill escolhe o meio por necessidade (etapa 2) e mantém o sistema `motion/react` como caminho detalhado para React.
