# Proposal: Split long requirement text

## Why

OpenSpec strict validation on CLI 1.14.1 and later rejects requirement prose longer than 500 characters. These requirements keep every original sentence and every existing scenario. Sentences that do not fit in the 500-character requirement body move, unchanged, into a continuation scenario. No behavior is added or removed. This change covers 10 requirements because the CLI rejects a change with more than 10 deltas.

## What Changes

- Shorten each listed requirement body to at most 500 characters by keeping its leading normative sentences.
- Move every remaining original sentence, unchanged, into a continuation scenario on that same requirement.
- Keep every existing scenario heading and its steps.

- `agentic-snapshot-compaction-fallback`: Trigger agentic extraction only for capacity-related failure
- `agentic-snapshot-compaction-fallback`: Freeze branch state into an immutable private snapshot
- `agentic-snapshot-compaction-fallback`: Use a prewritten bounded read-only extraction task
- `agentic-snapshot-compaction-fallback`: Preserve continuity validation and provenance
- `agentic-snapshot-compaction-fallback`: Preserve cancellation, progress, usage, and fallback ownership
- `agentic-snapshot-compaction-fallback`: Verify behavior without claiming unmeasured semantic fidelity
- `compaction-progress`: Phase and size information
- `continuity-compaction`: Preserve the simplified continuity lifecycle
- `continuity-compaction`: Carry original evidence across repeated compactions
- `continuity-compaction`: Derive continuity from replay-eligible original records
