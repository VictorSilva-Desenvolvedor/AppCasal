# Origem — test-driven-development

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| obra/superpowers | skills/test-driven-development (SKILL.md, writing-good-tests.md) | 22f0b46 | MIT | base (ciclo, lei de ferro, racionalizações, testes honestos) |
| mikeyobrien/ralph-orchestrator | .claude/skills/test-driven-development/SKILL.md | 64040fd | MIT | fundida (modos de entrada, descoberta de padrões, proptest, evidência de cobertura) |
| ayoubben18/ab-method | .agents/skills/tdd (SKILL.md, tests.md, mocking.md) | 93fdad3 | MIT | fundida (caso de uso primeiro, plano de testes, desafiar o valor, mocks de fronteira, exemplos) |

Licenças: `LICENSE-obra-superpowers.txt`, `LICENSE-mikeyobrien-ralph-orchestrator.txt`, `LICENSE-ayoubben18-ab-method.txt` (texto da raiz de cada repositório; nenhuma das três declara `license:` no frontmatter nem tem `NOTICE`).

O ROADMAP cita "superpowers test-driven-development (+ testing-anti-patterns)". No commit fixado 22f0b46 o antigo `testing-anti-patterns.md` foi renomeado e reescrito como `test-driven-development/writing-good-tests.md` (RELEASE-NOTES do superpowers, ~linhas 266 e 1060). A fonte portada é a versão nova; o conteúdo dos anti-padrões antigos (testar o mock, métodos só de teste em produção, mockar sem entender, mocks incompletos) está todo nela.

No ab-method, `.claude/skills/tdd` são arquivos-symlink; a cópia canônica é `.agents/skills/tdd/`.

## Paridade

| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description "implementing any feature or bugfix, before writing implementation code" | superpowers | SKILL.md frontmatter | fundido | + gatilhos do ab ("red-green-refactor", "integration tests") e do ralph (spec/task); 13 gatilhos reais |
| 2 | Description ralph "três modos de entrada… proptest… backpressure" | ralph | SKILL.md frontmatter | fundido | modos citados na description (spec, task, plano, descrição) |
| 3 | Description ab "build test-first, red-green-refactor, integration tests" | ab-method | SKILL.md frontmatter | fundido | gatilhos preservados literalmente |
| 4 | Frontmatter ralph `type`, `version`, `metadata.internal` | ralph | — (frontmatter só `name`/`description`) | generalizado | chaves internas do plugin sem efeito fora dele; versão fica no git |
| 5 | Overview "Write the test first. Watch it fail. Minimal code" | superpowers | SKILL.md abertura | melhorado | + "Refactor while green" na mesma frase |
| 6 | Core principle: se não viu falhar, não sabe se testa a coisa certa | superpowers | SKILL.md abertura | mantido | frase-núcleo, já ideal |
| 7 | "Violating the letter… is violating the spirit" | superpowers | SKILL.md abertura | fundido | + promessa do ab (protege caso real, falha pelo motivo certo, passa porque o código faz o certo) |
| 8 | Intro ab: cada teste protege caso de uso real, falha certo, passa certo; passos em ordem por caso | ab-method | SKILL.md abertura; § Workflow | mantido | vira frase-núcleo e "once per use case" |
| 9 | Quando usar: features, bugs, refactor, mudança de comportamento | superpowers | SKILL.md § When to use | mantido | lista exata |
| 10 | Exceções com o parceiro: protótipo descartável, código gerado, config | superpowers | SKILL.md § When to use | melhorado | + ponteiro para o portão do plano de testes |
| 11 | "Skip TDD just this once? Stop" | superpowers | SKILL.md § When to use | mantido | + ponteiro para a tabela de racionalizações |
| 12 | Lei de ferro NO PRODUCTION CODE WITHOUT A FAILING TEST FIRST | superpowers | SKILL.md § The Iron Law | mantido | texto canônico |
| 13 | Código antes do teste: apague; sem referência, sem adaptar, sem olhar, delete é delete | superpowers | SKILL.md § The Iron Law | melhorado | + "`git stash` não é deletar" (caso de borda real) |
| 14 | "Implement fresh from tests. Period." | superpowers | SKILL.md § The Iron Law | melhorado | + exploração permitida como spike descartável; refactor puro remete ao passo 4 |
| 15 | Diagrama dot do ciclo red-verify-green-verify-refactor-next | superpowers | SKILL.md § The cycle at a glance | melhorado | ASCII legível em qualquer terminal (dot não renderiza no chat); setas "fix the TEST"/"fix the CODE" explícitas |
| 16 | RED: um teste mínimo mostrando o que deve acontecer | superpowers | SKILL.md § 3 | mantido | — |
| 17 | Exemplo Good `retries failed operations 3 times` | superpowers | SKILL.md § 3 | mantido | código idêntico |
| 18 | Exemplo Bad `retry works` com jest.fn | superpowers | SKILL.md § 3 | mantido | código idêntico |
| 19 | Requisitos: um comportamento, nome claro, código real | superpowers | SKILL.md § 3 | melhorado | + "nomeie a mudança que faria falhar"; + várias asserções ok se provam um caso (ab passo 5) |
| 20 | Verify RED obrigatório, `npm test path` | superpowers | SKILL.md § 4 | melhorado | + comandos pytest/cargo/go |
| 21 | Confirmar: falha (não erro), mensagem esperada, falta de feature (não typo) | superpowers | SKILL.md § 4 | fundido | + exemplo de saída boa × ruim do ab |
| 22 | Teste passa? testando comportamento existente — conserte o teste | superpowers | SKILL.md § 4 | mantido | — |
| 23 | Teste dá erro? conserte e rode até falhar certo | superpowers | SKILL.md § 4 | mantido | — |
| 24 | GREEN: código mais simples; exemplos Good/Bad (YAGNI) | superpowers | SKILL.md § 5 | mantido | código idêntico |
| 25 | Não adicionar features, refatorar outro código, "melhorar" | superpowers | SKILL.md § 5 | mantido | — |
| 26 | Verify GREEN: passa, outros passam, saída limpa | superpowers | SKILL.md § 6 | mantido | + "stray logs" |
| 27 | Falha? conserte o código, não o teste; outros falham? conserte já | superpowers | SKILL.md § 6 | mantido | — |
| 28 | "Other tests" = suíte do projeto; escopo limita entrega, não verificação; falha não citada = relatório falsificado | superpowers | SKILL.md § 6 | melhorado | + `go test ./...`; ligado ao `verification-before-completion` |
| 29 | REFACTOR: duplicação, nomes, helpers; verde; sem comportamento novo | superpowers | SKILL.md § 7 | fundido | + ralph "alinhar com convenções", "re-run after every change", melhorar testes também |
| 30 | Repeat: próximo teste | superpowers | SKILL.md § 9 | mantido | — |
| 31 | Tabela Good Tests (Minimal, Clear, Shows intent) | superpowers | SKILL.md § Good tests | melhorado | + linhas Independent e Deterministic (do ab) |
| 32 | Ponteiro para writing-good-tests com 4 regras | superpowers | SKILL.md § Good tests | melhorado | + 2 regras (fronteira, determinismo); ponteiros para worked-examples e input-modes |
| 33 | 11 racionalizações (simples demais … código sem testes) | superpowers | SKILL.md § Common rationalizations | mantido | todas as 11, texto preservado |
| 34 | — (novas) racionalizações "mock por segurança", "passou de primeira" | superpowers writing-good-tests / ab | SKILL.md § Common rationalizations | melhorado | derivadas dos sinais de alerta das fontes |
| 35 | 13 red flags e "Delete code. Start over" | superpowers | SKILL.md § Red flags | fundido | agrupados em 6 linhas sem perder nenhum + 4 anti-padrões do ralph |
| 36 | Exemplo bug fix: email vazio (RED, verify, GREEN, verify, REFACTOR) | superpowers | SKILL.md § Example: bug fix | melhorado | + aplica o passo 8 (rejeitar todo e-mail ainda passaria?) |
| 37 | Checklist de verificação (8 itens) e "Can't check all boxes? Start over" | superpowers | SKILL.md § Verification checklist | fundido | + suíte completa com falhas nomeadas, mutation check, relatório de 3 itens (ab); exceção de forwarding trivial (writing-good-tests) |
| 38 | When stuck (4 problemas) | superpowers | SKILL.md § When stuck | melhorado | + teste instável; DI aponta para § Designing for mockability |
| 39 | Debugging integration: bug → teste falhando; nunca corrigir sem teste | superpowers | SKILL.md § Debugging integration | melhorado | + ponteiro para `systematic-debugging` |
| 40 | Final rule e "No exceptions without your human partner's permission" | superpowers | SKILL.md § Final rule | mantido | — |
| 41 | writing-good-tests: quando carregar | superpowers | reference/writing-good-tests.md topo | mantido | — |
| 42 | Dois princípios (nomeia a quebra, exercita o real) e por que TDD produz ambos | superpowers | reference/writing-good-tests.md topo | mantido | — |
| 43 | Princípio 1: qual mudança faria falhar — bug ou decisão; o que um teste pega | superpowers | reference/writing-good-tests.md § Principle 1 | mantido | — |
| 44 | Derivar expectativas independentes; table-driven com literais; exemplo mirror assertion | superpowers | reference/writing-good-tests.md § Principle 1 | fundido | + exemplo WEAK/STRONG do `reduce` do ab; "mesmo algoritmo redigitado" |
| 45 | Sem change detectors (MAX_RETRIES) | superpowers | reference/writing-good-tests.md § Principle 1 | fundido | + exceção do ab: exatidão quando ela é o contrato (texto de prompt) |
| 46 | Comportamento, não texto; documentos para agentes testados pelo consumidor (superpowers:writing-skills) | superpowers | reference/writing-good-tests.md § Principle 1 | generalizado | `superpowers:writing-skills` → `skill-creator` skill, if installed |
| 47 | Seu código, não o framework; teste de caracterização; construtores/getters só quando validam etc. | superpowers | reference/writing-good-tests.md § Principle 1 | mantido | texto preservado |
| 48 | Asserir o observável (valor submetido, resultado visível, estado persistido, interação significativa) + exemplo mockPayment | ab-method | reference/writing-good-tests.md § Principle 1 | fundido | entra como regra junto do princípio 1 |
| 49 | Mock não ganha asserções; exemplo navigation × sidebar-mock; "testing the behavior of a mock?" | superpowers | reference/writing-good-tests.md § Principle 2 | mantido | — |
| 50 | Mockar só em fronteiras (APIs externas, DB às vezes, tempo/aleatório, FS às vezes); não mockar o que você controla | ab-method mocking.md | reference/writing-good-tests.md § Principle 2 (tabela) | melhorado | tabela Mock × Don't mock; "prefira temp dir"; resolve ambiguidade com "mock at the right level" |
| 51 | Mock no nível certo; exemplo ToolCatalog × MCPServerManager | superpowers | reference/writing-good-tests.md § Principle 2 | mantido | — |
| 52 | Doubles específicos; fixture por ramo | superpowers | reference/writing-good-tests.md § Principle 2 | mantido | — |
| 53 | Espelhar dados reais completos | superpowers | reference/writing-good-tests.md § Principle 2 | melhorado | + gravar uma resposta real como fixture |
| 54 | Classes de produção só com métodos de produção (destroy) | superpowers | reference/writing-good-tests.md § Principle 2 | mantido | — |
| 55 | Preferir componentes reais a mocks complexos; "Do we need to be using a mock here?" | superpowers | reference/writing-good-tests.md § Principle 2 | mantido | — |
| 56 | Injeção de dependência (processPayment com StripeClient) | ab-method mocking.md | reference/writing-good-tests.md § Designing for mockability | generalizado | `StripeClient`/`STRIPE_KEY` → `PaymentProviderClient`/`PAYMENT_KEY` |
| 57 | Interfaces estilo SDK × fetcher genérico + 4 vantagens | ab-method mocking.md | reference/writing-good-tests.md § Designing for mockability | mantido | exemplo e vantagens preservados |
| 58 | Execução determinística: controlar dados e tempo, esperar resultado observável, diferenças de plataforma | ab-method passo 7 | reference/writing-good-tests.md § Deterministic execution | melhorado | "diferenças de plataforma" detalhadas (separador, CRLF, case, fuso, locale) |
| 59 | Exemplo flaky setTimeout × setSystemTime/findByText | ab-method tests.md | reference/writing-good-tests.md § Deterministic; reference/worked-examples.md | mantido | — |
| 60 | Gate function antes do corpo do teste | superpowers | reference/writing-good-tests.md § Gate functions | mantido | texto idêntico |
| 61 | Gate function antes de mock/helper | superpowers | reference/writing-good-tests.md § Gate functions | melhorado | + primeira pergunta "é fronteira?" (ab) |
| 62 | Testes vão junto com a implementação; só os necessários | superpowers | reference/writing-good-tests.md § Tests ship… | mantido | — |
| 63 | Mutation check (5 mutações) | superpowers | reference/writing-good-tests.md § The mutation check | melhorado | + ferramenta de mutation testing se o projeto tiver; exemplo formatPrice |
| 64 | Quick reference (10 linhas) | superpowers | reference/writing-good-tests.md § Quick reference | melhorado | + tempo/aleatório; pergunta de fronteira |
| 65 | Warning signs (11) | superpowers | reference/writing-good-tests.md § Warning signs | melhorado | + mockar módulos próprios; sleep para esperar |
| 66 | Modos de entrada: detectar e seguir o modo | ralph | SKILL.md § 0.1; reference/input-modes.md § Detect the mode | melhorado | tabela de detecção, inclui plano de testes |
| 67 | Mode A passo 1: localizar spec e extrair Given/When/Then | ralph | reference/input-modes.md § Mode A | generalizado | `.spec.md` → qualquer spec com critérios (`.feature`, seção de critérios) |
| 68 | Mode A passo 2: stub por critério com `todo!()` e doc comment | ralph | reference/input-modes.md § Mode A | melhorado | + equivalentes em pytest, Vitest/Jest, Go |
| 69 | Mode A passo 3: stubs compilam mas falham (`cargo test --no-run -p`) | ralph | reference/input-modes.md § Mode A; SKILL.md § 4 | melhorado | + rodar de fato para ver falhar; pytest/tsc |
| 70 | Mode A passo 4: seguir ao ciclo | ralph | reference/input-modes.md § Mode A | melhorado | um stub por vez; rastreabilidade critério → teste |
| 71 | Suporte programático `ralph_core::preflight::{extract_acceptance_criteria…}` | ralph | reference/input-modes.md § Mode A | generalizado | "use o parser do projeto se houver" — API interna do ralph |
| 72 | Mode B: ler task, descobrir padrões, cenários normal/borda/erro, testes falhando antes, ciclo | ralph | reference/input-modes.md § Mode B | melhorado | `.code-task.md` → qualquer task/issue; "ainda um por vez no verde" |
| 73 | Mode C: clarificar, descobrir padrões, teste falhando, ciclo | ralph | reference/input-modes.md § Mode C | melhorado | + perguntar no chat, uma pergunta por mensagem |
| 74 | Pattern discovery: `rg` em crates/tests e `#[cfg(test)]` | ralph | reference/input-modes.md § Pattern discovery | generalizado | + Python, JS/TS, Go, `git ls-files`, PowerShell |
| 75 | Ler 2–3 testes; espelhar layout/nome/asserção, fixtures, tempfile/harnesses | ralph | reference/input-modes.md § Pattern discovery; SKILL.md § 0.3 | melhorado | + como o projeto roda um teste × a suíte |
| 76 | Ciclo RED/GREEN/REFACTOR resumido do ralph (falha pelo motivo certo; passou sem impl = teste errado) | ralph | SKILL.md § 4–7 | fundido | coincide com o superpowers; mantido o texto mais completo |
| 77 | Proptest só se pura, determinística, espaço não trivial; exemplo round_trip | ralph | reference/input-modes.md § Property-based tests | melhorado | + hypothesis, fast-check, Go; tipos de propriedade; manter um exemplo literal |
| 78 | Não introduzir proptest como dependência sem justificativa | ralph | reference/input-modes.md § Property-based tests; SKILL.md § Red flags | mantido | — |
| 79 | Backpressure: `ralph emit "build.done" "tests: pass, lint… coverage: pass (82%)"` | ralph | reference/input-modes.md § Coverage and completion evidence | generalizado | linha de evidência genérica; `ralph emit` como exemplo do orquestrador, `ralph-loop` if installed |
| 80 | `cargo tarpaulin` quando viável; sem cobertura → dizer por quê e dar evidência dirigida | ralph | reference/input-modes.md § Coverage…; SKILL.md § 9 | melhorado | + pytest-cov, vitest/jest, go cover |
| 81 | Regras de local do teste (módulo único, vários módulos, CLI `crates/ralph-cli/tests/`, seguir padrão) | ralph | reference/input-modes.md § Test location rules | generalizado | caminhos do ralph → padrões de várias linguagens |
| 82 | Anti-padrões ralph (5) | ralph | reference/input-modes.md § Anti-patterns; SKILL.md § Red flags | fundido | + "um teste gigante por spec" |
| 83 | Sempre ler `.ab-method/structure/index.yaml` primeiro (raiz ou padrão do plugin) | ab-method | SKILL.md § 0.2 | generalizado | estrutura do ab → "convenções do projeto" (onde quer que estejam documentadas) |
| 84 | Ler CONTEXT.md e UBIQUITOUS_LANGUAGE.md para nomes no idioma do domínio | ab-method | SKILL.md § 0.2 | generalizado | "glossário de domínio e docs de contexto, se existirem" |
| 85 | Seção Testing do tech-stack.md (framework, convenções) | ab-method | SKILL.md § 0.2 | generalizado | "testing section of the tech-stack or contributing docs" |
| 86 | Respeitar ADRs da área | ab-method | SKILL.md § 0.2 | mantido | — |
| 87 | Ponteiros para tests.md e mocking.md | ab-method | SKILL.md § Good tests | fundido | tests.md → reference/worked-examples.md; mocking.md → reference/writing-good-tests.md |
| 88 | Passo 0: use case no Test Plan? fora do plano não escreve teste; propor antes | ab-method | SKILL.md § 0.4; reference/input-modes.md § Mode B | generalizado | "AB Method task" → qualquer tarefa com plano de testes explícito |
| 89 | Passo 1: condição inicial, ação, resultado observável; ancorar em requisito/uso/bug; "o que quebra" | ab-method | SKILL.md § 1 | melhorado | template de 4 linhas inline com critério de pronto |
| 90 | Passo 2: checar cobertura existente; estender × novo teste | ab-method | SKILL.md § 2 | fundido | + "código sem teste" do superpowers; critério de pronto |
| 91 | Passo 3: menor fronteira realista; código real, nunca cópia/stub/helper privado | ab-method | SKILL.md § 3 | mantido | — |
| 92 | Passo 3: dúvida de fronteira → skill `codebase-design` como referência | ab-method | SKILL.md § 3 | generalizado | → `improve-codebase-architecture` skill, if installed (o ROADMAP funde codebase-design nela) |
| 93 | Passo 4: red significativo; corrigir o mínimo; refatorar o que tocou | ab-method | SKILL.md § 4–7 | fundido | coincide com superpowers |
| 94 | Refactor puro: sem red; cobertura verde antes, depois mudar | ab-method | SKILL.md § 4; § The Iron Law | mantido | caso de borda que o superpowers não tratava |
| 95 | Passo 5: asserções independentes; exatidão onde importa; várias asserções para um caso | ab-method | SKILL.md § 3; reference/writing-good-tests.md § Principle 1 | fundido | — |
| 96 | Passo 6: três perguntas (implementação quebrada que passa, duplicado, refactor inofensivo quebra) | ab-method | SKILL.md § 8 | melhorado | ligado ao mutation check |
| 97 | Passo 6: reescrever fracos, remover sem proteção; segundo agente para mudança grande | ab-method | SKILL.md § 8 | melhorado | + alternativa sem subagente (outra CLI, ou sessão nova relendo do zero) |
| 98 | Passo 7: focados durante, suíte completa uma vez no fim | ab-method | SKILL.md § 6 (Pacing) | fundido | divergência resolvida, ver Decisões |
| 99 | Terminar dizendo: comportamento protegido, evidência red/green, limites | ab-method | SKILL.md § 9; checklist | mantido | — |
| 100 | Autonomous runs (ab-start-task, ab-start-roadmap, mission subagent): missão e grill como fonte; fronteira mais estreita nomeada; evidência no resumo | ab-method | SKILL.md § Autonomous runs; reference/input-modes.md § Autonomous runs | generalizado | comandos do ab → "loop, job agendado, subagente"; grill → critérios/Q&A registrado |
| 101 | tests.md: caso de uso primeiro (carrinho 10+5) e teste derivado | ab-method | reference/worked-examples.md; SKILL.md § 1 | mantido | — |
| 102 | tests.md: red significativo (15×10 bom; TypeError ruim) | ab-method | reference/worked-examples.md; SKILL.md § 4 | mantido | — |
| 103 | tests.md: asserções independentes (reduce; mockPayment; prompt exato) | ab-method | reference/worked-examples.md; reference/writing-good-tests.md | mantido | — |
| 104 | tests.md: desafiando o valor (formatPrice) | ab-method | reference/worked-examples.md; reference/writing-good-tests.md § Mutation check | mantido | — |
| 105 | tests.md: execução determinística | ab-method | reference/worked-examples.md | mantido | — |
| 106 | — (novo) mesmo ciclo em Python/pytest com erro × falha | — | reference/worked-examples.md § Python | melhorado | portabilidade de linguagem; fontes eram só TS/Rust |

