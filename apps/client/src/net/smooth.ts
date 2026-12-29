import { type BodyView, CFG, type ChickenView, clampX, clampY, type HotpotView, inPot, type Input, type MgEvent, type MgView, type PhotoView, type RainView, WORLD } from '@pad/shared';
import type { MgFrame } from './session.ts';

type Moving = ChickenView | RainView | PhotoView | HotpotView;
const moves = (v: MgView): v is Moving => 'p' in v;
/**
 * Máy chủ chạy 20 nhịp/giây. Lớp này nội suy vị trí người khác giữa hai nhịp và đoán trước chuyển động của mình.
 * Dùng chung cho chơi online lẫn chơi với bot.
 */
export class Smoother {
  private buf: { t: number; v: MgView }[] = []; private ev: { t: number; e: MgEvent[] }[] = [];
  private x = 0; private y = 0; private f = 0; private dash = 0; private has = false; private pid = '';
  mv = { x: 0, y: 0 };
  constructor(private me: string) {}
  reset() { this.buf = []; this.ev = []; this.has = false; }
  push(t: number, v: MgView, e: MgEvent[]) { this.buf.push({ t, v }); if (this.buf.length > 40) this.buf.shift(); if (e.length) this.ev.push({ t, e }); }
  get last() { return this.buf[this.buf.length - 1]?.v ?? null; }
  input(i: Input) { if (i.t === 'mv') this.mv = { x: i.x, y: i.y }; if (i.t === 'dash') { const v = this.last; if (v?.k === 'hotpot' && v.king !== this.me && v.held !== this.me && (v.p.find((p) => p.id === this.me)?.cd2 ?? 1) <= 0) this.dash = CFG.hotpot.dashMs / 1000; if (v?.k === 'chicken' && v.c.by !== this.me && (v.p.find((p) => p.id === this.me)?.cd2 ?? 1) <= 0) this.dash = WORLD.dashMs / 1000; } }

  frame(now: number, delay: number, dt: number): MgFrame | null {
    const b = this.buf; if (!b.length) return null;
    const rt = now - delay; while (b.length > 2 && b[1]!.t <= rt) b.shift();
    const e: MgEvent[] = []; while (this.ev.length && this.ev[0]!.t <= rt) e.push(...this.ev.shift()!.e);
    const L = b[b.length - 1]!, A = b[0]!, B = b[1] ?? A;
    if (!moves(L.v)) { const c = rt >= L.t || b.length < 2 ? L : rt >= B.t ? B : A; return { v: { ...c.v, left: Math.max(0, c.v.left - Math.max(0, now - c.t) / 1000) }, e }; }
    const k = B.t > A.t ? Math.max(0, Math.min(1.2, (rt - A.t) / (B.t - A.t))) : 1, a = A.v as Moving, c = B.v as Moving, near = k < 0.5 ? a : c, same = a.pid === c.pid;
    const mix = (p: number, q: number, far = 140) => (!same || Math.abs(q - p) > far ? (k < 0.5 ? p : q) : p + (q - p) * k);
    const p: BodyView[] = near.p.map((n) => { const q = a.p.find((z) => z.id === n.id) ?? n, r = c.p.find((z) => z.id === n.id) ?? n; return { ...n, x: mix(q.x, r.x), y: mix(q.y, r.y) }; });
    let v = { ...near, left: Math.max(0, L.v.left - (now - L.t) / 1000), p } as Moving;
    if (v.k === 'chicken' && a.k === 'chicken' && c.k === 'chicken') v = { ...v, c: { ...v.c, x: mix(a.c.x, c.c.x), y: mix(a.c.y, c.c.y) } };
    this.predict(v, L.v, now - L.t, dt);
    return { v, e };
  }
  private predict(v: Moving, last: Moving, age: number, dt: number) {
    const s = last.p.find((z) => z.id === this.me), out = v.p.find((z) => z.id === this.me); if (!s || !out) return;
    if (last.pid !== this.pid) { this.pid = last.pid; this.has = false; }
    if ((last.stage !== 'play' && last.stage !== 'pose') || s.st & 8 || age > 400) { this.has = false; return; }
    if (!this.has) { this.has = true; this.x = out.x; this.y = out.y; this.f = s.f; this.dash = 0; }
    const hold = last.k === 'chicken' && last.c.by === this.me, pull = hold && last.c.pull, air = !!(s.st & 32), { x: ix, y: iy } = this.mv, on = Math.hypot(ix, iy) > 0.15;
    const pot = last.k === 'hotpot' ? last : null, stuck = !!pot && (pot.king === this.me ? pot.wind > 0 || !!pot.held : pot.held === this.me); if (stuck) this.dash = 0;
    if (hold) this.dash = 0; if (on) this.f = Math.atan2(iy, ix);
    if (this.dash > 0) { const d = (WORLD.dashDist / (WORLD.dashMs / 1000)) * Math.min(dt, this.dash); this.x += Math.cos(this.f) * d; this.y += Math.sin(this.f) * d; this.dash -= dt; }
    else if (on && !air && !pull && !stuck) { const sp = pot ? (pot.king === this.me ? CFG.hotpot.aimSpeed : CFG.hotpot.speed) : hold ? CFG.chicken.carrySpeed : WORLD.speed; this.x += ix * sp * dt; this.y += iy * sp * dt; }
    const t = Math.min(0.12, Math.max(0, age / 1000)), tx = s.x + s.vx * t, ty = s.y + s.vy * t, ex = tx - this.x, ey = ty - this.y, d = Math.hypot(ex, ey);
    const r = 1 - Math.exp(-(d > 70 || pull || stuck ? 15 : 4) * dt); this.x = clampX(this.x + ex * r); this.y = clampY(this.y + ey * r); if (pot) [this.x, this.y] = inPot(this.x, this.y);
    out.x = this.x; out.y = this.y; out.f = this.f; if (on && !air && !stuck) { out.vx = ix * 200; out.vy = iy * 200; }
    if (v.k === 'chicken' && v.c.by === this.me) { v.c.x = this.x; v.c.y = this.y; }
  }
}
