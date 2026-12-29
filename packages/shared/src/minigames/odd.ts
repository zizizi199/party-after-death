import type { MgView, Pid } from '../types.ts';
import type { Rng } from '../rng.ts';
import { Minigame, type MgInput, type Roles } from './base.ts';
import { CFG } from './config.ts';

const C = CFG.odd;
/** Ma Giả: tìm con ma khác một chi tiết. */
export class OddGame extends Minigame {
  constructor(ids: Pid[], rng: Rng, roles?: Roles) { super('odd', ids, rng, roles); }
  order: number[] = this.rng.shuffle([0, 1, 2, 3, 4, 5]); odd = 0; picks: Record<Pid, number> = {}; score: Record<Pid, number> = Object.fromEntries(this.ids.map((i) => [i, 0])); delta: Record<Pid, number> = {};
  get count() { return C.count[this.round]!; }
  get open() { return this.stage === 'reveal' || this.phaseMs < C.visibleMs[this.round]!; }
  /** Đặc điểm khác của từng cửa, -1 là ma thường */
  get looks() { return Array.from({ length: this.count }, (_, i) => (i === this.odd ? this.order[this.round]! : -1)); }
  protected override enter() {
    if (this.stage === 'show') { this.odd = this.rng.int(0, this.count - 1); this.picks = {}; this.delta = {}; if (this.round) this.events.push({ e: 'round' }); return; }
    for (const i of this.ids) { this.delta[i] = this.picks[i] === this.odd ? 1 : 0; this.score[i]! += this.delta[i]!; } this.events.push({ e: 'reveal' });
  }
  input(id: Pid, m: MgInput) { if (m.t === 'choose' && this.stage === 'show' && this.ids.includes(id) && !(id in this.picks) && Number.isInteger(m.v) && m.v! >= 0 && m.v! < this.count) this.picks[id] = m.v!; }
  view(id: Pid | null): MgView {
    const show = this.stage === 'reveal';
    // Cửa đã đóng thì không gửi hình nữa, để không ai đọc lại được từ dữ liệu
    return { k: 'odd', ...this.head(), n: this.count, open: this.open, looks: this.open ? this.looks : null, mine: (id ? this.picks[id] : undefined) ?? -1, answer: show ? this.odd : -1, reveal: show ? { ...this.picks } : null, delta: show ? { ...this.delta } : null, score: { ...this.score } };
  }
  scores() { return { ...this.score }; }
}