## Melhorias
- Fluxo único numerado 0–9 com critério de pronto por etapa, unindo a ordem do ab (caso de uso → cobertura → fronteira → red/green → valor → determinismo → relatório) com o rigor do superpowers (lei de ferro, verify red/green obrigatórios, suíte completa).
- Diagrama em ASCII em vez de dot; comandos em várias linguagens (npm, pytest, cargo, go) e notas de plataforma (CRLF, separadores, fuso).
- Modos de entrada do ralph generalizados para qualquer stack, com stubs que falham em Rust, Python, JS e Go.
- Toda dependência de ferramenta tem alternativa: subagente revisor → outra CLI ou sessão nova; parser de critérios do ralph → parser do projeto ou à mão; `ralph emit` → linha de evidência genérica.
- Description com os gatilhos das três fontes e casos reais ("my tests pass but the bug is still there", "should I mock this").

## Decisões de fusão
- Três skills de TDD com o mesmo propósito viraram uma (CONTRIBUTING item 5). Base: superpowers (o ciclo mais rigoroso e as racionalizações). O ab entra como estrutura do fluxo e regras de valor do teste; o ralph entra como modos de entrada e evidência — em `reference/input-modes.md` por serem dependentes do contexto.
- `mocking.md` (ab) fundido em `reference/writing-good-tests.md` (superpowers), porque os dois tratam de quando e como mockar; a tabela de fronteiras do ab responde a "quando", e o "mock at the right level" do superpowers responde a "como".
- Divergência sobre a suíte completa: o superpowers manda rodar a suíte do projeto antes de declarar pronto; o ab diz que ela roda "uma vez, no fim da tarefa, não a cada mudança". Não se contradizem: adotamos os dois — testes focados durante o ciclo, suíte completa pelo menos uma vez no fim e antes de qualquer afirmação de conclusão, com falhas nomeadas no relatório.
- Divergência sobre exatidão: o superpowers condena asserções sobre texto exato (change detector); o ab exige exatidão quando ela é o contrato (texto de prompt). Adotada a regra do superpowers com a exceção explícita do ab.
- Divergência sobre "escrever todos os testes falhando antes" (ralph Mode B) × "um teste mínimo por vez" (superpowers): todos os critérios viram stubs/testes falhando antes de implementar, mas o verde é conduzido um teste por vez.
