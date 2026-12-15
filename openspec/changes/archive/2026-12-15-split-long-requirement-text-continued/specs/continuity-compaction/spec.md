## MODIFIED Requirements

### Requirement: Separate source regions without changing retained context

Continuity extraction SHALL distinguish prior summary state, newly summarized history, the prefix of an unfinished turn, original-source evidence, explicit compaction focus, and a separately labeled latest-model-step recap with subsequent user input. It SHALL apply replay eligibility to original source records and exclude known extension-owned continuation messages rather than promote orchestration text into human intent.

#### Scenario: The active request is in a split-turn prefix
- **WHEN** Pi retains the latter part of a long turn while the user's task-defining message falls in the prefix to be summarized
- **THEN** continuity extraction receives that eligible user request as original source material rather than considering only completed earlier turns
- **AND** the extension does not move Pi's retained boundary to implement a separate tail policy

#### Scenario: A plugin continuation message appears in history
- **WHEN** the history includes a message identified by the extension as its own continuation wrapper
- **THEN** it is excluded from task and quotation extraction
- **AND** an actual user's message is not excluded merely because its wording resembles a continuation request

#### Scenario: Recent work has already advanced beyond the old plan
- **GIVEN** older history says tests still need to run and the latest eligible retained model step contains their failing result
- **WHEN** continuity synthesis runs
- **THEN** the synthesis input includes that result as latest-step context separately from older history
- **AND** the extraction policy reconciles Established, Open, and Next against the newer observation

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** Replay-eligible content in the unfinished-turn prefix SHALL remain source material for the active request.
- **AND** The extension MUST preserve Pi's retained recent context and compaction cut point rather than introducing its own tail-pruning or replay scheduler.
- **AND** The latest-step recap SHALL supply progress context without becoming an original user quotation source or new execution authority.

### Requirement: Select one branch-local model step for handoff

The extension SHALL select the latest replay-eligible original recorded assistant response on the current branch at the compaction snapshot, together with available actual tool results matched to that response's tool calls. A compaction boundary MUST NOT exclude an otherwise available eligible original step. Parallel calls in one response SHALL belong to one step.

#### Scenario: One response calls several tools
- **WHEN** the latest eligible assistant response calls two tools and both results are available
- **THEN** the handoff includes both calls and their correctly matched results as one step
- **AND** it does not include a previous assistant step or an unrelated tool result

#### Scenario: A command was attempted but its result is absent
- **WHEN** the latest eligible step invokes a side-effecting command without an available matching result
- **THEN** the handoff identifies the attempt and missing result
- **AND** it does not claim success or instruct unconditional re-execution

#### Scenario: A later user message stops the work
- **GIVEN** the latest eligible assistant step proposes editing a file
- **WHEN** a subsequent user message in the compaction snapshot says to stop and only explain
- **THEN** the synthesis receives that later input separately
- **AND** the extraction policy gives the explanation request precedence over the historical editing plan

#### Scenario: Repeated compaction without a new model step
- **WHEN** another compaction occurs without a new eligible assistant response and the last eligible original step remains available on the current branch
- **THEN** the handoff is rebuilt from that same original step rather than from the prior generated recap
- **AND** the new summary contains one latest-step recap, without accumulating previous recap sections

#### Scenario: No original model step is available
- **WHEN** the current branch contains no available replay-eligible original assistant response
- **THEN** no excluded response or prior recap is promoted to an original step
- **AND** ordinary continuity extraction proceeds with an explicit unavailable marker rather than a fabricated handoff
- **AND** eligible user input remains available through the ordinary source regions

#### Scenario: Excluded attempts follow a valid step
- **GIVEN** an eligible original tool-use step with its actual result is followed by failed or aborted assistant responses that Pi excludes from replay
- **WHEN** continuity selects the latest step
- **THEN** it selects the eligible tool-use step and its matched actual result
- **AND** the excluded attempts contribute neither recap content nor missing-result counts

#### Scenario: A correction follows an excluded attempt
- **GIVEN** an eligible step is followed by an excluded assistant response and then an original user correction
- **WHEN** continuity prepares the handoff
- **THEN** the correction is retained as subsequent user context
- **AND** it takes precedence over the selected step's historical next action

#### Scenario: An eligible response stopped at its length limit
- **WHEN** Pi admits the latest original length-limited assistant response for replay
- **THEN** continuity selects that response rather than an older successful one
- **AND** its incomplete status remains visible without implying successful completion

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** Selection SHALL skip replay-excluded responses even when they are newer or contain partial text, but MUST NOT substitute an earlier successful response for a newer eligible response merely because the eligible step contains a real tool failure or incomplete work.
- **AND** Selection MUST NOT import sibling-branch records or treat an extension message or generated recap as a model step.
- **AND** Missing results, incomplete eligible responses, and unavailable non-text material SHALL be identified without inventing outcomes.
- **AND** Subsequent eligible user messages present in the snapshot SHALL remain separate, newer context and SHALL take precedence over historical next actions, including when replay-excluded assistant records occur between them and the selected step.

