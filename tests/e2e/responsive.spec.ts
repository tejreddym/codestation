import { expect, test, type Page } from "@playwright/test";
import { stations } from "../../config/stations";
import { tools } from "../../config/tools";

async function expectPageFits(page: Page, label: string) {
  const size = await page.evaluate(() => {
    const viewport = document.documentElement.clientWidth;
    const content = document.documentElement.scrollWidth;
    return {
      viewport, content,
      offenders: content <= viewport ? [] : [...document.querySelectorAll("main *")]
        .filter(el => el.getBoundingClientRect().right > viewport + 1 && !el.closest("svg"))
        .slice(0, 8).map(el => `${el.tagName}.${el.className}`),
    };
  });
  expect.soft(size.content, `${label}: horizontal page overflow ${JSON.stringify(size.offenders)}`).toBeLessThanOrEqual(size.viewport);
}

test.describe("Responsive header", () => {
  for (const theme of ["light", "dark"] as const) {
    test(`${theme}: consistent logo, reachable controls, navigation and dialogs`, async ({ page }) => {
      test.setTimeout(90_000);
      await page.addInitScript(value => localStorage.setItem("code-station-theme", value), theme);
      await page.goto("/");
      await expect(page.getByRole("button", { name: `Switch to ${theme === "light" ? "dark" : "light"} mode` })).toBeVisible();
      // Exercise the optional install controls too, without invoking an install.
      await page.evaluate(() => window.dispatchEvent(new Event("beforeinstallprompt", { cancelable: true })));
      await expect(page.getByRole("button", { name: "Install App", exact: true })).toBeVisible();
      for (const width of [310, 360, 390, 600, 720, 768, 1024, 1200, 1201, 1280, 1440, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        await expectPageFits(page, `homepage ${theme} ${width}px`);
        await expect(page.locator(".header [data-command-palette-shell]")).toHaveCount(1);
        await expect(page.locator(".header .launcher-button")).toHaveCount(0);
        if (width <= 720) {
          expect((await page.locator(".header").boundingBox())!.height).toBeLessThanOrEqual(80);
          await expect(page.locator(".header-preferences")).toBeHidden();
        }
        const brand = page.locator(".header .brand");
        await expect(brand).toHaveText("{ }Code Station");
        const mark = await brand.locator(".station-mark").evaluate(el => ({
          width: (el as HTMLElement).offsetWidth,
          height: (el as HTMLElement).offsetHeight,
          font: getComputedStyle(el).fontSize,
        }));
        expect(mark).toEqual({ width: 28, height: 28, font: "10px" });
        const controls = await page.locator(".header-actions > button").evaluateAll(elements =>
          elements.map(el => {
            const rect = el.getBoundingClientRect();
            return { left: rect.left, right: rect.right, width: rect.width, height: rect.height };
          }),
        );
        for (const control of controls) {
          expect(control.left).toBeGreaterThanOrEqual(0);
          expect(control.right).toBeLessThanOrEqual(width);
          expect(control.width).toBeGreaterThanOrEqual(44);
          expect(control.height).toBeGreaterThanOrEqual(44);
        }
        for (let index = 1; index < controls.length; index++) {
          expect(controls[index].left).toBeGreaterThanOrEqual(controls[index - 1].right);
        }
        if (width > 720) {
          const logo = await brand.boundingBox();
          expect(logo!.x + logo!.width).toBeLessThanOrEqual(controls[0].left);
        }
        const menu = page.getByRole("button", { name: "Menu", exact: true });
        if (width <= 1200) {
          await menu.click();
          await expect(page.getByRole("navigation", { name: "Primary" }).getByRole("link")).toHaveCount(7);
          await expect(page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Stations" })).toBeVisible();
          await expect(page.getByRole("button", { name: "Install App", exact: true })).toBeVisible();
          await expect(page.getByRole("button", { name: /Switch to .* mode/ })).toBeVisible();
          await expectPageFits(page, `expanded menu ${width}px`);
          await page.getByRole("button", { name: "Close", exact: true }).click();
          await expect(page.getByRole("navigation", { name: "Primary" })).toBeHidden();
        } else {
          await expect(menu).toBeHidden();
          await expect(page.getByRole("navigation", { name: "Primary" })).toBeVisible();
        }
      }
      await page.setViewportSize({ width: 310, height: 700 });
      await page.getByRole("button", { name: /open command palette/ }).click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await expectPageFits(page, "mobile command palette");
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: "Menu", exact: true }).click();
      await page.getByRole("button", { name: /Switch to .* mode/ }).click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme === "light" ? "dark" : "light");
      await page.goto("/docs#cli-curl", { waitUntil: "networkidle" });
      const section = await page.locator("#cli-curl").boundingBox();
      const header = await page.locator(".header").boundingBox();
      expect(section!.y).toBeGreaterThanOrEqual(header!.y + header!.height);
    });
  }
});

const routes = [...new Set([
  "/", "/tools", "/docs", "/pro", "/about", "/site-directory", "/workbench", "/settings",
  "/workflows", "/batch-images", "/feedback", "/contact", "/privacy", "/terms",
  "/licenses", "/accessibility", "/offline", "/compare", "/compare/it-tools",
  "/compare/cyberchef", "/compare/devtoys", "/embed/json-formatter",
  ...stations.map(station => station.route),
  ...tools.map(tool => `/tools/${tool.slug}`),
])];

test.describe("Site-wide responsive routes", () => {
  for (let offset = 0; offset < routes.length; offset += 25) {
    const batch = routes.slice(offset, offset + 25);
    test(`route batch ${offset / 25 + 1}: ${batch[0]} through ${batch.at(-1)}`, async ({ page }) => {
      test.setTimeout(120_000);
      // Keep optional third-party ads/analytics out of local layout acceptance checks.
      await page.route(/^https?:\/\//, route => {
        const hostname = new URL(route.request().url()).hostname;
        return ["localhost", "127.0.0.1"].includes(hostname) ? route.continue() : route.abort();
      });
      for (const path of batch) {
        await page.setViewportSize({ width: 310, height: 900 });
        const response = await page.goto(path, { waitUntil: "networkidle" });
        expect(response?.status(), path).toBe(200);
        for (const width of [310, 768, 1440]) {
          await page.setViewportSize({ width, height: 900 });
          await expectPageFits(page, `${path} ${width}px`);
        }
      }
    });
  }
});
