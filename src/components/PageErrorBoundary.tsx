import { RefreshCw, TriangleAlert } from 'lucide-react';
import { Component, type ReactNode } from 'react';

/**
 * Catches a screen that fails to load or draw, so people see what to do instead of a blank page.
 * The usual cause is an old browser tab still open after the website was updated: its screens have
 * been replaced on the server, and reloading fetches the new ones.
 */
export class PageErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="card mx-auto mt-10 max-w-lg p-8 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-warn/15 text-warn">
          <TriangleAlert className="size-6" aria-hidden="true" />
        </span>
        <h2 className="mt-4 font-display text-xl font-semibold">This page could not be loaded</h2>
        <p className="mt-2 text-sm text-muted">
          Check your connection and reload. If the site was just updated, reloading brings the new version. Your saved data is
          not affected.
        </p>
        <button type="button" className="btn btn-primary mt-5" onClick={() => window.location.reload()}>
          <RefreshCw className="size-4" aria-hidden="true" />
          Reload
        </button>
      </div>
    );
  }
}
