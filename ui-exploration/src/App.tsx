import { useState, lazy, Suspense } from 'react';

const Showcase = lazy(() => import('./Showcase'));

function App() {
  const [error, setError] = useState<string | null>(null);

  if (error) {
    return (
      <div style={{ background: '#0D0C0A', color: '#EDE8E0', padding: 40, minHeight: '100vh' }}>
        <h1 style={{ fontFamily: 'Georgia', fontSize: 20 }}>Error loading showcase</h1>
        <pre style={{ color: '#C9A84C', fontSize: 13, marginTop: 16 }}>{error}</pre>
      </div>
    );
  }

  return (
    <ErrorBoundary onError={(e) => setError(e.message)}>
      <Suspense fallback={
        <div style={{ background: '#0D0C0A', color: '#A09080', padding: 40, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          Loading showcase...
        </div>
      }>
        <Showcase />
      </Suspense>
    </ErrorBoundary>
  );
}

// Simple error boundary
import { Component, type ReactNode, type ErrorInfo } from 'react';

class ErrorBoundary extends Component<
  { children: ReactNode; onError: (msg: string) => void },
  { hasError: boolean; error: string }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Showcase error:', error, info);
    this.props.onError(error.message + '\n\n' + (info.componentStack || ''));
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ background: '#0D0C0A', color: '#EDE8E0', padding: 40, minHeight: '100vh' }}>
          <h1 style={{ fontFamily: 'Georgia', fontSize: 20, marginBottom: 16 }}>Render Error</h1>
          <pre style={{ color: '#C9A84C', fontSize: 13, whiteSpace: 'pre-wrap' }}>{this.state.error}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

export default App;
