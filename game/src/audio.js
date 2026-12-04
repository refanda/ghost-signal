// GHOST SIGNAL — tiny synth SFX. No audio files: every sound is an
// oscillator + gain envelope built in code. Created lazily on the first
// user gesture, so browsers never block it.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function blip(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  try {
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    // Audio is decoration; a failure never breaks the game.
  }
}

export const sfx = {
  click() { blip(660, 0.07, 'square', 0.05); },
  jump() { blip(220, 0.5, 'sawtooth', 0.06, 880); },
  land() { blip(180, 0.25, 'triangle', 0.08, 90); },
  scanTick() { blip(980, 0.06, 'sine', 0.045); },
  scanDone() {
    blip(523, 0.12, 'sine', 0.08);
    setTimeout(() => blip(784, 0.18, 'sine', 0.08), 110);
    setTimeout(() => blip(1046, 0.26, 'sine', 0.07), 230);
  },
  crystal() { blip(1180, 0.09, 'sine', 0.05, 1560); },
  hit() { blip(140, 0.22, 'sawtooth', 0.09, 60); },
  buy() { blip(392, 0.1, 'triangle', 0.08); setTimeout(() => blip(587, 0.16, 'triangle', 0.08), 90); },
  feat() {
    blip(659, 0.12, 'sine', 0.07);
    setTimeout(() => blip(880, 0.2, 'sine', 0.07), 120);
  },
  door() {
    blip(110, 1.1, 'sine', 0.09, 440);
    setTimeout(() => blip(165, 1.0, 'sine', 0.06, 660), 200);
  },
};
