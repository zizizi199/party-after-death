import type { MgView, Pid } from '../types.ts';
import type { Rng } from '../rng.ts';
import { Minigame, type MgInput, type Roles } from './base.ts';
import { CFG, type NoodleAsk, TICK_MS } from './config.ts';

const C = CFG.noodles;
/** Ai Chưa Trả Tiền: nhớ khách nào làm gì trong quán phở. */
export class NoodlesGame extends Minigame {
  constructor(ids: Pid[], rng: Rng, roles?: Roles) { super('noodles', ids, rng, roles); }
  asks: NoodleAsk[] = this.rng.shuffle([...C.questions]); come: number[] = []; go: number[] = []; seat: number[] = []; cards: number[] = []; extra = 0; chili = 0; unpaid = 0;
  picks: Record<Pid, number> = {}; score: Record<Pid, number> = Object.fromEntries(this.ids.map((i) => [i, 0])); delta: Record<Pid, number> = {};
  get ask() { return this.asks[this.round]!; }
  get answer() { return { unpaid: this.unpaid, extra: this.extra, chili: this.chili, first: this.come[0]!, last: this.go[this.go.length - 1]! }[this.ask]; }
  protected override enter() {
    if (this.stage === 'watch') {
      const n = C.counts[this.round]!; this.come = this.rng.shuffle([0, 1, 2, 3, 4]).slice(0, n); this.go = this.rng.shuffle(this.come); this.cards = this.rng.shuffle(this.come); this.seat = this.rng.shuffle([0, 1, 2, 3, 4]).slice(0, n);
      [this.extra, this.chili] = this.rng.shuffle(this.come) as [number, number]; this.unpaid = this.rng.pick(this.come); this.picks = {}; this.delta = {}; if (this.round) this.events.push({ e: 'round' });
    } else if (this.stage === 'pick') this.events.push({ e: 'go' });
    else { for (const i of this.ids) { this.delta[i] = this.picks[i] === this.answer ? 1 : 0; this.score[i]! += this.delta[i]!; } this.events.push({ e: 'reveal' }); }
  }
  input(id: Pid, m: MgInput) { if (m.t === 'choose' && this.stage === 'pick' && this.ids.includes(id) && !(id in this.picks) && this.cards.includes(m.v as number)) this.picks[id] = m.v!; }
  /** Trạng thái khách ở mốc `ms`. st: 1 gọi thêm bát, 2 lấy ớt, 4 đang trả tiền. u: mức đi vào 0..1, đi ra 1..2 */
  guests(ms: number) {
    return this.come.map((g, i) => {
      const inAt = i * C.enterEveryMs, outAt = C.leaveAtMs + this.go.indexOf(g) * C.leaveEveryMs, u = ms < inAt ? 0 : ms >= outAt ? 1 + Math.min(1, (ms - outAt) / C.walkMs) : Math.min(1, (ms - inAt) / C.walkMs);
      const st = (g === this.extra && ms >= C.extraAtMs ? 1 : 0) | (g === this.chili && ms >= C.chiliAtMs ? 2 : 0) | (g !== this.unpaid && ms >= C.payAtMs && ms < C.payEndMs ? 4 : 0);
      return { g, seat: this.seat[i]!, u: Math.round(u * 100) / 100, st };
    }).filter((x) => x.u > 0 && x.u < 2);
  }
  view(id: Pid | null): MgView {
    const show = this.stage === 'reveal', ms = this.n * TICK_MS;
    return { k: 'noodles', ...this.head(), guests: this.stage === 'watch' ? this.guests(ms) : [], ask: this.stage === 'watch' ? null : this.ask, cards: this.stage === 'watch' ? [] : this.cards, mine: (id ? this.picks[id] : undefined) ?? -1, answer: show ? this.answer : -1, reveal: show ? { ...this.picks } : null, delta: show ? { ...this.delta } : null, score: { ...this.score } };
  }
  scores() { return { ...this.score }; }
}
