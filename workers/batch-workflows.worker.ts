/// <reference lib="webworker" />
import { runWorkflowFile, workflowArchive, BatchWorkflowError } from "@/lib/workbench/batch-workflows";
import type { Recipe } from "@/lib/workbench/workflows";
type Request = { action: "run"; recipe: Recipe; file: File } | { action: "zip"; items: { name: string; output: string }[] };
self.onmessage = async (event: MessageEvent<Request>) => {
  try {
    const request = event.data;
    if (request.action === "zip") { const bytes = await workflowArchive(request.items); self.postMessage({ bytes }, [bytes.buffer]); return; }
    if (!request.file.size || request.file.size > 2 * 1024 * 1024) throw new Error("Input must be nonempty and no larger than 2 MiB.");
    const text = new TextDecoder("utf-8", { fatal: true }).decode(await request.file.arrayBuffer());
    self.postMessage({ result: await runWorkflowFile(request.recipe, text) });
  } catch (cause) { self.postMessage({ error: cause instanceof Error ? cause.message : "Local batch processing failed.", ...(cause instanceof BatchWorkflowError ? { failure: cause.failure } : {}) }); }
};
