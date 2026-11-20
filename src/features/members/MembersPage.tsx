import { useInRouterContext, useNavigate, useParams } from "react-router-dom";
import { MemberDetailsModal } from "./MemberDetailsModal";
import { ExportDropdown } from "../../ui/ExportDropdown";
import { exportRecords } from "../../services/apiExports";
import { exportSheet } from "../../utils/exports";
import { GroupTag } from "../../ui/GroupTag";
import { formatMobile } from "../../utils/mobileNumber";
import { memberKeys, useMembers } from "./useMembers";
import { useQuery } from "@tanstack/react-query";
import { Pagination } from "../../ui/Pagination";
import { useQueryClient } from "@tanstack/react-query";
import { privateCacheEpoch } from "../../services/queryClient";
import { useMemberMutations } from "./useMemberMutations";
import { supabaseMembersRepository } from "../../services/apiMembers";
import type { MemberRepository } from "./data/repository.types";
import { useEffect, useRef, useState } from "react";
import { Users, RotateCcw } from "lucide-react";
import { WorkspacePage } from "../../components/workspace/WorkspacePage";
import { DataTable } from "../../ui/DataTable";
import { SelectField } from "../../ui/SelectField";
import { TextField } from "../../ui/TextField";
import { Button } from "../../ui/Button";
import { StatusBadge } from "../../ui/StatusBadge";
import { EmptyState } from "../../ui/EmptyState";
import { categories } from "./types";
import { MemberForm } from "./components/MemberForm";
import { Notice } from "../../ui/Notice";
import type { Member } from "./types";
import type { MemberDraft } from "./memberValidation";
import { loadMembers, membersRepository } from "./data/members.repository";
import { deleteDemoMember } from "./data/members.store";
import { Modal } from "../../ui/Modal";
import { MemberAvatar } from "./components/MemberAvatar";
import { MemberActions } from "./components/MemberActions";

import { TableToolbar } from "../../ui/TableToolbar";
import { manilaToday } from "./memberValidation";

