import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./", import.meta.url)) } },
  oxc: { jsx: { runtime: "automatic" } },
  test: {
    exclude: ["**/node_modules/**", "**/.next/**", "**/tests/playwright/**", "**/*.spec.ts", "**/playwright-report/**", "**/test-results/**"],
    setupFiles: ["./vitest.setup.ts"],
  },
});
