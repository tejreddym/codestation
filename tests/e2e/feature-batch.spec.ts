import { test, expect, type Page } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import ExcelJS from "exceljs";
import { zipSync, strToU8 } from "fflate";
async function fits(page: Page) { expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true); }
async function upload(page: Page, name: string, buffer: Buffer, mimeType = "application/octet-stream") {
  await page.goto("/");
  const detector = page.getByRole("main").locator(".local-file-discovery"); await detector.locator("summary").click();
  await detector.locator('input[type="file"]').setInputFiles({ name, mimeType, buffer });
  await expect(detector.getByText("Checking this file locally…")).toBeHidden();
  return detector;
}
for (const width of [310, 768, 1440]) {
  test.describe(`${width}px feature batch`, () => {
    test.use({ viewport: { width, height: 900 } });
    test("search aliases and examples populate native search", async ({ page }) => {
      await page.goto("/"); const search = page.getByRole("combobox", { name: "Search all tools" });
      await search.fill("pretty json"); await search.press("Enter"); await expect(page).toHaveURL(/\/tools\/json-formatter$/);
      await page.goto("/"); await page.locator(".search-examples summary").click(); await page.locator(".search-examples").getByRole("button", { name: /JSON/ }).click();
      await expect(page.getByText(/Looks like JSON/)).toBeVisible(); await fits(page);
    });
    test("collections persist only names and tool IDs", async ({ page }) => {
      await page.goto("/workbench"); const collections = page.getByRole("region", { name: "Project collections" });
      await collections.getByLabel("Collection name").fill("API project"); await collections.getByRole("button", { name: "Create collection" }).click();
      await collections.getByLabel("Add a tool to API project").selectOption("json-formatter"); await collections.getByRole("button", { name: "Add tool", exact: true }).click();
      await page.reload(); await expect(collections.getByRole("link", { name: "JSON Formatter" })).toBeVisible(); await fits(page);
      const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("code-station-collections-v1")!));
      expect(Object.keys(stored[0]).sort()).toEqual(["id", "name", "tools"]); expect(stored[0].tools).toEqual(["json-formatter"]);
      await page.goto("/tools/json-minifier"); await page.getByText("Save to collection", { exact: true }).click(); await page.locator(".collection-picker select").selectOption(stored[0].id); await page.getByRole("button", { name: "Save tool", exact: true }).click(); await expect(page.getByText("Tool saved to collection.")).toBeVisible();
    });
    test("exact tokenizer worker and explicit estimates", async ({ page }) => {
      await page.goto("/tools/ai-token-counter");
      await expect(page.getByText(/Exact text-token count · o200k_base/)).toBeVisible();
      await page.locator("#token-text-input").fill("Hello, world!");
      await expect(page.locator('[class*="metricCard"]').filter({ hasText: "Total Tokens" }).locator('[class*="metricValue"]')).toHaveText("4");
      await page.locator("#token-model-select").selectOption("gpt-4"); await expect(page.getByText(/Exact text-token count · cl100k_base/)).toBeVisible();
      await page.locator("#token-model-select").selectOption("claude-3-5"); await expect(page.getByText(/Estimated tokens and approximate segment boundaries/)).toBeVisible(); await fits(page);
      await expect(page.locator("main").getByRole("alert")).toHaveCount(0);
    });
    test("HAR file handoff, worker, redaction, download and stale result invalidation", async ({ page }) => {
      const har = JSON.stringify({ log: { version: "1.2", entries: [{ startedDateTime: "2026-01-01T00:00:00Z", time: 123, request: { method: "GET", url: "https://user:private-password@example.com/api?token=private-query", headers: [{ name: "Authorization", value: "private-header" }] }, response: { status: 404, bodySize: 44, content: { size: 88, mimeType: "application/json", text: "private-response" } }, timings: { wait: 100, receive: 23 } }] } });
      const detector = await upload(page, "wrong.png", Buffer.from(har));
      await expect(detector.getByText(/HAR 1.2 capture/)).toBeVisible(); await detector.getByRole("button", { name: "Open in HAR Network Analyzer" }).click();
      await expect(page).toHaveURL(/\/tools\/har-analyzer$/); await expect(page.getByLabel("HAR 1.2 JSON")).toHaveValue(har); await expect(page.getByRole("heading", { name: "Network capture summary" })).toHaveCount(0);
      await page.getByRole("button", { name: "Analyze HAR", exact: true }).click(); await expect(page.getByRole("heading", { name: "Network capture summary" })).toBeVisible(); await fits(page);
      await page.getByRole("button", { name: "Inspect request 1" }).click(); await expect(page.getByText("https://example.com/api?[redacted]", { exact: false }).first()).toBeVisible();
      const download = page.waitForEvent("download"); await page.getByRole("button", { name: "Download sanitized summary" }).click(); const downloaded = await download; const stream = await downloaded.createReadStream(); const chunks: Buffer[] = []; for await (const chunk of stream!) chunks.push(Buffer.from(chunk)); const sanitized = Buffer.concat(chunks).toString();
      for (const secret of ["private-password", "private-query", "private-header", "private-response"]) expect(sanitized).not.toContain(secret);
      expect(await page.evaluate(() => JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } }))).not.toContain("private-");
      await page.getByLabel("HAR 1.2 JSON").fill("{}"); await expect(page.getByRole("heading", { name: "Network capture summary" })).toHaveCount(0); await page.getByRole("button", { name: "Analyze HAR", exact: true }).click(); await expect(page.locator("main").getByRole("alert")).toContainText("HAR log");
    });
    test("JSON file and output transfer preserve data without automatic execution", async ({ page }) => {
      const original = '  {\n"private-fixture": [1,2,3]\n}\n'; const detector = await upload(page, "data.jpg", Buffer.from(original));
      await detector.getByRole("button", { name: "Open in JSON Formatter", exact: true }).click(); await expect(page.locator('textarea[name="input"]')).toHaveValue(original);
      await page.getByRole("button", { name: "Format JSON", exact: true }).click();
      const output = await page.locator('pre[aria-label]').first().textContent();
      await page.getByLabel("Send output to").selectOption("ai-token-counter"); await page.getByRole("button", { name: "Open with output" }).click();
      await expect(page.locator("#token-text-input")).toHaveValue(output!); await fits(page);
      expect(await page.evaluate(() => JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } }))).not.toContain("private-fixture");
    });
  });
}
test("binary content recognition and file handoffs to specialized controls", async ({ page }) => {
  const pdf = await PDFDocument.create(); pdf.addPage();
  let detector = await upload(page, "wrong.txt", Buffer.from(await pdf.save())); await expect(detector.getByText(/PDF document/)).toBeVisible(); await detector.getByRole("button", { name: "Open in PDF Rotator" }).click(); await expect(page).toHaveURL(/\/tools\/pdf-rotate$/); await expect(page.getByText("local-document.pdf", { exact: false }).first()).toBeVisible();
  const png = Buffer.from(await page.evaluate(() => { const canvas = document.createElement("canvas"); canvas.width = 1; canvas.height = 1; return canvas.toDataURL("image/png").split(",")[1]; }), "base64");
  detector = await upload(page, "wrong.svg", png); await expect(detector.getByText(/PNG image/)).toBeVisible(); await detector.getByRole("button", { name: "Open in Image Dimension Inspector" }).click(); await expect(page).toHaveURL(/\/tools\/image-dimension-inspector$/); await expect(page.getByText("Local image ready. Choose the action to process it.")).toBeVisible(); await page.getByRole("button", { name: "Inspect", exact: true }).click(); await expect(page.getByText("Result ready.", { exact: true })).toBeVisible();
  const workbook = new ExcelJS.Workbook(); workbook.addWorksheet("Sheet1").addRows([["name"], ["Ada"]]);
  detector = await upload(page, "wrong.json", Buffer.from(await workbook.xlsx.writeBuffer())); await expect(detector.getByText(/XLSX workbook/)).toBeVisible(); await detector.getByRole("button", { name: "Open in Spreadsheet Viewer" }).click(); await expect(page).toHaveURL(/\/tools\/spreadsheet-viewer$/); await expect(page.getByText("Local workbook ready. Choose the action to process it.")).toBeVisible();
  detector = await upload(page, "wrong.csv", Buffer.from(zipSync({ "hello.txt": strToU8("Local archive") }))); await expect(detector.getByText(/ZIP archive/)).toBeVisible(); await detector.getByRole("button", { name: "Open in ZIP Extractor" }).click(); await expect(page).toHaveURL(/\/tools\/zip-extractor$/); await expect(page.getByText("hello.txt", { exact: false }).first()).toBeVisible();
});

