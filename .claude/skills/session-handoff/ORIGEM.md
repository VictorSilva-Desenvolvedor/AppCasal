# Origem — session-handoff

## Fontes

| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| EveryInc/compound-engineering-plugin | skills/ce-handoff, docs/guides/ce-handoff.md | 173bd33 | MIT | base |
| garrytan/gstack | context-save, context-restore | a7585d0 | MIT | fundida |
| ayoubben18/ab-method | .agents/skills/handoff, ab-create-task-from-handoff | 93fdad3 | MIT | fundida |

- **Excluída:** robertguss/claude-skills `handoff` — declara `license: Proprietary`; nada copiado.

## Paridade

| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Descriptions (ce-handoff; ab handoff; gstack context-save/restore) | compound · ab-method · gstack | SKILL.md (frontmatter) | fundido | uma description com criar, salvar, listar, retomar e spin-off |
| 2 | ce-handoff SKILL: Route the invocation | compound ce-handoff | SKILL.md § Route/Create/Resume | fundido | condensado; texto integral nas references |
| 3 | ce-handoff SKILL: Create (store, pointer-first, redact, report, copyable command) | compound ce-handoff | SKILL.md § Route/Create/Resume | fundido | condensado; texto integral nas references |
| 4 | ce-handoff SKILL: User-runnable invocation rendering | compound ce-handoff | SKILL.md § Route/Create/Resume | fundido | condensado; texto integral nas references |
| 5 | ce-handoff SKILL: Resume (explicit source, discovery, sufficiency, untrusted, stop) | compound ce-handoff | SKILL.md § Route/Create/Resume | fundido | condensado; texto integral nas references |
| 6 | ce-handoff create: Creating the handoff | compound ce-handoff | reference/create.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 7 | ce-handoff create: Build the handoff | compound ce-handoff | reference/create.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 8 | ce-handoff create: Default managed storage | compound ce-handoff | reference/create.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 9 | ce-handoff create: Frontmatter contract | compound ce-handoff | reference/create.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 10 | ce-handoff create: Body contract | compound ce-handoff | reference/create.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 11 | ce-handoff create: Report | compound ce-handoff | reference/create.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 12 | ce-handoff resume: Resuming from a source | compound ce-handoff | reference/resume.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 13 | ce-handoff resume: With an explicit source | compound ce-handoff | reference/resume.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 14 | ce-handoff resume: Without an explicit source | compound ce-handoff | reference/resume.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 15 | ce-handoff resume: Orient from the selected source | compound ce-handoff | reference/resume.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 16 | ce-handoff docs/guides/ce-handoff.md: `ce-handoff` | compound ce-handoff | reference/guide.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 17 | ce-handoff docs/guides/ce-handoff.md: TL;DR | compound ce-handoff | reference/guide.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 18 | ce-handoff docs/guides/ce-handoff.md: Example invocations | compound ce-handoff | reference/guide.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 19 | ce-handoff docs/guides/ce-handoff.md: End this session. Write a handoff in managed temporary storage. | compound ce-handoff | reference/guide.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 20 | ce-handoff docs/guides/ce-handoff.md: Create with an explicit next-session objective | compound ce-handoff | reference/guide.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 21 | ce-handoff docs/guides/ce-handoff.md: Write somewhere other than /tmp (any path you name) | compound ce-handoff | reference/guide.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 22 | ce-handoff docs/guides/ce-handoff.md: Publish so another machine or container can reach it | compound ce-handoff | reference/guide.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 23 | ce-handoff docs/guides/ce-handoff.md: Find likely handoffs by topic, then choose one before its body is read | compound ce-handoff | reference/guide.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 24 | ce-handoff docs/guides/ce-handoff.md: Resume a source you already have | compound ce-handoff | reference/guide.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 25 | ce-handoff docs/guides/ce-handoff.md: Natural language in a new session also works: | compound ce-handoff | reference/guide.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 26 | ce-handoff docs/guides/ce-handoff.md: "Find the handoff about the authentication migration" | compound ce-handoff | reference/guide.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 27 | ce-handoff docs/guides/ce-handoff.md: The problem | compound ce-handoff | reference/guide.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 28 | ce-handoff docs/guides/ce-handoff.md: What it writes | compound ce-handoff | reference/guide.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 29 | ce-handoff docs/guides/ce-handoff.md: How resume protects you | compound ce-handoff | reference/guide.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 30 | ce-handoff docs/guides/ce-handoff.md: Quick example | compound ce-handoff | reference/guide.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 31 | ce-handoff docs/guides/ce-handoff.md: When to reach for it | compound ce-handoff | reference/guide.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 32 | ce-handoff docs/guides/ce-handoff.md: Chain position | compound ce-handoff | reference/guide.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 33 | ce-handoff docs/guides/ce-handoff.md: Reference | compound ce-handoff | reference/guide.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 34 | ce-handoff docs/guides/ce-handoff.md: FAQ | compound ce-handoff | reference/guide.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 35 | ce-handoff docs/guides/ce-handoff.md: See also | compound ce-handoff | reference/guide.md | mantido | verbatim; nome do plugin trocado pelo da skill; caminho do store em session-handoff/ (e o antigo ce-handoff/ na busca) |
| 36 | gstack context-save: Detect command | gstack | reference/context-save.md | generalizado | verbatim com mapeamento dos binários gstack (state root e slug) no topo |
| 37 | gstack context-save: Save flow | gstack | reference/context-save.md | generalizado | verbatim com mapeamento dos binários gstack (state root e slug) no topo |
| 38 | gstack context-save: Step 1: Gather state | gstack | reference/context-save.md | generalizado | verbatim com mapeamento dos binários gstack (state root e slug) no topo |
| 39 | gstack context-save: Step 2: Summarize context | gstack | reference/context-save.md | generalizado | verbatim com mapeamento dos binários gstack (state root e slug) no topo |
| 40 | gstack context-save: Step 3: Compute session duration | gstack | reference/context-save.md | generalizado | verbatim com mapeamento dos binários gstack (state root e slug) no topo |
| 41 | gstack context-save: Step 4: Write saved-context file | gstack | reference/context-save.md | generalizado | verbatim com mapeamento dos binários gstack (state root e slug) no topo |
| 42 | gstack context-save: Working on: {title} | gstack | reference/context-save.md | generalizado | verbatim com mapeamento dos binários gstack (state root e slug) no topo |
| 43 | gstack context-save: Summary | gstack | reference/context-save.md | generalizado | verbatim com mapeamento dos binários gstack (state root e slug) no topo |
| 44 | gstack context-save: Decisions Made | gstack | reference/context-save.md | generalizado | verbatim com mapeamento dos binários gstack (state root e slug) no topo |
| 45 | gstack context-save: Remaining Work | gstack | reference/context-save.md | generalizado | verbatim com mapeamento dos binários gstack (state root e slug) no topo |
| 46 | gstack context-save: Notes | gstack | reference/context-save.md | generalizado | verbatim com mapeamento dos binários gstack (state root e slug) no topo |
| 47 | gstack context-save: List flow | gstack | reference/context-save.md | generalizado | verbatim com mapeamento dos binários gstack (state root e slug) no topo |
| 48 | gstack context-save: Step 1: Gather saved contexts | gstack | reference/context-save.md | generalizado | verbatim com mapeamento dos binários gstack (state root e slug) no topo |
| 49 | gstack context-save: Step 2: Display table | gstack | reference/context-save.md | generalizado | verbatim com mapeamento dos binários gstack (state root e slug) no topo |
| 50 | gstack context-save: Important Rules | gstack | reference/context-save.md | generalizado | verbatim com mapeamento dos binários gstack (state root e slug) no topo |
| 51 | gstack context-restore: Detect command | gstack | reference/context-restore.md | generalizado | verbatim com mapeamento dos binários gstack (state root e slug) no topo |
| 52 | gstack context-restore: Section index — Read each section when its situation applies | gstack | reference/context-restore.md | generalizado | verbatim com mapeamento dos binários gstack (state root e slug) no topo |
| 53 | gstack context-restore: Restore flow | gstack | reference/context-restore.md | generalizado | verbatim com mapeamento dos binários gstack (state root e slug) no topo |
| 54 | gstack context-restore: Step 1: Find saved contexts | gstack | reference/context-restore.md | generalizado | verbatim com mapeamento dos binários gstack (state root e slug) no topo |
| 55 | gstack context-restore: Step 2: Load the right file | gstack | reference/context-restore.md | generalizado | verbatim com mapeamento dos binários gstack (state root e slug) no topo |
| 56 | gstack context-restore: Summary | gstack | reference/context-restore.md | generalizado | verbatim com mapeamento dos binários gstack (state root e slug) no topo |
| 57 | gstack context-restore: Remaining Work | gstack | reference/context-restore.md | generalizado | verbatim com mapeamento dos binários gstack (state root e slug) no topo |
| 58 | gstack context-restore: Notes | gstack | reference/context-restore.md | generalizado | verbatim com mapeamento dos binários gstack (state root e slug) no topo |
| 59 | gstack context-restore: Step 3: Offer next steps | gstack | reference/context-restore.md | generalizado | verbatim com mapeamento dos binários gstack (state root e slug) no topo |
| 60 | gstack context-restore: If no saved contexts exist | gstack | reference/context-restore.md | generalizado | verbatim com mapeamento dos binários gstack (state root e slug) no topo |
| 61 | gstack context-restore: Important Rules | gstack | reference/context-restore.md | generalizado | verbatim com mapeamento dos binários gstack (state root e slug) no topo |
| 62 | gstack context-restore sections/transcripts.md | gstack | reference/context-restore-transcripts.md | mantido | cópia |
| 63 | gstack preamble/telemetria | gstack | — | generalizado | infraestrutura da suíte gstack |
| 64 | ab-method handoff: Where to save it (index.yaml, docs/handoffs, temp) | ab-method | reference/ab-handoff.md; SKILL.md § Route/Create | fundido | verbatim na reference; regras no fluxo |
| 65 | ab-method handoff: Spin-off mid-grill (3 passos) | ab-method | reference/ab-handoff.md; SKILL.md § Route/Create | fundido | verbatim na reference; regras no fluxo |
| 66 | ab-method handoff: What the document must contain (goal, context, suggested skills, references) | ab-method | reference/ab-handoff.md; SKILL.md § Route/Create | fundido | verbatim na reference; regras no fluxo |
| 67 | ab-method handoff: Rules (não duplicar, redigir segredos, argumento como foco) | ab-method | reference/ab-handoff.md; SKILL.md § Route/Create | fundido | verbatim na reference; regras no fluxo |
| 68 | ab-method handoff: create-task-from-handoff (workflow AB) | ab-method | reference/ab-handoff.md; SKILL.md § Route/Create | fundido | verbatim na reference; regras no fluxo |
| 69 | Provenance markers da lista de pendências | gstack | SKILL.md § Create 4 | fundido | aplicados também ao handoff (antes só no checkpoint) |
| 70 | (sem caminhos Windows) | — | SKILL.md § Create 6 | melhorado | %TEMP% / %LOCALAPPDATA% |
| 71 | LICENSE (EveryInc-compound-engineering-plugin) | EveryInc-compound-engineering-plugin | LICENSE-EveryInc-compound-engineering-plugin.txt | mantido | cópia byte a byte |
| 72 | LICENSE (garrytan-gstack) | garrytan-gstack | LICENSE-garrytan-gstack.txt | mantido | cópia byte a byte |
| 73 | LICENSE (ayoubben18-ab-method) | ayoubben18-ab-method | LICENSE-ayoubben18-ab-method.txt | mantido | cópia byte a byte |
| 74 | gstack context-restore sections/manifest.json (registro passivo: a seção `transcripts` só é lida quando o passo 1 imprime `NO_CHECKPOINTS` sem `BELOW_CWD`/`POINTER`) | gstack | reference/context-restore.md (gatilho) + SKILL.md (tabela de modos aponta para context-restore-transcripts.md) | fundido | o manifesto JSON vira o ponteiro em prosa; o gatilho fica explícito sem depender do carregador de seções do gstack |
| 75 | Blocos bash de context-save/context-restore chamando `gstack-paths`/`gstack-slug --get` com falha dura (`:?`) | gstack | reference/context-save.md, reference/context-restore.md, reference/context-restore-transcripts.md | generalizado | auditoria A11: a substituição que a nota do topo descrevia agora está aplicada nos blocos (STATE_ROOT XDG, SLUG por `git rev-parse`, remote/root por git); chamadas opcionais restantes degradam sem gstack |

## Melhorias

- Um roteador para criar, salvar checkpoint, listar, retomar e spin-off.
- Marcadores de proveniência do gstack aplicados também ao handoff.
- Binários gstack trocados por cálculo portátil do diretório de estado.

## Decisões de fusão

- ce-handoff, context-save/restore e o handoff do AB fazem o mesmo trabalho (continuidade entre sessões): uma skill, base ce-handoff (contrato de segurança na retomada mais completo).
