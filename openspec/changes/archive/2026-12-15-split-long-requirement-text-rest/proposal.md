# Proposal: Split long requirement text

## Why

OpenSpec strict validation on CLI 1.14.1 and later rejects requirement prose longer than 500 characters. These requirements keep every original sentence and every existing scenario. Sentences that do not fit in the 500-character requirement body move, unchanged, into a continuation scenario. No behavior is added or removed. This change covers 3 requirements because the CLI rejects a change with more than 10 deltas.

## What Changes

- Shorten each listed requirement body to at most 500 characters by keeping its leading normative sentences.
- Move every remaining original sentence, unchanged, into a continuation scenario on that same requirement.
- Keep every existing scenario heading and its steps.

- `tool-based-continuity-extraction`: Validate the predeclared tool form without provider-specific forcing
- `tool-based-continuity-extraction`: Preserve semantic and provenance validation after tool extraction
- `tool-based-continuity-extraction`: Preserve compaction, progress, and cache contracts
