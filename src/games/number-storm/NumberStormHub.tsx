import { useState } from 'react';
import { ArrowRight, HelpCircle, Loader2, Smartphone, Wifi } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { OfflineSetupScreen } from '../../screens/OfflineSetupScreen';
import { isAuthDisabledError } from '../../services/onlineRoom';
import { normalizeName } from '../../utils/bangla';
import { NumberStormOffline } from './offline/NumberStormOffline';
import { NumberStormOnline } from './online/NumberStormOnline';
import { createNumberStormRoom, joinNumberStormRoom } from './service';

type HubScreen = 'mode' | 'rules' | 'offline-setup' | 'offline-play' | 'online-setup' | 'online-play';

interface NumberStormHubProps {
  muted: boolean;
  initialRoomCode?: string;
  initialOnlineName?: string;
  onExitToAppHome: () => void;
}

export function NumberStormHub({
  muted,
  initialRoomCode = '',
  initialOnlineName = '',
  onExitToAppHome,
}: NumberStormHubProps) {
  const { isEn } = useLanguage();
  const [sub, setSub] = useState<HubScreen>(initialRoomCode ? 'online-play' : 'mode');
  const [offlineNames, setOfflineNames] = useState<string[]>([]);
  const [roomCode, setRoomCode] = useState(initialRoomCode);

  // Online setup form state
  const [onlineName, setOnlineName] = useState(initialOnlineName);
  const [joinCode, setJoinCode] = useState('');
  const [busy, setBusy] = useState<'create' | 'join' | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleCreate = async () => {
    const clean = normalizeName(onlineName);
    if (!clean) {
      setErrorMsg(isEn ? 'Enter your nickname first!' : 'আগে তোমার ডাকনাম লেখো!');
      return;
    }
    setBusy('create');
    setErrorMsg('');
    try {
      const code = await createNumberStormRoom(clean);
      setRoomCode(code);
      setSub('online-play');
    } catch (err) {
      setErrorMsg(
        isAuthDisabledError(err)
          ? isEn
            ? 'Enable Firebase Anonymous Auth first.'
            : 'Firebase Anonymous Auth চালু করো আগে।'
          : isEn
            ? 'Could not create room — please try again.'
            : 'রুম বানাতে সমস্যা হয়েছে — আবার চেষ্টা করো।'
      );
    } finally {
      setBusy(null);
    }
  };

  const handleJoin = async () => {
    const clean = normalizeName(onlineName);
    const code = joinCode.trim().toUpperCase();
    if (!clean) {
      setErrorMsg(isEn ? 'Enter your nickname first!' : 'আগে তোমার ডাকনাম লেখো!');
      return;
    }
    if (code.length !== 6) {
      setErrorMsg(
        isEn ? 'Room code must be exactly 6 characters!' : 'রুম কোড ঠিক ৬ অক্ষরের হতে হবে!'
      );
      return;
    }
    setBusy('join');
    setErrorMsg('');
    try {
      await joinNumberStormRoom(code, clean);
      setRoomCode(code);
      setSub('online-play');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'ROOM_NOT_FOUND') {
        setErrorMsg(isEn ? 'No room found with this code!' : 'এই কোডে কোনো রুম পাওয়া যায়নি!');
      } else if (msg === 'ROOM_FULL') {
        setErrorMsg(isEn ? 'This room already has 5 players!' : 'এই রুমে ৫ জন হয়ে গেছে!');
      } else if (msg === 'DUPLICATE_NAME') {
        setErrorMsg(isEn ? 'That name is already taken in this room!' : 'এই নামটা রুমে আগেই আছে!');
      } else {
        setErrorMsg(
          isEn
            ? 'Could not join room — please try again.'
            : 'জয়েন করতে সমস্যা হয়েছে — আবার চেষ্টা করো।'
        );
      }
    } finally {
      setBusy(null);
    }
  };

  if (sub === 'offline-play') {
    return (
      <NumberStormOffline
        playerNames={offlineNames}
        muted={muted}
        onExitHome={onExitToAppHome}
      />
    );
  }

  if (sub === 'online-play' && roomCode) {
    return (
      <NumberStormOnline
        roomCode={roomCode}
        muted={muted}
        onExitHome={() => {
          setRoomCode('');
          onExitToAppHome();
        }}
      />
    );
  }

  if (sub === 'offline-setup') {
    return (
      <OfflineSetupScreen
        initialNames={offlineNames}
        startLabel={isEn ? 'Start Number Storm' : 'নাম্বার ঝড় শুরু করো'}
        onStartGame={(names) => {
          setOfflineNames(names);
          setSub('offline-play');
        }}
        onError={() => {}}
      />
    );
  }

  if (sub === 'rules') {
    return (
      <div className="flex-1 flex flex-col gap-4 animate-screen-in pb-4">
        <h2 className="text-2xl font-bold text-white">
          {isEn ? 'Number Storm — Rules' : 'নাম্বার ঝড় — নিয়ম'}
        </h2>
        <div className="bg-[#1F2937] rounded-2xl p-4 space-y-2.5 text-sm text-slate-200 leading-relaxed">
          {isEn ? (
            <>
              <p>• 2–5 players, 10 cards each (numbered 1 to players × 10).</p>
              <p>
                • Start by passing 2 cards to the next player, picking 2 powers out of 3, and
                predicting how many tricks you will win (exact match earns +2 tricks at the end!).
              </p>
              <p>• Each round, secretly drop 1 card — highest number wins 1 trick.</p>
              <p>
                • <strong>3 Surprise Rounds:</strong> Reverse Storm (lowest wins), Double Tricks
                (×2), and Blind Round (cards face down).
              </p>
              <p>
                • <strong>Powers (once each):</strong> Spy (peek 1 rival card), Boost (+10, or −10
                in Reverse), Steal (if 2nd, steal winner&apos;s tricks; in 2P gap ≤ 5).
              </p>
              <p>
                • <strong>No time limit:</strong> the next step starts as soon as everyone locks in!
              </p>
            </>
          ) : (
            <>
              <p>• ২–৫ জন, প্রতিজনের হাতে ১০টা কার্ড (মোট ১ থেকে প্লেয়ার×১০)।</p>
              <p>• শুরুতে ২টা কার্ড পরের প্লেয়ারকে পাস, ৩টা থেকে ২টা পাওয়ার বাছাই, আর কত দান জিতবে তার প্রেডিকশন (সঠিক হলে শেষে +২ দান!)।</p>
              <p>• প্রতি রাউন্ডে গোপনে ১টা কার্ড ফেলো — বড় নাম্বার জিতবে ১ দান।</p>
              <p>• <strong>৩টা সারপ্রাইজ রাউন্ড:</strong> উল্টো ঝড় (ছোট জিতবে), ডাবল দান (×২), অন্ধ রাউন্ড (কার্ড উল্টো)।</p>
              <p>• <strong>পাওয়ার (প্রতিটা ১বার):</strong> গুপ্তচর (অন্যের ১টা কার্ড দেখো), বুস্ট (+১০, উল্টো ঝড়ে −১০), চুরি (২য় হলে বিজয়ীর দান চুরি; ২ জনে পার্থক্য ≤ ৫)।</p>
              <p>• <strong>কোনো টাইম লিমিট নেই:</strong> সবাই নিজের কার্ড/পছন্দ লক করলেই পরের ধাপে যাবে!</p>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={() => setSub('mode')}
          className="mt-auto w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] text-white font-semibold"
        >
          {isEn ? "Got it — Let's play!" : 'বুঝেছি — খেলতে যাই!'}
        </button>
      </div>
    );
  }

  if (sub === 'online-setup') {
    return (
      <div className="flex-1 flex flex-col gap-4 animate-screen-in pb-4">
        <div>
          <h2 className="text-2xl font-bold text-white">
            {isEn ? 'Number Storm — Online' : 'নাম্বার ঝড় — অনলাইন'}
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            {isEn
              ? 'Just enter your nickname — play with friends using a 6-character code.'
              : 'শুধু ডাকনাম লেখো — ৬ অক্ষরের কোডেই বন্ধুদের সাথে খেলো।'}
          </p>
        </div>
        <input
          type="text"
          value={onlineName}
          maxLength={18}
          onChange={(e) => {
            setErrorMsg('');
            setOnlineName(e.target.value);
          }}
          placeholder={isEn ? 'Your nickname' : 'তোমার ডাকনাম'}
          className="w-full min-h-[52px] px-4 rounded-2xl bg-[#1F2937] text-white border border-white/[0.08] focus:border-[#8B5CF6] outline-none"
        />
        <button
          type="button"
          disabled={busy !== null}
          onClick={handleCreate}
          className="w-full min-h-[54px] rounded-2xl bg-[#F59E0B] hover:bg-[#D97706] text-[#111827] font-bold flex items-center justify-center gap-2"
        >
          {busy === 'create' ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <>
              <span>{isEn ? 'Create New Room' : 'নতুন রুম বানাও'}</span>
              <ArrowRight className="w-5 h-5" />
            </>
          )}
        </button>
        <div className="flex items-center gap-3 py-1">
          <div className="flex-1 h-px bg-white/[0.08]" />
          <span className="text-xs text-slate-500">{isEn ? 'or' : 'অথবা'}</span>
          <div className="flex-1 h-px bg-white/[0.08]" />
        </div>
        <input
          type="text"
          value={joinCode}
          maxLength={6}
          onChange={(e) => {
            setErrorMsg('');
            setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
          }}
          placeholder={isEn ? '6-character code (ABC123)' : '৬ অক্ষরের কোড (ABC123)'}
          className="w-full min-h-[52px] px-4 rounded-2xl bg-[#1F2937] text-white text-center font-bold tracking-[0.2em] uppercase border border-white/[0.08] focus:border-[#8B5CF6] outline-none"
        />
        <button
          type="button"
          disabled={busy !== null}
          onClick={handleJoin}
          className="w-full min-h-[52px] rounded-2xl bg-[#1F2937] border border-white/[0.08] text-white font-semibold flex items-center justify-center gap-2"
        >
          {busy === 'join' ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <span>{isEn ? 'Join Room' : 'রুমে জয়েন করো'}</span>
          )}
        </button>
        {errorMsg && (
          <div className="rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/40 px-4 py-3 text-sm text-[#FCA5A5]">
            {errorMsg}
          </div>
        )}
        <button
          type="button"
          onClick={() => setSub('mode')}
          className="mt-auto w-full min-h-[48px] text-slate-400 hover:text-white text-sm"
        >
          {isEn ? 'Go Back' : 'ফিরে যাও'}
        </button>
      </div>
    );
  }

  // --- MODE SELECT ---
  return (
    <div className="flex-1 flex flex-col gap-4 animate-screen-in pb-4">
      <div className="pt-1">
        <h2 className="text-3xl font-extrabold text-white">
          {isEn ? 'Number Storm' : 'নাম্বার ঝড়'}
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          {isEn
            ? '2–5 friends · 10 cards · 10 rounds · 3 surprises!'
            : '২–৫ বন্ধু · ১০ কার্ড · ১০ রাউন্ড · ৩ সারপ্রাইজ!'}
        </p>
      </div>

      <button
        type="button"
        onClick={() => setSub('offline-setup')}
        className="w-full text-left rounded-2xl p-5 bg-[#1F2937] hover:bg-[#273244] border border-white/[0.08] flex items-start gap-4 active:scale-[0.98] transition"
      >
        <div className="w-12 h-12 rounded-2xl bg-[#F59E0B]/15 text-[#F59E0B] flex items-center justify-center shrink-0">
          <Smartphone className="w-6 h-6" />
        </div>
        <div>
          <div className="text-lg font-bold text-white">
            {isEn ? 'Offline (Pass & Play)' : 'অফলাইন (Pass & Play)'}
          </div>
          <p className="text-xs text-slate-300 mt-1">
            {isEn
              ? 'Play on one phone — Hold-to-Reveal before every turn.'
              : 'একটা ফোনেই খেলো — প্রতি পালার আগে Hold-to-Reveal।'}
          </p>
        </div>
      </button>

      <button
        type="button"
        onClick={() => setSub('online-setup')}
        className="w-full text-left rounded-2xl p-5 bg-[#1F2937] hover:bg-[#273244] border border-white/[0.08] flex items-start gap-4 active:scale-[0.98] transition"
      >
        <div className="w-12 h-12 rounded-2xl bg-[#8B5CF6]/15 text-[#8B5CF6] flex items-center justify-center shrink-0">
          <Wifi className="w-6 h-6" />
        </div>
        <div>
          <div className="text-lg font-bold text-white">
            {isEn ? 'Online Room' : 'অনলাইন রুম'}
          </div>
          <p className="text-xs text-slate-300 mt-1">
            {isEn
              ? 'Play on your own phones — only you see your hand, with live reactions!'
              : 'নিজ নিজ ফোনে খেলো — শুধু নিজের হাত দেখা যাবে, রিয়্যাকশনসহ!'}
          </p>
        </div>
      </button>

      <button
        type="button"
        onClick={() => setSub('rules')}
        className="w-full min-h-[48px] rounded-2xl bg-[#1F2937]/70 text-slate-200 text-sm font-medium flex items-center justify-center gap-2"
      >
        <HelpCircle className="w-4 h-4 text-[#F59E0B]" />
        <span>{isEn ? 'View Game Rules' : 'খেলার নিয়ম দেখো'}</span>
      </button>

      <button
        type="button"
        onClick={onExitToAppHome}
        className="mt-auto w-full min-h-[48px] text-slate-400 hover:text-white text-sm"
      >
        {isEn ? 'Back to Home' : 'হোমে ফিরে যাও'}
      </button>
    </div>
  );
}
