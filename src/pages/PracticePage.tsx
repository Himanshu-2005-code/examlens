import type { PageProps } from "../App";
import { Gate } from "../components/Gate";
import { PracticeView } from "../components/PracticeView";
import { PageHeader } from "../components/Shell";
import { navigate } from "../state/router";
import { useStore } from "../state/store";

export function PracticePage({ course, result }: PageProps) {
  const { updateCourse } = useStore();
  return (
    <Gate result={result}>
      {(analysis) => (
        <div>
          <PageHeader
            title="Practice"
            lede="Go through the likeliest questions and be honest: could you write a full-marks answer now? Your answers reshape your plan."
          />
          <PracticeView
            analysis={analysis}
            course={course.name}
            confidence={course.confidence}
            setConfidence={(label, c) =>
              updateCourse(course.id, (cur) => {
                const next = { ...cur.confidence };
                if (c) next[label] = c;
                else delete next[label];
                return { confidence: next };
              })
            }
            onPlan={() => navigate("/plan")}
          />
        </div>
      )}
    </Gate>
  );
}
