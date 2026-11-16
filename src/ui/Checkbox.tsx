import { forwardRef, type InputHTMLAttributes } from "react";
export const Checkbox = forwardRef<
  HTMLInputElement,
  Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
    label: string;
    hideLabel?: boolean;
  }
>(function Checkbox({ label, hideLabel = false, ...props }, ref) {
  return (
    <label className="checkbox-control">
      <input {...props} ref={ref} type="checkbox" />
      <span className={hideLabel ? "sr-only" : undefined}>{label}</span>
    </label>
  );
});
