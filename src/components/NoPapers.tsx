import { Link, navigate } from "../state/router";
import { useStore } from "../state/store";
import { PageHeader } from "./Shell";
import { useSample } from "./useSample";

/** Shown on any study page while the course has no papers yet. */
export function NoPapers({ title }: { title: string }) {
  const { course } = useStore();
  const trySample = useSample(location.hash.slice(1) || "/dashboard");

  return (
    <div>
      <PageHeader title={title} />
      <div className="empty-state no-papers">
        <p className="topic-name">{course ? `“${course.name}” has no past papers yet.` : "You haven't added any past papers yet."}</p>
        <p className="muted">
          {title} needs papers to work with. Add two or more past papers of one course (PDF, photo or pasted text), or try
          the app with five sample papers first.
        </p>
        <div className="row-left">
          <button className="btn btn-primary" onClick={() => navigate(course ? "/papers" : "/new")}>
            Add past papers
          </button>
          <button className="btn" onClick={trySample}>
            Try with sample papers
          </button>
          <Link to="/help">How it works</Link>
        </div>
      </div>
    </div>
  );
}
