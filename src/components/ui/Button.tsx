import { forwardRef, type ButtonHTMLAttributes } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "quiet";
  fullWidth?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", fullWidth = false, className = "", type = "button", ...props }, ref,
) {
  return <button ref={ref} type={type} className={[
    "btn", variant, fullWidth && "full", className,
  ].filter(Boolean).join(" ")} {...props} />;
});
