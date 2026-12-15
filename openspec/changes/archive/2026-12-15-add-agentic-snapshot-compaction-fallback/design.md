## Context

See `proposal.md` for why this change exists and the three spec deltas for the required behavior.

Today `session_before_compact` builds one extraction prompt from the host preparation, optionally summarizes the latest model step, then makes up to three single-shot `submit_continuity` attempts. Capacity failures return no replacement. The host then runs native compaction, which can itself stop with `stopReason === "length"` and fail the whole operation.

The replacement must be decided before that native call. `session_compact_failed` is only a cleanup/notification hook. The extraction agent must never receive `ctx.sessionManager.getSessionFile()` or any other live transcript path. A snapshot can be built for both file-backed and in-memory sessions from `event.branchEntries` plus `ctx.sessionManager.getHeader()`.

The command reversal intentionally overrides the compact-only default chosen by `2026-09-13-manual-compaction-only` and `2026-09-13-add-continuity-continue`. Existing request identity, cancellation state, stale-callback guards, and the hidden `pi-continuity/continue` message stay in place.

## Goals / Non-Goals

**Goals:**

- Recover extraction when one complete-history request cannot fit input capacity or its output stops at the length limit.
- Keep exploration inside the current extension and provider-neutral `stream` seam, with hard request, read, and cancellation bounds.
- Reuse the current six-field tool, evidence selection, rendering, usage disclosure, and compaction result contract.
- Make command intent explicit: bare and `continue` resume after commit; `no-continue` never does.

**Non-Goals:**

- Do not guarantee that a real model selects the right evidence or produces a semantically better summary.
- Do not add a second model/provider, shell, editor, network tool, arbitrary file tool, scheduler, configuration system, or persistent task state.
- Do not retry cancellation, authentication, missing-model, schema, provenance, or render-budget failures through the agent.
- Do not change Pi's ownership of ordinary `/compact`, threshold/overflow scheduling, or native compact-and-retry.

## Decisions

### 1. Classify capacity failure before native fallback

Ordinary extraction remains the first path. Its result needs a small classification rather than the current collapsed `undefined`:

- `input-budget`, provider context/request overflow, and `stopReason === "length"` are capacity failures and may start the agent.
- `cancelled`, `missing-model`, `auth-unavailable`, `model-error`, `invalid-schema`, `invalid-boundary`, `semantic-budget`, and `render-budget` do not.

Use pi-ai `isContextOverflow(message, contextWindow)` for provider overflow. Do not add a local regex catalog. If classification itself is uncertain, do not call it overflow.

The agent runs in the same `session_before_compact` handler. Success returns the normal compaction replacement. Agent failure returns no replacement, preserving Pi's native attempt. Returning cancellation remains reserved for an actual abort.

### 2. Freeze one branch into a private JSONL file

Before the first agent request, write one JSONL file from the event state:

1. `ctx.sessionManager.getHeader()` when available, otherwise one synthetic snapshot header that records snapshot identity and time without claiming a transcript existed.
2. Every entry in `event.branchEntries`, in order, exactly as supplied by the host.

The file is the agent's only session artifact. It uses a unique unpredictable name under the private agent directory, mode `0o600`, and is opened read-only by host tools after the write. The implementation does not append, rewrite, or truncate it. Removal happens in the agent attempt's `finally`, before native compaction. Cleanup failure is reported without transcript text or the snapshot path and does not change the extraction result.

This is safer than copying `getSessionFile()`: the live file can change, an in-memory session may not have one, and the full file can contain sibling branches. `branchEntries` is the branch Pi already selected for this compaction.

### 3. Use a host-owned read loop, not another Pi session

The loop calls the existing injected `stream` function. Each call gets the authorized model and credentials, `cacheRetention: "none"`, a fresh `uuidv7()` routing identifier, the compaction abort signal, and an explicit output allowance. No Pi subprocess, `pi.sendMessage`, or current-session tool loop is used.

The model sees three host-owned tools:

- `scan_snapshot`: returns bounded metadata for a line window: line number, entry id/parent id, type, role, timestamp, and serialized size. It returns no raw content.
- `read_snapshot`: returns one bounded raw line range after host checks for snapshot bounds, line count, bytes, and estimated tokens.
- `submit_continuity`: the existing continuity tool and schema.

