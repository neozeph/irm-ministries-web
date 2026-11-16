import { useEffect, useId } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { Button } from "../../../ui/Button";
import { TextField } from "../../../ui/TextField";
import { Modal } from "../../../ui/Modal";
import { Notice } from "../../../ui/Notice";
import { categories, memberStatuses, type Member } from "../types";
import { SelectField } from "../../../ui/SelectField";
import { formatMobile, mobileDigits } from "../../../utils/mobileNumber";
import {
  manilaToday,
  validateMember,
  type MemberDraft,
} from "../memberValidation";
const resolver: Resolver<MemberDraft> = async (values) => {
  const validation = validateMember(values);
  const errors = Object.fromEntries(
    Object.entries(validation).map(([name, message]) => [
      name,
      { type: "validate", message },
    ]),
  );
  return Object.keys(errors).length
    ? { values: {}, errors }
    : {
        values: {
          ...values,
          ...(values.contactNumber !== undefined
            ? { contactNumber: mobileDigits(values.contactNumber) }
            : {}),
        },
        errors: {},
      };
};
export function MemberForm({
  member,
  onSave,
  onCancel,
  demo = true,
  busy = false,
  error,
}: {
  member?: Member;
  onSave: (draft: MemberDraft) => void | Promise<void>;
  onCancel: () => void;
  demo?: boolean;
  busy?: boolean;
  error?: string;
}) {
  const categoryId = useId();
  const {
    register,
    handleSubmit,
    setFocus,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<MemberDraft>({
    defaultValues: {
      name: member?.name ?? "",
      category: member?.category ?? "",
      addedOn: member?.addedOn ?? manilaToday(),
      contactNumber: formatMobile(member?.contactNumber ?? ""),
      address: member?.address ?? "",
      status: member?.status ?? "active",
    },
    resolver,
  });
  useEffect(() => setFocus("name"), [setFocus]);
  const pending = busy || isSubmitting;
  const title = demo
    ? member
      ? "Edit demonstration member"
      : "Add demonstration member"
    : member
      ? "Edit member"
      : "Add member";
  return (
    <Modal
      open
      title={title}
      description={
        demo
          ? "Use fictional information only. Changes stay in memory."
          : "Save member information to the connected directory."
      }
      busy={pending}
      onClose={onCancel}
    >
      <form
        aria-label={title}
        className="member-editor"
        noValidate
        onSubmit={handleSubmit(async (draft) => {
          if (!busy) await onSave(draft);
        })}
      >
        <fieldset className="member-form-grid" disabled={pending}>
          <TextField
            label="Full name"
            {...register("name")}
            required
            maxLength={100}
            error={errors.name?.message}
          />
          <div>
            <label className="label" htmlFor={categoryId}>
              Group
            </label>
            <select
              id={categoryId}
              {...register("category")}
              required
              aria-invalid={!!errors.category}
              aria-describedby={
                errors.category ? categoryId + "-error" : undefined
              }
            >
              <option value="">Choose a group</option>
              {categories.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
            {errors.category && (
              <p
                className="field-error"
                id={categoryId + "-error"}
                role="alert"
              >
                {errors.category.message}
              </p>
            )}
          </div>
          <TextField
            label="Contact Number"
            type="tel"
            autoComplete="tel"
            maxLength={13}
            inputMode="numeric"
            placeholder="09XX-XXX-XXXX"
            {...register("contactNumber", {
              onChange: (event) =>
                setValue("contactNumber", formatMobile(event.target.value)),
            })}
            error={errors.contactNumber?.message}
          />
          <TextField
            label="Address"
            autoComplete="street-address"
            maxLength={500}
            {...register("address")}
            error={errors.address?.message}
          />
          <SelectField
            label="Status"
            {...register("status")}
            error={errors.status?.message}
          >
            {memberStatuses.map((status) => (
              <option key={status} value={status}>
                {status[0].toUpperCase() + status.slice(1)}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Date added"
            type="date"
            {...register("addedOn")}
            required
            max={manilaToday()}
            error={errors.addedOn?.message}
          />
        </fieldset>
        {error && (
          <Notice live tone="error">
            {error}
          </Notice>
        )}
        <div className="member-form-actions">
          <Button type="submit" loading={pending}>
            Save member
          </Button>
          <Button variant="quiet" disabled={pending} onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </form>
    </Modal>
  );
}
