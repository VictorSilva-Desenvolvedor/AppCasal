# Origem — react-patterns

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| affaan-m/ECC | skills/react-patterns/SKILL.md | d2ef268 | MIT | base (princípios, decisões, composição) |
| affaan-m/ECC | skills/react-testing/SKILL.md | d2ef268 | MIT | fundida (testes) |
| affaan-m/ECC | skills/react-performance/SKILL.md | d2ef268 | MIT | fundida (performance; derivada de vercel-labs/agent-skills react-best-practices, MIT) |
| jeffallan/claude-skills | skills/react-expert (SKILL.md, references/*.md ×7) | 078a25c | MIT | fundida (fluxo, constraints, references) |

Licenças: `LICENSE-affaan-m-ECC.txt`, `LICENSE-jeffallan-claude-skills.txt` (react-expert declara
`license: MIT`; as skills ECC não declaram e herdam a MIT do repositório; a atribuição à Vercel,
que a ECC já trazia, foi mantida em `reference/performance.md § Attribution`). Os corpos das três
skills ECC foram para `reference/patterns.md`, `reference/testing.md` (parte 1) e
`reference/performance.md` (parte 1); as references do jeffallan para `hooks.md`, `react-19.md`,
`server-components.md`, `state-management.md`, `migration-class-to-modern.md` e as partes 2 de
testing/performance. Toda alteração dentro das references está marcada `[fix]` ou `[add]`.

## Paridade
| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description react-patterns (hooks, RSC, Suspense, forms, data fetching, state tree, a11y) | ECC | frontmatter | fundido | uma description para as quatro fontes |
| 2 | Description react-testing (RTL, Vitest/Jest, MSW, axe, fronteira com E2E) | ECC | frontmatter | fundido | gatilho "React Testing Library" literal |
| 3 | Description react-performance (70+ regras, 8 categorias) | ECC | frontmatter | fundido | gatilhos "re-render", "bundle size", "LCP/INP" |
| 4 | Description react-expert (.jsx/.tsx, App Router, CRA, migração, useActionState) | jeffallan | frontmatter | fundido | extensões e CRA citados |
| 5 | Triggers do metadata (React, JSX, hooks, useState, useEffect, useContext, Server Components, React 19, Suspense, TanStack Query, Redux, Zustand, component, frontend) | jeffallan | frontmatter § Triggers | mantido | os 14 entram literais |
| 6 | Metadata (author, company, version, domain, role, scope, output-format) | jeffallan | ORIGEM.md | generalizado | proveniência fica aqui |
| 7 | related-skills (fullstack-guardian, playwright-expert, test-master) | jeffallan | SKILL.md § When to use (tabela) | generalizado | trocadas por vizinhas reais (`e2e-testing`, `test-driven-development`, `typescript-patterns`…) com critério |
| 8 | Persona "Senior React specialist" | jeffallan | SKILL.md intro | generalizado | persona vira escopo verificável |
| 9 | Rodapé do autor e link de documentação | jeffallan | ORIGEM.md § Fontes | generalizado | autoria só na proveniência |
| 10 | Knowledge reference | jeffallan | SKILL.md § Where the detail lives | mantido | lista preservada e ligada aos arquivos |
| 11 | When to Use (7 casos) | jeffallan | SKILL.md § When to use | fundido | somado aos 8 da ECC sem repetição |
| 12 | When to Activate react-patterns (8 casos) | ECC | SKILL.md § When to use | fundido | agrupados por tema |
| 13 | When to Activate react-testing (7 casos, inclui migrar de Enzyme) | ECC | SKILL.md § When to use; reference/testing.md | fundido | lista completa mantida na reference |
| 14 | When to Activate react-performance (7 casos) | ECC | SKILL.md § When to use; reference/performance.md | fundido | idem |
| 15 | Workflow 1 analisar requisitos | jeffallan | SKILL.md § Workflow 1 | melhorado | + ler versão, framework, runner e React Compiler; critério *Done* |
| 16 | Workflow 2 escolher padrões | jeffallan | SKILL.md § Workflow 2 | melhorado | ligado às tabelas de decisão; *Done* exige motivo para cada `"use client"` |
| 17 | Workflow 3 implementar com tipos | jeffallan | SKILL.md § Workflow 3 | melhorado | *Done* verificável: nenhum effect que só deriva estado |
| 18 | Workflow 4 `tsc --noEmit` até limpo | jeffallan | SKILL.md § Workflow 4 | melhorado | + ESLint react-hooks e proibição de novo eslint-disable |
| 19 | Workflow 5 otimizar + a11y, voltar ao 4 se quebrar tipos | jeffallan | SKILL.md § Workflow 5 | melhorado | só com medição antes/depois; senão reverte |
| 20 | Workflow 6 testes RTL, corrigir antes de entregar | jeffallan | SKILL.md § Workflow 6 | melhorado | "não afrouxar a query" e teste que falha quando quebra |
| 21 | Reference Guide (7 linhas) | jeffallan | SKILL.md § Where the detail lives | fundido | 8 linhas, inclui patterns.md da ECC |
| 22 | Exemplo Server Component UsersPage | jeffallan | reference/server-components.md; SKILL.md § Decisions | fundido | o exemplo equivalente (ProductList) fica na reference |
| 23 | Exemplo GreetForm useActionState | jeffallan | reference/react-19.md (NewsletterForm) | fundido | mesma API; versão com estado de erro e arquivo de action separado |
| 24 | Exemplo useWindowWidth com cleanup | jeffallan | SKILL.md § Key pattern | mantido | já era o hook mínimo com cleanup |
| 25 | MUST TypeScript strict | jeffallan | SKILL.md § Rules Do | mantido | ligado ao `tsc --noEmit` do fluxo |
| 26 | MUST error boundaries | jeffallan | SKILL.md § Rules Do | melhorado | "por região independente" |
| 27 | MUST keys estáveis | jeffallan | SKILL.md § Rules Do | fundido | + "id do banco" da ECC |
| 28 | MUST cleanup de effects | jeffallan | SKILL.md § Rules Do | melhorado | lista o que precisa de cleanup (inclui AbortController) |
| 29 | MUST HTML semântico e ARIA | jeffallan | SKILL.md § Rules Do | fundido | + teclado, labels e foco da ECC |
| 30 | MUST memoizar callbacks para filhos memoizados | jeffallan | SKILL.md § Rules Do | fundido | junto da regra ECC "não memoize por padrão" e do React Compiler |
| 31 | MUST Suspense para async | jeffallan | SKILL.md § Rules Do | melhorado | "perto do dado" (ECC) |
| 32 | MUST NOT mutar estado | jeffallan | SKILL.md § Rules Don't | melhorado | + props |
| 33 | MUST NOT índice como key | jeffallan | SKILL.md § Rules Do | melhorado | define quando o índice quebra (lista que muda/reordena) |
| 34 | MUST NOT funções dentro do JSX | jeffallan | SKILL.md § Rules (parágrafo final) | melhorado | divergência resolvida: só importa com filho `memo` |
| 35 | MUST NOT esquecer cleanup | jeffallan | SKILL.md § Rules Do; Red flags | fundido | unificado com o item 28 |
| 36 | MUST NOT ignorar avisos do strict mode | jeffallan | SKILL.md § Rules Don't | melhorado | + avisos de `act()` (ECC testing) |
| 37 | MUST NOT pular error boundaries em produção | jeffallan | SKILL.md § Rules Don't | mantido | regra curta, já verificável |
| 38 | Output Templates (3 itens) | jeffallan | SKILL.md § Output when implementing | melhorado | nota de decisão diz onde está cada estado e a medição de memo |
| 39 | Princípio 1 render puro + Cart bom × ruim | ECC | reference/patterns.md; SKILL.md § Key pattern | mantido | o par já era o bom × ruim mínimo |
| 40 | Princípio 2 efeitos fora do render | ECC | reference/patterns.md | mantido | frase exata e correta |
| 41 | Princípio 3 composição sobre herança | ECC | reference/patterns.md | mantido | idem |
| 42 | Hooks highlights (top-level, cleanup, updater, não memoizar, extrair com 2+ usos) | ECC | reference/patterns.md; reference/hooks.md § Rules of hooks | melhorado | [add] regras completas no lugar do arquivo de rules externo |
| 43 | Árvore de decisão de onde fica o estado | ECC | SKILL.md § Decisions | melhorado | + ramo URL/search params |
| 44 | "Maioria das páginas não precisa de context/store" | ECC | SKILL.md § Decisions | mantido | conselho correto |
| 45 | Server/Client exemplo ProductPage + AddToCartButton | ECC | reference/patterns.md | melhorado | [fix] params como Promise (Next 15) e `"use client"` em arquivo próprio |
| 46 | Fronteiras Server→Client, Client→Server, não importar Server no Client | ECC | reference/patterns.md; SKILL.md § Decisions | mantido | repetido no SKILL.md por ser a regra mais violada |
| 47 | Suspense + ErrorBoundary exemplo e 3 regras | ECC | reference/patterns.md | mantido | regras precisas (inclui o que boundary não pega) |
| 48 | Form action React 19 (UserForm) | ECC | reference/patterns.md | melhorado | [fix] `"use server"` inline em arquivo client é inválido: action em módulo próprio; [add] auth |
| 49 | Controlled inputs: quando | ECC | reference/patterns.md; SKILL.md § Decisions | mantido | critério de três casos já claro |
| 50 | Forms complexos com biblioteca | ECC | reference/patterns.md; SKILL.md § Decisions | mantido | idem |
| 51 | Matriz de data fetching (5 linhas) | ECC | SKILL.md § Decisions | melhorado | + `Promise.all` para chamadas independentes |
| 52 | Evitar useEffect + fetch | ECC | SKILL.md § Decisions; Red flags | mantido | quatro motivos concretos |
| 53 | Receitas de composição: children, named slots, compound, render prop + alternativa hook | ECC | reference/patterns.md | mantido | quatro receitas com código |
| 54 | Quando React.memo ajuda (3 condições) | ECC | reference/patterns.md | mantido | critério já verificável |
| 55 | Evitar cascatas: estado para baixo, contexto dividido, useSyncExternalStore | ECC | reference/patterns.md | melhorado | [fix] "lift state down" corrigido para colocar estado para baixo |
| 56 | Listas: key estável, virtualizar acima de ~50 | ECC | reference/patterns.md; reference/performance.md parte 2 | fundido | divergência 50 × 1000 registrada na quick reference |
| 57 | Acessibilidade (6 regras) | ECC | reference/patterns.md; SKILL.md § Rules Do | generalizado | links ECC trocados por `accessibility-audit` |
| 58 | Routing agnóstico | ECC | reference/patterns.md; SKILL.md § Where the detail lives | mantido | lista de roteadores mantida |
| 59 | Out of scope: Next.js, React Native, Remix | ECC | reference/patterns.md | generalizado | React Native descrito como capacidade (não há skill na árvore) |
| 60 | Related (rules, skills, agents react-reviewer/build-resolver, comandos) | ECC | reference/patterns.md § Related | generalizado | [add] alternativa sem agentes/comandos |
| 61 | Exemplo useDebounce + useQuery | ECC | reference/patterns.md | mantido | exemplo completo e correto |
| 62 | Exemplo useOptimistic MessageList | ECC | reference/patterns.md | mantido | idem |
| 63 | Exemplo contexto dividido | ECC | reference/patterns.md | mantido | idem |
| 64 | Princípio testar o que o usuário vê (deve / não deve) | ECC | reference/testing.md | mantido | listas exatas |
| 65 | Tabela de runners (Vitest, Jest, Playwright CT, Cypress CT) | ECC | reference/testing.md | mantido | critério de escolha claro |
| 66 | Prioridade de queries (3 níveis) + getBy/queryBy/findBy | ECC | reference/testing.md | mantido | igual à doc oficial |
| 67 | userEvent (setup, await, × fireEvent) | ECC | reference/testing.md | mantido | idem |
| 68 | Padrões async (findBy, waitFor, waitForElementToBeRemoved; nunca setTimeout) | ECC | reference/testing.md | mantido | idem |
| 69 | MSW setup com onUnhandledRequest error e override por teste | ECC | reference/testing.md | mantido | exemplo canônico do MSW 2 |
| 70 | renderWithProviders em test-utils | ECC | reference/testing.md | mantido | já cria QueryClient por render |
| 71 | renderHook (useCounter, useUser com wrapper e QueryClient fora do wrapper) | ECC | reference/testing.md | mantido | comentário do porquê já presente |
| 72 | axe em testes e o que pega (limite de contraste no JSDOM) | ECC | reference/testing.md | generalizado | link ECC trocado por `accessibility-audit` |
| 73 | Quando não usar snapshot + usos aceitáveis | ECC | reference/testing.md | mantido | critério claro |
| 74 | Limites do JSDOM e fronteira RTL × Playwright CT × E2E | ECC | reference/testing.md; SKILL.md § When to use | generalizado | aponta `e2e-testing` |
| 75 | Metas de cobertura por camada + config vitest | ECC | reference/testing.md | mantido | tabela já precisa |
| 76 | Anti-padrões de teste (7) | ECC | reference/testing.md; SKILL.md § Red flags | fundido | os três mais comuns repetidos como red flag |
| 77 | Fluxo TDD (RED/GREEN/REFACTOR, 6 passos) | ECC | reference/testing.md | mantido | aponta `test-driven-development` para a disciplina |
| 78 | Comandos Vitest/Jest/CI | ECC | reference/testing.md | melhorado | [add] variante PowerShell/cmd |
| 79 | Related de testing (agentes, comandos) | ECC | reference/testing.md § Related | generalizado | [add] alternativa sem agentes |
| 80 | Exemplos: form com MSW, error boundary com spy restaurado, Suspense | ECC | reference/testing.md | mantido | código já correto |
| 81 | Teste básico e de clique | jeffallan | reference/testing.md parte 2 | mantido | menor exemplo possível |
| 82 | Query priority (jeffallan) | jeffallan | reference/testing.md parte 2 | mantido | duplicata curta, útil como cola |
| 83 | Teste de formulário com selectOptions | jeffallan | reference/testing.md parte 2 | mantido | cobre `selectOptions`, ausente na ECC |
| 84 | renderWithProviders com wrapper | jeffallan | reference/testing.md parte 2 | melhorado | [fix] QueryClient global vazava cache entre testes |
| 85 | MSW básico e caso de erro | jeffallan | reference/testing.md parte 2 | melhorado | [fix] onUnhandledRequest error |
| 86 | Testar hooks (useCounter, useDebounce com fake timers) | jeffallan | reference/testing.md parte 2 | melhorado | [add] userEvent com advanceTimers |
| 87 | Quick reference de queries e padrões | jeffallan | reference/testing.md parte 2 | mantido | tabelas exatas |
| 88 | Índice de prioridades (8 categorias, prefixos) | ECC perf | reference/performance.md | mantido | tabela organiza a revisão top-down, citada no fluxo |
| 89 | Waterfalls: condição barata antes do await | ECC perf | reference/performance.md § 1 | mantido | par incorreto × correto |
| 90 | Adiar await até usar | ECC perf | reference/performance.md § 1 | mantido | idem |
| 91 | Promise.all para independentes | ECC perf | reference/performance.md § 1; SKILL.md § Decisions | mantido | idem |
| 92 | Dependências parciais: começar cedo, aguardar tarde | ECC perf | reference/performance.md § 1 | mantido | idem |
| 93 | Suspense para streaming (reservar espaço) | ECC perf | reference/performance.md § 1 | mantido | inclui o trade-off de CLS |
| 94 | RSC paralelo por composição | ECC perf | reference/performance.md § 1 | mantido | idem |
| 95 | Imports diretos × barrel + optimizePackageImports | ECC perf | reference/performance.md § 2 | mantido | link oficial mantido |
| 96 | Caminhos estaticamente analisáveis em import() | ECC perf | reference/performance.md § 2 | mantido | idem |
| 97 | dynamic() para componentes pesados | ECC perf | reference/performance.md § 2 | mantido | idem |
| 98 | Scripts de terceiros após hidratação | ECC perf | reference/performance.md § 2 | mantido | idem |
| 99 | Carregamento condicional de módulo | ECC perf | reference/performance.md § 2 | mantido | idem |
| 100 | Preload em hover/focus | ECC perf | reference/performance.md § 2 | mantido | idem |
| 101 | Autenticar Server Actions | ECC perf | reference/performance.md § 3; SKILL.md § Rules Do | melhorado | promovido a regra do SKILL.md e repetido nas actions das references |
| 102 | React.cache por requisição | ECC perf | reference/performance.md § 3 | mantido | idem |
| 103 | LRU / unstable_cache entre requisições | ECC perf | reference/performance.md § 3 | mantido | idem |
| 104 | Evitar serialização duplicada em props RSC | ECC perf | reference/performance.md § 3 | mantido | idem |
| 105 | I/O estático no escopo do módulo | ECC perf | reference/performance.md § 3 | mantido | idem |
| 106 | Sem estado mutável de módulo no servidor | ECC perf | reference/performance.md § 3; SKILL.md § Rules Don't | melhorado | promovido a regra |
| 107 | Mínimo de dados para Client Components | ECC perf | reference/performance.md § 3 | mantido | idem |
| 108 | Promise.all por item aninhado | ECC perf | reference/performance.md § 3 | mantido | idem |
| 109 | after() do Next 15 | ECC perf | reference/performance.md § 3 | mantido | idem |
| 110 | SWR/TanStack para dedupe | ECC perf | reference/performance.md § 4 | mantido | idem |
| 111 | Dedupe de listeners globais (createScrollHook) | ECC perf | reference/performance.md § 4 | melhorado | [add] implementação real com useSyncExternalStore (a fonte só citava o nome) |
| 112 | Listeners passivos | ECC perf | reference/performance.md § 4 | mantido | idem |
| 113 | localStorage com versão e pequeno | ECC perf | reference/performance.md § 4 | mantido | idem |
| 114 | Rerender: não assinar estado usado só em callback | ECC perf | reference/performance.md § 5 | mantido | idem |
| 115 | Extrair trabalho caro para componente memo | ECC perf | reference/performance.md § 5 | mantido | idem |
| 116 | Içar default não primitivo | ECC perf | reference/performance.md § 5 | mantido | idem |
| 117 | Deps primitivas em effects | ECC perf | reference/performance.md § 5 | mantido | idem |
| 118 | Assinar booleano derivado | ECC perf | reference/performance.md § 5; reference/state-management.md | mantido | repetido na nota de Zustand |
| 119 | Derivar no render | ECC perf | reference/performance.md § 5; SKILL.md § Key pattern | mantido | idem |
| 120 | setState funcional para callback estável | ECC perf | reference/performance.md § 5 | mantido | idem |
| 121 | Inicializador preguiçoso de useState | ECC perf | reference/performance.md § 5 | mantido | idem |
| 122 | Não memoizar primitivos simples | ECC perf | reference/performance.md § 5 | mantido | idem |
| 123 | Separar hooks com deps independentes | ECC perf | reference/performance.md § 5 | mantido | idem |
| 124 | Lógica de interação em handlers | ECC perf | reference/performance.md § 5 | mantido | idem |
| 125 | startTransition para não urgentes | ECC perf | reference/performance.md § 5 | mantido | idem |
| 126 | useDeferredValue | ECC perf | reference/performance.md § 5 | mantido | idem |
| 127 | useRef para valores transitórios | ECC perf | reference/performance.md § 5 | mantido | idem |
| 128 | Não definir componente dentro de componente | ECC perf | reference/performance.md § 5; SKILL.md § Rules Don't | melhorado | promovido a regra |
| 129 | Animar o wrapper, não o SVG | ECC perf | reference/performance.md § 6 | mantido | idem |
| 130 | content-visibility: auto | ECC perf | reference/performance.md § 6 | mantido | idem |
| 131 | Içar JSX estático | ECC perf | reference/performance.md § 6 | mantido | idem |
| 132 | Precisão de coordenadas SVG | ECC perf | reference/performance.md § 6 | mantido | idem |
| 133 | Script inline anti-flicker antes da hidratação | ECC perf | reference/performance.md § 6 | mantido | idem |
| 134 | suppressHydrationWarning só em folha | ECC perf | reference/performance.md § 6 | mantido | idem |
| 135 | `<Activity>` | ECC perf | reference/performance.md § 6 | melhorado | [fix] versão correta (19.2) |
| 136 | Ternário em vez de `&&` | ECC perf | reference/performance.md § 6; SKILL.md § Rules Don't | melhorado | promovido a regra |
| 137 | useTransition para loading | ECC perf | reference/performance.md § 6 | mantido | idem |
| 138 | preload/preconnect do react-dom | ECC perf | reference/performance.md § 6; reference/react-19.md | mantido | citado também na lista de novidades do 19 |
| 139 | defer/async em script | ECC perf | reference/performance.md § 6 | mantido | idem |
| 140 | 14 micro-regras de JS (batch DOM, Map, cache, regex, min/max, Set, toSorted, flatMap, requestIdleCallback…) | ECC perf | reference/performance.md § 7 | mantido | lista exata, prioridade baixa explícita |
| 141 | useEffectEvent fora das deps | ECC perf | reference/performance.md § 8 | mantido | idem |
| 142 | Event handler refs | ECC perf | reference/performance.md § 8 | melhorado | [fix] useLayoutEffect em vez de useEffect |
| 143 | Init uma vez por carga do app | ECC perf | reference/performance.md § 8 | mantido | idem |
| 144 | useLatest | ECC perf | reference/performance.md § 8 | melhorado | [fix] escrita de ref no render violava as regras do React |
| 145 | Ferramentas automáticas (optimizePackageImports, React Compiler, Turbopack, analyzer) | ECC perf | reference/performance.md; SKILL.md § Workflow 1 | melhorado | [fix] React Compiler estável 1.0; checar no passo 1 |
| 146 | Rebaixar regras rerender com React Compiler | ECC perf | reference/performance.md; SKILL.md § Rules Do | mantido | virou regra de memoização |
| 147 | Mapa Web Vitals (LCP, INP, CLS, TBT, FID) | ECC perf | reference/performance.md | melhorado | [fix] FID saiu do CWV em 2024 |
| 148 | Related de performance | ECC perf | reference/performance.md § Related | generalizado | [add] alternativa sem agentes |
| 149 | Atribuição à Vercel | ECC perf | reference/performance.md § Attribution | mantido | exigência da MIT upstream |
| 150 | React.memo e comparador custom | jeffallan | reference/performance.md parte 2 | melhorado | [fix] comparador ignorava campos lidos no render |
| 151 | Evitar re-render com objeto/função inline | jeffallan | reference/performance.md parte 2 | melhorado | [fix] só importa com filho memo |
| 152 | lazy() e split por rota | jeffallan | reference/performance.md parte 2 | mantido | exemplo correto |
| 153 | Virtualização com @tanstack/react-virtual | jeffallan | reference/performance.md parte 2 | melhorado | [fix] pai sem position relative; translateY |
| 154 | useMemo para cálculo caro (Analytics) | jeffallan | reference/performance.md parte 2 | melhorado | [fix] NaN com lista vazia e estouro de pilha no spread |
| 155 | useTransition na busca | jeffallan | reference/performance.md parte 2 | mantido | exemplo correto |
| 156 | Quick reference técnica × quando e anti-padrão × correção | jeffallan | reference/performance.md parte 2 | melhorado | divergência 1000 × 50 itens anotada |
| 157 | useApi com AbortController | jeffallan | reference/hooks.md | melhorado | [fix] loading não resetava ao trocar url e virava false em abort; [add] preferir Query |
| 158 | useDebounce + uso | jeffallan | reference/hooks.md | mantido | código correto |
| 159 | useLocalStorage | jeffallan | reference/hooks.md | melhorado | [fix] JSON inválido, storage bloqueado e valor falsy |
| 160 | useMediaQuery | jeffallan | reference/hooks.md | melhorado | [add] versão useSyncExternalStore sem mismatch de hidratação |
| 161 | useCallback & useMemo: quando | jeffallan | reference/hooks.md | melhorado | [add] nota do React Compiler |
| 162 | Cleanup de effect e flag cancelled | jeffallan | reference/hooks.md | mantido | os dois padrões canônicos |
| 163 | Quick reference de hooks e custom hooks | jeffallan | reference/hooks.md | melhorado | [add] useSyncExternalStore e useEffectEvent |
| 164 | use() com promise e Suspense | jeffallan | reference/react-19.md | melhorado | [fix] promise criada no render de client suspende para sempre |
| 165 | use(context) condicional | jeffallan | reference/react-19.md | mantido | exemplo exato |
| 166 | useActionState NewsletterForm | jeffallan | reference/react-19.md | melhorado | [fix] action em módulo `'use server'` separado |
| 167 | useFormStatus dentro do form | jeffallan | reference/react-19.md | mantido | exemplo correto |
| 168 | useOptimistic TodoList | jeffallan | reference/react-19.md | mantido | idem |
| 169 | ref como prop | jeffallan | reference/react-19.md | mantido | idem |
| 170 | Quick reference React 19 | jeffallan | reference/react-19.md | melhorado | [add] head hoisting, Context como provider, cleanup de ref, 19.2, Compiler |
| 171 | Server × Client (pode / não pode) | jeffallan | reference/server-components.md | melhorado | [fix] estado `loading` nunca setado → useTransition |
| 172 | Fetch com revalidate e Promise.all | jeffallan | reference/server-components.md | mantido | exemplo correto |
| 173 | Streaming com Suspense | jeffallan | reference/server-components.md | mantido | idem |
| 174 | Passar dado serializável ao client | jeffallan | reference/server-components.md | mantido | idem |
| 175 | Server Actions com revalidatePath | jeffallan | reference/server-components.md | melhorado | [add] auth e validação |
| 176 | Quick reference server/client | jeffallan | reference/server-components.md | melhorado | [add] `server-only` |
| 177 | useState com updater | jeffallan | reference/state-management.md | mantido | exemplo mínimo |
| 178 | Context ThemeProvider + useTheme com erro fora do provider | jeffallan | reference/state-management.md | melhorado | [fix] value memoizado |
| 179 | Zustand com persist | jeffallan | reference/state-management.md | melhorado | "Recommended" virou "bom padrão para estado de cliente" (Query para servidor) |
| 180 | Redux Toolkit com hooks tipados withTypes | jeffallan | reference/state-management.md | mantido | API atual do RTK |
| 181 | TanStack Query com mutation e invalidate | jeffallan | reference/state-management.md | mantido | idem |
| 182 | Quick reference de soluções | jeffallan | reference/state-management.md | melhorado | [add] regra "servidor não vai para store" |
| 183 | Migração: quando migrar / não migrar / prioridade | jeffallan | reference/migration-class-to-modern.md | mantido | listas exatas |
| 184 | Mapa ciclo de vida → hooks (11 linhas) | jeffallan | reference/migration-class-to-modern.md | melhorado | + react-error-boundary |
| 185 | Padrão 1 constructor → useState | jeffallan | reference/migration-class-to-modern.md | mantido | par antes/depois |
| 186 | Padrão 2 lifecycles → useEffect | jeffallan | reference/migration-class-to-modern.md | melhorado | [fix] motivo da flag cancelled é corrida, não leak |
| 187 | Padrão 3 shouldComponentUpdate → memo | jeffallan | reference/migration-class-to-modern.md | mantido | idem |
| 188 | Padrão 4 useReducer (TodoManager) | jeffallan | reference/migration-class-to-modern.md | mantido | idem |
| 189 | Padrão 5 refs | jeffallan | reference/migration-class-to-modern.md | mantido | idem |
| 190 | Padrão 6 HOC → hook (withAuth/useAuth) | jeffallan | reference/migration-class-to-modern.md | mantido | idem |
| 191 | Padrão 7 render props → hook (useMouse) | jeffallan | reference/migration-class-to-modern.md | mantido | idem |
| 192 | Padrão 8 contexto | jeffallan | reference/migration-class-to-modern.md | mantido | já memoiza o value |
| 193 | Migração para Server Components + árvore server × client | jeffallan | reference/migration-class-to-modern.md | melhorado | [fix] params Promise |
| 194 | Armadilhas: closure velha, deps faltando, memo demais | jeffallan | reference/migration-class-to-modern.md | melhorado | [fix] função `fetch` sombreava o global |
| 195 | Checklist antes/durante/depois | jeffallan | reference/migration-class-to-modern.md | mantido | caixas verificáveis |
| 196 | Estratégia gradual em 4 fases + "nunca" | jeffallan | reference/migration-class-to-modern.md | mantido | idem |

## Melhorias
- Uma skill para React (escrever, testar, acelerar), com fluxo de 6 etapas e *Done* em cada uma,
  tabelas de decisão (estado, dados, server × client, forms), regras Do/Don't, red flags e
  "Verify the skill worked".
- Bugs reais corrigidos: `"use server"` inline em arquivo client (duas fontes), `use()` com
  promise criada no render, params síncrono do Next 15, useLatest escrevendo ref no render,
  useApi com loading errado, useLocalStorage que quebrava com JSON inválido, comparador de memo
  incompleto, virtualização sem pai posicionado, QueryClient global em testes, `fetch` sombreado.
- Atualização para React 19.2 / Compiler 1.0 / INP.
- Portabilidade: comandos de CI em PowerShell e cmd.

## Decisões de fusão
- As quatro fontes têm o mesmo gatilho ("escrever React"); react-testing e react-performance só
  servem a React (testes genéricos são de `test-driven-development`/`e2e-testing`): entram como
  references.
- Divergência "funções inline no JSX causam re-render" (jeffallan) × "não memoize por padrão"
  (ECC): vence a ECC, por ser o comportamento real; a regra jeffallan fica restrita a filhos `memo`.
- Divergência de limiar de virtualização (~50 linhas não triviais × 1000 itens): ambos anotados;
  o critério é o custo da linha, não a contagem.
- As `rules/react/*` da ECC estão fora das fontes do ROADMAP; as regras de hooks que o SKILL
  citava foram reescritas em `reference/hooks.md § Rules of hooks`.
- react-native-patterns (ECC) não está na lista da linha 35 e não foi fundida.
