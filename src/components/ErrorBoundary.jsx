import * as React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    globalThis.console.error('ProfileCraft UI error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="grid min-h-screen place-items-center bg-slate-100 px-5 text-slate-950">
          <section className="w-full max-w-xl rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h1 className="text-3xl font-bold">Something went wrong.</h1>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Refresh the page or return to the dashboard to continue.
            </p>
            <a
              href="/dashboard"
              className="mt-6 inline-flex min-h-11 items-center justify-center rounded-lg bg-emerald-400 px-5 py-3 text-sm font-bold text-slate-950"
            >
              Go to Dashboard
            </a>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}
