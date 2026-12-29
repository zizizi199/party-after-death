import type { HotpotView, MgEvent } from '@pad/shared';
import { sfx } from '../../audio.ts';
import { app, live } from '../../store.ts';
import type { Stage } from '../stage.ts';
import { U, wx, wy } from '../units.ts';

const LEN = 410 * U;
/** Lẩu Ma Biết Chạy: người cầm đũa ngồi sau nồi, ba ma viên lội trong nước lẩu. */
export class HotpotScene {
  private key = ''; private kx = 0; private lift = 0.6; private hit = 0; private bub: { x: number; y: number; t: number }[] = []; private done: string[] = [];
  constructor(private s: Stage) {}
  reset() { this.key = ''; this.kx = 0; this.lift = 0.6; this.hit = 0; this.bub = []; this.done = []; }
  play(m: HotpotView, ev: MgEvent[], dt: number, on: boolean) {
    const s = this.s, king = m.king === s.me, K = m.p.find((b) => b.id === m.king)!, me = m.p.find((b) => b.id === s.me);
    const key = JSON.stringify([m.eaten, m.held, m.king, on]); if (key !== this.key) { this.key = key; app.set({ mgv: m }); } live.dur = m.dur; live.stage = m.stage; live.holder = null; live.cd = king ? (m.held || m.wind ? 1 : me?.cd ?? 0) : m.held === s.me ? 1 : me?.cd2 ?? 0; live.cd2 = 0;
    const X = wx(K.x), Y = s.toY(wy(K.y));
    for (const e of ev) {
      if (e.e === 'windup') sfx.creak(); if (e.e === 'dash') { const a = s.actors.get(e.id); if (a) { a.kick(6); s.fx.dust(a.x, a.y, 0.6); sfx.dash(); } }
      if (e.e === 'grab') { this.hit = 1; s.shake = 0.18; sfx.snap(); const v = e.id === s.me; s.pop(v ? 'Bạn bị kẹp!' : 'Kẹp trúng!', '', X, Y - 2.3, king ? 'good' : 'bad'); } if (e.e === 'swing') { this.hit = 1; sfx.whiff(); s.pop('Hụt!', '', X, Y - 1, king ? 'bad' : 'info'); }
      if (e.e === 'bump') { sfx.bump(true); s.shake = 0.2; s.freeze = 0.06; s.fx.hit(wx(K.x), wy(K.y), 0.6); s.pop('Cứu được rồi!', '', X, Y - 1.9, king ? 'bad' : 'good'); } if (e.e === 'squash') { sfx.coin(); this.done.push(e.id); s.pop(`Gắp được ${m.eaten}/${m.need}`, '', ...this.bowl(), king ? 'good' : 'bad'); } if (e.e === 'spawn') { const a = s.actors.get(e.id); if (a) { a.hop = 3; a.vhop = 0; } sfx.splash(); }
    }
    this.hit = Math.max(0, this.hit - dt * 5);
    // bọt sôi
    if (this.bub.length < 14 && Math.random() < dt * 16) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 3.4; this.bub.push({ x: Math.cos(a) * r, y: 1.07 + Math.sin(a) * r * 0.6, t: 0 }); } for (const b of this.bub) { b.t += dt * 2.2; s.batch.push({ z: -45, f: 'bong.0.0', x: b.x, y: b.y, s: U * (0.5 + b.t), a: b.t > 0.75 ? (1 - b.t) * 4 : 1 }); } this.bub = this.bub.filter((b) => b.t < 1);
    const [bx, by] = this.bowl(); s.batch.push({ z: -44, f: 'shadow.0.0', x: bx, y: by, s: U * 2.6 }); s.batch.push({ z: 8, f: 'tobat.0.0', x: bx, y: by, s: U * 1.05 });
    for (const b of m.p) {
      const a = s.actors.get(b.id); if (!a || b.id === m.king) continue; const dead = !!(b.st & 8), held = m.held === b.id;
      if (dead) { a.play('cry'); a.hide = true; a.x = wx(b.x); a.y = wy(b.y); s.batch.push({ z: 7.9, f: a.frame(), x: bx + (a.seat - 1.5) * 0.35, y: by - 0.35 + Math.sin(s.time * 6) * 0.04, s: U * 0.95 }); continue; }
      a.hide = false; s.move(a, b, dt); a.lift += ((held ? 0.5 + (1 - m.hold) * 1.3 : 0) - a.lift) * Math.min(1, dt * 14); if (held) a.play('scare');
      if (a.hop <= 0 && !held) s.batch.push({ z: a.y + 0.001, f: 'nuoc.0.0', x: a.x + Math.sin(s.time * 5 + a.seat) * 0.03, y: s.toY(a.y) + 0.03, s: U * 0.95 });
      if (b.st & 16) s.batch.push({ z: a.y + 0.002, f: 'khien.0.0', x: a.x + 0.52, y: s.toY(a.y) - 0.35, s: U * 0.55 * (1 + Math.sin(s.time * 9) * 0.06) });
      if (held) { s.bar(a.x, s.toY(a.y) - 3.25, m.hold, 1, [1.6, 0.42, 0.35]); if (!king && b.id !== s.me && me && !(me.st & 8)) { const mx = wx(me.x), my = s.toY(wy(me.y)) - 0.7, dx = X - mx, dy = Y - 0.5 - my, d = Math.hypot(dx, dy); if (d > 1.5) s.batch.push({ z: 44, f: 'fx.pull.0', x: mx + (dx / d) * 1.05, y: my + (dy / d) * 1.05, s: U * (0.62 + Math.sin(s.time * 14) * 0.08), rot: Math.atan2(dy, dx), tint: [0.4, 1.3, 1] }); } }
    }
    // người cầm đũa và đôi đũa
    this.kx += (X * 0.42 - this.kx) * Math.min(1, dt * 7); const ky = -1.62; s.put(m.king, this.kx, ky, m.held ? 'clap' : m.wind ? 'bump' : 'idle', { s: 1.25, z: -30, shadow: false, ring: false });
    const goal = m.wind ? 0.62 + m.wind * 0.35 : m.held ? 1.0 + (1 - m.hold) * 1.0 : 0.75 + Math.sin(s.time * 4) * 0.05; this.lift += (goal - this.lift) * Math.min(1, dt * (m.wind && m.wind < 0.35 ? 30 : 12)); const gap = m.held ? 0.13 : m.wind && m.wind < 0.25 ? 0.18 : 0.42 + this.hit * 0.12, tip = Y - this.lift;
    const ring = (k: number, tint: [number, number, number], a: number) => s.batch.push({ z: -41, f: 'chon.0.0', x: X, y: Y, s: (88 / 76 / 118) * k, tint, a }); if (m.wind) ring(1, [1, 0.35, 0.3], 0.75 + Math.sin(s.time * 30) * 0.25); else if (!m.held) ring(1, king ? [0.45, 0.95, 0.8] : [1, 0.85, 0.6], K.cd > 0 ? 0.25 : 0.7); s.batch.push({ z: -42, f: 'shadow.0.0', x: X, y: Y, s: U * 1.1, a: 0.6 });
    for (const q of [-1, 1]) { const x0 = X + q * gap, hx = this.kx + 0.5 + q * 0.14, hy = ky - 0.85, dx = hx - x0, dy = hy - tip, d = Math.hypot(dx, dy); s.batch.push({ z: 30, f: 'dua.0.0', x: x0, y: tip, s: U * 1.05, sy: Math.max(0.8, d / LEN / 1.05), rot: Math.atan2(dx, -dy) }); }
    if (king && on) s.batch.push({ z: 40, f: 'you.0.0', x: this.kx, y: ky - 2.45 - Math.abs(Math.sin(s.time * 5)) * 0.1, s: U * 1.3, tint: [0.4, 0.93, 0.75] });
    Object.assign(s.aim, { x: s.aspect < 1.25 ? 0 : 0.7, y: s.aspect < 1.25 ? 0.1 : 0, h: Math.max(s.small ? 9.4 : 9.8, 9.8 / s.aspect), free: true });
  }
  private bowl(): [number, number] { return this.s.aspect < 1.25 ? [3.4, 5.15] : this.s.small ? [7.4, 0.6] : [6.9, 3.35]; }
}
