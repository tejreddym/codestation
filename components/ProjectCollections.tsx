"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { tools } from "@/config/tools";
import { collectionStorageKey, parseCollections, type ProjectCollection } from "@/lib/workbench/collections";
import { Button } from "./ui/Button";
import ui from "./ui/ui.module.css";

const allowed = new Set(tools.map(tool => tool.slug));
const changedEvent = "codestation-collections-change";
function useCollections() {
  const [collections, setCollections] = useState<ProjectCollection[]>([]);
  const [storageError, setStorageError] = useState(false);
  useEffect(() => {
    const load = () => { try { setCollections(parseCollections(localStorage.getItem(collectionStorageKey), allowed)); } catch { setStorageError(true); } };
    load();
    window.addEventListener(changedEvent, load);
    const onStorage = (event: StorageEvent) => { if (event.key === collectionStorageKey) load(); };
    window.addEventListener("storage", onStorage);
    return () => { window.removeEventListener(changedEvent, load); window.removeEventListener("storage", onStorage); };
  }, []);
  const save = (next: ProjectCollection[]) => {
    const clean = parseCollections(JSON.stringify(next), allowed);
    setCollections(clean);
    try { localStorage.setItem(collectionStorageKey, JSON.stringify(clean)); window.dispatchEvent(new Event(changedEvent)); }
    catch { setStorageError(true); }
  };
  return { collections, save, storageError };
}

export default function ProjectCollections() {
  const { collections, save, storageError } = useCollections();
  const [name, setName] = useState("");
  const [selected, setSelected] = useState<Record<string, string>>({});
  return <section className="workbench-panel" id="project-collections" aria-labelledby="collections-title">
    <h2 id="collections-title">Project collections</h2>
    <p>Group tools for a project. Only collection names and tool IDs are saved in this browser; input and output are never saved.</p>
    <form className="actions" onSubmit={event => { event.preventDefault(); if (!name.trim() || collections.length >= 20) return;
      save([...collections, { id: crypto.randomUUID(), name: name.trim(), tools: [] }]); setName(""); }}>
      <label className={ui.field}>Collection name<input className={ui.control} value={name} onChange={event => setName(event.target.value)} maxLength={80} required /></label>
      <Button type="submit" disabled={!name.trim() || collections.length >= 20}>Create collection</Button>
    </form>
    {collections.length === 0 && <p>No collections yet. Create one for your API debugging or frontend tools.</p>}
    {collections.map(collection => <article className="collection-card" key={collection.id}>
      <div className="section-head"><h3>{collection.name}</h3><Button size="sm" onClick={() => save(collections.filter(item => item.id !== collection.id))}>Delete {collection.name}</Button></div>
      <ul>{collection.tools.map(slug => <li key={slug}><Link href={`/tools/${slug}`}>{tools.find(tool => tool.slug === slug)!.name}</Link><Button size="sm" onClick={() => save(collections.map(item => item.id === collection.id ? { ...item, tools: item.tools.filter(id => id !== slug) } : item))}>Remove {tools.find(tool => tool.slug === slug)!.name}</Button></li>)}</ul>
      <div className="actions"><label className={ui.field}>Add a tool to {collection.name}<select className={ui.control} value={selected[collection.id] ?? ""} onChange={event => setSelected(current => ({ ...current, [collection.id]: event.target.value }))}>
        <option value="">Choose a tool</option>{tools.filter(tool => !collection.tools.includes(tool.slug)).map(tool => <option key={tool.slug} value={tool.slug}>{tool.name}</option>)}
      </select></label><Button disabled={!selected[collection.id] || collection.tools.length >= 50} onClick={() => {
        const slug = selected[collection.id]; if (!allowed.has(slug)) return;
        save(collections.map(item => item.id === collection.id ? { ...item, tools: [...new Set([...item.tools, slug])] } : item));
        setSelected(current => ({ ...current, [collection.id]: "" }));
      }}>Add tool</Button></div>
    </article>)}
    {storageError && <p role="status">Browser storage is unavailable. Collection changes last only for this visit.</p>}
  </section>;
}

export function AddToCollection({ slug }: { slug: string }) {
  const { collections, save, storageError } = useCollections();
  const [selected, setSelected] = useState("");
  const [notice, setNotice] = useState("");
  const destination = collections.find(item => item.id === selected);
  const canSave = destination && destination.tools.length < 50 && !destination.tools.includes(slug);
  return <details className="collection-picker"><summary>Save to collection</summary>
    {collections.length ? <div className="actions"><label>Collection<select className={ui.control} value={selected} onChange={event => { setSelected(event.target.value); setNotice(""); }}><option value="">Choose a collection</option>{collections.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <Button size="sm" disabled={!canSave} onClick={() => { if (!canSave) return; save(collections.map(item => item.id === selected ? { ...item, tools: [...new Set([...item.tools, slug])] } : item)); setNotice("Tool saved to collection."); }}>Save tool</Button></div> : <Link href="/workbench#project-collections">Create a collection in Workbench</Link>}
    {notice && <p role="status">{notice}</p>}{storageError && <p role="status">Storage unavailable; changes last for this visit.</p>}
  </details>;
}
