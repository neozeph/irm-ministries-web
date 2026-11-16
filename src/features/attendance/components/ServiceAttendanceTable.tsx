import { createPortal } from "react-dom";
import { useState } from "react";
import { Users } from "lucide-react";
import { Pagination } from "../../../ui/Pagination";
import { MemberAttendanceItem } from "./MemberAttendanceItem";
import { ExportDropdown } from "../../../ui/ExportDropdown";
import { exportSheet } from "../../../utils/exports";
import type { ChurchService } from "../serviceTypes";
import { TableToolbar } from "../../../ui/TableToolbar";
import { TextField } from "../../../ui/TextField";
import { SelectField } from "../../../ui/SelectField";
import { Button } from "../../../ui/Button";
import { EmptyState } from "../../../ui/EmptyState";
import { categories, type Member } from "../../members/types";
import type { ServiceAttendance } from "../serviceTypes";
export function ServiceAttendanceTable({
  members,
  records,
  saving,
  errors,
  onChange,
  service,
  churchName = "IRM Ministries - Cupang",
  exportContainer,
}: {
  service?: ChurchService;
  churchName?: string; /*  */
  exportContainer?: HTMLElement | null;
  members: Member[];
  records: ServiceAttendance[];
  saving: Set<string>;
  errors: Record<string, string>;
  onChange: (id: string, present: boolean) => Promise<void>;
}) {
  const [search, setSearch] = useState(""),
    [group, setGroup] = useState("");
  const key = [search, group].join("|");
  const [position, setPosition] = useState({ key, page: 1 });
  const byMember = new Map(records.map((record) => [record.memberId, record]));
  const filtered = members
    .filter(
      (m) =>
        m.name.toLowerCase().includes(search.trim().toLowerCase()) &&
        (!group || m.category === group),
    )
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  const present = members.filter(
    (member) => byMember.get(member.id)?.isPresent,
  ).length;
  const exportControl = service ? (
    <ExportDropdown
      disabled={saving.size > 0}
      onExport={(format, allowed) =>
        exportSheet(
          {
            title: churchName,
            subtitle: service.date + " ? " + service.time,
            filename:
              "irm-attendance-" +
              service.date +
              "-" +
              service.time.replace(":", ""),
            summary: [
              String(present) + " Present / " + members.length + " Members",
            ],
            headers: [
              "Member",
              "Group",
              "Status",
              "Service Date",
              "Service Time",
            ],
            rows: filtered.map((m) => [
              m.name,
              m.category,
              byMember.get(m.id)?.isPresent ? "Present" : "Absent",
              service.date,
              service.time,
            ]),
          },
          format,
          allowed,
        )
      }
    />
  ) : null;

  return (
    <>
      <TableToolbar label="Attendance filters">
        <TextField
          label="Search members"
          type="search"
          placeholder="Search member names"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <SelectField
          label="Group"
          value={group}
          onChange={(e) => setGroup(e.target.value)}
        >
          <option value="">All groups</option>
          {categories.map((group) => (
            <option key={group}>{group}</option>
          ))}
        </SelectField>
        <Button
          variant="quiet"
          onClick={() => {
            setSearch("");
            setGroup("");
          }}
        >
          Reset filters
        </Button>
        {exportContainer
          ? createPortal(exportControl, exportContainer)
          : exportControl}
      </TableToolbar>
      <div className="attendance-roster">
        {filtered.length ? (
          <>
            <ul className="attendance-grid" aria-label="Service attendance">
              {filtered
                .slice(
                  (Math.min(
                    position.key === key ? position.page : 1,
                    Math.ceil(filtered.length / 20),
                  ) -
                    1) *
                    20,
                  Math.min(
                    position.key === key ? position.page : 1,
                    Math.ceil(filtered.length / 20),
                  ) * 20,
                )
                .map((member) => (
                  <MemberAttendanceItem
                    key={member.id}
                    member={member}
                    present={byMember.get(member.id)?.isPresent ?? false}
                    saving={saving.has(member.id)}
                    error={errors[member.id]}
                    onChange={(present) => void onChange(member.id, present)}
                  />
                ))}
            </ul>
            {filtered.length > 20 && (
              <Pagination
                page={Math.min(
                  position.key === key ? position.page : 1,
                  Math.ceil(filtered.length / 20),
                )}
                total={filtered.length}
                pageSize={20}
                label="Attendance"
                onPage={(page) => setPosition({ key, page })}
              />
            )}
          </>
        ) : (
          <EmptyState
            icon={Users}
            title={
              members.length ? "No matching members" : "No registered members"
            }
          >
            {members.length
              ? "Adjust or reset the filters to view other members."
              : "Add registered members in the directory to take attendance."}
          </EmptyState>
        )}
      </div>
    </>
  );
}
