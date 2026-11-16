import { forwardRef, type ButtonHTMLAttributes } from "react";

export type ButtonVariant =
  "primary" | "secondary" | "quiet" | "ghost" | "destructive";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  fullWidth?: boolean;
  loading?: boolean;
};

export function buttonClasses(
  variant: ButtonVariant = "primary",
  fullWidth = false,
  className = "",
) {
  return ["btn", variant, fullWidth && "full", className]
    .filter(Boolean)
    .join(" ");
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "primary",
      fullWidth = false,
      loading = false,
      disabled,
      children,
      className = "",
      type = "button",
      ...props
    },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type}
        className={buttonClasses(variant, fullWidth, className)}
        {...props}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
      >
        {loading ? "Please wait..." : children}
      </button>
    );
  },
);
