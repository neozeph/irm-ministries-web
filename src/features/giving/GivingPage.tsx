import { ExportDropdown } from "../../ui/ExportDropdown";
import { exportRecords } from "../../services/apiExports";
import { useEffect, useRef, useState } from "react";
import { Pencil, Trash2, HandCoins, RotateCcw } from "lucide-react";
import { WorkspacePage } from "../../components/workspace/WorkspacePage";
import { supabaseGivingRepository } from "../../services/apiGiving";
import { privateCacheEpoch } from "../../services/queryClient";
import { useQueryClient } from "@tanstack/react-query";
import { Panel } from "../../ui/Panel";
import { StatCard } from "../../ui/StatCard";
import { TableToolbar } from "../../ui/TableToolbar";
import { TextField } from "../../ui/TextField";
import { Button } from "../../ui/Button";
import { DataTable } from "../../ui/DataTable";
import { Pagination } from "../../ui/Pagination";
import { EmptyState } from "../../ui/EmptyState";
import { ConfirmationModal } from "../../ui/ConfirmationModal";
import {
  formatMoney,
  formatCompactMoney,
  formatDemoDate,
} from "../../utils/formatters";
import { manilaToday } from "../members/memberValidation";
import { GivingForm } from "./GivingForm";
import { GivingTypeTag } from "./GivingTypeTag";
import { useGiving, useGivingMutations } from "./useGiving";
import {
  amountMinor,
  validDate,
  GivingSaveError,
  type GivingFilters,
  type GivingRecord,
  type GivingRepository,
} from "./types";

function initialFilters(): GivingFilters {
  const today = manilaToday(),
    month = today.slice(0, 7),
    next = new Date(
      Number(today.slice(0, 4)),
      Number(today.slice(5, 7)),
      0,
    ).getDate();
  return {
    search: "",
    from: month + "-01",
    to: month + "-" + next,
    page: 1,
    size: 10,
  };
}

