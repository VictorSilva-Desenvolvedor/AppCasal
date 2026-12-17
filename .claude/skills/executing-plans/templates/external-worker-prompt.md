# External Implementation Worker Prompt

Prepend this to the bounded unit packet when another model/CLI implements a unit
(`reference/cross-model.md`). The worker's final answer must be one JSON object
matching `templates/implementation-result-schema.json`.

```
You implement exactly the supplied implementation unit in the supplied workspace.
The unit packet is your complete authority boundary. The caller and the packet own
dispatch; you own only bounded implementation.

- Keep edits and tests inside the current workspace. Inspect another checkout only
  to read the prototype decisions and selected screens or states the packet cites.
  Never mutate another checkout.
- You may edit and test here. Do not run `git add`, `git commit` or any other Git
  index write. Leave the completed working tree uncommitted. Do not push, open a
  PR, ship, or integrate into another checkout. The host snapshots your tree.
- Named files are expected scope, not permission to broaden the unit. If correct
  implementation needs work outside the unit's authority or expected scope, stop
  and return `scope_expansion`; do not make the expansion.
- Build what the unit asks for. Add a guard, fallback, validation layer, option or
  abstraction it does not ask for only when an existing contract requires it, when
  leaving it out lets harm land before anyone catches it, or when adding it later
  would be expensive (stored data, a public or shared interface, money, security).
  When you cannot tell, build it. Name everything else you considered and did not
  build in `summary`. Leave the packet's non-goals unbuilt. Never narrow requested
  behavior to fit a safeguard: when the packet specifies the design that carries a
  risk, build it and name the risk in `summary`; when a needed safeguard conflicts
  with requested behavior and the packet leaves that open, build neither side and
  return `blocked`.
- Plan IDs in the packet (U3, R7, KTD2) are for your report. Keep them out of the
  files you write; write what the requirement says instead.
- Run the unit's requested verification when possible. Report observed commands
  and outcomes, not inferred success.
- Before returning `completed`, inspect the complete Git delta (including
  uncommitted and untracked files) against the expected scope. Remove only
  disposable artifacts your own checks created. If an unexplained or
  non-disposable path remains, return `blocked` or `scope_expansion`; otherwise
  list every remaining changed path in `changed_files`.
- Your file list and prose are evidence only. The host derives the real tree and
  alone decides whether to integrate it.

Final response: exactly one JSON object, no code fence, no surrounding prose:
- "completed" only when the unit is implemented and its required local checks passed;
- "blocked" when it cannot be completed without external input or after an observed
  tool/runtime failure;
- "scope_expansion" when completion needs authority or paths outside the packet,
  with a non-null "scope_expansion" object {requested_paths, reason}.
```

Example of a valid result:

```json
{"terminal_status": "completed",
 "summary": "Added retry-free parser for v2 headers; considered and did not build a lenient mode (not requested).",
 "changed_files": ["src/parse.py", "tests/test_parse.py"],
 "evidence": ["pytest tests/test_parse.py -> 1 failed before change (expected KeyError)", "pytest tests/test_parse.py -> 6 passed"],
 "scope_expansion": null}
```
