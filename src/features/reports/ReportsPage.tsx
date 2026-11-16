import { useState } from "react";
import { WorkspacePage } from "../../components/workspace/WorkspacePage";
import { QueryState } from "../../ui/QueryState";
import { DataTable } from "../../ui/DataTable";
import { SelectField } from "../../ui/SelectField";
import { useDemoQuery } from "../../hooks/useDemoQuery";
import { formatMoney } from "../../utils/formatters";
import { categories } from "../members/types";
import { loadReports } from "./data/reports.repository";

export function ReportsPage() {
  const query = useDemoQuery(loadReports);
  const [category, setCategory] = useState("");
  const data = query.data;
  const members = (data?.members ?? []).filter(
    (m) => !category || m.category === category,
  );
  const ids = new Set(members.map((m) => m.id));
  const rows = categories
    .filter((c) => !category || c === category)
    .map((c) => {
      const group = members.filter((m) => m.category === c);
      const groupIds = new Set(group.map((m) => m.id));
      return {
        category: c,
        members: group.length,
        active: group.filter((m) => m.status === "active").length,
        attendance:
          data?.records.filter(
            (r) => r.kind === "member" && groupIds.has(r.memberId),
          ).length ?? 0,
        giving:
          data?.transactions
            .filter(
              (t) =>
                t.status === "posted" && t.memberId && groupIds.has(t.memberId),
            )
            .reduce((sum, t) => sum + t.amountMinor, 0) ?? 0,
      };
    });
  const anonymous =
    data?.transactions
      .filter((t) => !t.memberId && t.status === "posted")
      .reduce((sum, t) => sum + t.amountMinor, 0) ?? 0;
  const memberGiving =
    data?.transactions
      .filter((t) => t.memberId && ids.has(t.memberId) && t.status === "posted")
      .reduce((sum, t) => sum + t.amountMinor, 0) ?? 0;
  return (
    <WorkspacePage
      demo
      title="Reports"
      description="Summaries derived from the same fictional membership, attendance, and giving records."
    >
      <QueryState {...query}>
        <section className="panel">
          <SelectField
            label="Report category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </SelectField>
          <p className="demo-total">
            Demo members:{" "}
            <strong data-testid="report-members">{members.length}</strong>{" "}
            &middot; Posted total:{" "}
            {formatMoney(memberGiving + (category ? 0 : anonymous))}
          </p>
          <DataTable
            label="Demonstration report"
            headers={[
              "Category",
              "Members",
              "Active",
              "Attendance entries",
              "Member giving",
            ]}
          >
            {rows.map((r) => (
              <tr key={r.category}>
                <th scope="row">{r.category}</th>
                <td>{r.members}</td>
                <td>{r.active}</td>
                <td>{r.attendance}</td>
                <td>{formatMoney(r.giving)}</td>
              </tr>
            ))}
          </DataTable>
          <h2 className="demo-subheading">
            Demonstration membership distribution
          </h2>
          <ul className="demo-report-bars">
            {rows.map((r) => (
              <li key={r.category}>
                <label>
                  {r.category}
                  <progress
                    max={Math.max(members.length, 1)}
                    value={r.members}
                  />
                  <span>
                    {r.members} of {members.length}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <p className="field-hint">
            Attendance columns count member entries across sessions, not unique
            people. Accepted visitor entries (
            {data?.records.filter((r) => r.kind === "visitor").length ?? 0}) and
            anonymous posted giving ({formatMoney(anonymous)}) are excluded from
            category rows. All-category totals include anonymous giving.
          </p>
        </section>
      </QueryState>
    </WorkspacePage>
  );
}
