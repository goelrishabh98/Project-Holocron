// Short synthesised effects. Nothing plays unless the visitor turns sound on.
import { prefs } from "./prefs";

let ctx: AudioContext | null = null;

function tone(type: OscillatorType, f0: number, f1: number, dur: number, gain: number, at = 0) {
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  ctx = ctx || new AC();
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  const t = ctx.currentTime + at;
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(ctx.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function play(fn: () => void, force = false) {
  if (!prefs.sound && !force) return;
  try {
    fn();
  } catch {
    // Audio is a nicety; a browser that refuses it should not break the page.
  }
}

export const blip = (f: number, force = false) => play(() => tone("sine", f, f * 1.2, 0.08, 0.05), force);
export const chirp = () =>
  play(() => {
    for (let i = 0; i < 4; i++) tone("sine", 500 + Math.random() * 1900, 500 + Math.random() * 1900, 0.09, 0.05, i * 0.1);
  });
export const hum = () =>
  play(() => {
    tone("sawtooth", 70, 140, 0.5, 0.04);
    tone("sine", 900, 220, 0.3, 0.03);
  });
export const whoosh = () => play(() => tone("sawtooth", 120, 1600, 0.6, 0.03));