const demoRepository: MemberRepository = {
  remove: deleteDemoMember,
  list: loadMembers,
  save: (draft, id) => membersRepository.save(draft, id),
  setStatus: (id, status) => membersRepository.setStatus(id, status),
};
type MembersPageProps = { source?: "demo" | "supabase"; repository?: MemberRepository; initialGroup?: string };
export function MembersPage(props: MembersPageProps = {}) {
  return useInRouterContext() ? <RoutedMembers {...props} /> : <MembersContent {...props} />;
}
function RoutedMembers(props: MembersPageProps) {
  const {memberId} = useParams();
  const navigate = useNavigate();
  return <MembersContent {...props} routeMemberId={memberId} closeRoute={() => navigate("/admin/members", {replace:true})} />;
}
function MembersContent({
  source = "demo",
  repository: injectedRepository,
  initialGroup = "",
  routeMemberId, closeRoute,
}: {
  source?: "demo" | "supabase";
  repository?: MemberRepository;
  initialGroup?: string;
  routeMemberId?: string;
  closeRoute?: () => void;
} = {}) {
  const repository =
    injectedRepository ??
    (source === "supabase" ? supabaseMembersRepository : demoRepository);
  const queryClient = useQueryClient();
  const connected = source === "supabase";
  const allQuery = useMembers(repository, connected, !repository.page);
  const mutations = useMemberMutations(repository, connected);
  const busy = mutations.busy;
  const pending = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const [mutationError, setMutationError] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  useEffect(() => {
    if (!repository.page) return;
    const timer = setTimeout(() => setDebouncedSearch(search), 250);
    return () => clearTimeout(timer);
  }, [search, repository]);
  const querySearch = repository.page ? debouncedSearch : search;
  const [category, setCategory] = useState(
    categories.some((group) => group === initialGroup) ? initialGroup : "",
  );
  const [status, setStatus] = useState("");
  const resetKey = [querySearch, category, status].join("|");
  const [position, setPosition] = useState({ key: resetKey, page: 1 });
  const page = position.key === resetKey ? position.page : 1;
  const paged = useQuery({
    queryKey: [
      ...memberKeys.all(repository),
      "page",
      querySearch,
      category,
      status,
      page,
    ],
    queryFn: () =>
      repository.page!({ search: querySearch, group: category, status, page, size: 10 }),
    enabled: !!repository.page,
  });
  const query = repository.page
    ? {
        data: paged.data?.rows,
        loading: paged.isPending,
        refreshing: paged.isFetching && !paged.isPending,
        error: paged.isError
          ? "Members could not be loaded. Check your connection and retry."
          : undefined,
        retry: () => {
          void paged.refetch();
        },
      }
    : allQuery;

  const [selected, setSelected] = useState<string>();
  const [editor, setEditor] = useState<{ member?: Member }>();
  const [deleting, setDeleting] = useState<Member>();

  const exportCsv = async (format: "csv" | "pdf", allowed: () => boolean) => {
    setMutationError("");
    const epoch = privateCacheEpoch(queryClient);
    try {
      if (repository === supabaseMembersRepository) {
        await exportRecords(
          "members",
          { search, group: category, status },
          format,
          allowed,
        );
        return;
      }
      const records = (await repository.list()).filter(
        (m) =>
          [m.name, m.contactNumber ?? "", m.address ?? ""].some((v) =>
            v.toLowerCase().includes(search.trim().toLowerCase()),
          ) &&
          (!category || m.category === category) &&
          (!status || m.status === status),
      );
      if (mounted.current && epoch === privateCacheEpoch(queryClient))
        await exportSheet(
          {
            title: "IRM Ministries - Members",
            filename: "irm-members-" + manilaToday(),
            headers: [
              "Name",
              "Group",
              "Contact Number",
              "Address",
              "Status",
              "Date Added",
            ],
            rows: records.map((m) => [
              m.name,
              m.category,
              m.contactNumber ?? "",
              m.address ?? "",
              m.status,
              m.addedOn,
            ]),
          },
          format,
          allowed,
        );
    } catch {
      setMutationError(
        "Export could not be completed. Check your connection and administrator access.",
      );
    }
  };
  const returnFocus = useRef<HTMLElement | null>(null);
  const detailHeading = useRef<HTMLHeadingElement>(null);
  const [focusDetails, setFocusDetails] = useState(false);
  const [focusTrigger, setFocusTrigger] = useState(false);
  useEffect(() => {
    if (focusTrigger) {
      returnFocus.current?.focus();
      setFocusTrigger(false);
    }
  }, [focusTrigger]);
  const members = query.data ?? [];
  useEffect(() => {
    if (focusDetails) {
      detailHeading.current?.focus();
      setFocusDetails(false);
    }
  }, [focusDetails]);
  const openEditor = (member?: Member) => {
    returnFocus.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setEditor({ member });
    setMutationError("");
  };
  const cancelEditor = () => {
    setEditor(undefined);
    setFocusTrigger(true);
  };
  const save = async (draft: MemberDraft) => {
    if (pending.current) return;
    pending.current = true;
    setMutationError("");
    try {
      const saved = await mutations.save.mutateAsync({
        draft,
        id: editor?.member?.id,
        revision: editor?.member?.updatedAt,
      });
      if (!mounted.current) return;
      if (!connected) setSelected(saved.id);
      setSearch("");
      setCategory("");
      setStatus("");
      setEditor(undefined);

      if (connected) setFocusTrigger(true);
      else setFocusDetails(true);
    } catch {
      if (mounted.current)
        setMutationError(
          "The save could not be confirmed. The record may have changed or access may have expired. Reload before retrying to avoid duplicates.",
        );
    } finally {
      pending.current = false;
    }
  };
  const changeStatus = async (member: Member) => {
    if (pending.current) return;
    pending.current = true;
    setMutationError("");
    const next = member.status === "active" ? "archived" : "active";
    try {
      await mutations.updateStatus.mutateAsync({
        id: member.id,
        status: next,
        revision: member.updatedAt,
      });
      if (!mounted.current) return;

      setFocusDetails(true);
    } catch {
      if (mounted.current)
        setMutationError(
          "The status change could not be confirmed. Reload before retrying.",
        );
    } finally {
      pending.current = false;
    }
  };
  const filtered = repository.page
    ? members
    : members.filter(
        (m) =>
          [m.name, m.contactNumber ?? "", m.address ?? ""].some((value) =>
            value.toLowerCase().includes(search.trim().toLowerCase()),
          ) &&
          (!category || m.category === category) &&
          (!status || m.status === status),
      );
  const detail = members.find((m) => m.id === selected);
  const reset = () => {
    setSearch("");
    setCategory("");
    setStatus("");
    setSelected(undefined);
  };
  return (
    <WorkspacePage
      demo={!connected}
      connected={connected}
      title="Members"
      description={
        connected
          ? "Manage saved membership records. Search and filters apply to the loaded directory."
          : "Explore a fictional directory. Search and filters work locally."
      }
      action="Add member"
      actions={
        <ExportDropdown
          disabled={
            !connected || query.loading || !!query.error || busy || !!editor
          }
          onExport={exportCsv}
        />
      }
      onAction={() => openEditor()}
      actionDisabled={query.loading || !!query.error || !!editor || busy}
    >
      {deleting && (
        <Modal
          open
          title="Delete member?"
          description="This permanently deletes the member record. This cannot be undone. The deletion is recorded in the audit history."
          size="sm"
          busy={busy}
          onClose={() => setDeleting(undefined)}
        >
          <p>Delete {deleting.name}?</p>
          {mutationError && (
            <Notice live tone="error">
              {mutationError}
            </Notice>
          )}
          <div className="member-form-actions">
            <Button
              variant="quiet"
              disabled={busy}
              onClick={() => setDeleting(undefined)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              loading={busy}
              onClick={async () => {
                if (pending.current) return;
                pending.current = true;
                setMutationError("");
                try {
                  await mutations.remove.mutateAsync({
                    id: deleting.id,
                    revision: deleting.updatedAt,
                  });
                  setDeleting(undefined);
                  setSelected(undefined);
                } catch {
                  setMutationError(
                    "Deletion could not be confirmed. Reload before retrying.",
                  );
                } finally {
                  pending.current = false;
                }
              }}
            >
              Delete member
            </Button>
          </div>
        </Modal>
      )}
      {!connected && (
        <Notice>
          Changes stay in memory while you navigate and reset when this page is
          reloaded. Use fictional details only.
        </Notice>
      )}
      {mutationError && !editor && !deleting && (
        <Notice live tone="error">
          {mutationError}
        </Notice>
      )}
        {editor && (
          <MemberForm
            key={editor.member?.id ?? "new"}
            member={editor.member}
            demo={!connected}
            busy={busy}
            error={mutationError}
            onSave={save}
            onCancel={cancelEditor}
          />
        )}
        <section className="panel member-directory-panel">
          <TableToolbar label="Member filters" className="member-filters-toolbar">
            <TextField
              label="Search members"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                connected
                  ? "Search name, phone or address"
                  : "Search fictional names"
              }
            />
            <SelectField
              label="Group"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">All groups</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </SelectField>
            <SelectField
              label="Membership status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="archived">Archived</option>
              <option value="visitor">Visitor</option>
            </SelectField>
            <Button variant="quiet" onClick={reset} className="member-filter-reset" aria-label="Reset filters">
              <RotateCcw size={18} aria-hidden="true" /><span className="filter-reset-label">Reset filters</span>
            </Button>

          </TableToolbar>
          {query.loading ? <p role="status">Loading {connected ? "members" : "demonstration records"}...</p> : query.error ?
            <Notice tone="error"><span>{query.error}</span><Button variant="quiet" onClick={query.retry}>Retry</Button></Notice> : <>
          <p className="demo-result-count" role="status">
            {repository.page ? paged.data?.total : filtered.length} of{" "}
            {repository.page ? paged.data?.total : members.length}{" "}
            {connected ? "saved members" : "demonstration members"}
          </p>
          {filtered.length ? (
            <>
              <DataTable
                label={connected ? "Members" : "Demonstration members"}
                pageSize={repository.page ? undefined : 10}
                resetKey={[search, category, status].join("|")}
                headers={[
                  "Member",
                  "Group",
                  "Contact Number",
                  "Address",
                  "Status",
                  "Actions",
                ]}
              >
                {filtered.map((m) => (
                  <tr key={m.id} className="member-view-row" tabIndex={connected ? 0 : undefined}
                    onDoubleClick={event => {
                      if ((event.target as HTMLElement).closest("button,a,input,select,textarea")) return;
                      event.currentTarget.focus(); returnFocus.current = event.currentTarget; setSelected(m.id);
                    }}
                    onKeyDown={event => {
                      if (!connected || event.target !== event.currentTarget || !["Enter", " "].includes(event.key)) return;
                      event.preventDefault(); returnFocus.current = event.currentTarget; setSelected(m.id);
                    }}>
                    <th scope="row">
                      <span className="member-identity">
                        <MemberAvatar member={m} />
                        {m.name}
                      </span>
                    </th>
                    <td>
                      <GroupTag group={m.category} />
                    </td>
                    <td className="member-contact">{formatMobile(m.contactNumber ?? "") || "—"}</td>
                    <td>
                      <span className="member-address" title={m.address}>
                        {m.address || "—"}
                      </span>
                    </td>
                    <td>
                      <StatusBadge value={m.status} />
                    </td>
                    <td>
                      {connected ? (
                        <MemberActions
                          name={m.name}
                          onView={() => { returnFocus.current = document.activeElement as HTMLElement; setSelected(m.id); }}
                          onEdit={() => openEditor(m)}
                          onDelete={() => {
                            setMutationError("");
                            setDeleting(m);
                          }}
                        />
                      ) : (
                        <Button
                          variant="ghost"
                          aria-label={"View " + m.name}
                          onClick={() => setSelected(m.id)}
                        >
                          View
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </DataTable>
              {repository.page && paged.data && (
                <Pagination
                  page={paged.data.page}
                  total={paged.data.total}
                  pageSize={10}
                  onPage={(next) => setPosition({ key: resetKey, page: next })}
                  busy={paged.isFetching}
                  label="Members"
                />
              )}
            </>
          ) : (
            <EmptyState icon={Users} title="No members match">
              Try another search or reset the filters.
            </EmptyState>
          )}
          </>}
        </section>
        {detail && !connected && (
          <section className="panel demo-details" aria-label="Member details">
            <div className="panel-heading">
              <h2 ref={detailHeading} tabIndex={-1}>
                {detail.name}
              </h2>
              <Button variant="quiet" onClick={() => setSelected(undefined)}>
                Close details
              </Button>
            </div>
            <div className="member-form-actions">
              <Button
                disabled={!!editor || busy}
                onClick={() => openEditor(detail)}
              >
                Edit member
              </Button>
              <Button
                disabled={!!editor}
                variant="quiet"
                onClick={() => changeStatus(detail)}
              >
                {detail.status === "active"
                  ? "Archive member"
                  : "Restore member"}
              </Button>
            </div>
            <dl className="settings-list">
              <div>
                <dt>Member ID</dt>
                <dd>{detail.id}</dd>
              </div>
              <div>
                <dt>Group</dt>
                <dd>{detail.category}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{detail.status}</dd>
              </div>
            </dl>
          </section>
        )}
      {connected && (selected ?? routeMemberId) && <MemberDetailsModal
        key={selected ?? routeMemberId} id={(selected ?? routeMemberId)!} repository={repository}
        onClose={() => { setSelected(undefined); setFocusTrigger(true); if (routeMemberId) closeRoute?.(); }}
      />}
    </WorkspacePage>
  );
}
