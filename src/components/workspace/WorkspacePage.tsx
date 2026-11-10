import { useId, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { Button } from "../ui/Button";
import { Notice } from "../ui/Notice";
import { PageHeader } from "../ui/PageHeader";

export function WorkspacePage({ title, description, action, children }: {
  title: string; description: string; action?: string; children: ReactNode;
}) {
  const noticeId = useId();
  return <>
    <Notice id={noticeId}>Workspace preview. Records are not connected. Management actions are unavailable.</Notice>
    <PageHeader title={title} description={description} action={action &&
      <Button disabled aria-describedby={noticeId}><Plus size={15} aria-hidden="true" />{action}</Button>
    } />
    {children}
  </>;
}
