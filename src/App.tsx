import { useEffect, useMemo, useState } from "react";
import { buildPlan, type PlanDay } from "./engine/plan";
import { readShared } from "./lib/share";
import { AccuracyPage } from "./pages/AccuracyPage";
import { AskPage } from "./pages/AskPage";
import { CoursesPage } from "./pages/CoursesPage";
import { DashboardPage } from "./pages/DashboardPage";
import { ExamPage } from "./pages/ExamPage";
import { FocusPage } from "./pages/FocusPage";
import { HelpPage } from "./pages/HelpPage";
import { PaperEditPage, PapersPage } from "./pages/PapersPage";
import { PlanPage } from "./pages/PlanPage";
import { PracticePage } from "./pages/PracticePage";
import { RepeatsPage } from "./pages/RepeatsPage";
import { SettingsPage } from "./pages/SettingsPage";
import { SyllabusPage } from "./pages/SyllabusPage";
import { TopicPage } from "./pages/TopicPage";
import { TopicsPage } from "./pages/TopicsPage";
import { SetupPage } from "./pages/SetupPage";
import { WelcomePage } from "./pages/WelcomePage";
import { FocusTicker } from "./components/FocusTicker";
import { Intro } from "./components/Intro";
import { NoPapers } from "./components/NoPapers";
import { NAV } from "./components/Shell";
import { Shell } from "./components/Shell";
import { UpdateBanner } from "./components/UpdateBanner";
import { blankCourse, StoreProvider, useStore, type Course } from "./state/store";
import { navigate, useRoute } from "./state/router";
import { setAiEnabled } from "./lib/ai";
import { useAnalysis, type AnalysisState } from "./state/useAnalysis";

export interface PageProps {
  course: Course;
  result: AnalysisState;
  plan: PlanDay[];
  daysLeft: number;
}

// A shared link carries its papers in the URL fragment ("#s=…").
const SHARED = typeof location !== "undefined" ? readShared(location.hash) : null;

export default function App() {
  return (
    <StoreProvider>
      <FocusTicker />
      <UpdateBanner />
      <Intro />
      <Routes />
    </StoreProvider>
  );
}

function Routes() {
  const { state, course, addCourse } = useStore();
  const { parts } = useRoute();
  const [today] = useState(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  });
  const result = useAnalysis(course, state.settings.ai);

  // Open a shared analysis as a new course.
  useEffect(() => {
    if (!SHARED) return;
    const c = blankCourse(SHARED.course || "Shared course", SHARED.papers.map((p, i) => ({ ...p, id: `shared-${i}` })));
    c.syllabus = SHARED.syllabus;
    addCourse(c);
    history.replaceState(null, "", `${location.pathname}#/dashboard`);
    navigate("/dashboard");
  }, [addCourse]);

  // Apply theme and text size.
  useEffect(() => {
    const root = document.documentElement;
    const dark =
      state.settings.theme === "dark" ||
      (state.settings.theme === "system" && Boolean(window.matchMedia?.("(prefers-color-scheme: dark)").matches));
    root.dataset.theme = dark ? "dark" : "light";
    root.dataset.text = state.settings.textSize;
    root.dataset.accent = state.settings.accent;
    root.dataset.motion =
      state.settings.motion === "reduced" || Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) ? "reduced" : "full";
  }, [state.settings.theme, state.settings.textSize, state.settings.accent, state.settings.motion]);

  useEffect(() => setAiEnabled(state.settings.ai), [state.settings.ai]);

  const daysLeft = course ? Math.round((new Date(`${course.examDate}T00:00:00`).getTime() - today.getTime()) / 86400000) : 0;
  const plan = useMemo(
    () =>
      course && result.analysis && daysLeft > 0
        ? buildPlan(result.analysis.topics, {
            days: Math.min(daysLeft, 60),
            hoursPerDay: course.hoursPerDay,
            start: today,
            confidence: course.confidence,
          })
        : [],
    [course, result.analysis, daysLeft, today],
  );

  const page = parts[0] ?? "";
  const noPapers = !course || course.papers.length === 0;

  // Brand-new visitors see the landing page; once they have a course, the full app.
  if (page === "welcome" || (page === "" && noPapers)) {
    return (
      <Shell page="welcome">
        <WelcomePage />
      </Shell>
    );
  }
  if (page === "new") return <Shell page="new"><SetupPage /></Shell>;
  if (page === "courses") return <Shell page="courses"><CoursesPage /></Shell>;
  if (page === "settings") return <Shell page="settings"><SettingsPage /></Shell>;
  if (page === "help") return <Shell page="help"><HelpPage /></Shell>;
  if (page === "papers") {
    return (
      <Shell page="papers">
        {!course ? (
          <WelcomePage />
        ) : parts[1] ? (
          <PaperEditPage course={course} paperId={parts[1]} />
        ) : (
          <PapersPage course={course} />
        )}
      </Shell>
    );
  }
  // Every study page stays reachable; without papers it explains what to do first.
  if (!course || noPapers) {
    const item = NAV.flatMap((g) => g.items).find((i) => i.id === (page || "dashboard"));
    return (
      <Shell page={page || "dashboard"}>
        <NoPapers title={item?.label ?? "Dashboard"} />
      </Shell>
    );
  }

  const props: PageProps = { course, result, plan, daysLeft };
  const body = (() => {
    switch (page) {
      case "plan":
        return <PlanPage {...props} />;
      case "practice":
        return <PracticePage {...props} />;
      case "exam":
        return <ExamPage {...props} />;
      case "focus":
        return <FocusPage {...props} />;
      case "topics":
        return parts[1] ? <TopicPage {...props} topicId={parts[1]} /> : <TopicsPage {...props} />;
      case "repeats":
        return <RepeatsPage {...props} />;
      case "ask":
        return <AskPage {...props} />;
      case "syllabus":
        return <SyllabusPage {...props} />;
      case "accuracy":
        return <AccuracyPage {...props} />;
      default:
        return <DashboardPage {...props} />;
    }
  })();
  return <Shell page={page || "dashboard"}>{body}</Shell>;
}
