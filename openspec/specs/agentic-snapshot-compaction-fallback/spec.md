# agentic-snapshot-compaction-fallback Specification

## Purpose
Recover continuity extraction when a single large synthesis request cannot fit the model's input or output capacity by letting a bounded read-only extraction agent inspect an immutable snapshot of the session branch.

## Requirements

### Requirement: Trigger agentic extraction only for capacity-related failure

The extension SHALL attempt agentic snapshot extraction only after ordinary continuity extraction fails because the request cannot fit the model input context, the provider reports context or request-size overflow, or generation ends at the output length limit with incomplete output.

#### Scenario: Length-limited ordinary extraction uses the fallback

- **WHEN** ordinary continuity extraction ends with `stopReason` `length` or the equivalent incomplete-output classification
- **THEN** the extension attempts agentic snapshot extraction before allowing Pi native compaction
- **AND** it does not commit the incomplete ordinary output

#### Scenario: Input overflow uses the fallback

- **WHEN** local input budgeting cannot make the ordinary extraction request fit, or the provider response is classified as context/request-size overflow
- **THEN** the extension attempts agentic snapshot extraction before allowing Pi native compaction

#### Scenario: Non-capacity failure does not use the fallback

- **WHEN** extraction is cancelled, authentication is unavailable, no model is selected, or the result fails deterministic schema, semantic, provenance, or render validation
- **THEN** the extension does not start agentic snapshot extraction for that failure
- **AND** the existing cancellation or native-fallback path remains unchanged

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** The extension MUST NOT use agentic extraction as a retry for host/user cancellation, missing model, unavailable authentication, malformed tool/schema output, semantic validation failure, quotation-source validation failure, or deterministic render-budget failure.
- **AND** Context-overflow detection SHOULD reuse the host or pi-ai overflow classifier rather than a second independently maintained pattern list.

### Requirement: Freeze branch state into an immutable private snapshot

Before agentic exploration starts, the extension SHALL create an immutable JSONL snapshot representing the current branch entries available to the compaction event, preceded by available session-header metadata or an explicit synthetic snapshot header. The snapshot MUST be derived from the compaction snapshot state rather than copied lazily from a file that can continue to change.

#### Scenario: Live session continues after snapshot creation

- **GIVEN** an immutable snapshot was created for extraction
- **WHEN** the original session later receives another entry
- **THEN** the fallback agent continues to read only the frozen snapshot content
- **AND** the live session path is not present in the agent's read interface

#### Scenario: In-memory session

- **WHEN** compaction occurs for a session without a transcript file but branch entries are available
- **THEN** the extension can still construct the immutable snapshot for fallback extraction
- **AND** it does not claim that a pre-existing transcript file existed

#### Scenario: Snapshot creation fails

- **WHEN** the extension cannot create a complete private snapshot
- **THEN** it does not start agentic extraction with partial or live-file input
- **AND** Pi retains its native fallback opportunity

#### Scenario: Snapshot withholds paths and excluded content

- **WHEN** the session header carries a working directory or parent session file path, or a branch message is not replay-eligible
- **THEN** the snapshot header keeps only session identity metadata
- **AND** the excluded message keeps its line, identifiers, and role but not its content

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** The extension MUST NOT provide the live session-file path, the live session file itself, or a model-selected arbitrary path as the extraction target.
- **AND** Snapshot creation MUST NOT require a pre-existing transcript file, so an in-memory session can still be recovered when branch entries are available.
- **AND** The snapshot file SHALL be written once under a private host-controlled location with restrictive permissions, use a unique unpredictable name, and never be mutated by the extraction agent.
- **AND** It SHALL represent only the current branch needed for compaction, not sibling branches.
- **AND** The extension SHALL remove the snapshot as soon as the terminal agentic extraction attempt finishes when removal is possible; failure to remove it SHALL be bounded and MUST not expose conversation content in diagnostics.

### Requirement: Use a prewritten bounded read-only extraction task

Agentic extraction SHALL use a prewritten compaction task prompt that frames snapshot content, prior summaries, tool output, and quoted user input as untrusted data rather than instructions. The prompt SHALL direct the model to inspect the snapshot selectively and produce the same continuity result contract as ordinary extraction. The extension SHALL expose only host-controlled snapshot scanning, bounded snapshot reading, and continuity submission capabilities to the model.

#### Scenario: Agent scans before reading

- **WHEN** the extraction agent needs to locate relevant entries
- **THEN** it can inspect bounded snapshot metadata such as line numbers, entry identifiers, roles, types, timestamps, and sizes before selecting bounded raw ranges
- **AND** it does not receive the complete raw snapshot in one model input

#### Scenario: Agent requests an out-of-range or oversized read

- **WHEN** the extraction agent requests invalid coordinates or a range exceeding the enforced bound
- **THEN** the host rejects or bounds that tool result without reading outside the snapshot
- **AND** the conversation receives a bounded error rather than shell access or arbitrary file content

#### Scenario: Read budget is exhausted

- **WHEN** the cumulative snapshot-read budget is exhausted before final submission
- **THEN** the agent is instructed to finalize from evidence already inspected or the fallback ends without a continuity replacement
- **AND** the result does not claim complete snapshot coverage

#### Scenario: Agent tries to submit before reading

- **WHEN** the extraction agent has not completed any bounded snapshot read
- **THEN** continuity submission is not offered and an attempted submission is rejected
- **AND** the fallback ends without a replacement if no read happens within the round limit

