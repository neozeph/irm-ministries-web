import { WorkspacePage } from "../../components/workspace/WorkspacePage";

const sections = [
  { title: "Church information", description: "Approved contact details, address, and public information.", status: "Awaiting church-approved content" },
  { title: "Service schedules", description: "Confirmed gathering times and visit information.", status: "Awaiting confirmed schedules" },
  { title: "Administrator access", description: "Invite-only accounts, MFA, and account recovery.", status: "Provisioning deferred; authentication is not connected" },
];

export function Settings() {
  return <WorkspacePage title="Settings" description="Review the configuration needed before the workspace goes live.">
    <section className="panel" aria-label="Configuration status">
      <dl className="settings-list">{sections.map(section => <div key={section.title}>
        <dt>{section.title}</dt><dd>{section.description}<small>{section.status}</small></dd>
      </div>)}</dl>
    </section>
  </WorkspacePage>;
}
