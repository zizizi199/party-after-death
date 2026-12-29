import { SEATS } from '@pad/shared';

export const LEN: Record<string, number> = { idle: 8, blink: 1, run: 8, hold: 8, carry: 8, dash: 3, bump: 3, hurt: 2, dizzy: 6, toss: 3, win: 8, clap: 4, cry: 6, drive: 4, scare: 4 };
export const FPS: Record<string, number> = { run: 15, carry: 15, win: 11, dizzy: 9, clap: 9, dash: 18, bump: 18, toss: 11, hurt: 12, cry: 7, drive: 11, scare: 12 };
export const ONCE = new Set(['dash', 'bump', 'toss', 'hurt']);
/** Trạng thái hình của một nhân vật: nhịp hoạt hình, độ đàn hồi, hướng quay mặt. */
export class Actor {
  x = 0; y = 0; t = Math.random() * 9; anim = 'idle'; dir = 1; turn = 1; sq = 0; vq = 0; flash = 0; step = 0; stunT = 0; tossT = 0; lungeT = 0; blink = 2 + Math.random() * 3; hop = 0; vhop = 0; sweat = 0;
  /** Ẩn đi (đang ngồi trong xe, trong quan tài), xoay, cháy đen, tỉ lệ, rơi xuống nước */
  hide = false; /** Cảnh tự vẽ nhưng vẫn muốn hiện tên */ tag = false; rot = 0; burnt = 0; size = 1; drop = 0; say = ''; lift = 0; dir2 = 0;
  constructor(readonly id: string, readonly seat: number) {}
  get char() { return SEATS[this.seat]!.id; }
  kick(v: number) { this.vq += v; }
  spring(dt: number) { const n = Math.max(1, Math.ceil(dt * 120)); for (let i = 0; i < n; i++) { const h = dt / n; this.vq += (-this.sq * 420 - this.vq * 17) * h; this.sq += this.vq * h; } this.sq = Math.max(-0.4, Math.min(0.45, this.sq)); }
  /** Biểu cảm người chơi tự thả: giữ động tác này, cảnh không ghi đè. Lời chat hiện trên đầu. */
  emo = ''; emoT = 0; sayT = 0;
  emote(a: string, t: number) { this.emoT = 0; this.anim = ''; this.play(a); this.emo = a; this.emoT = t; }
  play(a: string) { if (this.emoT > 0) return; if (a !== this.anim) { this.anim = a; this.t = 0; } }
  frame() {
    let name = this.anim;
    if (name === 'idle' && this.blink < 0) name = 'blink';
    const n = LEN[name]!, k = Math.floor(this.t * (FPS[name] ?? 8));
    return `${this.char}.${name}.${ONCE.has(name) ? Math.min(n - 1, k) : k % n}`;
  }
  reset() { this.hide = false; this.rot = 0; this.burnt = 0; this.size = 1; this.drop = 0; this.lift = 0; this.stunT = this.tossT = 0; this.hop = this.vhop = 0; }
}
