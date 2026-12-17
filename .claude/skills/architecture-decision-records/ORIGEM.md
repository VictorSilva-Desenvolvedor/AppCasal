# Origem — architecture-decision-records

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| affaan-m/ECC | skills/architecture-decision-records/SKILL.md (cópias idênticas em pi/core/skills/ e traduções em docs/ja-JP, docs/zh-CN) | d2ef268 | MIT | base única |

O SKILL.md não declara `license:`; vale o MIT da raiz (`LICENSE-affaan-m-ECC.txt`). A cópia `pi/core` é idêntica (diff vazio); as traduções não trazem conteúdo extra.

## Paridade
| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description: ADRs numerados em docs/adr/ com contexto, alternativas, consequências e índice | ECC | SKILL.md frontmatter | melhorado | + leitura, supersessão e mais gatilhos |
| 2 | Gatilhos 'record this decision', 'ADR this', escolha de frameworks/DB, trade-offs, "why is the codebase shaped this way" | ECC | SKILL.md frontmatter | mantido | todos presentes, + "write an ADR", "let's go with X" |
| 3 | Propósito: decisões fora de Slack/PR/memória, ao lado do código | ECC | SKILL.md abertura | mantido | frase curta e precisa, preservada |
| 4 | When to Activate: "record this"/"ADR this" | ECC | SKILL.md § When to activate | mantido | gatilho literal |
| 5 | When to Activate: escolha entre alternativas significativas | ECC | SKILL.md § When to activate | melhorado | + auth e deploy na lista |
| 6 | When to Activate: "we decided to…", "the reason we're doing X instead of Y" | ECC | SKILL.md § When to activate | mantido | frases literais |
| 7 | When to Activate: "why did we choose X?" (ler ADRs) | ECC | SKILL.md § When to activate → Workflow B | mantido | aponta o fluxo de leitura |
| 8 | When to Activate: fase de planejamento | ECC | SKILL.md § When to activate | melhorado | cita as skills de planejamento da árvore |
| 9 | Formato Nygard adaptado (Date, Status, Deciders, Context, Decision, Alternatives, Consequences pos/neg/risks) | ECC | templates/adr-template.md; SKILL.md § Format | melhorado | template virou arquivo usado pelo script; risco com mitigação explícita |
| 10 | Passo 1 Initialize: pedir confirmação; README com cabeçalho; template.md; sem arquivos sem consentimento | ECC | SKILL.md Workflow A 1 | melhorado | + respeitar convenção existente (`docs/decisions` etc.) |
| 11 | Passo 2 Identify | ECC | Workflow A 2 | melhorado | "em uma frase" |
| 12 | Passo 3 Gather context | ECC | Workflow A 3 | melhorado | + ler código/config antes de perguntar |
| 13 | Passo 4 Document alternatives | ECC | Workflow A 4 | melhorado | mínimo de uma alternativa real; caso "sem alternativa" tratado |
| 14 | Passo 5 State consequences | ECC | Workflow A 5 | mantido | positivo/negativo/risco, já completo |
| 15 | Passo 6 Assign number (scan + increment) | ECC | Workflow A 6; scripts/adr.py `next` | melhorado | script testado; lacunas ok, nunca reutilizar |
| 16 | Passo 7 Confirm and write; recusa descarta | ECC | Workflow A 7; scripts/adr.py `new` (nunca sobrescreve) | melhorado | criação exclusiva (`open(..., "x")`) |
| 17 | Passo 8 Update index | ECC | Workflow A 8; scripts/adr.py `index` | melhorado | regeneração determinística + `--check` para CI |
| 18 | Leitura 1: sem docs/adr → mensagem literal | ECC | Workflow B 1 | mantido | texto literal |
| 19 | Leitura 2: escanear índice | ECC | Workflow B 2 | melhorado | + fallback `rg` quando índice falta/está velho |
| 20 | Leitura 3: apresentar Context e Decision | ECC | Workflow B 3 | melhorado | + status e seguir link de supersessão |
| 21 | Leitura 4: sem match → mensagem literal | ECC | Workflow B 4 | melhorado | + oferta de backfill marcado |
| 22 | Estrutura de diretório (README, 0001…, template.md) | ECC | SKILL.md § Format (Layout) | mantido | exemplo literal |
| 23 | Formato do índice (tabela com 3 exemplos) | ECC | SKILL.md § Format (Index); adr.py INDEX_HEADER | mantido | mesmo cabeçalho no script |
| 24 | Sinais explícitos (4 frases) | ECC | SKILL.md § Detection signals | melhorado | + ação: rascunhar já |
| 25 | Sinais implícitos (5 casos) e "não criar sem confirmação" | ECC | SKILL.md § Detection signals | melhorado | + frase-modelo de sugestão de uma linha |
| 26 | Do: específico, por quê, alternativas, consequências honestas, curto (2 min), tempo presente | ECC | SKILL.md § What makes a good ADR | melhorado | tabela Do × Don't + exemplo bom × ruim |
| 27 | Don't: trivial, ensaio (>10 linhas), omitir alternativas, backfill sem marcar, deixar velho | ECC | SKILL.md § What makes a good ADR | melhorado | + "não editar decisão aceita" |
| 28 | Ciclo de vida proposed→accepted→deprecated/superseded + definições | ECC | SKILL.md § Lifecycle; Workflow C | melhorado | Workflow C diz como supersedar (links nos dois sentidos, índice) |
| 29 | Categorias que valem registro (8 linhas) | ECC | SKILL.md § Worth recording | melhorado | + regra prática (>1 dia para reverter ou surpreende alguém novo) |
| 30 | Integração: planner agent sugere ADR | ECC | SKILL.md § Integration | generalizado | agente ECC → skills `writing-plans`/`spec-writing` |
| 31 | Integração: code reviewer marca PR arquitetural sem ADR | ECC | SKILL.md § Integration | generalizado | → skill `code-review` |
| 32 | metadata origin: ECC | ECC | ORIGEM.md | generalizado | proveniência registrada aqui |

## Melhorias
- Workflow C (supersessão/deprecação) explícito — a fonte só definia os status.
- `scripts/adr.py` (stdlib, Windows/macOS/Linux) para número, criação sem sobrescrever e índice com `--check`; 5 testes `unittest` passando; alternativa manual sem Python.
- Exemplo bom × ruim, regra prática do que merece ADR, checklist de verificação.

## Decisões de fusão
- Fonte única; nada a fundir. As traduções ja-JP/zh-CN e a cópia pi/core foram conferidas e não têm conteúdo além do original inglês.
