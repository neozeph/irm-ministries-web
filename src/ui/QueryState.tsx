import type { ReactNode } from "react";
import { Notice } from "./Notice";
import { Button } from "./Button";
export function QueryState({
  loading,
  error,
  retry,
  children,
  label = "demonstration records",
}: {
  loading: boolean;
  label?: string;
  error?: string;
  retry: () => void;
  children: ReactNode;
}) {
  if (loading)
    return (
      <p role="status" className="panel">
        Loading {label}...
      </p>
    );
  if (error)
    return (
      <Notice tone="error">
        <span>{error}</span>
        <Button variant="quiet" onClick={retry}>
          Retry
        </Button>
      </Notice>
    );
  return <>{children}</>;
}
