import { getTool } from '@/config/tools';
export const PANE_CHANNEL = 'code-station-pane-v1';
export const MAX_PANE_TEXT = 1_000_000;
export const MAX_WORKSPACE_BYTES = 2 * 1024 * 1024;
export type PaneInputs = Record<string, string | number | boolean>;
export type PaneOutput = { kind: 'text'; value: string; label: string } | { kind: 'file'; blob: Blob; filename: string; label: string };
export type WorkspacePane = { slug: string; inputs?: PaneInputs };
export type LocalWorkspace = { id: string; name: string; updatedAt: string; panes: WorkspacePane[] };
export function parsePaneInputs(value: unknown): PaneInputs {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Use a flat text-input snapshot.');
  const entries = Object.entries(value); if (entries.length > 50) throw new Error('Input snapshots support up to 50 fields.');
  const output: PaneInputs = Object.create(null);
  for (const [key, item] of entries) {
    if (!/^[a-zA-Z][a-zA-Z0-9_-]{0,79}$/.test(key) || !['string', 'number', 'boolean'].includes(typeof item) || (typeof item === 'number' && !Number.isFinite(item))) throw new Error('Unsupported snapshot field or value.');
    output[key] = item as string | number | boolean;
  }
  if (JSON.stringify(output).length > 250000) throw new Error('Each pane snapshot supports up to 250,000 characters.');
  return output;
}
export function parseWorkspace(value: unknown): LocalWorkspace {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid workspace.');
  const item = value as Record<string, unknown>;
  if (typeof item.id !== 'string' || !/^[a-zA-Z0-9-]{1,80}$/.test(item.id) || typeof item.name !== 'string' || !item.name.trim() || item.name.length > 80 || typeof item.updatedAt !== 'string' || !Number.isFinite(Date.parse(item.updatedAt)) || !Array.isArray(item.panes) || item.panes.length < 2 || item.panes.length > 3) throw new Error('Workspaces need a name and two or three valid tool panes.');
  const panes = item.panes.map(value => {
    if (!value || typeof value !== 'object') throw new Error('Invalid workspace pane.');
    const pane = value as Record<string, unknown>;
    if (typeof pane.slug !== 'string' || !getTool(pane.slug)) throw new Error('Workspace contains an unsupported tool.');
    return { slug: pane.slug, ...(pane.inputs !== undefined ? { inputs: parsePaneInputs(pane.inputs) } : {}) };
  });
  const result = { id: item.id, name: item.name.trim(), updatedAt: item.updatedAt, panes };
  if (new TextEncoder().encode(JSON.stringify(result)).byteLength > MAX_WORKSPACE_BYTES) throw new Error('Workspace exceeds the 2 MiB limit.');
  return result;
}
export function exportWorkspace(value: LocalWorkspace, includeInputs = false): string {
  const clean = parseWorkspace(value);
  const workspace = { ...clean, panes: clean.panes.map(pane => ({ slug: pane.slug, ...(includeInputs && pane.inputs ? { inputs: pane.inputs } : {}) })) };
  const result = JSON.stringify({ format: 'code-station-workspace', version: 1, workspace }, null, 2);
  if (new TextEncoder().encode(result).byteLength > MAX_WORKSPACE_BYTES) throw new Error('Workspace exceeds the 2 MiB export limit.');
  return result;
}
export function importWorkspace(raw: string): LocalWorkspace {
  if (raw.length > MAX_WORKSPACE_BYTES || new TextEncoder().encode(raw).byteLength > MAX_WORKSPACE_BYTES) throw new Error('Workspace file exceeds 2 MiB.');
  let data: unknown; try { data = JSON.parse(raw); } catch { throw new Error('Choose a valid .codestation.json workspace file.'); }
  const item = data as Record<string, unknown> | null;
  if (!item || item.format !== 'code-station-workspace' || item.version !== 1) throw new Error('Use a Code Station workspace file, version 1.');
  return parseWorkspace(item.workspace);
}
export function validPaneOutput(value: unknown): value is PaneOutput {
  if (!value || typeof value !== 'object') return false;
  const output = value as PaneOutput;
  if (typeof output.label !== 'string' || output.label.length > 100) return false;
  return output.kind === 'text' ? typeof output.value === 'string' && output.value.length <= MAX_PANE_TEXT
    : output.kind === 'file' && output.blob instanceof Blob && output.blob.size <= 16 * 1024 * 1024 && typeof output.filename === 'string' && output.filename.length <= 200;
}
