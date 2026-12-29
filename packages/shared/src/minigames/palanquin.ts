import type { Rng } from '../rng.ts';
import type { MgView, Pid } from '../types.ts';
import { Minigame, type MgInput, type Roles, ticks } from './base.ts';
import { CFG, TICK_MS } from './config.ts';
import { palanquinScore } from './score.ts';
import { Stepper } from './stepper.ts';

const C = CFG.palanquin, FRONT = (i: number) => ticks(C.firstFrontMs + i * C.intervalMs), BACK = (i: number) => FRONT(i) + ticks(C.backDelayMs), SHOW = (i: number) => FRONT(i) - ticks(C.showMs);
export interface Litter { team: Pid[]; at: [number, number]; got: [number, number]; tilt: number; worst: number; flip: boolean; pts: number; perfect: number; flips: number; last: number }
/** Kiệu Cưới Chạy Trốn: hai người khiêng hai đầu, mỗi đầu qua cổng ở một thời điểm riêng. team[0] là đầu trước. */
export class PalanquinGame extends Minigame {
  cars: Litter[]; gates: [number, number][] = []; gate = 0; steps = new Stepper(C.stepMs);
  constructor(ids: Pid[], rng: Rng, roles: Roles = {}) {
    super('palanquin', ids, rng, roles); this.cars = (roles.teams ?? [ids.slice(0, 2), ids.slice(2)]).map((team) => ({ team, at: [2, 2], got: [-1, -1], tilt: 0, worst: 0, flip: false, pts: 0, perfect: 0, flips: 0, last: -1 }));
    let a = 2; for (let i = 0; i < C.gates; i++) { let f = rng.int(0, 4), b = rng.int(Math.max(0, f - C.maxGap), Math.min(4, f + C.maxGap)); if (i === 0) { f = rng.pick([1, 3]); b = f; } if (f === a && b === f) f = b = (f + rng.int(1, 4)) % 5; this.gates.push([f, b]); a = f; }
  }
  input(id: Pid, m: MgInput) { if (m.t === 'steer' && [-1, 0, 1].includes(m.v as number) && this.ids.includes(id)) this.steps.press(id, m.v as number, this.total); }
  /** Cổng đang hiện, hoặc -1 */
  get shown() { return this.gate < C.gates && this.total >= SHOW(this.gate) ? this.gate : -1; }
  protected override step() {
    const t = this.total, g = this.gate, on = this.shown >= 0;
    this.cars.forEach((c, k) => {
      c.team.forEach((id, i) => { const d = c.flip ? 0 : this.steps.take(id, t, this.off.has(id)); if (d) c.at[i as 0 | 1] = Math.max(0, Math.min(4, c.at[i as 0 | 1] + d)); });
      const bad = Math.abs(c.at[0] - c.at[1]) > C.maxGap; c.tilt = bad ? c.tilt + 1 : 0;
      if (!on) { c.tilt = Math.min(c.tilt, 1); return; } c.worst = Math.max(c.worst, c.tilt * TICK_MS);
      if (c.worst >= C.tiltMs && !c.flip) { c.flip = true; c.flips++; this.events.push({ e: 'gate', v: k, p: -1 }); }
      if (t === FRONT(g)) c.got[0] = c.at[0]; if (t === BACK(g)) { c.got[1] = c.at[1]; const p = palanquinScore(this.gates[g]!, c.got, c.worst); c.pts += p; if (p === 3) c.perfect++; c.last = p; if (!c.flip) this.events.push({ e: 'gate', v: k, p }); else c.at = [2, 2]; c.flip = false; c.worst = c.tilt = 0; c.got = [-1, -1]; }
    });
    if (g < C.gates && t === FRONT(g)) this.events.push({ e: 'go' }); if (g < C.gates && t === BACK(g)) this.gate++;
  }
  view(id: Pid | null): MgView {
    const mine = Math.max(0, this.cars.findIndex((c) => id && c.team.includes(id))), g = this.gate, s = (n: number) => Math.round((n - this.total) * TICK_MS) / 1000;
    return { k: 'palanquin', ...this.head(), mine, gate: g, gates: C.gates, target: this.shown >= 0 ? this.gates[g]! : null, front: g < C.gates ? s(FRONT(g)) : 99, back: g < C.gates ? s(BACK(g)) : 99, got: [...this.cars[mine]!.got], tilt: Math.min(1, (this.cars[mine]!.tilt * TICK_MS) / C.tiltMs), teams: this.cars.map((c) => ({ team: c.team, at: [...c.at], flip: c.flip, pts: c.pts, perfect: c.perfect })), score: this.scores() };
  }
  scores() { return Object.fromEntries(this.cars.flatMap((c) => c.team.map((i) => [i, c.pts]))); }
  override rankKeys() { return Object.fromEntries(this.cars.flatMap((c) => c.team.map((i) => [i, c.pts * 1e4 + c.perfect * 100 - c.flips]))); }
}
