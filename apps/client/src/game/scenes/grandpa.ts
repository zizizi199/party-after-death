import type { GrandpaView, MgEvent } from '@pad/shared';
import { sfx } from '../../audio.ts';
import { app, live } from '../../store.ts';
import type { Stage } from '../stage.ts';
import { U } from '../units.ts';

const SIT: [number, number][] = [[-3.7, 3.5], [0, 5.0], [3.7, 3.5]], PLATE = 2.95, CY = 1.55, CS = 1.42;
/** Tay thò ra: gốc vai và hướng tới đĩa */
const ARM: [number, number, number][] = [[-3.05, 2.85, 1.35], [0.62, 4.15, -0.32], [3.05, 2.85, -1.35]];
/** Đừng Đánh Thức Cụ. */
export class GrandpaScene {
  private key = ''; private out = [0, 0, 0]; private wake = 0;
  constructor(private s: Stage) {}
  reset() { this.key = ''; this.out = [0, 0, 0]; this.wake = 0; }
  play(m: GrandpaView, ev: MgEvent[], dt: number, on: boolean) {
    const s = this.s, king = m.king === s.me, kids = Object.keys(m.bank), open = m.eye === 'open', warn = m.eye === 'warn';
    const key = JSON.stringify([m.bank, m.wakes, m.eye, m.cd > 0, on]); if (key !== this.key) { this.key = key; app.set({ mgv: m }); } live.dur = m.dur; live.stage = m.stage; live.holder = null; live.cd = m.cd; live.cd2 = 0;
    for (const e of ev) {
      if (e.e === 'warn') { sfx.warn(); this.wake = 0.4; } if (e.e === 'reveal') { sfx.slam(); s.shake = 0.22; s.white = 0.45; }
      if (e.e === 'grab') { const i = kids.indexOf(e.id); sfx.coin(); s.pop('+1 bánh', '', SIT[i]![0], SIT[i]![1] - 1.95, 'good'); } if (e.e === 'squash') { const i = kids.indexOf(e.id); sfx.squash(); s.actors.get(e.id)?.kick(9); s.pop('Bị bắt! −1 bánh', '', SIT[i]![0], SIT[i]![1] - 1.95, 'bad'); }
    }
    this.wake = Math.max(0, this.wake - dt); const hit = kids.some((i) => m.stun[i]), jit = warn ? Math.sin(s.time * 60) * 0.05 : 0, br = Math.sin(s.time * 2.2) * 0.03, C = CY + br * 0.4;
    // ghế, cụ, mũ ngủ, râu
    s.batch.push({ z: 0.9, f: 'shadow.0.0', x: 0, y: 1.95, s: U * 3.2 }); s.batch.push({ z: 1, f: 'ghecu.0.0', x: 0, y: 1.95, s: U * 1.12 });
    const A = s.put(m.king, jit, C, open ? (hit ? 'clap' : 'scare') : 'blink', { s: CS, name: false, ring: false, shadow: false, z: 1.1, frame: open && !hit ? 'bump.2' : undefined }); void A;
    s.batch.push({ z: 1.2, f: 'mungu.0.0', x: jit, y: C - 1.42 * CS, s: U * 1.3, rot: open ? 0 : Math.sin(s.time * 2.2) * 0.05 }); s.batch.push({ z: 1.2, f: 'raubac.0.0', x: jit + 0.06, y: C - 0.42 * CS, s: U * 1.05, sy: 1 + br * 2 + (open ? 0.1 : 0) });
    if (m.eye === 'sleep') for (let i = 0; i < 3; i++) { const u = (s.time * 0.45 + i / 3) % 1; s.batch.push({ z: 5, f: `ngay.${i % 2}.0`, x: 1.05 + u * 1.3 + Math.sin(u * 9) * 0.12, y: C - 1.75 - u * 1.5, s: U * (0.6 + u * 0.6), a: Math.min(1, (1 - u) * 3, u * 6) }); }
    if (warn) s.mark('hem', 'E hèm!', 0, C - 3.0, 'shout'); if (open) s.mark('hem', hit ? 'Bắt quả tang!' : 'Đứa nào đấy?', 0, C - 3.0, 'shout red');
    const left = m.sum; s.batch.push({ z: 2.9, f: 'shadow.0.0', x: 0, y: PLATE + 0.3, s: U * 3.4 }); s.batch.push({ z: 3, f: `mam.${left < 13 ? 0 : left < 26 ? 1 : 2}.0`, x: 0, y: PLATE, s: U * 1.08 });
    kids.forEach((id, i) => {
      const [x, y] = SIT[i]!, stun = !!m.stun[id], hand = !!m.hand[id]; this.out[i]! += ((hand ? 1 : 0) - this.out[i]!) * Math.min(1, dt * (hand ? 11 : 20)); const o = this.out[i]!, wig = hand ? Math.sin(s.time * 11 + i) * 0.07 : 0;
      s.put(id, x, y, stun ? 'dizzy' : hand ? 'clap' : warn || open ? 'scare' : 'idle', { dir: x > 0 ? -1 : 1, z: y });
      const [ax, ay, r] = ARM[i]!; if (o > 0.05) s.batch.push({ z: i === 1 ? y + 0.02 : 3.2 + i * 0.01, f: 'tay.0.0', x: ax, y: ay, s: U * 1.0, sy: 0.25 + o * 0.85 + wig, sx: 0.95, rot: r + wig * 0.6, tint: s.tint(id) });
      if (hand && !open) { const t = i === 1 ? [0.2, 2.35] : [Math.sign(x) * 1.15, 2.4]; s.batch.push({ z: y + 0.03, f: 'banh.0.0', x: t[0]!, y: t[1]! - Math.abs(wig) * 2, s: U * 0.8 }); }
      // số bánh đã cất và tiến độ của cái đang lấy
      const bx = x, by = y + 0.3 + s.u(s.small ? 28 : 38); s.batch.push({ z: 44, f: 'banh.0.0', x: bx - 0.42, y: by + 0.1, s: U * 0.82 }); s.mark(`b${i}`, `× ${m.bank[id]}`, bx + 0.32, by, 'far'); if (m.prog) s.bar(bx, by + s.u(s.small ? 18 : 24), m.prog[id]!, 0.95, id === s.me ? undefined : [1.2, 0.85, 0.55]);
    });
    if (king && on) { const n = kids.filter((i) => m.hand[i]).length; if (n && m.eye === 'sleep') s.mark('dem', `${n} tay trên đĩa`, 0, PLATE + 0.72, 'far yes'); }
    Object.assign(s.aim, { x: 0, y: s.aspect < 1 ? 0.6 : s.small ? 1.6 : 1.45, h: Math.max(s.small ? 11 : 10.4, 11.4 / s.aspect), free: true });
  }
}
