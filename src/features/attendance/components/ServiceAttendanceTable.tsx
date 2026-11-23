import { createPortal } from "react-dom";
import { Users } from "lucide-react";
import { Pagination } from "../../../ui/Pagination";
import { MemberAttendanceItem } from "./MemberAttendanceItem";
import { ExportDropdown } from "../../../ui/ExportDropdown";
import { TableToolbar } from "../../../ui/TableToolbar";
import { TextField } from "../../../ui/TextField";
import { SelectField } from "../../../ui/SelectField";
import { Button } from "../../../ui/Button";
import { EmptyState } from "../../../ui/EmptyState";
import { QueryState } from "../../../ui/QueryState";
import { categories, type Member } from "../../members/types";
import type { ServiceAttendance } from "../serviceTypes";

export function ServiceAttendanceTable({ members, records, memberTotal, total, page, search, group,
  onSearch, onGroup, onReset, onPage, loading, refreshing, error, retry,
  saving, errors, onChange, onExport, exportContainer,
}: {
  members: Member[]; records: ServiceAttendance[]; memberTotal: number; total: number; page: number;
  search: string; group: string; onSearch: (search: string) => void; onGroup: (group: string) => void;
  onReset: () => void; onPage: (page: number) => void;
  loading: boolean; refreshing: boolean; error?: string; retry: () => void;
  saving: Set<string>; errors: Record<string, string>; onChange: (id: string, present: boolean) => Promise<void>;
  onExport: (format: "csv" | "pdf", allowed: () => boolean) => Promise<void>;
  exportContainer?: HTMLElement | null;
}) {
  const byMember = new Map(records.map(record => [record.memberId, record]));
  const exportControl = <ExportDropdown disabled={saving.size > 0 || loading || refreshing || !!error} onExport={onExport} />;
  return <>
    <TableToolbar label="Attendance filters">
      <TextField label="Search members" type="search" placeholder="Search member names" value={search} onChange={event => onSearch(event.target.value)} />
      <SelectField label="Group" value={group} onChange={event => onGroup(event.target.value)}>
        <option value="">All groups</option>{categories.map(category => <option key={category}>{category}</option>)}
      </SelectField>
      <Button variant="quiet" onClick={onReset}>Reset filters</Button>
      {exportContainer ? createPortal(exportControl, exportContainer) : exportControl}
    </TableToolbar>
    <QueryState loading={loading} error={error} retry={retry} label="service attendance">
      <div className="attendance-roster" aria-busy={refreshing}>
        {members.length ? <>
          <ul className="attendance-grid" aria-label="Service attendance">
            {members.map(member => <MemberAttendanceItem key={member.id} member={member}
              present={byMember.get(member.id)?.isPresent ?? false} saving={saving.has(member.id)}
              disabled={refreshing} error={errors[member.id]} onChange={present => void onChange(member.id, present)} />)}
          </ul>
          {total > 20 && <Pagination page={page} total={total} pageSize={20} label="Attendance" busy={refreshing} onPage={onPage} />}
        </> : <EmptyState icon={Users} title={memberTotal ? "No matching members" : "No registered members"}>
          {memberTotal ? "Adjust or reset the filters to view other members." : "Add registered members in the directory to take attendance."}
        </EmptyState>}
      </div>
    </QueryState>
  </>;
}
