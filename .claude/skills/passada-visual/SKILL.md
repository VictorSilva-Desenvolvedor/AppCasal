---
name: passada-visual
description: Passada visual completa numa interface, encadeando todas as skills de melhora visual da árvore numa ordem só — referência e capturas "antes", direção estética, tokens/tema, crítica unificada (design-review, ui-craft, impeccable), correção em ciclos com nota-alvo (visual-iterativo, interface-taste, frontend-design), movimento (motion-design), e as revisões finais (design-reviewer, ux-reviewer, accessibility-audit, runtime-ux-audit, ui-reviewer) até o portão com capturas "depois". Use quando pedirem "melhorar o visual do sistema todo", "passada visual", "polir todas as telas", "deixar a interface profissional", "revisão visual completa", "usar todas as skills de design", "redesign com revisão", "elevar a qualidade da UI" ou antes de apresentar o produto a cliente.
---

# Passada visual

Uma passada que usa **todas** as skills visuais da árvore, cada uma no momento em que
ela rende mais, com **uma lista única de achados** e **uma decisão por assunto**. O risco
de rodar quinze skills soltas é o oposto de qualidade: conselhos que se contradizem,
retrabalho, tela repintada três vezes. Esta skill é o maestro: diz a ordem, o que cada
uma entrega, quando pular e quem desempata.

Não é skill de criação do zero de uma tela isolada (use `frontend-design` direto) nem
de uma correção pontual ("o botão está desalinhado": conserte). É para o produto ou
uma área inteira.

## As skills e o papel de cada uma

| Etapa | Skill | Entrega | Pule quando |
|---|---|---|---|
| 1 Referência | `brand-guidelines` | paleta com papéis, fontes, contraste checado | não há marca definida (vai para a etapa 2) |
| 2 Direção | `interface-taste` (modo direção) | uma família estética + no máximo um acento | já existe DESIGN.md/direção aprovada pelo dono |
| 2 Direção | `frontend-design` / `impeccable` (DESIGN.md) | tipografia, paleta, grade, nota de design | idem |
| 2 Direção | `theme-factory` | tema pronto para artefato (deck, relatório) | é produto, não artefato |
| 3 Sistema | `design-tokens` | tokens extraídos, auditoria de consistência em 10 dimensões | o projeto não tem camada de tema (então crie uma antes) |
| 4 Crítica | `design-review` (audit) | ~80 itens por tela, nota por letra, detecção de "cara de IA" | — |
| 4 Crítica | `ui-craft` (lentes critique, audit, heuristic, unhappy) | lacunas de estado (vazio, erro, carregando), heurística | — |
| 4 Crítica | `impeccable` (critique/audit) | segunda opinião, regras anti-slop | o tempo é curto: fique com as duas acima |
| 5 Correção | `visual-iterativo` | ciclos captura → nota → patch mínimo → recaptura, até a nota-alvo | — (é o motor da etapa) |
| 5 Correção | `interface-taste` (modo polimento) | raio concêntrico, alinhamento óptico, números tabulares, alvo 40-44px | — |
| 5 Correção | `ui-craft` (polish, typeset, colorize, adapt, harden) | ajuste fino por lente | — |
| 6 Movimento | `motion-design` | o que deve mover, com reduced-motion e verificação quadro a quadro | a interface é de operação densa e já não tem animação ruim |
| 7 Revisão | `design-reviewer` | tokens, dark mode, responsivo, estados, z-index | — |
| 7 Revisão | `ux-reviewer` | fluxo, feedback, mensagens, coerência entre papéis | — (sempre **depois** do design-reviewer) |
| 7 Revisão | `accessibility-audit` | varredura axe + passe manual (teclado, foco, leitor) | — |
| 7 Revisão | `runtime-ux-audit` | diálogos, popover, z-index, 100vh, INP, cliques que se anulam | — |
| 7 Revisão | `ui-reviewer` | inspeção real de captura, modo varredura do catálogo de telas | — (é o último olho) |

Se uma skill da tabela não estiver instalada no projeto, leia o `SKILL.md` dela no
SkillTree (`design/…`, `criacao/marca/brand-guidelines`) e siga dali — não pule a etapa
por falta de instalação.

## Fluxo

1. **Escopo e referência.** Liste as telas-alvo (rota, papel que a vê, dado de exemplo).
   Leia as regras visuais do projeto (CLAUDE.md, DESIGN.md, tema, memória de cor da
   marca) e aplique `brand-guidelines` se houver marca.
   *Pronto quando:* existe `passada-visual/escopo.md` com as telas e as regras que valem,
   e as capturas **antes** de cada tela em desktop e celular, claro e escuro (se o
   produto tiver os dois).

2. **Direção (uma vez).** Sem direção aprovada, rode `interface-taste` em modo direção e
   registre a escolha no DESIGN.md com `frontend-design`/`impeccable`. Mostre ao dono 2-3
   variantes de **uma** tela representativa antes de espalhar.
   *Pronto quando:* a direção está escrita (família, tipografia, paleta, densidade, raio,
   sombra) e o dono aprovou. Com direção já existente: registre "direção mantida" e siga.

3. **Sistema antes de tela.** `design-tokens`: extraia os tokens reais, rode a auditoria
   de consistência e conserte no **tema** (variáveis, preset) o que estiver espalhado
   pelas telas. Cor fora da paleta, espaçamento solto e raio inventado se resolvem aqui.
   *Pronto quando:* a auditoria de tokens não tem item crítico e nenhuma tela define cor
   ou espaçamento literal que exista como token.

