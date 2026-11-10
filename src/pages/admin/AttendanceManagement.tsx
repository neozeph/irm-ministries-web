import { ClipboardCheck } from "lucide-react";
import { WorkspacePage } from "../../components/workspace/WorkspacePage";
import { RecordsPanel } from "../../components/workspace/RecordsPanel";

export function AttendanceManagement() {
  return <WorkspacePage title="Attendance" description="Manage sessions, review submissions, and record verified attendance." action="Create session">
    
    <RecordsPanel title="Recent attendance" icon={ClipboardCheck} emptyTitle="Attendance records are not connected" exportable />
  </WorkspacePage>;
}
