"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { tools } from "@/config/tools";
import { collectionStorageKey, parseCollections, exportCollections, importCollections, moveCollectionItem, collectionWorkflow, type ProjectCollection } from "@/lib/workbench/collections";
import { loadSavedRecipes, type SavedRecipe } from "@/lib/workbench/workflows";
import { downloadBlob } from "./ui/useDownload";
import { Button } from "./ui/Button";
import ui from "./ui/ui.module.css";

const allowed = new Set(tools.map(tool => tool.slug));
const changedEvent = "codestation-collections-change";
function useCollections() {
  const [collections, setCollections] = useState<ProjectCollection[]>([]);
  const [storageError, setStorageError] = useState(false);
  const [capacityError, setCapacityError] = useState("");
  useEffect(() => {
    const load = () => { try { setCollections(parseCollections(localStorage.getItem(collectionStorageKey), allowed)); } catch { setStorageError(true); } };
    load();
    window.addEventListener(changedEvent, load);
    const onStorage = (event: StorageEvent) => { if (event.key === collectionStorageKey || event.key === null) load(); };
    window.addEventListener("storage", onStorage);
    return () => { window.removeEventListener(changedEvent, load); window.removeEventListener("storage", onStorage); };
  }, []);
  const save = (next: ProjectCollection[]) => {
    try { exportCollections(next, allowed); }
    catch (cause) { setCapacityError(cause instanceof Error ? cause.message : "Collection setup is too large. Existing collections are kept."); return false; }
    setCapacityError("");
    const clean = parseCollections(JSON.stringify(next), allowed);
    setCollections(clean);
    try { localStorage.setItem(collectionStorageKey, JSON.stringify(clean)); window.dispatchEvent(new Event(changedEvent)); }
    catch { setStorageError(true); }
    return true;
  };
  return { collections, save, storageError, capacityError };
}

