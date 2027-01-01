import { Smartphone, Wifi } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

interface ModeSelectScreenProps {
  onSelectOffline: () => void;
  onSelectOnline: () => void;
}

export function ModeSelectScreen({ onSelectOffline, onSelectOnline }: ModeSelectScreenProps) {
  const { isEn } = useLanguage();

  return (
    <div className="flex-1 flex flex-col gap-5 animate-screen-in pb-4">
      <div>
        <h2 className="text-2xl font-bold text-white">
          {isEn ? 'How do you want to play?' : 'কিভাবে খেলবে?'}
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          {isEn
            ? 'Everyone on one phone, or separate phones with a room code?'
            : 'একই ফোনে সবাই মিলে, নাকি আলাদা ফোন থেকে রুম কোড দিয়ে?'}
        </p>
      </div>

      <div className="flex flex-col gap-4 mt-2">
        <button
          type="button"
          onClick={onSelectOffline}
          className="w-full text-left bg-[#1F2937] hover:bg-[#273244] border border-[#8B5CF6]/50 rounded-2xl p-5 flex items-start gap-4 active:scale-[0.985] transition min-h-[112px]"
        >
          <div className="w-12 h-12 rounded-2xl bg-[#8B5CF6]/15 text-[#8B5CF6] flex items-center justify-center shrink-0">
            <Smartphone className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-lg font-bold text-white">
              {isEn ? 'Offline · Pass & Play' : 'অফলাইন · পাস অ্যান্ড প্লে'}
            </div>
            <p className="mt-1 text-sm text-slate-300 leading-relaxed">
              {isEn
                ? 'Play with 2–5 friends on one phone. Works without internet.'
                : 'একটা ফোনেই ২–৫ জন বন্ধু খেলো। ইন্টারনেট ছাড়াই চলবে।'}
            </p>
            <div className="mt-2 text-xs font-medium text-[#22C55E]">
              {isEn ? 'Ready to play now' : 'এখনই খেলার জন্য রেডি'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onSelectOnline}
          className="w-full text-left bg-[#1F2937] hover:bg-[#273244] border border-white/[0.08] rounded-2xl p-5 flex items-start gap-4 active:scale-[0.985] transition min-h-[112px]"
        >
          <div className="w-12 h-12 rounded-2xl bg-[#111827] text-slate-300 flex items-center justify-center shrink-0">
            <Wifi className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-lg font-bold text-white">
              {isEn ? 'Online · Room Code' : 'অনলাইন · রুম কোড'}
            </div>
            <p className="mt-1 text-sm text-slate-300 leading-relaxed">
              {isEn
                ? 'Join together from your own phones using a 6-character code.'
                : 'নিজের নিজের ফোনে ৬ অক্ষরের কোড দিয়ে একসাথে জয়েন করো।'}
            </p>
            <div className="mt-2 text-xs font-medium text-[#22C55E]">
              {isEn ? 'Live real-time sync active' : 'লাইভ রিয়েলটাইম সিঙ্ক চালু'}
            </div>
          </div>
        </button>
      </div>
    </div>
  );
}
