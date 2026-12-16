# pi-continuity

`pi-continuity` gives [Pi](https://github.com/earendil-works/pi) a six-field continuity summary and a bounded selection of original user quotations when it compacts a session.

The model proposes what to retain. Code verifies each selected quotation against raw user text and copies it exactly into the summary Pi uses for a later explicit request. This protects **selected, validated, retained spans** from paraphrasing; it does not guarantee selection of every important instruction or correct behavior by a later model request.

## Compatibility and installation

Version 0.2.0 requires Node.js 22.19.0 or newer and Pi 0.82.0 or newer. Unit tests use pinned Pi 0.85.1 development packages; the host verification below identifies the specific revisions tested, not a guarantee about every future release.

```sh
pi install git:github.com/xz-dev/pi-continuity
```

Or:

```sh
pi install https://github.com/xz-dev/pi-continuity
```

Update the installed package:

```sh
pi update --extensions
```

## Two features, unchanged ownership

### Manual compaction

```text
/continuity
/continuity continue
/continuity no-continue
```

`/continuity` and `/continuity continue` compact and resume. Pi's manual compaction flow aborts and settles active work, as its built-in `/compact` does. After a successful continuity or native-fallback commit, the extension appends one hidden continuation message and starts one assistant turn from the committed context. This starts a turn; it does not override retained constraints or grant approval for actions that still require confirmation.

`/continuity no-continue` is the compact-only opt-out. After a successful continuity or native-fallback commit, the session waits for the user's next input; retained `Open` or `Next` state does not authorize an assistant turn.

No other arguments are supported; invalid input reports `Usage: /continuity [continue|no-continue]` without starting compaction. Pending duplicate commands do not create another compaction, stale callbacks cannot complete a later request, and repeated completion notifications start at most one turn. A failed or cancelled compaction never starts an assistant turn. Native fallback is not source-verified even when the continuation modes resume afterward.

If ordinary extraction cannot fit the model input, the provider reports context overflow, or output stops at the length limit, the extension first tries a bounded read-only fallback. It freezes the current branch into a private snapshot, lets the model scan and read bounded ranges, and accepts only the same continuity submission. The live session path is not given to that model. The snapshot keeps session identity but not the working directory or parent session path, and messages that ordinary extraction excludes keep only their position and role. Scan results list the same source and prior-evidence IDs that validation accepts. Submission is offered only after at least one read. A line larger than the per-read bound is returned as a marked prefix and recorded as incomplete coverage, and reads never exceed the cumulative budget. Each snapshot lives in its own private directory, which is removed when the attempt ends, including on cancellation. Cancellation, authentication failure, a missing model, and deterministic schema or render failures do not take this path. If the fallback cannot submit a valid result, Pi's native compaction remains the final attempt. Snapshot bounds and a successful fallback do not prove that the model inspected every relevant entry.

### Pi-scheduled automatic compaction

Threshold and overflow events use the same extraction:

- **Threshold:** Pi decides when to compact and whether queued work continues.
- **Overflow:** Pi owns compact-and-retry behavior.

The extension does not set thresholds or own automatic retries and queues. Ordinary `/compact` stays native. Only `/continuity` and `/continuity continue` schedule an extension-started turn; there are no checkpoint, locking, approval or artifact-state commands.

## Progress display

While extraction runs, the interactive TUI shows a transient widget above the editor: the current phase (preparing evidence, waiting for the model, receiving the summary, validating), elapsed seconds, and request/response size estimates (prompt tokens, then streamed response tokens). Nothing is persisted to the session, the summary, or any file; the widget is removed on every outcome—commit, failure with native fallback, cancellation, and compact-and-retry. Providers or gateways that buffer the whole response simply jump from waiting to the next phase instead of counting up. Print (`-p`) and JSON modes emit no progress widget; bounded failure or partial-usage warnings can still go to stderr.

## What the summary contains

The semantic state has exactly six fields:

| Field | Meaning |
| --- | --- |
| `task` | Latest unmet request, including questions, comparisons and discussion—not automatically implementation |
| `doneWhen` | Acceptance conditions |
| `constraints` | Effective limits and corrections |
| `established` | Observations and decisions supported by the history |
| `open` | Unresolved work, failures and pending approvals |
| `next` | Smallest authorized next actions; empty when no work remains |

The extraction prompt distinguishes tool attempts from observed results, completed edits from passing tests, and a plan from approval. It asks the model to reconcile older state with newer corrections and stop signals. These are instructions to a model, not semantic correctness checks.

Pi's actual summary text contains the six semantic sections, **Original user evidence**, **Files**, **Retention coverage**, then one **Latest model step** recap. User quotations and file paths are JSON-escaped; decoding a quotation recovers its exact original text, including newlines, quotes and indentation. Putting data only in compaction `details` would not make it visible to a later explicit model request, so retained evidence and displayed files are rendered into the summary itself.

### Source eligibility

Fresh history, split-turn prefixes, latest-step recaps, new file paths and content-derived budgets share one admission rule. The host's public `convertToLlm` handles context-excluded executions; a small local predicate mirrors Pi's whole-message exclusions for assistant `error`/`aborted` responses, even when they contain partial text or tool calls. Actual failed tool results and eligible `length` replies remain sources. Empty messages are also excluded, except actual tool results and content carrying tool calls, required signatures or unknown blocks. Hidden reasoning and signatures still are not exposed in textual projections.

Native comparison tests cover the pinned Pi 0.85.1 development packages and the fixed cached upstream/xz-dev 1.10.0 hosts listed below. Continuity intentionally excludes empty messages even on the older/upstream hosts that retain them; this is not exact cross-version parity. The extension uses local rules because `transformMessages` is not available through the tested extension loaders. Tests use that native converter only as a comparison, never as source evidence: its synthetic missing-result placeholders are not recorded tool outcomes. These checks are not a guarantee for every future host or custom provider.

Only fresh derivation from available originals is covered. Previous summaries and compatible file metadata are carried without retroactive sanitization. Original records, entry IDs, retained context, cut points and usage accounting are unchanged. The extension does not rerun third-party context hooks or treat ordinary removal from the retained window as a replay prohibition. Pi's independently owned native fallback retains its own behavior.

### Latest model step

The recap selects the latest **replay-eligible original** assistant response anywhere on the current branch, including before a prior compaction, plus actual tool results matched by original call ID within that response's interval. Parallel calls belong to one step. Newer `error`, `aborted` and empty responses are skipped; a newer eligible step is not replaced by an older success merely because a tool failed, results are missing or the response reached its length limit. Subsequent eligible user messages remain separate, newer context even across skipped assistant records and take precedence over historical plans. A repeated compaction with no new eligible response rebuilds from the same raw records, not the previous recap.

| Mode | Content and request cost |
| --- | --- |
| Original | Available assistant text, tool arguments and result text copied without paraphrasing when the projection fits the initial **3000 estimated-token** content budget; no extra request |
| AI summary | One auxiliary request to the current authorized model for an oversized, safely requestable step; accepted only as complete, nonempty text within the bounded output allowance |
| Excerpts | Auxiliary failure, unusable output or unsafe input size uses up to **1000 head / 2000 tail estimated tokens** from the original projection, separated by `... [middle omitted] ...` |
| Unavailable | No eligible original assistant response is present; an explicit marker replaces a fabricated recap |

The 3000-token threshold is an initial internal engineering choice, not a public setting or measured quality optimum. Scaffolding and locators consume additional shared budget. An oversized step can add one request, latency and provider cost per compaction; there is no auxiliary retry or cache across compactions. Its output has an explicit `maxTokens` allowance of at most 3000, further limited by generation headroom, and is checked locally. It has no `submit_continuity` tool. Main extraction still uses that dedicated tool and does not set `maxTokens`.

Excerpts preserve the true original tool-output tail rather than a previously truncated serialization. They omit the middle, disclose its extent, and cannot establish what happened there. The recap carries available session-file, assistant/result-entry and call locators for inspection with existing tools; it performs no automatic retrieval. Long locator lists can themselves be omitted with a disclosure. In-memory sessions have no transcript file. Hidden reasoning, signatures, non-text payloads and tool details are excluded; non-text markers do not mean their contents were inspected.

The recap persists inside the committed summary and survives reload. Pi's retained messages follow that summary in later authorized context; cut points and continuation ownership stay unchanged. The recap does not replay tools or add a separate continuation message. Assistant plans are not authorization, missing output is not success, and a valid AI recap is not a guarantee of faithful meaning or correct continuation.

### Selected original evidence

The model calls the synthesis-only `submit_continuity` tool with a schema-defined `summary/quotes/retire` envelope. Pi's shared tool validator checks that form; continuity code—not the model—then establishes provenance:

- Sources are raw user text blocks on the current branch, before `convertToLlm`, using their original block indices. Assistant output, tool results and generated summaries are not user sources.
- Selection must match one offered continuous window exactly. No trimming, whitespace normalization, gap joining or invented source paths is accepted. Offsets are absolute UTF-16 code units; invalid Unicode spans and overlong quotations are rejected, not shortened.
- Each identity is SHA-256 over `JSON.stringify([entryId, blockIndex, start, end, copiedText])`.
- The catalogue prioritizes validated carried evidence, the latest two user messages (including kept messages), the bootstrap user message, then newly summarized user blocks newest first. Blocks up to 4000 code units are offered whole; longer blocks use head/tail windows of about 2000 each, with gaps disclosed.
- Unmentioned prior evidence carries forward. Retirement requires a valid quotation from a newer user source. A validated retirement wins over a contradictory re-selection of that same identity in the same response; no permanent tombstone is created. The validator proves source identity and ordering, **not that the model's retirement reason is semantically justified**.
- Constraints and corrections take priority under the evidence budget, followed by acceptance and task spans. Whole quotations that do not fit are omitted and counted.

A quotation is historical evidence, not fresh permission to repeat completed work or bypass approval. Zero reported mechanical omissions does **not** mean all important intent was selected.

### Persistence, files and recovery

Compaction `details` retain compatible `readFiles` and `modifiedFiles` arrays plus a version-1 `continuity` namespace containing source references and coverage counters. References contain `id`, `entryId`, `blockIndex`, `start`, `end` and `kind`; they do not duplicate quotation text or store a second semantic summary.

On another compaction or after JSONL reload, references are revalidated against the raw current branch. Missing or changed source spans are counted as unavailable. Only the **latest current-branch compaction** supplies prior continuity metadata: after a native, legacy or unknown-version entry, coverage is `rebuilt`, not borrowed from an older continuity entry. Raw user sources can still be selected anew. Initial extraction reports `initial`; recognized prior metadata reports `carried`.

Available latest-compaction file metadata is merged with read/write/edit paths derived from eligible original history and turn-prefix messages, not the host's unfiltered file aggregate. These paths describe tool-call attempts, not independently verified side effects. Inherited compatible paths lack per-record provenance and are not heuristically sanitized. Written/edited files take precedence over read-only files. Complete compatible arrays stay in `details`, while the displayed section is bounded and modified-first. Unavailable older metadata is not an independent file archive.

Coverage reports source-window/character omissions, rejected selections/retirements, evidence/file display omissions, unavailable prior references and retirements. Recovery text includes the transcript path when one exists, entry/block/span locators, and at most four omitted-source locations. In-memory sessions explicitly have no transcript file. These are recovery pointers, not automatic retrieval or a guarantee that omitted material can be recovered.

## Budgets: soft target versus safety bounds

Let `C` be the current model's context window, `R = min(C, Pi reserveTokens)`, and `G = min(R, positive model.maxTokens)` (or `R` when that model limit is unknown). Invalid context/reserve settings cause input-budget fallback.

For estimated content size `T` of the prior summary, prepared history and split-turn prefix, excluding fixed instructions and the extra catalogue:

```text
hermesTarget   = max(2000, min(floor(0.20*T), floor(0.05*C), 10000))
responseTarget = min(hermesTarget, G)
```

`responseTarget` is guidance for main extraction, not a rejection threshold. A complete result above it is accepted if it fits the safety bounds. The **main extraction request does not pass an explicit `maxTokens` option**; SDK/provider/model limits still apply, and generation is not unlimited. The optional auxiliary recap request has the bounded allowance described above.

| Bound | Value |
| --- | --- |
| Final rendered summary | `R` estimated tokens; normally 16384 |
| Raw response, before trimming | `16 * R` UTF-16 code units; normally 262144 |
| Four semantic lists combined | At most 128 items; no separate 24-item/category limit |
| Semantic scalar/list item length | No independent 2000/1000-character gates; shared bounds still apply |
| Quote proposals / retirement proposals | At most 32 each; an oversized group is rejected and counted |
| One quotation | At most 1200 UTF-16 code units |
| Source catalogue | At most 6144 estimated tokens, reduced further when input space is short |
| Evidence / displayed files | Target ceilings 1536 / 512 estimated tokens, within remaining `R` |
| Request headroom | `G + 4096`, in addition to the complete request and system prompt |

The plugin uses Pi's public token estimator, not an exact tokenizer guarantee. Main history uses Pi's public serialization, including its own tool-output limits; latest-step projection uses original branch records before those limits. Recap content/scaffolding and all later user input participate in request and rendered-summary bounds. The optional auxiliary request includes its full projection, separate later input, prompt and generation headroom. The plugin reduces the extra source catalogue rather than adding separate history slicing. Rendering preserves complete semantic state and coverage/recovery scaffolding; if the total is too large, it reduces displayed files first, then whole quotations. It does not truncate semantic lists, silently drop later corrections, or shrink the promised head/tail allocation to manufacture success. If required content cannot fit, synthesis fails with a bounded budget warning and Pi may fall back natively; that native result does not promise a latest-step recap. These constants are initial choices, not proven semantic-quality optima.

## Failure and cancellation

Ordinary auxiliary recap failure uses disclosed excerpts and can still lead to a valid continuity commit. Failed main extraction still permits native fallback even after successful auxiliary generation. Available usage from auxiliary and main/retry requests is summed. If a request fails without usage, a successful commit sets `details.continuity.usageIncomplete: true` and emits a UI warning or headless stderr warning that reported usage/cost may be underestimated. Pi's native totals do not interpret this extension flag; a displayed total is not a measured full cost in that case.

All ordinary main-extraction failures allow Pi's native fallback: unavailable model/auth, provider error, length-limited output, invalid tool arguments/schema, invalid source boundaries, and input/semantic/render budget failures. Ordinary text and raw JSON are not accepted as continuity results. When the model omits `submit_continuity`, calls a different tool, or returns multiple tool calls, the plugin re-asks at most twice; exhausting those attempts falls back natively. A named tool call with invalid arguments is not repaired or retried. Individual structurally valid but unverifiable quotations can still be rejected while a valid semantic summary is committed, with coverage counts.

An explicit host/user cancellation or provider `aborted` result is different: the extension does not intentionally fall back or continue that cancelled request. Cancellation during the auxiliary request stops before excerpts or subsequent main synthesis. A missing replacement returned alongside an already-aborted host signal is not permission to restart work.

Failures produce a bounded UI warning or one headless stderr line with a reason code. They do not create diagnostic chat messages or include raw provider errors, credentials or conversation text. Native fallback may make additional requests, has its own limits/retries, can itself fail, and does **not** guarantee source-verified retention. Conversely, a schema-valid but semantically wrong summary is not detected automatically and need not trigger fallback.

## Verification and its limits

```sh
npm test
npm run check
npm run test:e2e:upstream-pi
npm run test:e2e:xz-dev-pi
```

The host harness packs the extension, loads that package into isolated test sessions and uses a **faux provider**, not a real model. It builds the selected host through its existing root `build:offline` chain and validates the cached build. CI cache recipe and local validation use recipe 6: generated model data is not hydrated from today's live catalogs, which older host revisions cannot validate (for example `Cannot hydrate missing providers: kimi-coding`). Instead the harness packs the registry `@earendil-works/pi-ai` release matching the selected host's own AI version, copies its published model data, and runs the host's own `check:model-data` before `build:offline`. The cache manifest records that package, version and data-manifest SHA-256, so changed data invalidates the cache. `E2E_HOST_SHA` can freeze the host revision instead of resolving its current `main`.

Mechanically verified host revisions:

| Host | Pi version | Commit |
| --- | --- | --- |
| `earendil-works/pi` | 1.10.0 | `8daf8768c17a8c4fcd36abb1ad892bcd6f45c85c` |
| `xz-dev/pi` | 1.10.0 | `7ab4f24ee0262a648b7cf5fa96853aad79d941f7` |
| `earendil-works/pi` (CI pin) | 0.85.1 | `b2602be77cb7b0de45dd616407fd210daa48aa75` |
| `xz-dev/pi` (CI pin, before deferred threshold compaction) | 0.85.1 | `e88a9b4b9a26d73042defa261ab486d7c4e15093` |

The scenarios cover default and explicit compact-and-continue manual behavior, compact-only `/continuity no-continue`, explicit user-request context after compact-only commits, commit-before-continuation ordering, three compactions and fresh-extension JSONL reload, exact evidence and files in later model context, corrections, sibling isolation, native-gap reconstruction, mode-specific native fallback success/failure, cancellation, duplicate commands, auth/usage, and automatic ownership. Additional scenarios check original/AI-summary/excerpt recap persistence and reload, reselection of the same raw step across earlier compactions, exact 1000/2000 estimated-token head/tail content, unchanged host cut points, and absence of tool replay. Each host run prints a host-specific faux request receipt with phase, request kind, tools and output allowance; at the **faux response factory after SDK normalization**, main synthesis has no explicit `maxTokens`, auxiliary requests have a bounded allowance and no `submit_continuity`, and native requests retain their host-defined allowance. This is not an HTTP-wire measurement or a statement about every provider. The threshold fixture changes the model window after the host's pre-prompt check to exercise scheduling; it is not a live capacity benchmark. Threshold timing is Pi's, and the harness follows what the checked-out host documents in `packages/coding-agent/docs/compaction.md`: upstream compacts after the run that crossed the threshold, while xz-dev/pi (`patch/defer-threshold-compaction`) documents that such a run does not compact on its own and compacts before the next request. On a deferring host the fixture asserts no compaction after that run, then sends one more prompt and requires exactly one extension compaction to be committed and persisted before that request.

The [synthetic corpus](tests/fixtures/README.md) defines thirteen histories, expected source/state annotations and next-action outcomes after at least three compactions and reload. Four latest-step examples cover newly failed tests, an unanswered user decision, already completed work, and a later stop instruction. Deterministic tests validate fixture structure and mocked prompt/render delivery, not model choices. **Real-model semantic fidelity and the baseline/candidate/Hermes behavioral comparison have not been verified.** They require separately approved model access, data and cost. Wrong continuation behavior fails that evaluation even when source copying, tool-schema validation and persistence pass.

## Reference choices

The primary reference is Hermes Agent's [runtime `ContextCompressor`](https://github.com/NousResearch/hermes-agent/blob/6e2b8e070d28b1a3381a3fb290b6b8d6cce13cef/agent/context_compressor.py), pinned to `6e2b8e070d28b1a3381a3fb290b6b8d6cce13cef`: content-scaled guidance, initial/update reconciliation and bounded recovery context. This is not its offline trajectory compressor, and no Hermes database, retrieval or scheduling subsystem is imported.

[pi-continue v0.9.3](https://github.com/Tiziano-AI/pi-continue/tree/42fa058aab1f2d9bb3b7768ac304e69f18c3a1e7) is supplementary for reconciliation and message filtering. Its artifact/AGENTS state machine and fail-closed policy are not adopted. Reference-inspired design is not a measured equivalence or improvement claim.

## Security

Pi extensions have Pi's system access. Review this repository before installation. Raw stock-Pi `user` roles are a provenance convention, **not authentication against other extensions or an untrusted transcript editor**. Hashes bind the copied span to its source coordinates; they do not prove authorship, selection completeness or model obedience.

History, prior summaries, files and quotations are framed as untrusted data. Strict output validation and exact copying do not eliminate prompt injection or make the model a security boundary. The prompt asks the model not to select secrets, but that is not a secret detector: selected text is sent to the current provider and persisted in the summary. Do not include credentials or other sensitive material on the assumption that compaction will remove it.

## License

Licensed under [AGPL-3.0-only](LICENSE). Code contributed before 49c0ac5 was released under the MIT License (see [LICENSE-MIT](LICENSE-MIT)); those notices are retained.
