import type { Batch } from './batch.ts';

interface P { f: string; n: number; fps: number; x: number; y: number; z: number; h: number; vx: number; vy: number; vh: number; g: number; t: number; life: number; s: number; sx: number; rot: number; vr: number; loop: boolean; fade: boolean }
/** Khói bụi, tia va chạm, lông gà. Khung hình ít, mạnh, tắt nhanh kiểu hoạt hình tay. */
export class Fx {
  private ps: P[] = [];
  add(f: string, n: number, x: number, y: number, o: Partial<P> = {}) { if (this.ps.length < 180) this.ps.push({ f, n, fps: 14, x, y, z: 0.02, h: 0, vx: 0, vy: 0, vh: 0, g: 0, t: 0, life: n / (o.fps ?? 14), s: 1, sx: 1, rot: 0, vr: 0, loop: false, fade: false, ...o }); }
  dust(x: number, y: number, s = 0.55, vx = 0) { this.add('fx.dust', 5, x, y, { s, vx, fps: 15 }); }
  hit(x: number, y: number, h: number) { this.add('fx.hit', 4, x, y, { h, z: 3, fps: 16, s: 1.05, rot: Math.random() * 6 }); }
  feathers(x: number, y: number, n: number) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 1.5 + Math.random() * 2.5; this.add(`fx.feather`, 1, x, y, { f: `fx.feather`, h: 1.2, z: 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.5, vh: 2 + Math.random() * 3, g: 5, life: 0.9 + Math.random() * 0.5, rot: a, vr: (Math.random() - 0.5) * 9, s: 0.75 + Math.random() * 0.4, fade: true }); } }
  coins(x: number, y: number, n: number) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 1 + Math.random() * 2.4; this.add('fx.coin', 4, x, y, { h: 0.6, z: 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.4, vh: 5 + Math.random() * 3, g: 13, life: 1.1, loop: true, fps: 12, s: 0.6, fade: true }); } }
  step(dt: number) { for (const p of this.ps) { p.t += dt; p.vh -= p.g * dt; p.h = Math.max(0, p.h + p.vh * dt); p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; } this.ps = this.ps.filter((p) => p.t < p.life); }
  draw(b: Batch, U: number, P: (x: number, y: number) => readonly [number, number, number, number]) {
    for (const p of this.ps) { if (p.t < 0) continue; const k = Math.floor(p.t * p.fps), i = p.loop ? k % p.n : Math.min(p.n - 1, k); const [X, Y, q, z] = P(p.x, p.y); b.push({ z: z + p.z, f: `${p.f}.${i}`, x: X, y: Y - p.h * q, s: U * p.s * q, sx: p.sx, rot: p.rot, a: p.fade ? Math.min(1, (p.life - p.t) * 5) : 1 }); }
  }
}
