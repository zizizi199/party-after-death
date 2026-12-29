import type { MgView, Pid } from '../types.ts';
import type { Rng } from '../rng.ts';
import { type Body, clampX, clampY, dist, heading, Minigame, type MgInput, r1, spawn, steer, ticks } from './base.ts';
import { CFG, TICK_MS, WORLD } from './config.ts';

const C = CFG.chicken, S = TICK_MS / 1000;
/** Cướp Gà. */
export class ChickenGame extends Minigame {
  bodies: Body[]; hold: Record<Pid, number> = {};
  c = { x: 480, y: 320, by: null as Pid | null, fly: 0, dx: 0, dy: 0, ban: null as Pid | null, banT: 0, guard: 0, dir: -1, wind: 0, pull: 0 };
  constructor(ids: Pid[], rng: Rng) { super('chicken', ids, rng); this.bodies = spawn(ids, 0); for (const i of ids) this.hold[i] = 0; }
  get mad() { return this.total * TICK_MS >= C.rageStartsMs; }
  input(id: Pid, m: MgInput) { const b = this.bodies.find((k) => k.id === id); if (!b) return; if (m.t === 'mv') steer(b, m, this.total); if (m.t === 'act') b.act = true; if (m.t === 'dash') b.alt = true; }
  private own(id: Pid | null) { const c = this.c; c.by = id; c.wind = c.pull = 0; c.dir = -1; if (id) { c.guard = ticks(C.guardMs); c.fly = 0; const b = this.bodies.find((k) => k.id === id)!; b.dash = 0; } }
  protected override step() {
    const c = this.c, ms = (this.n - 1) * TICK_MS, d = WORLD.speed * S;
    c.guard = Math.max(0, c.guard - 1); c.banT = Math.max(0, c.banT - 1);
    if (c.by && this.off.has(c.by)) this.own(null);
    if (ms === C.rageStartsMs) this.events.push({ e: 'crazy' });
    if (ms >= C.rageStartsMs && (ms - C.rageStartsMs) % C.rageEveryMs === 0 && c.by) { c.dir = this.rng.int(0, 3); c.wind = ticks(C.windupMs); this.events.push({ e: 'windup' }); }
    for (const b of this.bodies) {
      b.cd = Math.max(0, b.cd - 1); b.cd2 = Math.max(0, b.cd2 - 1); if (this.off.has(b.id)) b.ix = b.iy = 0; heading(b, this.total);
      const mine = c.by === b.id, x = b.x, y = b.y;
      if (b.alt && !b.act && !mine && b.cd2 <= 0) { b.dash = ticks(WORLD.dashMs); b.cd2 = ticks(WORLD.dashCdMs); this.events.push({ e: 'dash', id: b.id }); } b.alt = false;
      if (mine && c.wind <= 0 && c.pull > 0) { const a = (c.dir * Math.PI) / 2; b.x = clampX(b.x + Math.cos(a) * C.pullSpeed * S); b.y = clampY(b.y + Math.sin(a) * C.pullSpeed * S); c.pull--; }
      else if (b.dash > 0) { const k = WORLD.dashDist / ticks(WORLD.dashMs), nx = b.x + Math.cos(b.f) * k, ny = b.y + Math.sin(b.f) * k; b.x = clampX(nx); b.y = clampY(ny); b.dash = b.x !== nx || b.y !== ny ? 0 : b.dash - 1; }
      else { const v = mine ? C.carrySpeed * S : d; b.x = clampX(b.x + b.ix * v); b.y = clampY(b.y + b.iy * v); }
      if (mine && c.wind > 0 && --c.wind === 0) c.pull = ticks(C.pullMs);
      b.vx = (b.x - x) * 20; b.vy = (b.y - y) * 20;
    }
    // Hành động: ném, rồi húc, rồi nhặt. Mỗi nhịp tối đa một lần chuyển trạng thái, xét theo chủ gà lúc đầu pha.
    const owner = c.by, press = this.bodies.filter((b) => b.act); for (const b of this.bodies) b.act = false;
    const o = owner ? this.bodies.find((b) => b.id === owner)! : null; let moved = false;
    if (o && press.includes(o)) { moved = true; this.own(null); const a = o.f; c.x = o.x; c.y = o.y; c.dx = Math.cos(a) * C.throwSpeed * S; c.dy = Math.sin(a) * C.throwSpeed * S; c.fly = ticks(C.throwMs); c.ban = o.id; c.banT = ticks(C.banMs); this.events.push({ e: 'throw', id: o.id }); }
    if (o) {
      const tryers = press.filter((b) => b !== o && b.cd <= 0); for (const b of tryers) { b.cd = ticks(C.hitCdMs); }
      const hit = moved || c.guard > 0 ? null : this.nearest(tryers.filter((b) => dist(b, o) <= C.hitRange), (b) => dist(b, o));
      for (const b of tryers) if (b !== hit) this.events.push({ e: 'swing', id: b.id });
      if (hit) { moved = true; this.own(hit.id); this.events.push({ e: 'bump', id: hit.id, to: o.id, steal: true }); }
    } else if (c.fly <= 0) {
      const g = this.nearest(press.filter((b) => dist(b, c) <= C.pickRadius && !(c.ban === b.id && c.banT > 0)), (b) => dist(b, c));
      if (g) { moved = true; this.own(g.id); this.events.push({ e: 'grab', id: g.id }); }
    }
    if (c.by) { const h = this.bodies.find((b) => b.id === c.by)!; c.x = h.x; c.y = h.y; this.hold[h.id]!++; }
    else if (c.fly > 0 && !(moved && o)) { const nx = c.x + c.dx, ny = c.y + c.dy; c.x = clampX(nx); c.y = clampY(ny); c.fly = c.x !== nx || c.y !== ny ? 0 : c.fly - 1; }
  }
  view(): MgView {
    const c = this.c;
    return { k: 'chicken', ...this.head(), p: this.bodies.map((b) => ({ id: b.id, x: r1(b.x), y: r1(b.y), vx: r1(b.vx), vy: r1(b.vy), f: r1(b.f), st: b.dash > 0 ? 1 : 0, cd: b.cd / ticks(C.hitCdMs), cd2: b.cd2 / ticks(WORLD.dashCdMs) })), c: { x: r1(c.x), y: r1(c.y), by: c.by, fly: c.fly, mad: this.mad, dir: c.dir, pull: c.wind <= 0 && c.pull > 0, ban: c.banT > 0 ? c.ban : null }, score: this.scores() };
  }
  scores() { return { ...this.hold }; }
}
