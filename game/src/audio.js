// Synthesized bell audio: every sound is a struck bell (a few inharmonic
// partials with a long decay), pitched on a pentatonic ladder so a turn of
// cards tolls like a small carillon. No audio files, no network.

let ctx = null;
let muted = false;
let rung = 0;
const LADDER = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3, 659.3];

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function bellTone(freq, { gain = 0.16, decay = 1.6, delay = 0 } = {}) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const partials = [[1, 1], [2.02, 0.55], [2.74, 0.32], [3.76, 0.18], [5.4, 0.07]];
  const master = ac.createGain();
  master.gain.setValueAtTime(gain, t0);
  master.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
  master.connect(ac.destination);
  for (const [ratio, amp] of partials) {
    const osc = ac.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq * ratio;
    const g = ac.createGain();
    g.gain.value = amp;
    osc.connect(g).connect(master);
    osc.start(t0);
    osc.stop(t0 + decay);
  }
}

export function playCardSound() {
  bellTone(LADDER[rung % LADDER.length], { gain: 0.15, decay: 1.4 });
  rung++;
}

export function tollSound() {
  // The echo: same ladder, softer and an octave of shimmer above.
  bellTone(LADDER[rung % LADDER.length] * 2, { gain: 0.07, decay: 2.0 });
  rung++;
}

export function hurtSound() {
  bellTone(98, { gain: 0.22, decay: 0.7 });
  bellTone(73.4, { gain: 0.16, decay: 0.9, delay: 0.03 });
}

export function blockSound() {
  bellTone(196, { gain: 0.1, decay: 0.5 });
}

export function victoryChime() {
  [261.6, 329.6, 392.0, 523.3, 659.3].forEach((f, i) =>
    bellTone(f, { gain: 0.15, decay: 2.4, delay: i * 0.16 }));
}

export function defeatToll() {
  [196.0, 174.6, 146.8, 98.0].forEach((f, i) =>
    bellTone(f, { gain: 0.18, decay: 2.6, delay: i * 0.42 }));
}

export function resetRung() {
  rung = 0;
}
