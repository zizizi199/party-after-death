import { CFG, type MgEvent, type Pid, type TaxiView } from '@pad/shared';
import { sfx } from '../../audio.ts';
import { app, live } from '../../store.ts';
import type { Stage } from '../stage.ts';
import { U } from '../units.ts';

const C = CFG.taxi, K = 1 / 62, laneY = (x: number) => 0.35 + ((x - 80) / 160) * 1.72, CAR = U * 0.92, CX = -3.4;
/** Chỗ ngồi: người lái, người ga phanh ở sau, khách trên nóc */
const SIT: [number, number][] = [[-14, -52], [-112, -74], [-70, -214]];
/** Grab Âm Phủ: đường chạy sang phải, làn trên cùng là làn 0. */
export class TaxiScene {
  private key = ''; private rs = 0; private rx = 240; private bump = 0; private fly = 0; private motor = 0; private first = true;
  constructor(private s: Stage) {}
  reset() { this.key = ''; this.rs = 0; this.rx = 240; this.bump = this.fly = 0; this.first = true; }
  private X(s: number) { return CX + (s - this.rs) * K; }
  play(m: TaxiView, ev: MgEvent[], dt: number, on: boolean) {
    const s = this.s, c = m.car, mine = m.teams[m.mine]!, next = C.stations[Math.min(5, mine.stop)]!, far = Math.abs(c.s - this.rs) > 80;
    const key = JSON.stringify([c.driver, m.teams, on]); if (key !== this.key) { this.key = key; app.set({ mgv: m }); } live.dur = m.dur; live.stage = m.stage; live.holder = null; live.cd = c.v / C.maxSpeed; live.cd2 = Math.max(0, next[0] - c.s);
    if (this.first || far) { this.rs = c.s; this.rx = c.x; this.first = false; } else { this.rs += c.v * dt + (c.s - this.rs - c.v * dt) * Math.min(1, dt * 9); this.rx += (c.x - this.rx) * Math.min(1, dt * 16); }
    for (const a of s.actors.values()) a.hide = true; const y = laneY(this.rx);
    for (const e of ev) if (e.e === 'car') {
      const own = e.v === m.mine; if (!own) { if (e.w === 'off' || e.w === 'done') sfx.warn(); continue; }
      const P = (t: string, k: 'good' | 'bad' | 'info') => s.pop(t, '', CX + 0.4, y - 3, k);
      if (e.w === 'on') { sfx.win2(); P('Lên xe!', 'good'); } if (e.w === 'off') { sfx.coin(); s.fx.coins(CX, (y - s.cy) / s.k, 8); P('Trả khách!', 'good'); } if (e.w === 'swap') { sfx.call(); this.fly = 0.6; } if (e.w === 'crash') { sfx.boom(); s.shake = 0.4; this.bump = 0.8; P('Đâm cọc!', 'bad'); } if (e.w === 'miss') { sfx.screech(); this.bump = 0.8; P('Lố trạm rồi!', 'bad'); } if (e.w === 'done') { sfx.win(); s.fx.coins(CX, (y - s.cy) / s.k, 14); }
    }
    this.bump = Math.max(0, this.bump - dt); this.fly = Math.max(0, this.fly - dt); if (c.v > 20 && on) { this.motor -= dt; if (this.motor < 0) { this.motor = 0.16 - c.v * 0.0002; sfx.engine(0.7); } }
    // vạch đường, cột đèn, khán giả trôi theo xe
    const a0 = this.rs - 700, a1 = this.rs + 1100; for (let q = Math.floor(a0 / 150) * 150; q < a1; q += 150) for (const L of [160, 320]) s.batch.push({ z: -50, f: 'vach.0.0', x: this.X(q), y: laneY(L), s: U * 1.15 });
    for (let q = Math.floor(a0 / 420) * 420; q < a1; q += 420) { s.batch.push({ z: -46, f: 'cotden.0.0', x: this.X(q), y: -1.05, s: U * 1.25 }); s.batch.push({ z: -45, f: `npc${Math.abs(q / 420) % 3}.cheer.${Math.floor(s.time * 7 + q) % 4}`, x: this.X(q + 190), y: -1.0, s: U * 0.85, tint: [0.92, 0.9, 1] }); }
    C.stations.forEach(([q, l], i) => { const x = this.X(q); if (x < -16 || x > 18) return; const Y = laneY(C.lanes[l]!), past = i < mine.stop, now = i === mine.stop, drop = i % 2; s.batch.push({ z: -44, f: `tram${drop}.0.0`, x, y: Y, s: U * 1.18, a: past ? 0.35 : now ? 0.85 + Math.sin(s.time * 6) * 0.15 : 0.7 }); s.batch.push({ z: Y - 0.5, f: `bien.${drop}.0`, x: x + 1.35, y: Y - 0.55, s: U * 0.95, a: past ? 0.45 : 1 }); if (!drop && !past) s.batch.push({ z: Y - 0.4, f: `npc${(i / 2) % 3}.cheer.${Math.floor(s.time * 8) % 4}`, x: x + 0.35, y: Y - 0.35, s: U * 1.05 }); if (now) s.batch.push({ z: 30, f: 'you.0.0', x, y: Y - 2.05 - Math.abs(Math.sin(s.time * 5)) * 0.2, s: U * 1.9, tint: drop ? [1, 0.8, 0.25] : [0.4, 0.93, 0.75] }); });
    C.hazards.forEach(([q, l], i) => { const x = this.X(q), hit = c.hit.includes(i); if (x < -16 || x > 18) return; const Y = laneY(C.lanes[l]!); s.batch.push({ z: Y - 0.02, f: 'coc.0.0', x: x + (hit ? 0.9 : 0), y: Y + 0.15, s: U * 1.35, rot: hit ? 1.35 : 0, piv: hit ? 40 : 0 }); });
    // xe: người lái ngồi trước, người ga phanh ngồi sau, khách ngồi trên nóc
    const j = c.v > 8 ? Math.abs(Math.sin(s.time * 20)) * 0.04 : 0, cy = y - j - Math.sin((this.bump / 0.8) * Math.PI) * 0.35, rot = this.bump ? Math.sin(this.bump * 22) * 0.09 : c.dir * 0.035, D = s.actors.get(c.driver), P = s.actors.get(c.pedal), ch = s.actors.get(mine.team[0]!)?.char ?? 'boo', z = y + 0.1;
    s.batch.push({ z: -40, f: 'shadow.0.0', x: CX, y: y + 0.05, s: CAR * 2.6 }); s.batch.push({ z, f: `xe.${ch}sau.0`, x: CX, y: cy, s: CAR, rot });
    const put = (a: typeof D, i: number, anim: string, dz: number) => { if (!a) return; a.play(anim); const p = SIT[i]!, f = this.fly > 0 ? Math.sin((this.fly / 0.6) * Math.PI) * 1.1 : 0; s.batch.push({ z: z + dz, f: a.frame(), x: CX + p[0] * CAR, y: cy + p[1] * CAR - f, s: CAR * 0.92, rot: this.fly * 10.5 }); };
    if (mine.stop % 2 === 1) s.batch.push({ z: z + 0.001, f: `npc${((mine.stop - 1) / 2) % 3}.cheer.${Math.floor(s.time * 9) % 4}`, x: CX + SIT[2]![0] * CAR, y: cy + SIT[2]![1] * CAR - Math.sin((this.bump / 0.8) * Math.PI) * 1.4, s: CAR * 0.95, rot: this.bump * 7.8 });
    put(P, 1, this.bump ? 'scare' : c.v > 200 ? 'scare' : 'clap', 0.002); put(D, 0, this.bump ? 'scare' : 'drive', 0.004); s.batch.push({ z: z + 0.006, f: `xe.${ch}.${c.v > 8 ? Math.floor(s.time * 18) % 3 : 0}`, x: CX, y: cy + j * 0.4, s: CAR, rot });
    if (c.v > 150) s.batch.push({ z: z - 0.1, f: `fx.speed.${Math.floor(s.time * 14) % 3}`, x: CX - 1.6, y: cy - 0.35, s: CAR }); if (c.ped < 0 && c.v > 30 && Math.random() < dt * 22) s.fx.dust(CX - 1.2, (y - s.cy) / s.k, 0.5, -1);
    // trạm kế còn ở ngoài khung thì chỉ hướng làn ở mép phải
    const w = s.view.h * s.aspect / 2, nx = this.X(next[0]); if (mine.stop < 6 && nx > s.view.x + w - 1.2) { const Y = laneY(C.lanes[next[1]]!), ex = s.view.x + w - 1.0; s.batch.push({ z: 40, f: 'fx.pull.0', x: ex, y: Y, s: U * 0.95, tint: mine.stop % 2 ? [1, 0.9, 0.5] : [0.4, 1.1, 0.85] }); s.mark('xa', `${Math.round((next[0] - this.rs) / 10)} m`, ex, Y + 0.62, 'far'); }
    void ([] as Pid[]); const asp = s.aspect; Object.assign(s.aim, { x: asp < 1 ? CX + 1.7 : asp < 1.5 ? 0 : 0.9, y: asp < 1 ? 0.8 : s.small ? 1.05 : 1.0, h: asp < 1 ? Math.max(9.5, 7.4 / asp) : s.small ? 8.6 : 9.8, free: true, speed: 6 });
  }
}
