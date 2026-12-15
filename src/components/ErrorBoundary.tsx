import { Component, ErrorInfo, ReactNode } from 'react';
import { CUSTOM_LOGO_URL } from './Header';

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
    console.error('Error en Tenkai Radar:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#08080A] px-6 text-center text-zinc-100">
          <div className="flex items-center gap-2.5">
            {CUSTOM_LOGO_URL.trim() !== '' && (
              <img
                src={CUSTOM_LOGO_URL}
                alt="Logo de Tenkai Radar"
                className="h-8 w-auto shrink-0 object-contain rounded-none"
              />
            )}
            <h1 className="font-display text-2xl font-bold text-white">
              Tenkai <span className="text-[#9333EA]">Radar</span>
            </h1>
          </div>
          <p className="mt-2 max-w-md text-sm text-zinc-400">
            Ocurrió un problema inesperado al cargar la vista. Puedes recargar o volver al inicio para continuar.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                window.location.hash = '';
                window.location.reload();
              }}
              className="min-h-[44px] rounded-lg border border-[#27272A] bg-[#141519] px-5 text-sm font-semibold text-zinc-200 transition-colors hover:border-[#9333EA] hover:text-white"
            >
              Volver al inicio
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] rounded-lg bg-[#7C3AED] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#9333EA]"
            >
              Recargar página
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
