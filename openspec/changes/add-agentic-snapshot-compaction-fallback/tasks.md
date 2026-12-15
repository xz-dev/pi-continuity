## 1. Reverse the manual command contract

- [x] 1.1 Update focused command tests in `tests/continuity.test.ts` so bare `/continuity` and `/continuity continue` enqueue one hidden continuation only after matching successful completion, `/continuity no-continue` never does, and every other argument reports `Usage: /continuity [continue|no-continue]` before compaction; run the focused test first and record its expected failure.
- [x] 1.2 In `internal/continuity-core.ts`, accept only `""`, `continue`, and `no-continue`, store the selected mode on the existing pending-request identity, and preserve cancellation, duplicate-request, stale-callback, native-fallback, and synchronous-start guards; verify the focused command tests pass.
- [x] 1.3 Update the packed-host continuity phases and README so the new default, explicit continue, and compact-only opt-out match the delta spec; run `npm test -- tests/continuity.test.ts` and `npm run check`.

## 2. Prove the capacity fallback seam

- [x] 2.1 Add a faux-provider regression that reproduces ordinary extraction ending with `stopReason === "length"` and asserts no partial continuity replacement is committed; run it before fallback implementation and record the expected failure.
- [x] 2.2 Add deterministic classifier coverage for local input-budget and pi-ai context-overflow capacity results, while cancellation, auth, missing model, schema, provenance, and render failures do not start the agent; verify these tests pass without network access.
- [x] 2.3 Add the failing agent-path test that drives bounded scan, bounded read, and one valid `submit_continuity` call after the length failure, including a case where final submission is itself length-limited and returns to native fallback; verify the test distinguishes mechanical success from semantic fidelity.

## 3. Implement the immutable snapshot and bounded loop

- [x] 3.1 Add snapshot creation from the session header or synthetic header plus `event.branchEntries`, with private `0o600` storage, unpredictable naming, no live path, in-memory support, and best-effort cleanup; verify immutability, isolation, and cleanup tests pass.
- [x] 3.2 Add the internal read-only scan/read/submit loop with named round, line, byte, token, and cumulative budgets, cancellation checks, fresh routing IDs, disabled one-off cache writes, and accumulated usage disclosure; verify bounds and abort tests pass.
- [x] 3.3 Route only classified capacity failures into the loop from `session_before_compact`, then reuse existing evidence, semantic, file, and render validation before returning a compaction replacement; verify native fallback ordering and session-reload tests pass.

## 4. Expose progress and verify the change

- [x] 4.1 Extend the transient progress state with one bounded snapshot exploration phase and verify scan/read work is distinguishable from provider waiting, no path or snapshot content is displayed, and all terminal paths clear the widget.
- [x] 4.2 Update `README.md` to document capacity-only triggering, snapshot isolation, hard bounds, native fallback, and the breaking command default; verify the text against all three delta specs.
- [x] 4.3 Run `npm test`, `npm run check`, both pinned packed-host E2Es, `git diff --check`, and `openspec validate add-agentic-snapshot-compaction-fallback --strict`; report faux-provider evidence separately and stop before spec sync, archive, commit, or push.
- [x] 4.4 Review snapshot privacy and active-path handling, evidence sourceId mapping, read-before-submit, over-long lines and the cumulative read budget, cancellation cleanup, and success-path reload; fix findings with failing-first tests, re-run both current hosts and both CI-pinned hosts, and record results in verification.md.
