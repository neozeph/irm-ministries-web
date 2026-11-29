import { MemberAvatar } from "./components/MemberAvatar";
import { GroupTag } from "../../ui/GroupTag";
import { formatMobile } from "../../utils/mobileNumber";
import { useMember } from "./useMembers";
import { useMemberMutations } from "./useMemberMutations";
import { useEffect, useRef, useState } from "react";
import { Modal } from "../../ui/Modal";
import { QueryState } from "../../ui/QueryState";
import { Button } from "../../ui/Button";
import { Notice } from "../../ui/Notice";
import { StatusBadge } from "../../ui/StatusBadge";
import { formatDemoDate } from "../../utils/formatters";
import { MemberForm } from "./components/MemberForm";
import { supabaseMembersRepository } from "../../services/apiMembers";
import type { MemberRepository } from "./data/repository.types";
import type { MemberDraft } from "./memberValidation";
export function MemberDetailsModal({id,onClose,repository=supabaseMembersRepository}: {
  id: string; onClose: () => void; repository?: MemberRepository;
}) {
  const query = useMember(repository, id);
  const member = query.data;
  const mutations = useMemberMutations(repository);
  const busy = mutations.busy;
  const [editing, setEditing] = useState(false);
  const pending = useRef(false);
  const mounted = useRef(true);
  const [error, setError] = useState("");
  const editButton = useRef<HTMLButtonElement>(null);
  const [returnFocus, setReturnFocus] = useState(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    if (returnFocus) {
      editButton.current?.focus();
      setReturnFocus(false);
    }
  }, [returnFocus]);
  async function mutate(draft?: MemberDraft) {
    if (!member || pending.current) return;
    pending.current = true;
    setError("");
    try {
      draft
        ? await mutations.save.mutateAsync({
            draft,
            id: member.id,
            revision: member.updatedAt,
          })
        : await mutations.updateStatus.mutateAsync({
            id: member.id,
            status: member.status === "active" ? "archived" : "active",
            revision: member.updatedAt,
          });
      if (!mounted.current) return;
      setEditing(false);

      setReturnFocus(true);
    } catch {
      if (mounted.current)
        setError(
          "The change could not be confirmed. Refresh the page before retrying; another administrator may have changed this record.",
        );
    } finally {
      pending.current = false;
    }
  }

  if (editing && member) return <MemberForm
    key={member.updatedAt ?? member.id} member={member} demo={false}
    busy={busy} error={error} onSave={draft => mutate(draft)}
    onCancel={() => { setEditing(false); setError(""); setReturnFocus(true); }}
  />;
  return <Modal open title="Member details" size="lg" busy={busy} onClose={onClose}>
    {error && <Notice live tone="error">{error}</Notice>}
    <QueryState {...query} label="member details">
      {member ? <section className="member-profile" aria-label="Member profile">
        <div className="member-profile-top">
          <MemberAvatar member={member} />
          <div className="member-profile-identity"><h3>{member.name}</h3>
            <div className="member-profile-tags"><GroupTag group={member.category} /><StatusBadge value={member.status} /></div>
          </div>
        </div>
        <dl className="profile-information">
          <div><dt>Contact Number</dt><dd>{formatMobile(member.contactNumber ?? "") || "Not provided"}</dd></div>
          <div><dt>Address</dt><dd>{member.address || "Not provided"}</dd></div>
          <div><dt>Date added</dt><dd>{formatDemoDate(member.addedOn)}</dd></div>
        </dl>
        <div className="member-form-actions">
          <Button ref={editButton} disabled={busy} onClick={() => {setEditing(true);setError("");}}>Edit member</Button>
          <Button disabled={busy} variant="quiet" onClick={() => void mutate()}>{member.status === "active" ? "Archive member" : "Restore member"}</Button>
        </div>
      </section> : <div><h3>Member not found</h3><p>The record does not exist or is no longer available to this account.</p></div>}
    </QueryState>
  </Modal>;
}
