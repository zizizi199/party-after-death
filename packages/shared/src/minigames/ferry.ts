import type { MgView, Pid } from '../types.ts';
import type { Rng } from '../rng.ts';
import { Minigame, type MgInput } from './base.ts';
import { CFG } from './config.ts';
import { ferryScore } from './score.ts';

export class FerryGame extends Minigame {
  picks: Record<Pid, number> = {}; score: Record<Pid, number> = {}; delta: Record<Pid, number> = {};
  constructor(ids: Pid[], rng: Rng) { super('ferry', ids, rng); for (const i of ids) this.score[i] = 0; }
  get boats() { return CFG.ferry.byPlayers[this.ids.length]!; }
  protected override enter() {
    if (this.stage === 'pick') { this.picks = {}; this.delta = {}; if (this.round) this.events.push({ e: 'round' }); return; }
    const s = ferryScore(this.ids.map((i) => this.picks[i] ?? null)); this.ids.forEach((id, i) => { this.delta[id] = s[i]!; this.score[id]! += s[i]!; }); this.events.push({ e: 'reveal' });
  }
  input(id: Pid, m: MgInput) { if (m.t === 'choose' && this.stage === 'pick' && this.ids.includes(id) && Number.isInteger(m.v) && m.v! >= 0 && m.v! < 3) this.picks[id] = m.v!; }
  view(id: Pid | null): MgView {
    const show = this.stage === 'reveal', n = (b: number) => Object.values(this.picks).filter((p) => p === b).length;
    return { k: 'ferry', ...this.head(), boats: this.boats, mine: (id ? this.picks[id] : undefined) ?? -1, reveal: show ? { ...this.picks } : null, sunk: show ? this.boats.flatMap((b, i) => (n(i) > b[0] ? [i] : [])) : [], delta: show ? { ...this.delta } : null, score: { ...this.score } };
  }
  scores() { return { ...this.score }; }
}
