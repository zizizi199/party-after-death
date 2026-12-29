import type { ChickenView, MgEvent } from '@pad/shared';
import { sfx } from '../../audio.ts';
import { live } from '../../store.ts';
import type { Stage } from '../stage.ts';
import { U, wx, wy } from '../units.ts';

export class ChickenScene {
  private g = { x: 0, y: 0, z: 0, dir: 1, by: null as string | null, sq: 0, vq: 0, t: 0, warn: 0, fly: 0 };
  constructor(private s: Stage) {}
  reset() { Object.assign(this.g, { x: 0, y: 0, z: 0, by: null, sq: 0, vq: 0, warn: 0, fly: 0 }); }
  play(m: ChickenView, ev: MgEvent[], dt: number, on: boolean) {
    const s = this.s, at = (id: string) => s.actors.get(id);
    for (const e of ev) {
      if (e.e === 'dash') { const a = at(e.id); if (a) { sfx.dash(); a.kick(-4); s.fx.dust(a.x, a.y, 0.85); } }
      else if (e.e === 'bump') { s.bumpFx(e.id, e.to, true); const b = at(e.to); if (b) s.fx.feathers(b.x, b.y, 9); }
      else if (e.e === 'swing') { const a = at(e.id); if (a) { a.lungeT = 0.2; sfx.whiff(); } }
      else if (e.e === 'grab') { const a = at(e.id); if (a) { a.kick(8); sfx.cluck(1.15); s.fx.feathers(a.x, a.y, 3); } }
      else if (e.e === 'throw') { const a = at(e.id); if (a) { a.tossT = 0.26; a.kick(6); sfx.toss(); } }
      else if (e.e === 'crazy') { sfx.crazy(); s.shake = 0.35; } else if (e.e === 'windup') sfx.cluck(1.6);
    }
    live.holder = m.c.by; live.mad = m.c.mad && on;
    for (const b of m.p) {
      const a = at(b.id), hold = m.c.by === b.id; if (!a) continue; s.move(a, b, dt, hold);
      if (hold) { a.sweat -= dt; if (a.sweat < 0 && m.p.some((o) => o.id !== a.id && Math.hypot(o.x - b.x, o.y - b.y) < 170)) { a.sweat = 0.28; s.fx.add('fx.sweat', 2, a.x + a.dir * 0.35, a.y + 0.03, { h: 1.35, fps: 9, s: 0.75, sx: a.dir }); } }
    }
    const mine = m.p.find((b) => b.id === s.me);
    if (mine) { live.cd = mine.cd; live.cd2 = m.c.by === s.me ? 1 : mine.cd2; live.near = !m.c.by && !m.c.fly && m.c.ban !== s.me && Math.hypot(m.c.x - mine.x, m.c.y - mine.y) <= 62; }
    this.bird(m, dt); s.follow(this.g.x, this.g.y);
  }
  private bird(m: ChickenView, dt: number) {
    const c = m.c, g = this.g, s = this.s, x = wx(c.x), y = wy(c.y); g.t += dt;
    if (c.by !== g.by) { g.vq += 9; g.by = c.by; }
    // bay theo cung: đoán độ cao từ số nhịp còn lại
    const fly = c.fly > 0 && !c.by; g.fly = fly ? Math.min(1, g.fly + dt / 0.4) : 0; const z = fly ? Math.sin(g.fly * Math.PI) * 1.1 + 0.5 * (1 - g.fly) : 0;
    if (g.z > 0.1 && z <= 0 && !c.by) { g.vq -= 7; s.fx.dust(x, y, 0.55); }
    if (Math.abs(x - g.x) > 0.02 && !c.by) g.dir = x > g.x ? 1 : -1;
    g.x = x; g.y = y; g.z = z;
    const n = Math.max(1, Math.ceil(dt * 120)); for (let i = 0; i < n; i++) { g.vq += (-g.sq * 380 - g.vq * 15) * (dt / n); g.sq += g.vq * (dt / n); } g.sq = Math.max(-0.4, Math.min(0.45, g.sq));
    const h = c.by ? s.actors.get(c.by) : null, mad = live.mad;
    if (h) {
      const bob = h.anim === 'carry' ? Math.abs(Math.cos((h.t * 15 / 8) * Math.PI * 2)) * 8 * U : 0, top = 188 * U * (1 + h.sq * 0.5) + bob;
      this.draw(h.x + (h.anim === 'carry' ? h.dir * 0.16 : 0), h.y + 0.02, top, `ga.${mad ? 'mad' : 'flap'}.${Math.floor(g.t * (mad ? 20 : 14)) % 6}`, h.dir, true);
      if (c.dir >= 0) { // mũi tên báo hướng gà sắp giật
        const a = (c.dir * Math.PI) / 2, p = c.pull ? 1 : 0.55 + 0.45 * Math.abs(Math.sin(s.time * 14)), d = 1.3 + (c.pull ? 0.3 : 0), dx = Math.cos(a), dy = Math.sin(a) * s.k;
        s.batch.push({ z: 50, f: 'fx.pull.0', x: h.x + dx * d, y: s.toY(h.y) - 0.55 + dy * d, s: U * (c.pull ? 1.1 : 0.85), rot: Math.atan2(dy, dx), a: p });
        if (c.pull && Math.random() < dt * 25) s.fx.dust(h.x, h.y, 0.6);
      }
    } else { const r = Math.floor(g.t * 14); this.draw(x, y, z, fly ? `ga.flap.${r % 6}` : mad ? `ga.mad.${r % 6}` : `ga.calm.${Math.floor(g.t * 7) % 6}`, g.dir, false, fly ? Math.sin(s.time * 13) * 0.5 : 0); }
    if (mad) { g.warn -= dt; if (g.warn < 0) { g.warn = 0.2; const k = Math.random() < 0.5 ? -1 : 1; s.fx.add('fx.steam', 3, x + k * 0.55, y + 0.04, { h: (h ? 188 * U : z) + 0.75, vh: 0.9, vx: k * 1.6, fps: 8, s: 0.9 }); } }
  }
  draw(x: number, y: number, z: number, f: string, dir: number, held = false, rot = 0) {
    const q = this.g.sq, k = U * 0.8, s = this.s;
    if (!held) s.batch.push({ z: -40, f: 'shadow.0.0', x, y: s.toY(y), s: k * Math.max(0.5, 1.05 - z * 0.25) });
    s.batch.push({ z: y + 0.03, f, x, y: s.toY(y) - z, s: k, sx: dir * (1 - q * 0.7), sy: 1 + q, rot, piv: rot ? 70 : 0 });
  }
}
