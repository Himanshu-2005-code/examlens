import type { Analysis } from "../engine/analyze";
import type { PlanDay } from "../engine/plan";

const pct = (x: number) => `${Math.round(x * 100)}%`;
const fmtDate = (d: Date) =>
  new Date(d).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });

/** A Markdown study report: priorities, repeats and the plan. */
export function toMarkdown(analysis: Analysis, plan: PlanDay[], course: string): string {
  const lines: string[] = [];
  lines.push(`# ExamLens report — ${course}`, "");
  lines.push(
    `Built from ${analysis.papers.length} papers (${analysis.years[0]}–${analysis.years[analysis.years.length - 1]}), ${analysis.questions.length} questions, ${analysis.topics.length} topics.`,
    "",
  );
  lines.push("## Topics by priority", "", "| # | Topic | Asked in | Chance next paper | Expected marks |", "|---|---|---|---|---|");
  analysis.topics.forEach((t, i) =>
    lines.push(`| ${i + 1} | ${t.label} | ${t.years.join(", ")} | ${pct(t.probability)} | ${t.expectedMarks.toFixed(1)} |`),
  );
  lines.push("", "## Questions that keep coming back", "");
  for (const r of analysis.repeats) lines.push(`- **${r.years.join(", ")}** — ${r.text}`);
  if (plan.length) {
    lines.push("", "## Revision plan", "");
    for (const day of plan) {
      lines.push(`### Day ${day.index + 1} · ${fmtDate(day.date)} (${day.hours} h)`);
      for (const item of day.items) lines.push(`- [ ] ${item.kind === "revise" ? "Revise: " : ""}${item.label} — ${item.hours} h`);
      lines.push("");
    }
  }
  return lines.join("\n");
}

export function download(filename: string, content: string, type = "text/markdown") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
