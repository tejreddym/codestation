"use client";
import { useEffect, useRef, useState } from "react";
import { loadSavedRecipes, parseRecipe, type Recipe, type SavedRecipe } from "@/lib/workbench/workflows";
import { validateWorkflowFiles, workflowOutputName, workflowOutputMime, BATCH_ZIP_BYTES, type BatchOutput, type BatchFailure, BatchWorkflowError } from "@/lib/workbench/batch-workflows";
import { Button } from "./ui/Button";
import { downloadBlob } from "./ui/useDownload";
import ui from "./ui/ui.module.css";
type Item = { file: File; status: "ready" | "running" | "success" | "error" | "cancelled"; result?: BatchOutput; error?: string; failure?: BatchFailure };
export default function BatchWorkflowRunner({ recipe, onRecipeChange }: { recipe: Recipe; onRecipeChange: (recipe: Recipe) => void }) {
  const [items, setItems] = useState<Item[]>([]), [busy, setBusy] = useState(false), [message, setMessage] = useState("");
  const [saved, setSaved] = useState<SavedRecipe[]>([]), [selection, setSelection] = useState("");
  const revision = useRef(0), worker = useRef<Worker | null>(null), pending = useRef<((message: string) => void) | null>(null);
  const currentItems = useRef(items); currentItems.current = items;
  function abort() { revision.current++; const cancel = pending.current; pending.current = null; cancel?.("Batch processing cancelled."); worker.current?.terminate(); worker.current = null; }
  useEffect(() => {
    const refresh = () => setSaved(loadSavedRecipes()); refresh(); window.addEventListener("focus", refresh); window.addEventListener("codestation-recipes-change", refresh);
    return () => { abort(); window.removeEventListener("focus", refresh); window.removeEventListener("codestation-recipes-change", refresh); };
  }, []);
  function request<T>(payload: unknown): Promise<T> {
    return new Promise((resolve, reject) => {
      let next: Worker;
      try { next = new Worker(new URL("../workers/batch-workflows.worker.ts", import.meta.url), { type: "module" }); } catch { reject(new Error("Batch mode requires local Web Worker support.")); return; }
      worker.current = next; let settled = false;
      const finish = (error?: string, value?: T, failure?: BatchFailure) => { if (settled) return; settled = true; clearTimeout(timer); next.terminate(); if (worker.current === next) worker.current = null; pending.current = null; if (error) reject(failure ? new BatchWorkflowError(error, failure) : new Error(error)); else resolve(value!); };
      const timer = setTimeout(() => finish("Local batch work exceeded 45 seconds. Retry with a smaller file."), 45000);
      pending.current = message => finish(message);
      next.onmessage = event => event.data.error ? finish(event.data.error, undefined, event.data.failure) : finish(undefined, (event.data.result ?? event.data.bytes) as T);
      next.onerror = () => finish("The local worker failed. Retry this file or choose a smaller input.");
      try { next.postMessage(payload); } catch { finish("Could not transfer the file to the local worker."); }
    });
  }
  function choose(files: File[]) {
    abort(); setBusy(false); setItems([]); setMessage("");
    try { validateWorkflowFiles(files); setItems(files.map(file => ({ file, status: "ready" }))); } catch (cause) { setMessage((cause as Error).message); }
  }
  async function run(indices: number[]) {
    if (busy || !indices.length) return;
    let clean: Recipe; try { clean = parseRecipe(JSON.stringify(recipe)); } catch (cause) { setMessage((cause as Error).message); return; }
    abort(); const version = revision.current; setBusy(true); setMessage("Processing files locally, one at a time…");
    const snapshot = currentItems.current;
    let retainedBytes = snapshot.reduce((sum, item, index) => sum + (!indices.includes(index) && item.status === "success" ? item.result?.bytes ?? 0 : 0), 0);
    for (const index of indices) {
      if (version !== revision.current) return;
      const item = snapshot[index]; if (!item) continue;
      setItems(previous => previous.map((row, position) => position === index ? { file: row.file, status: "running" } : row));
      try {
        const result = await request<BatchOutput>({ action: "run", recipe: clean, file: item.file });
        if (version !== revision.current) return;
        if (retainedBytes + result.bytes > BATCH_ZIP_BYTES) throw new Error("Successful results exceed the 32 MiB batch memory limit. Use a smaller batch.");
        retainedBytes += result.bytes;
        setItems(previous => previous.map((row, position) => position === index ? { ...row, status: "success", result, error: undefined } : row));
      } catch (cause) {
        if (version !== revision.current) return;
        setItems(previous => previous.map((row, position) => position === index ? { ...row, status: "error", result: undefined, error: (cause as Error).message, ...(cause instanceof BatchWorkflowError ? { failure: cause.failure } : {}) } : row));
      }
    }
    if (version === revision.current) { setBusy(false); setMessage("Batch finished. Successful files are ready; failed files can be replaced and retried independently."); }
  }
  async function archive() {
    if (busy) return;
    abort(); const version = revision.current; setBusy(true); setMessage("Building ZIP locally…");
    try {
      const entries = items.flatMap((item, index) => item.status === "success" && item.result ? [{ name: workflowOutputName(item.file.name, index, item.result.format), output: item.result.output }] : []);
      const bytes = await request<Uint8Array>({ action: "zip", items: entries });
      if (version !== revision.current) return;
      downloadBlob(new Blob([new Uint8Array(bytes)], { type: "application/zip" }), "workflow-results.zip"); setMessage(`ZIP contains ${entries.length} successful result files. Failed inputs are excluded.`);
    } catch (cause) { if (version === revision.current) setMessage((cause as Error).message); }
    finally { if (version === revision.current) setBusy(false); }
  }
  async function replace(index: number, file: File) {
    if (busy) return;
    try { validateWorkflowFiles(items.map((item, position) => position === index ? file : item.file)); setItems(previous => previous.map((item, position) => position === index ? { file, status: "ready" } : item)); setMessage("Replacement loaded. Retry this file to process it with the same recipe."); }
    catch (cause) { setMessage((cause as Error).message); }
  }
  const successCount = items.filter(item => item.status === "success").length;
  return <section id="batch-workflow" className="workbench-panel" aria-labelledby="batch-workflow-title">
    <h2 id="batch-workflow-title">Batch workflow execution</h2>
    <p>Run the current pipeline on multiple JSON, CSV or UTF-8 text files. All files use the starting format <strong>{recipe.source}</strong>. Changing the pipeline clears this queue. Inputs and results stay in memory.</p>
    <div className="actions"><label className={ui.field}>Saved recipe for batch<select className={ui.control} value={selection} disabled={busy} onChange={event => setSelection(event.target.value)}><option value="">Choose a saved recipe</option>{saved.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><Button disabled={busy || !selection} onClick={() => { const item = saved.find(row => row.id === selection); if (item) { try { onRecipeChange(parseRecipe(JSON.stringify(item.recipe))); } catch { setMessage("This saved recipe is invalid. Repair it before running."); } } }}>Use saved recipe</Button><Button disabled={busy} onClick={() => setSaved(loadSavedRecipes())}>Refresh recipes</Button></div>
    <label className={ui.field}>Batch input files<input type="file" multiple accept=".json,.csv,.txt,.tsv,.yaml,.yml,.xml,.toml,.md,.html,text/*,application/json" disabled={busy} onChange={event => { choose(Array.from(event.target.files ?? [])); event.target.value = ""; }} /></label>
    <p className={ui.hint}>Up to 20 nonempty UTF-8 files, 2 MiB each / 16 MiB total and 1,000,000 characters per file. Results: 4 MiB per file / 32 MiB per ZIP. No automatic format guessing.</p>
    <div className="actions"><Button variant="primary" disabled={busy || !items.length} onClick={() => void run(items.map((_, index) => index))}>Run batch</Button><Button disabled={busy || !items.some(item => ["error", "cancelled", "ready"].includes(item.status))} onClick={() => void run(items.flatMap((item, index) => ["error", "cancelled", "ready"].includes(item.status) ? [index] : []))}>Retry unfinished files</Button><Button disabled={busy || !successCount} onClick={() => void archive()}>Download successful results ZIP</Button>{busy && <Button onClick={() => { abort(); setBusy(false); setItems(previous => previous.map(item => item.status === "running" ? { ...item, status: "cancelled" } : item)); setMessage("Batch cancelled. Completed results are kept; unfinished files can be retried."); }}>Cancel batch</Button>}<Button onClick={() => { abort(); setBusy(false); setItems([]); setMessage(""); }}>Clear batch</Button></div>
    {message && <p role="status">{message}</p>}{!!items.length && <p>{successCount} of {items.length} files succeeded.</p>}
    <ol className="batch-workflow-list">{items.map((item, index) => <li key={index} aria-label={`Batch file ${index + 1}: ${item.file.name}`}><h3>{item.file.name}</h3><p>Status: <strong>{item.status}</strong>{item.result && ` · ${item.result.durationMs} ms · ${item.result.checksPassed ?? 0} checks passed`}</p>{item.error && <p role="alert">{item.error}</p>}<div className="actions"><Button size="sm" disabled={busy || item.status === "running"} onClick={() => void run([index])}>Retry file {index + 1}</Button>{item.result && item.status === "success" && <Button size="sm" onClick={() => downloadBlob(item.result!.output, workflowOutputName(item.file.name, index, item.result!.format), workflowOutputMime(item.result!.format))}>Download result {index + 1}</Button>}<label className={ui.field}>Replace input for file {index + 1}<input type="file" disabled={busy} onChange={event => { const file = event.target.files?.[0]; if (file) void replace(index, file); event.target.value = ""; }} /></label></div></li>)}</ol>
  </section>;
}
