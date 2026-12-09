import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Error en Tenkai Pulse:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#08080A] px-6 text-center text-zinc-100">
          <h1 className="font-display text-2xl font-bold text-white">
            Tenkai <span className="text-[#9333EA]">Pulse</span>
          </h1>
          <p className="mt-2 max-w-md text-sm text-zinc-400">
            Ocurrió un problema inesperado al cargar la vista. Recarga la página para continuar.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 min-h-[44px] rounded-lg bg-[#7C3AED] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#9333EA]"
          >
            Recargar página
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
