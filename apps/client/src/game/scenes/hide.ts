import type { HideView, MgEvent, Pid } from '@pad/shared';
import { sfx } from '../../audio.ts';
import { app, live } from '../../store.ts';
import type { Stage } from '../stage.ts';
import { U } from '../units.ts';

export const SPOT: [number, number][] = [[-6, 1.3], [0, 1.3], [6, 1.3], [-6, 4.35], [0, 4.35], [6, 4.35]];
const RISE = [1.55, 1.2, 0.9, 1.0, 1.5, 0.85], WAIT = [3, 4, 2.1], KX = -3;
/** Trốn Diêm Vương. */
export class HideScene {
  private key = ''; private gone = new Set<Pid>(); private snd = 0; private v: HideView | null = null;
  constructor(private s: Stage) {}
  reset() { this.key = ''; this.gone.clear(); this.v = null; }
  tap(x: number, y: number) {
    const m = this.v, ss = app.get().session; if (!m || !ss) return; const i = SPOT.findIndex(([a, b]) => Math.abs(x - a) < 1.7 && y > b - 2 && y < b + 0.5); if (i < 0) return; this.choose(i);
  }
  /** Ma thì đổi chỗ trốn; Diêm Vương thì bật tắt chỗ soi, tối đa hai */
  choose(i: number) {
    const m = this.v, ss = app.get().session; if (!m || !ss) return; const king = m.king === this.s.me;
    if (!king && m.stage === 'hide') { sfx.click(); ss.send({ t: 'choose', v: i }); }
    if (king && m.stage === 'hunt') { sfx.click(); const l = m.look.includes(i) ? m.look.filter((k) => k !== i) : [...m.look, i].slice(-2); ss.send({ t: 'set', l }); }
  }
  play(m: HideView, ev: MgEvent[], dt: number, on: boolean) {
    const s = this.s, show = m.stage === 'reveal', t = show ? m.dur - m.left : 0, king = m.king === s.me, ids = Object.keys(m.score), ghosts = ids.filter((i) => i !== m.king); this.v = m;
    const key = JSON.stringify([m.pid, m.mine, m.look, m.free, m.set, on]); if (key !== this.key) { this.key = key; app.set({ mgv: m }); } live.dur = m.dur; live.stage = m.stage; live.holder = null; this.snd -= dt;
    for (const e of ev) { if (e.e === 'round') { this.gone.clear(); sfx.call(); } if (e.e === 'go') { sfx.gavel(); if (m.noisy.length) sfx.warn(); } if (e.e === 'reveal') { sfx.creak(); for (const g of ghosts) { const v = m.reveal?.[g], hit = v === undefined || m.look.includes(v); s.pop(hit ? 'Bị bắt!' : '+1', '', v === undefined ? 0 : SPOT[v]![0] + (ghosts.indexOf(g) - 1) * 0.5, (v === undefined ? 2.6 : SPOT[v]![1]) - 2.7, hit ? 'bad' : 'good', hit ? 0.35 : 1.05); } } }
    // Diêm Vương: nhắm mắt đếm trong lúc cả bọn trốn
    const K = s.actors.get(m.king); if (K) { K.hide = true; K.play(m.stage === 'hide' ? 'blink' : show && t > 1 ? (ghosts.every((g) => m.reveal?.[g] === undefined || m.look.includes(m.reveal[g]!)) ? 'win' : 'cry') : 'clap'); const y = 2.75; s.batch.push({ z: 1.9, f: 'shadow.0.0', x: KX, y, s: U }); s.batch.push({ z: 2, f: K.frame(), x: KX, y, s: U * 1.02 }); s.batch.push({ z: 2.1, f: 'muvua.0.0', x: KX, y: y - 1.55 - (K.anim === 'win' ? Math.max(0, Math.sin((K.t * 11 * Math.PI) / 4)) * 0.3 : 0), s: U * 1.05 }); }
    SPOT.forEach(([x, y], i) => {
      const noisy = m.stage !== 'hide' && m.noisy.includes(i) && !(show && t > 0.4), sh = noisy ? Math.sin(s.time * 46) * 0.09 : 0, opened = show && m.look.includes(i) && t > 0.35, mine = !king && m.mine === i;
      s.batch.push({ z: y - 0.6, f: 'shadow.0.0', x, y: y + 0.04, s: U * 2.4 }); s.batch.push({ z: y, f: `tron.${i}.0`, x: x + sh, y, s: U * 1.08, rot: sh * 0.4, sy: opened ? 0.97 + Math.sin(s.time * 20) * 0.02 : 1 });
      if (noisy) { if (this.snd < 0) { this.snd = 0.22; sfx.poof(); } for (const k of [-1, 1]) s.batch.push({ z: y + 0.2, f: 'fx.pull.0', x: x + k * 1.75, y: y - 1, s: U * 0.6, rot: k > 0 ? 0 : Math.PI, a: 0.6 + 0.4 * Math.sin(s.time * 20) }); }
      if ((king && m.stage === 'hunt' && m.look.includes(i)) || (show && m.look.includes(i))) s.batch.push({ z: y + 0.5, f: 'kinh.0.0', x: x + 0.75 + Math.sin(s.time * 4) * 0.08, y: y - 1.55, s: U * 1.7 });
      if (mine && !show) s.batch.push({ z: 40, f: 'you.0.0', x, y: y - 2.2 - Math.abs(Math.sin(s.time * 5)) * 0.15, s: U * 1.7, tint: [0.4, 0.93, 0.75] });
      if (on && ((!king && m.stage === 'hide') || (king && m.stage === 'hunt'))) s.mark(`h${i}`, String(i + 1), x - 1.5, y - 0.05, mine || (king && m.look.includes(i)) ? 'num on' : 'num');
    });
    ghosts.forEach((id, j) => {
      const a = s.actors.get(id); if (!a) return; a.hide = true; const v = m.reveal?.[id], k = ghosts.filter((q) => m.reveal?.[q] !== undefined && m.reveal[q] === v), off = (k.indexOf(id) - (k.length - 1) / 2) * 0.95;
      if (show && v !== undefined) { // bật lên từ chỗ trốn: bị soi trước, thoát sau
        const hit = m.look.includes(v), u = Math.max(0, Math.min(1, (t - (hit ? 0.35 : 1)) / 0.2)), up = u * RISE[v]! + (u >= 1 ? Math.abs(Math.sin(s.time * 9 + j)) * 0.07 : 0), [x, y] = SPOT[v]!; a.play(hit ? 'scare' : 'win'); if (u > 0) { s.batch.push({ z: y - 0.1, f: a.frame(), x: x + off, y: y - up, s: U * 0.95 }); if (v === 5) s.batch.push({ z: y - 0.05, f: 'rau.0.0', x: x + off, y: y - up - 1.42, s: U * 1 }); } return;
      }
      if (id === s.me && m.mine >= 0) { const [x, y] = SPOT[m.mine]!; a.play('idle'); s.batch.push({ z: y - 0.1, f: a.frame(), x: x + 0.1, y: y - RISE[m.mine]! * 0.72, s: U * 0.9 }); return; } // chỉ máy mình thấy mình thò đầu
      const set = m.set.includes(id) || m.stage !== 'hide', X = WAIT[j]!, Y = [2.45, 3.1, 3.3][j]!; if (set) { if (!this.gone.has(id)) { this.gone.add(id); if (m.stage === 'hide' && id !== s.me) { s.fx.dust(X, (Y - s.cy) / s.k, 1.1); sfx.poof(); } } if (show) { a.play('cry'); s.batch.push({ z: Y, f: a.frame(), x: X, y: Y, s: U * 0.9 }); } return; }
      this.gone.delete(id); a.play('scare'); s.batch.push({ z: Y - 0.01, f: 'shadow.0.0', x: X, y: Y, s: U * 0.9 }); s.batch.push({ z: Y, f: a.frame(), x: X, y: Y, s: U * 0.9, sx: X < 0 ? 1 : -1 }); if (id === s.me) s.batch.push({ z: 40, f: 'you.0.0', x: X, y: Y - 1.75, s: U * 1.4, tint: [0.4, 0.93, 0.75] });
    });
    Object.assign(s.aim, { x: 0, y: s.aspect < 1 ? 1.2 : s.small ? 1.1 : 0.95, h: Math.max(s.small ? 9 : 10.4, 16.6 / s.aspect), free: true });
  }
}
