import { ChartNoAxesCombined } from "lucide-react";
import { WorkspacePage } from "../../components/workspace/WorkspacePage";
import { EmptyState } from "../../components/EmptyState";

export function Reports() {
  return <WorkspacePage title="Reports" description="Review membership, attendance, and approved giving summaries.">
    <section className="panel" aria-label="Report availability">
      <EmptyState icon={ChartNoAxesCombined} title="Reports need verified records">Membership and attendance summaries will be available after data integration. Giving reports require separate financial approval.</EmptyState>
    </section>
  </WorkspacePage>;
}
