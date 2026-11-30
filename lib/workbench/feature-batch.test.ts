// @vitest-environment node
import { describe, expect, it } from "vitest";
import { zipSync, strToU8 } from "fflate";
import { PDFDocument } from "pdf-lib";
import { discoverFile, inspectZipBounds } from "./file-discovery";
import { parseCollections } from "./collections";
import { canReceiveText, outputTargets } from "./output-targets";
import { tools } from "@/config/tools";
import { searchTools } from "@/lib/tool-search";
import { countTokensForModel } from "@/lib/tools/ai-prompts/engine";

describe("Search intent aliases and collections", () => {
  it.each([["pretty json", "json-formatter"], ["decode jwt", "jwt-decoder"], ["network log", "har-analyzer"]])("%s ranks its canonical target", (query, slug) => { expect(searchTools(tools, query)[0].slug).toBe(slug); });
  it("stores only bounded names and valid canonical tool IDs", () => {
    const parsed = parseCollections(JSON.stringify([{ id: "project-a", name: " API ", tools: ["json-formatter", "unknown", "json-formatter"], input: "secret", output: "private", options: {} }, { id: "project-a", name: "duplicate", tools: [] }]), new Set(tools.map(tool => tool.slug)));
    expect(parsed).toEqual([{ id: "project-a", name: "API", tools: ["json-formatter"] }]); expect(parseCollections("broken", new Set())).toEqual([]);
  });
  it("offers only working text receivers and guards tabular shapes", () => {
    const nested = outputTargets("json-minifier", '{"a":{"b":1}}');
    expect(nested.every(tool => canReceiveText(tool.slug))).toBe(true); expect(nested.map(tool => tool.slug)).not.toContain("json-to-csv");
    expect(outputTargets("json-minifier", '[{"a":1}]').map(tool => tool.slug)).toContain("json-to-csv"); expect(outputTargets("json-minifier", "x".repeat(1_000_001))).toEqual([]);
  });
});
describe("Exact tokenization", () => {
  it.each(["gpt-4o", "gpt-4"])("%s counts genuine BPE ids and preserves Unicode segments", async model => {
    const result = await countTokensForModel("Hello, world!", model);
    expect(result.accuracy).toBe("exact"); expect(result.tokenCount).toBe(4); expect(result.tokenIds?.length).toBe(4);
    const unicode = "\ufeffతెలుగు 👩🏽‍💻\n<|endoftext|>";
    const counted = await countTokensForModel(unicode, model);
    expect(counted.fragments.map(fragment => fragment.text).join("")).toBe(unicode); expect(counted.tokenCount).toBe(counted.tokenIds?.length);
  });
  it("labels unsupported models as estimates and fails invalid requests", async () => {
    expect((await countTokensForModel("Hello", "claude-3-5")).accuracy).toBe("estimate");
    await expect(countTokensForModel("Hello", "unknown")).rejects.toThrow(); await expect(countTokensForModel("x".repeat(100001), "gpt-4")).rejects.toThrow();
  });
});
describe("Local file detection", () => {
  it("recognizes JSON and HAR from contents despite misleading names", async () => {
    const json = await discoverFile(new File(['{"a":1}'], "wrong.png")); expect(json.kind).toBe("JSON text"); expect(json.text).toBe('{"a":1}');
    const har = await discoverFile(new File(['{"log":{"version":"1.2","entries":[]}}'], "wrong.csv")); expect(har.slugs).toEqual(["har-analyzer"]); expect(har.file?.name).toBe("local-capture.har");
    expect((await discoverFile(new File(["hello,world"], "guess.yaml"))).kind).toBe("UTF-8 text");
  });
  it("opens real PDF bytes without relying on the extension", async () => {
    const pdf = await PDFDocument.create(); pdf.addPage();
    const result = await discoverFile(new File([new Uint8Array(await pdf.save())], "wrong.txt")); expect(result.kind).toBe("PDF document"); expect(result.slugs).toContain("pdf-rotate");
  });
  it("bounds archive allocation and rejects traversal, truncation, bombs and binary text", async () => {
    const zip = zipSync({ "readme.txt": strToU8("hello") }); expect(inspectZipBounds(zip)).toEqual(["readme.txt"]);
    expect((await discoverFile(new File([zip], "wrong.txt"))).kind).toBe("ZIP archive");
    expect(() => inspectZipBounds(zip.slice(0, -1))).toThrow(); expect(() => inspectZipBounds(zipSync({ "../bad": strToU8("hello") }))).toThrow();
    expect(() => inspectZipBounds(zipSync({ bomb: strToU8("x".repeat(100000)) }))).toThrow(/expansion/);
    await expect(discoverFile(new File([new Uint8Array([255, 0, 252])], "fake.json"))).rejects.toThrow(); await expect(discoverFile(new File([], "empty"))).rejects.toThrow();
    const controller = new AbortController(); controller.abort(); await expect(discoverFile(new File(["hello"], "text"), controller.signal)).rejects.toThrow(/cancelled/);
  });
});
