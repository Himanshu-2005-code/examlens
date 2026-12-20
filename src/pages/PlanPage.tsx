import type { PageProps } from "../App";
import { Gate } from "../components/Gate";
import { PlanView } from "../components/PlanView";
import { PageHeader } from "../components/Shell";
import { download, toIcs, toMarkdown } from "../lib/export";
import { useStore } from "../state/store";

export function PlanPage({ course, result, plan }: PageProps) {
  const { updateCourse } = useStore();
  const done = new Set(course.done);
  return (
    <Gate result={result}>
      {(analysis) => (
        <div>
          <PageHeader
            title="Revision plan"
            lede="Your days until the exam, split by the marks each topic is likely to carry and by how well you know it."
          />
          <PlanView
            plan={plan}
            examDate={course.examDate}
            setExamDate={(examDate) => updateCourse(course.id, { examDate })}
            hoursPerDay={course.hoursPerDay}
            setHoursPerDay={(hoursPerDay) => updateCourse(course.id, { hoursPerDay })}
            done={done}
            toggleDone={(key) =>
              updateCourse(course.id, (c) => ({ done: c.done.includes(key) ? c.done.filter((k) => k !== key) : [...c.done, key] }))
            }
            onExport={() => download("examlens-plan.md", toMarkdown(analysis, plan, course.name))}
            onCalendar={() => download("examlens-plan.ics", toIcs(plan, course.name), "text/calendar")}
            weakCount={Object.values(course.confidence).filter((c) => c !== "know").length}
          />
        </div>
      )}
    </Gate>
  );
}
