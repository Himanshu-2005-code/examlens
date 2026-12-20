import { expect, test } from "@playwright/test";

test("on a phone, the tab bar and menu reach every page", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try the demo in one click" }).click();
  await expect(page.getByRole("heading", { name: "Must-do topics" })).toBeVisible();

  const tabbar = page.getByRole("navigation", { name: "Quick menu" });
  await tabbar.getByRole("link", { name: /Practice/ }).click();
  await expect(page.locator("h1")).toHaveText("Practice");

  await tabbar.getByRole("button", { name: /More/ }).click();
  const menu = page.getByRole("complementary", { name: "Main menu" });
  await expect(menu).toBeInViewport();
  await menu.getByRole("link", { name: "Accuracy check" }).click();
  await expect(page.locator("h1")).toHaveText("Accuracy check");
  await expect(menu).not.toBeInViewport();
});

test("on a phone, nothing is wider than the screen", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try the demo in one click" }).click();
  await expect(page.getByRole("heading", { name: "Must-do topics" })).toBeVisible();
  for (const path of ["/#/dashboard", "/#/plan", "/#/exam", "/#/topics/t0", "/#/focus", "/#/settings"]) {
    await page.goto(path);
    await page.waitForTimeout(300);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `horizontal overflow on ${path}`).toBeLessThanOrEqual(1);
  }
});
