import type { Rng } from '../rng.ts';
import type { MgView, Pid } from '../types.ts';
import { Minigame, type MgInput, type Roles } from './base.ts';
import { CFG } from './config.ts';
import { portraitScore, sameHints } from './score.ts';

const C = CFG.portrait, F = [0, 1, 2, 3];
/** Sáu bộ đặc điểm khác nhau; [0] là nghi phạm, [1] và [2] chỉ khác nghi phạm đúng một chỗ, ở hai chỗ khác nhau. */
export function lineup(rng: Rng): number[][] {
  for (;;) {
    const key = F.map(() => rng.int(0, C.variants - 1)), [i, j] = rng.shuffle(F) as [number, number], near = (k: number) => key.map((v, q) => (q === k ? (v + rng.int(1, C.variants - 1)) % C.variants : v)), rows = [key, near(i), near(j)];
    for (let n = 0; rows.length < C.candidates && n < 60; n++) { const r = F.map(() => rng.int(0, C.variants - 1)); if (!rows.some((q) => q.join() === r.join())) rows.push(r); }
    if (rows.length === C.candidates && F.some((no) => sameHints(rows, 0, F.filter((q) => q !== no)) === 1)) return rows;
  }
}
interface Squad { team: Pid[]; order: number[]; hints: number[]; ask: number; pick: number; pts: number; right: number; got: number }
/** Truy Nã Nhầm Ma: một người thấy chân dung, một người thấy hàng nghi phạm. */
export class PortraitGame extends Minigame {
  squads: Squad[]; rows: number[][] = [];
  constructor(ids: Pid[], rng: Rng, roles: Roles = {}) { super('portrait', ids, rng, roles); this.squads = (roles.teams ?? [ids.slice(0, 2), ids.slice(2)]).map((team) => ({ team, order: [], hints: [], ask: -1, pick: -1, pts: 0, right: 0, got: 0 })); }
  witness(s: Squad) { return s.team[this.round % 2]!; }
  catcher(s: Squad) { return s.team[1 - (this.round % 2)]!; }
  protected override enter() {
    if (this.stage === 'view') { this.rows = lineup(this.rng); for (const s of this.squads) Object.assign(s, { order: this.rng.shuffle([0, 1, 2, 3, 4, 5]), hints: [], ask: -1, pick: -1, got: 0 }); if (this.round) this.events.push({ e: 'round' }); }
    if (this.stage === 'hint' || this.stage === 'catch') this.events.push({ e: 'go' });
    if (this.stage === 'reveal') { for (const s of this.squads) { s.got = s.pick < 0 ? 0 : portraitScore(this.rows, 0, s.hints, s.order[s.pick]!); s.pts += s.got; if (s.got) s.right++; } this.events.push({ e: 'reveal' }); }
  }
  input(id: Pid, m: MgInput) {
    const s = this.squads.find((q) => q.team.includes(id)), v = m.v; if (!s || !Number.isInteger(v) || v! < 0) return; const w = this.witness(s) === id;
    if (m.t === 'scan' && v! < 4 && this.stage === 'hint') { if (w) { if (s.hints.length < C.maxHints && !s.hints.includes(v!)) { s.hints.push(v!); if (s.ask === v) s.ask = -1; } } else if (!s.hints.includes(v!)) s.ask = v!; }
    if (m.t === 'choose' && v! < C.candidates && this.stage === 'catch' && !w && s.pick < 0) s.pick = v!;
  }
  view(id: Pid | null): MgView {
    const k = Math.max(0, this.squads.findIndex((q) => id && q.team.includes(id))), s = this.squads[k]!, show = this.stage === 'reveal', w = this.witness(s) === id, key = this.rows[0]!;
    // Nhân chứng chỉ có chân dung, người bắt chỉ có hàng nghi phạm; đội kia không nhận được gì của đội này
    return { k: 'portrait', ...this.head(), mine: k, witness: this.witness(s), catcher: this.catcher(s), target: w || show ? key : null, rows: !w || show ? s.order.map((o) => this.rows[o]!) : null, hints: s.hints.map((a) => [a, key[a]!]), ask: s.ask, pick: s.pick, answer: show ? s.order.indexOf(0) : -1, got: show ? s.got : -1, teams: this.squads.map((q) => ({ team: q.team, pts: q.pts, got: show ? q.got : -1 })), score: this.scores() };
  }
  scores() { return Object.fromEntries(this.squads.flatMap((s) => s.team.map((i) => [i, s.pts]))); }
  override rankKeys() { return Object.fromEntries(this.squads.flatMap((s) => s.team.map((i) => [i, s.pts * 100 + s.right]))); }
}
