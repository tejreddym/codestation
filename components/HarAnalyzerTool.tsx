"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { HAR_MAX_BYTES, type HarReport } from "@/lib/tools/har/engine";
import { useFileHandoff, useToolHandoff } from "./WorkbenchProvider";
import { Button } from "./ui/Button";
import { Panel } from "./ui/Panel";
import { Textarea } from "./ui/controls";
import HarComparisonPanel from "./HarComparisonPanel";
import TextResultActions from "./TextResultActions";
import ui from "./ui/ui.module.css";

export const harExample = JSON.stringify({ log: { version: "1.2", creator: { name: "Code Station example", version: "1" }, entries: [
  { startedDateTime: "2026-01-01T00:00:00.000Z", time: 120, request: { method: "GET", url: "https://example.com/api/items?token=example", headers: [{ name: "Authorization", value: "example-only" }] }, response: { status: 200, bodySize: 320, content: { size: 640, mimeType: "application/json" }, headers: [] }, timings: { blocked: 0, dns: 10, connect: 20, ssl: 10, send: 1, wait: 69, receive: 20 } },
  { startedDateTime: "2026-01-01T00:00:00.050Z", time: 200, request: { method: "GET", url: "https://example.com/missing", headers: [] }, response: { status: 404, bodySize: -1, content: { size: -1, mimeType: "text/html" }, headers: [] }, timings: { dns: -1, connect: -1, send: 1, wait: 179, receive: 20 } },
] } }, null, 2);