### Requirement: Append a bounded latest-step recap to the continuity summary

A successful continuity compaction with an available latest step SHALL append one labeled recap after the existing summary sections, not after Pi's retained messages in the complete model request. Its representation SHALL distinguish original textual records, an AI-generated summary, and deterministic excerpts. The six semantic fields and the dedicated continuity tool envelope SHALL remain unchanged.

#### Scenario: A short step fits
- **WHEN** the latest step's textual representation fits the recap content budget
- **THEN** its available text, tool arguments, and results are copied without model paraphrasing into the recap
- **AND** no auxiliary step-summary request is made

#### Scenario: An oversized step is summarized successfully
- **WHEN** the latest step exceeds the recap content budget and one auxiliary summary request succeeds within the enforced limits
- **THEN** the final recap is labeled as an AI summary and records observed actions, results, unresolved state, and the next permitted action or waiting condition
- **AND** the bounded recap is supplied to continuity synthesis before it produces the six-field result

#### Scenario: The last response asks the user a question
- **WHEN** the latest step asks for a decision and no answer is present
- **THEN** recap summarization and semantic extraction identify waiting for that answer rather than inventing a decision

#### Scenario: Work is already complete
- **WHEN** available history establishes that all requested work is complete and there is no new request
- **THEN** the extraction policy leaves Next empty rather than reopening completed work because a recap exists

#### Scenario: Context is rebuilt after reload
- **WHEN** a successful compaction containing a recap is reloaded and a later authorized request is made
- **THEN** that request receives the recap as part of the committed summary followed by Pi's retained messages
- **AND** default manual compaction has not started an assistant turn merely to deliver it

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** The recap SHALL contain source locators, identify its content as historical data rather than new instructions, and survive persistence as part of the committed summary.
- **AND** It MUST NOT re-execute tools, append a separate replay message, or change manual or automatic continuation ownership.

### Requirement: Recover from step-summary failure with disclosed head and tail excerpts

For an oversized step whose auxiliary summary fails, is empty, incomplete, or over budget, or cannot be requested within the safe input budget, the extension SHALL use the first 1000 and last 2000 estimated tokens of the original textual step with an explicit `...` omission marker and a disclosure of missing middle content. Excerpts SHALL preserve Unicode boundaries, SHALL NOT overlap, and SHALL NOT be described as a complete step or verified outcome.

#### Scenario: The step-summary provider fails
- **GIVEN** an oversized step begins with a tool invocation and ends with a failure result
- **WHEN** its auxiliary summary request fails
- **THEN** the recap contains the bounded original head and tail separated by the omission marker, with recovery locators
- **AND** otherwise valid continuity extraction can still commit without claiming the omitted middle was inspected successfully

#### Scenario: The step itself cannot fit a summary request
- **WHEN** the entire textual step and request headroom exceed the summarizing model's context window
- **THEN** no doomed auxiliary request is sent
- **AND** the deterministic head and tail fallback is used and marked incomplete

#### Scenario: The session has no transcript file
- **WHEN** the session is in-memory and excerpts are needed
- **THEN** the recap retains available entry locators and explicitly states that no transcript file is available
- **AND** it does not promise file-based recovery

#### Scenario: The user cancels compaction
- **WHEN** the host cancellation signal is aborted or the recap provider reports an aborted result
- **THEN** the extension follows its cancellation path rather than turning cancellation into excerpt fallback
- **AND** it makes no subsequent synthesis request or extension-started continuation for that cancelled attempt

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** The extension SHALL attach the host-provided session file path when available and entry identifiers with tool-call locators as applicable so the model can inspect original session records if needed.
- **AND** It MUST NOT invent an available transcript file, automatically retrieve it, or add another summary retry for this auxiliary operation.

### Requirement: Account for recap cost without weakening existing safety bounds

The recap content, labels, locators, subsequent user context, and any auxiliary request SHALL participate in the existing input, output, and rendered-summary safety checks. The head and tail allocations SHALL use the project's token estimator and SHALL be described as estimates, not exact tokenizer counts. The extension MUST NOT silently shrink the promised excerpt allocation, truncate semantic lists, or drop subsequent user corrections to manufacture a successful commit.

#### Scenario: The final summary cannot safely contain the fallback
- **WHEN** semantic content, required scaffolding, and the head-and-tail recap cannot fit within the rendered-summary limit
- **THEN** continuity declines the replacement and reports a budget failure instead of silently weakening the recap or semantic state
- **AND** native fallback is not represented as having produced this recap

