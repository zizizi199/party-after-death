import type { MgEvent, OddView } from '@pad/shared';
import { sfx } from '../../audio.ts';
import { app, live } from '../../store.ts';
import type { Stage } from '../stage.ts';
import { U } from '../units.ts';

/** Vị trí chân cửa và cỡ theo số cửa: 3 cửa một hàng, 4 cửa 2x2, 6 cửa 3x2 */
const GRID: Record<number, { p: [number, number][]; s: number }> = {
  3: { s: 2.15, p: [[-4.7, 4.1], [0, 4.1], [4.7, 4.1]] },
  4: { s: 1.3, p: [[-2.7, 1.15], [2.7, 1.15], [-2.7, 4.55], [2.7, 4.55]] },
  6: { s: 1.3, p: [[-4.3, 1.15], [0, 1.15], [4.3, 1.15], [-4.3, 4.55], [0, 4.55], [4.3, 4.55]] },
};
/** Ma Giả. */
export class OddScene {
  private key = ''; private shut = 1; private was = false; private last: number[] = []; private n = 3; private mine = -1;
  constructor(private s: Stage) {}
  reset() { this.key = ''; this.shut = 1; this.was = false; this.last = []; }
  tap(x: number, y: number) { const g = GRID[this.n]!, i = g.p.findIndex(([a, b]) => Math.abs(x - a) < 0.85 * g.s && y < b + 0.2 && y > b - 2.05 * g.s); if (i >= 0 && this.mine < 0) { sfx.click(); app.get().session?.send({ t: 'choose', v: i }); } }
  play(m: OddView, ev: MgEvent[], dt: number, on: boolean) {
    const s = this.s, g = GRID[m.n]!, k = U * g.s, show = m.stage === 'reveal', t = show ? m.dur - m.left : 0; this.n = m.n; this.mine = m.mine;
    const key = JSON.stringify([m.pid, m.mine, m.score, m.open, on]); if (key !== this.key) { this.key = key; app.set({ mgv: m }); } live.dur = m.dur; live.stage = m.stage; live.holder = null;
    const open = on && m.open; if (open && !this.was) sfx.creak(); if (!open && this.was) { sfx.slam(); s.shake = 0.12; } this.was = open; this.shut += ((open ? 0 : 1) - this.shut) * Math.min(1, dt * 22); if (m.looks) this.last = m.looks;
    for (const a of s.actors.values()) a.hide = true;
    for (const e of ev) if (e.e === 'reveal') { sfx.coin(); for (const id of Object.keys(m.score)) { const v = m.reveal?.[id], d = m.delta?.[id] ?? 0; if (v !== undefined && id === s.me) s.pop(d ? '+1' : 'Sai rồi', '', g.p[v]![0], g.p[v]![1] - 2.3 * g.s, d ? 'good' : 'bad', 0.25); } }
    g.p.forEach(([x, y], i) => {
      const w = this.last[i] ?? -1, sel = m.mine === i, big = sel ? 1 + Math.sin(s.time * 6) * 0.015 : 1, run = show && m.answer === i ? Math.max(0, t - 0.75) : 0;
      s.batch.push({ z: y - 0.02, f: 'cua.0.0', x, y, s: k * big });
      if (this.shut < 0.96) { s.batch.push({ z: y - 0.01, f: `magia.${w + 1}.${Math.floor(s.time * 3 + (run ? s.time * 8 : 0)) % 2}`, x: x + run * run * 9, y: y - 0.05 * g.s - (run ? Math.abs(Math.sin(run * 16)) * 0.3 : 0), s: k * 0.92, sx: 1 }); if (show && m.answer === i && t > 0.12) s.batch.push({ z: 30, f: 'chon.0.0', x, y: y - 0.75 * g.s, s: k * 0.85 * (1 + Math.max(0, 0.4 - t) * 1.6), sy: 1.7, tint: [1, 0.36, 0.3], a: run ? Math.max(0, 1 - run * 3) : 1 }); }
      if (this.shut > 0.04) s.batch.push({ z: y, f: 'cua.1.0', x, y: y - 0.02, s: k * big, sx: this.shut });
      if (sel && !show) s.batch.push({ z: 40, f: 'you.0.0', x, y: y - 2.08 * g.s - Math.abs(Math.sin(s.time * 5)) * 0.15, s: U * 1.6, tint: [0.4, 0.93, 0.75] });
      s.mark(`c${i}`, String(i + 1), x - 0.72 * g.s, y - 0.2, sel ? 'num on' : 'num');
    });
    if (show) { const at: Record<number, number> = {}; for (const id of Object.keys(m.score)) { const v = m.reveal?.[id]; if (v === undefined) continue; const j = at[v] = (at[v] ?? 0) + 1, a = s.actors.get(id); if (!a) continue; a.play(m.delta?.[id] ? 'win' : 'cry'); s.batch.push({ z: 20, f: a.frame(), x: g.p[v]![0] + (j - 1.5) * 0.62 * Math.min(1.3, g.s), y: g.p[v]![1] + 0.35, s: U * 0.55 * Math.min(1.3, g.s) }); } }
    Object.assign(s.aim, { x: 0, y: s.small ? 0.85 : 0.75, h: Math.max(s.small ? 8.8 : 10.2, 13.4 / s.aspect), free: true });
  }
}
