import type { FanView, MgEvent } from '@pad/shared';
import { sfx } from '../../audio.ts';
import { app, live } from '../../store.ts';
import type { Stage } from '../stage.ts';
import { U } from '../units.ts';

export const STALL_X = [-4.7, 0, 4.7]; const SY = 2.3, SS = 1.18, FRONT = 4.05, TOP = 1.2;
/** Quạt Bay Chợ Ma. */
export class FanScene {
  private key = ''; private v: FanView | null = null; private from: number[] = [0, 1, 2]; private px: number[] = []; private kx = 0; private blow = ''; private guard = [0, 0, 0]; private first: { pid: string; k: number } | null = null;
  constructor(private s: Stage) {}
  reset() { this.key = ''; this.v = null; this.px = []; this.kx = 0; this.first = null; }
  tap(x: number, y: number) { const i = STALL_X.findIndex((a) => Math.abs(x - a) < 2 && y > -1.6 && y < 4.6); if (i >= 0) this.choose(i); }
  /** Quỷ gió: bấm quầy chính (dồn cả ba), bấm thêm quầy khác thì chia hai và một. Chủ quán: đứng yên hoặc sang quầy kề. */
  choose(i: number) {
    const m = this.v, ss = app.get().session; if (!m || !ss || i > 2) return; const c = m.crew.indexOf(this.s.me);
    if (m.king === this.s.me && m.stage === 'aim') { sfx.click(); const l = [0, 0, 0], f = this.first; if (f?.pid === m.pid && f.k !== i) { l[f.k] = 2; l[i] = 1; this.first = null; } else { l[i] = 3; this.first = f?.pid === m.pid ? null : { pid: m.pid, k: i }; } ss.send({ t: 'set', l }); }
    if (c >= 0 && m.stage === 'brace') { if (Math.abs(m.pos[c]! - i) > 1) { sfx.sad(); return; } sfx.click(); ss.send({ t: 'choose', v: i }); }
  }
  play(m: FanView, ev: MgEvent[], dt: number, on: boolean) {
    const s = this.s, king = m.king === s.me, show = m.stage === 'reveal', t = m.dur - m.left, mine = m.crew.indexOf(s.me); this.v = m;
    const key = JSON.stringify([m.pid, m.plan, m.power, m.saved, on]); if (key !== this.key) { this.key = key; app.set({ mgv: m }); } live.dur = m.dur; live.stage = m.stage; live.holder = null;
    for (const e of ev) { if (e.e === 'warn') { sfx.warn(); s.shake = 0.08; } if (e.e === 'reveal') { sfx.whiff(); s.shake = 0.2; s.pop(m.last === 3 ? 'Giữ trọn 3 món!' : `Giữ ${m.last}, bay ${3 - m.last}`, '', 0, -1.0, (m.last === 3) !== king ? 'good' : 'bad', 0.35);   } }
    if (show && m.last < 3 && t > 0.33 && this.blow !== m.pid) { this.blow = m.pid; sfx.poof(); } if (!show) this.from = [...m.pos]; this.guard = [0, 1, 2].map((k) => m.pos.filter((p) => p === k).length);
    // quỷ gió bay trên mái
    const goal = m.power && (king || show) ? STALL_X[m.strong >= 0 ? m.strong : m.power.indexOf(Math.max(...m.power))]! * 0.8 : Math.sin(s.time * 1.1) * 3; this.kx += (goal - this.kx) * Math.min(1, dt * 6); const ky = -1.15 + Math.sin(s.time * 3) * 0.12;
    s.put(m.king, this.kx, ky, show ? (m.last === 3 ? 'cry' : 'win') : m.stage === 'brace' ? 'clap' : 'idle', { s: 1.05, shadow: false, ring: false, z: 0.5 }); s.batch.push({ z: 0.6, f: 'quatla.0.0', x: this.kx + 0.75, y: ky - 0.35, s: U * 0.95, rot: 0.35 + Math.sin(s.time * (show ? 26 : 6)) * (show ? 0.5 : 0.15) }); if (king && on) s.batch.push({ z: 40, f: 'you.0.0', x: this.kx, y: ky - 2.0, s: U * 1.2, tint: [0.4, 0.93, 0.75] });
    STALL_X.forEach((x, k) => {
      const pw = m.power?.[k] ?? 0, up = m.strong === k, lost = show ? Math.max(0, pw - this.guard[k]!) : 0, sh = show && pw && t > 0.2 ? Math.sin(s.time * 50) * 0.04 * pw : 0;
      s.batch.push({ z: 1.9, f: 'shadow.0.0', x, y: SY + 0.05, s: U * 3.2 }); s.batch.push({ z: 2, f: `quay.${k}.0`, x: x + sh, y: SY, s: U * SS, rot: sh * 0.2 }); s.batch.push({ z: 2.2, f: `co.${up ? 1 : 0}.0`, x: x + 1.38, y: up ? 1.35 : 1.4, s: U * (up ? 1.2 : 0.95), rot: up ? Math.sin(s.time * 13) * 0.09 : 0 });
      for (let i = 0; i < 3; i++) { const fly = i >= 3 - lost && t > 0.32 ? (t - 0.32) / 0.55 : 0; s.batch.push({ z: fly ? 38 : 2.1, f: `hang.${k}.0`, x: x + (i - 1) * 0.78 + fly * (2 + i), y: TOP - Math.sin(Math.min(1, fly) * 2.2) * 2.6, s: U * (0.95 + fly * 0.3), rot: fly * 9 }); }
      // luồng gió: người ra gió thấy trước, cả hội thấy khi lật
      if (king && m.power && !show && pw) for (let i = 0; i < pw; i++) s.batch.push({ z: 39, f: `gio.${Math.floor(s.time * 8 + i) % 3}.0`, x: x + (i - (pw - 1) / 2) * 0.85, y: -0.4, s: U * 0.62 });
      if (show) for (let i = 0; i < pw; i++) { const u = Math.min(1, t / 0.32), ok = i < this.guard[k]!, gx = x + (i - (pw - 1) / 2) * 1.15; s.batch.push({ z: 37, f: `gio.${Math.floor(s.time * 14 + i) % 3}.0`, x: gx + (1 - u) * (this.kx - gx), y: -1.6 + u * (ok ? 3.1 : 2.4), s: U * (0.7 + u * 0.35), a: t > 0.5 ? Math.max(0, 1 - (t - 0.5) * 4) : 1 }); if (ok && t > 0.3) s.batch.push({ z: 39, f: 'khien.0.0', x: gx, y: 2.45, s: U * 0.95 * Math.min(1, (t - 0.3) * 9) }); }
      const can = on && (king ? m.stage === 'aim' : mine >= 0 && m.stage === 'brace' && Math.abs(m.pos[mine]! - k) <= 1); if (can) s.mark(`q${k}`, String(k + 1), x - 1.62, 1.8, (king ? pw > 0 : m.plan?.[mine] === k) ? 'num on' : 'num'); if (king && pw && !show) s.mark(`w${k}`, `${pw} luồng`, x, -0.95, 'far');
    });
    const seat = (list: number[], i: number) => { const g = list.map((p, j) => [p, j] as const).filter(([p]) => p === list[i]).map(([, j]) => j); return STALL_X[list[i]!]! + (g.indexOf(i) - (g.length - 1) / 2) * 1.12; };
    m.crew.forEach((id, i) => {
      const u = Math.min(1, t / 0.28), x0 = seat(this.from, i), x1 = seat(m.pos, i), x = show ? x0 + (x1 - x0) * u : (this.px[i] ?? x1) + (x1 - (this.px[i] ?? x1)) * Math.min(1, dt * 10); this.px[i] = x; const moving = show && u < 1 && Math.abs(x1 - x0) > 0.5, idle = m.stage === 'brace' ? 'scare' : 'idle';
      s.put(id, x, FRONT, moving ? 'run' : show ? (t > 0.4 && m.last < 2 ? 'cry' : 'hold') : idle, { dir: moving ? Math.sign(x1 - x0) : x > 0 ? -1 : 1 });
      const p = m.plan?.[i]; if (p !== null && p !== undefined && p !== m.pos[i]) { const T = m.pos.map((q, j) => m.plan![j] ?? q), gx = seat(T, i); s.batch.push({ z: FRONT + 0.05, f: `${s.actors.get(id)!.char}.run.${Math.floor(s.time * 12) % 8}`, x: gx, y: FRONT + 0.28, s: U * 0.95, a: 0.6, sx: gx < x ? -1 : 1 }); s.batch.push({ z: 36, f: 'fx.pull.0', x: (x + gx) / 2, y: FRONT - 0.6, s: U * 0.6, rot: gx < x ? Math.PI : 0, tint: s.tint(id) }); }
      if (id === s.me && on && !show) s.batch.push({ z: 40, f: 'you.0.0', x, y: FRONT - 1.85 - Math.abs(Math.sin(s.time * 5)) * 0.1, s: U * 1.2, tint: [0.4, 0.93, 0.75] });
    });
    Object.assign(s.aim, { x: 0, y: s.aspect < 1 ? 0.2 : s.small ? 0.75 : 0.35, h: Math.max(s.small ? 11.4 : 11.2, 13.4 / s.aspect), free: true });
  }
}
