import { type Page } from "@playwright/test";
import { expect, test } from "./test";
import { fileURLToPath } from "node:url";

const fixture = (name: string) => fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url));

const PAGES = [
  ["Home", "Good"],
  ["Revision plan", "Revision plan"],
  ["Practice", "Practice"],
  ["Mock exam", "Mock exam"],
  ["Focus timer", "Focus timer"],
  ["Topics", "Topics"],
  ["Ask your papers", "Ask your papers"],
  ["Repeated questions", "Repeated questions"],
  ["Syllabus check", "Syllabus check"],
  ["Accuracy check", "Accuracy check"],
  ["Past papers", "Past papers"],
  ["My courses", "My courses"],
  ["Settings", "Settings"],
  ["Help & FAQ", "Help & FAQ"],
] as const;

/** Fail the test on any uncaught error or console error from the app. */
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !/ServiceWorker|service worker/i.test(m.text())) errors.push(m.text());
  });
  return errors;
}

async function loadSample(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Try the demo in one click" }).click();
  await expect(page.getByRole("heading", { name: "Must-do topics" })).toBeVisible();
}

const stored = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("examlens.v2") ?? "null"));

test("every page in the menu opens without errors", async ({ page }) => {
  const errors = watchErrors(page);
  await loadSample(page);
  for (const [link, heading] of PAGES) {
    await page.getByRole("complementary", { name: "Main menu" }).getByRole("link", { name: link, exact: true }).click();
    await expect(page.locator("h1").first()).toContainText(heading);
  }
  expect(errors).toEqual([]);
});

test("the sample analysis finds topics, repeats and an accuracy check", async ({ page }) => {
  await loadSample(page);
  await expect(page.locator(".must-do li")).toHaveCount(6);
  await expect(page.getByText(/Due this time/)).toBeVisible();
  await page.goto("/#/accuracy");
  await expect(page.getByText(/Predicting 2024 from 2021–2023/)).toBeVisible();
  await page.goto("/#/repeats");
  expect(await page.locator(".repeat").count()).toBeGreaterThan(5);
});

