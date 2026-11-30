"use client";
import { useMemo, useState } from "react";
import { fileOutputTargets } from "@/lib/workbench/file-output-targets";
import { useWorkbench } from "./WorkbenchProvider";
import { useSafeRouter } from "./useSafeNavigation";
import { Button } from "./ui/Button";
import ui from "./ui/ui.module.css";
import { usePaneFileOutput } from "./PaneRuntime";

export default function FileResultActions({ blob, filename, sourceSlug }: { blob: Blob; filename: string; sourceSlug: string }) {
  usePaneFileOutput(sourceSlug, blob, filename);
  const targets = useMemo(() => fileOutputTargets(blob.type, sourceSlug), [blob.type, sourceSlug]);
  const [target, setTarget] = useState("");
  const { queueFile } = useWorkbench(); const router = useSafeRouter();
  const valid = targets.some(tool => tool.slug === target);
  if (!targets.length) return null;
  return <div className="result-actions"><div className="actions"><label className="output-target-label">Send file output to<select className={ui.control} value={valid ? target : ""} onChange={event => setTarget(event.target.value)}><option value="">Choose a compatible file tool</option>{targets.map(tool => <option key={tool.slug} value={tool.slug}>{tool.name}</option>)}</select></label>
    <Button size="sm" disabled={!valid || !blob.size || blob.size > 16 * 1024 * 1024} onClick={() => {
      if (!valid || !blob.size || blob.size > 16 * 1024 * 1024) return;
      queueFile(target, new File([blob], filename, { type: blob.type })); router.push(`/tools/${target}`);
    }}>Open with file output</Button></div><p className={ui.hint}>Uses this processed result as the next tool’s new source. The file stays in memory; choose the next action to process it. Compatible format switches in that tool still use its source.</p>
    {blob.size > 16 * 1024 * 1024 && <p role="status">File handoffs support up to 16 MiB. Download larger results.</p>}</div>;
}