4. **Crítica unificada.** Rode `design-review` (audit) e `ui-craft` (critique, audit,
   heuristic, unhappy) — e `impeccable` se houver tempo — **sobre as capturas**, não
   sobre o código. Junte tudo em **uma** lista: um achado por linha, com tela, evidência
   (captura), severidade (bloqueia / incomoda / detalhe) e a skill que achou. Achados
   repetidos viram um só; conselhos opostos vão para o desempate (abaixo).
   *Pronto quando:* `passada-visual/achados.md` existe, ordenado por severidade, com a
   nota de partida de cada tela.

5. **Correção em ciclos.** `visual-iterativo` conduz: para cada tela, do pior achado ao
   menor, patch mínimo no lugar certo (tema > componente > tela), recaptura, nota de
   novo; se a nota cair, reverte. Use `interface-taste` (polimento) e as lentes de
   `ui-craft` como fonte dos patches.
   *Pronto quando:* toda tela atingiu a nota-alvo combinada (padrão: 8/10 ou "B+" no
   `design-review`) e nenhum achado "bloqueia" ficou aberto.

6. **Movimento.** `motion-design`: decida o que deve mover (entrada de modal, feedback
   de botão, troca de etapa) e o que deve parar de mover. Toda animação com
   `prefers-reduced-motion` e verificação quadro a quadro.
   *Pronto quando:* a lista "anima / não anima" está escrita e verificada; nenhuma
   animação passa de 300 ms em ação repetida do dia a dia.

7. **Revisões finais, nesta ordem.** `design-reviewer` → `ux-reviewer` →
   `accessibility-audit` (axe sem crítico/sério) → `runtime-ux-audit` (scan + click-path
   nas telas com diálogo) → `ui-reviewer` (varredura com captura real). Cada uma corrige
   o que achar; o que exigir decisão do dono vai para o relatório.
   *Pronto quando:* as cinco rodaram, cada uma com seu resultado registrado, e o axe sai
   com código 0.

8. **Portão.** Capturas **depois** nas mesmas condições do passo 1, lado a lado com as
   de antes; testes e build do projeto verdes; relatório curto.
   *Pronto quando:* `passada-visual/relatorio.md` tem, por tela: nota antes → depois, o
   que mudou, captura antes/depois, e a lista de decisões pendentes do dono.

## Desempate (quem decide quando as skills discordam)

1. Regra escrita do projeto (CLAUDE.md, DESIGN.md, marca) vence qualquer skill.
2. Acessibilidade (`accessibility-audit`) vence estética: contraste e alvo de toque não
   se negociam.
3. Usabilidade (`ux-reviewer`) vence enfeite: se o movimento ou o visual atrapalha a
   tarefa, sai.
4. Entre conselhos estéticos opostos (ex.: `interface-taste` pede borda, `ui-craft` pede
   sombra), vale o que estiver mais perto da direção da etapa 2; se a direção não
   decide, pergunte ao dono com as duas capturas.

## Regras

- **Julgue pela captura renderizada**, nunca pela intenção do código.
- **Uma voz por assunto**: a lista de achados é única; ninguém repinta o que outra etapa
  já decidiu sem passar pelo desempate.
- **Tema antes de tela**: corrigir uma cor em 30 telas é sinal de que faltou a etapa 3.
- **Patch mínimo e reversível**: cada ciclo de correção é pequeno o bastante para voltar.
- **Telas reais, dados realistas**: lista vazia, nome longo, número grande, erro — a
  passada cobre os estados, não só a tela feliz.
- **Commits por área** (uma tela ou um componente por commit), com testes verdes.

## Anti-padrões

| Sinal | Por que é ruim | Faça |
|---|---|---|
| Rodar as 15 skills em paralelo e aplicar tudo | conselhos se anulam, tela repintada várias vezes | siga a ordem; uma lista de achados |
| Pular a direção "porque já está bonito" | cada skill puxa para um estilo | registre "direção mantida" com o que vale |
| Corrigir na tela o que é token | a próxima tela nasce errada | conserte no tema (etapa 3) |
| Nota sem captura | opinião, não medida | toda nota aponta a captura |
| Animar tudo no fim | ruído em tela de trabalho repetitivo | `motion-design` decide também o que não anima |
| `ux-reviewer` antes do `design-reviewer` | o visual muda depois e invalida a revisão | ordem da etapa 7 |
| Acessibilidade só no fim | contraste errado vira retrabalho de paleta | contraste já na etapa 1 e 3; axe na 7 |

## Como verificar que funcionou

- `passada-visual/escopo.md`, `achados.md` e `relatorio.md` existem e se correspondem:
  todo achado "bloqueia" do `achados.md` aparece resolvido ou como decisão pendente.
- Cada tela tem captura antes e depois nas mesmas condições (tamanho, tema, dado).
- `accessibility-audit` termina com código 0 nas telas-alvo.
- Build, lint e testes do projeto verdes no último commit.

## Exemplo

**Ruim:** "Rodei design-review, impeccable e ui-craft; apliquei as sugestões." — três
listas, cores mudadas em cada tela, sem nota antes/depois, dark mode quebrado.

**Bom:** "Escopo: 12 telas do módulo vendas (vendedor e analista). Direção mantida
(Summer, verde claro, sem vermelho). Tokens: 9 cores literais viraram token. Crítica:
41 achados → 27 após juntar repetidos (6 bloqueiam). Ciclos: média 5,8 → 8,3. Movimento:
modal e troca de etapa animam; lista não. Revisões: axe 0 crítico; runtime-ux achou
diálogo sem foco inicial (corrigido). Pendente do dono: densidade do funil no celular."
