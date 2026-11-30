import { test, expect, type Page, type Download } from "@playwright/test";
import { unzipSync, strFromU8 } from "fflate";
const label = (document: string, path: (string | null)[]) => document + " $" + path.map(part => part === null ? "[*]" : `[${JSON.stringify(part)}]`).join("");
async function choose(page: Page, document: string, path: (string | null)[], action: string, group?: string) {
  const name = label(document, path); await page.getByLabel(`Select ${name}`, { exact: true }).check(); await page.getByRole("combobox", { name: `Action for ${name}`, exact: true }).selectOption(action);
  if (group) await page.getByLabel(`Public group for ${name}`, { exact: true }).fill(group);
}
async function downloaded(download: Download) { const chunks: Buffer[] = []; const stream = await download.createReadStream(); for await (const chunk of stream!) chunks.push(Buffer.from(chunk)); return Buffer.concat(chunks); }
async function fits(page: Page) { expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true); }
for (const width of [310, 768, 1440]) test(`reviewed redaction and original-free ZIP at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 }); await page.goto("/tools/data-redactor");
  await page.getByRole("button", { name: "Load redaction example" }).click(); await page.getByRole("button", { name: "Inspect fields", exact: true }).click();
  await choose(page, "document-1", ["customers", null, "id"], "replace", "customer"); await choose(page, "document-1", ["customers", null, "email"], "replace", "email"); await choose(page, "document-1", ["customers", null, "token"], "remove");
  await page.getByRole("button", { name: "Transform selected fields", exact: true }).click();
  const output = JSON.parse(await page.getByLabel("Transformed output document-1", { exact: true }).textContent() ?? "{}");
  expect(output.customers[0]).toMatchObject({ id: "customer_0001", email: "email_0001" }); expect(output.customers[0]).not.toHaveProperty("token"); expect(output.customers[1].id).toBe(output.customers[0].id);
  const downloadButton = page.getByRole("button", { name: "Download reviewed reproduction pack", exact: true }); await expect(downloadButton).toBeDisabled();
  await page.getByLabel(/I reviewed every transformed output/).check(); const waiting = page.waitForEvent("download"); await downloadButton.click(); const files = unzipSync(await downloaded(await waiting));
  expect(Object.keys(files).sort()).toEqual(["README.txt", "redaction-report.json", "transformed-01.json"]); const all = Object.values(files).map(value => strFromU8(value)).join("\n"); for (const original of ["ada@example.com", "example-token-not-live"]) expect(all).not.toContain(original);
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).not.toContain("example-token-not-live"); await fits(page);
  await page.getByRole("textbox", { name: "Input for document-1", exact: true }).fill('{"changed":"value"}'); await expect(downloadButton).toHaveCount(0); await expect(page.getByRole("heading", { name: "Choose explicit field rules" })).toHaveCount(0);
});

test("shared JSON/CSV groups preserve aliases through reinspection and Clear releases them", async ({ page }) => {
  await page.goto("/tools/data-redactor");
  await page.getByRole("button", { name: /open command palette/i }).click(); await expect(page.getByRole("dialog", { name: "Command palette", exact: true })).toBeVisible(); await page.keyboard.press("Escape"); await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("textbox", { name: "Input for document-1", exact: true }).fill('{"id":"private-customer-one"}'); await page.getByRole("button", { name: "Add document", exact: true }).click(); await page.getByLabel("Format for document-2").selectOption("csv"); await page.getByRole("textbox", { name: "Input for document-2", exact: true }).fill('customer_id,total\nprivate-customer-one,10\nprivate-customer-one,20');
  async function transform() { await page.getByRole("button", { name: "Inspect fields", exact: true }).click(); await choose(page, "document-1", ["id"], "replace", "customer"); await choose(page, "document-2", ["customer_id"], "replace", "customer"); await page.getByRole("button", { name: "Transform selected fields", exact: true }).click(); }
  await transform(); await expect(page.getByLabel("Transformed output document-1", { exact: true })).toContainText("customer_0001"); await expect(page.getByLabel("Transformed output document-2", { exact: true })).toContainText("customer_0001,10");
  await page.getByRole("textbox", { name: "Input for document-1", exact: true }).fill('{"id":"private-customer-two"}'); await transform(); await expect(page.getByLabel("Transformed output document-1", { exact: true })).toContainText("customer_0002"); await expect(page.getByLabel("Transformed output document-2", { exact: true })).toContainText("customer_0001,10");
  await page.getByRole("button", { name: "Clear session", exact: true }).click(); await expect(page.getByRole("textbox", { name: "Input for document-1", exact: true })).toHaveValue(""); await expect(page.getByRole("textbox", { name: "Input for document-2", exact: true })).toHaveCount(0); await expect(page.getByRole("heading", { name: "Review transformed output" })).toHaveCount(0);
});

test("unselected copies block export and malformed local input cannot produce a pack", async ({ page }) => {
  await page.goto("/tools/data-redactor"); await page.getByRole("textbox", { name: "Input for document-1", exact: true }).fill('{"token":"private-live-marker","other":"private-live-marker"}'); await page.getByRole("button", { name: "Inspect fields", exact: true }).click(); await choose(page, "document-1", ["token"], "mask"); await page.getByRole("button", { name: "Transform selected fields", exact: true }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("identical selected values remain"); await page.getByLabel(/I reviewed every transformed output/).check(); await expect(page.getByRole("button", { name: "Download reviewed reproduction pack", exact: true })).toBeDisabled();
  await choose(page, "document-1", ["other"], "mask"); await page.getByRole("button", { name: "Transform selected fields", exact: true }).click(); await expect(page.locator("main").getByRole("alert")).toHaveCount(0); await expect(page.getByLabel(/I reviewed every transformed output/)).not.toBeChecked();
  await page.getByRole("textbox", { name: "Input for document-1", exact: true }).fill('{"duplicate":1,"duplicate":2}'); await page.getByRole("button", { name: "Inspect fields", exact: true }).click(); await expect(page.locator("main").getByRole("alert")).toContainText("invalid or ambiguous JSON"); await expect(page.getByRole("button", { name: "Download reviewed reproduction pack", exact: true })).toHaveCount(0);
});

test("redaction is discoverable without putting pasted input in the URL", async ({ page }) => {
  await page.goto("/"); const input = '{"email":"private-search@example.com"}'; await page.getByRole("combobox", { name: "Search all tools" }).fill(input); await page.getByRole("option", { name: /Reviewed Data Redactor/ }).click(); await expect(page).toHaveURL(/\/tools\/data-redactor$/); await expect(page.getByRole("textbox", { name: "Input for document-1", exact: true })).toHaveValue(input); await expect(page.getByRole("heading", { name: "Choose explicit field rules" })).toHaveCount(0);
});

test("browser WebMCP inspection and transformed output match the explicit rule contract", async ({ page }) => {
  await page.addInitScript(() => { const tools: Record<string, unknown> = {}; Object.defineProperty(window, "__redactionTools", { value: tools }); Object.defineProperty(document, "modelContext", { configurable: true, value: { registerTool(tool: { name: string }) { tools[tool.name] = tool; }, unregisterTool(name: string) { delete tools[name]; } } }); });
  await page.goto("/tools/data-redactor"); await expect.poll(() => page.evaluate(() => Object.keys((window as unknown as { __redactionTools: Record<string, unknown> }).__redactionTools))).toContain("codestation_data_redactor");
  const result = await page.evaluate(async () => { const tools = (window as unknown as { __redactionTools: Record<string, { execute: (input: unknown) => Promise<unknown> }> }).__redactionTools; return tools.codestation_data_redactor.execute({ input: '{"token":"private-agent-marker"}', options: { format: "json", rules: JSON.stringify([{ document: "document-1", path: ["token"], action: "mask" }]) } }); });
  expect(JSON.stringify(result)).toContain("[REDACTED]"); expect(JSON.stringify(result)).not.toContain("private-agent-marker"); await expect(page.locator('[data-webmcp-slug="data-redactor"]').first()).toBeVisible();
});

test("local CSV files, reviewed notes and optional workflows export without source metadata", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", request => requests.push(request.url() + (request.postData() ?? "")));
  await page.addInitScript(() => localStorage.setItem("codestation_saved_recipes", JSON.stringify([{ id: "public-recipe", name: "CSV cleanup", recipe: { version: 2, source: "csv", steps: ["csv-to-json"], input: "excluded-recipe-input" }, updatedAt: "2026-11-30" }])));
  await page.goto("/tools/data-redactor"); await page.getByLabel("Format for document-1").selectOption("csv");
  await page.getByLabel("Local file for document-1").setInputFiles({ name: "private-customer-filename.csv", mimeType: "text/csv", buffer: Buffer.from('email,total\nprivate-file@example.com,10') });
  await expect(page.getByRole("textbox", { name: "Input for document-1", exact: true })).toHaveValue(/private-file@example.com/);
  await page.getByRole("button", { name: "Inspect fields", exact: true }).click(); await choose(page, "document-1", ["email"], "replace", "email"); await page.getByRole("button", { name: "Transform selected fields", exact: true }).click();
  await page.getByRole("combobox", { name: "Optional workflow instructions", exact: true }).selectOption("public-recipe");
  const notes = page.getByRole("textbox", { name: "Reviewed reproduction notes (included in the pack)", exact: true });
  await notes.fill("Fails for private-file@example.com"); await page.getByLabel(/I reviewed every transformed output/).check();
  const button = page.getByRole("button", { name: "Download reviewed reproduction pack", exact: true }); await button.click();
  await expect(page.locator("main").getByRole("alert")).toContainText("notes contain a selected original value"); await expect(page.getByLabel("Transformed output document-1", { exact: true })).toContainText("email_0001,10");
  await notes.fill("Import transformed-01.csv; total must remain 10."); await page.getByLabel(/I reviewed every transformed output/).check(); const waiting = page.waitForEvent("download"); await button.click(); const files = unzipSync(await downloaded(await waiting));
  expect(JSON.parse(strFromU8(files["workflow.json"]))).toEqual({ version: 2, source: "csv", steps: ["csv-to-json"] }); expect(strFromU8(files["README.txt"])).toContain("total must remain 10");
  const contents = Object.values(files).map(value => strFromU8(value)).join("\n"); for (const value of ["private-file@example.com", "private-customer-filename.csv", "excluded-recipe-input"]) expect(contents).not.toContain(value);
  expect(requests.join("\n")).not.toContain("private-file@example.com"); expect(requests.join("\n")).not.toContain("private-customer-filename.csv");
  const storage = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage })); expect(storage).not.toContain("private-file@example.com"); expect(storage).not.toContain("private-customer-filename.csv");
});
