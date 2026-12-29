import type { Rng } from '../rng.ts';
import type { MgView, Pid } from '../types.ts';
import { Minigame, type MgInput, type Roles } from './base.ts';
import { CFG } from './config.ts';

const C = CFG.pearl;
/** Ai Nuốt Ngọc: ba ma chuyền ngọc hai nhịp, thầy bói đoán ngọc đang ở bụng ai. Ghế ma đánh số 0..2. */
export class PearlGame extends Minigame {
  constructor(ids: Pid[], rng: Rng, roles?: Roles) { super('pearl', ids, rng, roles); }
  path: number[] = [0]; to: (number | null)[] = [null, null, null]; arrows: number[][] = []; scans = C.scans; scan = -1; scanYes: boolean | null = null; guess = -1; right = 0;
  get seer(): Pid { return this.roles.solo ?? this.ids[0]!; }
  get ghosts() { return this.ids.filter((i) => i !== this.seer); }
  get owner() { return this.path[this.path.length - 1]!; }
  protected override enter() {
    const s = this.stage;
    if (s === 'deal') { this.path = [this.rng.int(0, 2)]; this.arrows = []; this.scan = this.guess = -1; this.scanYes = null; if (this.round) this.events.push({ e: 'round' }); }
    if (s === 'pass1' || s === 'pass2') { this.to = [null, null, null]; this.events.push({ e: 'go' }); }
    if (s === 'inspect') this.events.push({ e: 'warn' });
    if (s === 'reveal') { if (this.guess === this.owner) this.right++; this.events.push({ e: 'reveal' }); }
  }
  /** Hết nhịp: không bấm là tự chỉ mình; chỉ mũi tên của người đang giữ ngọc có hiệu lực */
  protected override leave() {
    if (this.stage !== 'pass1' && this.stage !== 'pass2') return;
    const a = this.to.map((v, i) => v ?? i); this.arrows.push(a); this.path.push(a[this.owner]!); if (this.stage === 'pass1' && this.scan >= 0) this.scanYes = this.scan === this.owner;
  }
  input(id: Pid, m: MgInput) {
    if (!Number.isInteger(m.v) || m.v! < 0 || m.v! > 2) return; const i = this.ghosts.indexOf(id), pass = this.stage === 'pass1' || this.stage === 'pass2';
    if (m.t === 'choose' && i >= 0 && pass) this.to[i] = m.v!;
    if (m.t === 'choose' && id === this.seer && this.stage === 'inspect') this.guess = m.v!;
    if (m.t === 'scan' && id === this.seer && this.stage === 'pass1' && this.scans > 0 && this.scan < 0) { this.scans--; this.scan = m.v!; }
  }
  view(id: Pid | null): MgView {
    const show = this.stage === 'reveal', seer = id === this.seer, team = !!id && this.ghosts.includes(id);
    return { k: 'pearl', ...this.head(), king: this.seer, ghosts: this.ghosts, owner: team || show ? this.owner : -1, to: team ? [...this.to] : null, arrows: this.arrows.map((a) => [...a]), scans: seer || show ? this.scans : -1, scan: seer ? this.scan : -1, scanYes: seer ? this.scanYes : null, guess: seer || show ? this.guess : -1, path: show ? [...this.path] : null, right: this.right, need: C.soloTarget, score: this.scores() };
  }
  private get played() { return this.round + (this.stage === 'reveal' ? 1 : 0); }
  scores() { return Object.fromEntries(this.ids.map((i) => [i, i === this.seer ? this.right : this.played - this.right])); }
  override rankKeys() { const w = this.right >= C.soloTarget; return Object.fromEntries(this.ids.map((i) => [i, Number((i === this.seer) === w)])); }
}
