import { type MgEvent, sealCells, type SealView } from '@pad/shared';
import { sfx } from '../../audio.ts';
import { app, live } from '../../store.ts';
import type { Stage } from '../stage.ts';
import { U } from '../units.ts';

const D = 1.32, X0 = -2.64, Y0 = -1.72, xy = (i: number): [number, number] => [X0 + (i % 5) * D, Y0 + Math.floor(i / 5) * D], K = D / (164 * U), RED: [number, number, number] = [1, 0.42, 0.34], BLUE: [number, number, number] = [0.42, 0.62, 1], pt = (i: number): [number, number] | null => (i < 0 ? null : [i % 5, Math.floor(i / 5)]);
/** Đóng Dấu Giành Đất. */
export class SealScene {
  private key = ''; private v: SealView | null = null; private cur = { pid: '', i: -1 }; private hit = false;
  constructor(private s: Stage) {}
  reset() { this.key = ''; this.v = null; this.cur = { pid: '', i: -1 }; this.hit = false; }
  tap(x: number, y: number) { const a = Math.round((x - X0) / D), b = Math.round((y - Y0) / D); if (a >= 0 && a < 5 && b >= 0 && b < 5) this.choose(b * 5 + a); }
  choose(i: number) { const m = this.v, ss = app.get().session; if (!m || !ss || m.stage !== 'plan') return; sfx.click(); this.cur = { pid: m.pid, i }; ss.send({ t: 'choose', v: i }); }
  /** Phím mũi tên: dời góc của mình từng ô */
  nudge(dx: number, dy: number) { const m = this.v; if (!m || m.stage !== 'plan') return; const at = this.cur.pid === m.pid ? this.cur.i : -1; if (at < 0) { this.choose(12); return; } const a = Math.max(0, Math.min(4, (at % 5) + dx)), b = Math.max(0, Math.min(4, Math.floor(at / 5) + dy)); if (b * 5 + a !== at) this.choose(b * 5 + a); }
  play(m: SealView, ev: MgEvent[], _dt: number, on: boolean) {
    const s = this.s, port = s.aspect < 1, show = m.stage === 'stamp', t = m.dur - m.left, team = m.teams[m.mine]!.team, foe = m.teams[1 - m.mine]!.team, col = m.mine ? BLUE : RED; this.v = m; for (const a of s.actors.values()) a.hide = true;
    const key = JSON.stringify([m.pid, m.pins, m.board, on]); if (key !== this.key) { this.key = key; app.set({ mgv: m }); } live.dur = m.dur; live.stage = m.stage; live.holder = null;
    for (const e of ev) { if (e.e === 'round') { sfx.call(); this.hit = false; } if (e.e === 'reveal') { this.hit = false; sfx.whiff(); } }
    const down = show && t > 0.34; if (down && !this.hit) { this.hit = true; sfx.slam(); s.shake = 0.28; const gain = (k: number) => [...m.board].filter((c, i) => c === 'AB'[k] && m.before[i] !== c).length; for (const k of [0, 1]) { const n = gain(k); s.pop(m.areas![k] ? `+${n} ô` : 'Dấu hỏng!', '', (k ? 1 : -1) * (port ? 2 : 6.1), port ? 5.3 : 0.6, m.areas![k] ? (k === m.mine ? 'good' : 'info') : 'bad', 0.1); } }
    const board = show && !down ? m.before : m.board; [...board].forEach((c, i) => { if (c === '.') return; const [x, y] = xy(i), fresh = down && m.before[i] !== c, u = fresh ? Math.min(1, (t - 0.34) / 0.16) : 1; s.batch.push({ z: -20, f: `dau${c}.0.0`, x, y, s: U * K * (fresh ? 1.35 - u * 0.35 : 1) }); });
    // vùng dự kiến của đội mình; quá cỡ thì gạch chéo
    const cells = (p: number[]) => sealCells([pt(p[0]!), pt(p[1]!)]), rect = (p: number[], tint: [number, number, number], a: number) => { const c = cells(p); if (c.size) for (const i of c) s.batch.push({ z: -10, f: 'dukien.0.0', x: xy(i)[0], y: xy(i)[1], s: U * K, tint, a }); else if (p[0]! >= 0 && p[1]! >= 0) { const [a0, b0] = pt(p[0]!)!, [a1, b1] = pt(p[1]!)!; for (let x = Math.min(a0, a1); x <= Math.max(a0, a1); x++) for (let y = Math.min(b0, b1); y <= Math.max(b0, b1); y++) s.batch.push({ z: -10, f: 'ohong.0.0', x: xy(y * 5 + x)[0], y: xy(y * 5 + x)[1], s: U * K }); } };
    if (!show) rect(m.pins, col, 0.8);
    if (show) for (const [k, p] of [[m.mine, m.pins], [1 - m.mine, m.rival ?? [-1, -1]]] as [number, number[]][]) { const c = [...cells(p)]; if (!c.length) continue; const mx = c.reduce((a, i) => a + xy(i)[0], 0) / c.length, my = c.reduce((a, i) => a + xy(i)[1], 0) / c.length, u = Math.min(1, t / 0.34), up = down ? Math.min(1, (t - 0.5) / 0.4) : 0, y = my + 0.4 - (1 - u * u) * 5 - Math.max(0, up) * 5; if (up < 1) s.batch.push({ z: 40 + (k === m.mine ? 1 : 0), f: `condau.${k}.0`, x: mx, y, s: U * (0.75 + Math.sqrt(c.length) * 0.35) }); if (!down) rect(p, k ? BLUE : RED, 0.35); }
    // ghim của hai người trong đội
    const bob = Math.abs(Math.sin(s.time * 5)) * 0.1; if (!show) team.forEach((id, i) => { const p = id === s.me && this.cur.pid === m.pid && this.cur.i >= 0 ? this.cur.i : m.pins[i]!; if (p < 0) return; const own = id === s.me, same = m.pins[0] === m.pins[1], [x, y] = xy(p); s.batch.push({ z: 30 + (own ? 1 : 0), f: 'ghim.0.0', x: x + (same ? (i ? 0.25 : -0.25) : 0), y: y + 0.12 - (own ? bob : 0), s: U * (own ? 1.15 : 0.9), tint: s.tint(id) }); });
    if (!show && on) { const c = cells(m.pins).size, both = m.pins.every((p) => p >= 0); if (both) s.mark('dt', c ? `${c} ô` : 'Xa quá, dấu hỏng!', 0, Y0 - 1.0, c ? 'far yes' : 'shout red'); }
    const place = (id: string, x: number, y: number, dir: number, k: number, ready: boolean) => { const g = m.areas, w = down && g ? (g[k] ? 'win' : 'cry') : ready ? 'clap' : 'idle'; s.put(id, x, y, w, { dir, s: 1.05 }); };
    const px = (k: number, i: number) => (port ? (k ? 1.3 : -3.2) + i * 1.9 : k ? 6.1 : -6.1); team.forEach((id, i) => place(id, px(m.mine, i), port ? 6.7 : 2.0 + i * 2.6, m.mine ? -1 : 1, m.mine, m.pins[i]! >= 0)); foe.forEach((id, i) => place(id, px(1 - m.mine, i), port ? 6.7 : 2.0 + i * 2.6, m.mine ? 1 : -1, 1 - m.mine, false));
    Object.assign(s.aim, { x: 0, y: port ? -0.7 : s.small ? 0.85 : 0.6, h: Math.max(s.small ? 9.4 : 10.8, (port ? 8.6 : 14.6) / s.aspect), free: true });
  }
}
