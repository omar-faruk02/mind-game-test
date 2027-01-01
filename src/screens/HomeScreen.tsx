import { HelpCircle, Layers, Play, Volume2, VolumeX } from 'lucide-react';
import { LangToggle } from '../components/LangToggle';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { useLanguage } from '../contexts/LanguageContext';

interface HomeScreenProps {
  muted: boolean;
  onToggleMute: () => void;
  onStart: () => void;
  onStartNumberStorm: () => void;
  onHowToPlay: () => void;
}

export function HomeScreen({
  muted,
  onToggleMute,
  onStart,
  onStartNumberStorm,
  onHowToPlay,
}: HomeScreenProps) {
  const { isEn } = useLanguage();

  return (
    <div className="flex-1 flex flex-col justify-between py-4 animate-screen-in">
      <div className="flex items-center justify-between gap-2">
        <LangToggle />
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={
            muted
              ? isEn
                ? 'Unmute sound'
                : 'সাউন্ড চালু করো'
              : isEn
                ? 'Mute sound'
                : 'সাউন্ড মিউট করো'
          }
          className="min-h-[48px] min-w-[48px] rounded-2xl bg-[#1F2937] flex items-center justify-center text-slate-300 hover:text-white active:scale-95 transition"
        >
          {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
      </div>

      <div className="flex flex-col items-center text-center my-auto py-4">
        <div className="mb-4 w-16 h-16 rounded-3xl bg-[#1F2937] border border-[#8B5CF6]/40 flex items-center justify-center shadow-[0_12px_40px_rgba(139,92,246,0.22)]">
          <svg
            viewBox="0 0 64 64"
            className="w-10 h-10"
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

        <h1 className="text-[36px] leading-[1.08] font-bold tracking-tight text-white">
          MindTrap Duel
        </h1>
        <p className="mt-2 text-sm text-slate-300 max-w-[270px] leading-snug">
          {isEn
            ? '2 party games to play with friends — pick your game!'
            : 'বন্ধুদের সাথে খেলার ২টা পার্টি গেম — কোনটা খেলবে?'}
        </p>
      </div>

      <div className="flex flex-col gap-3 pb-2">
        <button
          type="button"
          onClick={onStart}
          className="w-full text-left p-4 rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white flex items-center justify-between gap-3 shadow-[0_8px_28px_rgba(139,92,246,0.32)] active:scale-[0.98] transition min-h-[68px]"
        >
          <div>
            <div className="text-lg font-bold leading-tight">MindTrap Duel</div>
            <div className="text-xs text-white/85 mt-0.5">
              {isEn
                ? 'Truth or Bluff · 5 Levels · 2–5 Friends'
                : 'সত্যি বলো, নাকি চাপা মারো · ৫ লেভেল · ২–৫ বন্ধু'}
            </div>
          </div>
          <Play className="w-6 h-6 fill-current shrink-0" />
        </button>

        <button
          type="button"
          onClick={onStartNumberStorm}
          className="w-full text-left p-4 rounded-2xl bg-gradient-to-r from-[#B45309] to-[#F59E0B] hover:brightness-105 text-[#111827] flex items-center justify-between gap-3 shadow-[0_8px_26px_rgba(245,158,11,0.28)] active:scale-[0.98] transition min-h-[68px]"
        >
          <div>
            <div className="text-lg font-extrabold leading-tight flex items-center gap-1.5">
              <span>{isEn ? 'Number Storm' : 'নাম্বার ঝড়'}</span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#111827]/20">
                {isEn ? 'NEW' : 'নতুন'}
              </span>
            </div>
            <div className="text-xs text-[#111827]/85 font-medium mt-0.5">
              {isEn
                ? '10-Card Battle · 3 Surprise Rounds · Power Cards'
                : '১০ কার্ডের বাজি · ৩ সারপ্রাইজ রাউন্ড · পাওয়ার কার্ড'}
            </div>
          </div>
          <Layers className="w-6 h-6 shrink-0" />
        </button>

        <button
          type="button"
          onClick={onHowToPlay}
          className="w-full min-h-[48px] rounded-2xl bg-[#1F2937] hover:bg-[#273244] text-slate-200 font-medium text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          <HelpCircle className="w-4 h-4 text-slate-400" />
          <span>{isEn ? 'MindTrap Rules' : 'MindTrap নিয়ম'}</span>
        </button>

        <PWAInstallButton />
      </div>
    </div>
  );
}
