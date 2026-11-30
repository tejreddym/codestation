import { expect, test, type Locator, type Page } from "@playwright/test";

async function paste(field: Locator, text: string) {
  await field.focus();
  if (!/[\r\n]/.test(text)) {
    await field.fill(text);
    return;
  }
  await field.evaluate((element, value) => {
    const data = new DataTransfer();
    data.setData("text/plain", value);
    element.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: data }));
  }, text);
}

async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual((await page.viewportSize())!.width);
}

test.describe("Unified search and pasted content", () => {
  test.beforeEach(async ({ page }) => {
    await page.route(/^https?:\/\//, route => ["localhost", "127.0.0.1"].includes(new URL(route.request().url()).hostname) ? route.continue() : route.abort());
  });

  for (const width of [310, 768, 1440]) {
    test(`${width}px: one header search and native-field input handoff`, async ({ page }) => {
      test.setTimeout(90_000);
      await page.setViewportSize({ width, height: 900 });
      const text = '  {\n  "private_search_probe": "' + "x".repeat(2300) + '-source-end",\n  "active": true\n}\n';
      const leakedRequests: string[] = [];
      page.on("request", request => {
        if (request.url().includes("private_search_probe") || request.postData()?.includes("private_search_probe")) leakedRequests.push(request.url());
      });
      for (const surface of ["home", "directory", "station", "workbench", "converters", "header"]) {
        await page.goto(surface === "home" ? "/" : surface === "directory" ? "/tools" : surface === "station" ? "/stations/json-data"
          : surface === "workbench" ? "/workbench" : surface === "converters" ? "/stations/converters" : "/about", { waitUntil: "networkidle" });
        await expect(page.locator(".header [data-command-palette-shell]")).toHaveCount(1);
        await expect(page.locator(".header .launcher-button")).toHaveCount(0);
        if (width === 310) expect((await page.locator(".header").boundingBox())!.height).toBeLessThanOrEqual(80);
        if (surface === "header") await page.getByRole("button", { name: /open command palette/i }).click();
        const field = surface === "home" || surface === "header" ? page.getByRole("combobox") : surface === "directory" ? page.getByRole("searchbox", { name: "Find a tool" })
          : page.getByRole("textbox", { name: `Search ${surface === "station" ? "JSON & Data" : surface === "converters" ? "Converters" : "Workbench"} tools` });
        await paste(field, text);
        await expect(page.getByText(/Looks like JSON/)).toBeVisible();
        await fits(page);
        const converter = surface === "converters";
        if (surface === "home" || surface === "header") {
          await field.press("Enter");
        } else {
          await page.getByRole("link").filter({ has: page.getByRole("heading", { name: converter ? "JSON to YAML" : "JSON Formatter", exact: true }) }).click();
        }
        await expect(page).toHaveURL(new RegExp(`/tools/${converter ? "json-to-yaml" : "json-formatter"}$`));
        await expect(page.getByLabel("JSON input", { exact: true })).toHaveValue(text);
        await expect(page.getByText("Result ready.", { exact: true })).toHaveCount(0);
        expect(await page.evaluate(() => JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } }))).not.toContain("private_search_probe");
        await fits(page);
        await page.reload({ waitUntil: "networkidle" });
        await expect(page.getByLabel("JSON input", { exact: true })).toHaveValue("");
      }
      expect(leakedRequests).toEqual([]);
    });
  }

  test("suggestions reach real tool inputs and normal name search remains available", async ({ page }) => {
    for (const fixture of [
      { text: "1728000000000", slug: "unix-milliseconds-converter", field: "Timestamp in milliseconds" },
      { text: "*/5 * * * *", slug: "cron-explainer", field: "Cron expression" },
      { text: "SELECT id FROM search_probe_table", slug: "sql-formatter", field: "SQL text" },
      { text: "# Search probe\n\n```js\nlet x = 1;\n```", slug: "markdown-preview", field: "Markdown text" },
      { text: "10.10.0.0/24", slug: "cidr-calculator", field: "IPv4 Address & CIDR Prefix" },
      { text: "<<<<<<< HEAD\nours\n=======\ntheirs\n>>>>>>> branch", slug: "conflict-parse", field: "Conflict File Content" },
      { text: "https://example.com/search_probe?a=1", slug: "url-parser", field: "URL" },
    ]) {
      await page.goto("/", { waitUntil: "networkidle" });
      const search = page.getByRole("combobox", { name: "Search all tools" });
      await paste(search, fixture.text);
      await search.press("Enter");
      await expect(page).toHaveURL(new RegExp(`/tools/${fixture.slug}$`));
      await expect(page.getByLabel(fixture.field, { exact: true })).toHaveValue(fixture.text);
      await expect(page.getByText("Result ready.", { exact: true })).toHaveCount(0);
    }
    await page.goto("/");
    const field = page.getByRole("combobox", { name: "Search all tools" });
    await field.fill("json formatter");
    await expect(page.getByRole("option", { name: /JSON Formatter/ })).toBeVisible();
    await expect(page.getByText(/Looks like/)).toHaveCount(0);
    await field.fill("not-a-tool-zzzz");
    await expect(page.getByText("No available tools match that search.")).toBeVisible();
    await field.fill("SGVsbG8gd29ybGQ=");
    await expect(page.getByText(/Possible Base64/)).toBeVisible();
    await field.fill("x".repeat(200001));
    await expect(page.getByText(/support up to 200,000 characters/)).toBeVisible();
    await page.getByRole("button", { name: "Clear search" }).click();
    await expect(page.getByRole("listbox")).toHaveCount(0);
  });
});
