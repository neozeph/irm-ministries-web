import { forwardRef, useId, type InputHTMLAttributes } from "react";

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  error?: string;
};

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  function TextField({ label, hint, error, id, ...props }, ref) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const hintId = hint ? inputId + "-hint" : undefined;
    const errorId = error ? inputId + "-error" : undefined;
    const describedBy =
      [props["aria-describedby"], hintId, errorId].filter(Boolean).join(" ") ||
      undefined;
    return (
      <div>
        <label className="label" htmlFor={inputId}>
          {label}
        </label>
        <input
          ref={ref}
          {...props}
          id={inputId}
          aria-describedby={describedBy}
          aria-invalid={error ? true : props["aria-invalid"]}
        />
        {hint && (
          <p id={hintId} className="field-hint">
            {hint}
          </p>
        )}
        {error && (
          <p id={errorId} className="field-error" role="alert">
            {error}
          </p>
        )}
      </div>
    );
  },
);
