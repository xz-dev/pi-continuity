import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterEach, describe, expect, it } from "vitest";

import { prepareHost } from "../scripts/lib/run-pi-continuity-host-e2e.mjs";

const execFileAsync = promisify(execFile);
const fixtures: string[] = [];
const buildCounterRoot = join(tmpdir(), "pi-continuity-host-cache-counters");

async function run(command: string, args: string[], cwd?: string) {
	return execFileAsync(command, args, { cwd, env: { ...process.env, GIT_CONFIG_NOSYSTEM: "1" } });
}

async function createHostFixture() {
	const root = await mkdtemp(join(tmpdir(), "pi-continuity-host-cache-"));
	const counters = await mkdtemp(`${buildCounterRoot}-`);
	fixtures.push(root, counters);
	const source = join(root, "source");
	await mkdir(join(source, "scripts"), { recursive: true });
	await mkdir(join(source, "packages/ai"), { recursive: true });
	await writeFile(join(source, "packages/ai/package.json"), JSON.stringify({ version: "0.85.1" }));
	await writeFile(
		join(source, "package.json"),
		JSON.stringify({
			name: "fake-pi-host",
			version: "1.0.0",
			scripts: { "check:model-data": "node scripts/output.mjs check", "build:offline": "node scripts/output.mjs all" },
		}),
	);
	await writeFile(join(source, "package-lock.json"), JSON.stringify({ name: "fake-pi-host", version: "1.0.0", lockfileVersion: 3, packages: { "": { name: "fake-pi-host", version: "1.0.0" } } }));
	await writeFile(
		join(source, "scripts/output.mjs"),
		`import { appendFile, mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
const root = resolve(import.meta.dirname, "..");
const command = process.argv[2];
const outputs = {
  check: ["data-check-count", []],
  all: ["coding-build-count", ["packages/chord/dist/index.js", "packages/chord/dist/context/index.js", "packages/telemetry/dist/index.js", "packages/tui/dist/index.js", "packages/ai/dist/index.js", "packages/ai/dist/compat.js", "packages/agent/dist/index.js", "packages/coding-agent/dist/index.js"]],
};
const [counter, files] = outputs[command];
await appendFile(resolve(process.env.E2E_FIXTURE_COUNTER_ROOT, counter), "1\\n");
for (const file of files) { await mkdir(resolve(root, file, ".."), { recursive: true }); await writeFile(resolve(root, file), "export {};\\n"); }
`,
	);
	await run("git", ["init", "-b", "main"], source);
	await run("git", ["config", "user.name", "Cache Test"], source);
	await run("git", ["config", "user.email", "cache@example.test"], source);
	await run("git", ["add", "."], source);
	await run("git", ["-c", "commit.gpgsign=false", "commit", "-m", "fixture"], source);
	const { stdout } = await run("git", ["rev-parse", "HEAD"], source);
	return { root, counters, source, sha: stdout.trim(), cacheRoot: join(root, "cache") };
}

/** Stands in for the registry package: records requested versions and writes one data snapshot. */
function publishedData(manifest = '{"snapshot":"published"}') {
	const versions: string[] = [];
	const source = async (version: string, workRoot: string) => {
		versions.push(version);
		const data = join(workRoot, "data");
		await mkdir(data, { recursive: true });
		await writeFile(join(data, ".manifest.json"), manifest);
		await writeFile(join(data, "provider.json"), "{}");
		return data;
	};
	return { versions, source };
}

async function countBuilds(root: string) {
	try {
		return (await readFile(join(root, "coding-build-count"), "utf8")).trim().split("\n").length;
	} catch {
		return 0;
	}
}

afterEach(async () => {
	await Promise.all(fixtures.splice(0).map((fixture) => rm(fixture, { recursive: true, force: true })));
});

