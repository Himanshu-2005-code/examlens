import { SAMPLE_COURSE, SAMPLE_PAPERS, SAMPLE_SYLLABUS } from "../data/samples";
import { detectYear } from "../engine/split";
import { navigate } from "../state/router";
import { blankCourse, useStore } from "../state/store";

/** Opens the sample DBMS course, creating it the first time. */
export function useSample(to = "/dashboard?welcome=1") {
  const { state, addCourse, setActive } = useStore();
  return () => {
    const existing = state.courses.find((c) => c.name === SAMPLE_COURSE && c.papers.length);
    if (existing) {
      setActive(existing.id);
    } else {
      const c = blankCourse(
        SAMPLE_COURSE,
        SAMPLE_PAPERS.map((p, i) => ({ id: `sample-${i}`, name: p.name, year: detectYear(p.name, p.text) ?? 2021 + i, text: p.text })),
      );
      c.syllabus = SAMPLE_SYLLABUS;
      addCourse(c);
    }
    navigate(to);
  };
}
