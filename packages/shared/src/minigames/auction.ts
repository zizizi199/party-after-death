import type { Rng } from '../rng.ts';
import type { MgView, Pid } from '../types.ts';
import { Minigame, type MgInput, type Roles } from './base.ts';
import { CFG } from './config.ts';
import { auctionSplit } from './score.ts';

const C = CFG.auction;
/** Đấu Giá Kiếp Sau: xu đã đặt là mất, dù thắng hay thua. Điểm tính theo nửa điểm để chia đôi không lẻ. */
export class AuctionGame extends Minigame {
  values: number[]; wallet: Record<Pid, number> = {}; bid: Record<Pid, number> = {}; half = { solo: 0, team: 0 }; won = 0;
  constructor(ids: Pid[], rng: Rng, roles?: Roles) { super('auction', ids, rng, roles); this.values = rng.shuffle([...C.values]); for (const i of ids) this.wallet[i] = i === this.king ? C.soloCoins : C.teamCoinsEach; }
  get king(): Pid { return this.roles.solo ?? this.ids[0]!; }
  get crew() { return this.ids.filter((i) => i !== this.king); }
  protected override enter() {
    if (this.stage === 'bid') { this.bid = {}; if (this.round) this.events.push({ e: 'round' }); return; }
    const s = this.bid[this.king] ?? 0, t = this.crew.map((i) => this.bid[i] ?? 0), [a, b] = auctionSplit(this.values[this.round]!, s, t) as [number, number];
    this.half.solo += a; this.half.team += b; this.won = Math.sign(a - b); for (const i of this.ids) this.wallet[i]! -= this.bid[i] ?? 0; this.events.push({ e: 'reveal' });
  }
  input(id: Pid, m: MgInput) { if (m.t === 'choose' && this.stage === 'bid' && this.ids.includes(id) && Number.isInteger(m.v) && m.v! >= 0 && m.v! <= this.wallet[id]!) this.bid[id] = m.v!; }
  view(id: Pid | null): MgView {
    const show = this.stage === 'reveal', king = id === this.king, all = Object.fromEntries(this.ids.map((i) => [i, this.bid[i] ?? 0]));
    // Đồng đội thấy giá của nhau; bên kia chỉ thấy khi đã khoá
    return { k: 'auction', ...this.head(), king: this.king, crew: this.crew, values: this.values, wallet: { ...this.wallet }, bids: show ? all : id ? Object.fromEntries((king ? [id] : this.crew).map((i) => [i, all[i]!])) : {}, solo: this.half.solo / 2, team: this.half.team / 2, won: show ? this.won : null, score: this.scores() };
  }
  scores() { return Object.fromEntries(this.ids.map((i) => [i, (i === this.king ? this.half.solo : this.half.team) / 2])); }
}
