# Origem — domain-modeling

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| ayoubben18/ab-method | .agents/skills/domain-model (SKILL.md, CONTEXT-FORMAT.md, ADR-FORMAT.md) | 93fdad3 | MIT | base (modo `grill`) |
| ayoubben18/ab-method | .agents/skills/ubiquitous-language/SKILL.md | 93fdad3 | MIT | fundida (modo `glossary`) |
| ayoubben18/ab-method | .ab-method/rules/docs.md, .ab-method/scripts/check-docs.js, structure/index.yaml (`doc_budgets`) | 93fdad3 | MIT | fundida (regras de doc e portão de orçamento, citados pelas duas skills) |

As fontes não declaram `license:`; vale o MIT da raiz (`LICENSE-ayoubben18-ab-method.txt`).

## Paridade
| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description domain-model: grilling contra o modelo, termos, CONTEXT.md/ADRs inline; stress-test do plano | domain-model | SKILL.md frontmatter | fundido | description cobre os dois modos |
| 2 | Description ubiquitous-language: glossário DDD da conversa, ambiguidades, termos canônicos, UBIQUITOUS_LANGUAGE.md; gatilhos define terms, glossary, harden terminology, ubiquitous language, domain model, DDD | ubiquitous-language | SKILL.md frontmatter | mantido | todos os gatilhos + bounded context, "grill me" |
| 3 | `disable-model-invocation: true` (ambas) | ambas | SKILL.md frontmatter e abertura | mantido | + explicação para hosts que ignoram a chave |
| 4 | Disciplina ativa × só ler CONTEXT.md | domain-model | SKILL.md abertura | mantido | original já preciso |
| 5 | Entrevista implacável, árvore de design, dependências uma a uma, resposta recomendada | domain-model | SKILL.md grill § The interview 1–2 | melhorado | + exemplo de pergunta com recomendação e evidência do código |
| 6 | Uma pergunta por vez | domain-model | SKILL.md grill § 2; Anti-patterns | mantido | repetido como anti-padrão |
| 7 | Fato se procura; decisão se pergunta | domain-model | SKILL.md grill § 3 | mantido | original já preciso |
| 8 | Não agir antes do entendimento compartilhado | domain-model | SKILL.md grill § 4 | mantido | + critério de pronto |
| 9 | Estrutura de arquivos single-context (árvore) | domain-model | SKILL.md § Find the domain docs | mantido | original já preciso |
| 10 | Estrutura multi-context com ADR por contexto (árvore) | domain-model | SKILL.md § Find the domain docs | mantido | original já preciso |
| 11 | Criar arquivos preguiçosamente (CONTEXT.md no 1º termo, docs/adr no 1º ADR) | domain-model, CONTEXT-FORMAT | SKILL.md § Find; Anti-patterns | fundido | duplicata unificada |
| 12 | Inferir estrutura (MAP existe / só CONTEXT / nenhum); qual contexto; perguntar se incerto | CONTEXT-FORMAT | SKILL.md § Find; context-format.md | fundido | regra no fluxo e no formato |
| 13 | Desafiar contra o glossário (frase-modelo cancellation) | domain-model | SKILL.md grill § During | mantido | original já preciso |
| 14 | Afiar linguagem difusa (account: Customer × User) | domain-model | SKILL.md grill § During | mantido | original já preciso |
| 15 | Cenários concretos que sondam bordas | domain-model | SKILL.md grill § During | melhorado | + lista de cenários-tipo |
| 16 | Cruzar com o código (frase-modelo Orders) | domain-model | SKILL.md grill § During | mantido | original já preciso |
| 17 | Atualizar CONTEXT.md inline, sem lote; editar no lugar; rodar check-docs | domain-model | SKILL.md grill § During | generalizado | check-docs.js → `scripts/check_docs.py` |
| 18 | Não acoplar CONTEXT.md a implementação; só termos de especialista | domain-model | SKILL.md grill § During | mantido | original já preciso |
| 19 | ADR só com os 3 critérios; faltou um, pular | domain-model, ADR-FORMAT | SKILL.md grill § During; adr-format.md | fundido | + aponta `architecture-decision-records` para o fluxo completo |
| 20 | CONTEXT-FORMAT: estrutura (título, descrição, Language com _Avoid_, Relationships, Example dialogue, Flagged ambiguities) | CONTEXT-FORMAT | reference/context-format.md § Structure | mantido | original já preciso |
| 21 | Regras: opinativo, conflitos, definição ≤2 frases sem rationale/caminho/história | CONTEXT-FORMAT | context-format.md § Rules | mantido | + exemplo ruim × bom |
| 22 | Editar no lugar; nunca segunda entrada nem deprecated | CONTEXT-FORMAT | context-format.md § Rules | mantido | original já preciso |
| 23 | Orçamento via index.yaml + check-docs.js / npx ab-method check-docs | CONTEXT-FORMAT | context-format.md § Rules; doc-rules.md | generalizado | orçamentos padrão explícitos; script Python portável |
| 24 | Relationships em negrito com cardinalidade | CONTEXT-FORMAT | context-format.md § Rules | mantido | original já preciso |
| 25 | Só termos específicos do contexto; pergunta "único ou genérico?" | CONTEXT-FORMAT | context-format.md § Rules | mantido | original já preciso |
| 26 | Agrupar em subtítulos quando natural | CONTEXT-FORMAT | context-format.md § Rules | mantido | original já preciso |
| 27 | Example dialogue dev × especialista | CONTEXT-FORMAT | context-format.md § Rules | mantido | original já preciso |
| 28 | CONTEXT-MAP.md: contextos com links e relações (eventos, tipos compartilhados) | CONTEXT-FORMAT | context-format.md § Single vs multi | mantido | original já preciso |
| 29 | ADR em docs/adr/ com 0001-slug.md; criar pasta lazy | ADR-FORMAT | reference/adr-format.md | mantido | original já preciso |
| 30 | Template mínimo (título + 1–3 frases); o valor é registrar que/por quê | ADR-FORMAT | adr-format.md § Template | mantido | original já preciso |
| 31 | Orçamento de ADR 1000 palavras; mais longo = duas decisões | ADR-FORMAT | adr-format.md § Template | generalizado | sem index.yaml |
| 32 | Docs dependentes linkam em uma linha (`see ADR-0007`) | ADR-FORMAT | adr-format.md; doc-rules.md | mantido | repetido nas regras |
| 33 | Seções opcionais (Status, Considered Options, Consequences) | ADR-FORMAT | adr-format.md § Optional | mantido | original já preciso |
| 34 | Numeração: maior + 1 | ADR-FORMAT | adr-format.md § Numbering | mantido | script equivalente na `architecture-decision-records` |
| 35 | Quando oferecer ADR: 3 critérios e por que cada um | ADR-FORMAT | adr-format.md § When | mantido | original já preciso |
| 36 | What qualifies: 7 categorias com exemplos | ADR-FORMAT | adr-format.md § What qualifies | mantido | original já preciso |
| 37 | ubiquitous-language: processo 1–5 (scan, problemas, glossário, escrever, resumo) | ubiquitous-language | SKILL.md glossary 1–5 | melhorado | + conteúdo do resumo; + passo 6 gate |
| 38 | Três problemas (ambiguidade, sinônimos, vago) | ubiquitous-language | SKILL.md glossary 2 | mantido | original já preciso |
| 39 | Formato UBIQUITOUS_LANGUAGE.md (tabelas por grupo, relações, diálogo, ambiguidades) | ubiquitous-language | reference/glossary-format.md | mantido | exemplo completo preservado |
| 40 | Regras do glossário (9: opinativo … diálogo 3–5) | ubiquitous-language | glossary-format.md § Rules | mantido | + escapar `\|` em tabela |
| 41 | Orçamento 3000 palavras e check-docs | ubiquitous-language | glossary-format.md § Rules; doc-rules.md | generalizado | script Python |
| 42 | `<example>` de diálogo técnico (sync service, filesystem layer) | ubiquitous-language | glossary-format.md | mantido | rotulado como domínio técnico |
| 43 | Re-running 1–6 | ubiquitous-language | glossary-format.md § Re-running; SKILL.md glossary | mantido | vale também entre conversas |
| 44 | docs.md: regra + um exemplo; só estado atual; sem DEPRECATED; why em ADR; nada que o código diz; termos curtos | docs.md | reference/doc-rules.md § What a doc may hold | mantido | original já preciso |
| 45 | docs.md: editar no lugar; net zero perto do orçamento (10%); dividir por tópico | docs.md | doc-rules.md § How to edit | mantido | original já preciso |
| 46 | docs.md: gate obrigatório; run autônomo que não cabe reverte e registra delta em review.md | docs.md | doc-rules.md § The gate | generalizado | review.md → relatório do run |
| 47 | index.yaml doc_budgets (7 globs + max_line_words 60) | index.yaml | doc-rules.md § Default budgets | mantido | tabela; override por JSON `--config` |
| 48 | check-docs.js: parse de doc_budgets, glob→regex, walk com SKIP_DIRS e HISTORY_DIRS | check-docs.js | scripts/check_docs.py | melhorado | Python stdlib; + `.venv`/`venv` no skip; testes |
| 49 | check-docs.js: contagem de palavras, cercas, tabelas, ADR isento, DEPRECATED, slug de tarefa isolado | check-docs.js | scripts/check_docs.py `check_file` | mantido | mesmo comportamento, coberto por 7 testes |
| 50 | check-docs.js: saída ✗ com até 8 problemas e resumo; exit 1 | check-docs.js | scripts/check_docs.py `run` | melhorado | ASCII `FAIL` (cp1252 no Windows quebra `✗`) |
| 51 | check-docs.js: índice do projeto > índice embutido > defaults; `--root` | check-docs.js | scripts/check_docs.py `load_budgets` | generalizado | `--config` JSON > index.yaml do projeto > defaults |
| 52 | — (novo) | — | SKILL.md § Anti-patterns; § Verify | melhorado | anti-padrões e verificação que as fontes não tinham |

