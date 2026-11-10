import { Users } from "lucide-react";
import { WorkspacePage } from "../../components/workspace/WorkspacePage";
import { RecordsPanel } from "../../components/workspace/RecordsPanel";

export function Members() {
  return <WorkspacePage title="Members" description="Manage membership records and primary categories." action="Add member">
    
    <RecordsPanel title="Directory" icon={Users} emptyTitle="Your member directory starts here"  />
  </WorkspacePage>;
}
