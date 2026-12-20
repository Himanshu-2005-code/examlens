import type { PageProps } from "../App";
import { Gate } from "../components/Gate";
import { RepeatsView } from "../components/RepeatsView";
import { PageHeader } from "../components/Shell";

export function RepeatsPage({ result }: PageProps) {
  return (
    <Gate result={result}>
      {(analysis) => (
        <div>
          <PageHeader title="Repeated questions" lede="Asked in nearly the same words in more than one year. Learn these first." />
          <RepeatsView analysis={analysis} />
        </div>
      )}
    </Gate>
  );
}
