// Tiny WebAudio blips: scan hum, find chime, storm rumble, UI tick.
// No audio files; everything is synthesised and kept very small.

let ctx = null;

function audioContext() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freqA, freqB, seconds, type, gainPeak, when = 0) {
  const ac = audioContext();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqA, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqB), t0 + seconds);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

export const sfx = {
  tick() {
    tone(660, 660, 0.06, 'square', 0.03);
  },
  scanHum(progress) {
    tone(90 + progress * 160, 90 + progress * 170, 0.18, 'sawtooth', 0.025);
  },
  findChime() {
    tone(523, 523, 0.16, 'sine', 0.08);
    tone(784, 784, 0.22, 'sine', 0.08, 0.1);
    tone(1046, 1046, 0.3, 'sine', 0.06, 0.2);
  },
  buy() {
    tone(392, 392, 0.1, 'triangle', 0.07);
    tone(587, 587, 0.16, 'triangle', 0.07, 0.08);
  },
  denied() {
    tone(160, 110, 0.18, 'square', 0.05);
  },
  stormRumble() {
    tone(55, 38, 0.5, 'sawtooth', 0.06);
  },
  jump() {
    tone(180, 720, 0.45, 'sine', 0.06);
  },
  alarm() {
    tone(880, 880, 0.12, 'square', 0.05);
    tone(880, 880, 0.12, 'square', 0.05, 0.18);
  },
};
