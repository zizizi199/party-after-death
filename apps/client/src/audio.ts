// Toàn bộ âm thanh tổng hợp bằng WebAudio, không cần tải file.
let C: AudioContext | null = null, out: GainNode, mus: GainNode, muted = false, fast = false, beat = 0, next = 0, timer = 0, playing = false;
function ctx() { if (!C) { C = new AudioContext(); const k = C.createDynamicsCompressor(); out = C.createGain(); out.gain.value = muted ? 0 : 0.7; mus = C.createGain(); mus.gain.value = 0.34; mus.connect(out); out.connect(k).connect(C.destination); } if (C.state === 'suspended') void C.resume(); return C; }
export const unlock = () => { ctx(); };
export function setMuted(m: boolean) { muted = m; if (C) out.gain.setTargetAtTime(m ? 0 : 0.7, C.currentTime, 0.02); }
/** Phần minh hoạ luật chạy cảnh thật nhưng không phát tiếng. */
export const quiet = { on: false };
type W = OscillatorType;
function tone(f: number, d: number, o: { to?: number; type?: W; v?: number; at?: number; bus?: GainNode; a?: number } = {}) {
  if (!C || ((muted || quiet.on) && !o.bus)) return; const t = o.at ?? C.currentTime, s = C.createOscillator(), g = C.createGain();
  s.type = o.type ?? 'triangle'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.v ?? 0.3, t + (o.a ?? 0.006)); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(g).connect(o.bus ?? out); s.start(t); s.stop(t + d + 0.02);
}
let nb: AudioBuffer | null = null;
function noise(d: number, f: number, o: { to?: number; v?: number; q?: number; at?: number; bus?: GainNode; type?: BiquadFilterType } = {}) {
  if (!C || ((muted || quiet.on) && !o.bus)) return; if (!nb) { nb = C.createBuffer(1, C.sampleRate, C.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const t = o.at ?? C.currentTime, s = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(); s.buffer = nb; s.loop = true; b.type = o.type ?? 'bandpass'; b.Q.value = o.q ?? 1.2; b.frequency.setValueAtTime(f, t); if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, t + d);
  g.gain.setValueAtTime(o.v ?? 0.3, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b).connect(g).connect(o.bus ?? out); s.start(t, Math.random()); s.stop(t + d);
}
/** Tiếng "cục tác": răng cưa qua hai bộ lọc giọng, gập cao độ nhanh. */
function bok(p: number, d: number, dl = 0) {
  if (!C || muted || quiet.on) return; const t = C.currentTime + dl, s = C.createOscillator(), g = C.createGain(); s.type = 'sawtooth';
  s.frequency.setValueAtTime(330 * p, t); s.frequency.linearRampToValueAtTime(620 * p, t + d * 0.35); s.frequency.exponentialRampToValueAtTime(260 * p, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  for (const [f, q] of [[950, 7], [2100, 9]] as const) { const b = C.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f * p; b.Q.value = q; s.connect(b).connect(g); } g.connect(out); s.start(t); s.stop(t + d + 0.02);
}
let lastStep = 0;
const now = (d = 0) => (C ? C.currentTime + d : 0);
export const sfx = {
  whiff() { noise(0.12, 1400, { to: 500, v: 0.16 }); },
  wipe() { ctx(); noise(0.5, 400, { to: 1500, v: 0.22 }); for (let i = 0; i < 7; i++) tone(95 + (i % 2) * 14, 0.07, { type: 'square', v: 0.07, at: now(i * 0.07) }); },
  coin() { tone(988, 0.07, { type: 'square', v: 0.08 }); tone(1319, 0.2, { type: 'square', v: 0.09, at: now(0.07) }); },
  win2() { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.16, { type: 'square', v: 0.09, at: now(i * 0.07) })); },
  dice() { for (let i = 0; i < 6; i++) noise(0.03, 1900 + (i % 3) * 700, { v: 0.2, q: 4, at: now(i * 0.06 + (i * i) * 0.006) }); },
  call() { tone(392, 0.12, { type: 'square', v: 0.09 }); tone(587, 0.2, { type: 'square', v: 0.1, at: now(0.1) }); },
  gavel() { for (const d of [0, 0.17]) { tone(210, 0.1, { to: 80, type: 'sine', v: 0.55, at: now(d) }); noise(0.05, 1100, { v: 0.3, q: 2, at: now(d) }); } },
  laugh() { for (let i = 0; i < 5; i++) tone(170 - i * 9, 0.13, { to: 110 - i * 6, type: 'sawtooth', v: 0.13, at: now(i * 0.15) }); },
  boom() { tone(130, 0.55, { to: 34, type: 'sine', v: 0.9 }); noise(0.45, 900, { to: 120, v: 0.6 }); },
  slam() { tone(105, 0.2, { to: 45, type: 'sine', v: 0.6 }); noise(0.12, 420, { v: 0.32 }); },
  squash() { tone(520, 0.28, { to: 110, type: 'triangle', v: 0.35 }); noise(0.12, 300, { v: 0.4 }); },
  warn() { tone(740, 0.06, { type: 'triangle', v: 0.1 }); },
  creak() { tone(150, 0.32, { to: 250, type: 'sawtooth', v: 0.06 }); },
  splash() { noise(0.4, 900, { to: 2400, v: 0.4, q: 0.6 }); tone(330, 0.2, { to: 110, type: 'sine', v: 0.25 }); },
  fall() { tone(880, 0.45, { to: 190, type: 'triangle', v: 0.2 }); },
  jump() { tone(290, 0.18, { to: 720, type: 'triangle', v: 0.24 }); },
  shutter() { noise(0.05, 3200, { v: 0.5, type: 'highpass' }); noise(0.09, 1700, { v: 0.35, at: now(0.09) }); },
  screech(v = 1) { noise(0.4, 2700, { to: 1900, v: 0.24 * v, q: 9 }); },
  engine(v = 1) { tone(82 + Math.random() * 16, 0.08, { type: 'square', v: 0.045 * v }); },
  poof() { noise(0.16, 700, { to: 300, v: 0.2 }); },
  shield() { tone(660, 0.3, { type: 'sine', v: 0.2 }); tone(990, 0.35, { type: 'sine', v: 0.14, at: now(0.05) }); },
  burn() { noise(0.8, 700, { to: 260, v: 0.42, q: 0.7 }); },
  snap() { noise(0.06, 2500, { v: 0.6, q: 1 }); tone(160, 0.16, { to: 60, type: 'square', v: 0.24 }); },
  sad() { [392, 370, 349, 311].forEach((f, i) => tone(f, i === 3 ? 0.4 : 0.15, { type: 'triangle', v: 0.2, at: now(i * 0.14) })); },
  death() { [523, 440, 349, 262].forEach((f, i) => tone(f, 0.16, { type: 'square', v: 0.09, at: now(i * 0.11) })); },
  click() { ctx(); tone(420, 0.07, { to: 720, type: 'square', v: 0.09 }); tone(210, 0.09, { to: 330, v: 0.25 }); },
  dash() { noise(0.2, 700, { to: 2600, v: 0.32 }); },
  step() { if (!C || C.currentTime - lastStep < 0.07) return; lastStep = C.currentTime; noise(0.04, 900, { v: 0.05, q: 2 }); },
  land() { tone(150, 0.13, { to: 62, type: 'sine', v: 0.4 }); noise(0.09, 500, { v: 0.14 }); },
  bump(big: boolean) { tone(big ? 190 : 230, 0.2, { to: 52, type: 'sine', v: 0.7 }); noise(0.1, 1500, { to: 380, v: 0.5 }); tone(330, 0.34, { to: 880, type: 'triangle', v: 0.16, at: C ? C.currentTime + 0.05 : 0 }); if (big) { bok(1.5, 0.2, 0.03); bok(1.8, 0.24, 0.17); } },
  cluck(p = 1) { bok(p, 0.13); bok(p * 1.25, 0.2, 0.12); },
  toss() { tone(330, 0.32, { to: 1150, v: 0.24 }); bok(1.6, 0.3, 0.05); },
  crazy() { for (let i = 0; i < 6; i++) bok(1.2 + i * 0.13, 0.12, i * 0.09); tone(120, 0.7, { to: 480, type: 'sawtooth', v: 0.13 }); fast = true; },
  go() { fast = false; tone(523, 0.12, { type: 'square', v: 0.12 }); tone(784, 0.3, { type: 'square', v: 0.14, at: C ? C.currentTime + 0.12 : 0 }); },
  tick() { tone(980, 0.06, { type: 'square', v: 0.1 }); },
  win() { fast = false; if (!C) return; [523, 659, 784, 1047, 784, 1047].forEach((f, i) => { const at = C!.currentTime + [0, 0.12, 0.24, 0.36, 0.56, 0.68][i]!; tone(f, i > 3 ? 0.5 : 0.18, { type: 'square', v: 0.11, at }); tone(f / 2, 0.3, { v: 0.24, at }); }); },
};
// Nhạc nền: marimba nhảy nhót giọng La thứ, trầm bước đều. Gà điên thì nhanh hơn.
const MEL = [69, 0, 72, 76, 0, 75, 76, 0, 74, 0, 72, 69, 0, 67, 69, 0, 69, 0, 72, 76, 0, 79, 81, 0, 80, 0, 76, 74, 72, 71, 68, 0], BAS = [45, 52, 45, 52, 43, 50, 43, 50, 41, 48, 41, 48, 40, 47, 44, 52], hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
export function music(on: boolean) {
  if (on === playing) return; playing = on; clearInterval(timer); if (!on) { fast = false; return; } const c = ctx(); next = c.currentTime + 0.1; beat = 0;
  timer = window.setInterval(() => { if (!C || document.hidden) { if (C) next = C.currentTime + 0.1; return; } while (next < C.currentTime + 0.25) { const q = 60 / (fast ? 168 : 128) / 2, i = beat % 32, m = MEL[i]!; if (m) { tone(hz(m), 0.22, { v: 0.3, at: next, bus: mus }); tone(hz(m) * 4, 0.05, { type: 'sine', v: 0.09, at: next, bus: mus }); } if (i % 2 === 0) tone(hz(BAS[i / 2]!), 0.24, { type: 'triangle', v: 0.5, at: next, bus: mus }); if (i % 4 === 2) noise(0.05, 5200, { v: 0.14, at: next, bus: mus, type: 'highpass' }); if (i % 8 === 0) tone(110, 0.12, { to: 48, type: 'sine', v: 0.55, at: next, bus: mus }); if (i % 8 === 4) noise(0.09, 1900, { v: 0.2, at: next, bus: mus }); next += q; beat++; } }, 60);
}
