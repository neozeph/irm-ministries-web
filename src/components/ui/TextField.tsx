import { useId, type InputHTMLAttributes } from "react";

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
};

export function TextField({ label, hint, id, ...props }: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = hint ? inputId + "-hint" : undefined;
  const describedBy = [props["aria-describedby"], hintId].filter(Boolean).join(" ") || undefined;
  return <div>
    <label className="label" htmlFor={inputId}>{label}</label>
    <input {...props} id={inputId} aria-describedby={describedBy} />
    {hint && <p id={hintId} className="hint">{hint}</p>}
  </div>;
}
