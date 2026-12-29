import type { Rng } from '../rng.ts';
import type { MgView, Pid } from '../types.ts';
import { Minigame, type MgInput, type Roles } from './base.ts';
import { sealArea, sealMerge, sealWin } from './score.ts';

type Pin = [number, number] | null;
/** Đóng Dấu Giành Đất: hai góc của hai người ghép thành một con dấu. Bàn 25 ô, A là đội đầu, B là đội sau. */
export class SealGame extends Minigame {
  teams: Pid[][]; board = '.'.repeat(25); before = '.'.repeat(25); pin: Record<Pid, Pin> = {};
  constructor(ids: Pid[], rng: Rng, roles: Roles = {}) { super('seal', ids, rng, roles); this.teams = roles.teams ?? [ids.slice(0, 2), ids.slice(2)]; }
  pins(k: number): Pin[] { return this.teams[k]!.map((i) => this.pin[i] ?? null); }
  protected override enter() {
    if (this.stage === 'plan') { this.pin = {}; this.before = this.board; if (this.round) this.events.push({ e: 'round' }); return; }
    this.before = this.board; this.board = sealMerge(this.board, this.pins(0), this.pins(1)); this.events.push({ e: 'reveal' });
  }
  input(id: Pid, m: MgInput) { if (m.t === 'choose' && this.stage === 'plan' && this.ids.includes(id) && Number.isInteger(m.v) && m.v! >= 0 && m.v! < 25) this.pin[id] = [m.v! % 5, Math.floor(m.v! / 5)]; }
  view(id: Pid | null): MgView {
    const mine = Math.max(0, this.teams.findIndex((t) => id && t.includes(id))), show = this.stage === 'stamp', at = (k: number) => this.teams[k]!.map((i) => (this.pin[i] ? this.pin[i]![1] * 5 + this.pin[i]![0] : -1));
    return { k: 'seal', ...this.head(), mine, before: this.before, board: this.board, pins: show || id !== null ? at(mine) : [-1, -1], rival: show ? at(1 - mine) : null, areas: show ? [sealArea(this.pins(0)), sealArea(this.pins(1))] : null, teams: this.teams.map((t, k) => ({ team: t, pts: this.count(k) })), score: this.scores() };
  }
  private count(k: number) { return [...this.board].filter((c) => c === 'AB'[k]).length; }
  scores() { return Object.fromEntries(this.teams.flatMap((t, k) => t.map((i) => [i, this.count(k)]))); }
  override rankKeys() { const w = sealWin(this.board); return Object.fromEntries(this.teams.flatMap((t, k) => t.map((i) => [i, k ? -w : w]))); }
}
