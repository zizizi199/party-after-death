import { type FerryView, type MgEvent } from '@pad/shared';
import { sfx } from '../../audio.ts';
import { app, live } from '../../store.ts';
import type { Stage } from '../stage.ts';
import { U } from '../units.ts';

export const BOAT_X = [-5.1, 0, 5.1]; const BY = 1.05, DOCK = 4.3, HALF = [130, 175, 250];
/** Tranh Đò Đầu Thai. */
export class FerryScene {
  private key = ''; private from: Record<string, [number, number]> = {}; private wet = new Set<number>(); private came = 1;
  constructor(private s: Stage) {}
  tap(x: number, y: number) { const i = y > -1.5 && y < 2.8 ? BOAT_X.findIndex((b) => Math.abs(x - b) < 2.5) : -1; if (i >= 0) app.get().session?.send({ t: 'choose', v: i }); }
  reset() { this.key = ''; this.came = 1; this.wet.clear(); }
  private boats(m: FerryView | null, t: number, seat?: (i: number, x: number, y: number, rot: number, sink: number) => void) {
    const s = this.s; for (let i = 0; i < 3; i++) {
      const sunk = m?.sunk.includes(i) ?? false, k = sunk ? Math.max(0, t - 0.95) : 0, sink = Math.min(1.7, k * k * 5), gone = m?.stage === 'reveal' && !sunk ? Math.max(0, t - 1.35) ** 2 * 9 : 0;
      const come = this.came ** 2 * 7, bob = Math.sin(s.time * 2 + i * 1.7) * 0.05, load = seat && t > 0.45 ? 0.08 : 0, x = BOAT_X[i]! + (i === 0 ? -1 : 1) * come * 1.3 + (i === 0 ? -gone : gone), y = BY + bob + load + sink, rot = Math.sin(s.time * 1.4 + i) * 0.02 + (sunk ? Math.min(0.5, k * 0.9) * (i % 2 ? 1 : -1) : 0), a = Math.max(0, 1 - Math.max(0, sink - 0.75) * 1.6);
      s.batch.push({ z: -10 + i * 0.1, f: `thuyen.${i}sau.0`, x, y, s: U, rot, a }); seat?.(i, x, y, rot, sink); s.batch.push({ z: -10 + i * 0.1 + 0.06, f: `thuyen.${i}.0`, x, y, s: U, rot, a });
      if (sunk && t > 0.95 && !this.wet.has(i)) { this.wet.add(i); sfx.splash(); s.shake = 0.2; for (const d of [-0.9, 0.2, 1.1]) s.fx.add('fx.splash', 4, x + d * (HALF[i]! / 170), (BY - s.cy) / s.k + 0.25, { fps: 7, s: 1.15, z: 6, life: 0.7 }); }
    }
  }
  play(m: FerryView, ev: MgEvent[], dt: number, on: boolean) {
    const s = this.s, ids = Object.keys(m.score), t = m.stage === 'reveal' ? m.dur - m.left : 0;
    const key = JSON.stringify([m.pid, m.mine, m.score, on]); if (key !== this.key) { this.key = key; app.set({ mgv: m }); }
    live.dur = m.dur; live.stage = m.stage; live.holder = null;
    for (const e of ev) { if (e.e === 'reveal') { sfx.jump(); this.wet.clear(); for (const i of ids) { const a = s.actors.get(i); if (a) this.from[i] = [a.x, s.toY(a.y)]; } for (const i of ids) { const d = m.delta?.[i] ?? 0, b = m.reveal?.[i]; if (b !== undefined) s.pop(d ? `+${d}` : 'Chìm!', '', BOAT_X[b]! + this.slot(m, b, i), BY - 1.9, d ? 'good' : 'bad', 1); } } if (e.e === 'round') { this.came = 1; sfx.call(); } }
    if (m.stage === 'pick') this.came = Math.max(0, this.came - dt * 2.4);
    for (const [j, id] of ids.entries()) {
      const a = s.actors.get(id); if (!a) continue; const hx = (j - (ids.length - 1) / 2) * 2.5, hy = (DOCK - s.cy) / s.k; a.hide = false; a.size = 0.86;
      if (m.stage === 'pick' || m.reveal?.[id] === undefined) { a.x += (hx - a.x) * Math.min(1, dt * 8); a.y = hy; a.rot = 0; a.dir = hx < 0 ? 1 : -1; a.play(m.stage === 'pick' ? 'idle' : 'cry'); } else a.hide = true;
    }
    this.boats(m, t, m.stage === 'reveal' ? (i, x, y, rot, sink) => {
      for (const id of ids) {
        if (m.reveal?.[id] !== i) continue; const a = s.actors.get(id); if (!a) continue; const tx = x + this.slot(m, i, id), u = Math.min(1, t / 0.5), [fx, fy] = this.from[id] ?? [0, DOCK], bad = m.sunk.includes(i);
        a.play(u < 1 ? 'run' : bad ? 'scare' : 'win'); const X = fx + (tx - fx) * u, Y = fy + (y - 0.12 - fy) * u - Math.sin(u * Math.PI) * 1.7; if (u >= 1 && a.dir2 !== 1) { a.dir2 = 1; a.kick(-8); } if (u < 1) a.dir2 = 0;
        s.batch.push({ z: u < 1 ? 30 : -10 + i * 0.1 + 0.03, f: a.frame(), x: X, y: Y, s: U * (0.86 - u * 0.08), sx: (tx > fx ? 1 : -1) * (1 - a.sq * 0.7), sy: 1 + a.sq, rot: u < 1 ? 0 : rot, a: Math.max(0, 1 - Math.max(0, sink - 0.95) * 2) });
      }
    } : undefined);
    if (m.stage === 'pick' && m.mine >= 0) s.batch.push({ z: 40, f: 'you.0.0', x: BOAT_X[m.mine]!, y: BY - 1.15 - Math.abs(Math.sin(s.time * 5)) * 0.18, s: U * 1.7, tint: [0.4, 0.93, 0.75] });
    const sunkAt = m.stage === 'reveal' && m.sunk.length && t > 0.8 && t < 1.6 ? BOAT_X[m.sunk[0]!]! : null;
    Object.assign(s.aim, sunkAt !== null && s.aspect > 1.2 ? { x: sunkAt * 0.55, y: 0.9, h: Math.max(7, 11 / s.aspect), speed: 6 } : { x: 0, y: s.aspect < 1 ? 1.4 : 2.05, h: Math.max(s.small ? 9.4 : 10, 15.6 / s.aspect), free: true });
  }
  private slot(m: FerryView, b: number, id: string) { const g = Object.keys(m.reveal ?? {}).filter((k) => m.reveal![k] === b), n = g.length; return (g.indexOf(id) - (n - 1) / 2) * Math.min(1.0, (HALF[b]! * 2 * U * 0.78) / Math.max(1, n)); }
}
