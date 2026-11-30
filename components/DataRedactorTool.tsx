"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { FieldPath, Inspection, Review, Rule, Source } from "@/lib/tools/redaction/engine";
import { useToolHandoff } from "./WorkbenchProvider";
import { loadSavedRecipes, type SavedRecipe } from "@/lib/workbench/workflows";
import { Button } from "./ui/Button";
import { Panel } from "./ui/Panel";
import { Textarea } from "./ui/controls";
import { downloadBlob } from "./ui/useDownload";
import ui from "./ui/ui.module.css";
const initial = (): Source[] => [{ id: "document-1", format: "json", input: "" }];
const pathName = (path: FieldPath) => "$" + path.map(part => part === null ? "[*]" : `[${JSON.stringify(part)}]`).join("");
const same = (rule: Rule, document: string, path: FieldPath) => rule.document === document && JSON.stringify(rule.path) === JSON.stringify(path);
const example = JSON.stringify({ customers: [{ id: 42, email: "ada@example.com", token: "example-token-not-live", name: "Ada", plan: "pro" }, { id: 42, email: "ada@example.com", token: "example-token-not-live", name: "Ada", plan: "pro" }] }, null, 2);
const groupFor = (path: FieldPath) => String(path.filter(part => part !== null).at(-1) ?? "value").toLowerCase().replace(/[^a-z0-9_]/g, "_").replace(/^[^a-z]+/, "").slice(0, 24) || "value";
export default function DataRedactorTool() {
  const [sources, setSources] = useState<Source[]>(initial);
  const [inspection, setInspection] = useState<Inspection | null>(null), [rules, setRules] = useState<Rule[]>([]);
  const [result, setResult] = useState<Review | null>(null), [reviewed, setReviewed] = useState(false);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [message, setMessage] = useState("");
  const [csvSafe, setCsvSafe] = useState(true), [recipes, setRecipes] = useState<SavedRecipe[]>([]), [recipeId, setRecipeId] = useState("");
  const worker = useRef<Worker | null>(null), revision = useRef(0), sequence = useRef(0), loads = useRef(0);
  const pending = useRef<{ id: number; resolve: (value: unknown) => void; reject: (cause: Error) => void; timer: ReturnType<typeof setTimeout> } | null>(null);
  const cancelPending = useCallback(() => { const job = pending.current; pending.current = null; if (job) { clearTimeout(job.timer); job.reject(new Error("Input changed; action cancelled.")); } }, []);
  const stop = useCallback(() => { cancelPending(); worker.current?.terminate(); worker.current = null; }, [cancelPending]);
  useEffect(() => { setRecipes(loadSavedRecipes()); return () => { revision.current = -1; loads.current = -1; stop(); }; }, [stop]);
  function invalidate(clearFields = false) {
    revision.current++; cancelPending(); worker.current?.postMessage({ id: ++sequence.current, action: "invalidate" });
    setResult(null); setReviewed(false); setBusy(false); setError(""); setMessage("");
    if (clearFields) { setInspection(null); setRules([]); }
  }
  function request<T>(payload: Record<string, unknown>): Promise<T> {
    return new Promise((resolve, reject) => {
      let next = worker.current;
      if (!next) {
        try { next = new Worker(new URL("../workers/redaction.worker.ts", import.meta.url), { type: "module" }); worker.current = next; }
        catch { reject(new Error("This tool requires local Web Worker support.")); return; }
        next.onmessage = event => { const job = pending.current; if (!job || job.id !== event.data.id) return; clearTimeout(job.timer); pending.current = null; if (event.data.error) job.reject(new Error(event.data.error)); else job.resolve(event.data.result); };
        next.onerror = () => { const job = pending.current; pending.current = null; if (job) { clearTimeout(job.timer); job.reject(new Error("The local worker failed. Aliases were reset; transform and review again.")); } worker.current?.terminate(); worker.current = null; };
      }
      const id = ++sequence.current;
      const timer = setTimeout(() => { if (pending.current?.id !== id) return; pending.current = null; worker.current?.terminate(); worker.current = null; reject(new Error("Local processing timed out. Aliases were reset; use smaller inputs and review again.")); }, 30000);
      pending.current = { id, timer, resolve: value => resolve(value as T), reject };
      try { next.postMessage({ ...payload, id }); } catch { stop(); reject(new Error("Could not send inputs to the local worker.")); }
    });
  }
  function changeSource(id: string, patch: Partial<Source>) { loads.current++; invalidate(true); setSources(previous => previous.map(source => source.id === id ? { ...source, ...patch } : source)); }
  useToolHandoff("data-redactor", input => { loads.current++; invalidate(true); setSources([{ id: "document-1", format: "json", input }]); });
  async function load(id: string, file: File) {
    changeSource(id, { input: "" }); const version = loads.current;
    try {
      if (!file.size || file.size > 1024 * 1024) throw new Error("Choose a nonempty local file up to 1 MiB.");
      const input = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
      if (version !== loads.current) return;
      if (input.length > 250000) throw new Error("Each document supports up to 250,000 characters.");
      changeSource(id, { input });
    } catch (cause) { if (version === loads.current) setError(cause instanceof Error ? cause.message : "Could not read this UTF-8 file."); }
  }
  async function act(action: "inspect" | "redact") {
    invalidate(action === "inspect"); const current = revision.current; setBusy(true);
    try {
      if (action === "inspect") { const next = await request<Inspection>({ action, sources }); if (current === revision.current) { setInspection(next); setMessage("Fields inspected locally. Choose explicit rules; suggestions are not guarantees."); } }
      else { const next = await request<Review>({ action, sources, rules, csvSafe }); if (current === revision.current) { setResult(next); setMessage("Transformation ready. Review every output and remaining data before export."); } }
    } catch (cause) { if (current === revision.current) setError((cause as Error).message); }
    finally { if (current === revision.current) setBusy(false); }
  }
  async function pack() {
    if (!result || !reviewed || result.remainingCopies || busy) return;
    const current = revision.current; setBusy(true); setError("");
    try {
      const saved = recipes.find(item => item.id === recipeId);
      const bytes = await request<Uint8Array>({ action: "pack", reviewId: result.id, reviewed: true, notes, ...(saved ? { recipe: saved.recipe } : {}) });
      if (current !== revision.current) return;
      downloadBlob(new Blob([new Uint8Array(bytes)], { type: "application/zip" }), "reviewed-reproduction.zip"); setMessage("Pack downloaded: transformed files, rules, instructions and optional workflow only. Review its contents before sharing.");
    } catch (cause) { if (current === revision.current) { setError((cause as Error).message); setReviewed(false); if (!worker.current) setResult(null); } }
    finally { if (current === revision.current) setBusy(false); }
  }
  function editRule(document: string, path: FieldPath, patch: Partial<Rule> | null) {
    invalidate(); setRules(previous => {
      const old = previous.find(rule => same(rule, document, path)); const rest = previous.filter(rule => !same(rule, document, path));
      return patch === null ? rest : [...rest, { document, path, action: "mask" as const, group: groupFor(path), ...old, ...patch }];
    });
  }
  return <div className="tool-stack">
    <Panel title="Local source documents" headingId="redaction-input-title" padded>
      <p>Prepare JSON/CSV for a reviewed reproduction. Inputs, aliases and private mappings remain in this tab’s memory. No original files or filenames are added to the export.</p>
      <p className={ui.hint}>Up to 10 documents; 250,000 characters each, 1,000,000 characters / 4 MiB combined. JSON uses strict parsing; CSV needs comma delimiters and unique headers.</p>
      {sources.map(source => <section key={source.id} className="redaction-source"><h3>{source.id}</h3><div className="actions"><label>Format for {source.id}<select className={ui.control} value={source.format} onChange={event => changeSource(source.id, { format: event.target.value as Source["format"] })}><option value="json">JSON</option><option value="csv">CSV</option></select></label><label>Local file for {source.id}<input type="file" accept=".json,.csv,.txt,application/json,text/csv,text/plain" onChange={event => { const file = event.target.files?.[0]; if (file) void load(source.id, file); event.target.value = ""; }} /></label>{sources.length > 1 && <Button size="sm" onClick={() => { loads.current++; invalidate(true); setSources(previous => previous.filter(item => item.id !== source.id)); }}>Remove {source.id}</Button>}</div><label className={ui.field}>Input for {source.id}<Textarea rows={8} maxLength={250000} value={source.input} spellCheck={false} onChange={event => changeSource(source.id, { input: event.target.value })} /></label></section>)}
      <div className="actions"><Button disabled={sources.length >= 10} onClick={() => { invalidate(true); const number = Array.from({ length: 10 }, (_, index) => index + 1).find(number => !sources.some(source => source.id === `document-${number}`))!; setSources(previous => [...previous, { id: `document-${number}`, format: "json", input: "" }]); }}>Add document</Button><Button onClick={() => { loads.current++; invalidate(true); setSources([{ id: "document-1", format: "json", input: example }]); }}>Load redaction example</Button><Button variant="primary" disabled={busy || sources.some(source => !source.input.trim())} onClick={() => void act("inspect")}>Inspect fields</Button><Button onClick={() => { loads.current++; revision.current++; stop(); setSources(initial()); setNotes(""); setRecipeId(""); setInspection(null); setRules([]); setResult(null); setReviewed(false); setBusy(false); setError(""); setMessage("Source inputs, outputs and alias references cleared from this tool."); }}>Clear session</Button></div>
    </Panel>
    {inspection && <Panel title="Choose explicit field rules" headingId="redaction-rules-title" padded>
      <p>Mask replaces selected scalar values with [REDACTED]. Remove deletes JSON properties or CSV columns; array positions become null. Replace converts values to consistent alias strings.</p>
      <p className={ui.hint}>A shared group matches equal text representations, including JSON number 42 and CSV text “42”. Use different groups for unrelated identities. Group labels and field paths are public metadata in the pack.</p>
      <div className="actions"><Button disabled={busy} onClick={() => { invalidate(); setRules(inspection.documents.flatMap(doc => doc.fields.filter(field => field.suggested).map(field => ({ document: doc.id, path: field.path, action: "mask" as const })))); }}>Select suggested fields</Button><Button disabled={busy} onClick={() => { invalidate(); setRules([]); }}>Clear field rules</Button><Button onClick={() => { revision.current++; stop(); setResult(null); setReviewed(false); setBusy(false); setError(""); setMessage("Aliases reset. Transform and review again; alias numbering starts fresh."); }}>Reset aliases</Button></div>
      {inspection.documents.map(doc => <section key={doc.id}><h3>{doc.id} fields ({doc.format.toUpperCase()})</h3>{!doc.fields.length && <p>No scalar fields found.</p>}<div className="redaction-fields">{doc.fields.map(field => { const rule = rules.find(rule => same(rule, doc.id, field.path)); const label = `${doc.id} ${pathName(field.path)}`; return <div className="redaction-field" key={JSON.stringify(field.path)}><label className={ui.checkboxRow}><input type="checkbox" checked={!!rule} onChange={event => editRule(doc.id, field.path, event.target.checked ? {} : null)} />Select {label}</label><p className={ui.hint}>{field.count} values · {field.types.join(", ")}{field.suggested ? " · Suggested for review" : ""}</p>{rule && <div className="actions"><label>Action for {label}<select className={ui.control} value={rule.action} onChange={event => editRule(doc.id, field.path, { action: event.target.value as Rule["action"] })}><option value="mask">Mask</option><option value="remove">Remove</option><option value="replace">Replace consistently</option></select></label>{rule.action === "replace" && <label>Public group for {label}<input className={ui.control} value={rule.group ?? "value"} maxLength={24} pattern="[a-z][a-z0-9_]*" onChange={event => editRule(doc.id, field.path, { group: event.target.value })} /></label>}</div>}</div>; })}</div></section>)}
      <label className={ui.checkboxRow}><input type="checkbox" checked={csvSafe} onChange={event => { invalidate(); setCsvSafe(event.target.checked); }} />Prefix spreadsheet formula-like CSV cells with an apostrophe (changes their text).</label>
      <Button variant="primary" disabled={busy || !rules.length} onClick={() => void act("redact")}>Transform selected fields</Button>
    </Panel>}
    {busy && <p role="status">Processing locally…</p>}{error && <p role="alert">{error}</p>}{message && <p role="status">{message}</p>}
    {result && <Panel title="Review transformed output" headingId="redaction-review-title" padded>
      <p>Masked: {result.changed.masked} · Replaced: {result.changed.replaced} · Removed: {result.changed.removed} · CSV cells protected: {result.csvProtectedCells}</p><p className={ui.hint}>{result.notice}</p>
      {result.documents.map((doc, index) => <section key={doc.id}><h3>Transformed document {index + 1} ({doc.format.toUpperCase()})</h3><pre className={`${ui.output} redaction-output`} tabIndex={0} aria-label={`Transformed output ${doc.id}`}>{doc.output}</pre></section>)}
      {!!result.remainingCopies && <p role="alert">{result.remainingCopies} identical selected values remain outside the selected fields. Select those copies, transform again and review before exporting. This check covers values of at least four characters and does not prove anonymity.</p>}
      <label className={ui.field}>Reviewed reproduction notes (included in the pack)<Textarea rows={4} maxLength={4000} disabled={busy} value={notes} onChange={event => { setNotes(event.target.value); setReviewed(false); }} placeholder="Describe the issue and steps using transformed data. Do not paste original values." /></label>
      <label className={ui.field}>Optional workflow instructions<select className={ui.control} value={recipeId} disabled={busy} onChange={event => { setRecipeId(event.target.value); setReviewed(false); }}><option value="">No workflow attached</option>{recipes.map(recipe => <option key={recipe.id} value={recipe.id}>{recipe.name}</option>)}</select></label>
      <Button size="sm" disabled={busy} onClick={() => { setRecipes(loadSavedRecipes()); setReviewed(false); }}>Refresh saved workflows</Button>
      <label className={ui.checkboxRow}><input type="checkbox" disabled={busy} checked={reviewed} onChange={event => setReviewed(event.target.checked)} />I reviewed every transformed output, field/group label, reproduction notes and remaining unselected data for sharing.</label>
      <Button variant="primary" disabled={busy || !reviewed || !!result.remainingCopies} onClick={() => void pack()}>Download reviewed reproduction pack</Button>
    </Panel>}
  </div>;
}
