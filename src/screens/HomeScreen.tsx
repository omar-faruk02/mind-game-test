import { HelpCircle, Play, Volume2, VolumeX } from 'lucide-react';
import { PWAInstallButton } from '../components/PWAInstallButton';

interface HomeScreenProps {
  muted: boolean;
  onToggleMute: () => void;
  onStart: () => void;
  onHowToPlay: () => void;
}

export function HomeScreen({ muted, onToggleMute, onStart, onHowToPlay }: HomeScreenProps) {
  return (
    <div className="flex-1 flex flex-col justify-between py-4 animate-screen-in">
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'সাউন্ড চালু করো' : 'সাউন্ড মিউট করো'}
          className="min-h-[48px] min-w-[48px] rounded-2xl bg-[#1F2937] flex items-center justify-center text-slate-300 hover:text-white active:scale-95 transition"
        >
          {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
      </div>

      <div className="flex flex-col items-center text-center my-auto py-8">
        <div className="mb-6 w-20 h-20 rounded-3xl bg-[#1F2937] border border-[#8B5CF6]/40 flex items-center justify-center shadow-[0_12px_40px_rgba(139,92,246,0.22)]">
          <svg
            viewBox="0 0 64 64"
            className="w-12 h-12"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M16 14h32a6 6 0 0 1 6 6v20a6 6 0 0 1-6 6H30l-12 8v-8h-2a6 6 0 0 1-6-6V20a6 6 0 0 1 6-6Z"
              fill="#111827"
              stroke="#8B5CF6"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <circle cx="24" cy="30" r="3.5" fill="#22C55E" />
            <circle cx="40" cy="30" r="3.5" fill="#EF4444" />
            <path
              d="M27 38c3 2.5 7 2.5 10 0"
              stroke="#F3F4F6"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <h1 className="text-[40px] leading-[1.08] font-bold tracking-tight text-white">
          MindTrap Duel
        </h1>
        <p className="mt-3 text-lg text-slate-300 max-w-[280px] leading-snug">
          সত্যি বলো, নাকি চাপা মারো — বন্ধুদের ধরতে পারবে?
        </p>

        <div className="mt-5 text-xs font-medium text-slate-400 flex items-center gap-2">
          <span>২–৫ বন্ধু</span>
          <span aria-hidden="true">·</span>
          <span>৫ লেভেল</span>
          <span aria-hidden="true">·</span>
          <span>৪–৬ মিনিট</span>
        </div>
      </div>

      <div className="flex flex-col gap-3 pb-2">
        <button
          type="button"
          onClick={onStart}
          className="w-full min-h-[56px] rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-semibold text-lg flex items-center justify-center gap-2.5 shadow-[0_8px_28px_rgba(139,92,246,0.32)] active:scale-[0.98] transition"
        >
          <Play className="w-5 h-5 fill-current" />
          <span>খেলা শুরু করো</span>
        </button>

        <button
          type="button"
          onClick={onHowToPlay}
          className="w-full min-h-[52px] rounded-2xl bg-[#1F2937] hover:bg-[#273244] text-slate-200 font-medium text-base flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          <HelpCircle className="w-5 h-5 text-slate-400" />
          <span>কিভাবে খেলবে</span>
        </button>

        <PWAInstallButton />
      </div>
    </div>
  );
}
