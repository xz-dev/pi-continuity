## MODIFIED Requirements

### Requirement: Preserve the simplified continuity lifecycle

The extension SHALL make `/continuity` compact-and-continue by default: it requests one manual compaction and, after a successful continuity or native-fallback commit, enqueues one hidden extension continuation message and starts one assistant turn. The exact optional argument `continue` SHALL select the same compact-and-continue behavior explicitly.

#### Scenario: Default manual continuity succeeds

- **WHEN** the user requests `/continuity` and its compaction commits successfully
- **THEN** the compaction is committed before the extension enqueues one hidden continuation message
- **AND** the extension starts one assistant turn to continue from the committed summary
- **AND** the hidden continuation is not presented as a new user-authored instruction
- **AND** repeated requests while the operation is pending do not duplicate compactions

#### Scenario: Explicit compact-and-continue succeeds

- **WHEN** the user requests `/continuity continue` and its compaction commits successfully
- **THEN** the behavior is the same as default `/continuity`
- **AND** at most one hidden continuation message and assistant turn is started

#### Scenario: Manual continuity succeeds

- **WHEN** the user requests `/continuity` and its compaction commits successfully
- **THEN** the compaction is committed before the extension enqueues one hidden continuation message
- **AND** the extension starts one assistant turn to continue from the committed summary
- **AND** an otherwise idle session does not remain stopped solely because the command had no argument
- **AND** repeated requests while the operation is pending do not duplicate compactions

#### Scenario: Compact-only continuity succeeds

- **WHEN** the user requests `/continuity no-continue` and its compaction commits successfully
- **THEN** the resulting summary is committed without an extension-enqueued continuation message or extension-started assistant turn
- **AND** an otherwise idle session waits for the user's next input

#### Scenario: User compacts between tasks

- **GIVEN** the user considers the previous task finished and has not submitted a new task
- **WHEN** the user runs `/continuity no-continue` to prepare context for a new task
- **THEN** the extension compacts context without resuming the previous task
- **AND** a nonempty `Open` or `Next` section does not cause an assistant turn

#### Scenario: A later user request uses retained context

- **GIVEN** a `/continuity no-continue` compaction has committed without starting an assistant turn
- **WHEN** the user subsequently submits a new task
- **THEN** Pi can process that input with the committed summary and retained context available
- **AND** the extension does not prepend a hidden request to continue the previous task

#### Scenario: A later user request uses retained compact-only context

- **GIVEN** a `/continuity no-continue` compaction has committed without starting an assistant turn
- **WHEN** the user subsequently submits a new task
- **THEN** Pi can process that input with the committed summary and retained context available
- **AND** the extension does not prepend a hidden request to continue the previous task

#### Scenario: Native fallback succeeds for a manual continuity request

- **WHEN** continuity extraction and any applicable agentic extraction fail but Pi subsequently commits a native compaction for a pending manual continuity request
- **THEN** `/continuity` and `/continuity continue` enqueue one hidden continuation message and start one assistant turn after that native commit
- **AND** `/continuity no-continue` neither enqueues a continuation message nor starts an assistant turn
- **AND** no mode claims that source-verified continuity evidence was produced by the native fallback
- **AND** a later manual request can proceed

#### Scenario: Compaction is cancelled or fails

- **WHEN** any manual continuity mode terminates by cancellation or error without a successful commit
- **THEN** no extension continuation message or assistant turn is started
- **AND** a later request can proceed after termination

#### Scenario: Duplicate or stale completion does not affect a later request

- **GIVEN** an earlier manual request has terminated and a newer manual request is pending
- **WHEN** a duplicate success or error notification for the earlier request arrives
- **THEN** the newer request remains guarded against duplicate compaction
- **AND** the stale notification does not enqueue a continuation or start an assistant turn
- **AND** a successful matching continuation-mode request starts at most one assistant turn

#### Scenario: Unsupported command argument

