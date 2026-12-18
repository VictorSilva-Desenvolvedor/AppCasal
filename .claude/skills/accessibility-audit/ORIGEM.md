# Origem — accessibility-audit

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| EthanY33/atelier | plugins/atelier/skills/accessibility-design-audit (SKILL.md, index.mjs) + lib/cli.mjs, lib/preflight.mjs (trechos usados) + tests/accessibility-design-audit*.mjs (casos) | 848320d | MIT | base (varredura axe-core, relatório, gate de CI) |
| affaan-m/ECC | skills/accessibility/SKILL.md | d2ef268 | MIT | fundida (WCAG 2.2, POUR, mapeamento Web/iOS/Android) |
| affaan-m/ECC | skills/frontend-a11y/SKILL.md | d2ef268 | MIT | fundida (padrões React/Next.js de correção) |

Licenças: `LICENSE-EthanY33-atelier.txt` e `LICENSE-affaan-m-ECC.txt` (LICENSE da raiz de cada repositório). Nenhuma tem `NOTICE`. As cópias em `docs/ja-JP`, `docs/zh-CN` e `pi/core/skills/` do ECC são traduções ou cópias idênticas (`diff` vazio para `pi/core`) e não acrescentam itens.

Programa externo: o script depende dos pacotes npm `playwright` e `@axe-core/playwright` (grandes demais para virar `scripts/`); ficam fixados em `scripts/package.json` nas versões do upstream. O `index.mjs` foi copiado e adaptado para ser autocontido (os helpers de `lib/` entraram no arquivo). Testes rodados: os 13 de `scripts/test_a11y_audit.mjs` (Node 24, Windows), que não precisam de navegador. A varredura real com Chromium **não** foi executada.

## Paridade

| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description: auditoria WCAG 2.1 A/AA de URL ou HTML local com axe-core em Chromium headless | atelier | SKILL.md frontmatter | fundido | + WCAG 2.2, iOS/Android, passada manual e correção |
| 2 | Description: relatório markdown por impacto + JSON, exit 1 em critical/serious, gate de CI | atelier | SKILL.md frontmatter; reference/automated-audit.md § Exit codes | mantido | texto já preciso |
| 3 | Gatilhos: depois de mudar cores, contraste, tipografia, formulários, modais; antes de publicar; a11y, WCAG, ADA, Section 508 | atelier | SKILL.md frontmatter | mantido | todos preservados |
| 4 | Gatilhos ECC accessibility: WCAG 2.2 AA, Web/iOS/Android, ARIA, traits, foco, contraste, target size, leitor de tela | ECC accessibility | SKILL.md frontmatter | fundido | + VoiceOver, TalkBack |
| 5 | Gatilhos frontend-a11y: forms, modals, dropdowns, tooltips, tabs, lint a11y, code review, teclado, foco | ECC frontend-a11y | SKILL.md frontmatter | fundido | + "div has onClick", eslint jsx-a11y |
| 6 | Comandos de execução (URL de staging, arquivo com --out, localhost com --wait-for e --tags com wcag22aa, --help) | atelier | reference/automated-audit.md § Run | generalizado | `node "${CLAUDE_PLUGIN_ROOT}/bin/atelier" a11y` vira `node scripts/a11y-audit.mjs` (sem plugin) |
| 7 | Linha da API JS com `pathToFileURL` portátil Windows/macOS/Linux | atelier | reference/automated-audit.md § Run | generalizado | `${CLAUDE_SKILL_DIR}` vira `<skill>` explícito |
| 8 | Retorno de `auditPage` e `AuditError` com `code`; exports `DEFAULT_TAGS`, `buildMarkdownReport`, `runCli` | atelier | reference/automated-audit.md § Run | melhorado | + `groupByImpact`, `formatTarget`, `mdCodeSpan` documentados; lista completa de códigos de erro |
| 9 | Opção `<url\|file>`: http(s), file, data ou caminho; `example.com` sem esquema não é adivinhado | atelier | reference/automated-audit.md § Options; scripts/a11y-audit.mjs `resolveTarget` | melhorado | tabela CLI × API; teste da dica de URL |
| 10 | Arquivo existente vence o parse de URL (`C:\x\page.html` parseia como esquema `c:`) | atelier | scripts/a11y-audit.mjs `resolveTarget` | mantido | correção de Windows já ideal |
| 11 | Diretório rejeitado com dica de `index.html` | atelier | scripts/a11y-audit.mjs; reference § Options | mantido | + teste |
| 12 | Esquemas aceitos só http, https, file, data | atelier | scripts/a11y-audit.mjs `URL_SCHEMES` | mantido | + teste com `ftp:` |
| 13 | `[outDir]`/`--out`/`-o`; padrão `a11y-report`; obrigatório na API; não pode vir duas vezes | atelier | reference § Options; script `runCli` | mantido | + teste |
| 14 | `--tags`: padrão wcag2a,wcag2aa,wcag21a,wcag21aa; `wcag22aa`/`best-practice`; tag desconhecida é erro | atelier | reference § Options; script `normalizeTags`/`knownAxeTags` | mantido | — |
| 15 | Conjunto de tags que não roda regra nenhuma é erro (`NO_RULES`) | atelier | script `auditPage`; reference § How the page is loaded passo 6 | melhorado | explica que evita falso "limpo" |
| 16 | `--wait-for <selector>` para apps renderizados no cliente | atelier | reference § Options; script `openPage` | mantido | — |
| 17 | `--timeout` (30000), `--settle-timeout` (10000, melhor esforço), `--analyze-timeout` (60000) | atelier | reference § Options; script `DEFAULTS` | mantido | + "número inteiro positivo" (validação do parser) |
| 18 | `--allow-http-error` para auditar páginas 4xx/5xx | atelier | reference § Options | mantido | — |
| 19 | `-h`/`--help` imprime uso em stdout, exit 0 | atelier | script `USAGE`/`runCli` | mantido | + teste |
| 20 | API `browser`: reusar Browser do Playwright, deixado aberto | atelier | reference § Options; script `auditPage` finally | melhorado | explica que só o contexto é fechado |
| 21 | Saída `a11y-report.md`: URL, versão axe, tags, contagens, seção por impacto, até 5 seletores | atelier | reference § Output; script `buildMarkdownReport` | melhorado | + URL final, contagem "needs manual review", seção Unrated documentadas |
| 22 | Notação `>>>` (shadow root) e `>>frame>>` (iframe) nos seletores | atelier | reference § Output; script `formatTarget` | mantido | + teste |
| 23 | Texto da página escapado: não injeta markdown/HTML no relatório | atelier | script `mdText`/`mdCodeSpan`/`helpLink` | melhorado | + doc: URL de ajuda não-https vira código; teste de escape |
| 24 | Saída `a11y-raw.json` com o resultado axe completo | atelier | reference § Output | mantido | — |
| 25 | stdout: caminho do relatório + linha de contagens | atelier | reference § Output; script `runCli` | mantido | — |
| 26 | Nada é escrito se a auditoria falha; relatórios existentes são sobrescritos | atelier | reference § Output | mantido | — |
| 27 | Exit 0 sem critical/serious (moderate/minor não falham) ou --help | atelier | reference § Exit codes | mantido | — |
| 28 | Exit 1 com critical ou serious | atelier | reference § Exit codes | mantido | + exemplo de CI (GitHub Actions) com upload do relatório |
| 29 | Exit 2: erro de uso (mensagem + uso em stderr) ou auditoria impossível | atelier | reference § Exit codes; script | generalizado | prefixo `atelier:` vira `a11y-audit:`; + linha `Fix:` documentada |
| 30 | Auditoria depois de load, network idle (limitado) e `document.fonts.ready`: fontes e CSS tardio contam no contraste | atelier | reference § How the page is loaded | melhorado | vira sequência numerada de 6 passos |
| 31 | Página que nunca fica idle ainda é auditada (beacons, websockets) | atelier | reference § Options; script `openPage` | mantido | — |
| 32 | `withTimeout` observa a promessa perdedora (sem rejeição não tratada) | atelier | script `withTimeout` | mantido | — |
| 33 | Fechar o navegador aborta axe travado; com browser compartilhado fecha só o contexto | atelier | script `auditPage` finally | mantido | — |
| 34 | Precisa de Playwright Chromium; erro imprime `npx playwright@<versão> install chromium` | atelier | reference § Install; script `launchChromium` | melhorado | instalação documentada para os 3 SOs; `package.json` próprio com versões fixas |
| 35 | Linux sem bibliotecas: `install-deps chromium` (checado antes do "browser missing") | atelier lib/preflight | script `launchChromium` | mantido | — |
| 36 | `executablePath` do chamador não é corrigido por `playwright install` | atelier lib/preflight | script `launchChromium` | mantido | — |
| 37 | `@axe-core/playwright` ausente vira `AXE_MISSING` com correção | atelier | script `loadAxeBuilder` | generalizado | "reinstale o plugin" vira `npm install` na pasta scripts/ |
| 38 | `isMain`: real paths (symlink, junction, letra de drive, 8.3) e falso sob `node -e`/`-p` | atelier lib/cli | script `isMain` | mantido | + teste do `node -e` |
| 39 | `formatError`: mensagem + `Fix:` | atelier lib/preflight | script `formatError` | mantido | + teste |
| 40 | axe cobre só parte do WCAG; `incomplete`, teclado, ordem de foco e leitor de tela exigem checagem manual | atelier | SKILL.md abertura e § 3; reference § Limits | melhorado | vira a passada manual de 8 itens obrigatória |
| 41 | Relatório e JSON citam texto da página: dado não confiável em sites de terceiros | atelier | reference § Limits; SKILL.md § Anti-patterns | mantido | + linha de sinal de alerta |
| 42 | Casos de teste upstream (helpers, CLI, erros de uso, entrada inválida, `node -e`, flags do USAGE aceitas) | atelier tests | scripts/test_a11y_audit.mjs | generalizado | vitest+Chromium vira `node:test` sem navegador; casos com navegador (404, 502, timeout, shadow real) ficam fora por exigirem Chromium (ver "não verificado") |
| 43 | Objetivo: POUR para leitor de tela, switch, teclado | ECC accessibility | SKILL.md abertura | mantido | — |
| 44 | Quando usar: specs de componente, auditoria, novos critérios 2.2, mapear requisito para atributos | ECC accessibility | SKILL.md § When to use; reference/wcag-cross-platform.md § When to Use | fundido | + tabela de quando usar cada skill da árvore |
| 45 | Conceitos: POUR, mapeamento semântico, árvore de acessibilidade, foco, labels e hints | ECC accessibility | reference/wcag-cross-platform.md § Core Concepts | mantido | — |
| 46 | Passo 1: papel do componente, elemento nativo antes de role custom | ECC accessibility | reference/wcag § Step 1; SKILL.md § 4 | mantido | — |
| 47 | Passo 2: contraste 4.5:1 / 3:1; texto alternativo; reflow até 400% | ECC accessibility | reference/wcag § Step 2; SKILL.md § 3 itens 4–5 | melhorado | + definição de texto grande, SC 1.4.3/1.4.11/1.4.10/1.4.4, 320 CSS px |
| 48 | Passo 3: alvo 24×24 (SC 2.5.8), teclado e foco visível, alternativa a arrastar | ECC accessibility | reference/wcag § Step 3; SKILL.md § 3 itens 1, 2, 6 | melhorado | corrige o SC: foco visível é 2.4.7; 2.4.11 é Focus Not Obscured; + SC 2.1.1, 2.5.7 |
| 49 | Passo 4: navegação consistente, mensagens de erro com sugestão (3.3.3), Redundant Entry (3.3.7) | ECC accessibility | reference/wcag § Step 4; SKILL.md § 3 item 7 | melhorado | + 3.2.3, 3.2.6 (Consistent Help), 3.3.8 (login sem teste cognitivo) |
| 50 | Passo 5: Name, Role, Value; live regions | ECC accessibility | reference/wcag § Step 5 | melhorado | + SC 4.1.2, 4.1.3 |
| 51 | Diagrama mermaid UI → Web/iOS/Android → tecnologia assistiva | ECC accessibility | reference/wcag § Accessibility Architecture Diagram | mantido | — |
| 52 | Tabela Web/iOS/Android: label, hint, role, live updates | ECC accessibility | reference/wcag § Cross-Platform Mapping | mantido | — |
| 53 | Exemplo Web: busca acessível | ECC accessibility | reference/wcag § Examples | mantido | — |
| 54 | Exemplo iOS: botão de ação com label, hint, trait | ECC accessibility | reference/wcag § Examples | mantido | — |
| 55 | Exemplo Android: switch com contentDescription | ECC accessibility | reference/wcag § Examples | mantido | — |
| 56 | Anti-padrão div-button | ECC accessibility + frontend-a11y | SKILL.md § Anti-patterns; reference/wcag; reference/react-patterns | fundido | duplicata das duas fontes vira uma linha com correção |
| 57 | Anti-padrão significado só por cor | ECC accessibility | SKILL.md § Anti-patterns; reference/wcag | mantido | — |
| 58 | Anti-padrão modal sem contenção de foco; Escape ou fechar (SC 2.1.2) | ECC accessibility | SKILL.md § Anti-patterns; reference/wcag | mantido | — |
| 59 | Anti-padrão alt "Image of…" | ECC accessibility | SKILL.md § Anti-patterns; reference/wcag | mantido | — |
| 60 | Checklist: alvo 24px/44pt, foco visível, modal contém foco, menus restauram foco, erros em texto, botão-ícone com label, reflow | ECC accessibility | reference/wcag § Best Practices Checklist; SKILL.md § 3 | melhorado | + foco não encoberto, login com colar; + 48 dp Android |
| 61 | Referências WCAG 2.2, WAI-ARIA APG, guias iOS, HIG, Android | ECC accessibility | reference/wcag § References | mantido | — |
| 62 | Skills relacionadas: frontend-patterns, design-system, liquid-glass-design, swiftui-patterns | ECC accessibility | reference/wcag § Related skills | generalizado | trocadas por `design-tokens`, `motion-design` e guias de plataforma (as originais não existem na árvore) |
| 63 | Labels conectados `htmlFor`/`id` (ruim × bom) | frontend-a11y | reference/react-patterns.md § Label Connection | mantido | + nota HTML puro (`for`/`class`) |
| 64 | Campos obrigatórios: asterisco `aria-hidden`, `required` + `aria-required` | frontend-a11y | reference/react-patterns § Required Fields | melhorado | + nota de quando `aria-required` sozinho (com `noValidate`) |
| 65 | Mensagens de erro com `aria-describedby`, `aria-invalid`, `role="alert"` | frontend-a11y | reference/react-patterns § Error Messages | mantido | — |
| 66 | Formulário de login completo | frontend-a11y | reference/react-patterns § Complete Accessible Form | mantido | — |
| 67 | HTML semântico: button, anchor, hierarquia de headings | frontend-a11y | reference/react-patterns § Semantic HTML; SKILL.md § 3 item 3 | mantido | — |
| 68 | ARIA só quando o nativo não basta; ARIA errado é pior que nenhum | frontend-a11y | SKILL.md § 4; reference/react-patterns § ARIA | mantido | — |
| 69 | `aria-label` × `aria-labelledby` | frontend-a11y | reference/react-patterns | mantido | — |
| 70 | `aria-describedby` para descrição suplementar | frontend-a11y | reference/react-patterns | mantido | — |
| 71 | `aria-live` polite × assertive, `StatusMessage` | frontend-a11y | reference/react-patterns | mantido | — |
| 72 | Accordion com `aria-expanded`/`aria-controls`/`useId` | frontend-a11y | reference/react-patterns | mantido | — |
| 73 | Dropdown custom com teclado (setas, Enter/Espaço, Escape) | frontend-a11y | reference/react-patterns § Custom Dropdown | melhorado | corrige bug: opções sem `id` e sem `aria-activedescendant` não eram anunciadas; + preferir `<select>` e padrão APG |
| 74 | Foco do modal: salvar foco, focar o modal, restaurar; trap completo com `focus-trap-react` | frontend-a11y | reference/react-patterns § Modal Focus Restoration | mantido | — |
| 75 | Imagens e ícones: decorativo `alt=""`, alt significativo, botão-ícone com label | frontend-a11y | reference/react-patterns § Images and Icons | mantido | — |
| 76 | Hook `useReducedMotion` e uso | frontend-a11y | reference/react-patterns § Reduced Motion; SKILL.md § 3 item 8 | mantido | — |
| 77 | Anti-padrões: onClick em div, aria-label sem role, placeholder como label, tabIndex positivo, aria-hidden focável, role=button sem teclado | frontend-a11y | reference/react-patterns § Anti-Patterns; SKILL.md § Anti-patterns | fundido | viram tabela com "por que" e "faça" |
| 78 | Checklist antes de submeter componente (8 itens) | frontend-a11y | reference/react-patterns § Checklist; SKILL.md § Verification | mantido | — |
| 79 | Skills relacionadas: frontend-patterns, design-system, motion-foundations/patterns | frontend-a11y | reference/react-patterns § Related skills | generalizado | trocadas por `design-tokens`, `motion-design`, `react-patterns` |
| 80 | Ferramentas de review (CodeRabbit, ESLint a11y) como gatilho | frontend-a11y | reference/react-patterns § When to Activate | generalizado | marcas viram exemplo rotulado; nome real do plugin ESLint |

