import React from 'react';

/**
 * Last line of defence: if any screen throws while rendering, show a friendly
 * page with the clinic's number instead of a blank screen.
 */
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error(error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="min-h-screen bg-blush flex items-center justify-center p-6 text-center">
        <div className="max-w-sm space-y-4">
          <h1 className="font-display text-2xl font-bold text-plum">Something went wrong</h1>
          <p className="text-sm text-plum/70">
            Please reload the page. To book or ask a question, call or WhatsApp Thaai Clinic on{' '}
            <a href="tel:+918610448427" className="font-bold text-rose">
              +91 86104 48427
            </a>
            .
          </p>
          <button
            onClick={() => window.location.reload()}
            className="rounded-2xl bg-rose px-5 py-3 text-sm font-bold text-white"
          >
            Reload
          </button>
        </div>
      </main>
    );
  }
}
