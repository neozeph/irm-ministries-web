import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { Button } from "../../../ui/Button";
import { SelectField } from "../../../ui/SelectField";
import { TextField } from "../../../ui/TextField";
import { Notice } from "../../../ui/Notice";
import { Modal } from "../../../ui/Modal";
import type { Member } from "../../members/types";
import { attendanceDemoRepository } from "../data/attendance.store";
export function AttendanceCorrectionForm({
  recordId,
  members,
  onChanged,
  onCancel,
}: {
  recordId: string;
  members: Member[];
  onChanged: () => void;
  onCancel: () => void;
}) {
  const [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<{ member: string; reason: string }>({
    defaultValues: { member: "", reason: "" },
  });
  useEffect(() => setFocus("member"), [setFocus]);
  return (
    <Modal
      open
      title="Correct attendance subject"
      description="Previous and new subjects are retained in demonstration correction history."
      onClose={onCancel}
      busy={isSubmitting}
    >
      <form
        className="member-editor"
        aria-label="Correct demonstration attendance"
        noValidate
        onSubmit={handleSubmit((values) => {
          try {
            attendanceDemoRepository.correct(
              recordId,
              values.member,
              values.reason,
            );
            onChanged();
          } catch (error) {
            setError(
              error instanceof Error ? error.message : "Correction failed.",
            );
          }
        })}
      >
        <SelectField
          label="Corrected member"
          {...register("member", { required: "Choose a member." })}
          error={errors.member?.message}
          required
        >
          <option value="">Choose a demonstration member</option>
          {members.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Correction reason"
          {...register("reason", {
            validate: (value) =>
              !!value.trim() || "A correction reason is required.",
          })}
          required
          maxLength={500}
          error={errors.reason?.message}
        />
        {error && (
          <Notice live tone="error">
            {error}
          </Notice>
        )}
        <div className="member-form-actions">
          <Button type="submit" loading={isSubmitting}>
            Save correction
          </Button>
          <Button variant="quiet" disabled={isSubmitting} onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </form>
    </Modal>
  );
}
