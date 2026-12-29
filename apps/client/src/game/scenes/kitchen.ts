import type { KitchenView, MgEvent } from '@pad/shared';
import { sfx } from '../../audio.ts';
import { app, live } from '../../store.ts';
import type { Stage } from '../stage.ts';
import { U } from '../units.ts';

interface Fly { k: number; x0: number; y0: number; x1: number; y1: number; t: number }
/** Bếp Âm Dương: đi chợ bên trái, băng chuyền ở giữa, nồi phở bên phải. */
export class KitchenScene {
  private key = ''; private fly: Fly[] = []; private q: { k: number; x: number }[] = []; private smoke = 0; private order = -9;
  constructor(private s: Stage) {}
  reset() { this.key = ''; this.fly = []; this.q = []; this.smoke = 0; this.order = -9; }
  play(m: KitchenView, ev: MgEvent[], dt: number, on: boolean) {
    const s = this.s, port = s.aspect < 1, kx = port ? 0.6 : 1, X = (x: number) => x * kx, chef = m.chef === s.me, swap = m.stage === 'swap', cook = m.order >= 0 && !swap; for (const a of s.actors.values()) a.hide = true;
    const key = JSON.stringify([m.pid, m.order, m.recipe, m.need, m.step, m.queue, m.stun, m.served, m.ping, m.teams, on]); if (key !== this.key) { this.key = key; app.set({ mgv: m }); } live.dur = m.dur; live.stage = m.stage; live.holder = null; live.cd = m.cd; live.cd2 = m.left2;
    const SLOT = [X(-0.55), X(-2.5)], by = 2.75, pot: [number, number] = [X(3.6), 3.55], bin: [number, number] = [X(6.5), 3.7];
    for (const e of ev) {
      if (e.e === 'round') sfx.call(); if (e.e === 'go') { sfx.gavel(); } if (e.e !== 'cook' || e.v !== m.mine) continue; const head = this.q[0];
      if (e.w === 'send') sfx.whiff(); if (e.w === 'take' && head) { this.fly.push({ k: head.k, x0: head.x, y0: by - 0.3, x1: pot[0], y1: pot[1] - 1.1, t: 0 }); sfx.splash(); } if (e.w === 'trash' && head) { this.fly.push({ k: head.k, x0: head.x, y0: by - 0.3, x1: bin[0], y1: bin[1] - 0.6, t: 0 }); sfx.toss(); }
      if (e.w === 'wrong') { this.smoke = 1; sfx.boom(); s.shake = 0.25; s.pop('Nhầm món!', '', pot[0], pot[1] - 2.9, 'bad'); } if (e.w === 'serve') { sfx.win(); s.pop(m.last === 4 ? 'Hoàn hảo! +4' : `Giao món! +${m.last}`, '', pot[0], pot[1] - 2.9, 'good'); s.fx.coins(pot[0], (pot[1] - s.cy) / s.k, 10); }
    }
    if (m.order !== this.order) { this.order = m.order; this.q = []; }
    // món trên băng chuyền trượt dần về phía đầu bếp
    this.q = m.queue.map((k, i) => { const old = this.q.find((o) => o.k === k); return { k, x: old ? old.x : X(-4.6) + i * 0 }; }); this.q.forEach((o, i) => { o.x += (SLOT[i]! - o.x) * Math.min(1, dt * 9); });
    s.batch.push({ z: 2, f: 'bang.0.0', x: X(-1.5), y: by + 0.12, s: U * 1.08, sx: kx }); SLOT.forEach((x) => s.batch.push({ z: 2.05, f: 'ocho.0.0', x, y: by - 0.12, s: U })); this.q.forEach((o, i) => s.batch.push({ z: 2.1 + (1 - i) * 0.01, f: `tp.${o.k}.0`, x: o.x, y: by - 0.08 - Math.abs(Math.sin(s.time * 5 + i)) * 0.05, s: U * 1.05 }));
    // người đi chợ
    s.put(m.seller, X(-5.9), 3.55, swap ? 'clap' : cook && m.queue.length < 2 && !m.served ? 'toss' : 'idle', { s: 1.1 }); if (on && !swap) s.mark('se', 'Đi chợ', X(-5.9), 1.45, m.seller === s.me ? 'far yes' : 'far');
    s.put(m.chef, pot[0], 2.75, m.stun ? 'dizzy' : m.served ? 'win' : cook ? 'clap' : 'idle', { s: 1.1, z: 1.5, ring: false, name: false }); s.batch.push({ z: 1.6, f: 'mubep.0.0', x: pot[0], y: 2.75 - 1.5 * 1.1 - (m.served ? 0.1 : 0), s: U * 1.05 }); if (on && !swap) s.mark('ch', 'Nấu', pot[0] + (port ? 1.1 : 1.4), 1.75, chef ? 'far yes' : 'far');
    s.batch.push({ z: 2.9, f: 'shadow.0.0', x: pot[0], y: pot[1], s: U * 2.3 }); s.batch.push({ z: 3, f: 'noipho.0.0', x: pot[0] + (m.stun ? Math.sin(s.time * 50) * 0.05 : 0), y: pot[1], s: U * 1.12 }); s.batch.push({ z: 2.95, f: 'thungrac.0.0', x: bin[0], y: bin[1], s: U * (port ? 1 : 1.2) });
    if (m.step > 0 || m.served) for (let i = 0; i < 3; i++) { const u = (s.time * 0.6 + i / 3) % 1; s.batch.push({ z: 3.2, f: 'bong.0.0', x: pot[0] + (i - 1) * 0.5, y: pot[1] - 1.1 - u * 0.5, s: U * (0.6 + u), a: 1 - u }); }
    this.smoke = Math.max(0, this.smoke - dt * 1.1); if (this.smoke > 0) for (let i = 0; i < 2; i++) s.batch.push({ z: 20, f: 'khoi.0.0', x: pot[0] + (i - 0.5) * 0.9, y: pot[1] - 0.9 - (1 - this.smoke) * 1.4 - i * 0.3, s: U * (0.8 + (1 - this.smoke) * 0.6), a: Math.min(1, this.smoke * 2) });
    this.fly = this.fly.filter((f) => (f.t += dt * 4) < 1); for (const f of this.fly) s.batch.push({ z: 21, f: `tp.${f.k}.0`, x: f.x0 + (f.x1 - f.x0) * f.t, y: f.y0 + (f.y1 - f.y0) * f.t - Math.sin(f.t * Math.PI) * 1.4, s: U * (1.05 - f.t * 0.3), rot: f.t * 5 });
    if (s.demo && m.recipe) m.recipe.forEach((k, i) => { const x = pot[0] + (i - 1) * 1.45, y = -1.15; s.batch.push({ z: 30, f: 'banggia.0.0', x, y: y + 0.55, s: U * (i === m.step ? 1.5 : 1.2), tint: i < m.step ? [0.5, 0.95, 0.78] : undefined }); s.batch.push({ z: 31, f: `tp.${k}.0`, x, y: y - 0.02, s: U * (i === m.step ? 0.72 : 0.56) }); });
    // đầu bếp nhắc món
    if (m.ping >= 0) { const x = pot[0] - (port ? 1.3 : 1.7), y = 1.7; s.batch.push({ z: 30, f: 'banggia.0.0', x, y: y + 0.5, s: U * 1.5 }); s.batch.push({ z: 31, f: `tp.${m.ping}.0`, x, y: y - 0.1, s: U * 0.72 * (1 + Math.sin(s.time * 12) * 0.08) }); }
    if (swap && on) s.mark('sw', m.round ? 'Xong hai hiệp!' : 'Đổi vai cho nhau!', 0, 0.6, 'shout');
    Object.assign(s.aim, { x: 0, y: port ? 1.0 : s.small ? 1.35 : 0.95, h: Math.max(s.small ? 9.4 : 10.4, (port ? 9.6 : 15) / s.aspect), free: true });
  }
}
