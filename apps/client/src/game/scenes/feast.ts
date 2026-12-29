import { type FeastView, type MgEvent } from '@pad/shared';
import { sfx } from '../../audio.ts';
import { icon } from '../../icons.ts';
import { app, live } from '../../store.ts';
import type { Stage } from '../stage.ts';
import { U } from '../units.ts';

const T = Math.PI / 2, R = 1.62, C0 = -0.26;
const SEAT: [number, number][] = [[0, -2.95], [4.35, 0.55], [0, 5.0], [-4.35, 0.55]];
const VAL = [5, 3, 1, -3];
/** Mâm Cỗ Báo Thủ. */
export class FeastScene {
  private key = ''; private spun = 0; private ate = false; private seats: Record<string, number> = {};
  constructor(private s: Stage) {}
  reset() { this.key = ''; this.spun = 0; this.ate = false; }
  private rot = 0;
  /** Xoay cả bàn để mình luôn ngồi phía dưới, món trước mặt nhìn rõ nhất */
  private at(seat: number) { return SEAT[(((seat + this.rot) % 4) + 4) % 4]!; }
  private dishes(d: number[], turn: number, got: Set<number> | null, eat: number) {
    const s = this.s; for (let i = 0; i < 4; i++) { const a = -T + (i + this.rot) * T + turn, x = Math.cos(a) * R, y = Math.sin(a) * R + C0, taken = got?.has(((i + Math.round(turn / T)) % 4 + 4) % 4), k = taken ? Math.min(1, eat) : 0, ox = Math.cos(a) * k * 1.5, oy = Math.sin(a) * k * 1.1; s.batch.push({ z: 1 + y * 0.1, f: `mon.${d[i]}.0`, x: x + ox, y: s.toY(y + oy) - Math.sin(k * Math.PI) * 0.9, s: U * 0.98 * (1 - k * 0.55), a: k >= 1 ? 0 : 1 }); }
  }
  play(m: FeastView, ev: MgEvent[], dt: number, on: boolean) {
    this.rot = 2 - (m.seat[this.s.me] ?? 2); const s = this.s, ids = Object.keys(m.score), t = m.stage === 'reveal' ? m.dur - m.left : 0;
    const key = JSON.stringify([m.pid, m.mine, m.score, on]); if (key !== this.key) { this.key = key; app.set({ mgv: m }); }
    live.dur = m.dur; live.stage = m.stage; live.holder = null;
    for (const e of ev) { if (e.e === 'reveal') { this.ate = false; this.spun = 0; sfx.call(); for (const id of ids) { const v = m.reveal![id]!, p = this.at(m.seat[id]!); s.pop(v === 0 ? 'Đứng yên' : '', icon(v < 0 ? 'xoay-trai' : v > 0 ? 'xoay-phai' : 'dung-yen'), p[0], s.toY(p[1]) - 1.9, 'info'); } } if (e.e === 'round') { this.spun = 0; sfx.call(); } }
    const go = Math.max(0, Math.min(1, (t - 0.75) / 0.95)), ease = go < 0.5 ? 2 * go * go : 1 - (-2 * go + 2) ** 2 / 2, turn = m.stage === 'reveal' ? m.sum * T * ease + (m.sum === 0 && go > 0 && go < 1 ? Math.sin(t * 40) * 0.03 : 0) : 0;
    if (go > 0 && go < 1 && m.sum) { this.spun -= dt; if (this.spun < 0) { this.spun = 0.09; sfx.tick(); } }
    const eat = Math.max(0, (t - 1.85) / 0.4);
    if (m.stage === 'reveal' && eat > 0.6 && !this.ate) { this.ate = true; for (const id of ids) { const g = m.got?.[id]; if (g === null || g === undefined) continue; const p = this.at(m.seat[id]!), v = VAL[g]!; s.pop(v > 0 ? `+${v}` : `−${-v}`, '', p[0], s.toY(p[1]) - 1.8, v > 0 ? 'good' : 'bad'); if (v < 0) { const a = s.actors.get(id); if (a) { a.burnt = 0; a.kick(9); s.fx.dust(a.x, a.y, 0.9); } } } sfx.coin(); }
    this.dishes(m.dishes, turn, m.stage === 'reveal' ? new Set(ids.map((i) => m.seat[i]!)) : null, eat);
    for (const id of ids) {
      const a = s.actors.get(id); if (!a) continue; const p = this.at(m.seat[id]!); a.hide = false; a.size = 0.92; if (this.seats[id] !== m.seat[id]) { this.seats[id] = m.seat[id]!; a.hop = 1.8; a.vhop = 0; } a.x = p[0]; a.y = p[1]; a.dir = p[0] > 0.1 ? -1 : 1;
      const g = m.got?.[id]; a.play(m.stage === 'pick' ? 'idle' : eat <= 0.6 ? (m.sum === 0 && go > 0 ? 'dizzy' : 'clap') : g === null || g === undefined ? 'idle' : VAL[g]! < 0 ? 'cry' : VAL[g]! >= 3 ? 'win' : 'clap');
    }
    const mine = m.seat[s.me]; if (mine !== undefined && m.stage === 'pick') { const p = this.at(mine); s.batch.push({ z: 40, f: 'you.0.0', x: p[0] - 1.05, y: s.toY(p[1]) - 0.75, s: U * 1.5, rot: -1.57 + Math.sin(s.time * 6) * 0.08, tint: [0.4, 0.93, 0.75] }); }
    Object.assign(s.aim, { x: 0, y: s.small ? 1.3 : 1.15, h: Math.max(s.small ? 9.2 : 10.4, 12 / s.aspect), free: true });
  }
}
