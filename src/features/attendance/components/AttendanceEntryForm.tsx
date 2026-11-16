import { useState } from "react";
import { useForm } from "react-hook-form";
import { Modal } from "../../../ui/Modal";
import { TextField } from "../../../ui/TextField";
import { SelectField } from "../../../ui/SelectField";
import { Button } from "../../../ui/Button";
import { Notice } from "../../../ui/Notice";
import type { Member } from "../../members/types";
import type { AttendanceRecord, AttendanceSession } from "../types";
import {
  attendanceDemoRepository,
  type AttendanceEntryDraft,
} from "../data/attendance.store";

export function AttendanceEntryForm({
  record,
  sessionId = "",
  sessions,
  members,
  onSaved,
  onCancel,
}: {
  record?: AttendanceRecord;
  sessionId?: string;
  sessions: AttendanceSession[];
  members: Member[];
  onSaved: (record: AttendanceRecord) => void;
  onCancel: () => void;
}) {
  const [error, setError] = useState("");
  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AttendanceEntryDraft>({
    defaultValues: {
      memberId: record?.memberId ?? "",
      sessionId: record?.sessionId ?? sessionId,
      attendanceStatus: record?.attendanceStatus ?? "present",
      reason: "",
    },
  });
  const selected = sessions.find((s) => s.id === watch("sessionId"));
  const title = record
    ? "Edit demonstration attendance"
    : "Record demonstration attendance";
  return (
    <Modal
      open
      title={title}
      description="Fictional members and sessions only. Attendance changes remain in memory."
      onClose={onCancel}
      busy={isSubmitting}
    >
      <form
        aria-label={title}
        className="member-editor"
        noValidate
        onSubmit={handleSubmit(async (draft) => {
          setError("");
          try {
            const saved = attendanceDemoRepository.saveEntry(draft, record?.id);
            onSaved(saved);
          } catch (failure) {
            setError(
              failure instanceof Error
                ? failure.message
                : "Attendance could not be saved.",
            );
          }
        })}
      >
        <fieldset disabled={isSubmitting} className="member-form-grid">
          <SelectField
            label="Member"
            required
            {...register("memberId", { required: "Choose a member." })}
            error={errors.memberId?.message}
          >
            <option value="">Choose a demonstration member</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="Service / session"
            required
            {...register("sessionId", {
              required: "Choose a service or session.",
            })}
            error={errors.sessionId?.message}
          >
            <option value="">Choose a service or session</option>
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title} · {s.date}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Attendance date"
            type="date"
            readOnly
            value={selected?.date ?? ""}
            hint="Determined by the selected service/session."
          />
          <SelectField
            label="Attendance status"
            required
            {...register("attendanceStatus", {
              required: "Choose an attendance status.",
            })}
            error={errors.attendanceStatus?.message}
          >
            <option value="present">Present</option>
            <option value="absent">Absent</option>
            <option value="excused">Excused</option>
          </SelectField>
          {record && (
            <TextField
              label="Correction reason"
              required
              maxLength={500}
              {...register("reason", {
                validate: (value) =>
                  !!value.trim() || "A correction reason is required.",
              })}
              error={errors.reason?.message}
            />
          )}
        </fieldset>
        {error && (
          <Notice live tone="error">
            {error}
          </Notice>
        )}
        <div className="member-form-actions">
          <Button type="submit" loading={isSubmitting}>
            Save attendance
          </Button>
          <Button variant="quiet" disabled={isSubmitting} onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </form>
    </Modal>
  );
}
