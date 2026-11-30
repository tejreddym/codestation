import { describe, expect, it } from "vitest";
import { tools } from "@/config/tools";
import { searchTools } from "./tool-search";
import { discoverTools } from "./tool-discovery";
import { detectionLimit } from "./workbench/detection";

describe("Unified tool discovery", () => {
  it.each(["", "json formatter", "decode jwt", "image", "not-a-tool-zzzz"])("preserves normal search for %s", query => {
    expect(discoverTools(tools, query).tools).toEqual(searchTools(tools, query));
  });
  it.each([
    ['{ "secret": "test" }', "json-formatter"], ["{broken", "json-validator"],
    ["https://example.com/a?private=value", "url-parser"], ["#abc", "color-converter"],
    ["1728000000000", "unix-milliseconds-converter"], ["1728000000", "unix-timestamp-converter"],
    ["*/5 * * * *", "cron-explainer"], ["SELECT id FROM users", "sql-formatter"],
    ["# Heading\n\n```js\nlet a = 1;\n```", "markdown-preview"], ["192.168.1.0/24", "cidr-calculator"],
    ["<<<<<<< HEAD\nours\n=======\ntheirs\n>>>>>>> branch", "conflict-parse"],
  ])("suggests a canonical input-compatible destination for %s", (input, slug) => {
    const result = discoverTools(tools, input);
    expect(result.tools[0].slug).toBe(slug);
    expect(result.detections[0].slug).toBe(slug);
    expect(result.message).toContain("review it before running");
    expect(new Set(result.tools.map(tool => tool.slug)).size).toBe(result.tools.length);
  });
  it("scopes suggestions to the current catalog", () => {
    const json = tools.filter(tool => tool.category === "JSON & Data");
    expect(discoverTools(json, "https://example.com/").detections).toEqual([]);
    expect(discoverTools(json, "https://example.com/").message).toContain("no compatible input tools");
  });
  it("does not offer generators, file-only inputs, unsupported subnet types or SELECT-to-JSON", () => {
    for (const input of ["SELECT id FROM users", "H4sICAAAAAAA/w==", "2001:db8::/64", "-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----"]) {
      const matches = discoverTools(tools, input).detections;
      expect(matches.some(match => ["rsa-key-generator", "gzip-decompressor", "sql-to-json"].includes(match.slug))).toBe(false);
      if (input.includes("/64")) expect(matches).toEqual([]);
    }
  });
  it("offers explicit millisecond input and labels timestamp ambiguity", () => {
    const result = discoverTools(tools, "1728000000000");
    expect(result.detections.map(match => match.slug)).toEqual(["unix-milliseconds-converter"]);
    expect(result.message).toMatch(/^Possible Unix Timestamp/);
  });
  it("handles oversized input without throwing or truncating into a false match", () => {
    expect(discoverTools(tools, '{"v":"' + "x".repeat(detectionLimit) + '"}')).toMatchObject({ tools: [], detections: [] });
    expect(discoverTools(tools, "x".repeat(detectionLimit + 1)).message).toContain("200,000");
  });
});

 it("recognizes a possible HAR capture and scopes it to the analyzer adapter", () => { const found = discoverTools(tools, '{"log":{"version":"1.2","entries":[]}}'); expect(found.tools[0].slug).toBe("har-analyzer"); expect(found.message).toContain("Possible HAR"); });
