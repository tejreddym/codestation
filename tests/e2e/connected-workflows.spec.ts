import { test, expect, type Download, type Page } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { unzipSync, strFromU8 } from "fflate";
const jsonRecipe = { version: 2, source: "json", steps: ["json-formatter", "json-minifier"] };
async function bytes(download: Download) { const stream = await download.createReadStream(); const chunks: Buffer[] = []; for await (const chunk of stream!) chunks.push(Buffer.from(chunk)); return Buffer.concat(chunks); }
async function fits(page: Page) { expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true); }
async function pixel(page: Page) { return Buffer.from(await page.evaluate(() => { const canvas = document.createElement("canvas"); canvas.width = 80; canvas.height = 40; const ctx = canvas.getContext("2d")!; ctx.fillStyle = "#d9f975"; ctx.fillRect(0, 0, 80, 40); return canvas.toDataURL("image/png").split(",")[1]; }), "base64"); }
test("batch file selection waits for linked recipe initialization under delayed hydration", async ({ page }) => {
  let release!: () => void;
  const scripts = new Promise<void>(resolve => { release = resolve; });
  await page.route(/\/_next\/static\/.*\.js(?:\?.*)?$/, async route => { await scripts; await route.continue(); });
  try {
    await page.goto(`/workflows#recipe=${encodeURIComponent(JSON.stringify(jsonRecipe))}`, { waitUntil: "commit" });
    await expect(page.getByText("Preparing workflow file controls…", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Batch input files", { exact: true })).toHaveCount(0);
  } finally { release(); }
  const batch = page.getByRole("region", { name: "Batch workflow execution", exact: true });
  await batch.getByLabel("Batch input files", { exact: true }).setInputFiles({ name: "ready.json", mimeType: "application/json", buffer: Buffer.from('{"ready":true}') });
  await expect(batch.getByRole("listitem", { name: "Batch file 1: ready.json", exact: true })).toBeVisible();
  await batch.getByRole("button", { name: "Run batch", exact: true }).click();
  await expect(batch.getByText("1 of 1 files succeeded.", { exact: true })).toBeVisible();
});

for (const width of [310, 768, 1440]) {
  test.describe(`${width}px connected workflows`, () => {
    test.use({ viewport: { width, height: 900 } });
    test("processed image flows from resize through compress into a genuine WebP", async ({ page }) => {
      await page.goto("/tools/image-resizer");
      await page.locator('input[type="file"]').setInputFiles({ name: "source.png", mimeType: "image/png", buffer: await pixel(page) });
      await expect(page.getByLabel("Width", { exact: true })).toHaveValue("80"); await page.getByLabel("Width", { exact: true }).fill("20");
      await page.getByRole("button", { name: "Resize", exact: true }).click(); await expect(page.getByText("Result ready.", { exact: true })).toBeVisible();
      await page.getByLabel("Send file output to").selectOption("image-compressor"); await page.getByRole("button", { name: "Open with file output" }).click();
      await expect(page).toHaveURL(/\/tools\/image-compressor$/); await expect(page.getByText("Local image ready. Choose the action to process it.")).toBeVisible();
      await expect(page.getByRole("button", { name: "Open with file output" })).toHaveCount(0);
      await page.getByRole("button", { name: "Compress", exact: true }).click(); await expect(page.getByText("Result ready.", { exact: true })).toBeVisible();
      // Compressor's actual JPEG bytes determine the offered directional route.
      await page.getByLabel("Send file output to").selectOption("jpg-to-webp"); await page.getByRole("button", { name: "Open with file output" }).click();
      await expect(page).toHaveURL(/\/tools\/jpg-to-webp$/); await expect(page.getByText("Local image ready. Choose the action to process it.")).toBeVisible();
      await page.getByRole("button", { name: /Convert/, exact: false }).filter({ hasText: /Convert/ }).first().click();
      await expect(page.getByText("Result ready.", { exact: true })).toBeVisible(); await fits(page);
      const downloaded = page.waitForEvent("download"); await page.getByRole("button", { name: "Download WEBP", exact: true }).click(); const output = await bytes(await downloaded);
      expect(output.subarray(0, 4).toString()).toBe("RIFF"); expect(output.subarray(8, 12).toString()).toBe("WEBP");
      const dimensions = await page.evaluate(async base64 => { const raw = atob(base64); const blob = new Blob([Uint8Array.from(raw, c => c.charCodeAt(0))], { type: "image/webp" }); const bitmap = await createImageBitmap(blob); const shape = [bitmap.width, bitmap.height]; bitmap.close(); return shape; }, output.toString("base64"));
      expect(dimensions).toEqual([20, 10]); expect(await page.evaluate(() => JSON.stringify({ ...sessionStorage, ...localStorage }))).not.toContain("source.png");
    });
    test("batch isolates file errors, retries a replacement and exports exact ZIP contents", async ({ page }) => {
      await page.goto(`/workflows#recipe=${encodeURIComponent(JSON.stringify(jsonRecipe))}`);
      const batch = page.getByRole("region", { name: "Batch workflow execution" });
      await batch.getByLabel("Batch input files").setInputFiles([{ name: "a.json", mimeType: "application/json", buffer: Buffer.from('{"private_batch_probe":1}') }, { name: "b.json", mimeType: "application/json", buffer: Buffer.from("{") }]);
      await batch.getByRole("button", { name: "Run batch", exact: true }).click(); await expect(batch.getByText("1 of 2 files succeeded.")).toBeVisible();
      await expect(batch.getByRole("alert")).toContainText("Step 1");
      const partialDownload = page.waitForEvent("download"); await batch.getByRole("button", { name: "Download successful results ZIP" }).click(); const partial = unzipSync(await bytes(await partialDownload)); expect(Object.keys(partial)).toHaveLength(1); expect(JSON.parse(strFromU8(partial["01-a.json"]))).toEqual({ private_batch_probe: 1 });
      await batch.getByLabel("Replace input for file 2").setInputFiles({ name: "fixed.json", mimeType: "application/json", buffer: Buffer.from('{"b":2}') });
      await batch.getByRole("button", { name: "Retry file 2", exact: true }).click(); await expect(batch.getByText("2 of 2 files succeeded.")).toBeVisible();
      const finalDownload = page.waitForEvent("download"); await batch.getByRole("button", { name: "Download successful results ZIP" }).click(); const zip = unzipSync(await bytes(await finalDownload));
      expect(Object.keys(zip).sort()).toEqual(["01-a.json", "02-fixed.json"]); expect(JSON.parse(strFromU8(zip["02-fixed.json"]))).toEqual({ b: 2 }); await fits(page);
      expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toContain("private_batch_probe");
      await batch.getByRole("button", { name: "Clear batch", exact: true }).click(); await expect(batch.getByRole("listitem")).toHaveCount(0);
    });
    test("HAR comparison shows sanitized regressions and clears stale differences", async ({ page }) => {
      await page.goto("/tools/har-analyzer"); const panel = page.locator(".har-comparison"); await panel.locator("summary").click(); await panel.getByRole("button", { name: "Load comparison example" }).click(); await panel.getByRole("button", { name: "Compare captures", exact: true }).click();
      await expect(panel.getByRole("heading", { name: "Capture differences" })).toBeVisible(); await expect(panel.getByText("2 → 2 requests; 1 → 2 HTTP errors.")).toBeVisible(); await fits(page);
      await panel.getByLabel("Show differences").selectOption("slower"); await expect(panel.getByRole("status")).toContainText("1 matching groups");
      const downloaded = page.waitForEvent("download"); await panel.getByRole("button", { name: "Download sanitized comparison" }).click(); const report = JSON.parse((await bytes(await downloaded)).toString()); expect(report.groups.some((row: { durationDeltaMs: number }) => row.durationDeltaMs === 120)).toBe(true); expect(JSON.stringify(report)).not.toContain("example-only");
      await panel.getByLabel("After HAR JSON").fill("{}"); await expect(panel.getByRole("heading", { name: "Capture differences" })).toHaveCount(0); await panel.getByRole("button", { name: "Compare captures", exact: true }).click(); await expect(panel.getByRole("alert")).toContainText("HAR log");
      await page.getByRole("button", { name: "Clear", exact: true }).click(); await panel.locator("summary").click(); await expect(panel.getByLabel("Before HAR JSON")).toHaveValue("");
    });
  });
}
test("collection setup renames, reorders and carries workflows without working data", async ({ page }) => {
  await page.goto(`/workflows#recipe=${encodeURIComponent(JSON.stringify(jsonRecipe))}`);
  await page.locator("#pipeline-input").fill('{"private_collection_probe":true}');
  await page.getByLabel("Pipeline Name").fill("JSON cleanup"); await page.getByRole("button", { name: /Save to Local Storage/ }).click();
  await page.goto("/workbench"); const collections = page.getByRole("region", { name: "Project collections" });
  await collections.getByLabel("Collection name").fill("Original"); await collections.getByRole("button", { name: "Create collection" }).click();
  await collections.getByLabel("Rename Original").fill("Client A"); await collections.getByRole("button", { name: "Rename collection", exact: true }).click();
  for (const slug of ["json-formatter", "json-minifier"]) { await collections.getByLabel("Add a tool to Client A").selectOption(slug); await collections.getByRole("button", { name: "Add tool", exact: true }).click(); }
  await collections.getByRole("button", { name: "Move JSON Minifier up in Client A", exact: true }).click();
  await collections.getByLabel("Add a saved workflow to Client A").selectOption({ label: "JSON cleanup" }); await collections.getByRole("button", { name: "Add workflow", exact: true }).click();
  const downloaded = page.waitForEvent("download"); await collections.getByRole("button", { name: "Export all collections", exact: true }).click(); const setup = await bytes(await downloaded);
  expect(setup.toString()).not.toContain("private_collection_probe"); const parsed = JSON.parse(setup.toString()); expect(parsed.collections[0].tools).toEqual(["json-minifier", "json-formatter"]); expect(parsed.collections[0].workflows[0].recipe).toEqual(jsonRecipe);
  await page.evaluate(() => localStorage.removeItem("code-station-collections-v1")); await page.reload();
  await collections.getByLabel("Import collection setup").setInputFiles({ name: "setup.json", mimeType: "application/json", buffer: setup }); await collections.getByRole("button", { name: "Import 1 collections", exact: true }).click();
  await expect(collections.getByRole("heading", { name: "Client A", exact: true })).toBeVisible(); await collections.getByRole("link", { name: "JSON cleanup", exact: true }).click(); await expect(page.locator("#pipeline-input")).not.toHaveValue('{"private_collection_probe":true}');
  const batch = page.getByRole("region", { name: "Batch workflow execution" }); await batch.getByLabel("Saved recipe for batch").selectOption({ label: "JSON cleanup" }); await batch.getByRole("button", { name: "Use saved recipe", exact: true }).click();
});


test("generated XLSX and modified PDF outputs reach real file receivers", async ({ page }) => {
  await page.goto("/tools/json-to-excel"); await page.getByLabel("JSON array of objects", { exact: true }).fill('[{"name":"Ada"}]');
  await page.getByRole("button", { name: "Process", exact: true }).click(); await expect(page.getByLabel("Send file output to")).toBeVisible();
  await page.getByLabel("Send file output to").selectOption("excel-to-json"); await page.getByRole("button", { name: "Open with file output", exact: true }).click();
  await expect(page).toHaveURL(/\/tools\/excel-to-json$/); await expect(page.getByText("Local workbook ready. Choose the action to process it.")).toBeVisible();
  await page.getByRole("button", { name: "Process", exact: true }).click(); await expect(page.getByLabel("Generated text", { exact: true })).toContainText("Ada");
  const pdf = await PDFDocument.create(); pdf.addPage(); await page.goto("/tools/pdf-watermark");
  await page.locator('input[type="file"]').first().setInputFiles({ name: "before.pdf", mimeType: "application/pdf", buffer: Buffer.from(await pdf.save()) });
  await page.getByRole("button", { name: "Apply Watermark & Preview", exact: true }).click(); await expect(page.getByLabel("Send file output to")).toBeVisible();
  await page.getByLabel("Send file output to").selectOption("pdf-rotate"); await page.getByRole("button", { name: "Open with file output", exact: true }).click();
  await expect(page).toHaveURL(/\/tools\/pdf-rotate$/); await expect(page.getByText("Selected: pdf-watermark-output.pdf", { exact: true })).toBeVisible();
  const downloaded = page.waitForEvent("download"); await page.getByRole("button", { name: "Rotate & Download PDF", exact: true }).click();
  const output = await PDFDocument.load(await bytes(await downloaded)); expect(output.getPageCount()).toBe(1); expect(output.getPage(0).getRotation().angle).toBe(90);
});

test("CSV batch uses its declared source format in the local worker", async ({ page }) => {
  const recipe = { version: 2, source: "csv", steps: ["csv-to-json", "json-formatter"] };
  await page.goto(`/workflows#recipe=${encodeURIComponent(JSON.stringify(recipe))}`); const batch = page.getByRole("region", { name: "Batch workflow execution" });
  await batch.getByLabel("Batch input files").setInputFiles([{ name: "january.csv", mimeType: "text/csv", buffer: Buffer.from("name,total\nAda,20") }, { name: "february.csv", mimeType: "text/csv", buffer: Buffer.from("name,total\nLin,40") }]);
  await batch.getByRole("button", { name: "Run batch", exact: true }).click(); await expect(batch.getByText("2 of 2 files succeeded.")).toBeVisible();
  const downloaded = page.waitForEvent("download"); await batch.getByRole("button", { name: "Download successful results ZIP" }).click(); const zip = unzipSync(await bytes(await downloaded));
  expect(JSON.parse(strFromU8(zip["01-january.json"]))).toEqual([{ name: "Ada", total: "20" }]); expect(JSON.parse(strFromU8(zip["02-february.json"]))).toEqual([{ name: "Lin", total: "40" }]);
});
