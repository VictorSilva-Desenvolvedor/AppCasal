# Origem — error-handling

## Fontes
| Fonte | Caminho | Commit | Licença | Papel |
|---|---|---|---|---|
| affaan-m/ECC | skills/error-handling/SKILL.md | d2ef268 | MIT | base (única) |

A skill não declara `license:` própria; vale a MIT do repositório, copiada em `LICENSE-affaan-m-ECC.txt`. Não é CC-BY-SA.

## Paridade
| # | Item da fonte | Fonte | Onde está aqui | Status | Melhoria |
|---|---|---|---|---|---|
| 1 | Description: TS/Python/Go, typed errors, boundaries, retries, circuit breakers, mensagens ao usuário | ECC | SKILL.md frontmatter | melhorado | + 12 gatilhos reais; cobre Result, wrapping, timeouts |
| 2 | metadata origin: ECC | ECC | ORIGEM.md | generalizado | metadado de autoria fica aqui |
| 3 | When to Activate (5 situações) | ECC | SKILL.md § When to use | mantido | lista já precisa |
| 4 | Princípio 1 fail fast and loudly | ECC | SKILL.md § Core principles | melhorado | + validar na borda |
| 5 | Princípio 2 typed errors | ECC | § Core principles | melhorado | define os campos (code, message, details, cause) |
| 6 | Princípio 3 mensagem de usuário ≠ de dev | ECC | § Core principles | melhorado | lista o que logar |
| 7 | Princípio 4 nunca engolir erro | ECC | § Core principles | melhorado | "log" sozinho vira "log e converter num desfecho definido" |
| 8 | Princípio 5 erros fazem parte do contrato | ECC | § Core principles | melhorado | mudar código é breaking |
| 9 | Classe AppError com setPrototypeOf e comentário ES5 | ECC | reference/typescript.md § Typed error classes | melhorado | + `cause` (ES2022); `new.target.name`; nota de minificação |
| 10 | NotFoundError, ValidationError, UnauthorizedError, RateLimitError | ECC | typescript.md § Typed error classes | melhorado | + ForbiddenError (o mapa de mensagens já tinha FORBIDDEN sem classe) |
| 11 | Result pattern (tipo, ok, err, fetchUser, uso com narrowing) | ECC | typescript.md § Result pattern | melhorado | corrigido: o catch descartava o erro original → `cause`; regra de quando usar Result × exceção |
| 12 | API error handler Next.js (AppError, ZodError, genérico) | ECC | typescript.md § API error handler | melhorado | corrigido: faltava import de `z`; + request id, Retry-After no 429, logger no lugar de console |
| 13 | Menção a Express no título do handler | ECC | typescript.md § API error handler | melhorado | middleware de 4 argumentos e promessas no Express 4 |
| 14 | React ErrorBoundary (getDerivedStateFromError, componentDidCatch, onError, fallback) e uso | ECC | typescript.md § React error boundary | melhorado | + reset; o que a boundary não pega; boundaries por área; error.tsx/errorElement |
| 15 | Python AppError, NotFoundError, ValidationError | ECC | reference/python-and-go.md § Python | melhorado | + `raise ... from e`, catch estreito, nunca `except:` |
| 16 | FastAPI handlers AppError e Exception genérico | ECC | python-and-go.md § FastAPI | melhorado | corrigido: `details` da ValidationError era descartado; logger definido; RequestValidationError; DRF/Flask |
| 17 | Go sentinels ErrNotFound/ErrUnauthorized/ErrConflict | ECC | python-and-go.md § Go | melhorado | nota sobre nome × status (401/403) |
| 18 | Go FindByID com wrapping `%w` | ECC | python-and-go.md § Go | melhorado | corrigido: `QueryRow` não devolve (user, err); erro vem do Scan; sem `SELECT *` |
| 19 | Go handler com errors.Is e switch | ECC | python-and-go.md § Go | melhorado | corrigido: 404 devolvia `err.Error()` (vazava a cadeia) → texto fixo |
| 20 | (implícito) tipos de erro com dados em Go | ECC | python-and-go.md § Go | melhorado | + `errors.As` com ValidationError; regras de wrap/handle-once/panic |
| 21 | withRetry com backoff exponencial, jitter, maxDelay, retryIf | ECC | reference/resilience.md § Retry | melhorado | full jitter; + `retryAfterMs` |
| 22 | Uso: retry só em transitório, não 4xx (`fetch(...).then(r => r.json())`) | ECC | resilience.md § Retry | melhorado | corrigido: fetch não rejeita em 4xx/5xx, então o filtro nunca via status; HttpError; 429 é retentável |
| 23 | Circuit breakers (só na description e em When to Activate) | ECC | resilience.md § Circuit breaker | melhorado | a fonte prometia e não entregava: implementação com estados, half-open de uma tentativa, bibliotecas |
| 24 | Mapa de mensagens ao usuário e getUserMessage | ECC | SKILL.md § User-facing error messages | melhorado | + o que uma boa mensagem diz, request id, i18n |
| 25 | Checklist: catch trata/relança/loga | ECC | SKILL.md § Review checklist | mantido | texto já preciso |
| 26 | Checklist: envelope padrão `{error:{code,message}}` | ECC | § Review checklist | generalizado | "o formato único do projeto", envelope ou Problem Details |
| 27 | Checklist: sem stack trace para o usuário | ECC | § Review checklist | mantido | texto já preciso |
| 28 | Checklist: contexto completo logado no servidor | ECC | § Review checklist | melhorado | uma vez, com cadeia e request id |
| 29 | Checklist: classes estendem AppError com code | ECC | § Review checklist | melhorado | + ninguém ramifica por texto |
| 30 | Checklist: async propaga, sem fire-and-forget | ECC | § Review checklist | mantido | texto já preciso |
| 31 | Checklist: retry só em erro retentável | ECC | § Review checklist | melhorado | + 429, limite, uma camada |
| 32 | Checklist: React em ErrorBoundary | ECC | § Review checklist | melhorado | + por área e o que fica de fora |

## Melhorias
- Fluxo de 8 passos com critério de pronto (classificar falhas → tipos → throw × Result → wrap → handler na borda → resiliência → mensagens → testes).
- Conteúdo que a description prometia e faltava: circuit breaker completo, timeouts, fallbacks, bulkheads e roteiro para falhas em cascata.
- Seis bugs das fontes corrigidos (cause perdido, `fetch` sem checar status, `QueryRow` inválido, `err.Error()` ao cliente, `details` descartado, import faltando).
- Novo: exemplo bom × ruim, red flags com racionalizações, seção de verificação com buscas por catch vazio, ponte para `api-design` (formato de fio) e `i18n`.

## Decisões de fusão
- Fonte única; nada a fundir. O formato de erro na rede é da `api-design` (Problem Details); aqui o envelope do ECC continua válido e o checklist aceita qualquer um dos dois, desde que único no projeto.
- Exemplos por linguagem saíram do SKILL.md para `reference/` para manter o SKILL com o fluxo e as decisões.
