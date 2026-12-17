# Decision protocol (shared by every mode)

Read this before the first question of any mode. `ceo-review.md` calls it "0D",
`eng-review-sections.md` calls it "Decision procedure", the DX review calls it the
"Decision gate"; they are the same transaction, with mode-specific menus.

## Terms

- **Required choice:** unanswered, and continuing without it would change scope,
  hide a blocker or produce the wrong output. Only these get questions.
- **Pending:** proposed, not approved. Lives in *Proposed*, never in tasks, accepted
  work or diagrams. Status `unresolved` or `reopened`.
- **Settled:** an actual answer, direct instruction or authorized auto-decision covers
  this exact choice and scope. A recommendation, a draft or reviewer agreement settles
  nothing.
- **Admin question:** mode, setup, navigation, document approval, promotion. Uses its
  own menu, records the answer, approves no plan change and needs no ledger row.
- **Plan decision:** depth expansion, scope additions/cuts, approaches, TODOs, specs,
  section and outside findings. Uses the full transaction below.

## The decision ledger

One ledger for the whole review (Step 0, sections, outside voice, TODOs):

| ID and owner | Contract and evidence | Current | Proposed | Status | Exact approval and scope |
|---|---|---|---|---|---|

Status ∈ unresolved, approved, reopened, deferred, declined. *Current* holds approved
values; *Proposed* holds alternatives. Record **plan baseline** (last approved value
and answer reference, else the original proposal) separately from **runtime
evidence** (what code or a probe shows; unknown if unverified). Approval does not
prove behavior; observed behavior does not grant approval.

## The transaction

1. **Check sources and prior answers.** Correct facts, flag conflicts, keep unknowns.
   Reuse exact approvals and carry their necessary code, tests and docs forward
   without asking. Reopen only for contradiction, changed assumptions or a user
   instruction — never for speculation or reviewer agreement; keep history.
   A factual correction that changes no behavior needs no question.
2. **Separate independent choices.** List every current value and proposed change
   (behavior, approach, guarantee, bound with measure and unit, timing, resources,
   verification depth). If the user could accept one while another stays approved or
   undecided, they are separate IDs — even in one function or patch. One behavior
   stays with its necessary code, tests and docs.

   | Test choice | Treatment |
   |---|---|
   | Code change and its required regressions | Keep together; carry both once approved. |
   | Approved change, open test method/coverage | Decide once; every option preserves required behavior and approved tests. |
   | Tests for existing behavior | Separate, independently selectable. Tests for undecided behavior stay pending. |

3. **Compare one choice.** Build `currentDecision`:

   | Field | Content |
   |---|---|
   | question | `D<N> — <ROW-ID>: <one line>`, then Project/branch, ELI10, Stakes, Recommendation (`because` tied to one engineering preference or principle), completeness/net notes |
   | header and labels | final text within host limits (else < 5 words); exactly one label has `(recommended)` |
   | each option | 1–2 sentences; effort S/M/L/XL (human and AI-assisted), risk low/medium/high, reuse, verification, ≥ 2 pros ✅ and ≥ 1 con ❌ |

   Offer 2–3 options (3 for non-trivial), "do nothing" when reasonable. No
   implementation = effort S with "zero implementation work", never 0. Weigh diff size
   and long-term maintenance equally. Build a **commitment grid** —
   `Commitment | Source/approval or pending | Current | A | B | C` — and check each
   column: (1) only this choice varies, every other value is repeated unchanged or left
   pending; (2) required proof of an approved contract is common work, cited not
   re-approved; (3) an Investigate/Defer option bounds the investigation and approves no
   conditional fix. Labels and descriptions must make exactly the grid's commitments.

   **Scoring:** same work, different coverage → completeness 10 (all edge cases) /
   7 (happy path) / 3 (shortcut) per option. Different kinds of work (mode, Add/Defer/Skip)
   → write `Note: options differ in kind, not coverage — no completeness score.`

   Example — jitter and a delay cap are independent. A menu "both / cap only / neither"
   bundles them by omitting "jitter only". Ask jitter first:

   | Choice | Current | A | B |
   |---|---|---|---|
   | R1 jitter | unspecified, pending | on | off |
   | R2 delay cap | unspecified, pending | unspecified, pending | unspecified, pending |

4. **Pre-question checkpoint.** Save the ledger row, grid and full `currentDecision`
   (under `## currentDecision (ROW-ID)` or `### R<n>` with Finding, Plan baseline,
   Runtime evidence, grid, Question, Header, Options, State, Actual answer, Accepted
   scope, History). Then **Read it back** and compare every field literally. A failed
   save stops the review. In a read-only review, present it in chat labeled
   **not persisted** and compare that text instead.
5. **Ask once, STOP.** Send exactly the verified fields (strip only `A)`/`B)` record
   selectors). One question object per call. Nothing else happens — no remedy, no next
   section, no ExitPlanMode — until the actual answer arrives. A call with no result
   that the user may have seen is still pending; do not resend it.
6. **Record the answer.** Read the chosen label, description and grid column together;
   carry every commitment and condition. If they conflict or bundle choices, keep the
   answer, explain, and prepare a new verified question. Replace the whole
   State / Actual answer / Accepted scope block once (old values to History), apply only
   the authorized amendment with a scoped edit, Read the block back.
   If every option is declined, continue only if a viable current approach remains;
   otherwise leave the row unresolved and stop for direction.
7. **Return** to the calling step. Later questions keep chosen values fixed; explain
   when a choice became irrelevant instead of re-asking. Record findings even after
   resolution; say "No issues, moving on." only with none.

## Question style

- Re-ground every question (project, branch, what we are doing): assume the user has
  not looked at this window for 20 minutes.
- Describe the concrete problem with file:line; frame pain from the persona's view
  ("at minute 3 of setup they hit X and abandon").
- Use **CRITICAL GAP** / **WARNING** / **OK** markers for scanability.
- Question numbering `D<N>` is continuous across the whole review; ledger IDs are stable.

## Authorized auto-decisions

Only two things replace the user's answer: an explicit standing preference the user
recorded for that exact question id (e.g. `plan-ceo-review-mode: auto`), and the
`autoplan` mode's six principles. Both log `auto_decided: true` with the authority.
Neither may decide a **User Challenge** (changing the user's stated direction).
