import type { Rng } from '../rng.ts';
import type { MgView, Pid } from '../types.ts';
import { Minigame, type MgInput, type Roles, ticks } from './base.ts';
import { CFG, TICK_MS } from './config.ts';
import { shuttleHit } from './score.ts';
import { Stepper } from './stepper.ts';

const C = CFG.shuttle;
interface Kicker { id: Pid; team: number; lane: number; ready: number; touch: number; aim: number; pass: boolean }
export interface Birdie { n: number; to: number; lane: number; from: number; kind: 'serve' | 'kick' | 'smash' | 'pass'; t0: number; at: number; only: number | null }
/** Đá Cầu Qua Mộ: mỗi bên hai người, năm làn. Đỡ được thì sút, hoặc chuyền cho bạn đập nhanh hơn. */
export class ShuttleGame extends Minigame {
  teams: Pid[][]; p: Kicker[]; ball: Birdie | null = null; points = [0, 0]; wait = 0; private serve: number; private alt = 0; private seq = 0; steps = new Stepper(C.stepMs);
  constructor(ids: Pid[], rng: Rng, roles: Roles = {}) {
    super('shuttle', ids, rng, roles); this.teams = roles.teams ?? [ids.slice(0, 2), ids.slice(2)]; this.serve = rng.int(0, 1);
    this.p = this.teams.flatMap((t, k) => t.map((id, i) => ({ id, team: k, lane: i ? 3 : 1, ready: 0, touch: 0, aim: 2, pass: false })));
  }
  protected override enter() { this.throwIn(); }
  private fly(to: number, lane: number, from: number, kind: Birdie['kind'], ms: number, only: number | null = null) { this.ball = { n: ++this.seq, to, lane, from, kind, t0: this.total, at: this.total + ticks(ms), only }; }
  private throwIn() { this.p.forEach((q, i) => Object.assign(q, { lane: i % 2 ? 3 : 1, ready: 0, touch: 0, pass: false })); this.steps.clear(); this.fly(this.serve, 2, 2, 'serve', C.flightMs); this.serve = 1 - this.serve; this.events.push({ e: 'go' }); }
  input(id: Pid, m: MgInput) {
    const q = this.p.find((k) => k.id === id); if (!q) return;
    if (m.t === 'steer' && [-1, 0, 1].includes(m.v as number)) this.steps.press(id, m.v as number, this.total); if (m.t === 'choose' && Number.isInteger(m.v) && m.v! >= 0 && m.v! < C.lanes) q.aim = m.v!; if (m.t === 'hold' && (m.v === 0 || m.v === 1)) q.pass = m.v === 1;
  }
  protected override step() {
    const now = this.total; for (const q of this.p) { const d = this.steps.take(q.id, now, this.off.has(q.id)); if (d && !this.wait) q.lane = Math.max(0, Math.min(C.lanes - 1, q.lane + d)); }
    if (this.wait) { if (--this.wait === 0) this.throwIn(); return; } const b = this.ball; if (!b || now < b.at) return;
    const side = this.p.filter((q) => q.team === b.to), i = shuttleHit(b.lane, side.map((q) => [q.lane, q.ready, q.touch]), now, b.only, this.alt++ % 2);
    if (i === null) { this.points[1 - b.to]!++; this.ball = null; this.wait = ticks(C.restartMs); this.events.push({ e: 'point', v: 1 - b.to, lane: b.lane }); return; }
    const q = side[i]!, mate = side[1 - i]!; q.touch++; q.ready = now + ticks(C.cooldownMs);
    if (q.pass && b.kind !== 'pass') { q.pass = false; this.fly(q.team, mate.lane, q.lane, 'pass', C.passMs, 1 - i); this.events.push({ e: 'kick', id: q.id, w: 'pass' }); }
    else { const smash = b.kind === 'pass'; this.fly(1 - q.team, q.aim, q.lane, smash ? 'smash' : 'kick', smash ? C.smashMs : C.flightMs); this.events.push({ e: 'kick', id: q.id, w: smash ? 'smash' : 'kick' }); }
  }
  view(id: Pid | null): MgView {
    const mine = Math.max(0, this.teams.findIndex((t) => id && t.includes(id))), b = this.ball, now = this.total;
    return { k: 'shuttle', ...this.head(), mine, men: this.p.map((q) => ({ id: q.id, team: q.team, lane: q.lane, cd: Math.max(0, q.ready - now) / ticks(C.cooldownMs), aim: q.team === mine ? q.aim : -1, pass: q.team === mine && q.pass })), ball: b && { n: b.n, to: b.to, lane: b.lane, from: b.from, kind: b.kind, dur: ((b.at - b.t0) * TICK_MS) / 1000, left: ((b.at - now) * TICK_MS) / 1000, only: b.only === null ? null : this.p.filter((q) => q.team === b.to)[b.only]!.id }, points: [...this.points], wait: (this.wait * TICK_MS) / 1000, teams: this.teams.map((t, k) => ({ team: t, pts: this.points[k]! })), score: this.scores() };
  }
  scores() { return Object.fromEntries(this.p.map((q) => [q.id, this.points[q.team]!])); }
}