test("HAR canonical metadata and browser-native WebMCP execution", async ({ page }) => {
  await page.addInitScript(() => {
    const registered: Record<string, unknown> = {};
    Object.defineProperty(window, "__harTools", { value: registered });
    Object.defineProperty(document, "modelContext", { configurable: true, value: {
      registerTool(tool: { name: string }) { registered[tool.name] = tool; },
      unregisterTool(name: string) { delete registered[name]; },
    } });
  });
  await page.goto("/tools/har-analyzer");
  await expect(page.getByRole("heading", { level: 1, name: "HAR Network Analyzer" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "What does this tool do?" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "How to use it?" })).toBeVisible();
  await expect(page.locator('[data-webmcp-slug="har-analyzer"]').first()).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/tools\/har-analyzer$/);
  const schemas = await page.locator('script[type="application/ld+json"]').allTextContents();
  const noindex = await page.locator('meta[name="robots"]').getAttribute("content");
  if (noindex?.includes("noindex")) expect(schemas).toEqual([]);
  else for (const kind of ["FAQPage", "HowTo", "SoftwareApplication"]) expect(schemas.join(" ")).toContain(kind);
  await expect.poll(() => page.evaluate(() => Object.keys((window as unknown as { __harTools: Record<string, unknown> }).__harTools))).toContain("codestation_har_analyzer");
  const response = await page.evaluate(async () => {
    const registered = (window as unknown as { __harTools: Record<string, { execute: (args: { input: string }) => Promise<{ content: { text: string }[] }> }> }).__harTools;
    return registered.codestation_har_analyzer.execute({ input: '{"log":{"version":"1.2","entries":[]}}' });
  });
  expect(JSON.parse(response.content[0].text).requestCount).toBe(0);
});

