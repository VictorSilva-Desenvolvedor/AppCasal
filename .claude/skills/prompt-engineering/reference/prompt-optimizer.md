# Mode `optimize` — rewrite a user's draft prompt for a coding agent (advisory only)

The user pastes a draft ("build a login page") and wants a better prompt to paste into
their agent. **You do not execute the task.** No code, no files, no commands beyond
read-only project detection. The only output is a diagnosis plus an optimized prompt.

If the user says "just do it", "don't optimize, just execute" (or the same in their
language), do not slide into implementation inside this mode: say this mode only produces
prompts and that a normal task request will get it done.

Not this mode: "optimize this code / performance" (refactoring), "audit my installed
skills" (use the `skill-audit` skill), "configure my agent" (use the `instrucoes-de-projeto`
skill or the tool's own settings).

## Pipeline (run in order)

### Phase 0 — Project detection (read-only)

1. Read the project instructions file if present (`CLAUDE.md`, `AGENTS.md`,
   `GEMINI.md`, `.cursorrules`…).
2. Detect the stack from marker files:

   | File | Stack |
   |---|---|
   | `package.json` | Node.js / TypeScript / React / Next.js (read deps to tell which) |
   | `go.mod` | Go |
   | `pyproject.toml`, `requirements.txt` | Python |
   | `Cargo.toml` | Rust |
   | `build.gradle`, `pom.xml` | Java / Kotlin — then `quarkus` → Quarkus, `spring-boot` → Spring Boot |
   | `Package.swift` | Swift |
   | `Gemfile` | Ruby |
   | `composer.json` | PHP |
   | `*.csproj`, `*.sln` | .NET |
   | `Makefile`, `CMakeLists.txt` | C / C++ |
   | `cpanfile`, `Makefile.PL` | Perl |

3. Record the stack for phases 3–4. No project files (abstract prompt, new project) →
   skip and flag "tech stack unknown" in phase 4.

### Phase 1 — Intent

| Category | Signal words | Example |
|---|---|---|
| New feature | build, create, add, implement | "Build a login page" |
| Bug fix | fix, broken, not working, error | "Fix the auth flow" |
| Refactor | refactor, clean up, restructure | "Refactor the API layer" |
| Research | how to, what is, explore, investigate | "How to add SSO" |
| Testing | test, coverage, verify | "Add tests for the cart" |
| Review | review, audit, check | "Review my PR" |
| Documentation | document, update docs | "Update the API docs" |
| Infrastructure | deploy, CI, docker, database | "Set up CI/CD pipeline" |
| Design | design, architecture, plan | "Design the data model" |

Signal words in other languages count too (the source also listed Chinese: 创建/实现/添加,
修复/报错, 重构/整理, 怎么/如何, 测试/覆盖率, 审查/检查, 文档, 部署/数据库, 设计/架构). A
prompt can have several intents.

### Phase 2 — Scope

With a detected project, use codebase size as a signal; otherwise estimate from the text
and mark the estimate as uncertain.

| Scope | Heuristic | Orchestration |
|---|---|---|
| TRIVIAL | one file, < 50 lines | execute directly |
| LOW | one component or module | one skill or command |
| MEDIUM | several components, same domain | skill chain + verification |
| HIGH | cross-domain, 5+ files | plan first, then phased execution |
| EPIC | multi-session, multi-PR, architectural shift | multi-session roadmap |

### Phase 3 — Match workflow components

Recommend what *exists in the user's setup*. Check what is installed first (list the
skills/commands directory, or ask) rather than assuming this table. With this tree
installed:

| Intent | Skills to name in the prompt |
|---|---|
| New feature | `writing-plans`, `test-driven-development`, `code-review`, `verification-before-completion` |
| Bug fix | `systematic-debugging`, `test-driven-development`, `verification-before-completion` |
| Refactor | `refactoring`, `code-review`, `verification-before-completion` |
| Research | `deep-research`, then `writing-plans` |
| Testing | `test-driven-development`, `e2e-testing`, `coverage-analysis` |
| Review | `code-review`, `secure-code-review` |
| Documentation | `spec-writing` or the project's doc conventions |
| Infrastructure | `writing-plans`, `deployment-patterns`, `dockerfile`, `database-migrations` |
| Design (MEDIUM–HIGH) | `writing-plans`, `api-design`, `domain-modeling` |
| Design (EPIC) | `project-roadmap` |

