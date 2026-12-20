import type { PageProps } from "../App";
import { Gate } from "../components/Gate";
import { PageHeader } from "../components/Shell";
import { SyllabusView } from "../components/SyllabusView";
import { navigate } from "../state/router";
import { useStore } from "../state/store";

export function SyllabusPage({ course, result }: PageProps) {
  const { updateCourse } = useStore();
  return (
    <Gate result={result}>
      {(analysis) => (
        <div>
          <PageHeader title="Syllabus check" lede="See which syllabus units your papers ask about, and which they have never examined." />
          <SyllabusView
            analysis={analysis}
            syllabus={course.syllabus}
            setSyllabus={(syllabus) => updateCourse(course.id, { syllabus })}
            onOpenTopic={(id) => navigate(`/topics/${id}`)}
          />
        </div>
      )}
    </Gate>
  );
}
