# Interview — question bank, elicitation and pre-discovery

Read this when gathering requirements (Phases 1–3) or when the feature spans several
domains. The phase gates in `SKILL.md` still decide when you may move on.

## PM-hat questions (user value, business goal)

| Area | Questions |
|---|---|
| Problem | What problem does this solve? Who experiences it? How often? |
| Users | Who are the target users? Their goals? Technical level? |
| Value | How do users benefit? Business value? ROI? |
| Scope | What's in scope? Explicitly out? MVP vs full version? |
| Success | How do we measure success? Key metrics? |
| Priority | Must-have, should-have or nice-to-have? |

Example — a "User Export" feature: Who needs to export and why? Which format (CSV,
JSON, Excel)? How much data — 100 rows or 1 million? Compliance (GDPR) or
convenience? How often? Deadline?

## Dev-hat questions (feasibility, edge cases)

| Area | Questions |
|---|---|
| Integration | Which systems does it touch — APIs, databases, services? |
| Security | Authentication required? Data sensitivity (PII, PCI)? |
| Performance | Expected load? Response-time target? Is async OK? |
| Edge cases | What happens when X fails? Empty states? Limits? |
| Data | What is stored? Retention period? Backups? |
| Dependencies | External services? Rate limits? Costs? |

Example — "User Export": Which fields? Any sensitive (passwords, tokens)? Max export
size — streaming or background job? Include soft-deleted records? What if the export
fails midway? How long are generated files kept? Progress indicator for large
exports?

## Structured vs open-ended

Offer **options** when the answer set is finite; ask **open-ended** when it is not.
With a structured-question tool (e.g. AskUserQuestion) use it; without one, write a
numbered list, mark the recommended option, and accept a free answer too. Never
print a wall of questions when choices could be offered.

| Question pattern | Example | Options style |
|---|---|---|
| Priority/ranking | "Must-have or nice-to-have?" | single: Must-have, Should-have, Nice-to-have |
| Format | "Which export format?" | multi: CSV, JSON, Excel, PDF |
| Scope | "MVP or full?" | single: MVP, Full, Phased |
| Yes/no with nuance | "Auth required?" | single: Public, Authenticated, Role-based |

Open-ended: "Describe the user journey in your own words", "What problem does this
solve?", "Walk me through the workflow".

Batch related choices into one round, e.g. for "User Export":
1. **Export scope** — own data only / team data / organization-wide (multi-select)
2. **Format** — CSV / JSON / Excel (.xlsx) / PDF (multi-select)
3. **Priority** — must-have (blocking) / should-have (important) / nice-to-have (future)

## Interview flow (feature-spec mode)

| Phase | Focus | Style |
|---|---|---|
| Pre-discovery (optional) | Technical context | Parallel exploration, below |
| 1 Discovery | Problem, users, value | Open-ended ("tell me about it in your own words"), then options: target users, usage frequency (daily/weekly/monthly/rarely), priority |
| 2 Details | Journey, scope, constraints | Options: MVP/Full/Phased, key capabilities (multi-select from what you discovered); then open-ended "walk me through the journey" |
| 3 Edge cases | Failures, limits, security | Options: error strategy (retry / fail fast / queue / notify), data limits; then "what happens when X fails?" |
| 4 Validation | Summary, gaps | Present the spec summary; options: captures it / needs changes / major gaps; per-requirement priority if needed |

This maps onto the five-phase process in `SKILL.md`: Discovery = Phase 1, Details =
Phase 2, Edge cases = Phase 3, Validation = Phase 4.

## Pre-discovery

Front-load technical facts so the interview spends the user's time on **decisions**,
not exploration.

**Use when:** the feature touches 3+ layers (auth, database, UI…); the codebase is
unfamiliar or underdocumented; you need facts before asking requirement questions;
stakeholder time is scarce.
**Skip when:** single-domain, well-scoped feature; you already know the code deeply;
requirements are purely business/UX.

Pattern:
1. List the domains the feature touches.
2. Investigate each in parallel — with subagents if the host has them (one per
   domain: architecture/existing patterns, framework/current implementation,
   security/risks), otherwise sequentially yourself, one domain at a time, writing a
   3–5 line finding per domain.
3. Collect the findings.
4. Start the interview with that context loaded.
5. Ask about decisions, trade-offs and requirements only.

Example — "user profile with avatar upload": (a) current user model, storage
patterns, image handling; (b) security concerns for file upload in this stack;
(c) how the project builds API endpoints and stores files. Then "Where should
avatars live?" comes with the existing pattern attached. Useful companions if
installed: the `codebase-onboarding` skill for (a)/(c), the `secure-code-review` skill
for (b).
