import { Component, type ReactNode } from "react";
import { Button } from "./Button";

/** A failed chart chunk must not remove the usable dashboard. */
export class ChartBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) return <div role="alert">
      <p>This chart could not be loaded.</p>
      <Button variant="quiet" onClick={() => window.location.reload()}>Reload page</Button>
    </div>;
    return this.props.children;
  }
}