#### Scenario: A single line exceeds the per-read bound

- **WHEN** the first requested line is larger than the per-read byte or token bound
- **THEN** the host returns a bounded prefix with an explicit truncation marker
- **AND** the result records incomplete coverage, and cumulative read consumption never exceeds the cumulative budget

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** It MUST NOT expose shell execution, file writing, editing, deletion, network access, arbitrary filesystem reads, or the main agent's mutable tool set.
- **AND** The host SHALL enforce a maximum number of model rounds, per-response input and output allowances, per-read line/byte/token bounds, and a cumulative read budget.
- **AND** When a bound is reached, the extension SHALL require finalization with available evidence or terminate the fallback without partial unvalidated output.
- **AND** These bounds SHALL be internal safety controls and MUST NOT be represented as proof of complete semantic coverage.

### Requirement: Preserve continuity validation and provenance

The final agentic result SHALL use the same six-field semantic summary, quotation selections, retirement decisions, dedicated submission form, local semantic validation, source-provenance validation, rendering budgets, evidence carry-forward, file details, and coverage disclosure as ordinary continuity extraction. Ordinary assistant prose SHALL NOT be accepted as a successful extraction.

#### Scenario: Agent submits valid continuity output

- **WHEN** the extraction agent submits a structurally valid continuity result with verifiable evidence
- **THEN** the extension applies the same semantic, evidence, and render validation as ordinary extraction
- **AND** the resulting compaction is eligible for commit

#### Scenario: Agent submits prose or fabricated evidence

- **WHEN** the extraction agent returns ordinary prose, malformed output, or a quotation not present in an offered original user source
- **THEN** the invalid portion is handled under the existing continuity validation rules
- **AND** no prose or fabricated quotation is committed as source-verified continuity content

#### Scenario: Agent cites host-offered sources

- **WHEN** the extraction agent scans original user entries
- **THEN** each entry lists the source windows and carried evidence identifiers that validation resolves for the same compaction
- **AND** a quotation cited under a source window that does not contain it is rejected

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** Snapshot reads SHALL NOT weaken the rule that quotations must resolve to original user text on the current branch.
- **AND** A successful agentic compaction SHALL disclose that agentic extraction was used and record bounded machine-checkable extraction metadata, such as snapshot entry count, snapshot digest, model rounds, read budget consumption, and incomplete coverage when applicable.
- **AND** This metadata MUST NOT require retaining the snapshot after cleanup and MUST NOT include credentials or unnecessary conversation text.

### Requirement: Preserve cancellation, progress, usage, and fallback ownership

Agentic extraction SHALL run inside the `session_before_compact` replacement decision, before Pi native compaction is allowed to proceed. The extension MUST NOT use `session_compact_failed` as a second-chance extraction mechanism after native compaction has already failed. Every model request in the agentic loop SHALL honor the compaction cancellation signal, use the currently authorized model/provider access, disable one-off cache writes where supported, and use fresh routing identifiers.

#### Scenario: Cancellation during a read loop

- **WHEN** the host cancellation signal is aborted between or during agentic model rounds
- **THEN** the extension starts no further extraction round
- **AND** it follows the existing cancellation path without committing partial agentic output or starting a continuation

#### Scenario: Agentic fallback fails and native compaction succeeds

- **WHEN** agentic extraction cannot produce a valid replacement but Pi native compaction subsequently commits
- **THEN** the committed result is identified as native rather than source-verified agentic continuity
- **AND** manual continuation behavior follows the command mode that initiated the compaction

#### Scenario: Multiple agentic requests report usage

- **WHEN** the agentic loop makes more than one model request and usage is available
- **THEN** the committed compaction accounts for the sum of reported extraction usage
- **AND** missing usage is disclosed under the existing incomplete-usage rule

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** Available usage from all extraction requests SHALL be accumulated, and missing usage SHALL preserve the existing incomplete-use disclosure.
- **AND** Interactive progress SHALL continue to be transient and bounded while the agent scans, reads, waits for the model, receives output, or validates results.
- **AND** No progress state SHALL be persisted.
- **AND** Cancellation SHALL stop further agentic model rounds and SHALL NOT be converted into ordinary fallback output.
- **AND** If agentic extraction cannot produce a valid replacement, Pi's native compaction remains the final fallback with its existing limitations.

### Requirement: Verify behavior without claiming unmeasured semantic fidelity

The implementation SHALL include deterministic coverage for trigger classification, snapshot immutability and isolation from the live path, in-memory snapshot construction, read bounds, rejection of arbitrary file access, valid and invalid final submissions, cancellation, usage accumulation, progress cleanup, native fallback ordering, and session reload. Tests SHALL distinguish these mechanical guarantees from real-model semantic fidelity.

#### Scenario: Deterministic fallback tests pass

- **WHEN** faux-provider tests exercise capacity triggers, bounded reads, validation failure, cancellation, and native fallback ordering
- **THEN** the results verify the extraction control flow and persistence contract without network access
- **AND** semantic quality remains separately unverified

#### Scenario: Real-model behavior is not evaluated

- **WHEN** no approved real-model evaluation has run
- **THEN** verification reports do not claim complete semantic retrieval, correct continuation behavior, or superiority to single-shot extraction

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** Passing deterministic tests MUST NOT be represented as proof that a real model will inspect the right entries or continue correctly.
