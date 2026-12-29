export class Rng {
  private s: number;
  constructor(seed: number) { this.s = seed >>> 0 || 1; }
  next() {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** Số nguyên trong [a, b]. */
  int(a: number, b: number) { return a + Math.floor(this.next() * (b - a + 1)); }
  range(a: number, b: number) { return a + this.next() * (b - a); }
  chance(p: number) { return this.next() < p; }
  pick<T>(a: readonly T[]): T { return a[Math.floor(this.next() * a.length)]!; }
  shuffle<T>(a: readonly T[]): T[] {
    const r = [...a];
    for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); [r[i], r[j]] = [r[j]!, r[i]!]; }
    return r;
  }
  weighted<T extends string>(w: Record<T, number>): T {
    const k = Object.keys(w) as T[];
    let x = this.next() * k.reduce((s, i) => s + w[i], 0);
    for (const i of k) { x -= w[i]; if (x < 0) return i; }
    return k[k.length - 1]!;
  }
}
