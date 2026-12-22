import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
}

export class WebGLErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(_err: Error, _info: ErrorInfo) {
    // Gracefully fall back to 2D view
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-950/60 via-indigo-950/40 to-fuchsia-950/50 rounded-2xl border border-purple-500/20 text-center p-6">
            <div>
              <p className="text-sm font-semibold text-purple-200">3D preview unavailable on this device</p>
              <p className="text-xs text-slate-400 mt-1">Interactive 2D mode remains fully functional.</p>
            </div>
          </div>
        )
      );
    }
    return this.props.children;
  }
}
