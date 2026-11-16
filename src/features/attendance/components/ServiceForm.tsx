import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Modal } from "../../../ui/Modal";
import { TextField } from "../../../ui/TextField";
import { Button } from "../../../ui/Button";
import { Notice } from "../../../ui/Notice";
import { manilaToday } from "../../members/memberValidation";
import {
  ServiceRequestError,
  validateService,
  type ServiceDraft,
} from "../serviceTypes";
export function ServiceForm({
  onCreate,
  onCancel,
}: {
  onCreate: (draft: ServiceDraft) => Promise<void>;
  onCancel: () => void;
}) {
  const pending = useRef(false),
    [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ServiceDraft>({
    defaultValues: { date: manilaToday(), time: "" },
  });
  return (
    <Modal
      open
      title="Create Service"
      description="Service date and start time in Philippine time."
      busy={isSubmitting}
      onClose={onCancel}
    >
      <form
        aria-label="Create Service"
        className="member-editor"
        noValidate
        onSubmit={handleSubmit(async (values) => {
          if (pending.current) return;
          pending.current = true;
          setError("");
          try {
            if (Object.keys(validateService(values)).length) {
              setError("Choose a valid service date and time.");
              return;
            }
            await onCreate(values);
          } catch (failure) {
            setError(
              failure instanceof ServiceRequestError
                ? failure.message
                : "Service creation could not be confirmed. Refresh before retrying.",
            );
          } finally {
            pending.current = false;
          }
        })}
      >
        <fieldset className="member-form-grid" disabled={isSubmitting}>
          <TextField
            label="Date"
            type="date"
            required
            {...register("date", {
              required: "Service date is required.",
              validate: (value) =>
                validateService({ date: value, time: "08:00" }).date ?? true,
            })}
            error={errors.date?.message}
          />
          <TextField
            label="Time"
            type="time"
            required
            {...register("time", {
              required: "Service time is required.",
              validate: (value) =>
                validateService({ date: "2026-01-01", time: value }).time ??
                true,
            })}
            error={errors.time?.message}
          />
        </fieldset>
        {error && (
          <Notice tone="error" live>
            {error}
          </Notice>
        )}
        <div className="member-form-actions">
          <Button variant="quiet" disabled={isSubmitting} onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            Create Service
          </Button>
        </div>
      </form>
    </Modal>
  );
}
