import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Terjadi kesalahan yang tidak terduga.',
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('App ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#141826] text-[#E8ECF8] p-6">
          <div className="max-w-md w-full rounded-2xl border border-white/10 bg-[#1C2030] p-6 space-y-4 shadow-xl">
            <h1 className="text-lg font-bold">Ups, ada kendala sinkronisasi</h1>
            <p className="text-sm text-[#9EA8C7] leading-relaxed">
              Aplikasi mengalami gangguan sementara saat memuat data. Klik tombol di bawah untuk
              memuat ulang dengan aman.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#B3C8FA] text-[#0E1326] hover:opacity-90 cursor-pointer"
            >
              Muat Ulang Aplikasi
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
