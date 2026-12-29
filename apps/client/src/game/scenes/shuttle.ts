import type { MgEvent, ShuttleView } from '@pad/shared';
import { sfx } from '../../audio.ts';
import { app, live } from '../../store.ts';
import type { Stage } from '../stage.ts';
import { U } from '../units.ts';

const X = (l: number) => (l - 2) * 2.2, NEAR = 4.45, FAR = 0.45, NET = 2.35;
/** Đá Cầu Qua Mộ: sân mình luôn ở phía dưới, thứ tự làn trái phải giữ nguyên. */
export class ShuttleScene {
  private key = ''; private v: ShuttleView | null = null; private x: Record<string, number> = {}; private n = 0; private left = 0; private kick: Record<string, number> = {}; private drop: { x: number; y: number; t: number } | null = null;
  constructor(private s: Stage) {}
  reset() { this.key = ''; this.v = null; this.x = {}; this.n = 0; this.kick = {}; this.drop = null; }
  tap(x: number, y: number) { const l = Math.round(x / 2.2 + 2); if (l < 0 || l > 4) return; if (y < 1.6 && y > -2) this.choose(l); }
  /** Nhắm ô bên kia cho lần sút tới */
  choose(l: number) { const ss = app.get().session; if (!ss || !this.v || l > 4) return; sfx.click(); ss.send({ t: 'choose', v: l }); }
  toggle() { const ss = app.get().session, q = this.v?.men.find((k) => k.id === this.s.me); if (!ss || !q) return; sfx.click(); ss.send({ t: 'hold', v: q.pass ? 0 : 1 }); }
  play(m: ShuttleView, ev: MgEvent[], dt: number, on: boolean) {
    const s = this.s, Y = (t: number) => (t === m.mine ? NEAR : FAR), b = m.ball, me = m.men.find((q) => q.id === s.me); this.v = m; for (const a of s.actors.values()) a.hide = true;
    const key = JSON.stringify([me?.aim, me?.pass, m.points, b?.n, on]); if (key !== this.key) { this.key = key; app.set({ mgv: m }); } live.dur = m.dur; live.stage = m.stage; live.holder = null; live.cd = me?.cd ?? 0;
    for (const e of ev) {
      if (e.e === 'go') sfx.whiff(); if (e.e === 'kick') { this.kick[e.id] = 0.28; const q = m.men.find((k) => k.id === e.id)!; sfx.bump(e.w === 'smash'); s.fx.hit(X(q.lane), (Y(q.team) - s.cy) / s.k, 0.7); if (e.w === 'smash') { s.shake = 0.18; sfx.cluck(); s.pop('Đập!', '', X(q.lane), Y(q.team) - 2, q.team === m.mine ? 'good' : 'bad'); } else if (e.w === 'pass' && q.team === m.mine) s.pop('Chuyền!', '', X(q.lane), Y(q.team) - 2, 'info'); }
      if (e.e === 'point') { const w = e.v === m.mine; (w ? sfx.win2 : sfx.sad)(); s.shake = 0.15; s.pop(w ? 'Được 1 điểm!' : 'Rơi mất rồi!', '', 0, 1.9, w ? 'good' : 'bad'); this.drop = { x: X(e.lane), y: Y(1 - e.v), t: 0 }; s.fx.dust(X(e.lane), (Y(1 - e.v) - s.cy) / s.k, 1); }
    }
    for (let l = 0; l < 5; l++) s.batch.push({ z: NET, f: `mo.${l % 3}.0`, x: X(l), y: NET, s: U * 1.12 }); for (let l = 0; l < 4; l++) s.batch.push({ z: NET - 0.1, f: 'rau.0.0', x: X(l) + 1.1, y: NET + 0.05, s: U * 0.9 });
    // ô rơi: vòng thu nhỏ dần tới đúng lúc chạm
    if (b) {
      if (b.n !== this.n) { this.n = b.n; this.left = b.left; this.drop = null; } else this.left = Math.max(0, this.left - dt + (b.left - this.left + dt) * Math.min(1, dt * 5)); const u = Math.min(1, 1 - this.left / b.dur), x1 = X(b.lane), y1 = Y(b.to) - 0.15, side = b.kind === 'pass' ? b.to : 1 - b.to, x0 = X(b.from), y0 = b.kind === 'serve' ? NET : Y(side) - 0.15, H = { serve: 2.6, kick: 2.4, pass: 1.8, smash: 0.9 }[b.kind], hot = b.to === m.mine;
      const ring = (k: number, a: number) => s.batch.push({ z: -30, f: 'chon.0.0', x: x1, y: y1, s: k / 118, tint: hot ? [1, 0.45, 0.35] : [0.5, 0.95, 0.8], a }); ring(1.0, 1); ring(1.0 + (1 - u) * 1.9, 0.75); if (b.kind === 'pass') s.batch.push({ z: -29, f: 'dauchan.0.0', x: x1, y: y1, s: U * 1.2 });
      const h = Math.sin(u * Math.PI) * H + (1 - u) * (b.kind === 'serve' ? 0.6 : 0.8) + u * 0.75, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u, dx = x1 - x0, dy = y1 - y0 - Math.cos(u * Math.PI) * Math.PI * H; s.batch.push({ z: -28, f: 'shadow.0.0', x, y, s: U * 0.7 }); if (b.kind === 'smash') s.batch.push({ z: 30, f: 'cauga.0.0', x, y: y - h, s: U * 1.15, sx: dx < 0 ? -1 : 1, rot: dx < 0 ? Math.atan2(-dy, -dx) : Math.atan2(dy, dx) }); else s.batch.push({ z: 30, f: 'caulong.0.0', x, y: y - h, s: U * 1.1, rot: Math.atan2(dy, dx) - Math.PI / 2 });
    }
    if (this.drop) { const d = this.drop; d.t += dt; if (d.t > 1.3) this.drop = null; else s.batch.push({ z: d.y + 0.3, f: 'caulong.0.0', x: d.x + 0.2, y: d.y - Math.max(0, Math.sin(d.t * 9)) * 0.5 * (1 - d.t), s: U * 1.1, rot: 1.9 }); }
    for (const q of m.men) {
      const y = Y(q.team), tw = m.men.find((k) => k !== q && k.team === q.team && k.lane === q.lane), off = tw ? (m.men.indexOf(q) < m.men.indexOf(tw) ? -0.5 : 0.5) : 0, tx = X(q.lane) + off, x = (this.x[q.id] ??= tx), go = Math.abs(tx - x) > 0.12; this.x[q.id] = x + (tx - x) * Math.min(1, dt * 16); this.kick[q.id] = Math.max(0, (this.kick[q.id] ?? 0) - dt); const up = b && b.to === q.team && b.lane === q.lane && this.left < 0.5;
      s.put(q.id, x, y, this.kick[q.id]! > 0 ? 'toss' : go ? 'run' : m.wait ? 'idle' : up ? 'hold' : 'idle', { dir: go ? Math.sign(tx - x) : x > 0 ? -1 : 1, z: y, up: this.kick[q.id]! > 0 ? 0.25 : 0 }); if (q.cd > 0.02) s.bar(x, y - 1.95, 1 - q.cd, 0.62, [1.6, 0.8, 0.4]);
      if (q.team === m.mine) { if (q.aim >= 0) { const own = q.id === s.me, ax = X(q.aim) + (own ? -0.55 : 0.55); s.batch.push({ z: 35, f: 'ghim.0.0', x: ax, y: FAR + 0.42 - Math.abs(Math.sin(s.time * 5 + ax)) * 0.08, s: U * (own ? 0.95 : 0.7), tint: s.tint(q.id), a: own ? 1 : 0.8 }); } if (q.pass) s.mark(`ps${q.id}`, 'Chuyền', x, y - 2.2, 'far yes'); }
      if (q.id === s.me && on) s.batch.push({ z: 40, f: 'you.0.0', x, y: y - (q.cd > 0.02 ? 2.25 : 1.95) - Math.abs(Math.sin(s.time * 5)) * 0.1, s: U * 1.2, tint: [0.4, 0.93, 0.75] });
    }
    if (on) for (let l = 0; l < 5; l++) s.mark(`o${l}`, String(l + 1), X(l) + 0.78, FAR - 0.95, me?.aim === l ? 'num on' : 'num');
    Object.assign(s.aim, { x: 0, y: s.aspect < 1 ? 1.0 : s.small ? 1.35 : 0.95, h: Math.max(s.small ? 9.2 : 10.2, 12.2 / s.aspect), free: true });
  }
}
