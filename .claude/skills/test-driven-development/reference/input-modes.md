# Input Modes, Pattern Discovery, Property Tests and Completion Evidence

Read when the input is a spec or task file, the project keeps a test plan, you work autonomously, you consider property-based tests, or the project wants coverage evidence on completion.

The core cycle is always RED → GREEN → REFACTOR. Only the entry point changes.

## Detect the mode

| Input | Mode |
|---|---|
| A spec file with Given/When/Then acceptance criteria (e.g. `*.spec.md`, `.feature`, a "Acceptance criteria" section) | A — from spec |
| A task file or tracker item (e.g. `*.code-task.md`, an issue, a plan task) with requirements | B — from task |
| A task whose tracker has an explicit "Test Plan" | B + the test-plan gate |
| A plain description in chat | C — from description |

### Mode A: from spec

1. **Locate and parse** the spec — extract every Given/When/Then triple. If the project ships a parser for its criteria, use it instead of parsing by hand.
2. **Generate one test stub per criterion**, with a body that fails until implemented, and the criterion in the doc comment:

   ```rust
   /// Spec: <spec-file> — Criterion #<N>
   /// Given <given text>
   /// When <when text>
   /// Then <then text>
   #[test]
   fn <spec_name>_criterion_<N>_<slug>() {
       todo!("Implement: <then text>");
   }
   ```

   Same idea elsewhere: `pytest.fail("Implement: <then>")`, `it.todo` / `test.fails` (Vitest/Jest), `t.Fatal("Implement: <then>")` (Go).
3. **Verify the stubs compile/collect but fail**: `cargo test --no-run -p <crate>` then `cargo test -p <crate>`; `pytest --collect-only` then `pytest`; `tsc --noEmit` then the runner.
4. Replace each stub with a real test (step 3 of the workflow), one at a time, and run the cycle. Every criterion ends with a passing test that traces back to it.

### Mode B: from task

1. **Read the task** and list its acceptance criteria or requirements.
2. **Discover patterns** (below).
3. **Design test scenarios**: normal operation, edge cases, error conditions.
4. Write the failing tests for the requirements **before any implementation** — but still drive them green one at a time.
5. Run the cycle.

**Test-plan gate.** If the tracker has a `Test Plan` section, it is the complete list of tests the task writes. A use case not on the plan gets no new test: verify it through typecheck/build and existing tests and say so in the summary. If a missing use case clearly deserves a test, say so — it goes on the plan first, never silently.

### Mode C: from description

1. **Clarify requirements** from the description (ask in chat, one question per message, when something is ambiguous).
2. **Discover patterns** (below).
3. Write the failing test for the described behavior, then run the cycle.

## Pattern discovery

Before writing tests, find and mirror the existing conventions. Examples (ripgrep; `git ls-files | grep` works too, and on Windows PowerShell `Get-ChildItem -Recurse -Filter`):

```bash
# Rust
rg --files -g "crates/*/tests/*.rs"
rg -n "#\[cfg\(test\)\]" crates/
# Python
rg --files -g "test_*.py" -g "*_test.py"
# JS/TS
rg --files -g "*.{test,spec}.{ts,tsx,js}"
# Go
rg --files -g "*_test.go"
```

Read 2–3 relevant test files near the target code. Mirror:

- Test module layout, naming, and assertion style.
- Fixture helpers and test utilities (temp-directory helpers, scenario builders, harnesses).
- How the project runs one test vs the whole suite (check the README, CONTRIBUTING, `package.json` scripts, `Makefile`, `pyproject.toml`, CI config).

Don't copy tests from another package without adapting them to the local patterns.

## Test location rules

- Behavior inside one module → the module's unit tests (e.g. inline `#[cfg(test)]` in Rust, sibling `*_test.go`, `tests/unit/`).
- Behavior spanning several modules → an integration test in the package's integration folder (e.g. `crates/<crate>/tests/`, `tests/integration/`).
- CLI behavior → the CLI's own test folder, invoking the binary with controlled inputs and asserting output and exit code.
- Always follow the existing pattern in the target package over these defaults.

## Property-based tests

Use a property-based testing tool (Rust `proptest`, Python `hypothesis`, JS `fast-check`, Go `testing/quick` or `rapid`) only when **all** hold:

- The function is pure (no I/O, no time, no globals).
- Output is deterministic for a given input.
- The input space or its edge cases are non-trivial.

```rust
proptest! {
    #[test]
    fn round_trip(input in "[a-z0-9]{0,32}") {
        let encoded = encode(input.as_str());
        let decoded = decode(&encoded).expect("should decode");
        prop_assert_eq!(decoded, input);
    }
}
```

Good properties: round trip (decode∘encode = id), invariants (sorted output is a permutation and ordered), idempotence, equivalence with a simple reference implementation. Keep at least one literal example test next to the property — it documents the behavior and fails readably.

Don't introduce the library as a new dependency without strong justification; a simple example test usually suffices.

## Coverage and completion evidence

Some workflows require evidence with the completion signal (a loop's "done" event, a PR template, a tracker). Include the checks and coverage in one line, for example:

```text
tests: pass, lint: pass, typecheck: pass, audit: pass, coverage: pass (82%)
```

If the project uses an orchestrator that consumes such events, emit them its way (for example, the ralph-orchestrator `ralph emit "build.done" "<summary>"` command; see the `ralph-loop` skill, if installed).

Run coverage when feasible: `cargo tarpaulin --out Html --output-dir coverage --skip-clean` (Rust), `pytest --cov` (Python), `npx vitest run --coverage` / `jest --coverage` (JS), `go test -cover ./...` (Go). **If coverage cannot be run, state why and include targeted test evidence instead** (the red output and the green run of the relevant tests). Never emit a completion signal without evidence.

## Autonomous runs

When no user is there to confirm (a loop iteration, a scheduled agent, a subagent on a mission):

- The mission's objective and its acceptance criteria (or the clarifying Q&A recorded with it) are the source of the use case and the boundary.
- If the mission needs a boundary the plan never named, take the **narrowest public interface** that exposes the behavior and name it in the mission summary so the review stage can challenge it.
- The red/green evidence and the verification limits go in that summary.
- Run focused tests during the work and the full suite once at the end.

## Anti-patterns specific to these modes

- Writing the implementation before tests, even "just the skeleton".
- Generating tests (or stubs) that pass without the implementation.
- One giant test for a whole spec instead of one per criterion.
- Copying tests from other packages without adapting to local patterns.
- Adding a property-based library when a simple example test suffices.
- Emitting completion events without coverage or targeted evidence.
