# Proposal: Split long requirement text

## Why

OpenSpec strict validation on CLI 1.14.1 and later rejects requirement prose longer than 500 characters. These requirements keep every original sentence and every existing scenario. Sentences that do not fit in the 500-character requirement body move, unchanged, into a continuation scenario. No behavior is added or removed. This change covers 10 requirements because the CLI rejects a change with more than 10 deltas.

## What Changes

- Shorten each listed requirement body to at most 500 characters by keeping its leading normative sentences.
- Move every remaining original sentence, unchanged, into a continuation scenario on that same requirement.
- Keep every existing scenario heading and its steps.

- `continuity-compaction`: Separate source regions without changing retained context
- `continuity-compaction`: Select one branch-local model step for handoff
- `continuity-compaction`: Append a bounded latest-step recap to the continuity summary
- `continuity-compaction`: Recover from step-summary failure with disclosed head and tail excerpts
- `continuity-compaction`: Account for recap cost without weakening existing safety bounds
- `continuity-compaction`: Update semantic state without silently changing intent
- `continuity-compaction`: Budget extraction without silent semantic-list slicing
- `continuity-compaction`: Preserve file continuity in model-visible context
- `continuity-compaction`: Expose degradation without creating another agent turn
- `continuity-compaction`: Assess continued behavior separately from mechanical validity