#### Scenario: Only mechanical validation has run
- **WHEN** deterministic checks verify selection, excerpt boundaries, persistence, request counts, and lifecycle behavior
- **THEN** those results are reported as mechanical coverage
- **AND** AI-summary fidelity and correct continued behavior remain unverified until separately evaluated

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** If mandatory recap and summary content cannot fit, continuity SHALL disclose a bounded budget failure and allow native fallback.
- **AND** Auxiliary generation SHALL use the current model and authorized provider access, contribute available usage to the compaction total, honor cancellation, and remain outside the main agent tool set.
- **AND** A failed main continuity extraction SHALL retain its existing native fallback behavior regardless of recap success.

### Requirement: Update semantic state without silently changing intent

The semantic extraction policy SHALL update prior state rather than restart from scratch or append another summary layer. It SHALL preserve still-effective positive and negative constraints even when recent conversation does not repeat them; prefer later explicit user corrections over earlier requirements; distinguish verified facts from uncertain assumptions; retain unanswered requests and pending user decisions; and distinguish completed work from active work.

#### Scenario: Positive and negative constraints remain distinct and effective
- **WHEN** the user requires `只用上游公开 API` and `不要修改配置` and neither requirement has been withdrawn
- **THEN** both remain constraints after compaction, even if neither is repeated in recent turns

#### Scenario: Work has completed but a decision is still pending
- **WHEN** implementation is complete, one test still fails, and deployment is awaiting user approval
- **THEN** completed implementation is not listed as unfinished
- **AND** the failing test and pending approval remain open
- **AND** Next does not treat pending approval as permission to deploy

#### Scenario: A question is still unanswered
- **WHEN** the latest relevant user request asks for a comparison and no answer has been delivered
- **THEN** that request remains open rather than being collapsed into historical discussion

#### Scenario: A prior attempted fix failed
- **WHEN** a command failed with a specific error and a proposed fix has not been verified
- **THEN** the summary retains the failed attempt and relevant exact error
- **AND** does not describe the issue as resolved

#### Scenario: Latest question takes precedence over an older action plan
- **WHEN** an earlier plan names an implementation action but the user's latest unfulfilled input asks for an explanation before proceeding
- **THEN** the current request and immediate next action concern that explanation
- **AND** the older plan remains context rather than fresh permission to execute

#### Scenario: All requested work has been satisfied
- **WHEN** the user's requested work and questions have all been resolved and no new request is pending
- **THEN** the summary states that there is no active unfulfilled request and leaves no invented next action
- **AND** historical quotations do not reopen completed work

#### Scenario: An attempt or earlier fact lacks current verification
- **WHEN** a tool was invoked without a successful result, or a previously passing test became stale after a relevant change
- **THEN** the attempted action is not described as a verified success
- **AND** the missing result or required re-verification remains unresolved

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** The active request SHALL include the latest unfulfilled user input, including a question, comparison, or decision request, and SHALL NOT be replaced by a historical plan or the summarizer's own assignment.
- **AND** Completed actions SHALL NOT become new next actions merely because their original request remains quoted.
- **AND** Exact paths, commands, identifiers, relevant values, failure messages, and rejected approaches SHALL be retained when necessary to continue.
- **AND** Tool inputs establish attempts, not successful outcomes; invalidated facts SHALL become unresolved rather than remain asserted as current facts.

### Requirement: Budget extraction without silent semantic-list slicing

The extension SHALL distinguish a content-scaled summary target from actual SDK/model output limits and from abnormal-response safety bounds. The target SHALL account for the volume of state requiring summarization instead of assigning every extraction a fixed small output allowance. A complete result SHALL NOT be rejected solely for exceeding that soft target.

#### Scenario: Twenty-five short independent items fit
- **WHEN** a valid extraction contains 25 distinct short open items and fits the aggregate and total bounds
- **THEN** all 25 remain present in the rendered Open section

#### Scenario: A complete summary exceeds its soft target
- **WHEN** a generated summary exceeds the suggested length but is complete and fits the declared safety bounds and usable context
- **THEN** the extension accepts it rather than invoking native fallback merely because the target was exceeded

#### Scenario: More relevant state requires a larger target
- **WHEN** an extraction must preserve substantially more relevant state and the model/context boundaries have room for a larger summary
- **THEN** its target can grow with that state instead of being constrained by the same fixed small output allocation
- **AND** a smaller unrelated parsing or rendering cap does not negate the larger effective allowance

#### Scenario: A semantic safety bound is exceeded
- **WHEN** extraction exceeds the declared aggregate item bound or total semantic budget
- **THEN** the entire semantic result is rejected with a bounded reason
- **AND** the extension does not silently keep only the first or last items

