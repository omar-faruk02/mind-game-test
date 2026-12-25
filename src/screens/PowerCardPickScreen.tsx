import { useState } from 'react';
import { ArrowLeftRight, ArrowRight, Shield } from 'lucide-react';
import type { PowerCard } from '../types/game';
import { toBnNum } from '../utils/bangla';

interface PowerCardPickScreenProps {
  playerName: string;
  currentIndex: number;
  totalPlayers: number;
  onPick: (card: 'shield' | 'reverse') => void;
}

export function PowerCardPickScreen({
  playerName,
  currentIndex,
  totalPlayers,
  onPick,
}: PowerCardPickScreenProps) {
  const [ready, setReady] = useState(false);
  const [selected, setSelected] = useState<PowerCard>('none');

  if (!ready) {
    return (
      <div className="flex-1 flex flex-col justify-between py-6 animate-screen-in">
        <div className="my-auto text-center flex flex-col items-center gap-3">
          <div className="text-xs font-medium text-[#8B5CF6] tabular-nums">
            পাওয়ার কার্ড বাছাই · {toBnNum(currentIndex + 1)}/{toBnNum(totalPlayers)} জন
          </div>
          <h2 className="text-3xl font-bold text-white leading-snug">
            ফোনটা <span className="text-[#8B5CF6]">{playerName}</span>-কে দাও
          </h2>
          <p className="text-sm text-slate-400 max-w-[290px] leading-relaxed">
            লেভেল ৪ আর ৫-এ একবার ব্যবহার করার মতো গোপন পাওয়ার কার্ড বেছে নাও!
          </p>
        </div>

        <button
          type="button"
          onClick={() => setReady(true)}
          className="w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-semibold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          <span>আমি {playerName}, কার্ড বাছবো</span>
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col gap-5 animate-screen-in pb-4">
      <div>
        <div className="text-xs font-medium text-[#8B5CF6]">{playerName}-এর গোপন কার্ড</div>
        <h2 className="mt-1 text-2xl font-bold text-white">একটা পাওয়ার কার্ড বাছো</h2>
        <p className="mt-1 text-sm text-slate-400">
          L4 বা L5-এ যেকোনো ১বার, রিভিলের আগে ব্যবহার করা যাবে।
        </p>
      </div>

      <div className="flex flex-col gap-3.5 mt-1">
        <button
          type="button"
          onClick={() => setSelected('shield')}
          className={`w-full text-left rounded-2xl p-5 border flex items-start gap-4 transition active:scale-[0.985] ${
            selected === 'shield'
              ? 'bg-[#22C55E]/15 border-[#22C55E]'
              : 'bg-[#1F2937] border-white/[0.08] hover:bg-[#273244]'
          }`}
        >
          <div className="w-12 h-12 rounded-2xl bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center shrink-0">
            <Shield className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-lg font-bold text-white">শিল্ড</div>
            <p className="mt-1 text-sm text-slate-300 leading-relaxed">
              ভুল হলেও কোনো পয়েন্ট কাটবে না এবং স্ট্রিক অক্ষত থাকবে!
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSelected('reverse')}
          className={`w-full text-left rounded-2xl p-5 border flex items-start gap-4 transition active:scale-[0.985] ${
            selected === 'reverse'
              ? 'bg-[#F59E0B]/15 border-[#F59E0B]'
              : 'bg-[#1F2937] border-white/[0.08] hover:bg-[#273244]'
          }`}
        >
          <div className="w-12 h-12 rounded-2xl bg-[#F59E0B]/15 text-[#F59E0B] flex items-center justify-center shrink-0">
            <ArrowLeftRight className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-lg font-bold text-white">রিভার্স</div>
            <p className="mt-1 text-sm text-slate-300 leading-relaxed">
              তোমার নিজের ভোটের ফল উল্টে দেয় — ভুলটা সঠিক হবে, সঠিকটা ভুল!
            </p>
          </div>
        </button>
      </div>

      <div className="mt-auto pt-2">
        <button
          type="button"
          disabled={selected === 'none'}
          onClick={() => {
            if (selected === 'shield' || selected === 'reverse') onPick(selected);
          }}
          className={`w-full min-h-[54px] rounded-2xl font-semibold text-base transition ${
            selected !== 'none'
              ? 'bg-[#8B5CF6] hover:bg-[#7C3AED] text-white active:scale-[0.98]'
              : 'bg-[#1F2937] text-slate-500 cursor-not-allowed'
          }`}
        >
          {selected === 'shield'
            ? 'শিল্ড লক করো'
            : selected === 'reverse'
              ? 'রিভার্স লক করো'
              : 'একটা কার্ড বেছে নাও'}
        </button>
      </div>
    </div>
  );
}
