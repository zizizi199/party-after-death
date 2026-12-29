import { CLUES, type MgEvent, type PortraitView } from '@pad/shared';
import { sfx } from '../../audio.ts';
import { app, live } from '../../store.ts';
import type { Stage } from '../stage.ts';
import { U } from '../units.ts';

/** Truy Nã Nhầm Ma: nhân chứng thấy tấm chân dung, người bắt thấy sáu nghi phạm. */
export class PortraitScene {
  private key = ''; private v: PortraitView | null = null;
  constructor(private s: Stage) {}
  reset() { this.key = ''; this.v = null; }
  private at(i: number): [number, number, number] { return this.s.aspect < 1 ? [((i % 3) - 1) * 2.75, i < 3 ? 1.0 : 3.9, 0.95] : this.s.demo ? [(i - 2.5) * 1.95, 2.45 + (i % 2) * 0.35, 0.92] : [(i - 2.5) * (this.s.small ? 2.45 : 2.75), 3.35 + (i % 2) * 0.35, 1.12]; }
  tap(x: number, y: number) { for (let i = 0; i < 6; i++) { const [a, b, k] = this.at(i); if (Math.abs(x - a) < 1.3 && y > b - 2 * k && y < b + 0.5) { this.choose(i); return; } } }
  /** Người bắt: chốt một nghi phạm, chỉ một lần */
  choose(i: number) { const m = this.v, ss = app.get().session; if (!m || !ss || m.catcher !== this.s.me || m.stage !== 'catch' || m.pick >= 0 || i > 5) return; sfx.gavel(); ss.send({ t: 'choose', v: i }); }
  private body(f: number[], x: number, y: number, k: number, z: number, o: { bad?: number[]; a?: number; hop?: number } = {}) {
    const s = this.s, S = U * k, q = 1 + Math.sin(s.time * 3 + x) * 0.02, P = (n: string, dz: number, tint?: [number, number, number]) => s.batch.push({ z: z + dz, f: n, x, y: y - (o.hop ?? 0), s: S, sy: q, sx: 2 - q, a: o.a, tint });
    s.batch.push({ z: z - 0.01, f: 'shadow.0.0', x, y, s: S }); P(`dd2.${f[2]}.0`, 0.001); P('nghipham.0.0', 0.002); P(`dd1.${f[1]}.0`, 0.003); P(`dd0.${f[0]}.0`, 0.004); P(`dd3.${f[3]}.0`, 0.005);
  }
  play(m: PortraitView, ev: MgEvent[], _dt: number, on: boolean) {
    const s = this.s, demo = !!s.demo, wit = demo ? !m.rows || !!m.target : m.witness === s.me, show = m.stage === 'reveal', t = m.dur - m.left, port = s.aspect < 1; this.v = m; for (const a of s.actors.values()) a.hide = true;
    const key = JSON.stringify([m.pid, m.hints, m.ask, m.pick, m.teams, on]); if (key !== this.key) { if (this.key && m.stage === 'hint' && !wit) { const n = JSON.parse(this.key)[1] as number[][]; if (m.hints.length > n.length) sfx.win2(); } this.key = key; app.set({ mgv: m }); } live.dur = m.dur; live.stage = m.stage; live.holder = null;
    for (const e of ev) { if (e.e === 'round') sfx.call(); if (e.e === 'go') sfx.tick(); if (e.e === 'reveal') { sfx.gavel(); s.shake = 0.12; s.pop(m.got === 3 ? 'Bắt gọn! +3' : m.got === 2 ? 'Đúng nó! +2' : m.pick < 0 ? 'Chưa bắt ai!' : 'Bắt nhầm rồi!', '', 0, port ? -1.6 : -0.4, m.got > 0 ? 'good' : 'bad', 0.1); if (m.got > 0) sfx.coin(); else sfx.sad(); } }
    if (m.rows && (!wit || show)) m.rows.forEach((f, i) => {
      const [x, y, k] = this.at(i), pick = m.pick === i, ans = show && m.answer === i; this.body(f, x, y, k, y, { hop: ans ? Math.abs(Math.sin(t * 9)) * 0.25 : 0, a: show && !ans && !pick ? 0.55 : 1 });
      if (pick) s.batch.push({ z: 20, f: 'cum.0.0', x, y: y - 0.62 * k, s: U * 1.3 }); if (ans) s.mark('ans', 'Nghi phạm!', x, y - 2.05 * k, 'shout'); else if (show && pick) { const d = f.findIndex((v, a) => v !== m.rows![m.answer]![a]); if (d >= 0) s.mark('dif', `Khác ${CLUES[d]![0].toLowerCase()}`, x, y - 2.0 * k, 'far'); }
      if (on && !show) s.mark(`n${i}`, String(i + 1), x + (port ? 0.95 : 0), y + (port ? -0.1 : 0.45), pick ? 'num on' : 'num');
    });
    if (wit && !show && m.target) { const y = port ? 3.2 : 3.35, k = port ? 1.75 : 1.8; s.batch.push({ z: 2, f: 'khunganh.0.0', x: 0, y, s: U * k * 0.92 }); this.body(m.target, 0.05, y - 0.1, k * 0.78, 3); }
    if (demo && !show) for (let i = 0; i < 3; i++) { const h = m.hints[i], x = wit ? 3.4 : (i - 1) * 1.9, y = wit ? -0.7 + i * 1.75 : -0.6; s.batch.push({ z: 30, f: 'banggia.0.0', x, y: y + 0.72, s: U * 1.05, a: h ? 1 : 0.35 }); if (h) s.batch.push({ z: 31, f: `dd${h[0]}.${h[1]}.0`, x: x + [-0.02, -0.03, -0.62, 0.68][h[0]!]!, y: y + 0.1 + [1.25, 0.95, 0.45, 0.85][h[0]!]!, s: U * [0.85, 1.5, 0.95, 0.95][h[0]!]! }); }
    const L: [number, number] = demo ? [-5.3, 4.75] : port ? [-3.1, 5.9] : s.small ? [-8.7, 5.75] : [-8.6, 4.7], R: [number, number] = demo ? [5.3, 4.75] : port ? [3.1, 5.9] : [8.6, 4.7]; s.put(m.witness, L[0], L[1], show ? (m.got > 0 ? 'win' : 'cry') : m.stage === 'hint' ? 'clap' : 'idle', { s: 0.95 }); s.put(m.catcher, R[0], R[1], show ? (m.got > 0 ? 'win' : 'cry') : 'idle', { s: 0.95, dir: -1 });
    if (on) { if (!s.small) s.mark('w', 'Nhân chứng', L[0], L[1] - 1.75, 'far'); s.mark('c', 'Người bắt', R[0], R[1] - 1.75, 'far'); }
    Object.assign(s.aim, { x: 0, y: port ? 0.4 : s.small ? 1.5 : 0.95, h: Math.max(s.small ? 9.6 : 10.8, (port ? 9 : 19) / s.aspect), free: true });
  }
}
