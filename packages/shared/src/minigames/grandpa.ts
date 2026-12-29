import type { Rng } from '../rng.ts';
import type { MgView, Pid } from '../types.ts';
import { Minigame, type MgInput, type Roles, ticks } from './base.ts';
import { CFG, TICK_MS } from './config.ts';
import { grandpaCatch } from './score.ts';

const C = CFG.grandpa;
/** Đừng Đánh Thức Cụ: ba cháu giữ nút để lấy bánh, cụ có sáu lần mở mắt. */
export class GrandpaGame extends Minigame {
  hand: Record<Pid, boolean> = {}; heard: Record<Pid, number> = {}; bank: Record<Pid, number> = {}; prog: Record<Pid, number> = {}; stun: Record<Pid, number> = {}; hit: Record<Pid, boolean> = {}; caught = 0;
  eye: 'sleep' | 'warn' | 'open' = 'sleep'; at = 0; cd = 0; wakes: number = C.awakenings; private call = false;
  constructor(ids: Pid[], rng: Rng, roles?: Roles) { super('grandpa', ids, rng, roles); for (const i of ids) { this.hand[i] = this.hit[i] = false; this.heard[i] = -99; this.bank[i] = this.prog[i] = this.stun[i] = 0; } }
  get king(): Pid { return this.roles.solo ?? this.ids[0]!; }
  get kids() { return this.ids.filter((i) => i !== this.king); }
  get total34() { return this.kids.reduce((s, i) => s + this.bank[i]!, 0); }
  input(id: Pid, m: MgInput) { if (id === this.king) { if (m.t === 'act') this.call = true; return; } if (m.t === 'hold' && this.kids.includes(id)) { this.hand[id] = m.v === 1; this.heard[id] = this.total; } }
  protected override step() {
    for (const i of this.kids) if (this.off.has(i) || (this.total - this.heard[i]!) * TICK_MS > C.inputMs) this.hand[i] = false; // mất tín hiệu thì coi như đã nhả tay
    this.cd = Math.max(0, this.cd - 1);
    if (this.eye === 'warn' && --this.at <= 0) { this.eye = 'open'; this.at = ticks(C.openMs); for (const i of this.kids) this.hit[i] = false; this.events.push({ e: 'reveal' }); }
    else if (this.eye === 'open' && --this.at <= 0) { this.eye = 'sleep'; this.cd = ticks(C.cooldownMs); }
    else if (this.eye === 'sleep' && this.call && this.wakes > 0 && this.cd <= 0) { this.wakes--; this.eye = 'warn'; this.at = ticks(C.warningMs); this.events.push({ e: 'warn' }); }
    this.call = false;
    for (const i of this.kids) {
      if (this.stun[i]! > 0) { this.stun[i]!--; continue; } if (!this.hand[i]) continue;
      if (this.eye === 'open') { if (!this.hit[i]) { this.hit[i] = true; [this.bank[i], this.prog[i]] = grandpaCatch(this.bank[i]!, this.prog[i]!, true) as [number, number]; this.stun[i] = ticks(C.stunMs); this.caught++; this.events.push({ e: 'squash', id: i }); } continue; }
      this.prog[i]! += TICK_MS; if (this.prog[i]! >= C.bankMs) { this.prog[i]! -= C.bankMs; this.bank[i]!++; this.events.push({ e: 'grab', id: i }); }
    }
  }
  view(id: Pid | null): MgView {
    const k = this.kids, pub = <T,>(o: Record<Pid, T>) => Object.fromEntries(k.map((i) => [i, o[i]!])) as Record<Pid, T>;
    return { k: 'grandpa', ...this.head(), king: this.king, eye: this.eye, wakes: this.wakes, cd: this.eye === 'sleep' ? this.cd / ticks(C.cooldownMs) : 1, hand: Object.fromEntries(k.map((i) => [i, this.hand[i]! && this.stun[i]! <= 0])), bank: pub(this.bank), prog: id === this.king ? null : Object.fromEntries(k.map((i) => [i, this.prog[i]! / C.bankMs])), stun: Object.fromEntries(k.map((i) => [i, this.stun[i]! > 0])), sum: this.total34, need: C.teamTarget, score: this.scores() };
  }
  scores() { return Object.fromEntries(this.ids.map((i) => [i, i === this.king ? this.caught : this.bank[i]!])); }
  override rankKeys() { const w = this.total34 >= C.teamTarget; return Object.fromEntries(this.ids.map((i) => [i, Number((i === this.king) !== w)])); }
}