## Melhorias
- Uma skill de ponta a ponta: escopo → varredura → passada manual de 8 itens → correção → relatório, cada etapa com critério de pronto.
- Passada manual explícita (teclado, foco, leitores de tela por SO, zoom, contraste, alvos, formulários, motion) cobrindo o que o axe não vê.
- Script autocontido, sem plugin, com `package.json` fixado e 13 testes que rodam sem navegador.
- Alternativas sem Node (axe DevTools, Lighthouse) e para apps nativos (Accessibility Inspector, Accessibility Scanner).
- Números de SC corrigidos e completados para WCAG 2.2.
- Tabela de quando usar esta skill × `runtime-ux-audit`, `design-review`, `ui-reviewer`, `ux-reviewer`, `frontend-design`/`ui-craft`/`impeccable`, `e2e-testing`/`webapp-testing`.

## Decisões de fusão
- As três fontes viram uma skill: o atelier é o detector automático, o ECC accessibility é o padrão (o que checar) e o frontend-a11y é o corretor (como consertar). Separadas, nenhuma fecha o ciclo auditar → corrigir → verificar.
- Divergência de SC: o ECC atribuía "foco visível" ao SC 2.4.11; adotou-se o texto da norma (2.4.7 foco visível, 2.4.11 foco não encoberto).
- Divergência de nível: atelier usa 2.1 AA por padrão, ECC 2.2 AA. Mantido 2.1 AA como padrão do script (é o que o axe cobre com mais regras estáveis) e 2.2 recomendado para trabalho novo via `--tags ...,wcag22aa`.
