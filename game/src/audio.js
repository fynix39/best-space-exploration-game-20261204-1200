// audio.js — tiny synthesised sound effects through WebAudio. No audio
// files, no network: every sound is an oscillator shaped in code. All calls
// are safe before any user gesture (the context simply stays suspended).
let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol || 0.08, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(c.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

export const sfx = {
  click() { tone(660, 0.06, 'square', 0.04); },
  scanTick() { tone(1180, 0.05, 'sine', 0.05); },
  scanDone() { tone(520, 0.28, 'sine', 0.09, 1040); },
  pickup() { tone(740, 0.12, 'triangle', 0.08, 1180); },
  contract() { tone(392, 0.16, 'triangle', 0.09); setTimeout(() => tone(523, 0.2, 'triangle', 0.09), 140); setTimeout(() => tone(659, 0.3, 'triangle', 0.09), 300); },
  alarm() { tone(220, 0.18, 'sawtooth', 0.06, 180); },
  thrust() { tone(90, 0.12, 'sawtooth', 0.03, 70); },
  dock() { tone(330, 0.2, 'sine', 0.08, 660); },
};
