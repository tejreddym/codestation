"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { HAR_MAX_BYTES } from "@/lib/tools/har/engine";
import type { HarComparison } from "@/lib/tools/har/comparison";
import { Button } from "./ui/Button";
import { Panel } from "./ui/Panel";
import { Textarea } from "./ui/controls";
import TextResultActions from "./TextResultActions";
import ui from "./ui/ui.module.css";
export default function HarComparisonPanel({ analyzerInput, example }: { analyzerInput: string; example: string }) {
  const [inputs, setInputs] = useState<[string, string]>(["", ""]);
  const [result, setResult] = useState<HarComparison | null>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [filter, setFilter] = useState("all"), [query, setQuery] = useState(""), [sort, setSort] = useState("duration");
  const [limit, setLimit] = useState(200);
  const work = useRef<Worker | null>(null), revision = useRef(0), loads = useRef([0, 0]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function stop() { work.current?.terminate(); work.current = null; if (timer.current) clearTimeout(timer.current); timer.current = null; }
  useEffect(() => () => { revision.current++; loads.current[0]++; loads.current[1]++; stop(); }, []);
  function invalidate() { revision.current++; stop(); setBusy(false); setResult(null); setError(""); setLimit(200); }
  function change(index: 0 | 1, value: string) { loads.current[index]++; invalidate(); setInputs(previous => index === 0 ? [value, previous[1]] : [previous[0], value]); }
  async function load(index: 0 | 1, file: File) {
    change(index, ""); const version = loads.current[index];
    if (!file.size || file.size > HAR_MAX_BYTES) { setError("Each HAR capture must be nonempty and no larger than 10 MiB."); return; }
    try { const value = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer()); if (loads.current[index] === version) change(index, value); }
    catch { if (loads.current[index] === version) setError("Could not read this capture as UTF-8 JSON."); }
  }
  function compare() {
    invalidate(); setBusy(true); const current = revision.current;
    const fail = (message: string) => { if (current === revision.current) { stop(); setBusy(false); setError(message); } };
    try {
      const worker = new Worker(new URL("../workers/har-comparison.worker.ts", import.meta.url), { type: "module" }); work.current = worker;
      worker.onmessage = (event: MessageEvent<{ result?: HarComparison; error?: string }>) => {
        if (current !== revision.current) return;
        if (event.data.error || !event.data.result) { fail(event.data.error ?? "No comparison returned."); return; }
        stop(); setResult(event.data.result); setBusy(false);
      };
      worker.onerror = () => fail("The local comparison worker failed. Retry with smaller captures.");
      timer.current = setTimeout(() => fail("Comparison exceeded 45 seconds. Try smaller captures."), 45000);
      worker.postMessage({ before: inputs[0], after: inputs[1] });
    } catch { fail("HAR comparison requires local Web Worker support."); }
  }
  const rows = useMemo(() => (result?.groups ?? []).filter(row => {
    const group = row.after ?? row.before!;
    return `${group.method} ${group.url}`.toLowerCase().includes(query.toLowerCase()) && (filter === "all" || filter === "slower" && (row.durationDeltaMs ?? 0) > 0 || filter === "larger" && (row.bodyDeltaBytes ?? 0) > 0 || filter === "errors" && row.errorDelta > 0 || filter === row.change);
  }).sort((a, b) => sort === "size" ? (b.bodyDeltaBytes ?? -Infinity) - (a.bodyDeltaBytes ?? -Infinity) : sort === "errors" ? b.errorDelta - a.errorDelta : (b.durationDeltaMs ?? -Infinity) - (a.durationDeltaMs ?? -Infinity)), [result, filter, query, sort]);
  const measure = (value: number | null | undefined, unit: string) => value == null ? "Unknown" : `${Number(value.toFixed(1))} ${unit}`;
  return <details className="har-comparison"><summary>Compare two HAR captures</summary><Panel title="Before and after comparison" headingId="har-compare-title" padded>
    <p>Compare recorded requests, timing and body sizes. Both captures stay local. Requests are grouped by method and origin/path; query variants are combined.</p>
    <div className="comparison-inputs">{([0, 1] as const).map(index => <div key={index}><label className={ui.field}>{index === 0 ? "Before HAR file" : "After HAR file"}<input type="file" accept=".har,.json,application/json" onChange={event => { const file = event.target.files?.[0]; if (file) void load(index, file); event.target.value = ""; }} /></label><label className={ui.field}>{index === 0 ? "Before HAR JSON" : "After HAR JSON"}<Textarea rows={8} value={inputs[index]} onChange={event => change(index, event.target.value)} spellCheck={false} /></label></div>)}</div>
    <div className="actions"><Button variant="primary" disabled={busy || inputs.some(value => !value.trim())} onClick={compare}>{busy ? "Comparing…" : "Compare captures"}</Button><Button disabled={!analyzerInput} onClick={() => change(0, analyzerInput)}>Use analyzer input as before</Button><Button onClick={() => {
      const next = JSON.parse(example); if (next.log.entries[0]) { next.log.entries[0].time *= 2; next.log.entries[0].response.bodySize = 900; next.log.entries[0].response.status = 500; }
      change(0, example); change(1, JSON.stringify(next, null, 2));
    }}>Load comparison example</Button><Button onClick={() => { loads.current[0]++; loads.current[1]++; invalidate(); setInputs(["", ""]); }}>Clear comparison</Button></div>
    {busy && <p role="status">Comparing captures locally…</p>}{error && <p role="alert">{error}</p>}
    {result && <section aria-labelledby="har-comparison-result"><h3 id="har-comparison-result">Capture differences</h3><p>{result.before.requestCount} → {result.after.requestCount} requests; {result.before.httpErrors} → {result.after.httpErrors} HTTP errors.</p><p className={ui.hint}>{result.notes}</p>
      <div className="actions"><label>Show differences<select className={ui.control} value={filter} onChange={event => { setFilter(event.target.value); setLimit(200); }}>{[["all", "All groups"], ["slower", "Slower groups"], ["larger", "Larger body totals"], ["errors", "More HTTP errors"], ["added", "Added groups"], ["removed", "Removed groups"]].map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></label><label>Search comparison<input className={ui.control} value={query} onChange={event => { setQuery(event.target.value); setLimit(200); }} /></label><label>Order differences<select className={ui.control} value={sort} onChange={event => setSort(event.target.value)}><option value="duration">Largest timing increase</option><option value="size">Largest body increase</option><option value="errors">Most new HTTP errors</option></select></label></div>
      <p role="status">{rows.length} matching groups; showing {Math.min(limit, rows.length)}. Scroll horizontally to see every column.</p>
      <div className="har-table-scroll" role="region" aria-label="HAR comparison table" tabIndex={0}><table className="har-table"><caption>Before/after groups. Deltas are after minus before.</caption><thead><tr>{["Request group", "Change", "Requests", "Mean before", "Mean after", "Timing delta", "Body before", "Body after", "Body delta", "HTTP errors before → after (change)"].map(label => <th scope="col" key={label}>{label}</th>)}</tr></thead><tbody>{rows.slice(0, limit).map(row => { const group = row.after ?? row.before!; return <tr key={row.key}><td>{group.method} {group.url}</td><td>{row.change}</td><td>{row.before?.count ?? 0} → {row.after?.count ?? 0}</td><td>{measure(row.before?.meanDurationMs, "ms")}</td><td>{measure(row.after?.meanDurationMs, "ms")}</td><td>{measure(row.durationDeltaMs, "ms")}</td><td>{measure(row.before && !row.before.unknownBodySizes ? row.before.knownBodyBytes : null, "B")}</td><td>{measure(row.after && !row.after.unknownBodySizes ? row.after.knownBodyBytes : null, "B")}</td><td>{measure(row.bodyDeltaBytes, "B")}</td><td>{row.before?.errors ?? 0} → {row.after?.errors ?? 0} ({row.errorDelta > 0 ? "+" : ""}{row.errorDelta})</td></tr>; })}</tbody></table></div>
      {rows.length > limit && <Button onClick={() => setLimit(value => value + 200)}>Show 200 more groups</Button>}
      <TextResultActions sourceSlug="har-analyzer" value={JSON.stringify(result, null, 2)} filename="har-comparison-sanitized.json" mime="application/json" downloadLabel="Download sanitized comparison" />
    </section>}
  </Panel></details>;
}
