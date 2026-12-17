# Origem — postgres

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| affaan-m/ECC | skills/postgres-patterns/SKILL.md | d2ef268 | MIT | base (cheat sheets, tipos, padrões, detecção, config; derivada de Supabase Agent Skills, MIT) |
| jeffallan/claude-skills | skills/postgres-pro (SKILL.md, references/*.md ×5) | 078a25c | MIT | fundida (fluxo, constraints, JSONB, extensões, manutenção, replicação) |
| jeffallan/claude-skills | skills/sql-pro (SKILL.md, references/*.md ×5) | 078a25c | MIT | fundida (SQL portável, janelas, design, dialetos) |
| jeffallan/claude-skills | skills/database-optimizer (SKILL.md, references/*.md ×5) | 078a25c | MIT | fundida (método de otimização, tuning PostgreSQL/MySQL, monitoramento) |

Licenças: `LICENSE-affaan-m-ECC.txt`, `LICENSE-jeffallan-claude-skills.txt` (as três skills do
jeffallan declaram `license: MIT`; postgres-patterns não declara e herda a MIT do repositório; o
crédito "Based on Supabase Agent Skills (credit: Supabase team) (MIT License)" fica registrado aqui).
As 15 references foram copiadas para `reference/postgres/`, `reference/sql/` e `reference/optimizer/`
(pastas separadas porque havia nomes colidindo: `performance`/`optimization`/`query-optimization`).
Toda alteração dentro delas está marcada `[fix]` (corrige a fonte) ou `[add]` (acrescenta).

## Paridade
| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description postgres-patterns (query optimization, schema design, indexing, security, RLS, "too slow") | ECC | frontmatter | fundido | uma description para as quatro fontes, ≤1024 |
| 2 | Description postgres-pro (EXPLAIN, JSONB, extensões, VACUUM, replicação, monitoramento) | jeffallan | frontmatter | fundido | gatilhos "VACUUM", "replication", "pgvector" literais |
| 3 | Description sql-pro (por que a query é lenta, joins, aggregations, CTEs, window functions, recursive, covering index, benchmarking, migrar entre dialetos) | jeffallan | frontmatter | fundido | "porting SQL between dialects" e "MySQL/SQL Server/Oracle" explícitos |
| 4 | Description database-optimizer (index design, rewrites, config tuning, partitioning, lock contention) | jeffallan | frontmatter | fundido | "lock contention", "partitioning", "MySQL optimization" mantidos |
| 5 | Triggers do metadata postgres-pro (PostgreSQL, Postgres, EXPLAIN ANALYZE, pg_stat, JSONB, streaming/logical replication, VACUUM, PostGIS, pgvector) | jeffallan | frontmatter § Triggers; description | fundido | PostGIS/pg_stat cobertos pela lista de extensões e pg_stat_statements |
| 6 | Triggers sql-pro (SQL optimization, query performance, database design, MySQL, SQL Server, window functions, CTEs, query tuning, EXPLAIN plan, database indexing) | jeffallan | frontmatter | fundido | deduplicados com os demais |
| 7 | Triggers database-optimizer (database optimization, slow query, database tuning, index optimization, execution plan, PostgreSQL/MySQL optimization) | jeffallan | frontmatter | fundido | "slow query", "database tuning" literais |
| 8 | Metadata (author, company, version, domain, role, scope, output-format) ×3 e `metadata.origin: ECC` | ambas | ORIGEM.md § Fontes | generalizado | proveniência fica aqui, não no frontmatter |
| 9 | related-skills (database-optimizer, devops-engineer, sre-engineer, postgres-pro, graphql-architect) | jeffallan | SKILL.md § When to use (tabela de vizinhas) | generalizado | as duas internas foram fundidas; as externas viram vizinhas reais (`database-migrations`, `api-design`, `observability-config`, `benchmarking`…) com critério "use instead when" |
| 10 | Related: agent `database-reviewer`, skills `clickhouse-io`, `backend-patterns` | ECC | SKILL.md § When to use; § Output; § Verify | generalizado | o fluxo de revisão do agente vira o Workflow + "Verify the skill worked"; ClickHouse/backend fora do escopo, vizinhas reais citadas no lugar |
| 11 | Persona "Senior PostgreSQL expert" / "Senior database optimizer" | jeffallan | SKILL.md intro | generalizado | persona vira princípio verificável (medir, mudar uma coisa, medir) |
| 12 | Rodapés "Maintained by" e links de documentação ×3 | jeffallan | ORIGEM.md § Fontes | generalizado | autoria só na proveniência |
| 13 | Crédito Supabase Agent Skills (MIT) | ECC | ORIGEM.md § Fontes | mantido | atribuição preservada aqui |
| 14 | When to Activate (SQL/migrations, schema, slow queries, RLS, pooling) | ECC | SKILL.md § When to use | fundido | migrations encaminhadas para `database-migrations` na tabela de vizinhas |
| 15 | When to Use postgres-pro (7 casos: EXPLAIN, JSONB, replicação, extensões, VACUUM, pg_stat, índices) | jeffallan | SKILL.md § When to use | fundido | agrupados por tema sem repetição |
| 16 | When to Use database-optimizer (6 casos: planos, índices, config, schema/partitioning, locks/deadlocks, cache/memória) | jeffallan | SKILL.md § When to use | fundido | idem |
| 17 | Workflow sql-pro 1 Schema Analysis | jeffallan | SKILL.md § Workflow 1 | melhorado | + versão, gerenciado ou não, ranking por total_exec_time; *Done* verificável |
| 18 | Workflow optimizer 1 / postgres-pro 1 Analyze performance (baseline + EXPLAIN ANALYZE antes de mudar) | jeffallan | SKILL.md § Workflow 2 | fundido | + parâmetros realistas, ROLLBACK para escrita, "nenhuma mudança antes do baseline" |
| 19 | Workflow optimizer 2 Identify bottlenecks | jeffallan | SKILL.md § Workflow 3 | melhorado | + checar estatística primeiro; *Done* = uma frase com nó e evidência |
| 20 | Workflow sql-pro 2 Design (set-based, CTEs, janelas) / optimizer 3 Design solutions / postgres-pro 2 Design indexes | jeffallan | SKILL.md § Workflow 4; § Decisions | fundido | ordem de preferência das mudanças + custo de escrita e índice duplicado |
| 21 | Workflow postgres-pro 3 Optimize queries + ANALYZE | jeffallan | SKILL.md § Workflow 4; § Rules | fundido | ANALYZE vira a primeira opção quando a estimativa erra |
| 22 | Workflow postgres-pro 4 Setup replication (streaming ou lógica, monitorar lag) | jeffallan | SKILL.md § When to use; § Health checks; reference/postgres/replication.md | fundido | consulta de lag no SKILL.md; detalhe na reference |
| 23 | Workflow optimizer 4 Implement incrementally, validar cada mudança | jeffallan | SKILL.md § Workflow 5 | melhorado | DDL de produção encaminhado ao `database-migrations` |
| 24 | Workflow optimizer 5 / sql-pro 4 Verify (EXPLAIN de novo, sem Seq Scan em tabela grande, alvo sub-100 ms, iterar) | jeffallan | SKILL.md § Workflow 6 | melhorado | sub-100 ms mantido como alvo OLTP; reverter se não melhorar |
| 25 | Workflow postgres-pro 5 Monitor and maintain / sql-pro 5 Document | jeffallan | SKILL.md § Workflow 7 | fundido | deixar uma consulta de monitoramento para o que mudou |
| 26 | Aviso "teste fora de produção; reverta se escrita piorar ou lag subir" | jeffallan | SKILL.md § Workflow 5; § Rules Don't | mantido | já era ideal; agora também em Rules |
| 27 | Exemplo ponta a ponta slow query → fix → verificação (5 passos) | jeffallan | SKILL.md § Key patterns (end-to-end) | melhorado | + trecho de saída antes/depois do plano; `SELECT *` trocado por colunas |
| 28 | Tabela "Reading EXPLAIN Output" (5 padrões) | jeffallan | SKILL.md § Read the plan | melhorado | +3 padrões (Heap Fetches, Rows Removed by Filter, loops em subplan); remédio "estatística antes de índice" |
| 29 | Checklist EXPLAIN sql-pro (Seq Scan, actual ≫ estimated, shared hit × read) | jeffallan | SKILL.md § Read the plan | fundido | três linhas da tabela |
| 30 | Captura de plano (BUFFERS expõe hit × read) | jeffallan | SKILL.md § Workflow 2 | fundido | parte da etapa de baseline |
| 31 | Top slow queries com total/mean/stddev/rows | jeffallan | SKILL.md § Key patterns (end-to-end passo 1) | melhorado | ordenado por total_exec_time (carga real) com nota no Workflow 1 |
| 32 | Covering index com CONCURRENTLY | jeffallan | SKILL.md § Decisions (índice); § Rules | fundido | covering só quando o plano mostra heap fetch como custo |
| 33 | Validar melhoria (planos antes/depois, idx_scan em pg_stat_user_indexes) | jeffallan | SKILL.md § Workflow 6; § Rules Do | mantido | já era ideal; vira critério *Done* |
| 34 | MySQL: performance_schema digest + EXPLAIN FORMAT=JSON | jeffallan | reference/sql/optimization.md; reference/optimizer/mysql-tuning.md | mantido | ponteiro no SKILL.md § Read the plan |
| 35 | Index cheat sheet (B-tree =, >, composite, GIN jsonb, GIN tsv, BRIN) | ECC | SKILL.md § Decisions § Index type | melhorado | +partial, covering, expression, trigram, GiST, HNSW |
| 36 | Data type quick reference (bigint, text, timestamptz, numeric, boolean) | ECC | SKILL.md § Decisions § Data types | melhorado | coluna "Why"; identity em vez de serial; UUIDv7; dinheiro em unidades mínimas; jsonb |
| 37 | Composite index order (igualdade antes de range) | ECC | SKILL.md § Key patterns | mantido | já era a regra certa; resolve a divergência com "mais seletiva primeiro" |
| 38 | Covering index INCLUDE | ECC | SKILL.md § Decisions § Index type | mantido | exemplo literal preservado |
| 39 | Partial index WHERE deleted_at IS NULL | ECC | SKILL.md § Decisions § Index type | mantido | idem |
| 40 | RLS otimizada `(SELECT auth.uid())` | ECC | SKILL.md § Key patterns (RLS) | generalizado | forma genérica com `current_setting('app.user_id')`, forma Supabase como exemplo rotulado, + ENABLE e índice da coluna |
| 41 | UPSERT ON CONFLICT | ECC | SKILL.md § Key patterns | melhorado | parâmetros `$n`; nota de que exige UNIQUE no alvo |
| 42 | Cursor pagination "O(1) vs OFFSET O(n)" | ECC | SKILL.md § Key patterns | melhorado | corrigido para "custo não cresce com a profundidade" (é O(log n)); chave composta (created_at, id) |
| 43 | Queue processing FOR UPDATE SKIP LOCKED | ECC | SKILL.md § Key patterns | melhorado | + started_at; comentário do porquê |
| 44 | Find unindexed foreign keys | ECC | SKILL.md § Health checks | melhorado | [fix] a original aceitava a coluna em qualquer posição do índice; agora exige a primeira |
| 45 | Find slow queries (mean > 100 ms) | ECC | SKILL.md § Health checks | melhorado | nota de shared_preload_libraries |
| 46 | Check table bloat (n_dead_tup) | ECC | SKILL.md § Health checks | fundido | unido à versão com dead_pct do postgres-pro |
| 47 | Configuration template (max_connections, work_mem, timeouts, pg_stat_statements, REVOKE public, reload) | ECC | SKILL.md § Baseline configuration | melhorado | [fix] max_connections e shared_preload_libraries exigem restart; statement_timeout por role; REVOKE já é padrão no PG 15 |
| 48 | JSONB GIN + containment + extração aninhada | jeffallan | SKILL.md § Decisions; reference/postgres/jsonb.md | fundido | regra de escolha GIN × jsonb_path_ops × B-tree na tabela |
| 49 | VACUUM e monitoramento de bloat (dead_pct, VACUUM ANALYZE VERBOSE) | jeffallan | SKILL.md § Health checks; reference/postgres/maintenance.md | fundido | consulta única no SKILL.md |
| 50 | Replication lag monitoring (pg_stat_replication) | jeffallan | SKILL.md § Health checks | melhorado | `pg_wal_lsn_diff` em vez de subtração crua de LSN; sync_state |
| 51 | CTE pattern (latest per customer, filtrar cedo) | jeffallan | SKILL.md § Decisions § Which tool; reference/sql/window-functions.md | fundido | tabela "Which tool" aponta para o padrão |
| 52 | Window function pattern (running payroll, rank) | jeffallan | SKILL.md § Decisions § Which tool; reference/sql/window-functions.md | fundido | idem |
| 53 | Before/after correlated subquery → join agregado + covering index | jeffallan | SKILL.md § Key patterns (Bad × good) | mantido | exemplo mantido como o bom × ruim principal |
| 54 | MUST: EXPLAIN (ANALYZE, BUFFERS) / baseline antes | jeffallan | SKILL.md § Rules Do 1 | fundido | três fontes numa regra |
| 55 | MUST: verificar uso do índice antes e depois | jeffallan | SKILL.md § Rules Do 2 | mantido | + idx_scan depois |
| 56 | MUST: CREATE INDEX CONCURRENTLY | jeffallan | SKILL.md § Rules Do 3 | melhorado | + REINDEX/DROP CONCURRENTLY |
| 57 | MUST: ANALYZE após mudanças em massa | jeffallan | SKILL.md § Rules Do 4 | melhorado | + restores |
| 58 | MUST: monitorar autovacuum, scale_factor por tabela | jeffallan | SKILL.md § Rules Do 5 | mantido | já era ideal |
| 59 | MUST: connection pooling (pgBouncer, pgPool) | jeffallan | SKILL.md § Rules Do 6 | melhorado | + pooler do provedor; limites do transaction mode em reference/postgres/performance.md |
| 60 | MUST: monitorar lag | jeffallan | SKILL.md § Rules Do 7 | melhorado | + slots inativos |
| 61 | MUST: prepared statements contra SQL injection | jeffallan | SKILL.md § Rules Do 8 | melhorado | "bind parameters" cobre drivers sem prepare explícito |
| 62 | MUST: uuid em vez de text | jeffallan | SKILL.md § Rules Do 13; § Data types | mantido | já era ideal |
| 63 | MUST sql-pro: set-based, filtrar cedo, NULLs explícitos | jeffallan | SKILL.md § Rules Do 9 | melhorado | ferramentas de NULL nomeadas (COALESCE, IS DISTINCT FROM, NOT EXISTS) |
| 64 | MUST sql-pro: EXISTS em vez de COUNT | jeffallan | SKILL.md § Rules Do 10 | mantido | já era ideal |
| 65 | MUST sql-pro: covering para queries frequentes | jeffallan | SKILL.md § Rules Do 11 | melhorado | condicionado à evidência de heap fetch |
| 66 | MUST sql-pro: testar com volume de produção | jeffallan | SKILL.md § Rules Do 12 | melhorado | + skew de parâmetros |
| 67 | MUST optimizer: documentar decisões com métricas | jeffallan | SKILL.md § Workflow 7; § Output | mantido | vira o Output template |
| 68 | MUST NOT: desligar autovacuum; pular VACUUM | jeffallan | SKILL.md § Rules Don't 2 | fundido | duas regras unidas |
| 69 | MUST NOT: índice sem analisar padrões; redundante/não usado; ignorar write amplification | jeffallan | SKILL.md § Rules Don't 3 | fundido | três regras de índice numa linha |
| 70 | MUST NOT: SELECT * em produção (×2 fontes) | jeffallan | SKILL.md § Rules Don't 4 | melhorado | + porquê (index-only scan) |
| 71 | MUST NOT: cursores quando set-based serve | jeffallan | SKILL.md § Rules Don't 5 | mantido | já era ideal |
| 72 | MUST NOT: ignorar otimizações da plataforma alvo | jeffallan | SKILL.md § Rules Do 14 | melhorado | invertido em regra positiva com exemplos de recursos |
| 73 | MUST NOT: ignorar volume e cardinalidade | jeffallan | SKILL.md § Rules Don't 6 | mantido | já era ideal |
| 74 | MUST NOT: ignorar alertas de lag | jeffallan | SKILL.md § Rules Don't 7 | mantido | já era ideal |
| 75 | MUST NOT: BLOBs grandes no banco | jeffallan | SKILL.md § Rules Don't 8 | melhorado | + guardar a chave do objeto |
| 76 | MUST NOT: deploy de índice sem confirmar uso pelo planner | jeffallan | SKILL.md § Rules Don't 9 | mantido | já era ideal |
| 77 | MUST NOT: otimizar sem baseline; várias mudanças de uma vez | jeffallan | SKILL.md § Rules Don't 1 | fundido | com o porquê (atribuição) |
| 78 | MUST NOT: negligenciar VACUUM/estatística | jeffallan | SKILL.md § Rules Don't 2; Do 4 | fundido | coberto por duas regras |
| 79 | Output templates ×3 (query + plano, índices + rationale, config antes/depois, monitoramento, impacto, notas de plataforma, baseline com buffer hit, causa raiz) | jeffallan | SKILL.md § Output when implementing | fundido | 6 itens ordenados sem perder nenhum dos 16 originais |
| 80 | Knowledge Reference (PG 12-16, índices, JSONB, replicação, VACUUM, pg_stat, PostGIS, pgvector, pg_trgm, WAL archiving, PITR) | jeffallan | SKILL.md § Where the detail lives (rodapé) | melhorado | base atualizada para 12–17 com notas do 18 e MySQL 8.0/8.4 |
| 81 | Reference Guide ×3 (tópico → arquivo → quando carregar) | jeffallan | SKILL.md § Where the detail lives | fundido | uma tabela para os 15 arquivos com "quando" |
| 82 | — (sem equivalente) | — | SKILL.md § Red flags | melhorado | seção nova com 8 sinais tirados dos fixes |
| 83 | — (sem equivalente) | — | SKILL.md § Without database access | melhorado | alternativa quando não há acesso ao banco; servidor local em qualquer SO |
| 84 | performance.md: EXPLAIN ANALYZE fundamentals (Planning/Execution Time, shared hit/read, rows) | jeffallan | reference/postgres/performance.md | mantido | já era claro |
| 85 | performance.md: anatomia de nó (cost, rows, width, actual time, loops) | jeffallan | reference/postgres/performance.md | mantido | idem |
| 86 | performance.md: node types "fastest to slowest" | jeffallan | reference/postgres/performance.md | melhorado | [fix] não é ordem absoluta; Seq Scan pode ser o certo; Heap Fetches |
| 87 | performance.md: B-tree single/multi/partial/expression/covering | jeffallan | reference/postgres/performance.md | mantido | exemplos corretos |
| 88 | performance.md: GIN JSONB/path/array/full-text | jeffallan | reference/postgres/performance.md | mantido | idem |
| 89 | performance.md: GiST PostGIS/range/KNN | jeffallan | reference/postgres/performance.md | mantido | idem |
| 90 | performance.md: BRIN time-series | jeffallan | reference/postgres/performance.md; SKILL.md tabela | melhorado | condição "correlacionada com a ordem de inserção" na tabela |
| 91 | performance.md: estatísticas (ANALYZE, freshness, SET STATISTICS, pg_stats) | jeffallan | reference/postgres/performance.md | mantido | + CREATE STATISTICS em optimizer/postgresql-tuning.md |
| 92 | performance.md: seq scan → índice | jeffallan | reference/postgres/performance.md | mantido | já era ideal |
| 93 | performance.md: índice não usado (função, conversão implícita) | jeffallan | reference/postgres/performance.md | melhorado | [fix] literal entre aspas não quebra índice; a armadilha real é parâmetro de outro tipo |
| 94 | performance.md: JOIN grande (índices, ANALYZE, work_mem) | jeffallan | reference/postgres/performance.md | melhorado | [add] work_mem por nó, usar SET LOCAL |
| 95 | performance.md: COUNT(*) lento (partial, reltuples, matview) | jeffallan | reference/postgres/performance.md | melhorado | [add] reltuples −1 e só para dashboards |
| 96 | performance.md: connection pooling + pgbouncer.ini | jeffallan | reference/postgres/performance.md | melhorado | [add] o que o transaction mode quebra |
| 97 | performance.md: configuration tuning 16 GB | jeffallan | reference/postgres/performance.md | melhorado | [fix] são linhas de conf, não SQL; quais exigem restart |
| 98 | performance.md: monitoramento (slow, cache hit, índices não usados) | jeffallan | reference/postgres/performance.md | melhorado | [add] stats_reset, réplicas, constraints; NULLIF |
| 99 | jsonb.md: JSONB vs JSON | jeffallan | reference/postgres/jsonb.md | melhorado | [fix] identity em vez de SERIAL |
| 100 | jsonb.md: operadores de leitura (->, ->>, #>, #>>, arrays) | jeffallan | reference/postgres/jsonb.md | mantido | corretos |
| 101 | jsonb.md: contenção e existência (@>, <@, ?, ?\|, ?&) | jeffallan | reference/postgres/jsonb.md | mantido | idem |
| 102 | jsonb.md: modificação (\|\|, -, #-, jsonb_set, jsonb_insert) | jeffallan | reference/postgres/jsonb.md | mantido | idem |
| 103 | jsonb.md: GIN padrão | jeffallan | reference/postgres/jsonb.md | mantido | idem |
| 104 | jsonb.md: GIN em path | jeffallan | reference/postgres/jsonb.md | melhorado | [fix] para escalar use B-tree de expressão |
| 105 | jsonb.md: jsonb_path_ops "~20% menor" | jeffallan | reference/postgres/jsonb.md | melhorado | [fix] medir com pg_relation_size em vez de percentual fixo |
| 106 | jsonb.md: B-tree em valor extraído; expressão aninhada | jeffallan | reference/postgres/jsonb.md | mantido | corretos |
| 107 | jsonb.md: padrões de filtro, agregação, arrays | jeffallan | reference/postgres/jsonb.md | mantido | idem |
| 108 | jsonb.md: funções (build, keys, pretty, typeof, strip_nulls) | jeffallan | reference/postgres/jsonb.md | mantido | idem |
| 109 | jsonb.md: path queries (PG 12+) | jeffallan | reference/postgres/jsonb.md | mantido | idem |
| 110 | jsonb.md: DO (índices de path, path_ops, coluna gerada, @>) | jeffallan | reference/postgres/jsonb.md | mantido | idem |
| 111 | jsonb.md: DON'T (tipos misturados, sem índice, arrays enormes, alta atualização) | jeffallan | reference/postgres/jsonb.md | melhorado | [fix] o exemplo "->> com @>" estava mal rotulado; versão tipada correta |
| 112 | jsonb.md: validação de schema "(Postgres 15+)" | jeffallan | reference/postgres/jsonb.md | melhorado | [fix] vale em toda versão; NOT VALID + VALIDATE |
| 113 | jsonb.md: migração para JSONB | jeffallan | reference/postgres/jsonb.md | melhorado | [add] backfill em lotes, expand-contract, perda de tipos |
| 114 | extensions.md: gestão (listar, instalar, drop, update) | jeffallan | reference/postgres/extensions.md | melhorado | [add] provedores gerenciados; CASCADE |
| 115 | extensions.md: pg_stat_statements (conf, top mean, calls, total %, reset) | jeffallan | reference/postgres/extensions.md | melhorado | [add] restart obrigatório; reset apaga o baseline |
| 116 | extensions.md: uuid-ossp | jeffallan | reference/postgres/extensions.md | melhorado | [fix] gen_random_uuid nativo desde 13; uuidv7 no 18; v1 vaza MAC |
| 117 | extensions.md: pg_trgm (similarity, GIN trgm, %, threshold) | jeffallan | reference/postgres/extensions.md | melhorado | [add] quais formas usam o índice |
| 118 | extensions.md: PostGIS (tabela, GiST, ponto, distância, raio, bbox, contains, área, GeoJSON) | jeffallan | reference/postgres/extensions.md | mantido | corretos |
| 119 | extensions.md: pgvector (tabela, HNSW/IVFFlat, operadores, ef_search, bulk) | jeffallan | reference/postgres/extensions.md | generalizado | [fix] dimensão do modelo em vez de "OpenAI"; lists do IVFFlat; limite 2000; ordem carga → índice |
| 120 | extensions.md: pgcrypto (bcrypt, verify, random, pgp_sym, digest) | jeffallan | reference/postgres/extensions.md | melhorado | [fix] segredos em literais vazam para logs |
| 121 | extensions.md: postgres_fdw (server, user mapping, import, foreign table, join) | jeffallan | reference/postgres/extensions.md | melhorado | [add] segredos fora do git; Remote SQL e use_remote_estimate |
| 122 | extensions.md: pg_repack (CLI, tamanho, ordem) | jeffallan | reference/postgres/extensions.md | melhorado | [fix] coluna "index_size" incluía TOAST; [add] pré-requisitos e locks |
| 123 | extensions.md: TimescaleDB (hypertable, chunk, compressão, retenção, continuous aggregates) | jeffallan | reference/postgres/extensions.md | melhorado | [add] licença separada e alternativa nativa |
| 124 | extensions.md: recomendações por caso de uso | jeffallan | reference/postgres/extensions.md | melhorado | [fix] nome `pgaudit`; uuid-ossp só para v1/v3/v5 |
| 125 | maintenance.md: por que VACUUM (MVCC, dead tuples, wraparound) | jeffallan | reference/postgres/maintenance.md | mantido | correto |
| 126 | maintenance.md: variantes VACUUM / FULL / VERBOSE / ANALYZE | jeffallan | reference/postgres/maintenance.md | mantido | idem |
| 127 | maintenance.md: monitoramento de vacuum e progress | jeffallan | reference/postgres/maintenance.md | mantido | idem |
| 128 | maintenance.md: autovacuum global (fórmula do gatilho) | jeffallan | reference/postgres/maintenance.md | melhorado | [fix] cost_limit compartilhado entre workers |
| 129 | maintenance.md: autovacuum por tabela (alto churn, estável, sem delay, ver reloptions) | jeffallan | reference/postgres/maintenance.md | melhorado | [add] tabelas só-insert (PG 13+) |
| 130 | maintenance.md: ANALYZE, n_mod_since_analyze, statistics target, pg_stats | jeffallan | reference/postgres/maintenance.md | mantido | correto |
| 131 | maintenance.md: bloat de tabela e índice; remoção (FULL, repack, REINDEX, CLUSTER) | jeffallan | reference/postgres/maintenance.md | melhorado | [add] locks e disco de FULL/CLUSTER |
| 132 | maintenance.md: pg_stat_activity (ativas, longas, cancel/terminate, idle in transaction) | jeffallan | reference/postgres/maintenance.md | mantido | correto |
| 133 | maintenance.md: pg_stat_database, user_tables, user_indexes, statio | jeffallan | reference/postgres/maintenance.md | melhorado | [fix] "index hit ratio" renomeado: não é cache hit |
| 134 | maintenance.md: locks e blocking queries | jeffallan | reference/postgres/maintenance.md; SKILL.md § Health checks | melhorado | [add] pg_blocking_pids, cancelar antes de terminar |
| 135 | maintenance.md: wraparound (banco e tabela, VACUUM FREEZE) | jeffallan | reference/postgres/maintenance.md | melhorado | [fix] relfrozenxid vem de pg_class (a consulta original falhava); [add] o que impede o freeze |
| 136 | maintenance.md: checklist diário/semanal/mensal/trimestral | jeffallan | reference/postgres/maintenance.md | melhorado | [add] reindex só com bloat medido; backup só vale com restore testado |
| 137 | maintenance.md: tamanho de banco/tabelas, conexões por estado, reset | jeffallan | reference/postgres/maintenance.md | melhorado | [fix] coluna inclui TOAST |
| 138 | replication.md: primário (conf, pg_hba, usuário, slot) | jeffallan | reference/postgres/replication.md | melhorado | [add] max_slot_wal_keep_size; cp não faz fsync; caminhos Debian como exemplo |
| 139 | replication.md: standby (pg_basebackup -R -X stream -S) | jeffallan | reference/postgres/replication.md | melhorado | [add] cuidado com rm -rf; pgpass por SO |
| 140 | replication.md: monitoramento (primário, standby, slots) | jeffallan | reference/postgres/replication.md | mantido | correto |
| 141 | replication.md: replicação síncrona (FIRST/ANY) | jeffallan | reference/postgres/replication.md | melhorado | [add] commits travam sem standby; remote_apply |
| 142 | replication.md: lógica (publicação, filtros PG15, assinatura, opções, gestão, monitoramento) | jeffallan | reference/postgres/replication.md | melhorado | [add] não copia DDL/sequências; REPLICA IDENTITY |
| 143 | replication.md: cascata e standby com atraso | jeffallan | reference/postgres/replication.md | mantido | corretos |
| 144 | replication.md: failover manual, pg_auto_failover, Patroni | jeffallan | reference/postgres/replication.md | melhorado | [add] pg_rewind e risco de split brain |
| 145 | replication.md: PgBouncer para HA | jeffallan | reference/postgres/replication.md | mantido | correto |
| 146 | replication.md: HAProxy tcp-check is_master | jeffallan | reference/postgres/replication.md | melhorado | [fix] a checagem original marcava todos down; httpchk na API do Patroni |
| 147 | replication.md: WAL archiving, pg_basebackup, PITR | jeffallan | reference/postgres/replication.md | melhorado | [fix] comentário pg_archivecleanup; [add] -X stream, incremental PG 17, pause no alvo |
| 148 | replication.md: view de monitoramento e troubleshooting | jeffallan | reference/postgres/replication.md | mantido | correto |
| 149 | query-patterns.md: CTE básica e com múltiplas referências | jeffallan | reference/sql/query-patterns.md | melhorado | [fix] o filtro transformava LEFT JOIN em inner |
| 150 | query-patterns.md: recursivas (hierarquia, BOM, ciclo) | jeffallan | reference/sql/query-patterns.md | melhorado | [add] cláusula CYCLE do PG 14 |
| 151 | query-patterns.md: joins avançados (gaps, LATERAL, anti-join, NOT EXISTS) | jeffallan | reference/sql/query-patterns.md | melhorado | [fix] self-join de gaps é O(n²); preferir LEAD |
| 152 | query-patterns.md: subqueries → joins e janelas | jeffallan | reference/sql/query-patterns.md | mantido | corretos |
| 153 | query-patterns.md: PIVOT/UNPIVOT (crosstab, CASE, UNION ALL) | jeffallan | reference/sql/query-patterns.md | mantido | idem |
| 154 | query-patterns.md: set operations | jeffallan | reference/sql/query-patterns.md | mantido | idem |
| 155 | query-patterns.md: 5 performance tips | jeffallan | reference/sql/query-patterns.md | melhorado | [fix] PG 12+ inlina CTE (não materializa); NOT IN com NULL |
| 156 | window-functions.md: ranking (ROW_NUMBER, RANK, DENSE_RANK, NTILE) | jeffallan | reference/sql/window-functions.md | mantido | corretos |
| 157 | window-functions.md: agregados de janela (running, rolling, RANGE, partição) | jeffallan | reference/sql/window-functions.md | melhorado | [add] ROWS conta linhas, não dias |
| 158 | window-functions.md: LAG/LEAD (comparação, gaps, sessões) | jeffallan | reference/sql/window-functions.md | melhorado | [fix] janela em WHERE era SQL inválido |
| 159 | window-functions.md: FIRST/LAST/NTH_VALUE | jeffallan | reference/sql/window-functions.md | mantido | frames explícitos corretos |
| 160 | window-functions.md: frames ROWS × RANGE e padrões | jeffallan | reference/sql/window-functions.md | mantido | idem |
| 161 | window-functions.md: percentis | jeffallan | reference/sql/window-functions.md | melhorado | [fix] PostgreSQL não aceita PERCENTILE_CONT ... OVER |
| 162 | window-functions.md: cohort retention | jeffallan | reference/sql/window-functions.md | melhorado | [fix] mês voltava a 1 após 12 |
| 163 | window-functions.md: gap filling com generate_series | jeffallan | reference/sql/window-functions.md | melhorado | [fix] média ignorava dias zerados |
| 164 | window-functions.md: FILTER em janela | jeffallan | reference/sql/window-functions.md | mantido | correto |
| 165 | window-functions.md: performance (passadas, matview) | jeffallan | reference/sql/window-functions.md | melhorado | [fix] DISTINCT sem product_id mudava o resultado; [add] cláusula WINDOW |
| 166 | window-functions.md: 8 padrões comuns | jeffallan | reference/sql/window-functions.md | melhorado | [add] desempate total no dedupe, DISTINCT ON; YoY exige meses completos |
| 167 | optimization.md: EXPLAIN PostgreSQL/MySQL/SQL Server | jeffallan | reference/sql/optimization.md | melhorado | [add] plano real e Query Store no SQL Server |
| 168 | optimization.md: covering, composite, partial, expression, GIN | jeffallan | reference/sql/optimization.md | mantido | corretos |
| 169 | optimization.md: missing/unused/duplicate indexes, REINDEX, ANALYZE | jeffallan | reference/sql/optimization.md | melhorado | [fix] colunas relname/indexrelname (a consulta original falhava) |
| 170 | optimization.md: reescritas (DISTINCT, NOT IN, push-down, scalar subquery) | jeffallan | reference/sql/optimization.md | melhorado | [fix] equivalência do EXISTS; push-down já é feito pelo planner |
| 171 | optimization.md: particionamento range/list/hash | jeffallan | reference/sql/optimization.md | mantido | correto; regras de PK em optimizer/postgresql-tuning.md |
| 172 | optimization.md: materialized views e refresh por trigger | jeffallan | reference/sql/optimization.md | melhorado | [fix] refresh por trigger é anti-padrão com escrita real; agendado |
| 173 | optimization.md: hints PostgreSQL/SQL Server/MySQL, paralelismo | jeffallan | reference/sql/optimization.md | melhorado | [fix] comentário /*+ */ só com pg_hint_plan |
| 174 | optimization.md: monitoramento (slow, blocking, bloat) | jeffallan | reference/sql/optimization.md | melhorado | [fix] relname na consulta de bloat |
| 175 | optimization.md: checklist de 10 práticas | jeffallan | reference/sql/optimization.md | melhorado | [add] NOT EXISTS; critério real para particionar |
| 176 | database-design.md: 1NF/2NF/3NF com bom × ruim | jeffallan | reference/sql/database-design.md | mantido | exemplos corretos |
| 177 | database-design.md: chaves natural/surrogate/composta/UUID, FKs com cascade | jeffallan | reference/sql/database-design.md | melhorado | [add] CASCADE apaga histórico; índice em toda FK |
| 178 | database-design.md: CHECK, UNIQUE, NOT NULL com default, EXCLUDE | jeffallan | reference/sql/database-design.md | melhorado | [fix] CHECK com CURRENT_DATE quebra restore |
| 179 | database-design.md: estratégia de índices (FK, composto, parcial, único) | jeffallan | reference/sql/database-design.md | melhorado | [add] citext / collation ICU |
| 180 | database-design.md: polimórfico × tabelas separadas, N:N, hierarquia | jeffallan | reference/sql/database-design.md | mantido | corretos |
| 181 | database-design.md: SCD2 e system-versioning | jeffallan | reference/sql/database-design.md | melhorado | [fix] versioning() é da extensão temporal_tables |
| 182 | database-design.md: soft delete (índice parcial, view) | jeffallan | reference/sql/database-design.md | mantido | correto |
| 183 | database-design.md: audit trail com trigger | jeffallan | reference/sql/database-design.md | melhorado | [fix] chave fixa product_id; to_jsonb + TG_ARGV |
| 184 | database-design.md: 10 boas práticas | jeffallan | reference/sql/database-design.md | melhorado | [fix] "menor tipo" contradiz text/bigint no PostgreSQL; [add] sem default falso |
| 185 | dialect-differences.md: auto-incremento ×4 dialetos | jeffallan | reference/sql/dialect-differences.md | mantido | correto |
| 186 | dialect-differences.md: concatenação | jeffallan | reference/sql/dialect-differences.md | melhorado | [fix] `+` no MySQL soma em silêncio; \|\| é OR; [add] CONCAT_WS |
| 187 | dialect-differences.md: datas (agora, aritmética, formatação) | jeffallan | reference/sql/dialect-differences.md | mantido | correto |
| 188 | dialect-differences.md: paginação ×4 | jeffallan | reference/sql/dialect-differences.md | mantido | idem |
| 189 | dialect-differences.md: boolean ×4 | jeffallan | reference/sql/dialect-differences.md | melhorado | [fix] Oracle 23ai tem BOOLEAN e JSON |
| 190 | dialect-differences.md: JSON ×4 | jeffallan | reference/sql/dialect-differences.md | melhorado | [fix] JSON_EXTRACT devolve JSON com aspas; usar ->> |
| 191 | dialect-differences.md: case sensitivity ×4 | jeffallan | reference/sql/dialect-differences.md | melhorado | [fix] collation padrão do 8.0; utf8mb4_bin |
| 192 | dialect-differences.md: CTE recursiva ×4 (CONNECT BY) | jeffallan | reference/sql/dialect-differences.md | mantido | correto |
| 193 | dialect-differences.md: frames de janela ×4 | jeffallan | reference/sql/dialect-differences.md | melhorado | [fix] MySQL 8 aceita RANGE com INTERVAL; SQL Server não aceita offset em RANGE |
| 194 | dialect-differences.md: upsert ×4 | jeffallan | reference/sql/dialect-differences.md | melhorado | [fix] VALUES() obsoleto; [add] HOLDLOCK no MERGE |
| 195 | dialect-differences.md: tabela de tipos | jeffallan | reference/sql/dialect-differences.md | melhorado | [fix] timestamps com fuso por dialeto |
| 196 | dialect-differences.md: dicas por banco ×4 | jeffallan | reference/sql/dialect-differences.md | mantido | listas corretas |
| 197 | query-optimization.md: EXPLAIN PostgreSQL e MySQL (ANALYZE 8.0) | jeffallan | reference/optimizer/query-optimization.md | mantido | correto |
| 198 | query-optimization.md: eliminar subqueries | jeffallan | reference/optimizer/query-optimization.md | melhorado | [fix] rótulo "window function" errado; o PG não decorrelaciona |
| 199 | query-optimization.md: ordem de JOIN | jeffallan | reference/optimizer/query-optimization.md | melhorado | [fix] join com vírgula não é produto cartesiano |
| 200 | query-optimization.md: EXISTS × IN; DISTINCT → EXISTS | jeffallan | reference/optimizer/query-optimization.md | melhorado | [fix] semi-join nos motores atuais; verificar no EXPLAIN |
| 201 | query-optimization.md: CTE MATERIALIZED / NOT MATERIALIZED | jeffallan | reference/optimizer/query-optimization.md | mantido | correto |
| 202 | query-optimization.md: janelas no lugar de subqueries; agregação parcial | jeffallan | reference/optimizer/query-optimization.md | mantido | idem |
| 203 | query-optimization.md: keyset pagination + índice | jeffallan | reference/optimizer/query-optimization.md; SKILL.md § Key patterns | melhorado | [add] forma row-value e cursor opaco |
| 204 | query-optimization.md: tabela de red flags (6) | jeffallan | reference/optimizer/query-optimization.md | melhorado | [fix] OR e listas IN grandes com remédio atual |
| 205 | query-optimization.md: validação (buffer hits, Handler%) | jeffallan | reference/optimizer/query-optimization.md | melhorado | [fix] NULLIF |
| 206 | index-strategies.md: candidatos (pg_stat_statements, seq scans, sys MySQL) | jeffallan | reference/optimizer/index-strategies.md | melhorado | [fix] relname |
| 207 | index-strategies.md: B-tree simples e multicoluna | jeffallan | reference/optimizer/index-strategies.md | melhorado | [fix] "mais seletiva primeiro" subordinado a "igualdade antes de range" |
| 208 | index-strategies.md: 3 regras de ordem de colunas | jeffallan | reference/optimizer/index-strategies.md | mantido | correto, agora coerente com o resto |
| 209 | index-strategies.md: covering PostgreSQL INCLUDE e MySQL | jeffallan | reference/optimizer/index-strategies.md | mantido | idem |
| 210 | index-strategies.md: partial PostgreSQL | jeffallan | reference/optimizer/index-strategies.md | melhorado | [fix] NOW() no predicado é rejeitado; [add] parâmetro derrota o parcial |
| 211 | index-strategies.md: "filtered" MySQL via functional index | jeffallan | reference/optimizer/index-strategies.md | melhorado | [fix] a query precisa repetir a expressão |
| 212 | index-strategies.md: expression indexes PostgreSQL e generated columns MySQL | jeffallan | reference/optimizer/index-strategies.md | melhorado | [fix] DATE(timestamptz) não é IMMUTABLE |
| 213 | index-strategies.md: GIN, GiST, FULLTEXT MySQL | jeffallan | reference/optimizer/index-strategies.md | mantido | corretos |
| 214 | index-strategies.md: manutenção PostgreSQL e MySQL | jeffallan | reference/optimizer/index-strategies.md | melhorado | [fix] colunas; [add] rebuild online no MySQL |
| 215 | index-strategies.md: tabela de anti-padrões (6) | jeffallan | reference/optimizer/index-strategies.md | melhorado | [add] exceção para redundante UNIQUE |
| 216 | index-strategies.md: checklist de 7 passos | jeffallan | reference/optimizer/index-strategies.md | melhorado | [add] 30 dias de stats em todos os nós; DROP CONCURRENTLY |
| 217 | postgresql-tuning.md: shared_buffers, work_mem, maintenance/autovacuum_work_mem, effective_cache_size | jeffallan | reference/optimizer/postgresql-tuning.md | melhorado | [fix] work_mem multiplica por nó e worker; quais exigem restart |
| 218 | postgresql-tuning.md: statistics target | jeffallan | reference/optimizer/postgresql-tuning.md | melhorado | [add] CREATE STATISTICS para colunas correlacionadas |
| 219 | postgresql-tuning.md: paralelismo; métodos de join; custos SSD | jeffallan | reference/optimizer/postgresql-tuning.md | mantido | corretos |
| 220 | postgresql-tuning.md: WAL e checkpoints | jeffallan | reference/optimizer/postgresql-tuning.md | melhorado | [fix] pg_stat_checkpointer no PG 17 |
| 221 | postgresql-tuning.md: commit_delay e synchronous_commit | jeffallan | reference/optimizer/postgresql-tuning.md | melhorado | [add] quanto se perde e que não corrompe |
| 222 | postgresql-tuning.md: autovacuum global e por tabela; vacuum manual; monitoramento | jeffallan | reference/optimizer/postgresql-tuning.md | melhorado | [fix] relname; cost_delay já é 2 ms |
| 223 | postgresql-tuning.md: conexões e timeouts | jeffallan | reference/optimizer/postgresql-tuning.md | melhorado | [fix] statement_timeout por role |
| 224 | postgresql-tuning.md: locks e deadlock config | jeffallan | reference/optimizer/postgresql-tuning.md | melhorado | [fix] join só por relation perde esperas de linha |
| 225 | postgresql-tuning.md: particionamento por range | jeffallan | reference/optimizer/postgresql-tuning.md | melhorado | [add] índice no pai, PK com chave, partições futuras; [fix] "Subplans Removed" |
| 226 | postgresql-tuning.md: métricas (top, cache por tabela, índices) | jeffallan | reference/optimizer/postgresql-tuning.md | melhorado | [fix] relname/indexrelname |
| 227 | postgresql-tuning.md: postgresql.conf de exemplo | jeffallan | reference/optimizer/postgresql-tuning.md | melhorado | [add] log_temp_files, track_io_timing, auto_explain |
| 228 | mysql-tuning.md: buffer pool (tamanho, hit ratio, instâncias) | jeffallan | reference/optimizer/mysql-tuning.md | melhorado | [fix] instances não é dinâmico; SET PERSIST |
| 229 | mysql-tuning.md: sort/join/tmp buffers | jeffallan | reference/optimizer/mysql-tuning.md | mantido | correto |
| 230 | mysql-tuning.md: query cache | jeffallan | reference/optimizer/mysql-tuning.md | melhorado | [fix] removido no 8.0, não só "deprecated" |
| 231 | mysql-tuning.md: log files e flush (flush_log_at_trx_commit 0/1/2) | jeffallan | reference/optimizer/mysql-tuning.md | melhorado | [fix] innodb_redo_log_capacity no 8.0.30+ |
| 232 | mysql-tuning.md: I/O threads e capacity; threads e cache | jeffallan | reference/optimizer/mysql-tuning.md | melhorado | [fix] io_threads não são dinâmicos |
| 233 | mysql-tuning.md: slow query log, pt-query-digest, performance_schema | jeffallan | reference/optimizer/mysql-tuning.md | melhorado | [add] throttle de log_queries_not_using_indexes |
| 234 | mysql-tuning.md: estatísticas, duplicados, não usados, covering, FORCE INDEX | jeffallan | reference/optimizer/mysql-tuning.md | mantido | corretos |
| 235 | mysql-tuning.md: particionamento range/list | jeffallan | reference/optimizer/mysql-tuning.md | melhorado | [fix] EXPLAIN PARTITIONS removido no 8.0 |
| 236 | mysql-tuning.md: binlog e lag de réplica | jeffallan | reference/optimizer/mysql-tuning.md | melhorado | [fix] FROM (SHOW SLAVE STATUS) inválido; termos replica_* |
| 237 | mysql-tuning.md: manutenção e compressão de tabela | jeffallan | reference/optimizer/mysql-tuning.md | melhorado | [fix] REPAIR não se aplica a InnoDB; NULLIF |
| 238 | mysql-tuning.md: my.cnf de exemplo | jeffallan | reference/optimizer/mysql-tuning.md | melhorado | [add] escolha de collation coerente |
| 239 | monitoring-analysis.md: extensões essenciais | jeffallan | reference/optimizer/monitoring-analysis.md | melhorado | [fix] pg_trgm não é monitoramento |
| 240 | monitoring-analysis.md: query tracking (total, variância, I/O) | jeffallan | reference/optimizer/monitoring-analysis.md | mantido | correto |
| 241 | monitoring-analysis.md: atividade, blocking, wait events | jeffallan | reference/optimizer/monitoring-analysis.md | mantido | idem |
| 242 | monitoring-analysis.md: tabelas, índices, seq scans | jeffallan | reference/optimizer/monitoring-analysis.md | melhorado | [fix] relname/indexrelname |
| 243 | monitoring-analysis.md: banco, checkpoints/bgwriter | jeffallan | reference/optimizer/monitoring-analysis.md | melhorado | [fix] PG 17 |
| 244 | monitoring-analysis.md: MySQL performance_schema, InnoDB, processos, status | jeffallan | reference/optimizer/monitoring-analysis.md | melhorado | [fix] innodb_lock_waits removida no 8.0 |
| 245 | monitoring-analysis.md: tamanho e health checks cross-platform | jeffallan | reference/optimizer/monitoring-analysis.md | melhorado | [fix] format('%I.%I') |
| 246 | monitoring-analysis.md: alertas PostgreSQL (conexões, cache, lag) | jeffallan | reference/optimizer/monitoring-analysis.md | mantido | correto |
| 247 | monitoring-analysis.md: alertas MySQL (buffer pool, lag) | jeffallan | reference/optimizer/monitoring-analysis.md | melhorado | [fix] marcado como pseudocódigo; NULL e 0 enganosos |
| 248 | monitoring-analysis.md: 8 boas práticas | jeffallan | reference/optimizer/monitoring-analysis.md | melhorado | [add] cache hit é sintoma, não meta |

## Melhorias
- Uma skill de banco relacional com fluxo de 7 etapas, cada uma com *Done* verificável e a regra
  "nenhuma mudança antes do baseline"; tabela de leitura de plano com 8 padrões; tabelas de decisão
  (tipo de índice, tipos de dado com porquê, qual ferramenta SQL para qual problema).
- Tabela de vizinhas com critério "use instead when" (migrations, API, linguagens, observabilidade,
  benchmark, debugging, segurança).
- ~60 correções `[fix]` nas references: SQL que não roda (janela em WHERE, PERCENTILE ... OVER,
  `NOW()` em índice parcial, `relfrozenxid` em `pg_stat_user_tables`, `tablename` em views `pg_stat_*`,
  `FROM (SHOW SLAVE STATUS)`), colunas removidas no PG 17 / MySQL 8, checagem HAProxy que derrubava
  todos os nós, afirmações erradas (CTE materializada no PG 12+, `+` no MySQL "ERROR").
- Seções novas: Red flags, Health checks, Baseline configuration corrigida (restart × reload),
  Without database access (com servidor local em Windows/macOS/Linux) e Verify the skill worked.

## Decisões de fusão
- As quatro fontes têm o mesmo gatilho (SQL/PostgreSQL lento ou a desenhar) e se sobrepõem
  (EXPLAIN, índices, pg_stat_statements, bloat aparecem em três): viram uma skill. sql-pro e
  database-optimizer cobrem MySQL/SQL Server/Oracle, mas sempre a partir do mesmo método; o nome do
  ROADMAP é `postgres` e o conteúdo multi-dialeto fica nas references, citado na description.
- Divergências resolvidas: ordem de colunas — ECC "igualdade primeiro" vence "mais seletiva primeiro"
  (index-strategies), por ser o que o B-tree de fato exige; tipos — ECC (`text`, `bigint`, `timestamptz`)
  vence o "menor tipo que cabe" (database-design) para PostgreSQL; ordenar slow queries por
  `total_exec_time` (optimizer/monitoring) em vez de `mean` (postgres-pro) para achar a carga real.
- Migrações seguras ficam no `database-migrations` (skill separada com gatilho próprio); aqui só o
  "o quê", lá o "como entregar".
- As references ficaram em três subpastas por fonte, preservando a origem de cada arquivo e evitando
  colisão de nomes; duplicatas entre elas (blocking query ×4, bloat ×4) foram mantidas no lugar e
  corrigidas, com a versão canônica no SKILL.md § Health checks.
