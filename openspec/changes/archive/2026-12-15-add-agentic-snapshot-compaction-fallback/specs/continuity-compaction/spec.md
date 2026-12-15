## MODIFIED Requirements

### Requirement: Preserve the simplified continuity lifecycle

The extension SHALL make `/continuity` compact-and-continue by default: it requests one manual compaction and, after a successful continuity or native-fallback commit, enqueues one hidden extension continuation message and starts one assistant turn. The exact optional argument `continue` SHALL select the same compact-and-continue behavior explicitly. The exact optional argument `no-continue` SHALL request the same continuity-owned manual compaction without enqueueing a continuation message or starting an assistant turn as a consequence of that command. Unsupported arguments MUST NOT start compaction and SHALL display `Usage: /continuity [continue|no-continue]`.

In an otherwise idle session without independently queued work, completion of `/continuity no-continue` SHALL leave the session waiting for the user's next input. Retained `Open` or `Next` items SHALL NOT authorize the compact-only mode to resume work, and invoking any mode SHALL NOT by itself mark historical work complete or clear retained task state. Ordinary `/compact` SHALL remain native; automatic threshold and overflow compaction SHALL remain scheduled by Pi. The extension MUST NOT add configuration, task-lock commands, checkpoint status management, or another continuation/retry scheduler.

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

### Requirement: Expose degradation without creating another agent turn

The extension SHALL provide a bounded reason for native fallback and include source/evidence/file coverage information in successful continuity output. Empty output, truncated output, unavailable model/auth, provider failure, and failed structural or budget validation SHALL all permit the applicable fallback path rather than being changed into extension-requested cancellation. This does not override an explicit user/host cancellation. Diagnostics SHALL NOT contain raw conversation text, credentials, or full provider responses, and SHALL NOT themselves create an additional continuation or retry beyond the authorized extraction fallback. Pi's native fallback can make its own summarization requests and is not guaranteed to succeed; those requests SHALL NOT be described as reuse of the failed continuity result or as an extra extension retry. Native fallback success SHALL authorize the single continuation mode requested by `/continuity` or `/continuity continue`; it SHALL NOT authorize an extension-started assistant turn for `/continuity no-continue`.

#### Scenario: Invalid quotes but useful semantic summary

- **WHEN** the semantic summary is valid but some quotation references fail validation
- **THEN** valid semantic content and remaining valid evidence can still be used
- **AND** the successful summary reports rejected quotations

#### Scenario: Missing model or failed authentication

- **WHEN** continuity synthesis cannot obtain a usable model or authentication
- **THEN** it returns no replacement and reports an unavailable-model or unavailable-auth reason
- **AND** it neither bypasses authentication nor starts a second extension extraction request

#### Scenario: Empty or truncated output permits native fallback

- **WHEN** continuity extraction returns no usable text or a length-truncated response
- **THEN** it does not commit a partial continuity summary or request cancellation solely because of that extraction failure
- **AND** Pi can perform native compaction after any applicable agentic extraction fallback
- **AND** a successful native commit starts an assistant turn only when the initiating command was `/continuity` or `/continuity continue`

#### Scenario: Empty or truncated output uses the authorized recovery order

- **WHEN** continuity extraction returns no usable text or a length-truncated response
- **THEN** it does not commit a partial continuity summary or request cancellation solely because of that extraction failure
- **AND** any applicable agentic extraction fallback runs before Pi native compaction
- **AND** a successful native commit starts an assistant turn only when the initiating command was `/continuity` or `/continuity continue`

#### Scenario: Native fallback also fails

- **WHEN** continuity extraction, any applicable agentic extraction, and Pi's native compaction cannot commit because of the same model/auth/context problem
- **THEN** no manual continuation starts and no source-verified continuity success is reported
- **AND** the failure is not hidden by a schema pass, fallback attempt, or success-shaped status
