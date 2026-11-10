import { HandCoins } from "lucide-react";
import { WorkspacePage } from "../../components/workspace/WorkspacePage";
import { RecordsPanel } from "../../components/workspace/RecordsPanel";
import { Notice } from "../../components/ui/Notice";

export function Giving() {
  return <WorkspacePage title="Giving" description="Record manual contributions after financial access is approved." action="Record giving">
    <Notice>Financial permissions are awaiting approval. This preview has no access controls or financial records.</Notice>
    <RecordsPanel title="Recent transactions" icon={HandCoins} emptyTitle="Giving records are not connected"  />
  </WorkspacePage>;
}
