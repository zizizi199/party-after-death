import type { Rng } from '../rng.ts';
import type { MgView, Pid } from '../types.ts';
import { type Body, dist, heading, Minigame, type MgInput, r1, type Roles, steer, ticks } from './base.ts';
import { CFG, TICK_MS } from './config.ts';

const C = CFG.hotpot, [CX, CY, R] = C.arena, S = TICK_MS / 1000;
/** Giữ tâm vật thể trong nồi */
export const inPot = (x: number, y: number): [number, number] => { const d = Math.hypot(x - CX, y - CY); return d <= R ? [x, y] : [CX + ((x - CX) / d) * R, CY + ((y - CY) / d) * R]; };
export const potSpot = (i: number): [number, number] => { const a = (i / 3) * Math.PI * 2 - Math.PI / 2; return [CX + Math.cos(a) * 180, CY + Math.sin(a) * 180]; };
/** Lẩu Ma Biết Chạy: đôi đũa bắt ma viên, đồng đội lướt vào đầu đũa để cứu. */
export class HotpotGame extends Minigame {
  bodies: Body[]; eaten = 0; saves: Record<Pid, number> = {}; wind = 0; held: Pid | null = null; hold = 0; dead: Record<Pid, number> = {}; shield: Record<Pid, number> = {}; private dir: Record<Pid, [number, number]> = {};
  constructor(ids: Pid[], rng: Rng, roles?: Roles) {
    super('hotpot', ids, rng, roles); let g = 0;
    this.bodies = ids.map((id) => { const [x, y] = id === this.king ? [CX, CY] : potSpot(g++); this.dead[id] = this.shield[id] = this.saves[id] = 0; return { id, x: x!, y: y!, ix: 0, iy: 0, heard: -99, f: Math.atan2(CY - y!, CX - x!), vx: 0, vy: 0, act: false, alt: false, cd: 0, cd2: 0, dash: 0 }; });
  }
  get king(): Pid { return this.roles.solo ?? this.ids[0]!; }
  get stick() { return this.bodies.find((b) => b.id === this.king)!; }
  input(id: Pid, m: MgInput) { const b = this.bodies.find((k) => k.id === id); if (!b) return; if (m.t === 'mv') steer(b, m, this.total); if (m.t === 'act' && id === this.king) b.act = true; if (m.t === 'dash' && id !== this.king) b.alt = true; }
  protected override step() {
    const k = this.stick, ghosts = this.bodies.filter((b) => b !== k), rescue: Body[] = [];
    for (const b of this.bodies) {
      b.cd = Math.max(0, b.cd - 1); b.cd2 = Math.max(0, b.cd2 - 1); this.shield[b.id] = Math.max(0, this.shield[b.id]! - 1); if (this.off.has(b.id)) b.ix = b.iy = 0;
      const x = b.x, y = b.y; b.vx = b.vy = 0;
      if (this.dead[b.id]! > 0) { b.alt = false; if (--this.dead[b.id]! === 0) { const far = [0, 1, 2].map(potSpot).sort((p, q) => Math.hypot(q[0] - k.x, q[1] - k.y) - Math.hypot(p[0] - k.x, p[1] - k.y))[0]!; [b.x, b.y] = far; this.shield[b.id] = ticks(C.shieldMs); this.events.push({ e: 'spawn', id: b.id }); } continue; }
      heading(b, this.total); if (b === k ? this.wind > 0 || this.held !== null : this.held === b.id) { b.alt = false; if (b === k) b.act = false; continue; }
      if (b !== k && b.alt && b.cd2 <= 0) { b.dash = ticks(C.dashMs); b.cd2 = ticks(C.dashCdMs); this.dir[b.id] = [Math.cos(b.f), Math.sin(b.f)]; this.events.push({ e: 'dash', id: b.id }); } b.alt = false;
      if (b.dash > 0) { const [dx, dy] = this.dir[b.id]!, q = C.dashDistance / ticks(C.dashMs); [b.x, b.y] = inPot(b.x + dx * q, b.y + dy * q); b.dash--; if (this.held && this.held !== b.id && seg(x, y, b.x, b.y, k.x, k.y) <= C.rescueRadius) rescue.push(b); }
      else { const v = (b === k ? C.aimSpeed : C.speed) * S; [b.x, b.y] = inPot(b.x + b.ix * v, b.y + b.iy * v); }
      b.vx = (b.x - x) * 20; b.vy = (b.y - y) * 20;
    }
    if (this.held) {
      const v = this.bodies.find((b) => b.id === this.held)!; this.hold--;
      // Cứu đúng nhịp gắp ra bát vẫn được tính; hai người cùng lao vào chỉ tính một lần cứu
      if (rescue.length) { const by = this.nearest(rescue, (b) => dist(b, k))!; this.saves[by.id]!++; this.held = null; this.shield[v.id] = ticks(C.shieldMs); k.cd = ticks(C.cdMs); this.events.push({ e: 'bump', id: by.id, to: v.id, steal: false }); }
      else if (this.hold <= 0) { this.eaten++; this.held = null; this.dead[v.id] = ticks(C.respawnMs); k.cd = ticks(C.cdMs); this.events.push({ e: 'squash', id: v.id }); }
    } else if (this.wind > 0) {
      if (--this.wind === 0) { const t = this.nearest(ghosts.filter((b) => this.dead[b.id]! <= 0 && this.shield[b.id]! <= 0 && dist(b, k) <= C.grabRadius), (b) => dist(b, k)); if (t) { this.held = t.id; this.hold = ticks(C.holdMs); t.dash = 0; this.events.push({ e: 'grab', id: t.id }); } else { k.cd = ticks(C.cdMs); this.events.push({ e: 'swing', id: k.id }); } }
    } else if (k.act && k.cd <= 0) { this.wind = ticks(C.windupMs); this.events.push({ e: 'windup' }); }
    k.act = false;
  }
  /** st: 1 lướt, 2 đang bị kẹp, 8 đã bị ăn, 16 miễn kẹp */
  view(): MgView {
    return { k: 'hotpot', ...this.head(), king: this.king, p: this.bodies.map((b) => ({ id: b.id, x: r1(b.x), y: r1(b.y), vx: r1(b.vx), vy: r1(b.vy), f: r1(b.f), st: (b.dash > 0 ? 1 : 0) | (this.held === b.id ? 2 : 0) | (this.dead[b.id]! > 0 ? 8 : 0) | (this.shield[b.id]! > 0 ? 16 : 0), cd: b.cd / ticks(C.cdMs), cd2: b.cd2 / ticks(C.dashCdMs) })), wind: this.wind / ticks(C.windupMs), held: this.held, hold: this.held ? this.hold / ticks(C.holdMs) : 0, eaten: this.eaten, need: C.soloTarget, score: this.scores() };
  }
  scores() { return Object.fromEntries(this.ids.map((i) => [i, i === this.king ? this.eaten : this.saves[i]!])); }
  override rankKeys() { const w = this.eaten >= C.soloTarget; return Object.fromEntries(this.ids.map((i) => [i, Number((i === this.king) === w)])); }
}
/** Khoảng cách từ điểm p tới đoạn ab */
const seg = (ax: number, ay: number, bx: number, by: number, px: number, py: number) => { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0; return Math.hypot(ax + dx * t - px, ay + dy * t - py); };
