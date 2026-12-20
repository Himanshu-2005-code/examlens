import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./test";

// Automated accessibility scan (WCAG 2.1 A/AA rules) of every main page.
const PAGES = ["dashboard", "plan", "practice", "exam", "focus", "topics", "topics/t0", "ask", "repeats", "syllabus", "accuracy", "papers", "courses", "settings", "help"];

test("pages have no serious accessibility problems", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/");
  const welcome = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  const problems: string[] = welcome.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `welcome: ${v.id} (${v.nodes.length})`);
  await page.getByRole("button", { name: "Try the demo in one click" }).click();
  await expect(page.getByRole("heading", { name: "Must-do topics" })).toBeVisible();
  for (const p of PAGES) {
    await page.goto(`/#/${p}`);
    await page.waitForTimeout(800);
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    for (const v of r.violations) {
      if (v.impact === "serious" || v.impact === "critical") {
        problems.push(`${p}: ${v.id} — ${v.help} (${v.nodes.length}) e.g. ${v.nodes[0]?.target.join(" ")}`);
      }
    }
  }
  // The same check in dark mode.
  await page.goto("/#/settings");
  await page.getByRole("button", { name: "Dark", exact: true }).click();
  for (const p of ["welcome", "dashboard", "topics/t0", "ask", "exam", "plan", "accuracy", "settings"]) {
    await page.goto(`/#/${p}`);
    await page.waitForTimeout(800);
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    for (const v of r.violations) {
      if (v.impact === "serious" || v.impact === "critical") {
        problems.push(`dark ${p}: ${v.id} — ${v.help} (${v.nodes.length}) e.g. ${v.nodes[0]?.target.join(" ")}`);
      }
    }
  }
  expect(problems).toEqual([]);
});
