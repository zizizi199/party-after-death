import type { Rng } from '../rng.ts';
import type { MgView, Pid } from '../types.ts';
import { Minigame, type MgInput, type Roles, ticks } from './base.ts';
import { CFG, TICK_MS } from './config.ts';
import { kitchenScore } from './score.ts';

const C = CFG.kitchen;
type Do = 'take' | 'trash' | 'serve' | null;
interface Crew { team: Pid[]; queue: number[]; step: number; wrong: number; trash: number; served: boolean; stun: number; cd: number; act: Do; send: number; ping: number; pingAt: number; pts: number; done: number; last: number }
/** Bếp Âm Dương: người đi chợ gửi nguyên liệu, đầu bếp nhận theo đúng thứ tự công thức. */
export class KitchenGame extends Minigame {
  crews: Crew[]; recipes: number[][]; order = -1;
  constructor(ids: Pid[], rng: Rng, roles: Roles = {}) {
    super('kitchen', ids, rng, roles); this.recipes = Array.from({ length: C.rounds * C.orders }, () => rng.shuffle([0, 1, 2, 3]).slice(0, 3));
    this.crews = (roles.teams ?? [ids.slice(0, 2), ids.slice(2)]).map((team) => ({ team, queue: [], step: 0, wrong: 0, trash: 0, served: false, stun: 0, cd: 0, act: null, send: -1, ping: -1, pingAt: -99, pts: 0, done: 0, last: -1 }));
  }
  seller(c: Crew) { return c.team[this.round % 2]!; }
  chef(c: Crew) { return c.team[1 - (this.round % 2)]!; }
  /** Đơn đang làm trong hiệp này, -1 là đang chuẩn bị */
  get now() { return this.stage === 'cook' ? Math.min(C.orders - 1, Math.floor((this.n * TICK_MS - C.prepMs) / C.orderMs)) : -1; }
  get recipe() { return this.recipes[this.round * C.orders + Math.max(0, this.order)]!; }
  private clean() { for (const c of this.crews) Object.assign(c, { queue: [], step: 0, wrong: 0, trash: 0, served: false, stun: 0, cd: 0, act: null, send: -1, ping: -1, last: -1 }); }
  protected override enter() { this.order = -1; this.clean(); this.events.push({ e: this.stage === 'swap' ? 'reveal' : 'round' }); }
  input(id: Pid, m: MgInput) {
    const c = this.crews.find((k) => k.team.includes(id)); if (!c || this.stage !== 'cook' || this.order < 0) return; const v = m.v;
    if (id === this.seller(c)) { if (m.t === 'choose' && Number.isInteger(v) && v! >= 0 && v! < 4) c.send = v!; return; }
    if (m.t === 'act') c.act = 'take'; if (m.t === 'brake') c.act = 'trash'; if (m.t === 'dash') c.act = 'serve';
    if (m.t === 'scan' && Number.isInteger(v) && v! >= 0 && v! < 4 && this.total - c.pingAt >= ticks(500)) { c.ping = v!; c.pingAt = this.total; }
  }
  protected override step() {
    if (this.stage !== 'cook') return; const o = this.n * TICK_MS < C.prepMs ? -1 : this.now; if (o !== this.order) { this.order = o; this.clean(); this.events.push({ e: 'go' }); }
    if (o < 0) return; const r = this.recipe;
    this.crews.forEach((c, i) => {
      const ev = (w: 'take' | 'wrong' | 'trash' | 'serve' | 'send') => this.events.push({ e: 'cook', v: i, w }); c.stun = Math.max(0, c.stun - 1); c.cd = Math.max(0, c.cd - 1); if (this.total - c.pingAt > ticks(1500)) c.ping = -1;
      // bếp làm trước rồi mới nhận hàng gửi thêm, mỗi nhịp một việc
      const a = c.act; c.act = null;
      if (a && !c.stun && !c.served) {
        if (a === 'serve' && c.step === 3) { c.served = true; c.last = kitchenScore(c.step, c.wrong, c.trash, true); c.pts += c.last; c.done++; c.queue = []; ev('serve'); }
        if (a === 'trash' && c.queue.length) { c.queue.shift(); c.trash++; ev('trash'); }
        if (a === 'take' && c.queue.length && c.step < 3) { if (c.queue.shift() === r[c.step]) { c.step++; ev('take'); } else { c.wrong++; c.stun = ticks(C.stunMs); ev('wrong'); } }
      }
      if (c.send >= 0 && !c.cd && c.queue.length < C.buffer && !c.served) { c.queue.push(c.send); c.cd = ticks(C.sendCdMs); ev('send'); } c.send = -1;
    });
  }
  view(id: Pid | null): MgView {
    const k = Math.max(0, this.crews.findIndex((c) => id && c.team.includes(id))), c = this.crews[k]!, chef = this.chef(c) === id, live = this.order >= 0 && this.stage === 'cook', t = this.n * TICK_MS;
    // Người đi chợ chỉ thấy món cần tiếp theo, đầu bếp thấy cả công thức
    return { k: 'kitchen', ...this.head(), mine: k, seller: this.seller(c), chef: this.chef(c), order: this.order, orders: C.orders, left2: live ? (C.prepMs + (this.order + 1) * C.orderMs - t) / 1000 : Math.max(0, C.prepMs - t) / 1000, recipe: chef && live ? this.recipe : null, need: live && c.step < 3 && !c.served ? this.recipe[c.step]! : -1, step: c.step, queue: [...c.queue], stun: c.stun > 0, cd: c.cd / ticks(C.sendCdMs), clean: !c.wrong && !c.trash, served: c.served, last: c.last, ping: c.ping, teams: this.crews.map((q) => ({ team: q.team, pts: q.pts, done: q.done, step: q.step, served: q.served })), score: this.scores() };
  }
  scores() { return Object.fromEntries(this.crews.flatMap((c) => c.team.map((i) => [i, c.pts]))); }
  override rankKeys() { return Object.fromEntries(this.crews.flatMap((c) => c.team.map((i) => [i, c.pts * 100 + c.done]))); }
}
