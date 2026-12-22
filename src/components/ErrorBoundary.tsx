import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let friendly = 'Ocurrió un inconveniente al cargar los datos de TECCI.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed?.error) {
        friendly = parsed.error.includes('Quota exceeded')
          ? 'Se alcanzó el límite diario de cuota de Firebase. Intenta nuevamente mañana o revisa la consola.'
          : 'No se pudo completar la operación en Firestore por permisos o conexión.';
      }
    } catch {
      if (error?.message) {
        friendly = error.message;
      }
    }
    return { hasError: true, message: friendly };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('TECCI ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7FAFC] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#538BA8]/40 rounded-xl overflow-hidden shadow-sm">
            <div className="h-1 tecci-top-bar" />
            <div className="p-8 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#538BA8]">
                TECCI · Aviso del Sistema
              </p>
              <h1 className="text-2xl font-bold text-[#0D1B2A]">
                Se interrumpió temporalmente la vista
              </h1>
              <p className="text-sm leading-relaxed text-[#16324A]">{this.state.message}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="min-h-[48px] px-6 py-3 rounded-lg bg-[#22C55E] text-[#0D1B2A] font-extrabold text-sm hover:brightness-95 transition-all cursor-pointer"
              >
                Recargar plataforma
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