## Melhorias
- Uma skill com dois modos (grill, glossary) e regra de fonte única entre `CONTEXT.md` e `UBIQUITOUS_LANGUAGE.md`.
- Portão de orçamento portado para Python stdlib com testes (`python -m unittest discover -s scripts`), saída ASCII para consoles cp1252.
- Orçamentos padrão escritos por extenso; override por JSON sem depender do ab-method.
- Exemplo de pergunta com recomendação, exemplo ruim × bom de entrada, critérios de pronto e anti-padrões.

## Decisões de fusão
- `ubiquitous-language` e `domain-model` produzem o mesmo tipo de entrada (termo, definição, aliases, relações, diálogo, ambiguidades); são variações da mesma técnica e viraram modos. O glossário é uma tabela da conversa; o CONTEXT.md é o modelo vivo — a skill pergunta para não manter as duas fontes divergindo.
- Divergência: CONTEXT.md permite definição de até duas frases; o glossário, uma. Mantidas as duas regras, cada uma no seu formato, porque o glossário é tabela (célula curta).
- O `ADR-FORMAT.md` sobrepõe a skill `architecture-decision-records` (rodada 2, linha 2). Mantido aqui como formato mínimo para a sessão de modelagem, com ponteiro para a skill completa; os critérios de quando oferecer ficam nos dois lugares por serem o gatilho deste fluxo.
- `rules/docs.md` e `check-docs.js` são infraestrutura do ab-method citada pelas duas skills; entraram como `reference/doc-rules.md` e `scripts/check_docs.py`.