- **WHEN** the user supplies an argument other than the exact optional `continue` or `no-continue` keyword
- **THEN** the extension displays `Usage: /continuity [continue|no-continue]`
- **AND** no compaction, continuation message, or assistant turn is started

#### Scenario: Ordinary and automatic compaction retain their owners

- **WHEN** the user requests ordinary `/compact` or Pi initiates threshold or overflow compaction
- **THEN** ordinary `/compact` receives no replacement from this extension
- **AND** automatic compaction can receive a continuity summary without an extension-started turn or additional retry
- **AND** Pi retains responsibility for existing queued work and automatic compact-and-retry behavior

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** The exact optional argument `no-continue` SHALL request the same continuity-owned manual compaction without enqueueing a continuation message or starting an assistant turn as a consequence of that command.
- **AND** Unsupported arguments MUST NOT start compaction and SHALL display `Usage: /continuity [continue|no-continue]`.
- **AND** In an otherwise idle session without independently queued work, completion of `/continuity no-continue` SHALL leave the session waiting for the user's next input.
- **AND** Retained `Open` or `Next` items SHALL NOT authorize the compact-only mode to resume work, and invoking any mode SHALL NOT by itself mark historical work complete or clear retained task state.
- **AND** Ordinary `/compact` SHALL remain native; automatic threshold and overflow compaction SHALL remain scheduled by Pi.
- **AND** The extension MUST NOT add configuration, task-lock commands, checkpoint status management, or another continuation/retry scheduler.

### Requirement: Carry original evidence across repeated compactions

Previously accepted quotations SHALL be reconstructed from their original current-branch sources, not from rewritten prior-summary prose. A quotation SHALL remain eligible for carry-forward when the model merely omits it from its response. Removal SHALL require an explicit retirement decision, unavailable source, or a disclosed budget decision.

#### Scenario: Model forgets an earlier constraint
- **WHEN** a valid prior quotation says `未经确认不要推送` and the next extraction neither reselects nor explicitly retires it
- **THEN** it remains in the carried evidence if it fits the evidence budget
- **AND** its wording is read from the original source

#### Scenario: Later user correction supersedes an earlier value
- **WHEN** the user first asks for port `8080`, later explicitly corrects it to `8081`, and the extraction retires the earlier quotation as superseded and selects the correction
- **THEN** the new evidence and effective semantic state use `8081`
- **AND** the older quotation is not presented as a still-active requirement

#### Scenario: Unsupported retirement is rejected
- **WHEN** the model proposes retirement without a valid newer original user source, including when only assistant output asserts completion
- **THEN** the prior quotation remains eligible for carry-forward
- **AND** the rejected retirement is disclosed

#### Scenario: Repeated compaction and restart
- **WHEN** three compactions and a session restart occur while a selected constraint remains effective and within budget
- **THEN** its quotation is still resolved from the same original span rather than a summary of a summary

#### Scenario: Legacy or unavailable evidence
- **WHEN** prior compaction has no recognized evidence metadata, or an original source is unavailable
- **THEN** the session remains usable and a bounded selection can be rebuilt from available current-branch user text
- **AND** unavailable evidence is disclosed rather than fabricated from prior-summary prose

#### Scenario: Native fallback interrupts evidence metadata
- **WHEN** the latest compaction is native or has unrecognized evidence metadata even though an older continuity compaction has recognized metadata
- **THEN** the extension rebuilds from available branch sources rather than silently treating the older evidence as current
- **AND** output distinguishes rebuilt selection from uninterrupted evidence carry-forward

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** Explicit retirements SHALL identify the prior quotation and whether it was superseded, satisfied, or is outside the current task, and SHALL cite a verifiable newer original user span supporting that decision.
- **AND** Source validation does not prove that the cited text semantically justifies retirement.

### Requirement: Derive continuity from replay-eligible original records

For newly derived continuity content, the extension SHALL admit original records according to Pi's native whole-message history-replay exclusions, not according to whether their text describes success or failure. The extension SHALL additionally exclude otherwise empty messages on every supported host, including older/upstream hosts that retain them. Native comparison checks SHALL distinguish this intentional empty-message difference from unintended divergence.

