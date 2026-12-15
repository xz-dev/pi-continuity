export interface PrepareHostOptions {
	source: string;
	label: string;
	sha: string;
	cacheRoot: string;
	/** Test seam: returns a directory holding the model data for the host AI version. */
	modelDataSource?: (version: string, workRoot: string, env: NodeJS.ProcessEnv) => Promise<string>;
}

export function prepareHost(options: PrepareHostOptions): Promise<string>;

/** When the host starts threshold compaction for a run that ends above the threshold. */
export type ThresholdScheduling = "after-run" | "next-request";

export function hostThresholdScheduling(hostRoot: string): Promise<ThresholdScheduling>;

export function runPiContinuityHostE2E(options: { source: string; label: string }): Promise<string>;
