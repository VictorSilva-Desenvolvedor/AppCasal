# Origem — typescript-patterns

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| affaan-m/ECC | skills/typescript-patterns/SKILL.md | d2ef268 | MIT | base (princípios, runtime) |
| jeffallan/claude-skills | skills/typescript-pro (SKILL.md, references/*.md ×5) | 078a25c | MIT | fundida (fluxo, constraints, references de tipos) |

Licenças: `LICENSE-affaan-m-ECC.txt`, `LICENSE-jeffallan-claude-skills.txt` (frontmatter da
typescript-pro declara `license: MIT`). As 5 references do jeffallan foram copiadas para
`reference/` com nota de origem e as correções listadas abaixo; as seções de runtime da ECC
(linhas 277–538) foram para `reference/runtime-patterns.md` com as correções listadas.

## Paridade
| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description ECC (strict, tipos, narrowing, unions, generics, async, erros, módulos, deps, testes de tipo) | ECC | frontmatter | fundido | uma description cobre as duas fontes |
| 2 | Description jeffallan (tipos avançados, guards, utility, branded, tRPC, monorepo) + triggers do metadata | jeffallan | frontmatter | fundido | os 9 triggers do metadata viram gatilhos literais |
| 3 | Metadata jeffallan (author, version, domain, role, scope, output-format) | jeffallan | ORIGEM.md | generalizado | proveniência fica aqui; frontmatter só `license` |
| 4 | Related skills jeffallan (fullstack-guardian, api-designer) | jeffallan | § When to use (tabela) | generalizado | trocadas por `api-design`, `hexagonal-architecture` da árvore |
| 5 | Related skills ECC (nestjs-, frontend-, prisma-patterns, rules/typescript) | ECC | § When to use (tabela) | generalizado | não existem na árvore; `react-patterns` cobre frontend; as "rules" viraram § Core rules (o "quando") |
| 6 | Princípio: forçar o sistema de tipos a trabalhar | ECC | intro | mantido | frase-guia da skill |
| 7 | Quando ativar: código novo TS/JS | ECC | § When to use | mantido | gatilho direto, já preciso |
| 8 | Quando ativar: revisar PR `.ts/.tsx` | ECC | § When to use | mantido | gatilho de revisão por extensão de arquivo, objetivo e verificável |
| 9 | Quando ativar: remover `any`, apertar tipos | ECC | § When to use | mantido | gatilho de refatoração concreto (remover `any`), sem ambiguidade |
| 10 | Quando ativar: desenhar tipos/generics/fronteiras | ECC | § When to use | fundido | + "type-first API design" do jeffallan |
| 11 | Quando ativar: setup/upgrade de tsconfig | ECC | § When to use | fundido | + project references (jeffallan) |
| 12 | Quando ativar: erros de tipo em cascata = problema de design | ECC | § When to use | mantido | heurística diagnóstica útil (cascata de erros aponta design, não sintaxe); nada a acrescentar |
| 13 | Fluxo 1: analisar arquitetura de tipos (tsconfig, cobertura, build) | jeffallan | § Workflow 1 | melhorado | + critério de pronto |
| 14 | Fluxo 2: design type-first (branded, generics, utility) | jeffallan | § Workflow 2 | melhorado | + quando usar cada um |
| 15 | Fluxo 3: implementar com guards/unions e `tsc --noEmit` | jeffallan | § Workflow 3 | melhorado | critério: nenhum `any`/`as` sem justificativa |
| 16 | Fluxo 4: otimizar build e re-rodar tsc | jeffallan | § Workflow 4 | melhorado | critério de tempo de build |
| 17 | Fluxo 5: type-coverage, retornos explícitos, iterar 3–4 | jeffallan | § Workflow 5 | melhorado | + comando `type-coverage --at-least` |
| 18 | Strict é o baseline; não compilar em strict = migração | ECC | § Core rules 1 | mantido | regra binária (compila em strict ou é migração) já dá critério verificável |
| 19 | tsconfig estrito (ECC: 10 flags) | ECC | § Strict tsconfig baseline | fundido | unido ao tsconfig do jeffallan |
| 20 | tsconfig recomendado (jeffallan: target, NodeNext, isolatedModules, declaration, incremental, skipLibCheck false) | jeffallan | § Strict tsconfig baseline | fundido | + comentários por flag |
| 21 | Padrão para `noUncheckedIndexedAccess` ruidoso (desestruturar e checar) | ECC | § Strict tsconfig baseline | mantido | solução idiomática (desestruturar + checar) já é a recomendada pelo time do TS; sem alternativa melhor |
| 22 | `any` é bug; `unknown` + narrowing; exemplo parseConfig ruim × bom | ECC | § Core rules 2; § unknown + narrowing | mantido | exemplo integral |
| 23 | APIs públicas tipadas, locais inferidos; exemplo formatUser | ECC | § Core rules 3; § Explicit public contract | mantido | fronteira explícita × inferência local é o consenso atual; exemplo formatUser mostra os dois lados |
| 24 | Interfaces × type aliases; literal unions sobre enum | ECC | § Interfaces vs type aliases; § Core rules 7 | mantido | critério de escolha interface/type e preferência por union literal sobre enum já vêm com motivo (declaration merging, emissão de runtime) |
| 25 | Discriminated union como máquina de estado + assertNever (Transaction) | ECC | § Discriminated union; reference/type-guards.md | fundido | unido ao RequestState do jeffallan; guard via `Extract<>` |
| 26 | Exemplo RequestState + isSuccess + switch exaustivo | jeffallan | § Discriminated union | melhorado | assertNever reutilizável |
| 27 | Brands com unique symbol + ensureCustomerId; manter cast perto da validação | ECC | § Branded types | mantido | unique symbol é o encoding de brand mais seguro; a regra de cast perto da validação já fecha o buraco |
| 28 | Brand<T,B> com __brand, UserId/OrderId, getOrder | jeffallan | § Branded types | melhorado | + exemplo ruim (cast sem validação) e quando brand vale |
| 29 | Generics para tipos dependentes do chamador; getCached ruim × bom; constranger generics | ECC | § Generics, options objects, readonly | mantido | exemplo getCached ruim × bom mostra generic inútil vs. útil; regra de constranger cobre o caso de borda |
| 30 | Options object sobre parâmetros posicionais | ECC | § Generics, options objects, readonly | mantido | regra curta de legibilidade em call site; não pede exemplo extra |
| 31 | Validar na fronteira com Zod | ECC | § Core rules 4; § unknown + narrowing | mantido | Zod é a biblioteca de validação mais usada no ecossistema; a regra já diz onde (fronteira) e por quê |
| 32 | Type predicates (isConfig) e assertion functions (assertIsStringArray) | ECC | § Type predicates | mantido | isConfig e assertIsStringArray cobrem as duas formas de narrowing customizado com código executável |
| 33 | Readonly por padrão; freeze só em fronteira | ECC | § Generics, options objects, readonly | mantido | distingue imutabilidade de tipo (grátis) de freeze em runtime (custo), que é a distinção certa |
| 34 | Erros: try/catch onde se age; exemplo loadUser/getUser com validação de ID | ECC | reference/runtime-patterns.md | mantido | "per the coding-style rules" (regra externa) removido do texto |
| 35 | Result types para falhas esperadas | ECC | reference/runtime-patterns.md | mantido | exemplo Result já discrimina por `ok`, compatível com a seção de discriminated unions do SKILL.md |
| 36 | Preservar contexto com `{ cause }` | ECC | reference/runtime-patterns.md | mantido | `{ cause }` é ES2022 padrão; exemplo mostra o encadeamento e não há forma mais simples |
| 37 | Promise.allSettled para fan-out independente; all para fail-fast | ECC | reference/runtime-patterns.md | mantido | critério allSettled × all é binário (independente × fail-fast) e correto |
| 38 | Concorrência limitada mapWithConcurrency (comentários de sparse/rejeição) | ECC | reference/runtime-patterns.md | mantido | mapWithConcurrency já trata array esparso e rejeição nos comentários, os dois casos de borda reais |
| 39 | Timeouts e cancelamento (AbortSignal, withTimeout) | ECC | reference/runtime-patterns.md | mantido | AbortSignal.timeout e withTimeout cobrem runtime moderno e fallback; nada faltava |
| 40 | Disciplina null/undefined; evitar truthiness | ECC | reference/runtime-patterns.md | mantido | mostra o bug clássico de `0`/`''` falsy e a correção com `??`/checagem explícita |
| 41 | Módulos pequenos, named exports, re-export no index | ECC | reference/runtime-patterns.md | mantido | regra de módulos com named exports já explica o motivo (rename seguro, tree-shaking) |
| 42 | Barrels inchados e imports circulares | ECC | reference/runtime-patterns.md | melhorado | corrige "submission boundary" → "module boundary" |
| 43 | Dividir por direção de dependência (domain→application→infrastructure) | ECC | reference/runtime-patterns.md | mantido | aponta também para `hexagonal-architecture` na tabela de vizinhas |
| 44 | Diagnosticar antes de adicionar dependências | ECC | reference/runtime-patterns.md | mantido | passo de diagnóstico antes de `npm i` é curto, verificável e específico |
| 45 | Validação runtime: escolher um modelo | ECC | reference/runtime-patterns.md; § unknown + narrowing | melhorado | frase confusa sobre "validators type-first" ganhou exemplos (typia, ts-runtime-checks) |
| 46 | Compilador incremental e rápido (composite, incremental, bundler) | ECC | reference/runtime-patterns.md; § Workflow 4 | mantido | flags (`composite`, `incremental`, `moduleResolution: bundler`) são as atuais do TS 5.x; também ecoadas no Workflow 4 |
| 47 | Performance: tipos são grátis, estruturas não | ECC | reference/runtime-patterns.md; § Anti-patterns | mantido | princípio custo-zero de tipos × custo real de estruturas já vem com exemplo e entra nos anti-padrões |
| 48 | Evitar cópia desnecessária de objetos | ECC | reference/runtime-patterns.md | melhorado | título "Renaming" corrigido para "Copying" |
| 49 | Memoizar computação idempotente com Map de vida explícita | ECC | reference/runtime-patterns.md | mantido | exemplo de Map com ciclo de vida explícito já evita o vazamento de memória que é o risco do memo |
| 50 | Teste de tipo com expectTypeOf | ECC | § satisfies and type-level tests; reference/runtime-patterns.md | mantido | expectTypeOf (vitest) é a API atual de teste de tipo; exemplo compila e falha onde deve |
| 51 | `satisfies` preserva literais | ECC | § Core rules 8; § satisfies | mantido | exemplo de `satisfies` mostra o literal preservado vs. alargado por anotação; é o caso de uso canônico |
| 52 | Comandos essenciais (tsc, watch, vitest, eslint, prettier) | ECC | § Tooling | melhorado | + type-coverage e extendedDiagnostics; nota multiplataforma |
| 53 | Baseline typescript-eslint recommended-type-checked | ECC | § Tooling | mantido | preset `recommended-type-checked` é o ponto de partida oficial do typescript-eslint |
| 54 | Anti-padrões ECC (any, as, callbacks, enum, god types, optional-only, silent catch, sync/async) | ECC | § Anti-patterns | mantido | os 8 com exemplo do sync/async |
| 55 | "Remember": sistema de tipos é ferramenta de prova | ECC | § Anti-patterns (fecho) | mantido | fecho de uma linha que resume a skill; mantido como lembrete final |
| 56 | MUST: strict, type-first, branded, satisfies, unions, declarations, inferência | jeffallan | § Core rules 1, 6, 8, 10, 11 | fundido | "branded para domain modeling" virou regra condicional (só IDs/unidades confundíveis) |
| 57 | MUST: "Use `Annotated` pattern with type predicates" | jeffallan | § Core rules; § Type predicates | generalizado | `Annotated` é idioma Python; virou "anote guards com type predicates" |
| 58 | MUST NOT: any, cobertura pública, misturar imports, strictNullChecks, as, warnings, d.ts, enums | jeffallan | § Core rules 2, 5, 7, 9, 10, 12; § Anti-patterns | fundido | cada item tem regra numerada |
| 59 | DeepReadonly e RequireExactlyOne (exemplos do SKILL) | jeffallan | reference/utility-types.md | fundido | já estavam na reference; ponteiro na tabela |
| 60 | Output template (tipos, impl, tsconfig, explicação) | jeffallan | § Output template | melhorado | explicação pede o porquê de cada escolha |
| 61 | Knowledge reference (TS 5.0+, tRPC, project refs…) | jeffallan | frontmatter; § Where the detail lives | fundido | — |
| 62 | tRPC prometido na description sem conteúdo | jeffallan | reference/trpc.md | melhorado | reference nova: router, middleware que estreita contexto, client com `import type`, verificação |
| 63 | Advanced: constraints (getProperty, merge, default, infer) | jeffallan | reference/advanced-types.md | mantido | cópia com nota de origem |
| 64 | Advanced: conditional distributivo × não distributivo, Flatten, NonNullable | jeffallan | reference/advanced-types.md | mantido | cobre distributividade e o truque `[T] extends [U]`, que é a armadilha real desse recurso |
| 65 | Advanced: mapped types (ReadOnly, Partial, Required, Getters com `as`, PickByType) | jeffallan | reference/advanced-types.md | mantido | reimplementar os built-ins mostra como mapped types funcionam; `as` remapping e PickByType cobrem o uso avançado |
| 66 | Advanced: template literal types | jeffallan | reference/advanced-types.md | mantido | exemplos de template literal (eventos, rotas) são os usos reais desse recurso |
| 67 | Advanced: HKT simulado, recursive types, variância, type-level programming, quick reference | jeffallan | reference/advanced-types.md | mantido | seção avançada já marca HKT como simulação e traz quick reference; nada a cortar nem somar |
| 68 | Guards: predicates (isString, isArray genérico, isAdmin) | jeffallan | reference/type-guards.md | mantido | três predicates do simples ao genérico formam progressão didática adequada |
| 69 | Guards: tagged union Result, Shape/getArea, assertNever | jeffallan | reference/type-guards.md | mantido | assertNever é a peça que garante exaustividade em compilação; exemplo Shape/getArea é o padrão |
| 70 | Guards built-in: typeof, instanceof, in, truthiness, igualdade | jeffallan | reference/type-guards.md | mantido | lista os cinco narrowings nativos com exemplo de cada; cobertura completa |
| 71 | Assertion functions: assert, assertIsString, assertIsDefined | jeffallan | reference/type-guards.md | mantido | assert/assertIsString/assertIsDefined cobrem assertion genérica, de tipo e de nulidade |
| 72 | Control flow analysis, branded types, narrowing avançado, quick reference | jeffallan | reference/type-guards.md | mantido | control flow analysis e brand aqui reforçam o SKILL.md com variações; quick reference útil para consulta |
| 73 | Utility built-in (Partial, Required, Readonly, Pick, Omit, Record) | jeffallan | reference/utility-types.md | mantido | tabela de built-ins com exemplo de uso de cada; referência completa do TS |
| 74 | Extração (Extract, Exclude, NonNullable, ReturnType, Parameters, ConstructorParameters…) | jeffallan | reference/utility-types.md | mantido | extração de tipos de funções e construtores com exemplo de cada built-in; completa |
| 75 | Custom, function, advanced, tuple e string utilities; quick reference | jeffallan | reference/utility-types.md | mantido | utilities customizadas (DeepPartial, tuple, string) com quick reference cobrem o que os built-ins não têm |
| 76 | Config: strict mode completo | jeffallan | reference/configuration.md | melhorado | `allowImportingTsExtensions` comentado: o tsc rejeita junto de emit JS |
| 77 | Config: project references (root, shared, frontend) | jeffallan | reference/configuration.md | mantido | estrutura root/shared/frontend é o layout mínimo correto de project references |
| 78 | Config: estratégias de module resolution | jeffallan | reference/configuration.md | melhorado | exemplo bundler ganhou `noEmit` (exigido); "classic/node" explica o porquê de evitar |
| 79 | Config: path mapping, incremental, declaration files (JSDoc) | jeffallan | reference/configuration.md | mantido | path mapping + incremental + declaration via JSDoc cobrem os três casos de config de build reais |
| 80 | Config: build optimization, múltiplas configs (base/build/test) | jeffallan | reference/configuration.md | mantido | padrão base/build/test com `extends` evita duplicação; é a prática recomendada |
| 81 | Config: React+Vite, Next.js, Node+Express | jeffallan | reference/configuration.md | mantido | três configs prontas para os stacks mais comuns (Vite, Next, Express); valores conferidos |
| 82 | Config: tipos globais/módulos, Compiler API, diagnostics/trace, quick reference | jeffallan | reference/configuration.md | mantido | Compiler API e `--generateTrace` são as ferramentas certas para diagnosticar build lento |
| 83 | Patterns: builder (progressivo, fluente, validação em compilação) | jeffallan | reference/patterns.md | mantido | builder progressivo com validação em compilação mostra o ganho real de tipos sobre builder clássico |
| 84 | Patterns: factory abstrata e container DI | jeffallan | reference/patterns.md | mantido | factory abstrata e DI tipado com exemplo executável; sem dependência de framework |
| 85 | Patterns: repository genérico e query builder | jeffallan | reference/patterns.md | mantido | repository genérico e query builder tipado mostram generics constrangidos em uso real |
| 86 | Patterns: API client tipado com ExtractParams | jeffallan | reference/patterns.md | melhorado | `null as any` marcado como placeholder de esboço, com instrução de validar o JSON |
| 87 | Patterns: state machine, decorators Log/Memoize, Result/Either, singleton, quick reference | jeffallan | reference/patterns.md | mantido | state machine tipada, decorators e Result/Either cobrem os padrões restantes; quick reference fecha |

## Melhorias
- Fluxo de 5 etapas do jeffallan com critério de pronto, sobre os princípios da ECC; 12 regras
  numeradas fundem MUST/MUST NOT com as "rules" externas da ECC (que não vieram junto).
- Divergência `skipLibCheck` resolvida com critério (true no dia a dia; job CI false para libs).
- Bugs de config corrigidos (`allowImportingTsExtensions` sem `noEmit`); tRPC ganhou reference real.
- Seção "Verify the skill worked" com comandos; tabela de vizinhas; tabela de onde está o detalhe.

## Decisões de fusão
- typescript-patterns (ECC) e typescript-pro (jeffallan) fazem a mesma coisa: viram uma skill. A
  ECC deu princípios e runtime (mais cuidadosa com segurança: validação de ID antes de montar URL);
  o jeffallan deu o fluxo, as constraints e as references de tipos. Exemplos duplicados (union,
  brand) ficaram com os dois encodings e um critério de escolha.
- `react-patterns` fica separada (gatilho próprio, rodada 3 linha 35).
