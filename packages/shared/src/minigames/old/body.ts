import type { Pid } from '../../types.ts';
import type { BodyView } from './types.ts';

/** Vật lý chạy, lướt, húc dùng chung cho các minigame hành động (và để client đoán trước chuyển động của mình). */
export const PHYS = {
  speed: 5.4, accel: 14, dashSpeed: 15, dashTime: 0.17, dashCd: 1.5,
  lungeSpeed: 9, lungeTime: 0.13, bumpCd: 0.8, bumpRange: 1.35, knock: 11, stun: 0.45, radius: 0.48,
};

export interface Body {
  id: Pid; x: number; y: number; vx: number; vy: number; ix: number; iy: number; f: number;
  dash: number; dashCd: number; lunge: number; bumpCd: number; stun: number; kx: number; ky: number;
  down: number; speed: number; dashMul: number; hit: Set<Pid>;
}
export const makeBody = (id: Pid, x: number, y: number): Body => ({
  id, x, y, vx: 0, vy: 0, ix: 0, iy: 0, f: Math.atan2(-y, -x), dash: 0, dashCd: 0, lunge: 0, bumpCd: 0, stun: 0,
  kx: 0, ky: 0, down: 0, speed: 1, dashMul: 1, hit: new Set(),
});

export function setInput(b: Body, x: number, y: number) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  const l = Math.hypot(x, y);
  const k = l > 1 ? 1 / l : 1;
  b.ix = x * k; b.iy = y * k;
}
export function startDash(b: Body): boolean {
  if (b.dashCd > 0 || b.stun > 0 || b.down > 0) return false;
  if (Math.hypot(b.ix, b.iy) > 0.2) b.f = Math.atan2(b.iy, b.ix);
  b.dash = PHYS.dashTime; b.dashCd = PHYS.dashCd * b.dashMul;
  return true;
}
export function startLunge(b: Body): boolean {
  if (b.bumpCd > 0 || b.stun > 0 || b.down > 0) return false;
  b.lunge = PHYS.lungeTime; b.bumpCd = PHYS.bumpCd; b.hit.clear();
  return true;
}
export function stepBody(b: Body, dt: number) {
  b.dashCd = Math.max(0, b.dashCd - dt); b.bumpCd = Math.max(0, b.bumpCd - dt);
  b.stun = Math.max(0, b.stun - dt);
  const kd = Math.exp(-7 * dt); b.kx *= kd; b.ky *= kd;
  if (b.down > 0) { b.vx = b.vy = 0; return; }
  if (b.dash > 0 || b.lunge > 0) {
    const s = b.dash > 0 ? PHYS.dashSpeed : PHYS.lungeSpeed;
    b.vx = Math.cos(b.f) * s; b.vy = Math.sin(b.f) * s;
    b.dash = Math.max(0, b.dash - dt); b.lunge = Math.max(0, b.lunge - dt);
  } else {
    const on = b.stun > 0 ? 0 : 1, sp = PHYS.speed * b.speed, k = 1 - Math.exp(-PHYS.accel * dt);
    b.vx += (b.ix * sp * on - b.vx) * k; b.vy += (b.iy * sp * on - b.vy) * k;
    if (on && Math.hypot(b.ix, b.iy) > 0.15) b.f = Math.atan2(b.iy, b.ix);
  }
  b.x += (b.vx + b.kx) * dt; b.y += (b.vy + b.ky) * dt;
}
/** Đẩy các thân đang chồng nhau ra. */
export function separate(bs: Body[]) {
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
    const a = bs[i]!, b = bs[j]!;
    if (a.down > 0 || b.down > 0) continue;
    let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    const m = PHYS.radius * 2;
    if (d >= m) continue;
    if (d < 1e-4) { dx = 1; dy = 0; d = 1; }
    const p = (m - d) / 2 / d;
    a.x -= dx * p; a.y -= dy * p; b.x += dx * p; b.y += dy * p;
  }
}
/** Người đang húc trúng ai thì gọi `on`. */
export function bumps(bs: Body[], on: (a: Body, b: Body) => void) {
  for (const a of bs) if (a.lunge > 0) for (const b of bs) {
    if (a === b || b.down > 0 || a.hit.has(b.id)) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > PHYS.bumpRange || (dx * Math.cos(a.f) + dy * Math.sin(a.f)) < d * 0.2) continue;
    a.hit.add(b.id);
    b.kx = Math.cos(a.f) * PHYS.knock; b.ky = Math.sin(a.f) * PHYS.knock;
    b.stun = PHYS.stun; b.dash = 0; b.lunge = 0;
    on(a, b);
  }
}
const r2 = (n: number) => Math.round(n * 100) / 100;
/** st: bit1 lướt, bit2 húc, bit4 choáng, bit8 rơi */
export const bodyView = (b: Body, score: number): BodyView => ({
  id: b.id, x: r2(b.x), y: r2(b.y), vx: r2(b.vx + b.kx), vy: r2(b.vy + b.ky), f: r2(b.f),
  st: (b.dash > 0 ? 1 : 0) | (b.lunge > 0 ? 2 : 0) | (b.stun > 0 ? 4 : 0) | (b.down > 0 ? 8 : 0),
  score: Math.round(score * 10) / 10, cd: r2(b.dashCd / (PHYS.dashCd * b.dashMul)),
});

