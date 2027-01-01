import { useState } from 'react';
import { Check, Copy, Crown, Link2, LogOut, Play } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import type { OnlinePlayerDoc } from '../services/onlineRoom';

interface LobbyScreenProps {
  roomCode: string;
  players: OnlinePlayerDoc[];
  hostUid: string;
  myUid: string;
  onStartGame: () => void;
  onLeave: () => void;
}

export function LobbyScreen({
  roomCode,
  players,
  hostUid,
  myUid,
  onStartGame,
  onLeave,
}: LobbyScreenProps) {
  const { isEn, fmtNum } = useLanguage();
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);
  const isHost = hostUid === myUid;
  const canStart = isHost && players.length >= 2;
  const shareUrl = `${window.location.origin}?room=${roomCode}`;

  const copyText = async (text: string, type: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      window.setTimeout(() => setCopiedType(null), 1800);
    } catch {
      setCopiedType(null);
    }
  };

  return (
    <div className="flex-1 flex flex-col gap-5 animate-screen-in pb-4">
      <div className="bg-[#1F2937] rounded-2xl p-5 text-center border border-white/[0.06]">
        <div className="text-xs font-medium text-slate-400">
          {isEn ? 'Room Code' : 'রুম কোড'}
        </div>
        <div className="mt-1 text-4xl font-bold tracking-[0.2em] text-white tabular-nums">
          {roomCode}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => copyText(roomCode, 'code')}
            className="min-h-[48px] rounded-xl bg-[#111827] hover:bg-[#161f33] text-slate-200 text-sm font-medium flex items-center justify-center gap-2 active:scale-[0.98] transition"
          >
            {copiedType === 'code' ? (
              <Check className="w-4 h-4 text-[#22C55E]" />
            ) : (
              <Copy className="w-4 h-4 text-[#8B5CF6]" />
            )}
            <span>
              {copiedType === 'code'
                ? isEn
                  ? 'Copied!'
                  : 'কপি হয়েছে'
                : isEn
                  ? 'Copy Code'
                  : 'কোড কপি'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => copyText(shareUrl, 'link')}
            className="min-h-[48px] rounded-xl bg-[#111827] hover:bg-[#161f33] text-slate-200 text-sm font-medium flex items-center justify-center gap-2 active:scale-[0.98] transition"
          >
            {copiedType === 'link' ? (
              <Check className="w-4 h-4 text-[#22C55E]" />
            ) : (
              <Link2 className="w-4 h-4 text-[#8B5CF6]" />
            )}
            <span>
              {copiedType === 'link'
                ? isEn
                  ? 'Link Copied'
                  : 'লিংক কপি'
                : isEn
                  ? 'Share Link'
                  : 'শেয়ার লিংক'}
            </span>
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs text-slate-400 px-1">
          <span>{isEn ? 'Players in room' : 'রুমে আছে'}</span>
          <span className="tabular-nums">
            {fmtNum(players.length)}/{fmtNum(5)} {isEn ? 'players' : 'জন'}
          </span>
        </div>
        <div className="bg-[#1F2937] rounded-2xl divide-y divide-white/[0.06] px-4">
          {players.map((p) => (
            <div key={p.uid} className="py-3.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-base font-semibold text-white truncate">{p.name}</span>
                {p.uid === myUid && (
                  <span className="text-xs text-[#8B5CF6] font-medium shrink-0">
                    {isEn ? '(You)' : '(তুমি)'}
                  </span>
                )}
                {p.uid === hostUid && <Crown className="w-4 h-4 text-[#F59E0B] shrink-0" />}
              </div>
              <span className="text-xs font-medium text-[#22C55E] shrink-0">
                {p.uid === hostUid
                  ? isEn
                    ? 'Host'
                    : 'হোস্ট'
                  : isEn
                    ? 'Ready'
                    : 'রেডি'}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-auto pt-2 flex flex-col gap-2.5">
        {isHost ? (
          <button
            type="button"
            disabled={!canStart}
            onClick={onStartGame}
            className={`w-full min-h-[54px] rounded-2xl font-semibold text-base flex items-center justify-center gap-2 transition ${
              canStart
                ? 'bg-[#8B5CF6] hover:bg-[#7C3AED] text-white active:scale-[0.98]'
                : 'bg-[#1F2937] text-slate-500 cursor-not-allowed'
            }`}
          >
            <Play className="w-5 h-5 fill-current" />
            <span>
              {canStart
                ? isEn
                  ? 'Start Game'
                  : 'খেলা শুরু করো'
                : isEn
                  ? 'Wait for at least 2 players'
                  : 'কমপক্ষে ২ জন বন্ধু জয়েন করুক'}
            </span>
          </button>
        ) : (
          <div className="w-full min-h-[54px] rounded-2xl bg-[#1F2937] text-slate-300 font-medium text-sm flex items-center justify-center px-4 text-center">
            {isEn ? 'Waiting for host to start...' : 'হোস্ট খেলা শুরু করার অপেক্ষায়...'}
          </div>
        )}

        <button
          type="button"
          onClick={onLeave}
          className="w-full min-h-[48px] rounded-2xl text-slate-400 hover:text-[#EF4444] font-medium text-sm flex items-center justify-center gap-2 transition"
        >
          <LogOut className="w-4 h-4" />
          <span>{isEn ? 'Leave Room' : 'রুম ছেড়ে যাও'}</span>
        </button>
      </div>
    </div>
  );
}
