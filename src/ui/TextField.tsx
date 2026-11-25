import { forwardRef, useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  error?: string;
  endAdornment?: ReactNode;
};

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  function TextField({ label, hint, error, endAdornment, id, ...props }, ref) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const [visible, setVisible] = useState(false);
    const togglePassword = props.type === "password" && !endAdornment;
    const adornment = endAdornment ?? (togglePassword ? <button type="button"
      className="setup-password-toggle" disabled={props.disabled}
      aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
      aria-controls={inputId} aria-pressed={visible} onClick={() => setVisible(v => !v)}>
      {visible ? <EyeOff size={19} aria-hidden="true"/> : <Eye size={19} aria-hidden="true"/>}
    </button> : undefined);
    const hintId = hint ? inputId + "-hint" : undefined;
    const errorId = error ? inputId + "-error" : undefined;
    const describedBy =
      [props["aria-describedby"], hintId, errorId].filter(Boolean).join(" ") ||
      undefined;
    const input = <input ref={ref} {...props} type={togglePassword && visible ? "text" : props.type} id={inputId} aria-describedby={describedBy}
      aria-invalid={error ? true : props["aria-invalid"]} />;
    return (
      <div>
        <label className="label" htmlFor={inputId}>
          {label}
        </label>
        {adornment ? <div className="field-input-wrap">{input}{adornment}</div> : input}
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
