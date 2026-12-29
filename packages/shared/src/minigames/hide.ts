import type { MgView, Pid } from '../types.ts';
import type { Rng } from '../rng.ts';
import { Minigame, type MgInput, type Roles } from './base.ts';
import { CFG } from './config.ts';
import { hideEscapes } from './score.ts';

const C = CFG.hide, SPOTS = C.spots.length;
/** Trốn Diêm Vương: một người tìm, cả bọn trốn. */
export class HideGame extends Minigame {
  constructor(ids: Pid[], rng: Rng, roles?: Roles) { super('hide', ids, rng, roles); }
  picks: Record<Pid, number> = {}; look: number[] = []; free = 0; caught: Record<Pid, number> = Object.fromEntries(this.ids.map((i) => [i, 0]));
  get king(): Pid { return this.roles.solo ?? this.ids[0]!; }
  get ghosts() { return this.ids.filter((i) => i !== this.king); }
  get need() { return C.teamThreshold[this.ids.length] ?? 5; }
  get noisy() { return Array.from({ length: SPOTS }, (_, s) => (this.ghosts.filter((g) => this.picks[g] === s).length >= C.noiseAt ? s : -1)).filter((s) => s >= 0); }
  protected override enter() {
    if (this.stage === 'hide') { this.picks = {}; this.look = []; if (this.round) this.events.push({ e: 'round' }); return; }
    if (this.stage === 'hunt') { this.events.push({ e: 'go' }); return; }
    this.free += hideEscapes(this.ghosts.map((g) => this.picks[g] ?? null), this.look); for (const g of this.ghosts) if (this.picks[g] === undefined || this.look.includes(this.picks[g]!)) this.caught[g]!++; this.events.push({ e: 'reveal' });
  }
  input(id: Pid, m: MgInput) {
    const ok = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < SPOTS;
    if (m.t === 'choose' && this.stage === 'hide' && this.ghosts.includes(id) && ok(m.v)) this.picks[id] = m.v;
    if (m.t === 'set' && this.stage === 'hunt' && id === this.king && Array.isArray(m.l) && m.l.length <= C.searches && m.l.every(ok) && new Set(m.l).size === m.l.length) this.look = [...m.l];
  }
  view(id: Pid | null): MgView {
    const show = this.stage === 'reveal', king = id === this.king;
    return { k: 'hide', ...this.head(), king: this.king, mine: (id ? this.picks[id] : undefined) ?? -1, noisy: this.stage === 'hide' ? [] : this.noisy, look: king || show ? [...this.look] : [], reveal: show ? { ...this.picks } : null, set: this.stage === 'hide' ? this.ghosts.filter((g) => g in this.picks) : [], free: this.free, need: this.need, max: this.ghosts.length * CFG.hide.rounds, score: this.scores() };
  }
  scores() { const max = this.ghosts.length * (this.round + (this.stage === 'reveal' ? 1 : 0)); return Object.fromEntries(this.ids.map((i) => [i, i === this.king ? max - this.free : this.free])); }
  override rankKeys() { const win = this.free >= this.need; return Object.fromEntries(this.ids.map((i) => [i, Number((i === this.king) !== win)])); }
}
