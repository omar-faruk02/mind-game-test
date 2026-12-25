const MUTE_KEY = 'mindtrap_duel_muted';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function getSavedMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveMuted(muted: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

export type SoundEffect = 'tap' | 'reveal' | 'lock' | 'tick' | 'correct' | 'wrong' | 'win' | 'error';

export function vibrate(pattern: number | number[] = 18): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // ignore unsupported browsers
  }
}

export function playSound(effect: SoundEffect, muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const playTone = (
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.08,
    offset = 0,
    endFreq?: number
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + offset);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + offset + duration);
    }
    gain.gain.setValueAtTime(0.0001, now + offset);
    gain.gain.linearRampToValueAtTime(gainPeak, now + offset + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + duration + 0.02);
  };

  switch (effect) {
    case 'tap':
      playTone(480, 0.06, 'triangle', 0.05, 0, 560);
      break;
    case 'reveal':
      playTone(300, 0.14, 'sine', 0.07, 0, 540);
      break;
    case 'lock':
      playTone(520, 0.08, 'triangle', 0.07, 0);
      playTone(680, 0.11, 'triangle', 0.07, 0.07);
      break;
    case 'tick':
      playTone(880, 0.045, 'square', 0.025, 0);
      break;
    case 'correct':
      playTone(523, 0.12, 'triangle', 0.08, 0);
      playTone(659, 0.16, 'triangle', 0.08, 0.08);
      break;
    case 'wrong':
      playTone(250, 0.14, 'sawtooth', 0.045, 0, 175);
      break;
    case 'error':
      playTone(190, 0.12, 'square', 0.04, 0, 150);
      break;
    case 'win':
      playTone(523, 0.12, 'triangle', 0.08, 0);
      playTone(659, 0.12, 'triangle', 0.08, 0.09);
      playTone(784, 0.18, 'triangle', 0.09, 0.18);
      playTone(1046, 0.28, 'sine', 0.08, 0.3);
      break;
  }
}
