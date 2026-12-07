import { Component } from 'react';

// Catches errors thrown while a lesson loads or renders, so one broken
// module shows a friendly card instead of blanking the whole app.
export default class ModuleErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error(`Module ${this.props.moduleId} failed to render:`, error, info?.componentStack);
  }

  componentDidUpdate(prevProps) {
    if (prevProps.moduleId !== this.props.moduleId && this.state.error) {
      this.setState({ error: null });
    }
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="h-full flex items-center justify-center p-6">
        <div
          className="max-w-sm text-center p-6 rounded-xl"
          style={{ backgroundColor: 'var(--color-paper-2)', border: '1px solid var(--color-rule)' }}
        >
          <h2
            className="text-lg font-bold mb-2"
            style={{ fontFamily: 'var(--font-display)', color: 'var(--color-ink)' }}
          >
            This lesson couldn't load
          </h2>
          <p className="text-sm mb-4" style={{ color: 'var(--color-muted)', lineHeight: 'var(--lh-relaxed)' }}>
            Something went wrong while opening {this.props.title || 'this module'}. The other modules still work.
          </p>
          <button
            onClick={() => this.setState({ error: null })}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold"
            style={{ backgroundColor: 'var(--color-accent)', color: 'var(--color-paper)' }}
          >
            Try again
          </button>
        </div>
      </div>
    );
  }
}
