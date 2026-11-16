import { Link, type LinkProps } from "react-router-dom";
import { buttonClasses, type ButtonVariant } from "./Button";

export function ButtonLink({
  variant = "primary",
  className = "",
  to,
  ...props
}: LinkProps & {
  variant?: ButtonVariant;
}) {
  const classes = buttonClasses(variant, false, className);
  if (typeof to === "string" && to.startsWith("#")) {
    const {
      reloadDocument: _reload,
      replace: _replace,
      state: _state,
      preventScrollReset: _scroll,
      relative: _relative,
      ...anchorProps
    } = props;
    return <a href={to} className={classes} {...anchorProps} />;
  }
  return <Link to={to} className={classes} {...props} />;
}
