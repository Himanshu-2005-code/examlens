import { test as base } from "@playwright/test";

/**
 * All end-to-end tests start offline from Hugging Face, so they test the
 * guaranteed path: everything must work with keyword matching alone.
 * Set HF_MOCK=/path/to/model-repo-copy to serve the AI model from disk
 * instead and test the AI path (see e2e/ai.spec.ts).
 */
export const test = base.extend({
  page: async ({ page }, provide) => {
    const mock = process.env.HF_MOCK;
    await page.route("https://huggingface.co/**", async (route) => {
      if (!mock) return route.abort();
      const m = new URL(route.request().url()).pathname.match(/^\/([^/]+\/[^/]+)\/resolve\/[^/]+\/(.+)$/);
      if (!m) return route.fulfill({ status: 404, body: "" });
      const fs = await import("node:fs");
      const file = `${mock}/${m[1]}/${m[2]}`;
      if (!fs.existsSync(file)) return route.fulfill({ status: 404, body: "" });
      await route.fulfill({ status: 200, body: fs.readFileSync(file), headers: { "access-control-allow-origin": "*" } });
    });
    await provide(page);
  },
});
export { expect } from "@playwright/test";
