import type { PageProps } from "../App";
import { AccuracyView } from "../components/AccuracyView";
import { Gate } from "../components/Gate";
import { PageHeader } from "../components/Shell";

export function AccuracyPage({ result }: PageProps) {
  return (
    <Gate result={result}>
      {(analysis) => (
        <div>
          <PageHeader title="Accuracy check" lede="How well would ExamLens have predicted your own past papers?" />
          <AccuracyView result={result.backtest} years={analysis.years} />
        </div>
      )}
    </Gate>
  );
}
