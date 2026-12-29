import type { Pid } from '../types.ts';
import { TICK_MS, WORLD } from './config.ts';

/** Đi từng làn: bấm một cái là chắc chắn đi một bước, giữ thì lặp lại theo nhịp. Dùng cho Kiệu Cưới và Đá Cầu. */
export class Stepper {
  private held: Record<Pid, number> = {}; private heard: Record<Pid, number> = {}; private tap: Record<Pid, number> = {}; private next: Record<Pid, number> = {};
  constructor(private ms: number) {}
  press(id: Pid, v: number, now: number) { if (v && v !== (this.held[id] ?? 0)) this.tap[id] = v; this.held[id] = v; this.heard[id] = now; }
  clear() { this.held = {}; this.tap = {}; this.next = {}; }
  take(id: Pid, now: number, off: boolean) {
    if (off || (now - (this.heard[id] ?? -99)) * TICK_MS > WORLD.inputMs) this.held[id] = 0; if (now < (this.next[id] ?? 0)) return 0;
    const d = this.tap[id] || this.held[id] || 0; this.tap[id] = 0; if (d) this.next[id] = now + Math.round(this.ms / TICK_MS); return d;
  }
}
