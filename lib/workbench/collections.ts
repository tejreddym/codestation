export const collectionStorageKey = "code-station-collections-v1";
export type ProjectCollection = { id: string; name: string; tools: string[] };

/** Only names and canonical tool IDs are persisted; input/options/secrets are discarded. */
export function parseCollections(raw: string | null, allowed: ReadonlySet<string>): ProjectCollection[] {
  try {
    const parsed: unknown = JSON.parse(raw ?? "null");
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    return parsed.slice(0, 20).flatMap(item => {
      if (!item || typeof item !== "object") return [];
      const value = item as Record<string, unknown>;
      if (typeof value.id !== "string" || !/^[a-zA-Z0-9-]{1,80}$/.test(value.id) || seen.has(value.id)
        || typeof value.name !== "string" || !value.name.trim() || !Array.isArray(value.tools)) return [];
      seen.add(value.id);
      return [{ id: value.id, name: value.name.trim().slice(0, 80), tools: [...new Set(value.tools.filter((slug): slug is string => typeof slug === "string" && allowed.has(slug)))].slice(0, 50) }];
    });
  } catch { return []; }
}