describe("host E2E build cache", () => {
	it("rejects matching markers with a wrong HEAD or missing output and self-heals offline", async () => {
		const fixture = await createHostFixture();
		const originalCounterRoot = process.env.E2E_FIXTURE_COUNTER_ROOT;
		process.env.E2E_FIXTURE_COUNTER_ROOT = fixture.counters;
		try {
			const options = { source: fixture.source, label: "fixture/pi", sha: fixture.sha, cacheRoot: fixture.cacheRoot, modelDataSource: publishedData().source };
			const hostRoot = await prepareHost(options);
			expect(await countBuilds(fixture.counters)).toBe(1);

			const manifestPath = join(hostRoot, ".pi-continuity-host-e2e-build-v1.json");
			const matchingManifest = await readFile(manifestPath, "utf8");
			await run(
				"git",
				[
					"-c", "user.name=Cache Test",
					"-c", "user.email=cache@example.test",
					"-c", "commit.gpgsign=false",
					"commit", "--allow-empty", "-m", "wrong head",
				],
				hostRoot,
			);
			const wrongHead = (await run("git", ["rev-parse", "HEAD"], hostRoot)).stdout.trim();
			assert.notEqual(wrongHead, fixture.sha);
			const repairedHead = await prepareHost(options);
			expect((await run("git", ["rev-parse", "HEAD"], repairedHead)).stdout.trim()).toBe(fixture.sha);
			expect(await readFile(join(repairedHead, ".pi-continuity-host-e2e-build-v1.json"), "utf8")).toBe(matchingManifest);
			expect(await countBuilds(fixture.counters)).toBe(2);

			await rm(join(repairedHead, "packages/ai/dist/compat.js"));
			const repairedOutput = await prepareHost(options);
			expect(await readFile(join(repairedOutput, "packages/ai/dist/compat.js"), "utf8")).toContain("export");
			expect(await countBuilds(fixture.counters)).toBe(3);
		} finally {
			if (originalCounterRoot === undefined) delete process.env.E2E_FIXTURE_COUNTER_ROOT;
			else process.env.E2E_FIXTURE_COUNTER_ROOT = originalCounterRoot;
		}
	}, 20_000);

	it("copies the published model data for the host AI version and rebuilds when it changes", async () => {
		const fixture = await createHostFixture();
		const originalCounterRoot = process.env.E2E_FIXTURE_COUNTER_ROOT;
		process.env.E2E_FIXTURE_COUNTER_ROOT = fixture.counters;
		try {
			const published = publishedData();
			const options = { source: fixture.source, label: "fixture/pi", sha: fixture.sha, cacheRoot: fixture.cacheRoot, modelDataSource: published.source };
			const hostRoot = await prepareHost(options);
			expect(published.versions).toEqual(["0.85.1"]);
			expect(await readFile(join(hostRoot, "packages/ai/src/providers/data/.manifest.json"), "utf8")).toBe('{"snapshot":"published"}');
			const manifest = JSON.parse(await readFile(join(hostRoot, ".pi-continuity-host-e2e-build-v1.json"), "utf8"));
			expect(manifest.modelData).toEqual({
				package: "@earendil-works/pi-ai", version: "0.85.1",
				manifestSha256: createHash("sha256").update('{"snapshot":"published"}').digest("hex"),
			});
			expect((await readFile(join(fixture.counters, "data-check-count"), "utf8")).trim().split("\n")).toHaveLength(1);

			expect(await prepareHost(options)).toBe(hostRoot);
			expect(await countBuilds(fixture.counters)).toBe(1);
			await writeFile(join(hostRoot, "packages/ai/src/providers/data/.manifest.json"), '{"snapshot":"live"}');
			const rebuilt = await prepareHost(options);
			expect(await readFile(join(rebuilt, "packages/ai/src/providers/data/.manifest.json"), "utf8")).toBe('{"snapshot":"published"}');
			expect(await countBuilds(fixture.counters)).toBe(2);
		} finally {
			if (originalCounterRoot === undefined) delete process.env.E2E_FIXTURE_COUNTER_ROOT;
			else process.env.E2E_FIXTURE_COUNTER_ROOT = originalCounterRoot;
		}
	});

	it("accepts one validated winner when concurrent builders publish the same entry", async () => {
		const fixture = await createHostFixture();
		const originalCounterRoot = process.env.E2E_FIXTURE_COUNTER_ROOT;
		process.env.E2E_FIXTURE_COUNTER_ROOT = fixture.counters;
		try {
			const options = { source: fixture.source, label: "fixture/pi", sha: fixture.sha, cacheRoot: fixture.cacheRoot, modelDataSource: publishedData().source };
			const [first, second] = await Promise.all([prepareHost(options), prepareHost(options)]);
			expect(second).toBe(first);
			expect((await run("git", ["rev-parse", "HEAD"], first)).stdout.trim()).toBe(fixture.sha);
			expect(await readFile(join(first, "packages/coding-agent/dist/index.js"), "utf8")).toContain("export");
			expect(await countBuilds(fixture.counters)).toBe(2);
		} finally {
			if (originalCounterRoot === undefined) delete process.env.E2E_FIXTURE_COUNTER_ROOT;
			else process.env.E2E_FIXTURE_COUNTER_ROOT = originalCounterRoot;
		}
	});
});