test("ratings, notes, plan ticks and settings survive a reload", async ({ page }) => {
  await loadSample(page);

  await page.goto("/#/practice");
  await page.getByRole("button", { name: /Don't know/ }).click();
  await page.keyboard.press("2");

  await page.goto("/#/topics/t0");
  await page.getByLabel("My notes").fill("ER: entities are rectangles, relationships diamonds.");

  await page.goto("/#/plan");
  await page.locator(".plan-item input[type=checkbox]").first().check();

  await page.goto("/#/settings");
  await page.getByLabel("Exam date").fill("2027-01-20");
  await page.getByRole("button", { name: "Dark", exact: true }).click();

  await page.reload();
  await page.goto("/#/topics/t0");
  await expect(page.getByLabel("My notes")).toHaveValue("ER: entities are rectangles, relationships diamonds.");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  const s = await stored(page);
  const course = s.courses[0];
  expect(Object.keys(course.confidence).length).toBeGreaterThanOrEqual(1);
  expect(course.done.length).toBe(1);
  expect(course.examDate).toBe("2027-01-20");

  await page.goto("/#/plan");
  await expect(page.locator(".plan-item input[type=checkbox]").first()).toBeChecked();
});

test("a course can be made from pasted papers", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/#/new");
  await page.getByLabel("Course name", { exact: true }).fill("Operating Systems");
  await page.getByRole("button", { name: "Next: add papers →" }).click();
  const papers: Array<[string, string]> = [
    ["2023", "Q1. (a) Explain paging with a diagram. [5]\n(b) Compare paging and segmentation. [3]\nQ2. Explain the banker's algorithm for deadlock avoidance. [8]"],
    ["2024", "Q1. Explain paging and the role of the TLB. [6]\nQ2. Explain deadlock avoidance using the banker's algorithm. [8]\nQ3. Compare FCFS and round robin scheduling. [4]"],
    ["2025", "Q1. (a) What is paging? Explain with a diagram. [5]\n(b) Explain thrashing. [3]\nQ2. Describe the banker's algorithm. [8]"],
  ];
  for (const [year, text] of papers) {
    await page.getByLabel("Or paste one paper's text").fill(text);
    await page.getByLabel("Year of pasted paper", { exact: true }).fill(year);
    await page.getByRole("button", { name: "Add paper" }).click();
  }
  await expect(page.locator(".paper-table tbody tr")).toHaveCount(3);
  await page.getByRole("button", { name: "Next: syllabus →" }).click();
  await page.getByRole("button", { name: "Skip and see results →" }).click();
  await expect(page.getByRole("region", { name: "Here's what we found" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Must-do topics" })).toBeVisible();
  await expect(page.locator(".topbar")).toContainText("Operating Systems");
  await page.goto("/#/repeats");
  await expect(page.getByText(/banker/i).first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("PDF and photo uploads are read, the photo by OCR", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("/#/new");
  await page.getByLabel("Course name", { exact: true }).fill("DBMS");
  await page.getByRole("button", { name: "Next: add papers →" }).click();
  await page.locator("input[type=file]").setInputFiles([fixture("dbms-2021.pdf"), fixture("scan-2023.png")]);
  await expect(page.locator(".paper-table tbody tr")).toHaveCount(2, { timeout: 150_000 });
  const counts = await page.locator(".paper-table tbody tr td:nth-child(3)").allInnerTexts();
  for (const c of counts) expect(Number(c)).toBeGreaterThan(8);
});

test("a paper's text can be corrected and the analysis updates", async ({ page }) => {
  await loadSample(page);
  await page.goto("/#/papers");
  await page.getByRole("link", { name: "Edit text" }).first().click();
  const box = page.getByLabel("Paper text");
  await box.fill(`${await box.inputValue()}\nQ10. Explain the two-phase commit protocol in distributed databases. [5]`);
  await expect(page.getByText(/How ExamLens reads it: 13 questions/)).toBeVisible();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.locator("h1")).toContainText("Past papers");
  await page.goto("/#/syllabus");
  const row = page.locator("tr", { hasText: "Distributed databases" });
  await expect(row).not.toContainText("Never asked");
});

test("mock exam: sit, mark and keep the score", async ({ page }) => {
  await loadSample(page);
  await page.goto("/#/exam");
  await page.getByRole("tab", { name: "Sit the exam" }).click();
  await page.getByRole("button", { name: "Start the timer" }).click();
  await expect(page.locator(".timer")).toBeVisible();
  await page.locator(".exam-list textarea").first().fill("A transaction has the ACID properties: atomicity, consistency, isolation, durability.");
  await page.getByRole("button", { name: "Finish and mark" }).click();
  await expect(page.getByText("Terms past questions on this topic use").first()).toBeVisible();
  await page.getByRole("button", { name: "Save score" }).click();
  await expect(page.locator(".history li")).toHaveCount(1);
  await page.reload();
  await page.getByRole("tab", { name: /My scores \(1\)/ }).click();
  await expect(page.locator(".history li")).toHaveCount(1);
});

test("an unfinished mock exam is kept if you leave the page", async ({ page }) => {
  await loadSample(page);
  await page.goto("/#/exam");
  await page.getByRole("tab", { name: "Sit the exam" }).click();
  await page.getByRole("button", { name: "Start the timer" }).click();
  await page.locator(".exam-list textarea").first().fill("my draft answer");
  await page.goto("/#/topics");
  await page.goto("/#/exam");
  await page.getByRole("tab", { name: "Sit the exam" }).click();
  await expect(page.locator(".exam-list textarea").first()).toHaveValue("my draft answer");
});

test("focus timer logs a completed session and keeps running across pages", async ({ page }) => {
  await page.clock.install();
  await loadSample(page);
  await page.goto("/#/focus");
  await page.getByRole("button", { name: "Start" }).click();
  await page.clock.runFor(5 * 60_000);
  await page.goto("/#/topics");
  await page.goto("/#/focus");
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
  await page.clock.runFor(21 * 60_000);
  await expect(page.getByRole("button", { name: "Break", exact: true })).toHaveClass(/active/);
  const s = await stored(page);
  const minutes = Object.values(s.courses[0].focus as Record<string, number>).reduce((a, b) => a + b, 0);
  expect(minutes).toBe(25);
});

test("courses can be added, renamed, switched and deleted", async ({ page }) => {
  await loadSample(page);
  await page.goto("/#/new");
  await page.getByLabel("Course name", { exact: true }).fill("Networks");
  await page.getByRole("button", { name: "Next: add papers →" }).click();
  await page.getByLabel("Or paste one paper's text").fill("Q1. Explain TCP congestion control. [5]\nQ2. Explain the OSI model. [5]");
  await page.getByLabel("Year of pasted paper", { exact: true }).fill("2024");
  await page.getByRole("button", { name: "Add paper" }).click();
  await page.getByRole("button", { name: "Next: syllabus →" }).click();
  await page.getByRole("button", { name: "Skip and see results →" }).click();
  await expect(page.locator(".topbar")).toContainText("Networks");

  await page.goto("/#/courses");
  await expect(page.locator(".course-card")).toHaveCount(2);
  const card = page.locator(".course-card").nth(1);
  await expect(card).toContainText("Networks");
  await card.getByRole("button", { name: "Rename" }).click();
  await card.getByLabel("Course name").fill("Computer Networks");
  await card.getByRole("button", { name: "Save" }).click();
  await expect(page.locator(".course-card", { hasText: "Computer Networks" })).toBeVisible();

  await page.locator("#course-select").selectOption({ label: "Database Management Systems (sample)" });
  await expect(page.locator(".topbar")).toContainText("Database Management Systems");

  page.once("dialog", (d) => d.accept());
  await page.locator(".course-card", { hasText: "Computer Networks" }).getByRole("button", { name: "Delete" }).click();
  await expect(page.locator(".course-card")).toHaveCount(1);
});

test("a share link opens the same analysis in another browser", async ({ page, browser }) => {
  await loadSample(page);
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: "Share" }).click();
  const url = await page.evaluate(() => navigator.clipboard.readText());
  expect(url).toContain("#s=");
  const other = await browser.newContext();
  const p2 = await other.newPage();
  await p2.goto(url);
  await expect(p2.getByRole("heading", { name: "Must-do topics" })).toBeVisible();
  await expect(p2.locator(".topbar")).toContainText("Database Management Systems");
  await other.close();
});

test("a backup can be downloaded and restored", async ({ page }) => {
  await loadSample(page);
  await page.goto("/#/topics/t1");
  await page.getByLabel("My notes").fill("backup note");
  await page.goto("/#/settings");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download backup" }).click();
  const file = await (await download).path();

  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete all data" }).click();
  expect((await stored(page)).courses).toHaveLength(0);

  page.once("dialog", (d) => d.accept());
  await page.locator("input[type=file][accept*=json]").setInputFiles(file!);
  await expect(page.getByText("Backup restored.")).toBeVisible();
  await page.goto("/#/topics/t1");
  await expect(page.getByLabel("My notes")).toHaveValue("backup note");
});

test("browser back and forward move between pages", async ({ page }) => {
  await loadSample(page);
  await page.goto("/#/topics");
  await page.locator(".topic-head").first().click();
  await expect(page).toHaveURL(/#\/topics\/t0/);
  await page.goBack();
  await expect(page.locator("h1")).toHaveText("Topics");
  await page.goForward();
  await expect(page).toHaveURL(/#\/topics\/t0/);
});

test("an unknown topic or paper shows a friendly message", async ({ page }) => {
  await loadSample(page);
  await page.goto("/#/topics/t999");
  await expect(page.getByText(/no longer exists/)).toBeVisible();
  await page.goto("/#/papers/nope");
  await expect(page.getByText(/isn't in this course/)).toBeVisible();
});

test("the next-step card tracks progress and can be hidden", async ({ page }) => {
  await loadSample(page);
  const guide = page.getByRole("region", { name: "Your next step" });
  await expect(guide).toContainText("Study the top topic");
  // The sample comes with a syllabus, so one step starts done.
  await expect(guide).toContainText("1 of 5 done");
  await page.goto("/#/topics/t0");
  await page.getByLabel("My notes").fill("x");
  await page.goto("/#/dashboard");
  await expect(guide).toContainText("2 of 5 done");
  await expect(guide).toContainText("Rate 5 likely topics");
  await guide.getByRole("button", { name: "Hide" }).click();
  await expect(guide).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("region", { name: "Your next step" })).toHaveCount(0);
});

test("a name in Settings personalises the greeting and the Saved sign appears", async ({ page }) => {
  await loadSample(page);
  await page.goto("/#/settings");
  await page.getByLabel("Your name (optional)").fill("Asha");
  await expect(page.getByText("✓ Saved")).toBeVisible();
  await page.reload();
  await page.goto("/#/dashboard");
  await expect(page.locator("h1")).toContainText("Asha");
  await page.goto("/#/help");
  await expect(page.getByRole("heading", { name: "How your work is saved" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "What each page is for" })).toBeVisible();
});

test("a brand-new user can reach every page and is told what to do first", async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Set up my course →" })).toBeVisible();
  const menu = page.getByRole("complementary", { name: "Main menu" });
  await menu.getByRole("link", { name: "Home", exact: true }).click();
  await expect(page.getByText(/haven't added any past papers yet/)).toBeVisible();
  await menu.getByRole("link", { name: "Mock exam", exact: true }).click();
  await expect(page.locator("h1")).toHaveText("Mock exam");
  await page.getByRole("button", { name: "Try with sample papers" }).click();
  await expect(page.locator(".seg-tabs")).toBeVisible();
  await page.goto("/#/welcome");
  await expect(page.getByText("Continue where you left off")).toBeVisible();
  await page.getByRole("link", { name: /Repeated questions →/ }).click();
  await expect(page.locator("h1")).toHaveText("Repeated questions");
  expect(errors).toEqual([]);
});

test("each page offers a next step, and the journey goes round", async ({ page }) => {
  await loadSample(page);
  const order = ["Topics", "Ask your papers", "Repeated questions", "Syllabus check", "Accuracy check", "Practice", "Mock exam", "Revision plan", "Focus timer", "Good"];
  for (const heading of order) {
    await page.getByRole("navigation", { name: "Next step" }).getByRole("link").click();
    await expect(page.locator("h1").first()).toContainText(heading);
  }
});

test("Ask your papers finds past questions without the AI model", async ({ page }) => {
  const errors = watchErrors(page);
  await loadSample(page);
  await page.goto("/#/ask");
  await expect(page.getByText(/keyword/i).first()).toBeVisible();
  await page.getByLabel("Your question").fill("ACID properties");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByText(/Asked \d+ times?/)).toBeVisible();
  await expect(page.locator(".ask-hit").first()).toContainText("ACID");
  await page.locator(".ask-hit a").first().click();
  await expect(page).toHaveURL(/#\/topics\/t\d+/);
  expect(errors).toEqual([]);
});

test("the top-bar switch changes light and dark mode, and accent and animation settings save", async ({ page }) => {
  await loadSample(page);
  const theme = () => page.evaluate(() => document.documentElement.dataset.theme);
  const before = await theme();
  await page.getByRole("button", { name: /Switch to (dark|light) mode/ }).click();
  expect(await theme()).not.toBe(before);
  await page.goto("/#/settings");
  await page.getByRole("button", { name: "teal accent" }).click();
  await page.getByRole("button", { name: "Reduced" }).click();
  await page.reload();
  expect(await page.evaluate(() => [document.documentElement.dataset.accent, document.documentElement.dataset.motion])).toEqual(["teal", "reduced"]);
});

test("with Hugging Face unreachable the app says so and keeps working", async ({ page }) => {
  await loadSample(page);
  await page.goto("/#/settings");
  await expect(page.locator(".ai-state")).toContainText(/couldn't|offline|too long|Keyword/i, { timeout: 30_000 });
  await page.getByRole("button", { name: "Off (keywords only)" }).click();
  await expect(page.locator(".ai-state")).toContainText("off");
  await page.goto("/#/topics");
  await expect(page.locator(".topic-list > li").first()).toBeVisible();
});

test("the top bar and the dashboard agree on the days left to the exam", async ({ page }) => {
  await loadSample(page);
  await page.goto("/#/dashboard");
  const chip = await page.locator(".countdown").innerText();
  const lede = await page.locator("main").innerText();
  const n = chip.match(/(\d+) days? to exam/)?.[1];
  expect(n).toBeTruthy();
  expect(lede).toContain(`${n} day`);
});

test("the opening animation plays on a new visit, not on every reload, and can be replayed", async ({ page }) => {
  // Behave like a normal browser (the intro is skipped for automated browsers).
  await page.addInitScript(() => Object.defineProperty(navigator, "webdriver", { get: () => false }));
  await page.goto("/");
  await expect(page.locator(".intro")).toBeAttached();
  await page.waitForTimeout(2300);
  await expect(page.locator(".intro")).not.toBeAttached();
  await page.reload();
  await page.waitForTimeout(300);
  await expect(page.locator(".intro")).not.toBeAttached();
  // Coming back more than 30 minutes later shows it again.
  await page.evaluate(() => localStorage.setItem("examlens.introAt", String(Date.now() - 31 * 60 * 1000)));
  await page.reload();
  await expect(page.locator(".intro")).toBeAttached();
  await page.waitForTimeout(2300);
  await page.goto("/#/settings");
  await page.getByRole("button", { name: /Replay opening animation/ }).click();
  await expect(page.locator(".intro")).toBeAttached();
  await expect(page).toHaveURL(/#\/welcome/);
  await expect(page.getByRole("heading", { name: /past papers already know/ })).toBeVisible();
});
