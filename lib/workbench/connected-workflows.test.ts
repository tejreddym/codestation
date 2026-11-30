// @vitest-environment node
import { describe, expect, it } from "vitest";
import { unzipSync, strFromU8 } from "fflate";
import { fileOutputTargets } from "./file-output-targets";
import { collectionWorkflow, exportCollections, importCollections, moveCollectionItem, parseCollections } from "./collections";
import { runWorkflowFile, validateWorkflowFiles, workflowArchive, workflowOutputName, BATCH_TOTAL_BYTES } from "./batch-workflows";
import { tools } from "@/config/tools";
const allowed = new Set(tools.map(tool => tool.slug));
const recipe = { version: 2 as const, source: "csv" as const, steps: ["csv-to-json", "json-formatter"] };
describe("Processed file destinations", () => {
  it("uses actual MIME and declared conversion direction, and excludes current/unsupported routes", () => {
    const png = fileOutputTargets("image/png", "image-resizer").map(tool => tool.slug);
    expect(png).toContain("image-compressor"); expect(png).toContain("png-to-webp"); expect(png).not.toContain("jpg-to-webp"); expect(png).not.toContain("image-resizer"); expect(png).not.toContain("avif-to-png");
    expect(fileOutputTargets("image/jpeg", "image-compressor").map(tool => tool.slug)).toContain("jpg-to-webp");
    expect(fileOutputTargets("image/svg+xml", "svg-formatter")).toEqual([]);
    expect(fileOutputTargets("application/pdf", "pdf-watermark").map(tool => tool.slug)).toContain("pdf-rotate");
  });
});
describe("Portable collection instructions", () => {
  it("keeps ordered tools and portable workflows while stripping embedded data at every supported level", () => {
    const dirty = [{ id: "project", name: "Reports", tools: ["csv-to-json", "json-formatter"], input: "private-source", output: "private-output", files: ["private-file"], workflows: [{ id: "recipe", name: "CSV reports", input: "private-workflow-input", recipe: { ...recipe, input: "private-nested-input", options: { token: "private-token" }, name: "ignored-recipe-metadata" } }] }];
    const clean = parseCollections(JSON.stringify(dirty), allowed);
    const exported = exportCollections(clean, allowed); expect(exported).not.toContain("private-");
    expect(importCollections(exported, allowed)).toEqual(clean);
    expect(clean[0].workflows?.[0].recipe).toEqual(recipe);
    expect(clean[0].tools).toEqual(["csv-to-json", "json-formatter"]);
    expect(moveCollectionItem(clean[0].tools, 1, -1)).toEqual(["json-formatter", "csv-to-json"]);
  });
  it("rejects malformed, unbounded and unsupported setup instructions", () => {
    expect(() => importCollections("{}", allowed)).toThrow();
    expect(() => importCollections("x".repeat(524289), allowed)).toThrow();
    for (const collection of [{ id: "a", name: "A", tools: ["not-a-tool"] }, { id: "b", name: "B", tools: [], workflows: [{ id: "a", name: "Bad", recipe: { ...recipe, steps: ["not-a-tool"] } }] }]) expect(() => importCollections(JSON.stringify({ format: "code-station-collections", version: 1, collections: [collection] }), allowed)).toThrow();
    expect(collectionWorkflow({ id: "bad", name: "Bad", recipe: { version: 2, source: "csv", steps: ["json-to-yaml"] } })).toBeNull();
  });
});
describe("Batch file processing and ZIP bytes", () => {
  it("runs the same validated recipe, returns actual final format, and attributes errors to their step", async () => {
    const result = await runWorkflowFile(recipe, "name,age\nAda,30\nLin,40");
    expect(JSON.parse(result.output)).toEqual([{ name: "Ada", age: "30" }, { name: "Lin", age: "40" }]); expect(result.format).toBe("json-array"); expect(result.bytes).toBe(new TextEncoder().encode(result.output).byteLength);
    await expect(runWorkflowFile({ version: 2, source: "json", steps: ["json-formatter"] }, "{")).rejects.toThrow(/Step 1/);
    const controller = new AbortController(); controller.abort(); await expect(runWorkflowFile(recipe, "a\n1", controller.signal)).rejects.toThrow(/cancelled/);
  });
  it("validates bounded inputs and builds a ZIP with unique sanitized names and exact output bytes", async () => {
    validateWorkflowFiles([{ size: 100 }]);
    for (const files of [[], [{ size: 0 }], Array(21).fill({ size: 1 }), [{ size: 3 * 1024 * 1024 }], Array(20).fill({ size: BATCH_TOTAL_BYTES / 10 })]) expect(() => validateWorkflowFiles(files)).toThrow();
    const a = workflowOutputName("../private report.csv", 0, "json"), b = workflowOutputName("../private report.csv", 1, "json");
    const zip = await workflowArchive([{ name: a, output: '{"a":1}' }, { name: b, output: 'తెలుగు\n' }]); const files = unzipSync(zip);
    expect(a).not.toContain("/"); expect(a).not.toBe(b); expect(strFromU8(files[a])).toBe('{"a":1}'); expect(strFromU8(files[b])).toBe('తెలుగు\n');
    await expect(workflowArchive([{ name: "../unsafe.json", output: "x" }])).rejects.toThrow();
    await expect(workflowArchive([{ name: "same.txt", output: "a" }, { name: "same.txt", output: "b" }])).rejects.toThrow();
    await expect(runWorkflowFile(recipe, "a\0b")).rejects.toThrow(/binary/);
  });
});
