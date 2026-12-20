import { expect, test } from "./test";

// Runs the real on-device model. Needs a local copy of the model repo:
// HF_MOCK=/path/containing/Xenova/all-MiniLM-L6-v2 npx playwright test ai
test.skip(!process.env.HF_MOCK, "set HF_MOCK to run the AI model test");

test("the AI model loads, refines topics and answers questions by meaning", async ({ page }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.getByRole("button", { name: "Try the demo in one click" }).click();
  await expect(page.getByRole("heading", { name: "Must-do topics" })).toBeVisible();
  await expect(page.getByRole("link", { name: /^AI ready/ })).toBeVisible({ timeout: 150_000 });

  await page.getByRole("link", { name: "Ask your papers" }).first().click();
  await expect(page.getByText(/Matching by meaning/)).toBeVisible();
  await page.getByLabel("Your question").fill("how does the database come back after a crash");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  const first = page.locator(".ask-hit").first();
  await expect(first).toContainText(/recovery|ARIES|checkpoint/i, { timeout: 30_000 });
  // All three recovery questions, from three different years.
  await expect(page.locator(".ask-hit").filter({ hasText: /recovery|ARIES/i })).toHaveCount(3);

  for (const [chip, expected] of [
    ["Compare B+ tree and hash indexing", /B\+ tree|hash/i],
    ["A money transfer that must be all or nothing", /ACID/],
  ] as const) {
    await page.getByRole("button", { name: chip }).click();
    await expect(page.locator(".ask-hit").first()).toContainText(expected);
    const texts = await page.locator(".ask-hit p").allInnerTexts();
    console.log(chip, "→", texts.length, texts.map((t) => t.slice(0, 50)));
  }
  expect(errors).toEqual([]);
});