test("workflow real engine failure can resume with a repaired later step", async ({ page }) => {
  const recipe = { version: 2, source: "json-array", steps: ["json-formatter", "json-to-csv"] };
  await page.goto(`/workflows#recipe=${encodeURIComponent(JSON.stringify(recipe))}`);
  await page.locator("#pipeline-input").fill('{"a":1}');
  await page.getByRole("button", { name: /Run All Steps/ }).click();
  await expect(page.getByRole("button", { name: "Retry / resume from step 2" })).toBeVisible();
  await expect(page.getByText(/Pipeline stopped: Step 2/)).toBeVisible();
  await page.getByText("View Recipe JSON Schema / Paste Recipe", { exact: true }).click();
  await page.getByLabel("Paste Recipe JSON").fill(JSON.stringify({ ...recipe, steps: ["json-formatter", "json-minifier"] }));
  await page.getByRole("button", { name: "Import Recipe JSON" }).click();
  await page.getByRole("button", { name: "Retry / resume from step 2" }).click();
  await expect(page.getByText(/Pipeline complete in/)).toBeVisible();
  await expect(page.locator("#pipeline-input")).toHaveValue('{"a":1}');
  await fits(page);
});

test("palette file handoff closes the dialog and only loads input", async ({ page }) => {
  await page.goto("/"); await page.getByRole("button", { name: /open command palette/i }).click();
  const dialog = page.getByRole("dialog"); await dialog.locator(".local-file-discovery summary").click();
  await dialog.locator('input[type="file"]').setInputFiles({ name: "local.json", mimeType: "application/json", buffer: Buffer.from('{"palette":1}') });
  await dialog.getByRole("button", { name: "Open in JSON Formatter", exact: true }).click();
  await expect(dialog).toBeHidden(); await expect(page).toHaveURL(/\/tools\/json-formatter$/);
  await expect(page.locator('textarea[name="input"]')).toHaveValue('{"palette":1}');
});