#### Scenario: Failed and aborted partial responses are not reintroduced
- **GIVEN** original assistant responses with `error` and `aborted` statuses contain partial text and tool-call arguments that Pi excludes from replay
- **WHEN** continuity prepares extraction and a handoff
- **THEN** neither response contributes to any fresh continuity source projection, derived file path, or content-derived budget
- **AND** both original records remain unchanged in the session

#### Scenario: An execution record is explicitly excluded from context
- **WHEN** a recorded shell execution is marked excluded from context by Pi
- **THEN** continuity does not introduce its command or output into model-visible summaries or recaps
- **AND** an otherwise eligible execution with a failing exit code is not excluded merely because it failed

#### Scenario: A real tool reports a failed test
- **WHEN** an eligible assistant tool call has an actual recorded failed-test result
- **THEN** the eligible call and relevant failure result remain available as continuity source material
- **AND** the failure is not reclassified as a discarded provider response or a successful test

#### Scenario: Host empty-message rules differ between supported versions
- **WHEN** a supported host excludes an otherwise empty message from replay
- **THEN** continuity excludes that message on every supported host, so it does not displace an eligible latest step or acquire invented visible content
- **AND** actual tool results and messages carrying tool calls or required signatures are not treated as empty
- **AND** compatibility checks show each host's native exclusions are covered by continuity's exclusions

#### Scenario: Old history leaves the retained window
- **WHEN** an eligible original message belongs to the region Pi selected for compaction rather than the retained tail
- **THEN** it remains an eligible summarization source
- **AND** absence from the retained window is not treated as a replay prohibition

#### Scenario: A provider changes content representation
- **WHEN** Pi adapts an eligible message's images, reasoning blocks, signatures, or tool-call identifiers for a model
- **THEN** representation changes alone do not exclude the entire original record
- **AND** continuity retains its existing disclosure of uninspected non-text content rather than claiming to have inspected it

#### Scenario: Protocol repair adds a missing-result placeholder
- **WHEN** native request conversion would insert a synthetic missing-result placeholder for an eligible tool call
- **THEN** continuity continues to identify the original call as lacking a recorded result
- **AND** no synthetic result is assigned a source entry, counted as an observed tool failure, or used as proof of execution

#### Scenario: Excluded content is large
- **GIVEN** two snapshots differ only by the size of replay-excluded original output
- **WHEN** continuity computes its own content-derived input and recap budgets
- **THEN** the excluded text does not increase those budgets or trigger an auxiliary recap request
- **AND** the host's raw usage and compaction accounting remain unchanged

#### Scenario: Legacy summary provenance is unavailable
- **WHEN** a previous summary or cumulative file detail lacks per-record provenance
- **THEN** continuity preserves compatible carry-forward behavior without claiming that old content has been sanitized
- **AND** it does not delete valid prior state by guessing which text or paths came from excluded records

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** Records excluded by that policy MUST NOT contribute content to history or turn-prefix synthesis input, latest-step selection, auxiliary step-summary input, deterministic recap excerpts, newly collected file information, or content-derived budget estimates.
- **AND** Existing exclusions for extension-owned continuation wrappers SHALL remain in force.
- **AND** Eligibility SHALL constrain which original sources can contribute; it SHALL NOT require lossless reproduction of all eligible content.
- **AND** The extension SHALL preserve eligible actual tool results, including failures, and original user provenance.
- **AND** Protocol-generated placeholder results MUST NOT become recorded execution evidence.
- **AND** Eligibility filtering MUST NOT mutate the original session, change entry identifiers or compaction boundaries, alter usage accounting, or re-execute arbitrary third-party context hooks.
- **AND** The guarantee SHALL cover fresh derivation from available original records, not claim to cleanse untraceable content already embedded in previous summaries or file details or to change Pi's independently owned native fallback.
