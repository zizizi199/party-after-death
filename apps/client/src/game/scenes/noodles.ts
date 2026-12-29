import type { MgEvent, NoodlesView } from '@pad/shared';
import { sfx } from '../../audio.ts';
import { app, live } from '../../store.ts';
import type { Stage } from '../stage.ts';
import { U } from '../units.ts';

const SEAT = [-7.2, -3.6, 0, 3.6, 7.2], TY = 3.95, GY = 3.45;
/** Ai Chưa Trả Tiền. */
export class NoodlesScene {
  private key = ''; private st: Record<number, number> = {}; private hop: Record<number, number> = {};
  constructor(private s: Stage) {}
  reset() { this.key = ''; this.st = {}; this.hop = {}; }
  private guest(g: number, x: number, y: number, k = 1, walk = false, z = 1) { const s = this.s, b = walk ? Math.abs(Math.sin(s.time * 13 + g)) * 0.16 : 0, h = (this.hop[g] ?? 0) > 0 ? Math.sin((1 - this.hop[g]! / 0.35) * Math.PI) * 0.35 : 0; if (!walk) s.batch.push({ z: z - 0.1, f: 'shadow.0.0', x, y: y + 0.02, s: U * k }); s.batch.push({ z, f: `khach.${g}.${Math.floor(s.time * (walk ? 8 : 2.6) + g) % 2}`, x, y: y - b - h, s: U * 1.42 * k }); }
  play(m: NoodlesView, ev: MgEvent[], dt: number, on: boolean) {
    const s = this.s, t = m.dur - m.left; const key = JSON.stringify([m.pid, m.mine, m.score, on]); if (key !== this.key) { this.key = key; app.set({ mgv: m }); } live.dur = m.dur; live.stage = m.stage; live.holder = null;
    for (const a of s.actors.values()) a.hide = true; for (const g in this.hop) this.hop[g]! -= dt;
    for (const e of ev) { if (e.e === 'go') sfx.gavel(); if (e.e === 'round') this.st = {}; if (e.e === 'reveal') { sfx.coin(); const d = m.delta?.[s.me]; if (d !== undefined) s.pop(d ? '+1' : m.mine < 0 ? 'Hết giờ' : 'Sai rồi', '', 0, -1.35, d ? 'good' : 'bad'); } }
    // khách ngồi sau bàn; việc gì vừa làm thì nhún và hiện món
    for (const q of m.guests) {
      const x = SEAT[q.seat]!, X = q.u <= 1 ? -11.4 + (x + 11.4) * q.u : x + (12.2 - x) * (q.u - 1), was = this.st[q.g] ?? 0, now = q.st & ~was; this.st[q.g] = q.st | (was & 3);
      if (now & 1) { this.hop[q.g] = 0.35; sfx.call(); } if (now & 2) { this.hop[q.g] = 0.35; sfx.poof(); } if (now & 4) { this.hop[q.g] = 0.35; sfx.coin(); }
      this.guest(q.g, X, GY, 1, q.u !== 1);
      if (q.u === 1) { if (q.st & 1) { const k = this.st[q.g + 10] = Math.min(1, (this.st[q.g + 10] ?? 0) + dt * 5); s.batch.push({ z: 3, f: 'bat.0.0', x: x + 0.78, y: TY - 0.36 - (1 - k) * 2, s: U * 1.1 }); } if (q.st & 2) { const k = this.st[q.g + 20] = Math.min(1, (this.st[q.g + 20] ?? 0) + dt * 5); s.batch.push({ z: 3.1, f: 'ot.0.0', x: x - 0.78, y: TY - 0.36 - (1 - k) * 2, s: U * 1.15 }); } }
      if (q.st & 4) { const b = Math.sin(s.time * 9) * 0.05; s.batch.push({ z: 6, f: 'do.xu.0', x: x - 0.2, y: GY - 2.7 + b, s: U * 1.35 }); s.batch.push({ z: 6.1, f: 'dau.0.0', x: x + 0.32, y: GY - 2.47 + b, s: U * 1.05 }); }
    }
    for (const x of SEAT) s.batch.push({ z: 2, f: 'ban.0.0', x, y: TY + 0.4, s: U * 1.4 });
    if (m.stage !== 'watch' && on) { const y = 3.1; s.batch.push({ z: -1, f: `npc1.cheer.${Math.floor(s.time * 6) % 4}`, x: s.aspect < 1 ? -3.2 : -5.4, y, s: U * 2.1 }); }
    if (m.stage === 'reveal' && m.answer >= 0) { const g = m.answer, a = m.ask; this.guest(g, 0, 2.35 - Math.max(0, 0.3 - t) * 3, 1.45, false, 8); if (a === 'extra') s.batch.push({ z: 9, f: 'bat.0.0', x: 1.5, y: 2.3, s: U * 1.7 }); if (a === 'chili') s.batch.push({ z: 9, f: 'ot.0.0', x: 1.5, y: 2.3, s: U * 1.7 }); if (a === 'unpaid') { s.batch.push({ z: 9, f: 'do.xu.0', x: 1.5, y: 1.4, s: U * 1.6, a: 0.45 }); s.batch.push({ z: 10, f: 'fx.hoi.0', x: 1.5, y: 1.9, s: U * 1.3 }); } if (a === 'first' || a === 'last') s.batch.push({ z: 9, f: 'you.0.0', x: a === 'first' ? -1.7 : 1.7, y: 1.2, s: U * 2.4, rot: a === 'first' ? -1.57 : -1.57 }); }
    const w = s.aspect < 1; Object.assign(s.aim, { x: 0, y: w ? 1.4 : s.small ? 1.15 : 0.85, h: Math.max(s.small ? 8.8 : 10.4, 17.4 / s.aspect), free: true });
  }
}
