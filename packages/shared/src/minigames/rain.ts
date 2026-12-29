import type { MgView, Pid } from '../types.ts';
import type { Rng } from '../rng.ts';
import { type Body, clampX, clampY, dist, heading, Minigame, type MgInput, r1, spawn, steer, ticks } from './base.ts';
import { CFG, TICK_MS, WORLD } from './config.ts';
import { coffinScore } from './score.ts';

const C = CFG.coffin, HALF = C.block / 2, SOLID = HALF + WORLD.r;
export const cellPos = (c: number) => ({ x: (c % C.cols) * C.cell + C.cell / 2, y: Math.floor(c / C.cols) * C.cell + C.cell / 2 });
export const cellOf = (x: number, y: number) => Math.min(C.rows - 1, Math.max(0, Math.floor(y / C.cell))) * C.cols + Math.min(C.cols - 1, Math.max(0, Math.floor(x / C.cell)));
const around = (c: number) => { const x = c % C.cols, y = Math.floor(c / C.cols), o: number[] = []; if (x > 0) o.push(c - 1); if (x < C.cols - 1) o.push(c + 1); if (y > 0) o.push(c - C.cols); if (y < C.rows - 1) o.push(c + C.cols); return o; };

/** Mưa Quan Tài. */
export class RainGame extends Minigame {
  bodies: Body[]; active: Record<Pid, number> = {}; hits: Record<Pid, number> = {}; dead: Record<Pid, number> = {}; shield: Record<Pid, number> = {};
  warn: { c: number; at: number; from: number }[] = []; solid: { c: number; end: number }[] = []; /** Số lần đã bị nhắm, để chia đều cho cả hội */ aims: Record<Pid, number> = {};
  constructor(ids: Pid[], rng: Rng) { super('coffin', ids, rng); this.bodies = spawn(ids, 0); for (const i of ids) { this.active[i] = 0; this.hits[i] = 0; this.dead[i] = 0; this.shield[i] = 0; this.aims[i] = 0; } }
  input(id: Pid, m: MgInput) { const b = this.bodies.find((k) => k.id === id); if (!b) return; if (m.t === 'mv') steer(b, m, this.total); if (m.t === 'act') b.act = true; }
  private isSolid(x: number, y: number) { return this.solid.some((s) => { const p = cellPos(s.c); return Math.abs(x - p.x) < SOLID && Math.abs(y - p.y) < SOLID; }); }
  /** Quét đoạn đường để không đẩy ai xuyên tường hay xuyên khối */
  private sweep(b: Body, dx: number, dy: number) { const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 6)); for (let i = 0; i < n; i++) { const x = clampX(b.x + dx / n), y = clampY(b.y + dy / n); if (this.isSolid(x, y)) return; b.x = x; b.y = y; } }
  private spawnWave() {
    const ms = (this.n - 1) * TICK_MS, s = Math.min(2, Math.floor(ms / 15000)), warn = C.warningMs[s]!;
    if ((ms - s * 15000) % C.periodMs[s]! !== 0 || ms + warn >= 45000) return;
    const busy = new Set([...this.warn.map((w) => w.c), ...this.solid.map((k) => k.c)]), pool = this.rng.shuffle(Array.from({ length: C.cols * C.rows }, (_, i) => i).filter((c) => !busy.has(c)));
    const here = this.bodies.filter((b) => this.dead[b.id]! <= 0).map((b) => cellOf(b.x, b.y)), take: number[] = [];
    const ok = (t: number[]) => { const free = (c: number) => !busy.has(c) && !t.includes(c); return Array.from({ length: 24 }, (_, c) => c).some((c) => free(c) && around(c).some(free)) && here.every((c) => free(c) || around(c).some(free)); };
    // Vài quan tài nhắm vào chỗ người đang đứng. Ai ít bị nhắm nhất thì tới lượt; bỏ qua người vừa hồi sinh hoặc rớt mạng
    const foe = this.rng.shuffle(this.bodies.filter((b) => this.dead[b.id]! <= 0 && this.shield[b.id]! <= 0 && !this.off.has(b.id))).sort((a, b) => this.aims[a.id]! - this.aims[b.id]!);
    for (const b of foe) { if (take.length >= C.aimed[s]!) break; const c = cellOf(b.x, b.y); if (!busy.has(c) && !take.includes(c) && ok([...take, c])) { take.push(c); this.aims[b.id]!++; } }
    for (const c of pool) { if (take.length >= C.count[s]!) break; if (!take.includes(c) && ok([...take, c])) take.push(c); }
    for (const c of take) this.warn.push({ c, from: this.n, at: this.n + ticks(warn) });
    if (take.length) this.events.push({ e: 'warn' });
  }
  private safeCell() {
    const bad = [...this.warn.map((w) => w.c), ...this.solid.map((k) => k.c)], all = Array.from({ length: 24 }, (_, c) => c).filter((c) => !bad.includes(c));
    const score = (c: number) => { const p = cellPos(c); return Math.min(999, ...bad.map((b) => dist(p, cellPos(b)))); }; const m = Math.max(...all.map(score)); return this.rng.pick(all.filter((c) => score(c) === m));
  }
  protected override step() {
    const now = this.n; this.solid = this.solid.filter((s) => { if (now >= s.end) { this.events.push({ e: 'open', v: s.c }); return false; } return true; });
    this.spawnWave();
    for (const b of this.bodies) {
      b.cd = Math.max(0, b.cd - 1); this.shield[b.id] = Math.max(0, this.shield[b.id]! - 1);
      if (this.dead[b.id]! > 0) { b.act = false; if (--this.dead[b.id]! === 0) { const p = cellPos(this.safeCell()); b.x = p.x; b.y = p.y; this.shield[b.id] = ticks(C.shieldMs); this.events.push({ e: 'spawn', id: b.id }); } else continue; }
      if (this.off.has(b.id)) b.ix = b.iy = 0;
      heading(b, this.total); const d = (WORLD.speed * TICK_MS) / 1000, x = b.x, y = b.y;
      if (b.ix) { const nx = clampX(b.x + b.ix * d); if (!this.isSolid(nx, b.y)) b.x = nx; } if (b.iy) { const ny = clampY(b.y + b.iy * d); if (!this.isSolid(b.x, ny)) b.y = ny; }
      b.vx = (b.x - x) * 20; b.vy = (b.y - y) * 20;
    }
    // Húc: tính cùng lúc từ một ảnh trạng thái, nhiều cú trúng một người thì cộng vector và kẹp ở mức một cú
    const snap = this.bodies.map((b) => ({ id: b.id, x: b.x, y: b.y, f: b.f })), push: Record<Pid, [number, number]> = {};
    for (const b of this.bodies) {
      if (!b.act) continue; b.act = false; if (b.cd > 0 || this.dead[b.id]! > 0) continue;
      const me = snap.find((s) => s.id === b.id)!, t = this.nearest(snap.filter((s) => s.id !== b.id && this.dead[s.id]! <= 0 && this.shield[s.id]! <= 0 && dist(s, me) <= C.range), (s) => dist(s, me));
      if (!t) { b.cd = 6; this.events.push({ e: 'swing', id: b.id }); continue; }
      const l = dist(t, me), ux = l > 1e-6 ? (t.x - me.x) / l : Math.cos(me.f), uy = l > 1e-6 ? (t.y - me.y) / l : Math.sin(me.f), p = (push[t.id] ??= [0, 0]);
      p[0] += ux * C.push; p[1] += uy * C.push; b.cd = ticks(C.shoveCdMs); this.events.push({ e: 'bump', id: b.id, to: t.id, steal: false });
    }
    for (const b of this.bodies) { const p = push[b.id]; if (!p) continue; const l = Math.hypot(...p), k = l > C.push ? C.push / l : 1; this.sweep(b, p[0] * k, p[1] * k); }
    // Quan tài rơi
    const land = this.warn.filter((w) => now >= w.at); this.warn = this.warn.filter((w) => now < w.at);
    if (land.length) {
      this.events.push(...land.map((w) => ({ e: 'land' as const, v: w.c })));
      for (const b of this.bodies) if (this.dead[b.id]! <= 0 && this.shield[b.id]! <= 0 && land.some((w) => { const p = cellPos(w.c); return Math.abs(b.x - p.x) <= HALF && Math.abs(b.y - p.y) <= HALF; })) { this.dead[b.id] = ticks(C.respawnMs); this.hits[b.id]!++; this.events.push({ e: 'squash', id: b.id }); }
      for (const w of land) this.solid.push({ c: w.c, end: now + ticks(C.solidMs) });
      // Ai còn kẹt sát khối thì đẩy ra cạnh gần nhất
      for (const b of this.bodies) for (let i = 0; i < 4 && this.isSolid(b.x, b.y); i++) for (const s of this.solid) { const p = cellPos(s.c), dx = b.x - p.x, dy = b.y - p.y; if (Math.abs(dx) >= SOLID || Math.abs(dy) >= SOLID) continue; const opt = [[p.x - SOLID, b.y], [p.x + SOLID, b.y], [b.x, p.y - SOLID], [b.x, p.y + SOLID]].map(([x, y]) => [clampX(x!), clampY(y!)] as const).filter(([x, y]) => !this.isSolid(x, y)).sort((m, n) => Math.hypot(m[0] - b.x, m[1] - b.y) - Math.hypot(n[0] - b.x, n[1] - b.y)); if (opt[0]) [b.x, b.y] = opt[0]; else { const q = cellPos(this.safeCell()); b.x = q.x; b.y = q.y; } }
    }
    for (const b of this.bodies) if (this.dead[b.id]! <= 0 && !this.off.has(b.id)) this.active[b.id]!++;
  }
  /** st: 8 đang hồi sinh, 16 miễn nhiễm */
  view(): MgView {
    const now = this.n;
    return { k: 'coffin', ...this.head(), p: this.bodies.map((b) => ({ id: b.id, x: r1(b.x), y: r1(b.y), vx: r1(b.vx), vy: r1(b.vy), f: r1(b.f), st: (this.dead[b.id]! > 0 ? 8 : 0) | (this.shield[b.id]! > 0 ? 16 : 0), cd: b.cd / ticks(C.shoveCdMs), cd2: 0 })), warn: this.warn.map((w) => ({ c: w.c, u: Math.round(((now - w.from) / (w.at - w.from)) * 100) / 100 })), solid: this.solid.map((s) => s.c), score: this.scores(), hits: { ...this.hits } };
  }
  scores() { return Object.fromEntries(this.ids.map((i) => [i, coffinScore(this.active[i]!, this.hits[i]!)])); }
  override rankKeys() { return Object.fromEntries(this.ids.map((i) => [i, coffinScore(this.active[i]!, this.hits[i]!) - this.hits[i]! * 0.001])); }
}
