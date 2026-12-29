import type { MgView, Pid } from '../types.ts';
import type { Rng } from '../rng.ts';
import { Minigame, type MgInput } from './base.ts';
import { CFG } from './config.ts';
import { brakeTime } from './score.ts';

/** Vị trí xe tại `ms` kể từ lúc chạy, `at` = mốc phanh (ms) hoặc null. Chỉ để vẽ, không quyết định điểm. */
export function carX(ms: number, at: number | null, slide: number) {
  if (at === null || ms <= at) return ms / 5;
  const u = Math.min(1, (ms - at) / (10 * slide)); return at / 5 + slide * (2 * u - u * u);
}
export class BrakeGame extends Minigame {
  at: Record<Pid, number> = {}; score: Record<Pid, number> = {}; delta: Record<Pid, number> | null = null;
  constructor(ids: Pid[], rng: Rng) { super('brake', ids, rng); for (const i of ids) this.score[i] = 0; }
  get slide() { return CFG.brake.slide[this.round]!; }
  /** Gói phanh gửi trong lúc chạy được nhận trễ tối đa 120 ms đầu pha công bố */
  override accepts(id: string) { return id === this.phaseId || (id === `${this.round}.run` && this.stage === 'reveal' && this.phaseMs < CFG.brake.graceMs); }
  protected override enter() { if (this.stage === 'brief') { this.at = {}; this.delta = null; if (this.round) this.events.push({ e: 'round' }); } if (this.stage === 'run') this.events.push({ e: 'go' }); }
  protected override step() {
    if (this.stage !== 'reveal' || this.delta || this.phaseMs < CFG.brake.graceMs) return;
    this.delta = {};
    for (const id of this.ids) { const t = this.at[id], s = t === undefined ? 0 : t + 5 * this.slide, p = s <= 5 * CFG.brake.edge ? s : 0; this.delta[id] = p; this.score[id]! += p; }
    this.events.push({ e: 'reveal' });
  }
  input(id: Pid, m: MgInput) {
    const rec = this.stage === 'run' ? this.phaseMs : this.stage === 'reveal' ? CFG.brake.windowMs + this.phaseMs : -1;
    if (m.t !== 'brake' || rec < 0 || id in this.at || !this.ids.includes(id) || !Number.isInteger(m.v) || m.v! < 0 || m.v! >= CFG.brake.windowMs) return;
    const t = brakeTime(m.v!, Math.floor(rec)); if (t === null) return;
    this.at[id] = t; this.events.push({ e: 'brake', id });
  }
  view(): MgView { return { k: 'brake', ...this.head(), slide: this.slide, at: { ...this.at }, delta: this.delta && { ...this.delta }, score: { ...this.score } }; }
  scores() { return { ...this.score }; }
}
