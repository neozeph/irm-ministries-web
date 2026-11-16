import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import type { MemberRepository } from "../data/repository.types";
import { MemberDetailsModal } from "../MemberDetailsModal";
export function MemberProfileLink({memberId, repository, children}: {
  memberId: string; repository?: MemberRepository; children: ReactNode;
}) {
  const [open,setOpen] = useState(false);
  const trigger = useRef<HTMLAnchorElement>(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (!open && wasOpen.current) trigger.current?.focus();
    wasOpen.current = open;
  }, [open]);
  return <>
    <Link ref={trigger} to={`/admin/members/${memberId}`} aria-haspopup="dialog" onClick={event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault(); setOpen(true);
    }}>{children}</Link>
    {open && <MemberDetailsModal id={memberId} repository={repository} onClose={() => setOpen(false)} />}
  </>;
}
