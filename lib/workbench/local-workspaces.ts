import { parseWorkspace, type LocalWorkspace, type WorkspacePane } from './panes';
export type WorkspaceSummary = Omit<LocalWorkspace, 'panes'> & { panes: { slug: string }[]; hasInputs: boolean };
const DB_NAME = 'code-station-workspaces';
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('Local workspace storage is unavailable. Export a workspace file instead.')); return; }
    const request = indexedDB.open(DB_NAME, 1); let blocked = false;
    request.onupgradeneeded = () => { request.result.createObjectStore('layouts', { keyPath: 'id' }); request.result.createObjectStore('inputs', { keyPath: 'id' }); };
    request.onsuccess = () => { if (blocked) request.result.close(); else resolve(request.result); };
    request.onerror = () => reject(new Error('Could not open local workspace storage.'));
    request.onblocked = () => { blocked = true; reject(new Error('Close other Code Station tabs to update local workspace storage.')); };
  });
}
export async function listWorkspaces(): Promise<WorkspaceSummary[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('layouts', 'readonly'), request = tx.objectStore('layouts').getAll();
    request.onsuccess = () => { const values = request.result.flatMap(value => { try { const clean = parseWorkspace(value); return [{ ...clean, panes: clean.panes.map(pane => ({ slug: pane.slug })), hasInputs: value.hasInputs === true }]; } catch { return []; } }); resolve(values.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 20)); };
    request.onerror = () => reject(new Error('Could not list saved workspaces.')); tx.oncomplete = () => db.close(); tx.onabort = () => { db.close(); reject(new Error('Could not read saved workspaces.')); };
  });
}
export async function saveWorkspace(value: LocalWorkspace): Promise<void> {
  const clean = parseWorkspace(value), db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['layouts', 'inputs'], 'readwrite'), layouts = tx.objectStore('layouts'); let capacity = false;
    const existing = layouts.get(clean.id);
    existing.onsuccess = () => {
      const count = layouts.count(); count.onsuccess = () => {
        if (!existing.result && count.result >= 20) { capacity = true; tx.abort(); return; }
        layouts.put({ ...clean, panes: clean.panes.map(pane => ({ slug: pane.slug })), hasInputs: clean.panes.some(pane => pane.inputs !== undefined) });
        const inputs = tx.objectStore('inputs');
        if (clean.panes.some(pane => pane.inputs !== undefined)) inputs.put({ id: clean.id, panes: clean.panes.map(pane => pane.inputs ?? null) }); else inputs.delete(clean.id);
      };
    };
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onabort = tx.onerror = () => { db.close(); reject(new Error(capacity ? 'Save up to 20 named workspaces. Delete one before saving another.' : 'Could not save locally. Storage may be unavailable or full; current panes are unchanged.')); };
  });
}
export async function loadWorkspace(id: string): Promise<LocalWorkspace> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['layouts', 'inputs'], 'readonly'), layout = tx.objectStore('layouts').get(id), inputs = tx.objectStore('inputs').get(id);
    tx.oncomplete = () => { db.close(); try { if (!layout.result) throw new Error('This workspace was deleted. Refresh the saved list.'); const panes = layout.result.panes.map((pane: WorkspacePane, index: number) => ({ slug: pane.slug, ...(inputs.result?.panes[index] ? { inputs: inputs.result.panes[index] } : {}) })); resolve(parseWorkspace({ ...layout.result, panes })); } catch (cause) { reject(cause); } };
    tx.onabort = tx.onerror = () => { db.close(); reject(new Error('Could not load this local workspace.')); };
  });
}
export async function deleteWorkspace(id: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['layouts', 'inputs'], 'readwrite'); tx.objectStore('layouts').delete(id); tx.objectStore('inputs').delete(id);
    tx.oncomplete = () => { db.close(); resolve(); }; tx.onabort = tx.onerror = () => { db.close(); reject(new Error('Could not delete this saved workspace.')); };
  });
}
