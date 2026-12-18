# Click-path audit: trace every touchpoint to its final state

Read this when a button "does nothing", users report broken UI that debugging could not find, or after changing a shared state store (Zustand, Redux, Pinia, Vuex, React context, signals, MobX…). It finds bugs that static code reading misses: state side effects, races between sequential calls, and handlers that silently undo each other.

## The problem it solves

Ordinary debugging checks: does the function exist (wiring), does it crash (runtime errors), does it return the right type (data flow). It does **not** check:

- Does the final UI state match what the button label promises?
- Does function B silently undo what function A just did?
- Does shared state have side effects that cancel the intended action?

Real example: a "New Email" button called `setComposeMode(true)` then `selectThread(null)`. Both worked alone. But `selectThread` reset `composeMode: false` as a side effect. The button did nothing. A systematic debugging pass had found 54 other bugs and missed this one.

## The loop, for every interactive touchpoint in scope

```
1. IDENTIFY the handler (onClick, onSubmit, onChange, onKeyDown, form action, route action…)
2. TRACE every function call in the handler, IN ORDER (follow into helpers and store actions)
3. For EACH call:
   a. What state does it READ?
   b. What state does it WRITE?
   c. Does it have SIDE EFFECTS on shared state (stores, context, URL, cache, localStorage)?
   d. Does it reset/clear any state as a side effect?
4. CHECK: does any later call UNDO a state change from an earlier call?
5. CHECK: is the FINAL state what the user expects from the button label?
6. CHECK: are there races (async calls that can resolve in the wrong order)?
```

## Step 1: map the state stores (do this first)

Before auditing any touchpoint, build a side-effect map of every store action in scope:

```
For each store / context in scope:
  For each action/setter:
    - What fields does it set?
    - Does it RESET other fields as a side effect?
    - Document: actionName → {sets: [...], resets: [...]}
```

This map is the critical reference: the "New Email" bug was invisible without knowing that `selectThread` resets `composeMode`.

Output format:

```
STORE: emailStore
  setComposeMode(bool) → sets: {composeMode}
  selectThread(thread|null) → sets: {selectedThread, selectedThreadId, messages, drafts, selectedDraft, summary} RESETS: {composeMode: false, composeData: null, redraftOpen: false}
  setDraftGenerating(bool) → sets: {draftGenerating}
  ...

DANGEROUS RESETS (actions that clear state they don't own):
  selectThread → resets composeMode (owned by setComposeMode)
  reset → resets everything
```

Quick way to build it: search for each store's setter calls (`set(`, `setState(`, `dispatch(`, reducers' `case`) and list every field written per action; any field written that is not in the action's name or argument is a candidate reset.

Done when: every action in scope has a `sets` and `resets` line and the dangerous resets are listed.

## Step 2: audit each touchpoint

For each button, toggle, link with a handler, form submit and keyboard shortcut in the target area:

```
TOUCHPOINT: [Button label] in [Component:line]
  HANDLER: onClick → {
    call 1: functionA() → sets {X: true}
    call 2: functionB() → sets {Y: null} RESETS {X: false}  ← CONFLICT
  }
  EXPECTED: User sees [what the button label promises]
  ACTUAL: X is false because functionB reset it
  VERDICT: BUG — [description]
```

Check each of these bug patterns:

**Pattern 1: Sequential undo**
```
handler() {
  setState_A(true)     // sets X = true
  setState_B(null)     // side effect: resets X = false
}
// Result: X is false. The first call was pointless.
```

**Pattern 2: Async race**
```
handler() {
  fetchA().then(() => setState({ loading: false }))
  fetchB().then(() => setState({ loading: true }))
}
// Result: final loading state depends on which resolves first
```

**Pattern 3: Stale closure**
```
const [count, setCount] = useState(0)
const handler = useCallback(() => {
  setCount(count + 1)  // captures stale count
  setCount(count + 1)  // same stale count — increments by 1, not 2
}, [count])
// Fix: functional update setCount(c => c + 1)
```

**Pattern 4: Missing state transition**
```
// Button says "Save" but the handler only validates, never saves
// Button says "Delete" but the handler sets a flag without calling the API
// Button says "Send" but the API endpoint was removed or is broken
```

