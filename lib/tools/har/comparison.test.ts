// @vitest-environment node
import { describe, expect, it } from "vitest";
import { compareHar } from "./comparison";
function entry(url: string, time: number, bodySize: number, status = 200) { return { startedDateTime: "2026-01-01T00:00:00Z", time, request: { method: "GET", url, headers: [{ name: "Authorization", value: "private-header" }], postData: { text: "private-post" } }, response: { status, bodySize, content: { size: bodySize, text: "private-body" } } }; }
const har = (entries: ReturnType<typeof entry>[]) => JSON.stringify({ log: { version: "1.2", entries } });
describe("HAR before/after comparison", () => {
  it("compares repeated groups using means and totals, records additions/removals and redacts captures", () => {
    const before = har([entry("https://u:private-password@example.com/items?token=private-query", 100, 20), entry("https://example.com/items?token=other", 300, 40), entry("https://example.com/removed", 10, 1)]);
    const after = har([entry("https://example.com/items?x=1", 400, 100, 500), entry("https://example.com/added", 50, 2)]);
    const result = compareHar(before, after); const changed = result.groups.find(row => row.change === "matched")!;
    expect(changed.before?.count).toBe(2); expect(changed.before?.meanDurationMs).toBe(200); expect(changed.durationDeltaMs).toBe(200); expect(changed.bodyDeltaBytes).toBe(40); expect(changed.errorDelta).toBe(1); expect(changed.requestDelta).toBe(-1);
    expect(result.groups.map(row => row.change).sort()).toEqual(["added", "matched", "removed"]);
    for (const secret of ["private-password", "private-query", "private-header", "private-post", "private-body"]) expect(JSON.stringify(result)).not.toContain(secret);
  });
  it("keeps missing/negative timing and body sizes unknown, preserving known zero", () => {
    const result = compareHar(har([entry("https://example.com/", -1, -1)]), har([entry("https://example.com/", 0, 0)]));
    expect(result.groups[0].durationDeltaMs).toBeNull(); expect(result.groups[0].bodyDeltaBytes).toBeNull(); expect(result.groups[0].after?.meanDurationMs).toBe(0);
  });
  it("does not falsely pair invalid URLs and rejects malformed captures", () => {
    expect(compareHar(har([entry("bad", 1, 1)]), har([entry("bad", 2, 2)])).groups.map(row => row.change).sort()).toEqual(["added", "removed"]);
    expect(() => compareHar("{}", har([]))).toThrow();
    expect(compareHar(har([entry("https://example.com/", 1e308, 1e308)]), har([entry("https://example.com/", 1, 1)])).groups[0].durationDeltaMs).toBeNull();
  });
});

it("uses the same sanitized comparison through browser and Node MCP handlers", async () => {
  const before = har([entry("https://example.com/path?secret=private-query", 100, 50)]), after = har([entry("https://example.com/path?secret=after", 300, 150, 500)]);
  const [{ dispatchToolExecution }, { executeNodePureTool }] = await Promise.all([import("@/lib/webmcp/dispatcher"), import("@/mcp/registry-bridge")]);
  const [browser, node] = await Promise.all([dispatchToolExecution("har-analyzer", after, { baseline: before }), executeNodePureTool("har-analyzer", after, { baseline: before })]);
  expect(JSON.parse(browser)).toEqual(JSON.parse(node)); expect(JSON.parse(node).groups[0].durationDeltaMs).toBe(200); expect(node).not.toContain("private-query");
});
