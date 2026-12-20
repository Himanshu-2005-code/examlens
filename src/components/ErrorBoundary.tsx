import { Component, type ErrorInfo, type ReactNode } from "react";

interface State {
  error: Error | null;
}

/** Keeps one broken page from blanking the whole app. */
/** Give it `key={page}` so moving to another page clears the error. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.warn("ExamLens page error:", error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="empty-state" role="alert">
        <p className="topic-name">Something went wrong on this page.</p>
        <p className="muted small">Your papers and progress are safe. Try again, or go back to the dashboard.</p>
        <div className="row-left">
          <button className="btn btn-small btn-primary" onClick={() => this.setState({ error: null })}>
            Try again
          </button>
          <a className="btn btn-small" href="#/dashboard">
            Dashboard
          </a>
        </div>
        <details className="small muted">
          <summary>Details</summary>
          {this.state.error.message}
        </details>
      </div>
    );
  }
}
