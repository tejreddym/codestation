"use client";
import { useEffect, useMemo, useState } from "react";
import { outputTargets } from "@/lib/workbench/output-targets";
import { useWorkbench } from "./WorkbenchProvider";
import { useSafeRouter } from "./useSafeNavigation";
import { Button } from "./ui/Button";
import { useCopy } from "./ui/useCopy";
import { downloadBlob } from "./ui/useDownload";
import ui from "./ui/ui.module.css";
import { usePaneOutput } from "./PaneRuntime";

export default function TextResultActions({ value, sourceSlug, onCopy, onDownload, downloadLabel = "Download", filename, mime = "text/plain;charset=utf-8", hideCopy = false, hideDownload = false }: {
  value: string; sourceSlug: string; onCopy?: () => void; onDownload?: () => void; downloadLabel?: string;
  filename?: string; mime?: string; hideCopy?: boolean; hideDownload?: boolean;
}) {
  usePaneOutput(sourceSlug, value);
  const { copy } = useCopy();
  const { queueInput } = useWorkbench();
  const router = useSafeRouter();
  const [target, setTarget] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => { setNotice(""); }, [value]);
  const targets = useMemo(() => outputTargets(sourceSlug, value), [sourceSlug, value]);
  const validTarget = targets.some(tool => tool.slug === target);
  return <div className="result-actions">
    <div className="actions">
      {!hideCopy && <Button size="sm" onClick={() => { if (onCopy) onCopy(); else void copy(value).then(ok => setNotice(ok ? "Copied output." : "Could not copy. Select the output and copy manually.")); }}>Copy</Button>}
      {!hideDownload && <Button size="sm" onClick={() => { if (onDownload) onDownload(); else downloadBlob(value, filename ?? `${sourceSlug}-output.txt`, mime); }}>{downloadLabel}</Button>}
      {targets.length > 0 && <><label className="output-target-label">Send output to<select className={ui.control} value={validTarget ? target : ""} onChange={event => setTarget(event.target.value)}>
        <option value="">Choose a compatible tool</option>{targets.map(tool => <option value={tool.slug} key={tool.slug}>{tool.name}</option>)}
      </select></label><Button size="sm" disabled={!validTarget} onClick={() => {
        if (!validTarget || !value || value.length > 1_000_000) return;
        queueInput(target, value); router.push(`/tools/${target}`);
      }}>Open with output</Button></>}
    </div>
    {notice && <p className={ui.hint} role="status">{notice}</p>}
    {targets.length > 0 && <p className={ui.hint}>Selection transfers the result in memory and replaces the destination’s primary text input. It does not run the next tool.</p>}
    {value.length > 1_000_000 && <p className={ui.hint}>Output handoff supports up to 1,000,000 characters. Copy or download larger results.</p>}
  </div>;
}