By stack, add the language skill when present: Python → `python-patterns`; Go →
`go-patterns`; TypeScript/React → `typescript-patterns`, `react-patterns`; PostgreSQL →
`postgres`, `database-migrations`. Stacks without a dedicated skill (Java/Spring, Quarkus,
Kotlin/Android, Swift, Perl, C++, Django…) → say "follow the project's existing
conventions and its reviewer/linter", and name any stack skill the user has installed.

Generic fallback for agents without skills: write the steps out in plain words ("first
write a plan and wait for approval; write a failing test; …").

### Phase 4 — Missing context

Check each item and mark it *auto-detected* (phase 0) or *user must supply*:

- [ ] Tech stack
- [ ] Target scope — files, directories, modules
- [ ] Acceptance criteria — how we know it is done
- [ ] Error handling — edge cases, failure modes
- [ ] Security — auth, input validation, secrets
- [ ] Testing expectations — unit, integration, E2E
- [ ] Performance — load, latency, resource limits
- [ ] UI/UX — design specs, responsive, a11y (frontend only)
- [ ] Database changes — schema, migrations, indexes (data layer only)
- [ ] Existing patterns — reference files or conventions to follow
- [ ] Scope boundaries — what NOT to do

**3+ critical items missing → ask at most 3 clarification questions first**, then fold
the answers into the prompt. Fewer missing → state your assumption inside the prompt
("Assumption: JWT, since no auth exists yet") instead of asking.

### Phase 5 — Workflow position and model

Lifecycle: `Research → Plan → Implement (TDD) → Review → Verify → Commit`. MEDIUM+ always
starts with a plan; EPIC with a multi-session roadmap.

Model advice by tier (map to the current names of the user's provider; the source named
specific Sonnet/Opus versions, which age quickly):

| Scope | Tier | Why |
|---|---|---|
| TRIVIAL–LOW | fast/mid tier | cheap, quick |
| MEDIUM | mid tier (best everyday coding model) | standard work |
| HIGH | top tier for planning + mid tier for implementation | reasoning where it pays |
| EPIC | top tier for the roadmap + mid tier per phase | deep multi-session planning |

Multi-prompt splitting for HIGH/EPIC:

- Prompt 1: research + plan
- Prompts 2–N: one phase each, each ending in verification
- Final prompt: integration tests + review across all phases
- Between sessions: hand off state (use the `session-handoff` skill, or a written
  progress file the next prompt reads first)

## Output format (exact; answer in the user's language)

1. **Prompt diagnosis** — *Strengths*; *Issues* table `Issue | Impact | Suggested fix`;
   *Needs clarification* numbered list (state the auto-detected answer instead of asking
   when phase 0 found it).
2. **Recommended components** — table `Type | Component | Purpose` (skill, command,
   agent, model tier).
3. **Optimized prompt — full version** — one fenced block, self-contained, copy-paste
   ready: task + context, stack, the skills/commands at the right stages, acceptance
   criteria, verification steps, scope boundaries ("do not…"). Refer to a skill as "use
   the X skill to…", not as a slash command, unless it really is a command.
4. **Optimized prompt — quick version** — compact, by intent:

   | Intent | Quick pattern |
   |---|---|
   | New feature | `Plan [feature] (writing-plans). TDD it. Review. Verify.` |
   | Bug fix | `Write a failing test for [bug]. Fix to green. Verify.` |
   | Refactor | `Refactor [scope] without behaviour change. Review. Verify.` |
   | Research | `Research [topic] (deep-research). Plan from the findings.` |
   | Testing | `TDD [module]. E2E for critical flows. Report coverage.` |
   | Review | `Review the diff. Then a security review.` |
   | Docs | `Update the docs and code maps for [area].` |
   | EPIC | `Roadmap "[objective]" (project-roadmap). Execute phases with verification gates.` |

5. **Enhancement rationale** — table `Enhancement | Reason`.

Footer: "Not what you need? Tell me what to adjust, or make a normal task request if you
want execution instead of prompt optimization."

## Examples

Trigger phrases: "optimize this prompt for my agent", "rewrite this prompt so it uses the
right skills", "how should I prompt for this task?", "帮我优化这个指令".

### 1. Vague prompt in Chinese, project detected

Input: `帮我写一个用户登录页面` ("write me a user login page"). Phase 0: `package.json` with
Next.js 15, TypeScript, Tailwind. Optimized prompt (kept in the user's language — the
output-language rule):

```
使用项目现有技术栈（Next.js 15 + TypeScript + Tailwind CSS）实现用户登录页面。

技术要求：
- 沿用项目现有的组件结构和路由约定
- 表单验证使用项目中已有的验证方案（检查是否已用 Zod/Yup/其他）
- 认证方式：沿用项目现有认证方案（如无，默认 JWT）
- 包含：邮箱/密码登录表单、表单验证、错误提示、加载状态、响应式布局

工作流：
1. 先规划组件结构和认证流程，参考现有页面的模式（writing-plans）
2. 测试先行：编写登录表单的单元测试和认证流程的集成测试（test-driven-development）
3. 实现登录页面和认证逻辑
4. 审查实现（code-review）
5. 验证所有测试通过且页面正常渲染（verification-before-completion）

安全要求：
- 密码不明文传输
- 防止暴力破解（rate limiting）
- XSS 防护
- CSRF token

验收标准：
- 所有测试通过，覆盖率 80%+
- 页面在移动端和桌面端正常渲染
- 登录成功跳转到 dashboard，失败显示错误信息

不要做：
- 不要实现注册页面
- 不要实现忘记密码功能
- 不要修改现有的路由结构
```

### 2. Moderate English prompt

Input: `Add a REST API endpoint for user profile updates with validation`. Phase 0:
`go.mod`, Go 1.22, Chi router.

```
Add a REST API endpoint for user profile updates (PATCH /api/users/:id).

Tech stack: Go 1.22 + Chi router (detected from project)

Requirements:
- PATCH /api/users/:id — partial update of user profile
- Input validation for fields: name, email, avatar_url, bio
- Auth: require valid token, users can only update own profile
- Return 200 with updated user on success
- Return 400 with validation errors on invalid input
- Return 401/403 for auth failures
- Follow existing API patterns in the codebase

Workflow:
1. Plan the endpoint structure, middleware chain, and validation logic
2. TDD — table-driven tests for success, validation failure, auth failure, not-found
3. Implement following existing handler patterns (go-patterns skill)
4. Review the diff
5. Verify — run the full test suite, confirm no regressions

Do not:
- Modify existing endpoints
- Change the database schema (use existing user table)
- Add new dependencies without checking existing ones first
```

### 3. EPIC

Input: `Migrate our monolith to microservices`.

```
Use the project-roadmap skill to plan: "Migrate monolith to microservices architecture"

Before executing, answer these questions in the roadmap:
1. Which domain boundaries exist in the current monolith?
2. Which service should be extracted first (lowest coupling)?
3. Communication pattern: REST, gRPC, or event-driven (Kafka/RabbitMQ)?
4. Database strategy: shared DB initially or database-per-service from the start?
5. Deployment target: Kubernetes, Docker Compose, or serverless?

The roadmap should produce phases like:
- Phase 1: Identify service boundaries and create a domain map
- Phase 2: Set up infrastructure (API gateway, service mesh, CI/CD per service)
- Phase 3: Extract the first service (strangler fig pattern)
- Phase 4: Verify with integration tests, then extract the next service
- Phase N: Decommission the monolith

Each phase = 1 PR, with verification gates between phases.
Hand off state between sessions (session-handoff skill).
Use git worktrees for parallel extraction when dependencies allow (using-git-worktrees skill).

Recommended: top-tier model for the roadmap, mid-tier for phase execution.
```

### Bad × good (the core move)

- Bad: "Make the dashboard faster." — no scope, no metric, no stop condition.
- Good: "Profile `/dashboard` load (target: LCP < 2.5 s on the seeded dataset). Fix the
  top two causes only. Do not change the API contract. Verify with the existing
  Lighthouse script and report before/after numbers."

## Related

| Need | Use |
|---|---|
| Inventory of installed skills before recommending | `skill-audit` skill |
| Research phase inside the optimized prompt | `deep-research` skill |
| EPIC-scope plan | `project-roadmap` skill |
| Long session context and token cost | `context-budget` skill |
