import { useState } from "react";
import { Button } from "../../../ui/Button";
import { SelectField } from "../../../ui/SelectField";
import { TextField } from "../../../ui/TextField";
import { Notice } from "../../../ui/Notice";
import type { Member } from "../../members/types";
import type { AttendanceSubmission } from "../types";
import { attendanceDemoRepository } from "../data/attendance.store";
export function SubmissionReview({
  submission,
  members,
  onChanged,
}: {
  submission: AttendanceSubmission;
  members: Member[];
  onChanged: () => void;
}) {
  const [member, setMember] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  function review(decision: "accept" | "reject") {
    try {
      attendanceDemoRepository.review(
        submission.id,
        decision,
        member || undefined,
        reason,
      );
      onChanged();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Review failed.");
    }
  }
  return (
    <article className="attendance-claim">
      <h3>{submission.name}</h3>
      <p className="field-hint">
        Claim: {submission.kind}. A submitted name is not proof of identity.
      </p>
      <SelectField
        label={"Match for " + submission.name}
        value={member}
        onChange={(e) => setMember(e.target.value)}
      >
        <option value="">
          {submission.kind === "visitor"
            ? "Accept as visitor (no member match)"
            : "Choose a demo member"}
        </option>
        {members.map((m) => (
          <option key={m.id} value={m.id}>
            {m.name}
          </option>
        ))}
      </SelectField>
      <TextField
        label={"Rejection reason for " + submission.name}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        maxLength={500}
      />
      {error && (
        <Notice live tone="error">
          {error}
        </Notice>
      )}
      <div className="member-form-actions">
        <Button onClick={() => review("accept")}>
          Accept {submission.name}
        </Button>
        <Button variant="quiet" onClick={() => review("reject")}>
          Reject {submission.name}
        </Button>
      </div>
    </article>
  );
}
