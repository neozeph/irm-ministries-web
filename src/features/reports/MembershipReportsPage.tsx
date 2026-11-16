import { TableToolbar } from "../../ui/TableToolbar";
import { useState } from "react";
import { memberStatuses } from "../members/types";
import { Link } from "react-router-dom";
import { Users } from "lucide-react";
import { WorkspacePage } from "../../components/workspace/WorkspacePage";
import { Button } from "../../ui/Button";
import { DataTable } from "../../ui/DataTable";
import { EmptyState } from "../../ui/EmptyState";
import { Notice } from "../../ui/Notice";
import { QueryState } from "../../ui/QueryState";
import { SelectField } from "../../ui/SelectField";
import { TextField } from "../../ui/TextField";
import { StatusBadge } from "../../ui/StatusBadge";
import { formatDemoDate } from "../../utils/formatters";
import { supabaseMembersRepository } from "../../services/apiMembers";
import { useMembers } from "../members/useMembers";
import { categories, type Category, type Member } from "../members/types";
import type { MemberRepository } from "../members/data/repository.types";
import {
  emptyMembershipFilters,
  membershipReport,
  type MembershipFilters,
} from "./data/membershipReport";

export function MembershipReportsPage({
  repository = supabaseMembersRepository,
}: {
  repository?: MemberRepository;
}) {
  const query = useMembers(repository, true);
  const [filters, setFilters] = useState<MembershipFilters>(
    emptyMembershipFilters,
  );
  const report = membershipReport(query.data ?? [], filters);
  const change = <K extends keyof MembershipFilters>(
    key: K,
    value: MembershipFilters[K],
  ) => setFilters((current) => ({ ...current, [key]: value }));
  return (
    <WorkspacePage
      connected
      readOnly
      title="Reports"
      description="Current membership by category, status, and date added."
    >
      <QueryState {...query} label="membership report">
        <section className="panel">
          <TableToolbar>
            <SelectField
              label="Member group"
              value={filters.category}
              onChange={(e) =>
                change(
                  "category",
                  categories.includes(e.target.value as Category)
                    ? (e.target.value as Category)
                    : "",
                )
              }
            >
              <option value="">All groups</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </SelectField>
            <SelectField
              label="Member status"
              value={filters.status}
              onChange={(e) =>
                change(
                  "status",
                  memberStatuses.includes(e.target.value as Member["status"])
                    ? (e.target.value as Member["status"])
                    : "",
                )
              }
            >
              <option value="">All statuses</option>
              {memberStatuses.map((status) => (
                <option key={status} value={status}>
                  {status[0].toUpperCase() + status.slice(1)}
                </option>
              ))}
            </SelectField>
            <TextField
              label="Added from"
              type="date"
              value={filters.from}
              onChange={(e) => change("from", e.target.value)}
            />
            <TextField
              label="Added through"
              type="date"
              value={filters.through}
              onChange={(e) => change("through", e.target.value)}
              error={report.error || undefined}
            />
            <Button
              variant="quiet"
              onClick={() => setFilters(emptyMembershipFilters)}
            >
              Reset filters
            </Button>
            <Button
              variant="secondary"
              loading={query.refreshing}
              onClick={query.retry}
            >
              Refresh report
            </Button>
          </TableToolbar>
          <p className="field-hint">
            Date filters include both endpoints and use the date added. Category
            and status reflect current records, not historical membership.
            Attendance, giving, and exports are not included.
          </p>
          {!report.error && (
            <>
              <p className="demo-total" role="status">
                Matching members:{" "}
                <strong data-testid="membership-matches">
                  {report.matches.length}
                </strong>
              </p>
              <DataTable
                label="Membership category totals"
                headers={[
                  "Group",
                  "Total",
                  "Active",
                  "Inactive",
                  "Archived",
                  "Visitor",
                ]}
              >
                {report.rows.map((row) => (
                  <tr key={row.category}>
                    <th scope="row">{row.category}</th>
                    <td>{row.total}</td>
                    <td>{row.active}</td>
                    <td>{row.inactive}</td>
                    <td>{row.archived}</td>
                    <td>{row.visitor}</td>
                  </tr>
                ))}
              </DataTable>
            </>
          )}
          {report.error && (
            <Notice live tone="error">
              Correct the date range to display your report.
            </Notice>
          )}
        </section>
        {!report.error && (
          <section className="panel demo-details">
            <h2 className="demo-subheading">Member records</h2>
            {report.matches.length ? (
              <DataTable
                label="Matching members"
                pageSize={10}
                resetKey={JSON.stringify(filters)}
                headers={["Member", "Group", "Status", "Date added"]}
              >
                {report.matches.map((member) => (
                  <tr key={member.id}>
                    <th scope="row">
                      <Link to={`/admin/members/${member.id}`}>
                        {member.name}
                      </Link>
                    </th>
                    <td>{member.category}</td>
                    <td>
                      <StatusBadge value={member.status} />
                    </td>
                    <td>{formatDemoDate(member.addedOn)}</td>
                  </tr>
                ))}
              </DataTable>
            ) : (
              <EmptyState
                icon={Users}
                title={
                  query.data?.length ? "No matching members" : "No members yet"
                }
              >
                {query.data?.length
                  ? "Adjust or reset your filters to include other members."
                  : "Add approved members in the directory to populate this report."}
              </EmptyState>
            )}
          </section>
        )}
        <nav aria-label="Report navigation" className="demo-shortcuts">
          <Link to="/admin/members">Manage members</Link>
          <Link to="/admin">Back to dashboard</Link>
        </nav>
      </QueryState>
    </WorkspacePage>
  );
}
