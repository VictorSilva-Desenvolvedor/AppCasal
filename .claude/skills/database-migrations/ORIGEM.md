# Origem — database-migrations

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| affaan-m/ECC | skills/database-migrations/SKILL.md | d2ef268 | MIT | base (única) |

A skill não declara `license:` própria; vale a MIT do repositório, copiada em `LICENSE-affaan-m-ECC.txt`. Não é CC-BY-SA. As cópias em `pi/core/skills/`, `.kiro/skills/` e `docs/<idioma>/` são o mesmo conteúdo e não foram usadas como fonte separada.

## Paridade
| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description: forward-only, expand-contract, índices concorrentes, backfill em lotes, ferramentas | ECC | SKILL.md frontmatter | melhorado | + NOT NULL/constraints, lock timeout, MySQL, migração suja; lista de gatilhos explícita |
| 2 | Gatilhos: escrever migração, coluna/índice em tabela grande, rollback, deploy sem downtime | ECC | SKILL.md frontmatter | mantido | todos presentes, + rename/drop/dirty/setup |
| 3 | metadata origin: ECC | ECC | ORIGEM.md § Fontes | generalizado | atribuição fica aqui |
| 4 | When to Activate: criar/alterar tabelas | ECC | SKILL.md § When to use | mantido | já preciso |
| 5 | When to Activate: adicionar/remover colunas ou índices | ECC | § When to use | mantido | já preciso |
| 6 | When to Activate: migração de dados (backfill, transform) | ECC | § When to use | melhorado | + normalize |
| 7 | When to Activate: zero-downtime | ECC | § When to use | melhorado | + rollback |
| 8 | When to Activate: setup de ferramenta | ECC | § When to use | melhorado | + recuperação de falha; + "não serve para" |
| 9 | Princípio 1: toda mudança é migração | ECC | § Core principles 1 | melhorado | + porquê e hotfix manual capturado como migração |
| 10 | Princípio 2: forward-only em produção | ECC | § Core principles 2 | melhorado | + DOWN só para ensaio; risco de perder dado |
| 11 | Princípio 3: schema e dados separados | ECC | § Core principles 3 | melhorado | + por quê (lock durante reescrita) |
| 12 | Princípio 4: testar com volume de produção | ECC | § Core principles 4 | melhorado | + como (cópia restaurada) e registrar duração |
| 13 | Princípio 5: imutável depois de deploy | ECC | § Core principles 5 | melhorado | + checksum das ferramentas |
| 14 | Checklist: UP e DOWN ou irreversível | ECC | § Safety checklist | melhorado | + registrar o motivo |
| 15 | Checklist: sem lock total em tabela grande | ECC | § Safety checklist | melhorado | nomeia as formas seguras |
| 16 | Checklist: coluna nova com default ou nullable | ECC | § Safety checklist | melhorado | default constante |
| 17 | Checklist: índice concorrente | ECC | § Safety checklist | melhorado | + item de rodar fora de transação |
| 18 | Checklist: backfill separado | ECC | § Safety checklist | melhorado | + em lotes |
| 19 | Checklist: testado em cópia de produção | ECC | § Safety checklist | melhorado | + duração |
| 20 | Checklist: plano de rollback documentado | ECC | § Safety checklist | melhorado | + implicação nos dados; + ordem de deploy e lock_timeout |
| 21 | Adicionar coluna nullable (GOOD) | ECC | SKILL.md § three most common; postgres-patterns.md § Adding a column | mantido | exemplo já correto |
| 22 | Coluna com default instantânea no PG11+ | ECC | idem | melhorado | + caso de default volátil e PG ≤10 |
| 23 | BAD: NOT NULL sem default | ECC | idem | melhorado | corrigido: no Postgres com linhas existentes falha em vez de reescrever |
| 24 | Índice BAD bloqueia escrita / GOOD CONCURRENTLY | ECC | SKILL.md; postgres-patterns.md § indexes | melhorado | + índice parcial, DROP CONCURRENTLY, índice INVALID |
| 25 | Nota: CONCURRENTLY não roda em transação; ferramentas exigem tratamento | ECC | postgres-patterns.md § Rules; tools.md (cada ferramenta) | melhorado | diz como tratar em cada ferramenta |
| 26 | Rename via expand-contract em 4 passos (SQL) | ECC | postgres-patterns.md § Renaming; SKILL.md § Zero-downtime | melhorado | + trigger ponte; mudança de tipo segue o mesmo caminho |
| 27 | Remover coluna: tirar referências, deploy, drop | ECC | postgres-patterns.md § Removing | melhorado | + onde procurar referências (views, SELECT *) |
| 28 | Django SeparateDatabaseAndState ao remover coluna | ECC | postgres-patterns.md § Removing; tools.md § Django | mantido | já preciso |
| 29 | Backfill BAD: UPDATE único | ECC | postgres-patterns.md § Large data | melhorado | + efeitos (WAL, bloat) |
| 30 | Backfill GOOD: DO $$ em lotes com SKIP LOCKED, NOTICE e COMMIT | ECC | postgres-patterns.md § Large data | melhorado | corrigido: COMMIT em DO só fora de transação (PG11+); WHERE exclui linhas que nunca se resolvem |
| 31 | Prisma: migrate dev / deploy / reset / generate | ECC | tools.md § Prisma | melhorado | + migrate status; reset marcado destrutivo |
| 32 | Prisma: exemplo de schema | ECC | tools.md § Prisma | mantido | exemplo já correto |
| 33 | Prisma: migração SQL custom com --create-only e CONCURRENTLY | ECC | tools.md § Prisma | melhorado | caminho completo; único statement no arquivo; migrate resolve |
| 34 | Drizzle: generate / migrate / push (dev) | ECC | tools.md § Drizzle | melhorado | push proibido em base compartilhada |
| 35 | Drizzle: exemplo de schema | ECC | tools.md § Drizzle | mantido | exemplo já correto |
| 36 | Kysely: kysely-ctl init/make/latest/down/list | ECC | tools.md § Kysely | mantido | comandos já corretos |
| 37 | Kysely: arquivo de migração com Kysely<any> | ECC | tools.md § Kysely | melhorado | + nota: índice inline só porque a tabela é nova |
| 38 | Kysely: Migrator programático, ESM/CJS, allowUnorderedMigrations só em dev, tratamento de resultados | ECC | tools.md § Kysely | melhorado | comentário do exit não-zero para parar o deploy |
| 39 | Django: makemigrations/migrate/showmigrations/--empty | ECC | tools.md § Django | melhorado | + sqlmigrate para revisar SQL |
| 40 | Django: data migration com bulk_update em lotes e reverse noop | ECC | tools.md § Django | melhorado | corrigido loop infinito quando username vazio; paginação por pk; atomic = False |
| 41 | Django: SeparateDatabaseAndState exemplo | ECC | tools.md § Django | mantido | exemplo já correto |
| 42 | golang-migrate: create/up/down 1/force | ECC | tools.md § golang-migrate | melhorado | + version; force explicado (não roda SQL) |
| 43 | golang-migrate: par up/down com coluna e índice concorrente | ECC | tools.md § golang-migrate | melhorado | corrigido: CONCURRENTLY em arquivo próprio (arquivo multi-statement é transação implícita); down com DROP CONCURRENTLY |
| 44 | Estratégia expand-contract em 3 fases | ECC | SKILL.md § Zero-downtime | melhorado | + query de consistência; janela de rollback antes do contract |
| 45 | Timeline de exemplo dia 1–7 | ECC | SKILL.md § Zero-downtime | mantido | + motivo da espera no dia 7 |
| 46 | Anti-padrão: SQL manual em produção | ECC | SKILL.md § Anti-patterns | mantido | já preciso |
| 47 | Anti-padrão: editar migração aplicada | ECC | § Anti-patterns | melhorado | + erro de checksum |
| 48 | Anti-padrão: NOT NULL sem default | ECC | § Anti-patterns | mantido | já preciso |
| 49 | Anti-padrão: índice inline em tabela grande | ECC | § Anti-patterns | mantido | já preciso |
| 50 | Anti-padrão: schema + dados juntos | ECC | § Anti-patterns | mantido | já preciso |
| 51 | Anti-padrão: dropar coluna antes do código | ECC | § Anti-patterns | mantido | já preciso; + 4 anti-padrões novos |

## Melhorias
- Fluxo numerado com critério de pronto, princípio 6 (compatibilidade nos dois sentidos durante o deploy), `lock_timeout`, tabela-guia de mudanças, NOT NULL e FK via `NOT VALID`, unique via índice concorrente, recuperação de migração falha/suja, red flags, verificação com evidência, notas de MySQL e SQLite, nota de Windows para variáveis de ambiente.
- Três bugs da fonte corrigidos: COMMIT em DO dentro de transação, loop infinito no backfill do Django, CONCURRENTLY em arquivo multi-statement do golang-migrate.
- Detalhe por ferramenta e SQL movidos para `reference/`, SKILL.md fica com fluxo e decisões.

## Decisões de fusão
- Fonte única; nada a fundir. Duplicatas do ECC em outras pastas são o mesmo texto.