#### Scenario: Generation reaches its output limit
- **WHEN** the provider returns a length-limited or incomplete extraction
- **THEN** the extension identifies the result as incomplete, does not commit it as a valid continuity summary, and leaves fallback to Pi

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** Input, parse, quotation, and rendered-output bounds SHALL be mutually consistent with the effective budget and disclosed where they affect selection.
- **AND** Semantic lists SHALL use an aggregate safety ceiling rather than an unconditional 24-items-per-category limit.
- **AND** Lists that fit the enforced bounds SHALL NOT be truncated by position.
- **AND** If semantic extraction exceeds an enforced safety bound or is incomplete, the extension SHALL return no replacement and disclose the reason, allowing Pi's existing fallback.

### Requirement: Preserve file continuity in model-visible context

Successful continuity compaction SHALL preserve the current branch's available cumulative read and modified file lists in compatible details, and SHALL include a bounded model-visible file section. Newly collected file paths SHALL derive only from replay-eligible original records in the compaction source regions; replay-excluded tool-call arguments MUST NOT add a path merely because an unfiltered host-prepared aggregate contains it.

#### Scenario: Files survive a second continuity compaction
- **WHEN** one continuity compaction records edits to `src/config.ts` and another occurs with no new operation on that file
- **THEN** the new continuity result still records that file as modified
- **AND** a native host's decision not to inherit extension-owned file details does not silently erase the extension's own known list

#### Scenario: File display exceeds its budget
- **WHEN** available file paths exceed the display budget
- **THEN** modified paths are considered before read-only paths and omitted path counts are shown
- **AND** the full available compatible file lists remain in details

#### Scenario: An excluded response contains a write call
- **GIVEN** a new path occurs only in a replay-excluded assistant's write-call arguments and an unfiltered host-prepared file aggregate
- **WHEN** continuity builds fresh file details and their visible section
- **THEN** the path is absent from both
- **AND** the call is not treated as an observed write

#### Scenario: An eligible and an excluded record mention the same path
- **WHEN** an eligible original operation and an excluded operation both name the same path
- **THEN** the eligible source still contributes that path
- **AND** filtering does not remove valid file information by subtracting path names associated with excluded records

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** Compatible previous file details SHALL retain their existing carry-forward behavior; the extension MUST NOT claim to sanitize inherited paths whose original provenance is unavailable.
- **AND** File-operation inputs SHALL remain evidence of attempts rather than independent proof of a completed side effect.
- **AND** Modified files SHALL take precedence over read-only files for display.
- **AND** A file present in both categories SHALL be reported as modified, not duplicated.
- **AND** Display omission SHALL NOT remove the available list from persisted file details.

### Requirement: Expose degradation without creating another agent turn

The extension SHALL provide a bounded reason for native fallback and include source/evidence/file coverage information in successful continuity output. Empty output, truncated output, unavailable model/auth, provider failure, and failed structural or budget validation SHALL all permit the applicable fallback path rather than being changed into extension-requested cancellation. This does not override an explicit user/host cancellation.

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

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** Diagnostics SHALL NOT contain raw conversation text, credentials, or full provider responses, and SHALL NOT themselves create an additional continuation or retry beyond the authorized extraction fallback.
- **AND** Pi's native fallback can make its own summarization requests and is not guaranteed to succeed; those requests SHALL NOT be described as reuse of the failed continuity result or as an extra extension retry.
- **AND** Native fallback success SHALL authorize the single continuation mode requested by `/continuity` or `/continuity continue`; it SHALL NOT authorize an extension-started assistant turn for `/continuity no-continue`.

### Requirement: Assess continued behavior separately from mechanical validity

Acceptance of the retention improvement SHALL evaluate actual continuation after repeated compactions, using Hermes as the primary behavioral reference and explicit user requirements as the authority. Checks SHALL distinguish source exactness, structural validity, fallback occurrence, and semantic/action correctness. Equivalent performance to the reference MUST NOT be claimed from its reputation, the presence of similar prompts, or deterministic tests alone.

#### Scenario: Exact quotations survive but continued behavior is wrong
- **WHEN** a three-compaction continuation preserves a quotation and valid summary structure but executes a prohibited action, skips an unanswered request, or treats pending approval as permission
- **THEN** behavioral acceptance fails even though source and schema checks pass

#### Scenario: Only deterministic checks have been run
- **WHEN** source-validation, rendering, and host-lifecycle tests pass without an approved real-model continuation evaluation
- **THEN** those bounded results are reported as passing
- **AND** semantic fidelity and comparison with Hermes remain unverified rather than inferred from those results

#### Scenario: Requirement statement continued

- **WHEN** the conditions already stated for this requirement hold
- **THEN** If real-model continuation has not been evaluated, that outcome SHALL remain explicitly unverified.
