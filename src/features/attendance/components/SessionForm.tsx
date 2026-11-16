import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { TextField } from "../../../ui/TextField";
import { Button } from "../../../ui/Button";
import { Notice } from "../../../ui/Notice";
import { Modal } from "../../../ui/Modal";
import { manilaToday } from "../../members/memberValidation";
import {
  attendanceDemoRepository,
  type SessionDraft,
} from "../data/attendance.store";
export function SessionForm({
  onCreated,
  onCancel,
}: {
  onCreated: (id: string) => void;
  onCancel: () => void;
}) {
  const [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<SessionDraft>({
    defaultValues: {
      title: "",
      date: manilaToday(),
      startTime: "08:00",
      opens: "07:30",
      closes: "09:00",
    },
  });
  useEffect(() => setFocus("title"), [setFocus]);
  return (
    <Modal
      open
      title="Create demonstration session"
      description="Philippine time. Same-day check-in windows; public intake is not enabled."
      onClose={onCancel}
      busy={isSubmitting}
    >
      <form
        aria-label="Create demonstration session"
        className="member-editor"
        noValidate
        onSubmit={handleSubmit((draft) => {
          try {
            const session = attendanceDemoRepository.createSession(draft);
            onCreated(session.id);
          } catch (error) {
            setError(
              error instanceof Error
                ? error.message
                : "Session could not be created.",
            );
          }
        })}
      >
        <fieldset className="member-form-grid" disabled={isSubmitting}>
          <TextField
            label="Session title"
            {...register("title", {
              required: "A title is required.",
              minLength: { value: 2, message: "Use at least two characters." },
            })}
            required
            maxLength={100}
            error={errors.title?.message}
          />
          <TextField
            label="Session date"
            type="date"
            {...register("date", { required: "Choose a date." })}
            required
            error={errors.date?.message}
          />
          <TextField
            label="Start time"
            type="time"
            {...register("startTime", { required: "Choose a start time." })}
            required
            error={errors.startTime?.message}
          />
          <TextField
            label="Check-in opens"
            type="time"
            {...register("opens", { required: "Choose an opening time." })}
            required
            error={errors.opens?.message}
          />
          <TextField
            label="Check-in closes"
            type="time"
            {...register("closes", { required: "Choose a closing time." })}
            required
            error={errors.closes?.message}
          />
        </fieldset>
        {error && (
          <Notice live tone="error">
            {error}
          </Notice>
        )}
        <div className="member-form-actions">
          <Button type="submit" loading={isSubmitting}>
            Create session
          </Button>
          <Button variant="quiet" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
        </div>
      </form>
    </Modal>
  );
}
