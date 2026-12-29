import { type BrakeView, carX, type MgEvent, SEATS } from '@pad/shared';
import { sfx } from '../../audio.ts';
import { app, live } from '../../store.ts';
import type { Stage } from '../stage.ts';
import { U } from '../units.ts';

const X = (x: number) => -9 + x * 0.015, LANE = (i: number, n: number) => 0.46 + ((i + 0.5) * 4.2) / Math.max(n, 4) + (n < 4 ? ((4 - n) * 4.2) / 8 : 0);
/** Phanh Gấp Cầu Nại Hà. */
export class BrakeScene {
  private key = ''; private mine: number | null = null; private fell = new Set<string>(); private skid: Record<string, number> = {}; private motor = 0;
  constructor(private s: Stage) {}
  reset() { this.key = ''; this.mine = null; this.fell.clear(); }
  /** Bấm phanh: phản hồi ngay trên máy, máy chủ xác nhận sau. Trả về ms để gửi. */
  brake(m: BrakeView | null) { if (!m || m.stage !== 'run' || this.mine !== null || m.at[this.s.me] !== undefined) return null; this.mine = Math.max(0, Math.min(4999, Math.round((m.dur - live.left) * 1000))); sfx.screech(); return this.mine; }
  private road(slide: number) { if (slide === 100) return; const f = slide === 200 ? 'vung.nuoc.0' : 'vung.dau.0'; for (let i = 0; i < 15; i++) { const x = -11.6 + ((i * 7.3) % 16.6), y = 0.5 + ((i * 2.77) % 3.5); this.s.batch.push({ z: -46, f, x, y, s: U * (0.8 + ((i * 13) % 7) * 0.07), sx: i % 2 ? 1 : -1 }); } }
  private car(id: string, x: number, y: number, fall: number, v: number) {
    const s = this.s, a = s.actors.get(id)!, S = U * 0.62, j = v > 5 ? Math.abs(Math.sin(s.time * 26 + a.seat)) * 0.03 : 0, r = Math.min(1.3, fall * 1.6), yy = y + fall * fall * 7 - j, z = y - 5, c = Math.cos(r), n = Math.sin(r), P = (dx: number, dy: number): [number, number] => [x + (dx * c - dy * n) * S, yy + (dx * n + dy * c) * S], al = fall > 0.55 ? Math.max(0, 1 - (fall - 0.55) * 4) : 1;
    if (!fall) s.batch.push({ z: -40, f: 'shadow.0.0', x, y: y + 0.02, s: S * 2.4 });
    s.batch.push({ z, f: `xe.${a.char}sau.0`, x, y: yy, s: S, rot: r, a: al }); const [px, py] = P(-14, -52); a.t += 0; a.play(fall ? 'scare' : 'drive'); s.batch.push({ z: z + 0.01, f: a.frame(), x: px, y: py, s: S * 0.92, rot: r, a: al }); s.batch.push({ z: z + 0.02, f: `xe.${a.char}.${v > 5 ? Math.floor(s.time * 18) % 3 : 0}`, x, y: yy, s: S, rot: r, a: al });
  }
  play(m: BrakeView, ev: MgEvent[], dt: number, on: boolean) {
    const s = this.s, ids = Object.keys(m.score), run = m.stage === 'run' ? (m.dur - m.left) * 1000 : m.stage === 'reveal' ? 5000 + (m.dur - m.left) * 1000 : 0;
    const key = JSON.stringify([m.pid, m.delta, m.at, on]); if (key !== this.key) { this.key = key; app.set({ mgv: m }); }
    live.dur = m.dur; live.stage = m.stage; live.holder = null;
    for (const e of ev) {
      if (e.e === 'round') { this.mine = null; this.fell.clear(); this.skid = {}; sfx.call(); } if (e.e === 'go') { sfx.go(); for (const i of ids) s.fx.dust(X(0) - 1.4, (LANE(ids.indexOf(i), ids.length) - s.cy) / s.k, 0.8, -1); }
      if (e.e === 'brake' && e.id !== s.me) sfx.screech(0.4);
    }
    if (m.stage === 'brief') this.mine = null;
    if (m.stage === 'run') { this.motor -= dt; if (this.motor < 0) { this.motor = 0.11; sfx.engine(); } }
    this.road(m.slide);
    ids.forEach((id, i) => {
      const a = s.actors.get(id); if (!a) return; a.hide = true; const y = LANE(i, ids.length), at = m.at[id] ?? (id === s.me ? this.mine : null) ?? null, raw = carX(run, at, m.slide), over = at === null ? raw > 1000 : at / 5 + m.slide > 1000 && raw > 1000;
      const x = Math.min(raw, over ? 1000 + (raw - 1000) * 0.5 : 1000), fall = over ? Math.max(0, (run - (at === null ? 5000 : this.edgeT(at, m.slide))) / 1000) : 0, still = at !== null && run >= at + 10 * m.slide;
      if (over && !this.fell.has(id)) { this.fell.add(id); sfx.fall(); if (!s.demo) setTimeout(() => sfx.splash(), 480); s.fx.add('fx.splash', 4, X(1040) + 0.3, (y + 1.6 - s.cy) / s.k, { fps: 7, s: 1.3, z: 7, life: 0.7, t: -0.5 }); s.pop('Rơi!', '', X(1040) + 0.4, y - 0.4, 'bad', 0.4); }
      if (at !== null && run < at + 10 * m.slide && !over && m.stage !== 'brief') { this.skid[id] = (this.skid[id] ?? 0) - dt; if (this.skid[id]! < 0) { this.skid[id] = 0.09; s.fx.add(m.slide === 200 ? 'fx.splash' : 'fx.dust', m.slide === 200 ? 4 : 5, X(x) - 0.7, (y - s.cy) / s.k + 0.02, { s: m.slide === 200 ? 0.28 : 0.45, fps: 14, z: 2 }); } }
      this.car(id, X(x), y, fall, still || m.stage === 'brief' || over ? 0 : 10);
      if (m.delta && still && !over && m.stage === 'reveal') { const d = 1000 - (at! / 5 + m.slide); if (!this.fell.has(id + '!')) { this.fell.add(id + '!'); s.pop(d === 0 ? 'Hoàn hảo!' : `Còn ${d.toFixed(d < 10 ? 1 : 0)}`, '', X(x), y - 1.35, d < 30 ? 'good' : 'info'); if (d < 30) sfx.coin(); } }
    });
    const own = ids.indexOf(s.me); if (own >= 0 && (m.stage === 'brief' || (m.stage === 'run' && run < 900))) s.batch.push({ z: 40, f: 'you.0.0', x: X(run / 5) - 0.15, y: LANE(own, ids.length) - 1.75 - Math.abs(Math.sin(s.time * 5)) * 0.15, s: U * 1.4, tint: [0.4, 0.93, 0.75] });
    // xe mẫu trượt thử lúc giới thiệu
    if (m.stage === 'brief') { const u = Math.min(1, ((m.dur - m.left) / 1.4)), x = 330 + m.slide * (2 * u - u * u); s.batch.push({ z: 20, f: 'do.dep.0', x: X(x), y: 2.2, s: U * 1.4, rot: 0.9 }); if (u < 1 && Math.random() < dt * 22) s.fx.dust(X(x) - 0.5, (2.35 - s.cy) / s.k, 0.4); }
    const lead = Math.min(1000, m.stage === 'brief' ? 150 + (m.dur - m.left) * 60 : run / 5), sm = s.small, asp = s.aspect;
    Object.assign(s.aim, asp > 1.2 ? { h: sm ? 7.8 : 8.8, x: sm || asp < 1.6 ? X(lead) * 0.62 + 0.1 : X(lead) * 0.38 - 0.7, y: 1.75, speed: 5 } : { h: 11, x: X(lead) + 0.4, y: 1.5, speed: 6 });
    void SEATS;
  }
  /** ms lúc xe đang trượt đi qua mép cầu */
  private edgeT(at: number, slide: number) { const q = (1000 - at / 5) / slide; return q <= 0 ? 5000 : at + 10 * slide * (1 - Math.sqrt(Math.max(0, 1 - q))); }
}