There is no shell, edit, write, delete, network, or model-selected path. Tool arguments are schema-validated locally. Invalid or oversized reads return a bounded tool error. The host tracks cumulative lines, bytes, and estimated tokens and stops reads when the budget is exhausted.

The loop has a fixed maximum number of model rounds. At the last round, or when the read budget is exhausted, the host sends one finalization instruction and accepts only `submit_continuity`. Ordinary prose never succeeds. Valid submission re-enters the current `selectEvidence`, semantic, file, and render pipeline. Invalid submission is agent failure, not a second agent retry class.

### 4. Treat output length as a bounded fallback, not proof of recovery

A snapshot reduces input pressure. It does not by itself make the final six-field response fit the model's output cap. The first implementation therefore uses the same structured submission and a bounded output allowance. It does not split the final continuity object across several model responses or invent a new summary schema.

The first fallback test must reproduce the observed failure shape: ordinary extraction returns `stopReason === "length"`, then a faux provider drives scan/read/submit and proves whether the valid submission path can complete. If that submission is itself length-limited, the agent exits to native compaction and reports agent failure. Raising the cap or changing the submission contract is a separate design decision.

### 5. Preserve the current progress machine and command identity

Progress remains one transient widget and one process-local state machine. Add an `exploring` phase for host snapshot scan/read work between model rounds. Existing `prepared`, `receiving`, `rendering`, and terminal `leave` behavior stays unchanged. Exploration lines contain phase, bounds, and elapsed time only; no snapshot content or path.

The command parser accepts only `""`, `continue`, and `no-continue`. The first two set `continueAfterCommit`; the third clears it. The unique pending request object remains the ownership token for completion, cancellation, and stale callbacks. No new message type or scheduler is needed.

### 6. Keep constants behind named internal bounds

The design fixes the safety properties but not magic numbers. Implementation chooses and tests named constants for maximum rounds, per-read lines/bytes/tokens, cumulative read budget, scan-window size, and per-round output allowance. Changing a constant must not change the externally visible contract: bounds are enforced, exhaustion is disclosed, and bounds are not described as complete semantic coverage.

## Risks / Trade-offs

- **The original length failure may recur on final submission.** → The MVP proves the control flow with a faux provider and explicitly falls back when the final tool call is truncated. It does not claim the snapshot solves output overflow.
- **Several agent rounds can cost more and still fail.** → Capacity-only triggering, hard round/read limits, one-off cache-write suppression, and native fallback limit the blast radius.
- **Snapshot cleanup can fail.** → Cleanup is best-effort, path/content-free in diagnostics, and independent from commit success. The file permissions and private directory limit exposure.
- **Branch entries are host-supplied and may contain untrusted text.** → Snapshot content is framed as data; tools expose no execution path; submission still passes local provenance checks.
- **Bare `/continuity` becomes a behavior change.** → `no-continue` preserves the old compact-only outcome, tests cover both modes, and README states the break explicitly.
- **Native fallback can still continue in bare/`continue` mode.** → This preserves current continuation ownership: command mode, not extraction success, decides whether one post-commit turn starts. Diagnostics must not call native output source-verified.

## Migration Plan

Ship as two reviewable slices. Slice one reverses command defaults and tests only command/lifecycle behavior. Slice two adds classification, snapshot, agent loop, progress phase, and fallback tests. README and delta specs are updated with the code they describe.

Rollback of slice two removes the capacity dispatch and leaves ordinary extraction plus native fallback intact. Rollback of slice one restores empty-argument compact-only behavior. Neither slice changes persisted continuity schema, dependencies, package version, or Pi host code.

No transcript migration is required. Old compaction entries remain readable, and new agent metadata is additive. Sync and archive only after implementation verification and separate user authorization.

## Open Questions

- Exact numeric bounds can be selected during implementation from the existing context, reserve, and generation allowances. They are test inputs, not product decisions.
- Whether a future change should add a narrower final-output strategy is deferred until the faux length-limit reproduction shows that valid `submit_continuity` output itself cannot fit.
