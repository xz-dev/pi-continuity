import { createHash, randomBytes } from "node:crypto";
import { closeSync, mkdirSync, openSync, readFileSync, rmdirSync, rmSync, writeSync } from "node:fs";
import { join } from "node:path";

export interface SessionSnapshot {
	readonly lines: readonly string[];
	readonly entries: number;
	readonly digest: string;
	readonly path: string;
	remove(): void;
}

/** Write one private JSONL snapshot. Later mutation of the inputs does not change the file. */
export function createSessionSnapshot(header: unknown, entries: readonly unknown[], directory: string): SessionSnapshot | undefined {
	try {
		const id = randomBytes(16).toString("hex");
		mkdirSync(directory, { recursive: true, mode: 0o700 });
		const path = join(directory, `${id}.jsonl`);
		const head = header ?? { type: "session", version: 3, id, timestamp: new Date().toISOString(), snapshot: true };
		const body = [JSON.stringify(head), ...entries.map((entry) => JSON.stringify(entry))].join("\n") + "\n";
		const fd = openSync(path, "wx", 0o600);
		try { writeSync(fd, body); } finally { closeSync(fd); }
		const bytes = readFileSync(path);
		return {
			path,
			lines: bytes.toString("utf8").split("\n").filter((line) => line.length > 0),
			entries: entries.length,
			digest: createHash("sha256").update(bytes).digest("hex"),
			remove() {
				try { rmSync(path, { force: true }); rmdirSync(directory); } catch { /* cleanup must not replace the extraction result */ }
			},
		};
	} catch {
		return undefined;
	}
}
