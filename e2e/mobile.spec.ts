import { expect, test } from "./test";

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

test("the welcome page never scrolls sideways, on a phone or a narrow laptop window", async ({ page }) => {
  for (const width of [390, 1237, 1366]) {
    await page.setViewportSize({ width, height: 860 });
    await page.goto("/#/welcome");
    await page.waitForTimeout(1500);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over, `overflow at ${width}px`).toBeLessThanOrEqual(0);
  }
});

test("in dark device mode the switch offers light mode", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/#/welcome");
  await expect(page.getByRole("button", { name: "Switch to light mode" })).toBeVisible();
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe("light");
});
