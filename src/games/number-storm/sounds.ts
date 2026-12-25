import { NUMBER_STORM_CONFIG } from './config';

let nsAudioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!nsAudioCtx) nsAudioCtx = new Ctx();
  if (nsAudioCtx.state === 'suspended') {
    nsAudioCtx.resume().catch(() => {});
  }
  return nsAudioCtx;
}

export type NsSound =
  | 'deal'
  | 'lift'
  | 'play'
  | 'flip'
  | 'surprise'
  | 'boost'
  | 'spy'
  | 'steal'
  | 'dan'
  | 'react'
  | 'win'
  | 'tick';

export function nsVibrate(pattern: number | number[] = 15): void {
  if (!NUMBER_STORM_CONFIG.features.haptics) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // ignore unsupported devices
  }
}

export function playNsSound(sound: NsSound, muted: boolean): void {
  if (muted || !NUMBER_STORM_CONFIG.features.soundEffects) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const tone = (
    freq: number,
    dur: number,
    type: OscillatorType = 'triangle',
    peak = 0.07,
    delay = 0,
    endFreq?: number
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + delay);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + delay + dur);
    }
    gain.gain.setValueAtTime(0.0001, now + delay);
    gain.gain.linearRampToValueAtTime(peak, now + delay + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + delay);
    osc.stop(now + delay + dur + 0.02);
  };

  switch (sound) {
    case 'deal':
      tone(340, 0.045, 'triangle', 0.045, 0, 480);
      tone(390, 0.045, 'triangle', 0.04, 0.06, 520);
      break;
    case 'lift':
      tone(520, 0.05, 'sine', 0.045, 0, 620);
      break;
    case 'play':
      tone(280, 0.09, 'triangle', 0.075, 0, 140);
      break;
    case 'flip':
      tone(420, 0.09, 'sine', 0.06, 0, 740);
      break;
    case 'surprise':
      tone(360, 0.14, 'sawtooth', 0.045, 0, 520);
      tone(540, 0.2, 'triangle', 0.07, 0.1, 780);
      break;
    case 'boost':
      tone(440, 0.1, 'triangle', 0.07, 0, 880);
      break;
    case 'spy':
      tone(660, 0.1, 'sine', 0.055, 0, 500);
      tone(760, 0.12, 'sine', 0.055, 0.09, 640);
      break;
    case 'steal':
      tone(580, 0.09, 'sawtooth', 0.05, 0, 320);
      tone(740, 0.14, 'triangle', 0.07, 0.08, 920);
      break;
    case 'dan':
      tone(523, 0.1, 'triangle', 0.075, 0);
      tone(659, 0.14, 'triangle', 0.075, 0.08);
      break;
    case 'react':
      tone(700, 0.06, 'sine', 0.04, 0, 920);
      break;
    case 'tick':
      tone(860, 0.04, 'square', 0.022, 0);
      break;
    case 'win':
      tone(523, 0.12, 'triangle', 0.08, 0);
      tone(659, 0.12, 'triangle', 0.08, 0.09);
      tone(784, 0.16, 'triangle', 0.09, 0.18);
      tone(1046, 0.28, 'sine', 0.085, 0.28);
      break;
  }
}
