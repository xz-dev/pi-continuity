import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { hostThresholdScheduling } from "../scripts/lib/run-pi-continuity-host-e2e.mjs";

const roots: string[] = [];

async function hostWithDocs(text: string) {
	const root = await mkdtemp(join(tmpdir(), "pi-continuity-threshold-"));
	roots.push(root);
	await mkdir(join(root, "packages/coding-agent/docs"), { recursive: true });
	await writeFile(join(root, "packages/coding-agent/docs/compaction.md"), text);
	return root;
}

afterEach(async () => {
	await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

describe("host E2E threshold scheduling contract", () => {
	it("reads deferred next-request scheduling from the host compaction documentation", async () => {
		const root = await hostWithDocs("Pi retains a pre-request fallback. A run that ends above the\nthreshold does not compact on its own: compaction waits until the next request.\n");
		await expect(hostThresholdScheduling(root)).resolves.toBe("next-request");
	});

	it("treats hosts without the deferral sentence as compacting after the run", async () => {
		const root = await hostWithDocs("Pi also checks before a new user prompt and performs final-attempt overflow recovery after the low-level run ends.\n");
		await expect(hostThresholdScheduling(root)).resolves.toBe("after-run");
	});

	it("fails instead of guessing when the host documentation is missing", async () => {
		const root = await mkdtemp(join(tmpdir(), "pi-continuity-threshold-"));
		roots.push(root);
		await expect(hostThresholdScheduling(root)).rejects.toMatchObject({ code: "ENOENT" });
	});
});
