import { CFG, type MgEvent, type PalanquinView } from '@pad/shared';
import { sfx } from '../../audio.ts';
import { app, live } from '../../store.ts';
import type { Stage } from '../stage.ts';
import { U } from '../units.ts';

const C = CFG.palanquin, YF = 0.95, YB = 4.55, SPEED = (YB - YF) / (C.backDelayMs / 1000), laneX = (l: number) => (l - 2) * 1.7, POLE = 400 * U;
/** Cổng ở xa thì trôi chậm như nhìn phối cảnh, để thấy trọn 2,5 giây báo trước; tới gần thì đúng tốc độ thật */
const far = (t: number) => (t < 0.5 ? t * SPEED : 0.5 * SPEED + (t - 0.5) * 1.15);
/** Kiệu Cưới Chạy Trốn: cầu gỗ nhìn từ trên, cổng trôi xuống, đầu trước qua trước rồi tới đầu sau. */
export class PalanquinScene {
  private key = ''; private x = [0, 0]; private fr = 99; private road = 0; private gone: { y: number; t: [number, number]; ok: boolean[] } | null = null; private last: [number, number] | null = null; private gate = 0; private got = [-1, -1]; private flip = 0; private hop = 0;
  constructor(private s: Stage) {}
  reset() { this.key = ''; this.x = [0, 0]; this.fr = 99; this.gone = this.last = null; this.gate = 0; this.got = [-1, -1]; this.flip = this.hop = 0; }
  private row(y: number, t: readonly [number, number], me: number, on: boolean, ok: (boolean | null)[]) {
    const s = this.s, team = this.team; if (y < -7 || y > 8) return;
    for (let l = 0; l < 5; l++) {
      const f = l === t[0], b = l === t[1], x = laneX(l); if (!f && !b) { s.batch.push({ z: y, f: 'rao.0.0', x, y: y + 0.1, s: U * 1.12 }); continue; }
      const put = (i: number, dx: number, sx: number) => { const own = i === me && ok[i] === null, r = ok[i]; s.batch.push({ z: -20, f: 'khe.0.0', x: x + dx, y, s: U * 1.08 * (own ? 1 + Math.sin(s.time * 9) * 0.05 : 1), sx, tint: r === false ? [0.75, 0.35, 0.4] : r ? [0.45, 0.95, 0.75] : s.tint(team[i]!) }); if (on) s.mark(`k${i}`, i ? 'Sau' : 'Trước', x + dx, y, own ? 'far yes' : 'far'); };
      if (f && b) { put(0, -0.4, 0.52); put(1, 0.4, 0.52); } else put(f ? 0 : 1, 0, 1);
    }
  }
  private team: string[] = [];
  play(m: PalanquinView, ev: MgEvent[], dt: number, on: boolean) {
    const s = this.s, T = m.teams[m.mine]!, me = T.team.indexOf(s.me), run = m.stage === 'play' && on; this.team = T.team; for (const a of s.actors.values()) a.hide = true;
    const key = JSON.stringify([m.gate, m.teams, m.target, on]); if (key !== this.key) { this.key = key; app.set({ mgv: m }); } live.dur = m.dur; live.stage = m.stage; live.holder = null;
    for (const e of ev) {
      if (e.e === 'go') sfx.whiff(); if (e.e !== 'gate' || e.v !== m.mine) continue;
      if (e.p < 0) { this.flip = 1; sfx.boom(); s.shake = 0.35; s.pop('Lật kiệu!', '', 0, 1.2, 'bad'); } else { s.pop(e.p === 3 ? 'Êm ru! +3' : e.p ? '+1' : 'Trật cả hai!', '', 0, 1.1, e.p === 3 ? 'good' : e.p ? 'info' : 'bad'); if (e.p === 3) { sfx.win2(); s.fx.coins(0, (2.8 - s.cy) / s.k, 8); } else if (e.p) sfx.coin(); else sfx.sad(); }
    }
    // mốc giờ chạy mượt giữa hai nhịp máy chủ
    if (m.gate !== this.gate) { if (this.last) this.gone = { y: YF - this.fr * SPEED, t: this.last, ok: [this.got[0] === this.last[0], this.got[1] === this.last[1]] }; this.gate = m.gate; this.fr = m.front; this.last = null; } this.fr = Math.abs(this.fr - m.front) > 0.15 ? m.front : this.fr - dt + (m.front - this.fr + dt) * Math.min(1, dt * 6); if (m.target) this.last = m.target; if (m.got[0]! >= 0) this.got[0] = m.got[0]!; this.got[1] = T.at[1]!;
    if (run) this.road = (this.road + dt * SPEED) % 0.92; for (let i = -14; i < 14; i++) s.batch.push({ z: -50, f: 'van.0.0', x: 0, y: i * 0.92 + this.road, s: U * 1.9, sy: 0.42 });
    if (m.target) { const y = YF - far(this.fr), p = m.front <= 0; this.row(y, m.target, me, on, [p && m.got[0]! >= 0 ? m.got[0] === m.target[0] : null, null]); } if (this.gone) { this.gone.y += dt * SPEED; this.row(this.gone.y, this.gone.t, -1, false, this.gone.ok); if (this.gone.y > 8) this.gone = null; }
    // hai người khiêng, đòn khiêng, kiệu và cô dâu
    for (const i of [0, 1]) { const tx = laneX(T.at[i]!); if (Math.abs(tx - this.x[i]!) > 0.8 && run) this.hop = 1; this.x[i] = this.x[i]! + (tx - this.x[i]!) * Math.min(1, dt * 15); } this.hop = Math.max(0, this.hop - dt * 5); this.flip = Math.max(0, this.flip - dt * 0.8);
    const [a, b] = this.x as [number, number], gap = Math.abs(T.at[0]! - T.at[1]!), bad = gap > C.maxGap || m.tilt > 0, jog = run ? Math.abs(Math.sin(s.time * 11)) * 0.07 : 0, mx = (a + b) / 2, my = (YF + YB) / 2 - 0.35 - jog, dx = b - a, dy = YB - YF, L = Math.hypot(dx, dy), rot = -Math.atan2(dx, dy);
    T.team.forEach((id, i) => { const X = this.x[i]!, Y = i ? YB : YF, d = T.at[i]! - (X / 1.7 + 2); s.put(id, X, Y, T.flip ? 'dizzy' : bad ? 'scare' : run ? 'carry' : 'hold', { s: 0.95, dir: Math.abs(d) > 0.1 ? Math.sign(d) : i ? -1 : 1, z: i ? 6 : 1, up: jog }); if (id === s.me && on) s.batch.push({ z: 42, f: 'you.0.0', x: X, y: Y + (i ? 0.85 : -1.75) + Math.abs(Math.sin(s.time * 5)) * 0.08, s: U * 1.25, rot: i ? Math.PI : 0, tint: [0.4, 0.93, 0.75] }); });
    s.batch.push({ z: 2, f: 'don.0.0', x: mx, y: my + 0.05, s: U * 1.0, sy: L / POLE + 0.04, rot }); s.batch.push({ z: 1.9, f: 'shadow.0.0', x: mx, y: my + 1.0, s: U * 1.8 });
    const wob = bad ? Math.sin(s.time * 34) * 0.07 : 0, f = this.flip, kr = rot * 0.55 + wob + (f ? Math.sin(f * Math.PI) * 1.9 : 0); s.batch.push({ z: 3, f: 'kieu.0.0', x: mx, y: my + 0.25, s: U * 1.12, rot: kr });
    s.batch.push({ z: 3.1, f: `codau.${bad || f ? 1 : 0}.0`, x: mx + kr * 0.4 + (f ? Math.sin(f * 7) * 0.8 : 0), y: my + 0.28 - (f ? Math.sin(f * Math.PI) * 2.6 : bad ? 0.12 : 0), s: U * 0.98, rot: f * 6 });
    if (bad && !T.flip) { s.mark('lech', 'Lệch quá!', mx, my - 1.75, 'shout red'); s.bar(mx, my - 1.15, m.tilt, 1.1, [1.6, 0.42, 0.35]); }
    // người mình cần sang bên nào thì chỉ bên đó
    if (on && me >= 0 && m.target && !T.flip) { const passed = me ? false : m.front <= 0, d = m.target[me]! - T.at[me]!; if (d && !passed) s.batch.push({ z: 43, f: 'fx.pull.0', x: this.x[me]! + Math.sign(d) * (1.15 + Math.sin(s.time * 12) * 0.08), y: (me ? YB : YF) - 0.65, s: U * 0.72, rot: d < 0 ? Math.PI : 0, tint: [0.4, 1.3, 1] }); }
    Object.assign(s.aim, { x: 0, y: s.aspect < 1 ? 0.4 : s.small ? 0.7 : 0.35, h: Math.max(s.small ? 10.4 : 11, 9.4 / s.aspect), free: true });
  }
}
