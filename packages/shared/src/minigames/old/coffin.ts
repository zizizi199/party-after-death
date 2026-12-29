import type { Pid } from '../../types.ts';
import type { CoffinView, OldEvent } from './types.ts';
import type { Rng } from '../../rng.ts';

const CAPS: Record<number, number[]> = { 1: [1, 1], 2: [1, 1], 3: [1, 1, 2], 4: [1, 2, 2] };
/** 4 lượt, mỗi lượt 10 giây. */
export const COFFIN = { rounds: 4, pick: 6.6, reveal: 3.4, rush: 1.2 };

export class CoffinGame {
  readonly dur = COFFIN.rounds * (COFFIN.pick + COFFIN.reveal);
  done = false; t = 0; st = 0; round = 0; stage: 'pick' | 'reveal' = 'pick'; pickDur = COFFIN.pick;
  events: OldEvent[] = []; caps: number[];
  picks: Record<Pid, number> = {}; say: Record<Pid, number> = {}; caught: number[] = []; score: Record<Pid, number> = {};
  constructor(private ids: Pid[], private rng: Rng) {
    this.caps = rng.shuffle(CAPS[ids.length]!);
    for (const i of ids) this.score[i] = 0;
  }
  input(id: Pid, m: { t: string; i?: number }) {
    const i = m.i;
    if (this.stage !== 'pick' || !this.ids.includes(id) || !Number.isInteger(i) || i! < 0 || i! >= this.caps.length) return;
    if (m.t === 'tell') this.say[id] = i!;
    if (m.t === 'coffin') {
      this.picks[id] = i!;
      // Đủ người chọn thì kiểm tra sớm, vẫn chừa một nhịp để đổi ý
      if (this.ids.every((k) => k in this.picks)) this.pickDur = Math.min(this.pickDur, this.st + COFFIN.rush);
    }
  }
  tick(dt: number) {
    if (this.done) return;
    this.t += dt; this.st += dt;
    if (this.stage === 'pick' && this.st >= this.pickDur) {
      this.stage = 'reveal'; this.st = 0;
      this.caught = this.caps.flatMap((cap, i) => (Object.values(this.picks).filter((p) => p === i).length > cap ? [i] : []));
      for (const id of this.ids) { const p = this.picks[id]; if (p !== undefined && !this.caught.includes(p)) this.score[id]!++; }
      this.events.push({ e: 'reveal' });
    } else if (this.stage === 'reveal' && this.st >= COFFIN.reveal) {
      if (this.round + 1 >= COFFIN.rounds) { this.done = true; return; }
      this.round++; this.stage = 'pick'; this.st = 0; this.pickDur = COFFIN.pick; this.picks = {}; this.say = {}; this.caught = [];
      this.caps = this.rng.shuffle(this.caps);
      this.events.push({ e: 'round' });
    }
  }
  view(id: Pid | null): CoffinView {
    const r = (n: number) => Math.round(n * 100) / 100, pick = this.stage === 'pick', d = pick ? this.pickDur : COFFIN.reveal;
    return {
      k: 'coffin', left: Math.max(0, r(d - this.st + (COFFIN.rounds - this.round - 1) * (COFFIN.pick + COFFIN.reveal))),
      round: this.round, rounds: COFFIN.rounds, stage: this.stage, stageLeft: Math.max(0, r(d - this.st)), stageDur: pick ? COFFIN.pick : COFFIN.reveal,
      caps: this.caps, say: this.say, picked: Object.keys(this.picks), mine: (id ? this.picks[id] : undefined) ?? -1,
      reveal: pick ? null : this.picks, caught: this.caught, score: this.score,
    };
  }
  scores() { return { ...this.score }; }
}
