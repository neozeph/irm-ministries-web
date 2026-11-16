import { forwardRef, useId, type SelectHTMLAttributes } from "react";
export const SelectField = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement> & { label: string; error?: string }
>(function SelectField({ label, error, children, ...props }, ref) {
  const id = useId();
  return (
    <div className="demo-filter-field">
      <label htmlFor={id}>{label}</label>
      <select
        {...props}
        ref={ref}
        id={id}
        aria-invalid={error ? true : props["aria-invalid"]}
        aria-describedby={
          [props["aria-describedby"], error ? id + "-error" : undefined]
            .filter(Boolean)
            .join(" ") || undefined
        }
      >
        {children}
      </select>
      {error && (
        <p id={id + "-error"} role="alert" className="field-error">
          {error}
        </p>
      )}
    </div>
  );
});
