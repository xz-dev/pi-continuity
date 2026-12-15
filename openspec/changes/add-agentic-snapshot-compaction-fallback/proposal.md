# Proposal: Add agentic snapshot compaction fallback

## Why

Continuity extraction currently reduces to one large model request. When that request cannot fit the model context or its output is length-limited, the extension steps aside and Pi's native compaction can fail the whole operation with `generation hit the token cap and the summary is incomplete`. A bounded recovery path is needed that does not require the complete history to fit in one prompt.

At the same time, the manual command's continuation default no longer matches the desired workflow: bare `/continuity` should continue after a successful commit, with an explicit opt-out for compact-only operation.

## What Changes

- Add an agentic continuity-extraction fallback that runs inside `session_before_compact` after capacity-related single-shot extraction failure.
- Freeze the current branch into an immutable, private JSONL snapshot derived from the compaction event rather than exposing the live session file or path.
- Drive a bounded read-only model loop with a prewritten compaction task prompt. The loop may scan snapshot metadata, read bounded snapshot ranges, and submit the same continuity result shape for local validation.
- Trigger the fallback for input-budget/context-overflow failures and length-limited incomplete output. Do not trigger it for cancellation, authentication failure, missing model, or deterministic validation failures that another model pass cannot repair.
- Preserve native Pi compaction as the final fallback when agentic extraction is unavailable or fails.
- **BREAKING:** Make bare `/continuity` continue after a successful compaction commit, matching the old explicit continuation mode. Preserve `/continuity continue` as an explicit continuation form, add `/continuity no-continue` as the exact compact-only form, and reject other arguments.

## Capabilities

### New Capabilities

- `agentic-snapshot-compaction-fallback`: Defines the immutable session snapshot, bounded read-only extraction agent, capacity-trigger conditions, validation, usage accounting, cancellation, and final native-fallback behavior.

### Modified Capabilities

- `continuity-compaction`: Changes manual `/continuity` continuation defaults and adds the exact `no-continue` argument while preserving Pi's automatic compaction ownership.
- `compaction-progress`: Extends the transient extraction-progress contract so bounded agentic scan/read rounds are represented accurately without persisting progress state.

## Impact

- Runtime implementation is expected around `internal/continuity-core.ts` plus new internal snapshot and agentic-extraction modules.
- Unit tests and packed-host E2E coverage must prove fallback triggering, snapshot immutability/isolation, bounded read behavior, cancellation, native fallback ordering, usage accounting, and the reversed manual command contract.
- README and the continuity compaction specification must describe the new fallback limits and the breaking command behavior.
- No new model provider, dependency, scheduler, persistent task state, or modification to Pi's native compaction ownership is introduced.