**Pattern 5: Conditional dead path**
```
handler() {
  if (someState) {        // someState is ALWAYS false at this point
    doTheActualThing()    // never reached
  }
}
```

**Pattern 6: Effect interference** (React `useEffect`, Vue `watch`, Svelte `$:`, Angular `effect`)
```
// The button sets stateX = true
// An effect watches stateX and resets it to false
// The user sees nothing happen
```

Done when: every touchpoint in scope has a TOUCHPOINT block with a verdict (OK or BUG).

## Step 3: report each bug

```
CLICK-PATH-NNN: [severity: CRITICAL/HIGH/MEDIUM/LOW]
  Touchpoint: [Button label] in [file:line]
  Pattern: [Sequential Undo / Async Race / Stale Closure / Missing Transition / Dead Path / Effect Interference]
  Handler: [function name or inline]
  Trace:
    1. [call] → sets {field: value}
    2. [call] → RESETS {field: value}  ← CONFLICT
  Expected: [what the user expects]
  Actual: [what actually happens]
  Fix: [specific fix]
```

Severity guide: CRITICAL = core action of the page does nothing or does the wrong thing with data; HIGH = an action fails in a common path; MEDIUM = intermittent (races) or secondary action; LOW = cosmetic state inconsistency.

Every bug found gets a failing test first (the `test-driven-development` skill), then the fix.

## Scope control

The audit is expensive. Scope it:

- **Full app audit**: at launch or after a major refactor. Split by page; with subagents, one per page area.
- **Single page audit**: after building a new page or after a user reports a broken button.
- **Store-focused audit**: after modifying a store action, audit every consumer of the changed actions.

Recommended split for a full app (example layout; rename the areas to your app's pages):

```
Agent 1: Map ALL state stores (Step 1): shared context for every other agent
Agent 2: Dashboard pages
Agent 3: Chat / messaging
Agent 4: Email or inbox views
Agent 5: Projects and wizards
Agent 6: CRM sub-tabs
Agent 7: Profile, settings, notifications
Agent 8: Admin / management pages
```

Agent 1 MUST finish first; its output is input for all the others. Without subagents, do the same split as sequential passes in one session, saving the store map to a file you reread before each page.

## When to use and when not

Use:
- after systematic debugging found "no bugs" but users report broken UI;
- after modifying any store action (check all callers);
- after any refactor that touches shared state;
- before release, on critical user flows;
- when a button "does nothing": this is THE tool for that.

Do not use:
- for API-level bugs (wrong response shape, missing endpoint): use the `systematic-debugging` skill;
- for styling or layout issues: visual review (`design-review`);
- for performance issues: profiling tools, or the scanner's `--dynamic` INP pass.

## Order with other skills

- After `systematic-debugging` (which finds the other bug types).
- Before `verification-before-completion` (which proves the fixes work).
- Feeds `test-driven-development`: every bug found here gets a test.

## Worked example: the bug that inspired the method

`ThreadList.tsx`, "New Email" button:

```
onClick={() => {
  useEmailStore.getState().setComposeMode(true)   // ✓ sets composeMode = true
  useEmailStore.getState().selectThread(null)      // ✗ RESETS composeMode = false
}}
```

Store definition:

```
selectThread: (thread) => set({
  selectedThread: thread,
  selectedThreadId: thread?.id ?? null,
  messages: [],
  drafts: [],
  selectedDraft: null,
  summary: null,
  composeMode: false,     // ← THIS silent reset killed the button
  composeData: null,
  redraftOpen: false,
})
```

Systematic debugging missed it because the button has an onClick (not dead), both functions exist (no missing wiring), neither crashes, and the types are correct.

The click-path audit catches it because Step 1 maps that `selectThread` resets `composeMode`, Step 2 traces the handler (call 1 sets true, call 2 resets false), and the verdict is Sequential Undo: the final state contradicts the button's intent. Fix: swap the order (`selectThread(null)` then `setComposeMode(true)`), or better, one store action `startCompose()` that sets both fields atomically.
