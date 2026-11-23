import { Checkbox } from "../../../ui/Checkbox";
import { MemberAvatar } from "../../members/components/MemberAvatar";
import type { Member } from "../../members/types";
export function MemberAttendanceItem({
  member,
  present,
  saving,
  disabled = false,
  error,
  onChange,
}: {
  member: Member;
  present: boolean;
  saving: boolean;
  disabled?: boolean;
  error?: string;
  onChange: (present: boolean) => void;
}) {
  return (
    <li className={`attendance-item ${present ? "is-present" : ""} ${saving ? "is-saving" : ""}`}>
      <MemberAvatar member={member} />
      <div className="attendance-person">
        <strong>{member.name}</strong>
        {saving && <span className="sr-only" role="status">Saving attendance for {member.name}</span>}
        {error && (
          <p
            id={`attendance-error-${member.id}`}
            role="alert"
            className="field-error"
          >
            {error}
          </p>
        )}
      </div>
      <Checkbox
        label={`Present: ${member.name}`}
        hideLabel
        checked={present}
        disabled={saving || disabled}
        aria-busy={saving || undefined}
        aria-describedby={error ? `attendance-error-${member.id}` : undefined}
        onChange={(e) => onChange(e.currentTarget.checked)}
      />
    </li>
  );
}
