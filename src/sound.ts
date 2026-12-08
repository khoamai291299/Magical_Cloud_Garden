// Âm thanh tổng hợp bằng WebAudio — không cần file âm thanh
import { S } from './state';

let ctx: AudioContext | null = null;
function ac(): AudioContext | null {
  if (!S.sound) return null;
  if (!ctx) {
    try { ctx = new (window.AudioContext || (window as any).webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}
export function unlockAudio() { ac(); }

function tone(freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.18, delay = 0, slide = 0) {
  const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator(); const g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

let lastPlant = 0, lastHarvest = 0;
export const sfx = {
  click: () => tone(660, 0.07, 'triangle', 0.08),
  plant: () => {
    const n = performance.now(); const k = n - lastPlant < 400 ? 1.06 : 1; lastPlant = n;
    tone(320 * k, 0.12, 'sine', 0.16, 0, 1.6);
  },
  harvest: () => {
    const n = performance.now(); const step = n - lastHarvest < 500; lastHarvest = n;
    const base = step ? 784 : 659;
    tone(base, 0.09, 'triangle', 0.14); tone(base * 1.5, 0.14, 'sine', 0.1, 0.06);
  },
  coin: () => { tone(988, 0.08, 'square', 0.05); tone(1319, 0.18, 'square', 0.05, 0.07); },
  deny: () => tone(180, 0.16, 'sawtooth', 0.06, 0, 0.7),
  level: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.13, i * 0.09)),
  unlock: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'sine', 0.14, i * 0.07)),
  pop: () => tone(520, 0.08, 'sine', 0.1, 0, 1.8),
};
