import { Component, type ReactNode } from 'react';

/** Last-resort fallback so a rendering bug never leaves a blank screen. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error(error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className="mx-auto max-w-md p-8 text-center">
        <h1 className="text-2xl font-bold text-link">Something went wrong</h1>
        <p className="mt-2 text-muted">Sorry about that. Reloading the page usually fixes it.</p>
        <button
          type="button"
          onClick={() => window.location.assign('/')}
          className="mt-6 rounded-xl bg-action px-4 py-2.5 text-sm font-semibold text-white"
        >
          Back to the map
        </button>
      </main>
    );
  }
}
