import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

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

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Đã xảy ra lỗi không mong muốn.',
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] bg-lobby-lavender dark:bg-night-desk flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-[26px] bg-[#332E63] dark:bg-[#1F2138] border-[3px] border-[#181424] dark:border-[#4E517A] shadow-[0_8px_0_#181424] p-6 text-white space-y-4 text-center">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#FFCA58] border-2 border-[#181424] flex items-center justify-center text-[#181424]">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="font-cartoon text-xl font-bold">
              Ứng dụng gặp gián đoạn tạm thời
            </h1>
            <p className="text-xs text-[#DDD8F5] break-words leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="lobby-btn-emerald w-full min-h-[46px] px-4 rounded-xl font-cartoon text-sm font-bold text-[#0E2419] flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Tải lại ứng dụng</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
