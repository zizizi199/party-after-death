import type { MgEvent, MgKind, MgView, Pid } from '../types.ts';
import type { Rng } from '../rng.ts';
import { CFG, durationMs, TICK_MS, WORLD } from './config.ts';

export interface MgInput { t: string; x?: number; y?: number; v?: number; l?: number[] }
/** Ai làm vai đơn (1 đấu cả bọn), hoặc hai đội hai người. Trận đấu chốt trước khi đọc luật. */
export interface Roles { solo?: Pid; teams?: Pid[][] }

/**
 * Khung chung: nhịp cố định 50 ms, các pha theo đúng thứ tự trong cấu hình, mỗi pha có phaseId riêng.
 * Trò mới chỉ cần viết `enter`, `step`, `input`, `view`, `scores`.
 */
export abstract class Minigame {
  readonly dur: number; done = false; round = 0; ph = 0; events: MgEvent[] = [];
  /** Số nhịp đã chạy trong pha này và từ đầu trò */
  n = 0; total = 0;
  protected ms = 0; protected off = new Set<Pid>(); private ties = 0;
  constructor(readonly kind: MgKind, readonly ids: Pid[], protected rng: Rng, readonly roles: Roles = {}) { this.dur = durationMs(kind) / 1000; }
  get phases() { return CFG[this.kind].phases as readonly (readonly [string, number])[]; }
  get stage() { return this.phases[this.ph]![0]; }
  get stageMs() { return this.phases[this.ph]![1]; }
  get phaseId() { return `${this.round}.${this.stage}`; }
  /** ms đã qua trong pha, tính cả phần lẻ giữa hai nhịp */
  get phaseMs() { return this.n * TICK_MS + this.ms; }
  /** Lệnh ghi cho pha `id` có còn được nhận không */
  accepts(id: string) { return id === this.phaseId; }
  setOnline(id: Pid, on: boolean) { if (on) this.off.delete(id); else this.off.add(id); }
  protected enter() {}
  protected step() {}
  protected leave() {}
  abstract input(id: Pid, m: MgInput): void;
  abstract view(id: Pid | null): MgView;
  abstract scores(): Record<Pid, number>;
  /** Khóa xếp hạng khi cần phân định thêm ngoài điểm */
  rankKeys(): Record<Pid, number> { return this.scores(); }
  start() { this.enter(); return this; }
  tick(dt: number) {
    if (this.done) return;
    this.ms += dt * 1000;
    while (this.ms >= TICK_MS - 1e-6 && !this.done) {
      this.ms = Math.max(0, this.ms - TICK_MS); this.n++; this.total++; this.step();
      if (this.n * TICK_MS < this.stageMs) continue;
      this.leave(); this.n = 0;
      if (this.ph + 1 < this.phases.length) this.ph++; else if (this.round + 1 < CFG[this.kind].rounds) { this.ph = 0; this.round++; } else { this.done = true; return; }
      this.enter();
    }
  }
  protected head() { const left = Math.max(0, this.stageMs - this.phaseMs) / 1000; return { round: this.round, rounds: CFG[this.kind].rounds, stage: this.stage, pid: this.phaseId, left: Math.round(left * 1000) / 1000, dur: this.stageMs / 1000 }; }
  /** Chọn người gần nhất; hòa thì ưu tiên ghế xoay vòng theo lượt và số lần hòa trước đó. */
  protected nearest<T extends { id: Pid }>(list: T[], d: (t: T) => number): T | null {
    if (!list.length) return null;
    const best = Math.min(...list.map(d)), eq = list.filter((t) => d(t) <= best + 1e-6);
    if (eq.length === 1) return eq[0]!;
    const n = this.ids.length, s = (this.round + this.ties++) % n, pr = (t: T) => (this.ids.indexOf(t.id) - s + n) % n;
    return eq.reduce((a, b) => (pr(b) < pr(a) ? b : a));
  }
}

// ---------- sân 960x640 dùng chung ----------
export interface Body { id: Pid; x: number; y: number; ix: number; iy: number; heard: number; f: number; vx: number; vy: number; act: boolean; alt: boolean; cd: number; cd2: number; dash: number }
export const SPAWN: Record<number, [number, number][]> = { 1: [[480, 460]], 2: [[160, 320], [800, 320]], 3: [[480, 40], [238, 460], [722, 460]], 4: [[240, 140], [720, 140], [720, 500], [240, 500]] };
export function spawn(ids: Pid[], round: number): Body[] {
  const s = SPAWN[ids.length]!;
  return ids.map((id, i) => { const [x, y] = s[(i + round) % ids.length]!; return { id, x, y, ix: 0, iy: 0, heard: -99, f: Math.atan2(320 - y, 480 - x), vx: 0, vy: 0, act: false, alt: false, cd: 0, cd2: 0, dash: 0 }; });
}
export const clampX = (x: number) => Math.max(WORLD.r, Math.min(WORLD.w - WORLD.r, x));
export const clampY = (y: number) => Math.max(WORLD.r, Math.min(WORLD.h - WORLD.r, y));
export function steer(b: Body, m: MgInput, now: number) {
  const x = Number(m.x), y = Number(m.y); if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  const l = Math.hypot(x, y), k = l < 0.15 ? 0 : l > 1 ? 1 / l : 1; b.ix = x * k; b.iy = y * k; b.heard = now;
}
/** Hướng còn hiệu lực: quá 250 ms không làm mới thì coi như đã nhả nút. */
export function heading(b: Body, now: number) { if ((now - b.heard) * TICK_MS > WORLD.inputMs) b.ix = b.iy = 0; if (Math.hypot(b.ix, b.iy) > 0) b.f = Math.atan2(b.iy, b.ix); }
export const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
export const ticks = (ms: number) => Math.round(ms / TICK_MS);
export const r1 = (n: number) => Math.round(n * 10) / 10;
