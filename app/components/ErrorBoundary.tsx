import { Component, type ReactNode } from "react";

/** Shows a message and a reload button instead of a blank screen. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="stack fallback" role="alert">
        <p className="notice error">Something went wrong or the page did not load. Check your connection, then reload.</p>
        <p className="notice">If you were sending or swapping, check your history before trying again.</p>
        <button type="button" className="btn primary block" onClick={() => window.location.reload()}>Reload</button>
      </div>
    );
  }
}
