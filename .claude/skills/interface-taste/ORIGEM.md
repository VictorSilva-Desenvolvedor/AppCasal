# Origem — interface-taste

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| affaan-m/ECC | skills/make-interfaces-feel-better/SKILL.md (salvo do PR comunitário #1659 de linus707) | d2ef268 | MIT | base (modo Polish) |
| affaan-m/ECC | skills/taste/SKILL.md, references/genre-taxonomy.md | d2ef268 | MIT | fundida (modo Direction e regras comuns) |

Licença: `LICENSE-affaan-m-ECC.txt`.

Histórico (decisão do dono, 2026-11-12): o conteúdo de vídeo de taste, taste-distillation e taste-application saiu para a skill `video-direction` (criacao/video). As 76 linhas de paridade de vídeo (antigas 31–35, 38, 41–43, 45–60, 64–114) foram movidas para o ORIGEM dela, que guarda o número antigo; as regras comuns e a taxonomia ficam aqui e lá.

## Paridade

| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description: detalhes de design engineering que dão polimento | make-interfaces | SKILL.md frontmatter | fundido | gatilhos de UI; os de vídeo foram para video-direction |
| 2 | Gatilho: UI parece off, flat, generic, cramped, jumpy, unfinished | make-interfaces | SKILL.md frontmatter; reference/polish-details.md | mantido | literais reais |
| 3 | Quando usar: controles, cards, listas, dashboards, nav, forms, toolbars | make-interfaces | reference/polish-details.md intro | mantido | já era o ideal |
| 4 | Quando usar: estados hover/active/focus/enter/exit/loading/empty | make-interfaces | SKILL.md checklist; polish-details § States | melhorado | + seção de estados com disabled e focus-visible |
| 5 | Quando usar: revisão com before/after | make-interfaces | SKILL.md § Review output | mantido | já era o ideal |
| 6 | Raio concêntrico outer = inner + padding | make-interfaces | polish-details § Concentric radius | melhorado | + exemplo ruim × bom com números |
| 7 | Padding grande: camadas separadas; coerência ótica, não fórmula | make-interfaces | polish-details § Concentric radius | melhorado | + limiar concreto (padding > raio interno) |
| 8 | Alinhamento óptico de ícones assimétricos | make-interfaces | polish-details § Optical alignment | melhorado | + direção do ajuste e verificação a 200% |
| 9 | Corrigir o SVG antes; senão margin/padding | make-interfaces | polish-details § Optical alignment | melhorado | vira ordem numerada |
| 10 | Bordas para separação e focus; sombras em camadas para profundidade | make-interfaces | polish-details § Shadows and borders | melhorado | + CSS de exemplo e anti-padrão borda+sombra |
| 11 | Sombras transparentes e sutis em qualquer fundo | make-interfaces | polish-details § Shadows and borders | mantido | já era o ideal |
| 12 | text-wrap: balance em títulos | make-interfaces | polish-details § Text wrapping | mantido | já era o ideal |
| 13 | text-wrap: pretty em texto curto/médio | make-interfaces | polish-details § Text wrapping | melhorado | + nota de fallback seguro |
| 14 | Nenhum dos dois em prosa longa, código, pre | make-interfaces | polish-details § Text wrapping | mantido | já era o ideal |
| 15 | tabular-nums em números que mudam | make-interfaces | polish-details § Text wrapping and numerals | mantido | já era o ideal |
| 16 | Font smoothing antialiased no root (macOS) com CSS | make-interfaces | polish-details § Font smoothing | melhorado | + conferir base existente; sem efeito em Windows/Linux |
| 17 | Outline inset em imagens + variante dark com CSS | make-interfaces | polish-details § Image outlines | melhorado | + dark mode por classe; pular logos transparentes |
| 18 | Outline neutro, nunca com cor da marca | make-interfaces | polish-details § Image outlines; SKILL.md Anti-patterns | mantido | já era o ideal |
| 19 | Transitions para estados (retarget); keyframes para one-shots | make-interfaces | polish-details § Motion; Anti-patterns | mantido | já era o ideal |
| 20 | Enter: opacity + translateY + blur opcional | make-interfaces | polish-details § Motion | melhorado | + faixa de 4–8px |
| 21 | Exit mais curto e quieto, ~150ms | make-interfaces | polish-details § Motion | mantido | já era o ideal |
| 22 | Press scale(0.96) desativável | make-interfaces | polish-details § Motion | melhorado | + como desativar e prefers-reduced-motion |
| 23 | Troca de ícone com cross-fade opacity/scale/blur | make-interfaces | polish-details § Motion | mantido | já era o ideal |
| 24 | Nunca transition: all; CSS com propriedades explícitas | make-interfaces | polish-details § Transition scope | melhorado | + equivalente Tailwind |
| 25 | will-change só para stutter em transform/opacity/filter; nunca all | make-interfaces | polish-details § Transition scope | melhorado | + remover se não houver stutter |
| 26 | Hit area mínima 40x40, ideal 44x44, pseudo-elemento, sem sobreposição | make-interfaces | polish-details § Hit areas | melhorado | + CSS do pseudo-elemento |
| 27 | Saída de revisão em tabela Principle/Before/After | make-interfaces | SKILL.md § Review output | melhorado | + exemplos com valores |
| 28 | Incluir caminhos e propriedades; omitir princípios não alterados | make-interfaces | SKILL.md § Review output | melhorado | + listar uma vez os conferidos |
| 29 | Checklist de 10 itens | make-interfaces | SKILL.md § Polish checklist | melhorado | caixas marcáveis + estados |
| 30 | Crédito: PR comunitário #1659 de linus707 | make-interfaces | ORIGEM.md Fontes | generalizado | crédito registrado aqui, fora do corpo |
| 31 | Tese 1: taste decidido primeiro | taste | SKILL.md regra 1; direction.md; skill video-direction | fundido | vira regra comum a UI e vídeo |
| 32 | Tese 2: coerência > novidade | taste | SKILL.md regra 2 | fundido | regra comum |
| 33 | Tese 4: gerar seletivo, descartar 80% | taste | SKILL.md regra 4 | fundido | regra comum |
| 34 | Gênero nomeado = preset completo; primário + um acento | taste | direction.md; skill video-direction | fundido | + exemplo de UI (dashboard) |
| 35 | Regra um acento por shot | taste | SKILL.md regra 3; skill video-direction | fundido | + vale por superfície em UI |
| 36 | Taxonomia: famílias e membros (8 famílias) | taste | reference/genre-taxonomy.md | mantido | texto da fonte |
| 37 | Taxonomia: aviso de grafia transcrita | taste | reference/genre-taxonomy.md | mantido | já era o ideal |
| 38 | Taxonomia: como usar gênero como preset (4 passos) | taste | reference/genre-taxonomy.md | generalizado | qualquer modelo; versão UI (cópia só de vídeo em video-direction) |

## Melhorias
- Uma skill com modos (Direction, Polish) e tabela de roteamento; tabela de vizinhas (frontend-design, ui-craft, impeccable, design-review, accessibility-audit, motion-design, design-tokens, video-direction).
- Regras comuns extraídas do taste e aplicadas também a interfaces (direção antes, coerência, um acento por superfície, descarte, medir).
- Polish ganhou exemplos com números, CSS de pseudo-elemento, equivalente Tailwind, reduced-motion, seção de estados e verificação com grep/devtools.

## Decisões de fusão
- O ROADMAP pôs o trio de taste em design/interface, mas taste, taste-application e taste-distillation tratam de vídeo. A disciplina de direção virou regra comum e modo Direction para UI. Por decisão do dono (2026-11-12) os modos de vídeo viraram a skill própria `video-direction` em criacao/video: `reference/video-direction.md` e `reference/video-style-packs.md` foram movidos com `git mv`, `reference/genre-taxonomy.md` ficou aqui e foi copiado (parte de vídeo), e as linhas de paridade correspondentes estão no ORIGEM de lá.
- O par distillation/application, a `tasteforge-video` (ECC) e a proveniência do SOURCE.md estão registrados no ORIGEM de `video-direction`.
