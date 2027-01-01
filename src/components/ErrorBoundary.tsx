import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'অপ্রত্যাশিত সমস্যা হয়েছে' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('MindTrap Duel ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      const isEn =
        typeof window !== 'undefined' && window.localStorage.getItem('mindtrap_lang') === 'en';
      return (
        <div className="min-h-dvh bg-[#111827] text-slate-100 flex items-center justify-center p-5">
          <div className="w-full max-w-[400px] bg-[#1F2937] rounded-3xl p-6 text-center flex flex-col gap-4 border border-white/[0.08]">
            <h2 className="text-2xl font-bold text-white">
              {isEn ? 'Something went wrong' : 'একটা সমস্যা হয়েছে'}
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              {isEn
                ? 'There was a connection or game state issue. Please reload.'
                : 'কানেকশন বা গেম স্টেটে ঝামেলা হয়েছে। আবার লোড করে দেখো।'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[50px] rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-semibold text-base transition"
            >
              {isEn ? 'Reload' : 'রিলোড করো'}
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
