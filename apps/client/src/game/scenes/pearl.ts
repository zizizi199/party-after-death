import type { MgEvent, PearlView } from '@pad/shared';
import { sfx } from '../../audio.ts';
import { app, live } from '../../store.ts';
import type { Stage } from '../stage.ts';
import { U } from '../units.ts';

const AT: [number, number][] = [[-4.1, 3.45], [0, 3.75], [4.1, 3.45]], SY = 0.05;
/** Ai Nuốt Ngọc: thầy bói ngồi sau quả cầu, ba ma đứng trước, mũi tên bay ngang đầu. */
export class PearlScene {
  private key = ''; private v: PearlView | null = null; private gx = 0; private own = -1;
  constructor(private s: Stage) {}
  reset() { this.key = ''; this.v = null; this.own = -1; }
  tap(x: number, y: number) { const i = AT.findIndex(([a, b]) => Math.abs(x - a) < 1.3 && y > b - 2.2 && y < b + 0.6); if (i >= 0) this.choose(i); }
  /** Ma chỉ tay; thầy bói soi (nhịp một) hoặc chọn bụng để khám */
  choose(i: number) {
    const m = this.v, ss = app.get().session; if (!m || !ss || i > 2) return; const king = m.king === this.s.me;
    if (!king && m.stage.startsWith('pass')) { sfx.click(); ss.send({ t: 'choose', v: i }); }
    if (king && m.stage === 'pass1' && m.scans > 0 && m.scan < 0) { sfx.call(); ss.send({ t: 'scan', v: i }); }
    if (king && m.stage === 'inspect') { sfx.click(); ss.send({ t: 'choose', v: i }); }
  }
  private arrow(i: number, j: number, a: number, big: boolean) {
    const s = this.s, id = this.v!.ghosts[i]!, tint = s.tint(id), k = big ? 1.12 : 1, bob = Math.sin(s.time * 7 + i) * 0.05;
    if (i === j) { s.batch.push({ z: 30 + i, f: 'mui.0.0', x: AT[i]![0], y: AT[i]![1] - 1.85 + bob, s: U * 1.05 * k, a, tint }); return; }
    const d = Math.abs(j - i), dir = Math.sign(j - i); s.batch.push({ z: 30 + i, f: `mui.${d}.0`, x: (AT[i]![0] + AT[j]![0]) / 2 + bob * dir, y: 1.72 - i * 0.44, s: U * (d === 1 ? 1.03 : 1.0) * k, sx: dir * (big ? 0.92 : 1), a, tint });
  }
  play(m: PearlView, ev: MgEvent[], dt: number, on: boolean) {
    const s = this.s, king = m.king === s.me, show = m.stage === 'reveal', t = m.dur - m.left, pass = m.stage.startsWith('pass'); this.v = m;
    const key = JSON.stringify([m.pid, m.to, m.scan, m.scans, m.scanYes, m.guess, on]); if (key !== this.key) { this.key = key; app.set({ mgv: m }); } live.dur = m.dur; live.stage = m.stage; live.holder = null;
    for (const e of ev) { if (e.e === 'round') sfx.call(); if (e.e === 'go') sfx.whiff(); if (e.e === 'warn') sfx.warn(); if (e.e === 'reveal') { sfx.poof(); const o = m.path?.[2] ?? 0, ok = m.guess === o; s.pop(ok ? 'Trúng rồi!' : 'Trượt!', '', 0, SY - 1.9, ok === king ? 'good' : 'bad', 0.62); s.pop('Ngọc đây!', '', AT[o]![0], AT[o]![1] - 1.9, 'info', 0.6); } }
    // thầy bói, bàn và quả cầu
    const win = show && t > 0.6 ? m.guess === m.path?.[2] : null; s.put(m.king, 0, SY, win === null ? (m.stage === 'inspect' ? 'scare' : 'clap') : win ? 'win' : 'cry', { s: 1.12, name: false, ring: false });
    s.batch.push({ z: SY + 0.01, f: 'khan.0.0', x: 0, y: SY - 1.5 * 1.12 - (win ? 0.12 : 0), s: U * 1.12 }); s.batch.push({ z: SY + 0.1, f: 'banboi.0.0', x: 0, y: 1.0, s: U * 1.25 }); s.batch.push({ z: SY + 0.2, f: `cau.${Math.floor(s.time * 4) % 2}.0`, x: 0, y: 0.32, s: U * 1.0 });
    m.ghosts.forEach((id, i) => {
      const [x, y] = AT[i]!, hit = show && t > 0.6, mine = id === s.me; s.put(id, x, y, hit ? (win ? 'cry' : 'win') : pass ? (m.to?.[i] !== null && m.to ? 'clap' : 'idle') : m.stage === 'inspect' ? 'scare' : 'idle', { dir: x > 0 ? -1 : 1 });
      const can = on && ((!king && pass) || (king && (m.stage === 'inspect' || (m.stage === 'pass1' && m.scans > 0 && m.scan < 0)))); if (can) s.mark(`p${i}`, String(i + 1), x - 1.05, y - 0.2, (!king && m.to?.[m.ghosts.indexOf(s.me)] === i) || (king && m.guess === i) ? 'num on' : 'num');
      if ((king || show) && m.guess === i) s.batch.push({ z: 36, f: 'kinh.0.0', x: x + 0.6 + Math.sin(s.time * 4) * 0.06, y: y - 0.75, s: U * 1.5 });
      if (king && m.scan === i) { if (m.scanYes === null) s.mark('soi', 'Đang soi…', x, y - 2.05, 'far'); else if (!show) s.mark('soi', m.scanYes ? 'Lúc soi: có ngọc' : 'Lúc soi: không có', x, y - 2.05, m.scanYes ? 'far yes' : 'far'); }
      if (mine && !show) s.batch.push({ z: 40, f: 'you.0.0', x, y: y + 0.62 + Math.abs(Math.sin(s.time * 5)) * 0.08, s: U * 1.1, rot: Math.PI, tint: [0.4, 0.93, 0.75] });
    });
    // mũi tên: ma thấy cả phe đang chỉ, thầy bói chỉ thấy khi đã khoá
    const last = m.arrows[m.arrows.length - 1]; if (pass && m.to) m.to.forEach((j, i) => { if (j !== null) this.arrow(i, j, m.owner === i ? 1 : 0.8, m.owner === i); }); else if (last && !show) { const u = Math.min(1, t / 0.18); last.forEach((j, i) => this.arrow(i, j, u, m.owner >= 0 && m.path === null && false)); }
    // viên ngọc chạy theo tay người giữ
    let at = m.owner; if (show && m.path) { const p = m.path, u = Math.min(1.999, Math.max(0, (t - 0.05) / 0.27)), k = Math.floor(u), f = u - k; this.gx = AT[p[k]!]![0] + (AT[p[k + 1]!]![0] - AT[p[k]!]![0]) * f * f * (3 - 2 * f); at = p[2]!; } else if (at >= 0) { if (this.own < 0) this.gx = AT[at]![0]; this.gx += (AT[at]![0] - this.gx) * Math.min(1, dt * 11); if (this.own >= 0 && this.own !== at) sfx.jump(); this.own = at; } else this.own = -1;
    if (at >= 0) { const d = Math.min(...AT.map(([x]) => Math.abs(x - this.gx))), y = 3.0 - Math.min(1, d) * 0.9, p = 1 + Math.sin(s.time * 8) * 0.07; s.batch.push({ z: 34, f: 'ngoc.0.0', x: this.gx, y, s: U * 1.05 * p }); }
    Object.assign(s.aim, { x: 0, y: s.aspect < 1 ? 0.2 : s.small ? 0.6 : 0.75, h: Math.max(s.small ? 10.8 : 10.8, 11.4 / s.aspect), free: true });
  }
}
