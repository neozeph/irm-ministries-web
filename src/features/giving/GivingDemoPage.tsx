import { StatCard } from "../../ui/StatCard";
import { TableToolbar } from "../../ui/TableToolbar";
import { useState } from "react";
import { HandCoins } from "lucide-react";
import { WorkspacePage } from "../../components/workspace/WorkspacePage";
import { QueryState } from "../../ui/QueryState";
import { DataTable } from "../../ui/DataTable";
import { SelectField } from "../../ui/SelectField";
import { TextField } from "../../ui/TextField";
import { Button } from "../../ui/Button";
import { StatusBadge } from "../../ui/StatusBadge";
import { Notice } from "../../ui/Notice";
import { EmptyState } from "../../ui/EmptyState";
import { useDemoQuery } from "../../hooks/useDemoQuery";
import { formatMoney, formatDemoDate } from "../../utils/formatters";
import { loadGiving } from "./data/giving.repository";

export function GivingDemoPage() {
  const query = useDemoQuery(loadGiving);
  const [fund, setFund] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [selected, setSelected] = useState<string>();
  const data = query.data;
  const invalid = !!from && !!to && from > to;
  const rows = (data?.transactions ?? []).filter(
    (t) =>
      !invalid &&
      (!fund || t.fundId === fund) &&
      (!from || t.date >= from) &&
      (!to || t.date <= to),
  );
  const total = rows
    .filter((t) => t.status === "posted")
    .reduce((sum, t) => sum + t.amountMinor, 0);
  const detail = rows.find((t) => t.id === selected);
  const donor = (id: string | null) =>
    id
      ? (data?.members.find((m) => m.id === id)?.name ?? "Unknown demo member")
      : "Anonymous";
  return (
    <WorkspacePage
      demo
      title="Giving"
      description="Fictional manual contribution records; no payments or financial access enforcement."
      action="Record giving"
    >
      <Notice>
        Funds and PHP currency are illustrative only. These are not church
        financial records. Drafts are excluded from totals.
      </Notice>
      <QueryState {...query}>
        <dl className="demo-metrics giving-metrics">
          <StatCard
            label="Demo posted total"
            value={formatMoney(total)}
            testId="giving-total"
          />
          <StatCard label="Matching contributions" value={rows.length} />
        </dl>
        <section className="panel">
          <TableToolbar>
            <SelectField
              label="Fund"
              value={fund}
              onChange={(e) => setFund(e.target.value)}
            >
              <option value="">All funds</option>
              {data?.funds.map((f) => (
                <option value={f.id} key={f.id}>
                  {f.name}
                </option>
              ))}
            </SelectField>
            <TextField
              label="From date"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
            <TextField
              label="To date"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              error={
                invalid ? "End date must be on or after start date." : undefined
              }
            />
            <Button
              variant="quiet"
              onClick={() => {
                setFund("");
                setFrom("");
                setTo("");
                setSelected(undefined);
              }}
            >
              Reset filters
            </Button>
          </TableToolbar>

          {rows.length ? (
            <DataTable
              label="Demonstration transactions"
              pageSize={10}
              resetKey={[fund, from, to].join("|")}
              headers={[
                "Reference",
                "Fund",
                "Date",
                "Amount",
                "Status",
                "Details",
              ]}
            >
              {rows.map((t) => (
                <tr key={t.id}>
                  <th scope="row">{t.id}</th>
                  <td>{data?.funds.find((f) => f.id === t.fundId)?.name}</td>
                  <td>{formatDemoDate(t.date)}</td>
                  <td>{formatMoney(t.amountMinor)}</td>
                  <td>
                    <StatusBadge value={t.status} />
                  </td>
                  <td>
                    <Button
                      variant="ghost"
                      aria-label={"View " + t.id}
                      onClick={() => setSelected(t.id)}
                    >
                      View
                    </Button>
                  </td>
                </tr>
              ))}
            </DataTable>
          ) : (
            <EmptyState icon={HandCoins} title="No transactions match">
              Adjust the fund/date filters or reset them.
            </EmptyState>
          )}
        </section>
        {detail && (
          <section
            className="panel demo-details"
            aria-label="Transaction details"
          >
            <div className="panel-heading">
              <h2>{detail.id}</h2>
              <Button variant="quiet" onClick={() => setSelected(undefined)}>
                Close details
              </Button>
            </div>
            <dl className="settings-list">
              <div>
                <dt>Demo donor</dt>
                <dd>{donor(detail.memberId)}</dd>
              </div>
              <div>
                <dt>Amount</dt>
                <dd>{formatMoney(detail.amountMinor)}</dd>
              </div>
              <div>
                <dt>Posting status</dt>
                <dd>{detail.status}</dd>
              </div>
            </dl>
          </section>
        )}
      </QueryState>
    </WorkspacePage>
  );
}
