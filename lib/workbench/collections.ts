import { parseRecipe, type Recipe } from "./workflows";
export const collectionStorageKey = "code-station-collections-v1";
export type CollectionWorkflow = { id: string; name: string; recipe: Recipe };
export type ProjectCollection = { id: string; name: string; tools: string[]; workflows?: CollectionWorkflow[] };
const validId = (value: unknown): value is string => typeof value === "string" && /^[a-zA-Z0-9-]{1,80}$/.test(value);

/** Explicitly selects instructions only; no arbitrary metadata, input, results or options survive. */
export function collectionWorkflow(value: unknown): CollectionWorkflow | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  if (!validId(row.id) || typeof row.name !== "string" || !row.name.trim() || !row.recipe || typeof row.recipe !== "object") return null;
  const recipe = row.recipe as Record<string, unknown>;
  try {
    const clean = parseRecipe(JSON.stringify({ version: recipe.version, source: recipe.source, steps: recipe.steps }));
    return { id: row.id, name: row.name.trim().slice(0, 80), recipe: clean };
  } catch { return null; }
}
/** Backward compatible metadata-only parser. Malformed storage is never executed. */
export function parseCollections(raw: string | null, allowed: ReadonlySet<string>): ProjectCollection[] {
  try {
    if (raw && raw.length > 524288) return [];
    const parsed: unknown = JSON.parse(raw ?? "null");
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    return parsed.slice(0, 20).flatMap(item => {
      if (!item || typeof item !== "object") return [];
      const value = item as Record<string, unknown>;
      if (!validId(value.id) || seen.has(value.id) || typeof value.name !== "string" || !value.name.trim() || !Array.isArray(value.tools)) return [];
      seen.add(value.id);
      const workflowIds = new Set<string>();
      const workflows = (Array.isArray(value.workflows) ? value.workflows : []).slice(0, 20).flatMap(item => { const row = collectionWorkflow(item); if (!row || workflowIds.has(row.id)) return []; workflowIds.add(row.id); return [row]; });
      return [{ id: value.id, name: value.name.trim().slice(0, 80), tools: [...new Set(value.tools.filter((slug): slug is string => typeof slug === "string" && allowed.has(slug)))].slice(0, 50), ...(workflows.length ? { workflows } : {}) }];
    });
  } catch { return []; }
}
export function exportCollections(collections: ProjectCollection[], allowed: ReadonlySet<string>): string {
  const raw = JSON.stringify(collections);
  const tooLarge = () => new Error("Collection setup exceeds 512 KiB. Remove workflows or split the setup into smaller exports; existing collections are kept.");
  if (raw.length > 524288 || new TextEncoder().encode(raw).byteLength > 524288) throw tooLarge();
  const result = JSON.stringify({ format: "code-station-collections", version: 1, collections: parseCollections(raw, allowed) }, null, 2);
  if (new TextEncoder().encode(result).byteLength > 524288) throw tooLarge();
  return result;
}
export function importCollections(raw: string, allowed: ReadonlySet<string>): ProjectCollection[] {
  if (raw.length > 524288) throw new Error("Collection setup must be no larger than 512 KiB.");
  let value: unknown; try { value = JSON.parse(raw); } catch { throw new Error("Choose a valid collection setup JSON file."); }
  const data = value as Record<string, unknown> | null;
  if (!data || data.format !== "code-station-collections" || data.version !== 1 || !Array.isArray(data.collections) || !data.collections.length || data.collections.length > 20) throw new Error("Use a Code Station collection setup (version 1, 1–20 collections).");
  const clean = parseCollections(JSON.stringify(data.collections), allowed);
  if (clean.length !== data.collections.length) throw new Error("The setup has invalid or duplicate collection IDs.");
  for (let index = 0; index < data.collections.length; index++) {
    const row = data.collections[index];
    if (row.name.length > 80 || row.tools.length > 50 || row.tools.some((slug: unknown) => typeof slug !== "string" || !allowed.has(slug))) throw new Error("Collections support names up to 80 characters and up to 50 registered tools.");
    if (row.workflows !== undefined && (!Array.isArray(row.workflows) || row.workflows.length > 20 || row.workflows.some((workflow: unknown) => !collectionWorkflow(workflow)))) throw new Error("Each collection supports up to 20 valid workflow definitions.");
    if (Array.isArray(row.workflows) && (clean[index].workflows?.length ?? 0) !== row.workflows.length) throw new Error("Workflow IDs must be unique within a collection.");
  }
  return clean;
}
export function moveCollectionItem<T>(items: readonly T[], index: number, direction: -1 | 1): T[] {
  const next = [...items], target = index + direction;
  if (index < 0 || index >= next.length || target < 0 || target >= next.length) return next;
  [next[index], next[target]] = [next[target], next[index]]; return next;
}
