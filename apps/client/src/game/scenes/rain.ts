import { cellPos, type MgEvent, type RainView } from '@pad/shared';
import { sfx } from '../../audio.ts';
import { live } from '../../store.ts';
import type { Stage } from '../stage.ts';
import { U, wx, wy } from '../units.ts';

/** Mưa Quan Tài. */
export class RainScene {
  private open: { c: number; t: number }[] = []; private squash = new Map<string, number>(); private land = new Map<number, number>();
  constructor(private s: Stage) {}
  reset() { this.open = []; this.squash.clear(); this.land.clear(); }
  private box(c: number, st: number, z = 0, a = 1, sq = 0) { const s = this.s, p = cellPos(c), x = wx(p.x), y = wy(p.y); s.batch.push({ z: y + 0.55 + z * 0.4, f: `hom.${c % 3}.${st}`, x, y: s.toY(y) + 0.56 - z, s: U * 1.02, sx: 1 - sq * 0.6, sy: 1 + sq, a }); }
  play(m: RainView, ev: MgEvent[], dt: number, on: boolean) {
    const s = this.s, at = (id: string) => s.actors.get(id);
    for (const e of ev) {
      if (e.e === 'bump') s.bumpFx(e.id, e.to, false);
      else if (e.e === 'swing') { const a = at(e.id); if (a) { a.lungeT = 0.2; sfx.whiff(); } }
      else if (e.e === 'warn') sfx.warn();
      else if (e.e === 'land') { const p = cellPos(e.v); this.land.set(e.v, 0.3); s.shake = Math.max(s.shake, 0.16); sfx.slam(); for (const d of [-0.8, 0.8]) s.fx.dust(wx(p.x) + d, wy(p.y) + 0.8, 1, d); }
      else if (e.e === 'open') { const p = cellPos(e.v); this.open.push({ c: e.v, t: 0 }); s.fx.dust(wx(p.x), wy(p.y) + 0.6, 0.9); sfx.creak(); }
      else if (e.e === 'squash') { this.squash.set(e.id, 0.65); const a = at(e.id); if (a) { s.pop('−2 giây', '', a.x, s.toY(a.y) - 1.2, 'bad'); a.flash = 1; } sfx.squash(); if (e.id === s.me) s.freeze = 0.08; }
      else if (e.e === 'spawn') { const a = at(e.id); if (a) { a.hop = 2.4; a.vhop = 0; } }
    }
    for (const [k, t] of this.land) if (t - dt <= 0) this.land.delete(k); else this.land.set(k, t - dt);
    // vùng cảnh báo: khung cam đúng cỡ vùng sát thương, bóng tím co dần, quan tài hiện dần từ trên
    for (const w of m.warn) {
      const p = cellPos(w.c), x = wx(p.x), y = s.toY(wy(p.y)), u = Math.min(1, w.u);
      s.batch.push({ z: -44, f: 'cb-vien.0.0', x, y, s: U, a: 0.75 + 0.25 * Math.sin(s.time * (10 + u * 18)) }); s.batch.push({ z: -43, f: 'cb-bong.0.0', x, y, s: U * (0.35 + 0.65 * u) });
      if (u > 0.72) this.box(w.c, 0, ((1 - u) / 0.28) ** 1 * 7, Math.min(1, (u - 0.72) * 9));
    }
    for (const c of m.solid) { const l = this.land.get(c) ?? 0; this.box(c, 0, 0, 1, l > 0 ? -Math.sin((l / 0.3) * Math.PI) * 0.28 : 0); }
    for (const o of this.open) { o.t += dt; this.box(o.c, 1, o.t * 0.3, Math.max(0, 1 - o.t * 2.4)); } this.open = this.open.filter((o) => o.t < 0.42);
    for (const b of m.p) {
      const a = at(b.id); if (!a) continue; const q = this.squash.get(b.id) ?? 0;
      if (b.st & 8) { if (q > 0) { this.squash.set(b.id, q - dt); a.hide = true; s.batch.push({ z: a.y + 0.9, f: `${a.char}.hurt.1`, x: a.x + a.dir * 0.5, y: s.toY(a.y) + 0.5, s: U, sx: 1.5 * a.dir, sy: 0.24, a: Math.min(1, q * 3) }); } else a.hide = true; a.x = wx(b.x); a.y = wy(b.y); continue; }
      this.squash.delete(b.id); s.move(a, b, dt); if (b.st & 16) a.hide = Math.floor(s.time * 12) % 3 === 0;
    }
    const me = m.p.find((b) => b.id === s.me); if (me) { live.cd = me.cd; live.cd2 = 0; } live.near = false; live.holder = null; void on; s.follow(0, 0);
  }
}
