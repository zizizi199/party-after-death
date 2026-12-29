import type { Rng } from '../rng.ts';
import type { MgView, Pid } from '../types.ts';
import { Minigame, type MgInput, type Roles } from './base.ts';
import { CFG } from './config.ts';
import { fanGuard, fanSaved, fanValid } from './score.ts';

const C = CFG.fan;
/** Quạt Bay Chợ Ma: quỷ gió chia ba luồng gió vào ba quầy, ba chủ quán chạy sang đỡ. */
export class FanGame extends Minigame {
  constructor(ids: Pid[], rng: Rng, roles?: Roles) { super('fan', ids, rng, roles); }
  pos: number[] = [0, 1, 2]; plan: (number | null)[] = [null, null, null]; power: number[] | null = null; saved = 0; last = 0;
  get king(): Pid { return this.roles.solo ?? this.ids[0]!; }
  get crew() { return this.ids.filter((i) => i !== this.king); }
  get strong() { return this.power ? this.power.indexOf(Math.max(...this.power)) : -1; }
  protected override enter() {
    if (this.stage === 'aim') { this.power = null; this.plan = [null, null, null]; if (this.round) this.events.push({ e: 'round' }); }
    if (this.stage === 'brace') { this.power ??= this.rng.pick([[3, 0, 0], [0, 3, 0], [0, 0, 3], [2, 1, 0], [2, 0, 1], [1, 2, 0], [0, 2, 1], [1, 0, 2], [0, 1, 2]]); this.events.push({ e: 'warn' }); }
    if (this.stage === 'reveal') { const g = fanGuard(this.pos, this.plan); this.last = fanSaved(this.power!, g); this.saved += this.last; this.pos = this.plan.map((v, i) => v ?? this.pos[i]!); this.events.push({ e: 'reveal' }); }
  }
  input(id: Pid, m: MgInput) {
    if (m.t === 'set' && id === this.king && this.stage === 'aim' && Array.isArray(m.l) && fanValid(m.l)) this.power = [...m.l];
    const i = this.crew.indexOf(id); if (m.t === 'choose' && i >= 0 && this.stage === 'brace' && Number.isInteger(m.v) && m.v! >= 0 && m.v! <= 2 && Math.abs(m.v! - this.pos[i]!) <= 1) this.plan[i] = m.v!;
  }
  view(id: Pid | null): MgView {
    const king = id === this.king, show = this.stage === 'reveal';
    return { k: 'fan', ...this.head(), king: this.king, crew: this.crew, pos: [...this.pos], plan: !king && this.stage === 'brace' ? [...this.plan] : null, power: king || show ? this.power && [...this.power] : null, strong: this.stage === 'aim' ? -1 : this.strong, saved: this.saved, last: show ? this.last : -1, need: C.teamTarget, score: this.scores() };
  }
  scores() { const all = 3 * (this.round + (this.stage === 'reveal' ? 1 : 0)); return Object.fromEntries(this.ids.map((i) => [i, i === this.king ? all - this.saved : this.saved])); }
  override rankKeys() { const w = this.saved >= C.teamTarget; return Object.fromEntries(this.ids.map((i) => [i, Number((i === this.king) !== w)])); }
}