export default function HarAnalyzerTool() {
  const [comparisonReset, setComparisonReset] = useState(0);
  const [input, setInput] = useState("");
  const [report, setReport] = useState<HarReport | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("start");
  const [limit, setLimit] = useState(200);
  const [selected, setSelected] = useState<number | null>(null);
  const worker = useRef<Worker | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const revision = useRef(0);
  function cancel() { worker.current?.terminate(); worker.current = null; if (timer.current) clearTimeout(timer.current); timer.current = null; }
  useEffect(() => () => { revision.current++; cancel(); }, []);
  function change(value: string) { revision.current++; cancel(); setBusy(false); setInput(value); setError(""); setReport(null); setSelected(null); setLimit(200); }
  async function load(file: File) {
    change(""); const current = revision.current;
    if (!file.size || file.size > HAR_MAX_BYTES) { setError("Choose a nonempty HAR file up to 10 MiB."); return; }
    try { const bytes = await file.arrayBuffer(); const value = new TextDecoder("utf-8", { fatal: true }).decode(bytes); if (revision.current === current) change(value); }
    catch { if (revision.current === current) setError("Could not read this file as UTF-8 HAR JSON."); }
  }
  useFileHandoff("har-analyzer", file => { void load(file); });
  useToolHandoff("har-analyzer", change);
  function analyze() {
    cancel(); setReport(null); setError(""); setSelected(null); setBusy(true); const current = ++revision.current;
    const fail = (message: string) => { if (current !== revision.current) return; cancel(); setBusy(false); setError(message); };
    try {
      const next = new Worker(new URL("../workers/har.worker.ts", import.meta.url), { type: "module" }); worker.current = next;
      next.onmessage = (event: MessageEvent<{ id: number; report?: HarReport; error?: string }>) => {
        if (current !== revision.current || event.data.id !== current) return;
        if (event.data.error || !event.data.report) { fail(event.data.error ?? "HAR processing returned no result."); return; }
        cancel(); setReport(event.data.report); setBusy(false); setLimit(200);
      };
      next.onerror = () => fail("The local HAR worker failed. Retry or use a smaller capture.");
      timer.current = setTimeout(() => fail("HAR processing exceeded 30 seconds. Try a smaller capture."), 30_000);
      next.postMessage({ id: current, input });
    } catch { fail("HAR analysis requires a browser that permits local Web Workers."); }
  }
  const entries = useMemo(() => (report?.entries ?? []).filter(row => (filter === "all" || filter === "errors" && row.status >= 400 || filter === "no-status" && row.status === 0) && `${row.method} ${row.url} ${row.mimeType}`.toLowerCase().includes(query.toLowerCase())).sort((a, b) => sort === "duration" ? (b.durationMs ?? -1) - (a.durationMs ?? -1) : sort === "size" ? (b.bodyBytes ?? -1) - (a.bodyBytes ?? -1) : a.offsetMs - b.offsetMs), [report, filter, query, sort]);
  const detail = report?.entries.find(row => row.index === selected);
  const ms = (value: number | null) => value === null ? "Unknown" : `${value.toFixed(1)} ms`;
  return <div className="tool-stack">
    <Panel title="HAR input" headingId="har-input-title" padded>
      <p>Open a local HAR 1.2 capture or paste JSON. Up to 10 MiB and 10,000 requests. Analysis stays in this browser; requests are never replayed.</p>
      <label className={ui.field}>Local HAR file<input type="file" accept=".har,.json,application/json" onChange={event => { const file = event.target.files?.[0]; if (file) void load(file); event.target.value = ""; }} /></label>
      <label className={ui.field}>HAR 1.2 JSON<Textarea value={input} onChange={event => change(event.target.value)} rows={12} spellCheck={false} /></label>
      <div className="actions"><Button variant="primary" disabled={busy || !input.trim()} onClick={analyze}>{busy ? "Analyzing…" : "Analyze HAR"}</Button><Button onClick={() => change(harExample)}>Load example</Button><Button onClick={() => { change(""); setComparisonReset(value => value + 1); }}>Clear</Button></div>
      {busy && <p role="status">Analyzing locally…</p>}{error && <p role="alert">{error}</p>}
    </Panel>
    <HarComparisonPanel key={comparisonReset} analyzerInput={input} example={harExample} />
    {report && <Panel title="Network capture summary" headingId="har-summary-title" padded>
      <dl className="har-stats"><div><dt>Requests</dt><dd>{report.requestCount}</dd></div><div><dt>HTTP errors</dt><dd>{report.httpErrors}</dd></div><div><dt>No HTTP status</dt><dd>{report.noStatus}</dd></div><div><dt>Recorded span</dt><dd>{ms(report.recordedSpanMs)}</dd></div><div><dt>Known body bytes</dt><dd>{report.knownBodyBytes.toLocaleString()}</dd></div><div><dt>Unknown body sizes</dt><dd>{report.unknownBodySizeCount}</dd></div></dl>
      <p className={ui.hint}>{report.redaction}</p>
      <div className="actions"><label>Filter<select className={ui.control} value={filter} onChange={event => { setFilter(event.target.value); setLimit(200); }}><option value="all">All requests</option><option value="errors">HTTP errors (400–599)</option><option value="no-status">No HTTP status</option></select></label><label>Search capture<input className={ui.control} value={query} onChange={event => { setQuery(event.target.value); setLimit(200); }} /></label><label>Sort<select className={ui.control} value={sort} onChange={event => setSort(event.target.value)}><option value="start">Start time</option><option value="duration">Longest duration</option><option value="size">Largest known body</option></select></label></div>
      <p role="status">{entries.length} matching requests; showing {Math.min(entries.length, limit)}.</p>
      <p className={ui.hint}>Scroll the table horizontally on smaller screens to see every timing column.</p>
      <div className="har-table-scroll" role="region" aria-label="Request waterfall" tabIndex={0}><table className="har-table"><caption>Request waterfall; bar position is start offset and width is recorded duration.</caption><thead><tr><th scope="col">Request</th><th scope="col">Status</th><th scope="col">Duration</th><th scope="col">Body bytes</th><th scope="col">Waterfall</th></tr></thead><tbody>{entries.slice(0, limit).map(row => <tr key={row.index}><td><Button size="sm" onClick={() => setSelected(row.index)}>Inspect request {row.index}</Button><div>{row.method} {row.url}</div></td><td>{row.status || "None"}</td><td>{ms(row.durationMs)}</td><td>{row.bodyBytes === null ? "Unknown" : row.bodyBytes.toLocaleString()}</td><td><div className="har-waterfall" role="img" aria-label={`Starts at ${ms(row.offsetMs)}, duration ${ms(row.durationMs)}`}><span style={{ marginLeft: `${row.offsetMs / Math.max(1, report.recordedSpanMs) * 100}%`, width: `${Math.max(0.4, (row.durationMs ?? 0) / Math.max(1, report.recordedSpanMs) * 100)}%` }} /></div></td></tr>)}</tbody></table></div>
      {entries.length > limit && <Button onClick={() => setLimit(value => value + 200)}>Show 200 more requests</Button>}
      {detail && <section aria-label={`Request ${detail.index} details`}><h3>Request {detail.index} details</h3><p>{detail.method} {detail.url}</p><p>MIME: {detail.mimeType || "Unknown"}. Decoded resource bytes: {detail.resourceBytes ?? "Unknown"}.</p><dl className="har-stats">{Object.entries(detail.timings).map(([phase, value]) => <div key={phase}><dt>{phase}</dt><dd>{ms(value)}</dd></div>)}</dl><p>SSL is included in connect time. Body bytes and decoded resource size measure different things.</p><pre className="har-details">{JSON.stringify({ requestHeaders: detail.requestHeaders, responseHeaders: detail.responseHeaders }, null, 2)}</pre></section>}
      <TextResultActions value={JSON.stringify(report, null, 2)} sourceSlug="har-analyzer" filename="har-sanitized-summary.json" mime="application/json" downloadLabel="Download sanitized summary" />
    </Panel>}
  </div>;
}
