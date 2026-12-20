import type { Topic } from "./analyze";

export interface PlanItem {
  topicId: string;
  label: string;
  hours: number;
  kind: "learn" | "revise" | "mock";
  /** Past questions to practise in this slot. */
  practice: string[];
}

export interface PlanDay {
  index: number;
  date: Date;
  items: PlanItem[];
  hours: number;
}

export type Confidence = "know" | "shaky" | "dont";

export interface PlanOptions {
  days: number;
  hoursPerDay: number;
  start?: Date;
  /** Self-rated confidence per topic label, from practice mode. */
  confidence?: Record<string, Confidence>;
}

/** How much more (or less) time a topic gets for each confidence rating. */
export const CONFIDENCE_WEIGHT: Record<Confidence, number> = { know: 0.4, shaky: 1.3, dont: 1.7 };

const round = (h: number) => Math.round(h * 4) / 4;

/**
 * Turn topic predictions into a day-by-day revision plan.
 *
 * - 80% of the time goes to first passes, split by expected marks
 *   (square-rooted, so small topics still get a slot).
 * - The final day (if there are 3+ days) is a timed mock paper made of the
 *   most-repeated questions.
 * - Topics in the top third get a short second revision pass near the end,
 *   because spaced repetition beats one long session.
 * - Practice-mode ratings scale each topic's time: weak topics get more.
 */
export function buildPlan(topics: Topic[], { days, hoursPerDay, start = new Date(), confidence = {} }: PlanOptions): PlanDay[] {
  const d = Math.max(1, Math.floor(days));
  const h = Math.max(0.5, hoursPerDay);
  const weightOf = (t: Topic) => t.expectedMarks * (confidence[t.label] ? CONFIDENCE_WEIGHT[confidence[t.label]] : 1);
  // Topics you rated "don't know" move up; ones you know move down.
  const ranked = topics
    .filter((t) => t.expectedMarks > 0)
    .slice(0, 40)
    .sort((a, b) => weightOf(b) - weightOf(a));
  const plan: PlanDay[] = Array.from({ length: d }, (_, i) => {
    const date = new Date(start);
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() + i);
    return { index: i, date, items: [], hours: 0 };
  });
  if (ranked.length === 0) return plan;

  const mockDay = d >= 3 ? d - 1 : -1;
  const studyDays = mockDay >= 0 ? d - 1 : d;
  const studyHours = studyDays * h;
  const reviseTopics = d >= 2 ? ranked.slice(0, Math.max(1, Math.ceil(ranked.length / 3))) : [];
  const reviseBudget = reviseTopics.length ? studyHours * 0.2 : 0;
  const learnBudget = studyHours - reviseBudget;

  const weights = ranked.map((t) => Math.sqrt(weightOf(t)));
  const total = weights.reduce((a, b) => a + b, 0);
  const learnHours = weights.map((w) => Math.max(0.25, round((w / total) * learnBudget)));

  const practiceFor = (t: Topic, n: number) => t.questions.slice(0, n).map((q) => `${q.year} ${q.label}: ${q.text}`);

  // Fill days in order; a topic may spill over into the next day.
  let day = 0;
  const place = (item: PlanItem, lastDay: number) => {
    let remaining = item.hours;
    while (remaining > 0.01 && day <= lastDay) {
      const free = h - plan[day].hours;
      if (free < 0.25) {
        day++;
        continue;
      }
      const take = round(Math.min(free, remaining));
      if (take <= 0) {
        day++;
        continue;
      }
      plan[day].items.push({ ...item, hours: take });
      plan[day].hours += take;
      remaining -= take;
    }
  };

  const learnLastDay = Math.max(0, studyDays - (reviseTopics.length ? Math.max(1, Math.round(studyDays * 0.2)) : 0) - 1);
  ranked.forEach((t, i) =>
    place({ topicId: t.id, label: t.label, hours: learnHours[i], kind: "learn", practice: practiceFor(t, 3) }, learnLastDay),
  );
  // Anything that did not fit spills into the revision days.
  if (reviseTopics.length) {
    day = Math.max(day, learnLastDay + 1);
    const each = round(reviseBudget / reviseTopics.length) || 0.25;
    reviseTopics.forEach((t) =>
      place({ topicId: t.id, label: t.label, hours: each, kind: "revise", practice: practiceFor(t, 2) }, studyDays - 1),
    );
  }
  if (mockDay >= 0) {
    const top = ranked.filter((t) => t.repeats.length > 0).slice(0, 6);
    plan[mockDay].items.push({
      topicId: "mock",
      label: "Timed mock paper from the most-repeated questions",
      hours: h,
      kind: "mock",
      practice: (top.length ? top : ranked.slice(0, 6)).map((t) => (t.repeats[0]?.text ?? t.questions[0].text)),
    });
    plan[mockDay].hours = h;
  }
  return plan;
}