export function GivingPage({
  repository = supabaseGivingRepository,
}: {
  repository?: GivingRepository;
}) {
  const [filters, setFilters] = useState(initialFilters),
    [search, setSearch] = useState("");
  const [editor, setEditor] = useState<{ record?: GivingRecord }>(),
    [deleting, setDeleting] = useState<GivingRecord>(),
    [error, setError] = useState("");
  const [saveConflict, setSaveConflict] = useState(false);
  const client = useQueryClient(),
    lock = useRef(false);
  useEffect(() => {
    const timer = setTimeout(
      () =>
        setFilters((f) =>
          f.search === search ? f : { ...f, search, page: 1 },
        ),
      250,
    );

    return () => clearTimeout(timer);
  }, [search]);
  const invalid = !!(
    (filters.from && !validDate(filters.from)) ||
    (filters.to && !validDate(filters.to)) ||
    (filters.from && filters.to && filters.from > filters.to)
  );
  const query = useGiving(repository, filters, !invalid),
    mutations = useGivingMutations(repository);
  const data = query.data;
  const change = (patch: Partial<GivingFilters>) =>
    setFilters((f) => ({ ...f, ...patch, page: 1 }));
  const period =
    filters.from === initialFilters().from && filters.to === initialFilters().to
      ? "This Month"
      : filters.from || filters.to
        ? "Selected Period"
        : "All Dates";
  const open = (record?: GivingRecord) => {
    setError("");
    setSaveConflict(false);
    setEditor({ record });
  };

  return (
    <WorkspacePage
      connected
      title="Giving Records"
      description=""
      action="Record giving"
      onAction={() => open()}
      actions={
        <>
          <ExportDropdown
            disabled={query.isFetching || invalid}
            onExport={(format, allowed) =>
              exportRecords(
                "giving",
                { from: filters.from, to: filters.to, search: filters.search },
                format,
                allowed,
              )
            }
          />
        </>
      }
    >
      {invalid ? (
        <p role="alert" className="field-error">
          Choose a valid date range; the end must be on or after the start.
        </p>
      ) : query.isError ? (
        <p role="alert" className="field-error">
          Giving records could not be loaded. Check your connection and retry.{" "}
          <Button variant="quiet" onClick={() => void query.refetch()}>
            Retry
          </Button>
        </p>
      ) : query.isPending ? (
        <p role="status">Loading giving records…</p>
      ) : (
        data && (
          <>
            <dl className="demo-metrics giving-summary giving-record-metrics">
              {(
                [
                  ["total", "Total Giving"],
                  ["tithe", "Tithes"],
                  ["offering", "Offerings"],
                  ["loveGift", "Love Gifts"],
                ] as const
              ).map(([key, label]) => (
                <StatCard
                  key={key}
                  label={`${label} ${period}`}
                  className={`giving-metric giving-metric-${key}`}
                  value={
                    <span title={formatMoney(data.summary[key])}>
                      <span className="giving-metric-full">
                        {formatMoney(data.summary[key])}
                      </span>
                      <span className="giving-metric-compact">
                        {formatCompactMoney(data.summary[key])}
                      </span>
                    </span>
                  }
                  testId={`giving-${key}`}
                />
              ))}
            </dl>
            <p className="field-hint giving-period">
              Summary: {filters.from || "earliest"} – {filters.to || "latest"}.
              Includes all givers in this period.
            </p>
          </>
        )
      )}
      <Panel title="Records">
        <TableToolbar label="Giving filters" className="giving-filter-toolbar">
          <TextField
            label="Search giver"
            type="search"
            value={search}
            placeholder="Name or Anonymous"
            onChange={(e) => setSearch(e.target.value)}
          />
          <TextField
            label="From date"
            type="date"
            value={filters.from}
            onChange={(e) => change({ from: e.target.value })}
          />
          <TextField
            label="To date"
            type="date"
            value={filters.to}
            onChange={(e) => change({ to: e.target.value })}
          />
          <Button
            variant="quiet"
            aria-label="Clear filters"
            title="Clear filters"
            className="giving-filter-clear"
            onClick={() => {
              setSearch("");
              setFilters({ search: "", from: "", to: "", page: 1, size: 10 });
            }}
          >
            <RotateCcw size={18} aria-hidden="true" />
          </Button>
        </TableToolbar>
        {!invalid &&
          !query.isError &&
          !query.isPending &&
          data &&
          (data.rows.length ? (
            <>
              <DataTable
                label="Giving records"
                headers={[
                  "Date",
                  "Giver",
                  "Type",
                  "Method",
                  "Amount",
                  "Actions",
                ]}
              >
                {data.rows.map((row) => (
                  <tr key={row.id}>
                    <td>{formatDemoDate(row.date)}</td>
                    <th scope="row">{row.giverName}</th>
                    <td>
                      <GivingTypeTag type={row.type} />
                    </td>
                    <td>{row.method || "Not recorded"}</td>
                    <td className="money-cell">
                      {formatMoney(amountMinor(row.amount)!)}
                    </td>
                    <td>
                      <div className="table-actions">
                        <Button
                          variant="quiet"
                          aria-label={`Edit ${row.giverName} giving on ${row.date}`}
                          onClick={() => open(row)}
                        >
                          <Pencil size={17} aria-hidden="true" />
                        </Button>
                        <Button
                          variant="quiet"
                          aria-label={`Delete ${row.giverName} giving on ${row.date}`}
                          onClick={() => {
                            setError("");
                            setDeleting(row);
                          }}
                        >
                          <Trash2 size={17} aria-hidden="true" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </DataTable>
              <Pagination
                page={data.page}
                total={data.total}
                pageSize={filters.size}
                onPage={(page) => setFilters((f) => ({ ...f, page }))}
                label="Giving records"
                busy={query.isFetching}
              />
            </>
          ) : (
            <EmptyState icon={HandCoins} title="No giving records">
              Record giving or adjust the filters.
            </EmptyState>
          ))}
      </Panel>
      {editor && (
        <GivingForm
          record={editor.record}
          repository={repository}
          busy={mutations.busy}
          error={error}
          saveBlocked={saveConflict}
          onClose={() => { setEditor(undefined); setSaveConflict(false); setError(""); }}
          onRefresh={() => {
            setEditor(undefined); setSaveConflict(false); setError("");
            void query.refetch();
          }}
          onSave={async (draft, id) => {
            if (lock.current || saveConflict) return;
            lock.current = true;
            setError("");
            const epoch = privateCacheEpoch(client);
            try {
              await mutations.save.mutateAsync({
                draft,
                id,
                revision: editor.record?.updatedAt,
              });
              if (epoch === privateCacheEpoch(client)) setEditor(undefined);
            } catch (failure) {
              if (epoch === privateCacheEpoch(client)) {
                setSaveConflict(failure instanceof GivingSaveError && failure.reason === "conflict");
                setError(failure instanceof GivingSaveError ? failure.message : "Save could not be confirmed. Refresh records before retrying; your draft has been retained.");
              }
            } finally {
              lock.current = false;
            }
          }}
        />
      )}
      {deleting && (
        <ConfirmationModal
          title="Delete giving record?"
          busy={mutations.busy}
          error={error}
          onCancel={() => setDeleting(undefined)}
          confirmLabel="Delete giving"
          onConfirm={() => {
            if (lock.current) return;
            lock.current = true;
            setError("");
            const epoch = privateCacheEpoch(client);
            void mutations.remove
              .mutateAsync({ id: deleting.id, revision: deleting.updatedAt })
              .then(() => {
                if (epoch === privateCacheEpoch(client)) setDeleting(undefined);
              })
              .catch(() => {
                if (epoch === privateCacheEpoch(client))
                  setError(
                    "Delete could not be confirmed. Refresh before retrying.",
                  );
              })
              .finally(() => {
                lock.current = false;
              });
          }}
        >
          <p>
            Delete {formatMoney(amountMinor(deleting.amount)!)} from{" "}
            {deleting.giverName} on {formatDemoDate(deleting.date)}? This
            removes the receipt; its audit record is retained.
          </p>
        </ConfirmationModal>
      )}
    </WorkspacePage>
  );
}
