# Verification — add-agentic-snapshot-compaction-fallback

## Candidate and scope

- Repository `pi-continuity`, rebased onto `origin/main` `1f15a48f58dc564330be16288d00b26b41e5be0d`. The handed-off working tree is committed as `handoff baseline` (tree `11d20ef95c278ed5917959ca2332717b582af5c4`), and the follow-up commits are on top of it.
- `7d36624` is already in that base, so the series does not repeat the SDK alignment. The handoff types the snapshot fallback's auth with the SDK stream options it is forwarded to, which the aligned 0.85.1 types require.
- `/continuity` completion offers `continue` and `no-continue`. `tests/command-completions.test.ts` covers both, and completion does not compact or start a model request.
- Host-build recipe 6 replaces recipe 5 in `scripts/lib/run-pi-continuity-host-e2e.mjs`, `.github/workflows/ci.yml`, and `tests/host-e2e-cache.test.ts`. Recipe 5 copied model data from the lockfile-pinned 0.85.1 SDK and rejected every other host AI version, so it cannot build the current 1.10.0 hosts.
- `.pi/` and `.serena/` are outside this change.

## Host threshold timing (root cause of the xz-dev E2E failure)

On xz-dev/pi `7ab4f24ee0262a648b7cf5fa96853aad79d941f7`, the packed-host fixture failed with `threshold: Pi must schedule exactly one compaction` (0 plugin calls). xz-dev/pi `patch/defer-threshold-compaction` (`39bcca158`, documented in `c2638926f`, extended by `ff3e1a281`) makes the post-run check retry-only and compacts during the next request's input or request preparation. Its `packages/coding-agent/docs/compaction.md` states "A run that ends above the threshold does not compact on its own". Upstream compacts after the run and has no such sentence. The extension handles `session_before_compact` for any automatic reason and does not depend on either timing.

The harness reads the checked-out host revision's documented timing. After-run hosts keep the original strong assertions. On a next-request host the harness asserts that no compaction or extraction progress happens after the crossing run. It then sends one prompt and requires exactly one extension compaction, committed and persisted before that request. The CI-pinned xz-dev revision `e88a9b4` predates the deferral and is correctly treated as after-run.

## Review items

1. Snapshot privacy and active path: the snapshot header keeps only `type/version/id/timestamp` (no `cwd`, no `parentSession` path). Replay-ineligible messages keep their position, IDs and role but not their content. Each snapshot is written to its own random `0700` directory as a `0600` file, and the live path is never offered.
2. Evidence `sourceId` mapping: evidence is prepared before the loop, and scan metadata lists the same source windows and carried evidence IDs that validation accepts. A quote cited under another entry's source is rejected.
3. No submit before read: submission is offered only after a successful `read_snapshot`. An early submission is rejected, and the fallback ends if no read happens.
4. Over-long lines and cumulative budget: an over-long line is returned as a marked bounded prefix and recorded as incomplete coverage, and every read is capped at the remaining cumulative budget.
5. Cancellation cleanup: no further round runs after an abort, and the snapshot directory is removed.
6. Success-path reload: agentic details survive a JSONL round trip, and the next compaction carries the agentic evidence (`basis: carried`, `priorUnavailable: 0`).

The harden commit adds these tests. The full unit suite passes on that commit and on every commit after it.

## Automated gates

```sh
npm run check && npm test
git diff --check 1f15a48f58dc564330be16288d00b26b41e5be0d
OPENSPEC_TELEMETRY=0 npx @fission-ai/openspec@1.14.0 validate --specs --strict
OPENSPEC_TELEMETRY=0 npx @fission-ai/openspec@1.14.0 validate --all --strict
E2E_HOST_CACHE_RECIPE=6 E2E_HOST_SHA=<sha> npm run test:e2e:{xz-dev-pi,upstream-pi}
```

- Typecheck: exit 0. Unit tests from the recipe commit onward: 8 files, 209 tests passed. The verification and archive commits do not change runtime code or tests.
- Each commit passes `npm run check` and `npm test` on its own:
  - handoff baseline: 7 files, 200 tests
  - threshold scheduling: 8 files, 203 tests
  - verified-host docs: 8 files, 203 tests
  - harden the snapshot fallback: 8 files, 209 tests
  - published model data (recipe 6): 8 files, 209 tests
- Packed-host E2E, recipe 6, all exit 0:
  - xz-dev/pi `7ab4f24ee0262a648b7cf5fa96853aad79d941f7` (1.10.0, next-request, 47.7s)
  - earendil-works/pi `8daf8768c17a8c4fcd36abb1ad892bcd6f45c85c` (1.10.0, after-run, 46.7s)
  - CI pin xz-dev/pi `e88a9b4b9a26d73042defa261ab486d7c4e15093` (0.85.1, after-run, 32.3s)
  - CI pin earendil-works/pi `b2602be77cb7b0de45dd616407fd210daa48aa75` (0.85.1, after-run, 26.8s)
- Recipe 6 packs the registry `@earendil-works/pi-ai` release matching each host's own AI version, copies that snapshot, and the host's `check:model-data` validates it before `build:offline`.
- OpenSpec CLI 1.14.0: `validate --specs --strict` and `validate --all --strict` pass (4 specs, exit 0) on the archived tree. The same CLI reports the over-500-character requirement text as info, not as a failure.
- OpenSpec CLI 1.14.1 treats that same over-500-character text as a strict warning and exits 1. On `origin/main` before this change, `--specs --strict` already fails for `continuity-compaction` and `tool-based-continuity-extraction`. After archive it also fails `agentic-snapshot-compaction-fallback` and `compaction-progress` for the same warning. Those warnings were not edited away.
- Faux provider only: these runs check mechanics, not semantic fidelity of real models.