export default function ProjectCollections() {
  const { collections, save, storageError, capacityError } = useCollections();
  const [name, setName] = useState("");
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [workflowSelection, setWorkflowSelection] = useState<Record<string, string>>({});
  const [renames, setRenames] = useState<Record<string, string>>({});
  const [recipes, setRecipes] = useState<SavedRecipe[]>([]);
  const [preview, setPreview] = useState<ProjectCollection[]>([]);
  const [notice, setNotice] = useState("");
  const importRevision = useRef(0), mounted = useRef(false);
  useEffect(() => { mounted.current = true; const refresh = () => setRecipes(loadSavedRecipes()); refresh(); window.addEventListener("focus", refresh); window.addEventListener("codestation-recipes-change", refresh); return () => { mounted.current = false; window.removeEventListener("focus", refresh); window.removeEventListener("codestation-recipes-change", refresh); }; }, []);
  function update(next: ProjectCollection) { save(collections.map(item => item.id === next.id ? next : item)); }
  function exportSetup(items: ProjectCollection[]) { try { downloadBlob(exportCollections(items, allowed), "code-station-collections.json", "application/json"); } catch (cause) { setNotice((cause as Error).message); } }
  async function readSetup(file: File) {
    const version = ++importRevision.current; setPreview([]); setNotice("");
    try {
      if (!file.size || file.size > 524288) throw new Error("Choose a nonempty setup file up to 512 KiB.");
      const value = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
      if (!mounted.current || version !== importRevision.current) return;
      setPreview(importCollections(value, allowed));
    } catch (cause) { if (mounted.current && version === importRevision.current) setNotice(cause instanceof Error ? cause.message : "Could not read this setup."); }
  }
  return <section className="workbench-panel" id="project-collections" aria-labelledby="collections-title">
    <h2 id="collections-title">Project collections</h2>
    <p>Organize tools and workflow instructions. Saved and exported setups contain names, tool order and workflow steps. Inputs, outputs and files are excluded.</p>
    <form className="actions" onSubmit={event => { event.preventDefault(); if (!name.trim() || collections.length >= 20) return;
      save([...collections, { id: crypto.randomUUID(), name: name.trim(), tools: [] }]); setName(""); }}>
      <label className={ui.field}>Collection name<input className={ui.control} value={name} onChange={event => setName(event.target.value)} maxLength={80} required /></label>
      <Button type="submit" disabled={!name.trim() || collections.length >= 20}>Create collection</Button>
    </form>
    <div className="actions"><Button disabled={!collections.length} onClick={() => exportSetup(collections)}>Export all collections</Button><label className={ui.field}>Import collection setup<input type="file" accept=".json,application/json" onChange={event => { const file = event.target.files?.[0]; if (file) void readSetup(file); event.target.value = ""; }} /></label></div>
    {!!preview.length && <div className="collection-import-preview"><p>Ready to add {preview.length} collections: {preview.map(item => item.name).join(", ")}. Existing collections are kept.</p><Button disabled={collections.length + preview.length > 20} onClick={() => {
      if (!save([...collections, ...preview.map(item => ({ ...item, id: crypto.randomUUID(), ...(item.workflows ? { workflows: item.workflows.map(workflow => ({ ...workflow, id: crypto.randomUUID() })) } : {}) }))])) return;
      setPreview([]); setNotice("Collection setup imported. Working data was excluded.");
    }}>Import {preview.length} collections</Button><Button onClick={() => { importRevision.current++; setPreview([]); }}>Cancel import</Button>{collections.length + preview.length > 20 && <p>There is a maximum of 20 collections. Remove a collection before importing.</p>}</div>}
    {collections.length === 0 && <p>No collections yet. Create one for your API debugging or frontend tools.</p>}
    {collections.map((collection, collectionIndex) => <article className="collection-card" key={collection.id}>
      <div className="section-head"><h3>{collection.name}</h3><div className="actions"><Button size="sm" aria-label={`Move collection ${collection.name} up`} disabled={collectionIndex === 0} onClick={() => save(moveCollectionItem(collections, collectionIndex, -1))}>↑</Button><Button size="sm" aria-label={`Move collection ${collection.name} down`} disabled={collectionIndex === collections.length - 1} onClick={() => save(moveCollectionItem(collections, collectionIndex, 1))}>↓</Button><Button size="sm" onClick={() => exportSetup([collection])}>Export {collection.name}</Button><Button size="sm" onClick={() => save(collections.filter(item => item.id !== collection.id))}>Delete {collection.name}</Button></div></div>
      <form className="actions" onSubmit={event => { event.preventDefault(); const next = renames[collection.id]?.trim(); if (!next) return; update({ ...collection, name: next }); setNotice("Collection renamed."); }}><label className={ui.field}>Rename {collection.name}<input className={ui.control} maxLength={80} value={renames[collection.id] ?? collection.name} onChange={event => setRenames(current => ({ ...current, [collection.id]: event.target.value }))} /></label><Button size="sm" type="submit" disabled={!renames[collection.id]?.trim() || renames[collection.id]?.trim() === collection.name}>Rename collection</Button></form>
      <ol>{collection.tools.map((slug, index) => { const toolName = tools.find(tool => tool.slug === slug)!.name; return <li key={slug}><Link href={`/tools/${slug}`}>{toolName}</Link><span className="actions"><Button size="sm" aria-label={`Move ${toolName} up in ${collection.name}`} disabled={!index} onClick={() => update({ ...collection, tools: moveCollectionItem(collection.tools, index, -1) })}>↑</Button><Button size="sm" aria-label={`Move ${toolName} down in ${collection.name}`} disabled={index === collection.tools.length - 1} onClick={() => update({ ...collection, tools: moveCollectionItem(collection.tools, index, 1) })}>↓</Button><Button size="sm" onClick={() => update({ ...collection, tools: collection.tools.filter(id => id !== slug) })}>Remove {toolName}</Button></span></li>; })}</ol>
      <div className="actions"><label className={ui.field}>Add a tool to {collection.name}<select className={ui.control} value={selected[collection.id] ?? ""} onChange={event => setSelected(current => ({ ...current, [collection.id]: event.target.value }))}>
        <option value="">Choose a tool</option>{tools.filter(tool => !collection.tools.includes(tool.slug)).map(tool => <option key={tool.slug} value={tool.slug}>{tool.name}</option>)}
      </select></label><Button disabled={!selected[collection.id] || collection.tools.length >= 50} onClick={() => {
        const slug = selected[collection.id]; if (!allowed.has(slug) || collection.tools.length >= 50) return;
        update({ ...collection, tools: [...new Set([...collection.tools, slug])] }); setSelected(current => ({ ...current, [collection.id]: "" }));
      }}>Add tool</Button></div>
      <h4>Workflow definitions</h4>
      <ol>{(collection.workflows ?? []).map((workflow, index, all) => <li key={workflow.id}><Link href={`/workflows#recipe=${encodeURIComponent(JSON.stringify(workflow.recipe))}`}>{workflow.name}</Link><span>{workflow.recipe.steps.length} steps</span><span className="actions"><Button size="sm" aria-label={`Move workflow ${workflow.name} up in ${collection.name}`} disabled={!index} onClick={() => update({ ...collection, workflows: moveCollectionItem(all, index, -1) })}>↑</Button><Button size="sm" aria-label={`Move workflow ${workflow.name} down in ${collection.name}`} disabled={index === all.length - 1} onClick={() => update({ ...collection, workflows: moveCollectionItem(all, index, 1) })}>↓</Button><Button size="sm" onClick={() => update({ ...collection, workflows: all.filter(item => item.id !== workflow.id) })}>Remove workflow {workflow.name}</Button></span></li>)}</ol>
      <div className="actions"><label className={ui.field}>Add a saved workflow to {collection.name}<select className={ui.control} value={workflowSelection[collection.id] ?? ""} onChange={event => setWorkflowSelection(current => ({ ...current, [collection.id]: event.target.value }))}><option value="">Choose a saved workflow</option>{recipes.map(recipe => <option key={recipe.id} value={recipe.id}>{recipe.name}</option>)}</select></label><Button disabled={!workflowSelection[collection.id] || (collection.workflows?.length ?? 0) >= 20} onClick={() => {
        const saved = recipes.find(item => item.id === workflowSelection[collection.id]); if (!saved || (collection.workflows?.length ?? 0) >= 20) return;
        const clean = collectionWorkflow({ ...saved, id: crypto.randomUUID() }); if (!clean) { setNotice("This saved workflow is invalid. Repair it in the workflow builder first."); return; }
        update({ ...collection, workflows: [...(collection.workflows ?? []), clean] }); setWorkflowSelection(current => ({ ...current, [collection.id]: "" }));
      }}>Add workflow</Button><Button size="sm" onClick={() => setRecipes(loadSavedRecipes())}>Refresh saved workflows</Button></div>
      {!recipes.length && <p>Save a recipe in <Link href="/workflows">Workflows</Link> to include its instructions here.</p>}
    </article>)}
    {notice && <p role="status">{notice}</p>}{capacityError && <p role="alert">{capacityError}</p>}{storageError && <p role="status">Browser storage is unavailable. Collection changes last only for this visit.</p>}
  </section>;
}

export function AddToCollection({ slug }: { slug: string }) {
  const { collections, save, storageError, capacityError } = useCollections();
  const [selected, setSelected] = useState("");
  const [notice, setNotice] = useState("");
  const destination = collections.find(item => item.id === selected);
  const canSave = destination && destination.tools.length < 50 && !destination.tools.includes(slug);
  return <details className="collection-picker"><summary>Save to collection</summary>
    {collections.length ? <div className="actions"><label>Collection<select className={ui.control} value={selected} onChange={event => { setSelected(event.target.value); setNotice(""); }}><option value="">Choose a collection</option>{collections.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <Button size="sm" disabled={!canSave} onClick={() => { if (!canSave) return; if (save(collections.map(item => item.id === selected ? { ...item, tools: [...new Set([...item.tools, slug])] } : item))) setNotice("Tool saved to collection."); }}>Save tool</Button></div> : <Link href="/workbench#project-collections">Create a collection in Workbench</Link>}
    {notice && <p role="status">{notice}</p>}{capacityError && <p role="alert">{capacityError}</p>}{storageError && <p role="status">Storage unavailable; changes last for this visit.</p>}
  </details>;
}
