"use client";
import { useEffect, useRef, useState } from 'react';
import { getTool, tools } from '@/config/tools';
import { searchTools } from '@/lib/tool-search';
import { canReceiveText } from '@/lib/workbench/output-targets';
import { fileOutputTargets } from '@/lib/workbench/file-output-targets';
import { PANE_CHANNEL, MAX_WORKSPACE_BYTES, parsePaneInputs, validPaneOutput, exportWorkspace, importWorkspace, type LocalWorkspace, type PaneInputs, type PaneOutput, type WorkspacePane } from '@/lib/workbench/panes';
import { listWorkspaces, saveWorkspace, loadWorkspace, deleteWorkspace, type WorkspaceSummary } from '@/lib/workbench/local-workspaces';
import { Button } from './ui/Button';
import { downloadBlob } from './ui/useDownload';
import ui from './ui/ui.module.css';
import styles from './MultiToolWorkbench.module.css';
type Pane = { id: string; token: string; mountSlug: string; slug: string; query: string; ready: boolean; acceptsText: boolean; acceptsFile: boolean; canSnapshot: boolean; output: PaneOutput | null };
const makePane = (slug: string, index: number): Pane => ({ id: `pane-${index}`, token: crypto.randomUUID(), mountSlug: slug, slug, query: '', ready: false, acceptsText: false, acceptsFile: false, canSnapshot: false, output: null });
const defaultSlugs = ['json-formatter', 'json-diff'];
export default function MultiToolWorkbench() {
  const [panes, setPanes] = useState<Pane[]>([]), [active, setActive] = useState('pane-1');
  const [name, setName] = useState('My workspace'), [includeInputs, setIncludeInputs] = useState(false);
  const [saved, setSaved] = useState<WorkspaceSummary[]>([]), [selected, setSelected] = useState('');
  const [preview, setPreview] = useState<LocalWorkspace | null>(null), [busy, setBusy] = useState(false), [notice, setNotice] = useState(''), [error, setError] = useState('');
  const live = useRef(panes); live.current = panes;
  const frames = useRef(new Map<string, HTMLIFrameElement>()), seed = useRef(new Map<string, PaneInputs>());
  const revision = useRef(0), readVersion = useRef(0), theme = useRef('light');
  const captures = useRef(new Map<string, { pane: string; token: string; resolve: (value: PaneInputs) => void; reject: (cause: Error) => void; timer: ReturnType<typeof setTimeout> }>());
  function send(pane: Pane, type: string, data: Record<string, unknown> = {}) { frames.current.get(pane.id)?.contentWindow?.postMessage({ channel: PANE_CHANNEL, token: pane.token, slug: pane.slug, type, ...data }, location.origin); }
  async function refresh() { try { setSaved(await listWorkspaces()); } catch (cause) { setError((cause as Error).message); } }
  useEffect(() => {
    const pendingCaptures = captures.current, pendingSeeds = seed.current;
    setPanes(defaultSlugs.map((slug, index) => makePane(slug, index + 1))); void refresh();
    const message = (event: MessageEvent) => {
      if (event.origin !== location.origin || !event.data || event.data.channel !== PANE_CHANNEL) return;
      const pane = live.current.find(item => frames.current.get(item.id)?.contentWindow === event.source); if (!pane) return;
      const data = event.data;
      if (data.type === 'hello') { send(pane, 'connect'); return; }
      if (data.token !== pane.token || typeof data.slug !== 'string' || !getTool(data.slug)) return;
      if (data.type === 'ready') {
        if (pane.slug !== data.slug) revision.current++;
        setPanes(previous => previous.map(item => item.id === pane.id ? { ...item, slug: data.slug, ready: true, acceptsText: data.acceptsText === true, acceptsFile: data.acceptsFile === true, canSnapshot: data.canSnapshot === true, ...(item.slug !== data.slug ? { output: null } : {}) } : item));
        send({ ...pane, slug: data.slug }, 'theme', { theme: theme.current });
        const inputs = seed.current.get(pane.id); if (inputs && data.canSnapshot === true) { seed.current.delete(pane.id); send({ ...pane, slug: data.slug }, 'restore', { inputs }); }
      } else if (data.type === 'output' && data.slug === pane.slug && (data.output === null || validPaneOutput(data.output))) setPanes(previous => previous.map(item => item.id === pane.id ? { ...item, output: data.output } : item));
      else if (data.type === 'snapshot' && typeof data.request === 'string') {
        const pending = captures.current.get(data.request); if (!pending || pending.pane !== pane.id || pending.token !== pane.token) return;
        captures.current.delete(data.request); clearTimeout(pending.timer);
        try { if (data.error) throw new Error(String(data.error)); pending.resolve(parsePaneInputs(data.inputs)); } catch (cause) { pending.reject(cause as Error); }
      } else if (data.type === 'notice' && typeof data.message === 'string') setNotice(data.message.slice(0, 300));
    };
    const syncTheme = () => { theme.current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'; for (const pane of live.current) if (pane.ready) send(pane, 'theme', { theme: theme.current }); };
    const observer = new MutationObserver(syncTheme); observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); syncTheme();
    window.addEventListener('message', message);
    return () => { revision.current = -1; readVersion.current = -1; observer.disconnect(); window.removeEventListener('message', message); for (const job of pendingCaptures.values()) { clearTimeout(job.timer); job.reject(new Error('Workbench closed.')); } pendingCaptures.clear(); pendingSeeds.clear(); };
  }, []);
  function changePane(id: string, slug: string) {
    if (!getTool(slug)) return; revision.current++; seed.current.delete(id); setError(''); setNotice('Pane replaced; its previous inputs and output were released.');
    setPanes(previous => previous.map((pane, index) => pane.id === id ? makePane(slug, index + 1) : pane));
  }
  function changeCount(count: number) {
    revision.current++; setError(''); setNotice('');
    setPanes(previous => count === 2 ? previous.slice(0, 2) : [...previous, makePane('unix-timestamp-converter', 3)]); if (count === 2 && active === 'pane-3') setActive('pane-1');
  }
  function canSend(source: Pane, target: Pane) {
    if (!source.output || !target.ready) return false;
    return source.output.kind === 'text' ? target.acceptsText && canReceiveText(target.slug) : target.acceptsFile && fileOutputTargets(source.output.blob.type, source.slug).some(tool => tool.slug === target.slug);
  }
  function transfer(source: Pane, target: Pane) {
    if (!canSend(source, target) || !source.output) return;
    if (source.output.kind === 'text') send(target, 'input', { text: source.output.value });
    else send(target, 'file', { file: new File([source.output.blob], source.output.filename, { type: source.output.blob.type }) });
    setActive(target.id); setNotice(`Output sent to pane ${live.current.indexOf(target) + 1}. Its primary input was replaced; run the tool explicitly.`);
  }
  function capture(pane: Pane): Promise<PaneInputs> {
    return new Promise((resolve, reject) => {
      if (!pane.ready || !pane.canSnapshot) { reject(new Error(`Text snapshots are unavailable for ${getTool(pane.slug)?.name ?? pane.slug}. Save its layout without inputs.`)); return; }
      const request = crypto.randomUUID(); const timer = setTimeout(() => { captures.current.delete(request); reject(new Error('Snapshot timed out. Wait for the pane to load and try again.')); }, 5000);
      captures.current.set(request, { pane: pane.id, token: pane.token, resolve, reject, timer }); send(pane, 'capture', { request });
    });
  }
  async function currentWorkspace(): Promise<LocalWorkspace> {
    if (!name.trim()) throw new Error('Name this workspace first.');
    const version = revision.current, snapshot = live.current;
    const values: WorkspacePane[] = await Promise.all(snapshot.map(async pane => ({ slug: pane.slug, ...(includeInputs ? { inputs: await capture(pane) } : {}) })));
    if (version !== revision.current) throw new Error('The pane layout changed during capture. Save again.');
    return { id: selected || crypto.randomUUID(), name: name.trim().slice(0, 80), updatedAt: new Date().toISOString(), panes: values };
  }
  async function saveOrExport(exportFile: boolean) {
    setBusy(true); setError(''); setNotice('');
    try {
      const workspace = await currentWorkspace(); const json = exportWorkspace(workspace, includeInputs);
      if (exportFile) { downloadBlob(json, 'workspace.codestation.json', 'application/json'); setNotice(includeInputs ? 'Workspace exported with the selected text inputs. Review the file before sharing.' : 'Layout exported without inputs or outputs.'); }
      else { await saveWorkspace(workspace); setSelected(workspace.id); await refresh(); setNotice(includeInputs ? 'Saved locally with text inputs. Outputs and files were excluded.' : 'Saved the layout locally without inputs. Any older input snapshot for this workspace was removed.'); }
    } catch (cause) { setError((cause as Error).message); } finally { setBusy(false); }
  }
  function open(workspace: LocalWorkspace) {
    revision.current++; seed.current.clear(); workspace.panes.forEach((pane, index) => { if (pane.inputs) seed.current.set(`pane-${index + 1}`, pane.inputs); });
    setPanes(workspace.panes.map((pane, index) => makePane(pane.slug, index + 1))); setActive('pane-1'); setName(workspace.name); setIncludeInputs(false); setNotice(workspace.panes.some(pane => pane.inputs) ? 'Workspace opened with saved text inputs; outputs are not restored and restored inputs are not processed automatically.' : 'Workspace layout opened with fresh tool sessions.'); setError('');
  }
  async function loadSelected() { setBusy(true); setError(''); try { open(await loadWorkspace(selected)); } catch (cause) { setError((cause as Error).message); } finally { setBusy(false); } }
  async function removeSelected() { setBusy(true); setError(''); try { await deleteWorkspace(selected); setSelected(''); await refresh(); setNotice('Saved layout and any saved inputs deleted. Current panes are unchanged.'); } catch (cause) { setError((cause as Error).message); } finally { setBusy(false); } }
  async function readFile(file: File) {
    const version = ++readVersion.current; setPreview(null); setError('');
    try { if (!file.size || file.size > MAX_WORKSPACE_BYTES) throw new Error('Choose a nonempty workspace file up to 2 MiB.'); const raw = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()); if (version === readVersion.current) setPreview(importWorkspace(raw)); }
    catch (cause) { if (version === readVersion.current) setError((cause as Error).message); }
  }
  return <section className={styles.workbench} aria-labelledby="multi-tool-heading">
    <div className={styles.heading}><div><h2 id="multi-tool-heading">Multi-tool workbench</h2><p>Keep two or three tools open. Send a processed result to another pane without leaving this tab.</p></div><div className="actions"><label>Tool panes<select className={ui.control} value={panes.length || 2} disabled={busy} onChange={event => changeCount(Number(event.target.value))}><option value={2}>2 panes</option><option value={3}>3 panes</option></select></label><Button disabled={busy} onClick={() => { revision.current++; seed.current.clear(); setPanes(defaultSlugs.map((slug, index) => makePane(slug, index + 1))); setActive('pane-1'); setNotice('All working tool sessions cleared. Saved workspaces were kept.'); }}>Clear working panes</Button></div></div>
    <p className={ui.hint}>Each pane has its own controls and session. Sending output replaces the destination’s primary input; it does not run it. Phone layouts switch panes while keeping them mounted.</p>
    <div className={styles.paneTabs} role="group" aria-label="Workbench pane navigation">{panes.map((pane, index) => <button className={ui.tab} key={pane.id} id={`tab-${pane.id}`} aria-pressed={active === pane.id} aria-controls={`panel-${pane.id}`} onClick={() => setActive(pane.id)}>Pane {index + 1} · {getTool(pane.slug)?.name}</button>)}</div>
    <div className={styles.panes} data-count={panes.length}>{panes.map((pane, index) => {
      const matches = new Set(searchTools(tools, pane.query).map(tool => tool.slug)), options = tools.filter(tool => tool.slug === pane.slug || matches.has(tool.slug)); const target = panes[(index + 1) % panes.length];
      return <section key={pane.id} id={`panel-${pane.id}`} role="region" aria-labelledby={`tab-${pane.id}`} className={styles.pane} data-active={active === pane.id}>
        <div className={styles.paneHead}><h3>Pane {index + 1}</h3><a href={`/tools/${pane.slug}`} target="_blank" rel="noopener noreferrer">Open full tool ↗</a></div>
        <label className={ui.field}>Find tool for pane {index + 1}<input className={ui.control} type="search" value={pane.query} disabled={busy} onChange={event => setPanes(previous => previous.map(item => item.id === pane.id ? { ...item, query: event.target.value } : item))} /></label>
        <label className={ui.field}>Tool in pane {index + 1}<select className={ui.control} value={pane.slug} disabled={busy} onChange={event => changePane(pane.id, event.target.value)}>{options.map(tool => <option key={tool.slug} value={tool.slug}>{tool.name} · {tool.category}</option>)}</select></label>
        <Button size="sm" disabled={busy || !target || !canSend(pane, target)} onClick={() => transfer(pane, target)}>Send output → pane {(index + 1) % panes.length + 1}</Button>
        <p className={ui.hint}>{pane.output ? `${pane.output.kind === 'file' ? 'File' : 'Text'} result ready to send.` : 'Run a supported tool to produce a sendable result.'} {pane.ready && !pane.canSnapshot ? 'Text snapshots are unavailable for this tool.' : ''}</p>
        <iframe key={pane.token} ref={element => { if (element) frames.current.set(pane.id, element); else frames.current.delete(pane.id); }} className={styles.frame} src={`/embed/${pane.mountSlug}?workbench=1`} title={`Pane ${index + 1}: ${getTool(pane.slug)?.name}`} onLoad={() => send(pane, 'connect')} allow="clipboard-write" sandbox="allow-scripts allow-same-origin allow-downloads allow-forms" />
      </section>;
    })}</div>
    <details className={styles.saved}><summary>Named local workspaces</summary><p>Save layouts in this browser’s IndexedDB. Inputs are excluded by default. Optional text snapshots support JSON/Data, Encoding, Text, Date/Time and Code Generation controls; every pane must support capture. Files, results and private tool maps are excluded.</p>
      <div className="actions"><label>Workspace name<input className={ui.control} value={name} maxLength={80} disabled={busy} onChange={event => { setName(event.target.value); setSelected(''); }} /></label><label className={ui.checkboxRow}><input type="checkbox" checked={includeInputs} disabled={busy} onChange={event => setIncludeInputs(event.target.checked)} />Include current text inputs and their controls (may contain secrets)</label></div>
      {!includeInputs && saved.find(item => item.id === selected)?.hasInputs && <p className={ui.hint}>This saved workspace has an input snapshot. Saving with this option off removes that saved snapshot; current working inputs stay in their panes.</p>}
      <div className="actions"><Button disabled={busy || !panes.length} onClick={() => void saveOrExport(false)}>Save local workspace</Button><Button disabled={busy || !panes.length} onClick={() => void saveOrExport(true)}>Export .codestation.json</Button><label>Import workspace file<input type="file" accept=".json,application/json" disabled={busy} onChange={event => { const file = event.target.files?.[0]; if (file) void readFile(file); event.target.value = ''; }} /></label></div>
      <p className={ui.hint}>Up to 20 saved workspaces, 2–3 panes each and 2 MiB per workspace. Snapshot fields support 250,000 characters per pane. Nothing is restored automatically on refresh.</p>
      {preview && <div className={styles.importPreview}><p>Ready to open “{preview.name}”: {preview.panes.length} panes. {preview.panes.some(pane => pane.inputs) ? 'This file includes text inputs; opening restores them locally without running tools.' : 'Layout only; no input data.'}</p><Button disabled={busy} onClick={() => { open(preview); setSelected(''); setPreview(null); }}>Open imported workspace</Button><Button onClick={() => { readVersion.current++; setPreview(null); }}>Cancel workspace import</Button></div>}
      <label className={ui.field}>Saved local workspaces<select className={ui.control} value={selected} disabled={busy} onChange={event => setSelected(event.target.value)}><option value="">Choose a saved workspace</option>{saved.map(item => <option key={item.id} value={item.id}>{item.name} · {item.panes.length} panes{item.hasInputs ? ' · includes text inputs' : ''}</option>)}</select></label>
      <div className="actions"><Button disabled={busy || !selected} onClick={() => void loadSelected()}>Load selected workspace</Button><Button disabled={busy || !selected} onClick={() => void removeSelected()}>Delete saved workspace</Button><Button disabled={busy} onClick={() => void refresh()}>Refresh workspaces</Button></div>
    </details>
    {busy && <p role="status">Preparing workspace locally…</p>}{notice && <p role="status">{notice}</p>}{error && <p role="alert">{error}</p>}
  </section>;
}
