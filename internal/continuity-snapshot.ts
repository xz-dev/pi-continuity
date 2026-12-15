import { createHash, randomBytes } from "node:crypto";
import { closeSync, mkdirSync, openSync, readFileSync, rmSync, writeSync } from "node:fs";
import { join } from "node:path";
import { isReplayEligible } from "./continuity-eligibility.js";

export interface SessionSnapshot {
	readonly lines: readonly string[];
	readonly entries: number;
	readonly digest: string;
	readonly path: string;
	remove(): void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Keep header identity only. Session headers can carry the working directory and a parent
 * session file path; neither is needed to read the frozen branch.
 */
function snapshotHeader(header: unknown, id: string): Record<string, unknown> {
	const source = isRecord(header) ? header : {};
	const head: Record<string, unknown> = { type: "session" };
	for (const key of ["version", "id", "timestamp"] as const) if (source[key] !== undefined) head[key] = source[key];
	return { version: 3, id, timestamp: new Date().toISOString(), ...head, snapshot: true };
}

/**
 * Apply the continuity admission rule: messages that are not replay-eligible keep their
 * position and identity but not their content, matching ordinary extraction.
 */
function snapshotEntry(entry: unknown): unknown {
	if (!isRecord(entry) || entry.type !== "message" || !isRecord(entry.message)) return entry;
	if (isReplayEligible(entry.message as never)) return entry;
	return { type: entry.type, id: entry.id, parentId: entry.parentId, timestamp: entry.timestamp, message: { role: entry.message.role }, excluded: true };
}

/** Write one private JSONL snapshot. Later mutation of the inputs does not change the file. */
export function createSessionSnapshot(header: unknown, entries: readonly unknown[], directory: string): SessionSnapshot | undefined {
	let root: string | undefined;
	try {
		mkdirSync(directory, { recursive: true, mode: 0o700 });
		// One private directory per snapshot: concurrent snapshots never remove each other's parent.
		const id = randomBytes(16).toString("hex");
		mkdirSync(join(directory, id), { mode: 0o700 });
		root = join(directory, id);
		const path = join(root, "branch.jsonl");
		const body = [JSON.stringify(snapshotHeader(header, id)), ...entries.map((entry) => JSON.stringify(snapshotEntry(entry)))].join("\n") + "\n";
		const fd = openSync(path, "wx", 0o600);
		try { writeSync(fd, body); } finally { closeSync(fd); }
		const bytes = readFileSync(path);
		const owned = root;
		return {
			path,
			lines: bytes.toString("utf8").split("\n").filter((line) => line.length > 0),
			entries: entries.length,
			digest: createHash("sha256").update(bytes).digest("hex"),
			remove() {
				try { rmSync(owned, { recursive: true, force: true }); } catch { /* cleanup must not replace the extraction result */ }
			},
		};
	} catch {
		if (root) try { rmSync(root, { recursive: true, force: true }); } catch { /* bounded best-effort cleanup */ }
		return undefined;
	}
}
