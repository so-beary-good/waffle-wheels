// Sound effects synthesized with WebAudio — no audio files needed.
// The context is created on first user input to satisfy autoplay policies.

let ctx = null;

export function initAudio() {
  if (!ctx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    ctx = new AudioContext();
  }
  if (ctx.state === 'suspended') ctx.resume();
}

function tone(freq, delay, duration, type = 'sine', volume = 0.25) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration);
}

// Bright two-note ding for laps, levels and green arches.
export function playDing() {
  tone(880, 0, 0.15);
  tone(1320, 0.12, 0.3);
}

// Descending "womp womp" for red arches.
export function playWomp() {
  tone(220, 0, 0.22, 'sawtooth', 0.15);
  tone(185, 0.22, 0.22, 'sawtooth', 0.15);
  tone(175, 0.5, 0.22, 'sawtooth', 0.15);
  tone(131, 0.72, 0.45, 'sawtooth', 0.15);
}
