import { WorkflowCheckError, type CheckFailure } from './workflow-checks';
import { executeWorkflowStep, workflowStepId, workflowStepName, outputFormat, parseRecipe, type Recipe } from "./workflows";
export const BATCH_FILE_LIMIT = 20;
export const BATCH_INPUT_BYTES = 2 * 1024 * 1024;
export const BATCH_TOTAL_BYTES = 16 * 1024 * 1024;
export const BATCH_OUTPUT_BYTES = 4 * 1024 * 1024;
export const BATCH_ZIP_BYTES = 32 * 1024 * 1024;
export type BatchFailure = { stepIndex: number; step: string; check?: CheckFailure };
export class BatchWorkflowError extends Error {
  constructor(message: string, public readonly failure: BatchFailure) { super(message); this.name = 'BatchWorkflowError'; }
}
export type BatchOutput = { output: string; format: string; bytes: number; durationMs: number; checksPassed: number };
export function validateWorkflowFiles(files: readonly { size: number }[]) {
  if (!files.length || files.length > BATCH_FILE_LIMIT) throw new Error("Choose 1–20 local text files.");
  if (files.some(file => !Number.isSafeInteger(file.size) || file.size < 1 || file.size > BATCH_INPUT_BYTES)) throw new Error("Each input must be nonempty and no larger than 2 MiB.");
  if (files.reduce((sum, file) => sum + file.size, 0) > BATCH_TOTAL_BYTES) throw new Error("The batch input total must be no larger than 16 MiB.");
}
export async function runWorkflowFile(recipe: Recipe, input: string, signal?: AbortSignal): Promise<BatchOutput> {
  const clean = parseRecipe(JSON.stringify(recipe));
  if (input.length > 1_000_000 || new TextEncoder().encode(input).byteLength > BATCH_INPUT_BYTES || input.includes("\0")) throw new Error("Use UTF-8 text up to 1,000,000 characters / 2 MiB, without binary NUL bytes.");
  const started = Date.now(); let current = input;
  for (let index = 0; index < clean.steps.length; index++) {
    if (signal?.aborted) throw new Error("Batch processing cancelled.");
    try {
      current = await executeWorkflowStep(clean.steps[index], current, {}, signal);
      if (current.length > BATCH_OUTPUT_BYTES || new TextEncoder().encode(current).byteLength > BATCH_OUTPUT_BYTES) throw new Error("Step output exceeds the 4 MiB per-file result limit.");
    } catch (cause) { throw new BatchWorkflowError(`Step ${index + 1} (${workflowStepName(clean.steps[index])}): ${cause instanceof Error ? cause.message : "Processing failed."}`, { stepIndex: index, step: workflowStepId(clean.steps[index]), ...(cause instanceof WorkflowCheckError ? { check: cause.failure } : {}) }); }
  }
  if (signal?.aborted) throw new Error("Batch processing cancelled.");
  return { output: current, format: outputFormat(clean), bytes: new TextEncoder().encode(current).byteLength, durationMs: Date.now() - started, checksPassed: clean.steps.filter(step => typeof step !== 'string').length };
}
export function workflowOutputName(name: string, index: number, format: string): string {
  const extensions: Record<string, string> = { json: "json", "json-array": "json", csv: "csv", tsv: "tsv", yaml: "yaml", xml: "xml", toml: "toml", html: "html", markdown: "md", typescript: "ts", sql: "sql" };
  const basename = name.replace(/\.[^.]*$/, "").replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80) || "result";
  return `${String(index + 1).padStart(2, "0")}-${basename}.${extensions[format] ?? "txt"}`;
}
export async function workflowArchive(items: readonly { name: string; output: string }[]): Promise<Uint8Array> {
  if (!items.length || items.length > BATCH_FILE_LIMIT) throw new Error("No successful results to download.");
  const { zipSync, strToU8 } = await import("fflate");
  const files: Record<string, Uint8Array> = Object.create(null); let total = 0;
  for (const item of items) {
    if (!/^[a-zA-Z0-9_.-]+$/.test(item.name) || item.name.startsWith(".") || Object.hasOwn(files, item.name)) throw new Error("Output filenames must be unique safe names.");
    const bytes = strToU8(item.output); total += bytes.length;
    if (bytes.length > BATCH_OUTPUT_BYTES || total > BATCH_ZIP_BYTES) throw new Error("ZIP results are limited to 4 MiB each and 32 MiB total. Download results individually or use a smaller batch.");
    files[item.name] = bytes;
  }
  return zipSync(files, { level: 6 });
}

export function workflowOutputMime(format: string): string {
  return ({ json: "application/json", "json-array": "application/json", csv: "text/csv", tsv: "text/tab-separated-values", yaml: "application/yaml", xml: "application/xml", toml: "application/toml", html: "text/html", markdown: "text/markdown", sql: "application/sql" } as Record<string, string>)[format] ?? "text/plain;charset=utf-8";
}
