"use client";
import { useEffect, useRef, useState } from "react";
import { tools as registry } from "@/config/tools";
import type { FileDiscovery } from "@/lib/workbench/file-discovery";
import { useWorkbench } from "./WorkbenchProvider";
import { useSafeRouter } from "./useSafeNavigation";
import { Button } from "./ui/Button";

export default function LocalFileDiscovery({ slugs, onOpen }: { slugs?: readonly string[]; onOpen?: () => void }) {
  const [result, setResult] = useState<FileDiscovery | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const revision = useRef(0);
  const work = useRef<AbortController | null>(null);
  const { queueFile, queueInput } = useWorkbench();
  const router = useSafeRouter();
  function clear() { revision.current++; work.current?.abort(); work.current = null; setResult(null); setName(""); setError(""); setBusy(false); }
  useEffect(() => () => { revision.current++; work.current?.abort(); }, []);
  async function load(file: File) {
    clear(); const current = revision.current; const controller = new AbortController(); work.current = controller;
    setName(file.name); setBusy(true);
    try { const { discoverFile } = await import("@/lib/workbench/file-discovery"); if (controller.signal.aborted) return; const next = await discoverFile(file, controller.signal); if (revision.current === current) setResult(next); }
    catch (cause) { if (revision.current === current) setError(cause instanceof Error ? cause.message : "This file could not be recognized locally."); }
    finally { if (revision.current === current) { setBusy(false); work.current = null; } }
  }
  const suggestions = registry.filter(tool => result?.slugs.includes(tool.slug) && (!slugs || slugs.includes(tool.slug)));
  return <details className="local-file-discovery" onToggle={event => { if (!event.currentTarget.open) clear(); }}><summary>Open a local file</summary>
    <div className="local-file-drop" onDragOver={event => { event.preventDefault(); }} onDrop={event => { event.preventDefault(); const file = event.dataTransfer.files[0]; if (file) void load(file); }}>
      <label>Choose a file or drop one here<input type="file" onChange={event => { const file = event.target.files?.[0]; if (file) void load(file); event.target.value = ""; }} /></label>
      <p>Detect images, PDF, XLSX, ZIP, HAR, JSON and UTF-8 text up to 16 MiB. Files stay in browser memory. No uploads.</p>
    </div>
    {name && <p className="local-file-name">{name}</p>}{busy && <p role="status">Checking this file locally…</p>}{error && <p role="alert">{error}</p>}
    {result && <><p role="status"><strong>{result.kind}</strong> — {result.detail}</p><div className="actions">{suggestions.map(tool => <Button key={tool.slug} onClick={() => {
      if (result.file) queueFile(tool.slug, result.file); else if (result.text !== undefined) queueInput(tool.slug, result.text); else return;
      onOpen?.(); router.push(`/tools/${tool.slug}`);
    }}>Open in {tool.name}</Button>)}</div>{!suggestions.length && <p>No compatible tool in this view. Try the main tool directory.</p>}<p>Opening loads the file or text into the tool; it does not run the tool’s action.</p></>}
    {(name || error) && <Button size="sm" onClick={clear}>Clear file</Button>}
  </details>;
}
