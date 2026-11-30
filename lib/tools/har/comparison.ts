import { analyzeHar, type HarReport, type HarRequest } from "./engine";
export type HarGroup = { method: string; url: string; count: number; errors: number; noStatus: number; meanDurationMs: number | null; knownBodyBytes: number; unknownBodySizes: number };
export type HarDifference = { key: string; change: "added" | "removed" | "matched"; before: HarGroup | null; after: HarGroup | null; durationDeltaMs: number | null; bodyDeltaBytes: number | null; errorDelta: number; requestDelta: number };
export type HarComparison = { before: Omit<HarReport, "entries">; after: Omit<HarReport, "entries">; groups: HarDifference[]; notes: string };
function groups(entries: HarRequest[], capture: string) {
  const map = new Map<string, { group: HarGroup; times: number[] }>();
  for (const row of entries) {
    // Query values and fragments are intentionally absent from comparison identity.
    const url = row.url.replace(/\?\[redacted\]$/, ""), method = row.method.toUpperCase();
    const key = JSON.stringify(/^https?:\/\//.test(url) ? [method, url] : [method, url, capture, row.index]);
    let state = map.get(key);
    if (!state) { state = { group: { method, url, count: 0, errors: 0, noStatus: 0, meanDurationMs: null, knownBodyBytes: 0, unknownBodySizes: 0 }, times: [] }; map.set(key, state); }
    state.group.count++; if (row.status >= 400) state.group.errors++; if (!row.status) state.group.noStatus++;
    if (row.bodyBytes === null) state.group.unknownBodySizes++; else state.group.knownBodyBytes += row.bodyBytes;
    if (row.durationMs !== null) state.times.push(row.durationMs);
  }
  return new Map([...map].map(([key, { group, times }]) => [key, { ...group, meanDurationMs: times.length === group.count ? times.reduce((sum, value) => sum + value, 0) / times.length : null }]));
}
export function compareHar(beforeInput: string, afterInput: string): HarComparison {
  const { entries: beforeEntries, ...before } = analyzeHar(beforeInput);
  const { entries: afterEntries, ...after } = analyzeHar(afterInput);
  const a = groups(beforeEntries, "before"), b = groups(afterEntries, "after");
  const differences = [...new Set([...a.keys(), ...b.keys()])].map((key): HarDifference => {
    const left = a.get(key) ?? null, right = b.get(key) ?? null;
    return { key, change: !left ? "added" : !right ? "removed" : "matched", before: left, after: right,
      durationDeltaMs: left?.meanDurationMs != null && right?.meanDurationMs != null ? right.meanDurationMs - left.meanDurationMs : null,
      bodyDeltaBytes: left && right && !left.unknownBodySizes && !right.unknownBodySizes ? right.knownBodyBytes - left.knownBodyBytes : null,
      errorDelta: (right?.errors ?? 0) - (left?.errors ?? 0), requestDelta: (right?.count ?? 0) - (left?.count ?? 0) };
  });
  return { before, after, groups: differences, notes: "Groups match HTTP method and sanitized origin/path; query variants are combined. Timing compares mean recorded duration; body bytes compare group totals and may change with request count. Missing values remain unknown. Different capture conditions are not a controlled benchmark. All exports retain the analyzer’s redaction rules; review remaining paths and names before sharing." };
}
