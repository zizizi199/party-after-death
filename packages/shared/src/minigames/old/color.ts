import type { Pid } from '../../types.ts';
import type { ColorView, OldEvent } from './types.ts';
import type { Rng } from '../../rng.ts';
import { type Body, bodyView, bumps, makeBody, PHYS, separate, setInput, startDash, startLunge, stepBody } from './body.ts';

/** 9 ô, 6 nhịp, mỗi nhịp 5 giây; thời gian chạy giảm dần từ 4 xuống 2,5 giây. */
export const COLOR = { n: 3, gap: 3.1, beat: 5, show: [4, 3.7, 3.4, 3.1, 2.8, 2.5] };
const Q = Math.SQRT1_2;
/** Lưới xoay 45° nên nhìn chéo thành hình thoi. */
export const tilePos = (i: number) => {
  const m = (COLOR.n - 1) / 2, a = ((i % COLOR.n) - m) * COLOR.gap, b = (Math.floor(i / COLOR.n) - m) * COLOR.gap;
  return { x: (a - b) * Q, y: (a + b) * Q };
};
export const tileAt = (x: number, y: number) => {
  const m = (COLOR.n - 1) / 2, a = Math.round(((x + y) * Q) / COLOR.gap + m), b = Math.round(((y - x) * Q) / COLOR.gap + m);
  return a < 0 || b < 0 || a >= COLOR.n || b >= COLOR.n ? -1 : b * COLOR.n + a;
};

export class ColorGame {
  readonly dur = 30;
  done = false; t = 0; events: OldEvent[] = [];
  bodies: Body[]; score: Record<Pid, number> = {};
  grid: number[] = []; call = -1; stage: 'show' | 'drop' = 'show'; st = 0; round = 0;
  constructor(ids: Pid[], private rng: Rng) {
    this.bodies = ids.map((id, i) => { const p = tilePos([1, 3, 5, 7][i]!); this.score[id] = 0; return makeBody(id, p.x * 0.5, p.y * 0.5); });
    this.next();
  }
  get stageDur() { return this.stage === 'show' ? COLOR.show[this.round]! : COLOR.beat - COLOR.show[this.round]!; }
  private next() {
    const last = this.call;
    this.grid = this.rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    do this.call = this.rng.int(0, 8); while (this.call === last);
    this.events.push({ e: 'call' });
  }
  input(id: Pid, m: { t: string; x?: number; y?: number }) {
    const b = this.bodies.find((k) => k.id === id); if (!b) return;
    if (m.t === 'mv') setInput(b, m.x ?? 0, m.y ?? 0);
    else if (m.t === 'dash') { if (startDash(b)) this.events.push({ e: 'dash', id }); }
    else if (m.t === 'act') startLunge(b);
  }
  tick(dt: number) {
    if (this.done) return;
    this.t += dt; this.st += dt;
    for (const b of this.bodies) stepBody(b, dt);
    bumps(this.bodies, (a, b) => this.events.push({ e: 'bump', id: a.id, to: b.id, steal: false }));
    separate(this.bodies);
    const lim = (COLOR.n / 2) * COLOR.gap - PHYS.radius * 0.6;
    for (const b of this.bodies) {
      let p = (b.x + b.y) * Q, q = (b.y - b.x) * Q;
      p = Math.max(-lim, Math.min(lim, p)); q = Math.max(-lim, Math.min(lim, q));
      b.x = (p - q) * Q; b.y = (p + q) * Q;
      if (this.stage === 'drop' && b.down <= 0 && this.grid[tileAt(b.x, b.y)] !== this.call) {
        b.down = 1; b.kx = b.ky = b.stun = 0; this.events.push({ e: 'fall', id: b.id });
      }
    }
    if (this.st < this.stageDur) return;
    this.st = 0;
    if (this.stage === 'show') {
      this.stage = 'drop'; this.events.push({ e: 'drop' });
      // Điểm chốt đúng lúc hết giờ
      for (const b of this.bodies) if (this.grid[tileAt(b.x, b.y)] === this.call) { this.score[b.id]!++; this.events.push({ e: 'safe', id: b.id }); }
      return;
    }
    if (this.round + 1 >= COLOR.show.length) { this.done = true; return; }
    this.round++; this.stage = 'show'; this.next();
    this.bodies.filter((b) => b.down > 0).forEach((b, i) => { const p = tilePos([4, 1, 7, 3][i]!); b.down = 0; b.x = p.x; b.y = p.y; });
  }
  view(): ColorView {
    const r = (n: number) => Math.round(n * 100) / 100;
    return { k: 'color', left: Math.max(0, r(this.dur - this.t)), p: this.bodies.map((b) => bodyView(b, this.score[b.id]!)), grid: this.grid, call: this.call, stage: this.stage, stageLeft: Math.max(0, r(this.stageDur - this.st)), stageDur: r(this.stageDur), round: this.round, rounds: COLOR.show.length };
  }
  scores() { return { ...this.score }; }
}
