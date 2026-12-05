// GHOST SIGNAL — WebAudio bleeps: scan tick, find chime, buy clunk, storm
// alarm, jump whoosh. No audio files; everything is synthesized. M mutes.

let audioCtx = null;
let muted = false;
let gestured = false;

// AudioContext may only start after a user gesture; until then, stay silent
// instead of tripping the browser's autoplay warning on every sound.
export function markGesture() {
  gestured = true;
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ctx() {
  if (!audioCtx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
    } catch {
      audioCtx = null;
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

function blip(freq, dur, type, gain, when = 0) {
  if (muted || !gestured) return;
  const ac = ctx();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, ac.currentTime + when);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + when + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(ac.currentTime + when);
    osc.stop(ac.currentTime + when + dur);
  } catch {
    // audio is decoration; never break the game
  }
}

export function playScanTick() {
  blip(880, 0.05, 'square', 0.03);
}

export function playFindChime() {
  blip(523, 0.18, 'sine', 0.08);
  blip(784, 0.22, 'sine', 0.08, 0.09);
  blip(1047, 0.3, 'sine', 0.07, 0.18);
}

export function playBuyClunk() {
  blip(180, 0.12, 'triangle', 0.12);
  blip(120, 0.16, 'triangle', 0.1, 0.06);
}

export function playStormAlarm() {
  blip(220, 0.25, 'sawtooth', 0.07);
  blip(196, 0.25, 'sawtooth', 0.07, 0.14);
}

export function playJumpWhoosh() {
  if (muted || !gestured) return;
  const ac = ctx();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(720, ac.currentTime + 0.5);
    g.gain.setValueAtTime(0.08, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.55);
    osc.connect(g).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + 0.55);
  } catch {
    // decoration only
  }
}
