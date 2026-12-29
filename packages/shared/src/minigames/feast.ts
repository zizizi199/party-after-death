import type { MgView, Pid } from '../types.ts';
import type { Rng } from '../rng.ts';
import { Minigame, type MgInput } from './base.ts';
import { feastDish, feastScore, feastSeat } from './score.ts';

export class FeastGame extends Minigame {
  steps: Record<Pid, number> = {}; dishes: number[] = [0, 1, 2, 3]; score: Record<Pid, number> = {}; delta: Record<Pid, number> = {}; got: Record<Pid, number | null> = {};
  private seen = new Set<Pid>();
  constructor(ids: Pid[], rng: Rng) { super('feast', ids, rng); for (const i of ids) this.score[i] = 0; }
  protected override enter() {
    if (this.stage === 'pick') { this.dishes = this.rng.shuffle([0, 1, 2, 3]); this.steps = {}; this.seen.clear(); if (this.round) this.events.push({ e: 'round' }); return; }
    const st = this.ids.map((i) => (this.seen.has(i) ? this.steps[i] ?? 0 : null)), s = feastScore(this.round, this.dishes, st), g = feastDish(this.round, this.dishes, st);
    this.ids.forEach((id, i) => { this.delta[id] = s[i]!; this.score[id]! += s[i]!; this.got[id] = g[i]!; this.steps[id] = st[i] ?? 0; }); this.events.push({ e: 'reveal' });
  }
  protected override step() { if (this.stage === 'pick') for (const i of this.ids) if (!this.off.has(i)) this.seen.add(i); }
  input(id: Pid, m: MgInput) { if (m.t === 'choose' && this.stage === 'pick' && this.ids.includes(id) && [-1, 0, 1].includes(m.v as number)) this.steps[id] = m.v!; }
  view(id: Pid | null): MgView {
    const show = this.stage === 'reveal';
    return { k: 'feast', ...this.head(), dishes: this.dishes, seat: Object.fromEntries(this.ids.map((p, i) => [p, feastSeat(this.ids.length, i, this.round)])), mine: (id ? this.steps[id] : undefined) ?? null, reveal: show ? { ...this.steps } : null, sum: show ? Object.values(this.steps).reduce((a, b) => a + b, 0) : 0, got: show ? { ...this.got } : null, delta: show ? { ...this.delta } : null, score: { ...this.score } };
  }
  scores() { return { ...this.score }; }
}
