import { useState } from 'react';
import { Plus, Trash2, Users } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { isDuplicateName, normalizeName } from '../utils/bangla';

interface OfflineSetupScreenProps {
  initialNames: string[];
  onStartGame: (names: string[]) => void;
  onError: () => void;
  startLabel?: string;
}

const MAX_PLAYERS = 5;
const MIN_PLAYERS = 2;

export function OfflineSetupScreen({
  initialNames,
  onStartGame,
  onError,
  startLabel,
}: OfflineSetupScreenProps) {
  const { isEn, fmtNum } = useLanguage();
  const [names, setNames] = useState<string[]>(() => {
    if (initialNames.length >= MIN_PLAYERS) return initialNames.slice(0, MAX_PLAYERS);
    return ['', ''];
  });
  const [errorMsg, setErrorMsg] = useState('');

  const updateName = (index: number, value: string) => {
    setErrorMsg('');
    setNames((prev) => prev.map((n, i) => (i === index ? value : n)));
  };

  const addPlayer = () => {
    if (names.length >= MAX_PLAYERS) return;
    setErrorMsg('');
    setNames((prev) => [...prev, '']);
  };

  const removePlayer = (index: number) => {
    if (names.length <= MIN_PLAYERS) return;
    setErrorMsg('');
    setNames((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = names.map(normalizeName);

    if (cleaned.some((n) => !n)) {
      setErrorMsg(isEn ? 'Please enter a name for every player!' : 'সবার নাম লিখতে হবে!');
      onError();
      return;
    }

    const seen = new Set<string>();
    for (const n of cleaned) {
      const key = n.toLowerCase();
      if (seen.has(key)) {
        setErrorMsg(
          isEn
            ? `"${n}" is used twice — please use unique nicknames!`
            : `"${n}" নামটা দুইবার দেওয়া হয়েছে — আলাদা ডাকনাম দাও!`
        );
        onError();
        return;
      }
      seen.add(key);
    }

    onStartGame(cleaned);
  };

  return (
    <form onSubmit={handleSubmit} className="flex-1 flex flex-col gap-5 animate-screen-in pb-4">
      <div>
        <h2 className="text-2xl font-bold text-white">
          {isEn ? 'Enter Player Names' : 'প্লেয়ারদের নাম দাও'}
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          {isEn ? 'Minimum 2, maximum 5 friends.' : 'সর্বনিম্ন ২ জন, সর্বোচ্চ ৫ জন বন্ধু।'}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {names.map((name, idx) => {
          const duplicate = isDuplicateName(names, name, idx);
          return (
            <div key={idx} className="flex items-center gap-2">
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={name}
                  maxLength={18}
                  onChange={(e) => updateName(idx, e.target.value)}
                  placeholder={
                    isEn ? `Player ${idx + 1} name` : `প্লেয়ার ${fmtNum(idx + 1)}-এর নাম`
                  }
                  aria-label={
                    isEn ? `Player ${idx + 1} name` : `প্লেয়ার ${idx + 1} এর নাম`
                  }
                  className={`w-full min-h-[52px] px-4 rounded-2xl bg-[#1F2937] text-white placeholder-slate-500 text-base outline-none border transition ${
                    duplicate
                      ? 'border-[#EF4444]'
                      : 'border-white/[0.08] focus:border-[#8B5CF6]'
                  }`}
                />
              </div>

              {names.length > MIN_PLAYERS && (
                <button
                  type="button"
                  onClick={() => removePlayer(idx)}
                  aria-label={isEn ? `Remove player ${idx + 1}` : `প্লেয়ার ${idx + 1} সরাও`}
                  className="min-h-[52px] min-w-[52px] rounded-2xl bg-[#1F2937] text-slate-400 hover:text-[#EF4444] flex items-center justify-center active:scale-95 transition shrink-0"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              )}
            </div>
          );
        })}

        {names.length < MAX_PLAYERS && (
          <button
            type="button"
            onClick={addPlayer}
            className="w-full min-h-[48px] rounded-2xl border border-dashed border-slate-600 text-slate-300 hover:text-white hover:border-[#8B5CF6] font-medium text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition"
          >
            <Plus className="w-4 h-4" />
            <span>
              {isEn
                ? `Add another player (${names.length}/${MAX_PLAYERS})`
                : `আরও একজন যোগ করো (${fmtNum(names.length)}/${fmtNum(MAX_PLAYERS)})`}
            </span>
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/40 px-4 py-3 text-sm font-medium text-[#FCA5A5] animate-shake">
          {errorMsg}
        </div>
      )}

      <div className="mt-auto pt-3 flex flex-col gap-3">
        <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
          <Users className="w-4 h-4" />
          <span>
            {isEn
              ? `${names.length} friends playing`
              : `${fmtNum(names.length)} জন বন্ধু খেলছে`}
          </span>
        </div>
        <button
          type="submit"
          className="w-full min-h-[56px] rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-semibold text-lg active:scale-[0.98] transition shadow-[0_8px_24px_rgba(139,92,246,0.28)]"
        >
          {startLabel ?? (isEn ? 'Start Level 1' : 'লেভেল ১ শুরু করো')}
        </button>
      </div>
    </form>
  );
}
