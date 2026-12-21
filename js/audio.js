// Procedural sound effects, generated with the Web Audio API. No sound files.
//
// iPad Safari only starts audio inside a touch, so unlock() is called on every
// pointerdown; it creates or resumes the AudioContext as needed.

let ctx = null;
let master = null;
let noiseBuf = null;

export function unlock() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.55;
      master.connect(ctx.destination);
      const len = Math.floor(ctx.sampleRate * 0.6);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') ctx.resume();
  } catch {
    // Sound is a bonus; the game keeps working without it.
  }
}

document.addEventListener('visibilitychange', () => {
  if (ctx && document.hidden) ctx.suspend();
});

function ready() {
  return ctx && ctx.state === 'running';
}

function tone({ type = 'sine', f0, f1 = f0, dur, gain = 0.4, delay = 0, vibrato = 0 }) {
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  if (vibrato) {
    const lfo = ctx.createOscillator();
    const lg = ctx.createGain();
    lfo.frequency.value = 18;
    lg.gain.value = vibrato;
    lfo.connect(lg).connect(osc.frequency);
    lfo.start(t);
    lfo.stop(t + dur);
  }
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise({ dur, f0, f1 = f0, q = 1.2, gain = 0.5, delay = 0, type = 'bandpass' }) {
  const t = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const filt = ctx.createBiquadFilter();
  filt.type = type;
  filt.Q.value = q;
  filt.frequency.setValueAtTime(f0, t);
  filt.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filt).connect(g).connect(master);
  src.start(t);
  src.stop(t + dur + 0.02);
}

const pitch = () => 0.9 + Math.random() * 0.2;

export const sfx = {
  /** A new lump of dough appears. */
  pop() {
    if (!ready()) return;
    const p = pitch();
    tone({ f0: 320 * p, f1: 760 * p, dur: 0.12, gain: 0.35 });
  },
  /** Soft UI click. */
  click() {
    if (!ready()) return;
    tone({ type: 'triangle', f0: 900, f1: 600, dur: 0.05, gain: 0.18 });
  },
  /** Dough pressed together or kneaded. */
  squelch() {
    if (!ready()) return;
    const p = pitch();
    noise({ dur: 0.22, f0: 900 * p, f1: 180 * p, q: 2.5, gain: 0.55 });
    tone({ f0: 160 * p, f1: 90 * p, dur: 0.16, gain: 0.25 });
  },
  /** A creation squished back into a lump. */
  squish() {
    if (!ready()) return;
    const p = pitch();
    noise({ dur: 0.38, f0: 1200 * p, f1: 120 * p, q: 3, gain: 0.6 });
    tone({ f0: 300 * p, f1: 70 * p, dur: 0.34, gain: 0.3, vibrato: 25 });
  },
  /** Dough pressed into a mold. */
  mold() {
    if (!ready()) return;
    const p = pitch();
    tone({ f0: 200 * p, f1: 85 * p, dur: 0.2, gain: 0.45 });
    noise({ dur: 0.08, f0: 2400, f1: 900, q: 1, gain: 0.25 });
    tone({ type: 'triangle', f0: 660 * p, f1: 990 * p, dur: 0.14, gain: 0.18, delay: 0.12 });
  },
  /** A part moved to a new pose. */
  boing() {
    if (!ready()) return;
    const p = pitch();
    tone({ f0: 380 * p, f1: 620 * p, dur: 0.22, gain: 0.3, vibrato: 40 });
  },
  /** Gentle "not right now" sound; never a harsh buzzer. */
  boop() {
    if (!ready()) return;
    tone({ type: 'triangle', f0: 330, f1: 260, dur: 0.16, gain: 0.22 });
    tone({ type: 'triangle', f0: 260, f1: 220, dur: 0.16, gain: 0.2, delay: 0.12 });
  },
  /** Camera shutter. */
  shutter() {
    if (!ready()) return;
    noise({ dur: 0.05, f0: 3000, f1: 2000, q: 0.8, gain: 0.5 });
    noise({ dur: 0.07, f0: 1800, f1: 900, q: 0.8, gain: 0.45, delay: 0.09 });
  },
  /** Turning or flipping a creation. */
  swish() {
    if (!ready()) return;
    noise({ dur: 0.18, f0: 600, f1: 2600, q: 0.9, gain: 0.3, type: 'bandpass' });
  },
  /** A big dinosaur footstep. */
  thump() {
    if (!ready()) return;
    const p = pitch();
    tone({ f0: 120 * p, f1: 60 * p, dur: 0.12, gain: 0.45 });
  },
  /** A glowing egg collected. */
  chime() {
    if (!ready()) return;
    [660, 880, 1320].forEach((f, i) => tone({ type: 'triangle', f0: f, f1: f * 1.02, dur: 0.22, gain: 0.22, delay: i * 0.07 }));
  },
  /** Crossing the finish line. */
  fanfare() {
    if (!ready()) return;
    [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'triangle', f0: f, f1: f, dur: 0.28, gain: 0.25, delay: i * 0.14 }));
  },
  /** A paw stepping into soft snow. */
  crunch() {
    if (!ready()) return;
    noise({ dur: 0.09, f0: 2600 * pitch(), f1: 1200, q: 0.7, gain: 0.18, type: 'highpass' });
  },
  /** A scoop of snow while digging. */
  scoop() {
    if (!ready()) return;
    const p = pitch();
    noise({ dur: 0.2, f0: 1400 * p, f1: 500 * p, q: 1.2, gain: 0.35 });
  },
  /** Something big moving under the snow. */
  rumble() {
    if (!ready()) return;
    noise({ dur: 1.4, f0: 140, f1: 60, q: 0.8, gain: 0.55, type: 'lowpass' });
    tone({ f0: 70, f1: 55, dur: 1.2, gain: 0.3, vibrato: 6 });
  },
  /** Ten friends cheering "Surprise!": a bright chord and a happy whoosh. */
  cheer() {
    if (!ready()) return;
    noise({ dur: 0.6, f0: 900, f1: 2400, q: 0.6, gain: 0.35 });
    [523, 659, 784, 1047, 1319].forEach((f, i) => {
      tone({ type: 'triangle', f0: f * 0.94, f1: f, dur: 0.6, gain: 0.16, delay: i * 0.03, vibrato: 8 });
      tone({ type: 'sine', f0: f * 1.01, f1: f * 1.03, dur: 0.6, gain: 0.1, delay: 0.25 + i * 0.03 });
    });
  },
};
