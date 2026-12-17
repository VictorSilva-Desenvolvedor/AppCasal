# Spec templates

Read this when drafting (Phase 4). Pick by content: **Standard issue** (bug, feature
and refactor framings adapt inside it), **Epic** (add-on), **Audit/Cleanup**
(`--audit`, add-on), **Feature spec** (EARS document), **PRD** (`--prd`). Drop
sections that don't apply (Rule 6) — never drop Acceptance Criteria or Out of Scope.

## Standard issue

```markdown
## Context
[2–3 sentences: what exists today, why it's insufficient, why now — from the
stakeholder's perspective: who is affected and why they care.]

## Current State
[Verified behaviour. Audit table if one member of a family is affected. File paths and
line numbers. Verification date if the state can drift.]

## Proposed Change
[What changes. Architecture diagram if it helps.]

### Implementation Details
[Specific files, schemas, API shapes, patterns to follow. Zero design decisions left
for the implementer.]

## Acceptance Criteria
1. [Specific, pass/fail, no subjective language]
2. [...]
3. Each test in the Testing Plan states its card: `protects=<observable>;
   fails_when=<wrong result it rejects>; no_claim=<what green does not prove>`
4. No degradation of existing functionality

## Testing Plan
| Layer | What | Count |
|---|---|---|
| Unit | [methods/logic] | +N |
| Integration | [flows] | +N |
| E2E | [user journeys] | +N |

## Rules for the implementing agent
1. Acceptance criteria are the `protects / fails_when / no_claim` profile of each test.
   Never "make the tests pass".
2. Real code and real tests land in the same change; a placeholder, stub assertion or
   test deferred to a follow-up is not done.
3. Any change to a test, validator, CI step, timeout, tolerance, threshold, snapshot or
   suppression pragma is reported on its own line, with its justification, before any
   other result.
4. A reported command names the command and its observed result (exit status, counts,
   the failing line); a command you did not run is not reported, and stderr is never
   silenced in a command you cite.
5. Your report is a claim until the reviewer re-executes it: say what you verified,
   what you reused and what you could not check.

## Rollback Plan
[How to undo if it goes wrong]

## Effort Estimate
[Per component]

## Files Reference
| File | Change |
|---|---|
| `path/to/file:line` | What changes here |

## Out of Scope
- [Looks related but is NOT part of this issue]

## Related
- #NNN — [related issue/PR]
```

Bug framing: Context → Current (observed) vs Expected behaviour, steps to reproduce,
Root cause (quality standard 12). Refactor framing: add "What's working well (do not
touch)".

## Epic (add to the standard template)

```markdown
## Child Issues
| # | Title | Priority | Effort | Status | Dependencies |
|---|---|---|---|---|---|

## Dependency Graph
[ASCII diagram]

## Sequencing Rationale
[Why this order — what breaks if reordered]

## Definition of Done
1. [Numbered, specific, measurable verification checkpoints]
```

## Audit / Cleanup (`--audit`, add to the standard template)

```markdown
## Full Inventory
[Every instance — paths, line numbers, snippets. Exact count, never "about N".
Table format.]

## What's Working Well (Do Not Touch)
[Things that look like targets but must NOT change]

## Execution Plan
[Phases ordered by risk/dependency, with the ordering rationale]
```

## Feature spec (EARS document)

Save as `specs/<feature_name>.spec.md` (or the project's spec folder if it has one).

```markdown
# Feature: [Name]

## Overview
[2–3 sentences: the feature and its value to users]

## Functional Requirements
### FR-001: [Name]
While <precondition>, when <trigger>, the system shall <response>.
### FR-002: [Name]
...

## Non-Functional Requirements
### Performance
- Response time: < 200 ms p95
- Throughput: 1000 requests/minute
- Data volume: up to 1M records
### Security
- Authentication: JWT required
- Authorization: role-based (admin, user)
- Data protection: PII encrypted at rest
### Scalability
- Concurrent users: 10,000
- Peak load: auto-scale to 3×
- Data retention: 90 days

## Acceptance Criteria
### AC-001: [Scenario]
Given [context]
When [action]
Then [expected result]

## Error Handling
| Error condition | HTTP code | User message |
|---|---|---|
| Invalid input | 400 | "Please check your input" |
| Unauthorized | 401 | "Please log in to continue" |
| Forbidden | 403 | "You don't have permission" |
| Not found | 404 | "Resource not found" |
| Conflict | 409 | "This already exists" |

## Implementation TODO
### Backend
- [ ] Database migration for X
- [ ] X service with Y method
- [ ] API endpoint POST /api/x
- [ ] Input validation schema
- [ ] Authorization check
### Frontend
- [ ] X component
- [ ] Form with validation
- [ ] API integration
- [ ] Loading/error states
- [ ] Success feedback
### Testing
- [ ] Unit tests for X service
- [ ] Integration tests for the endpoint
- [ ] E2E test for the full user flow

## Out of Scope
- [Capability explicitly not included]
- [Future enhancement to consider later]

## Open Questions
- [ ] [Needs stakeholder input]
- [ ] [Technical decision pending]
```

The numbers in Non-Functional are placeholders to replace with the agreed targets —
never ship them unconfirmed.

| Section | Purpose | Required |
|---|---|---|
| Overview | Quick understanding | Yes |
| Functional requirements | What it does | Yes |
| Non-functional requirements | How well | Yes |
| Acceptance criteria | How to verify | Yes |
| Error handling | Failure cases | Yes |
| Implementation TODO | Action items | Yes |
| Out of scope | Prevent creep | Recommended |
| Open questions | Track decisions | As needed |

## PRD (`--prd` — synthesise, don't interview)

The conversation already holds the decisions: **do not interview**, synthesise what
you know. Process:

1. Explore the repo to understand its current state, if you haven't already.
2. Sketch the major modules to build or modify. Actively look for **deep modules** —
   a lot of functionality behind a simple, testable interface that rarely changes (as
   opposed to shallow modules whose interface is as complex as their body).
3. Confirm with the user that the modules match their expectations, and **which
   modules they want tests for**. (This is the only interaction; it replaces the
   hard gate's interview, not the draft confirmation.)
4. Write the PRD below and file it as an issue (the gate-and-file steps still apply).

```markdown
## Problem Statement
[The user's problem, from the user's perspective.]

## Solution
[The solution, from the user's perspective.]

## User Stories
[A LONG, numbered list covering every aspect of the feature:]
1. As an <actor>, I want a <feature>, so that <benefit>
   e.g. As a mobile bank customer, I want to see the balance on my accounts, so that
   I can make better-informed decisions about my spending.

## Implementation Decisions
- Modules built/modified and the interfaces that change
- Technical clarifications from the developer
- Architectural decisions, schema changes, API contracts, specific interactions
(No file paths or code snippets — they go stale quickly.)

## Testing Decisions
- What makes a good test here (external behaviour only, not implementation details)
- Which modules are tested
- Prior art (similar tests already in the codebase)

## Out of Scope

## Further Notes
```

Done when: every user story maps to at least one implementation decision, and every
tested module has prior art or an explicit "no prior art".
