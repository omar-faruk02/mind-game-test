import { useState } from 'react';
import { ArrowRight, Loader2, RefreshCw, Smartphone } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import {
  createOnlineRoom,
  isAuthDisabledError,
  joinOnlineRoom,
} from '../services/onlineRoom';
import { normalizeName } from '../utils/bangla';

interface OnlineSetupScreenProps {
  initialRoomCode?: string;
  initialName?: string;
  canReconnectCode?: string | null;
  onEnteredRoom: (roomCode: string) => void;
  onSwitchOffline: () => void;
  onError: () => void;
}

export function OnlineSetupScreen({
  initialRoomCode = '',
  initialName = '',
  canReconnectCode = null,
  onEnteredRoom,
  onSwitchOffline,
  onError,
}: OnlineSetupScreenProps) {
  const { isEn } = useLanguage();
  const [name, setName] = useState(initialName);
  const [roomCode, setRoomCode] = useState(initialRoomCode.toUpperCase().slice(0, 6));
  const [busy, setBusy] = useState<'create' | 'join' | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [anonHelpVisible, setAnonHelpVisible] = useState(false);

  const mapError = (err: unknown): string => {
    if (isAuthDisabledError(err)) {
      setAnonHelpVisible(true);
      return isEn
        ? 'Firebase Anonymous Auth is not enabled yet. Follow the steps below.'
        : 'Firebase Anonymous Auth এখনো চালু করা হয়নি। নিচের ধাপ দেখে চালু করো।';
    }
    const msg = err instanceof Error ? err.message : '';
    if (msg === 'EMPTY_NAME')
      return isEn ? 'Enter your nickname first!' : 'আগে তোমার ডাকনাম লেখো!';
    if (msg === 'INVALID_CODE')
      return isEn ? 'Room code must be exactly 6 characters!' : 'রুম কোড ঠিক ৬ অক্ষরের হতে হবে!';
    if (msg === 'ROOM_NOT_FOUND')
      return isEn ? 'No room found with this code!' : 'এই কোডে কোনো রুম পাওয়া যায়নি!';
    if (msg === 'ROOM_FULL')
      return isEn ? 'This room already has 5 players!' : 'এই রুমে সর্বোচ্চ ৫ জন হয়ে গেছে!';
    if (msg === 'DUPLICATE_NAME')
      return isEn
        ? 'This name is already taken in the room — pick another!'
        : 'এই নামটা রুমে আগেই আছে — অন্য ডাকনাম দাও!';
    return isEn ? 'Connection error — please try again.' : 'কানেকশনে সমস্যা হয়েছে — আবার চেষ্টা করো।';
  };

  const handleCreate = async () => {
    const clean = normalizeName(name);
    if (!clean) {
      setErrorMsg(isEn ? 'Enter your nickname first!' : 'আগে তোমার ডাকনাম লেখো!');
      onError();
      return;
    }
    setErrorMsg('');
    setAnonHelpVisible(false);
    setBusy('create');
    try {
      const code = await createOnlineRoom(clean);
      onEnteredRoom(code);
    } catch (err) {
      setErrorMsg(mapError(err));
      onError();
    } finally {
      setBusy(null);
    }
  };

  const handleJoin = async () => {
    const clean = normalizeName(name);
    const code = roomCode.trim().toUpperCase();
    if (!clean) {
      setErrorMsg(isEn ? 'Enter your nickname first!' : 'আগে তোমার ডাকনাম লেখো!');
      onError();
      return;
    }
    if (code.length !== 6) {
      setErrorMsg(
        isEn ? 'Room code must be exactly 6 characters!' : 'রুম কোড ঠিক ৬ অক্ষরের হতে হবে!'
      );
      onError();
      return;
    }
    setErrorMsg('');
    setAnonHelpVisible(false);
    setBusy('join');
    try {
      await joinOnlineRoom(code, clean);
      onEnteredRoom(code);
    } catch (err) {
      setErrorMsg(mapError(err));
      onError();
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex-1 flex flex-col gap-5 animate-screen-in pb-4">
      <div>
        <h2 className="text-2xl font-bold text-white">
          {isEn ? 'Online Room' : 'অনলাইন রুম'}
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          {isEn
            ? 'No Google sign-in needed — just enter a name and play with a 6-character code.'
            : 'কোনো গুগল সাইন-ইন লাগবে না — শুধু নাম দাও আর ৬ অক্ষরের কোডে খেলো।'}
        </p>
      </div>

      {canReconnectCode && (
        <button
          type="button"
          onClick={() => onEnteredRoom(canReconnectCode)}
          className="w-full min-h-[52px] rounded-2xl bg-[#22C55E]/15 border border-[#22C55E]/40 text-[#22C55E] font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          <RefreshCw className="w-4 h-4" />
          <span>
            {isEn
              ? `Return to previous room ${canReconnectCode}`
              : `আগের রুম ${canReconnectCode}-এ ফিরে যাও`}
          </span>
        </button>
      )}

      <div className="flex flex-col gap-4">
        <div>
          <label htmlFor="online-name" className="block text-sm font-medium text-slate-300 mb-1.5">
            {isEn ? 'Your nickname' : 'তোমার ডাকনাম'}
          </label>
          <input
            id="online-name"
            type="text"
            value={name}
            maxLength={18}
            disabled={busy !== null}
            onChange={(e) => {
              setErrorMsg('');
              setName(e.target.value);
            }}
            placeholder={isEn ? 'e.g. Rafi' : 'যেমন: রাফি'}
            className="w-full min-h-[52px] px-4 rounded-2xl bg-[#1F2937] text-white placeholder-slate-500 text-base outline-none border border-white/[0.08] focus:border-[#8B5CF6]"
          />
        </div>

        <button
          type="button"
          disabled={busy !== null}
          onClick={handleCreate}
          className="w-full min-h-[54px] rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-60 text-white font-semibold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition"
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
          <span className="text-xs text-slate-500">{isEn ? 'OR' : 'অথবা'}</span>
          <div className="flex-1 h-px bg-white/[0.08]" />
        </div>

        <div>
          <label htmlFor="room-code" className="block text-sm font-medium text-slate-300 mb-1.5">
            {isEn ? '6-character room code' : '৬ অক্ষরের রুম কোড'}
          </label>
          <input
            id="room-code"
            type="text"
            value={roomCode}
            maxLength={6}
            disabled={busy !== null}
            onChange={(e) => {
              setErrorMsg('');
              setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
            }}
            placeholder="ABC123"
            className="w-full min-h-[52px] px-4 rounded-2xl bg-[#1F2937] text-white placeholder-slate-500 text-lg font-bold tracking-[0.22em] text-center uppercase outline-none border border-white/[0.08] focus:border-[#8B5CF6]"
          />
        </div>

        <button
          type="button"
          disabled={busy !== null}
          onClick={handleJoin}
          className="w-full min-h-[52px] rounded-2xl bg-[#1F2937] hover:bg-[#273244] disabled:opacity-60 text-white font-semibold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition border border-white/[0.08]"
        >
          {busy === 'join' ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            <span>{isEn ? 'Join Room' : 'রুমে জয়েন করো'}</span>
          )}
        </button>

        {errorMsg && (
          <div className="rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/40 px-4 py-3 text-sm font-medium text-[#FCA5A5] animate-shake">
            {errorMsg}
          </div>
        )}

        {anonHelpVisible && (
          <div className="rounded-xl bg-[#F59E0B]/10 border border-[#F59E0B]/30 px-4 py-3 text-xs text-[#FCD34D] leading-relaxed">
            {isEn ? (
              <>
                Firebase Console → Authentication → Sign-in method → select{' '}
                <strong>Anonymous</strong>, toggle <strong>Enable</strong>, and hit Save.
              </>
            ) : (
              <>
                Firebase Console → Authentication → Sign-in method → <strong>Anonymous</strong>{' '}
                সিলেক্ট করে <strong>Enable</strong> করে Save দাও।
              </>
            )}
          </div>
        )}
      </div>

      <div className="mt-auto pt-2">
        <button
          type="button"
          onClick={onSwitchOffline}
          className="w-full min-h-[48px] rounded-2xl text-slate-300 hover:text-white font-medium text-sm flex items-center justify-center gap-2 transition"
        >
          <Smartphone className="w-4 h-4 text-[#8B5CF6]" />
          <span>{isEn ? 'Play Offline Pass & Play' : 'অফলাইনে পাস অ্যান্ড প্লে খেলো'}</span>
        </button>
      </div>
    </div>
  );
}
