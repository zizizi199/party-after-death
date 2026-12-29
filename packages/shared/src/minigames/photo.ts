import type { MgView, Pid } from '../types.ts';
import type { Rng } from '../rng.ts';
import { type Body, clampX, clampY, dist, heading, Minigame, type MgInput, r1, spawn, steer, ticks } from './base.ts';
import { CFG, type Mission, MISSIONS, TICK_MS, WORLD } from './config.ts';
import { photoScore } from './score.ts';

const C = CFG.photo, PLACE: Mission[] = ['center', 'chicken', 'left'];
/** Ảnh Thờ Tập Thể. */
export class PhotoGame extends Minigame {
  bodies: Body[] = []; cards: Record<Pid, Mission> = {}; air: Record<Pid, number> = {}; score: Record<Pid, number> = {}; delta: Record<Pid, number> = {};
  constructor(ids: Pid[], rng: Rng) { super('photo', ids, rng); for (const i of ids) { this.score[i] = 0; this.air[i] = 0; } }
  private deal() {
    const last = this.cards; let m: Mission[];
    do m = this.rng.shuffle(MISSIONS).slice(0, this.ids.length); while (!m.some((k) => PLACE.includes(k)) || this.ids.some((id, i) => last[id] === m[i]));
    this.cards = Object.fromEntries(this.ids.map((id, i) => [id, m[i]!]));
  }
  protected override enter() {
    if (this.stage === 'read') { this.deal(); this.delta = {}; this.bodies = spawn(this.ids, this.round); for (const i of this.ids) this.air[i] = 0; if (this.round) this.events.push({ e: 'round' }); }
    if (this.stage === 'pose') this.events.push({ e: 'go' });
    if (this.stage === 'freeze') { const s = photoScore(this.ids.map((id) => { const b = this.bodies.find((k) => k.id === id)!; return [b.x, b.y, this.air[id]! > 0, this.cards[id]!]; })); this.ids.forEach((id, i) => { this.delta[id] = s[i]!; this.score[id]! += s[i]!; }); this.events.push({ e: 'reveal' }); }
  }
  input(id: Pid, m: MgInput) { const b = this.bodies.find((k) => k.id === id); if (!b) return; if (m.t === 'mv') steer(b, m, this.total); if (this.stage !== 'pose') return; if (m.t === 'act') b.act = true; if (m.t === 'dash') b.alt = true; }
  protected override step() {
    if (this.stage !== 'pose') return;
    const d = (WORLD.speed * TICK_MS) / 1000;
    for (const b of this.bodies) {
      b.cd = Math.max(0, b.cd - 1); b.cd2 = Math.max(0, b.cd2 - 1); this.air[b.id] = Math.max(0, this.air[b.id]! - 1);
      if (this.off.has(b.id)) b.ix = b.iy = 0; heading(b, this.total); const x = b.x, y = b.y;
      if (b.alt && b.cd2 <= 0) { this.air[b.id] = ticks(C.jumpMs); b.cd2 = ticks(C.jumpCdMs); b.act = false; this.events.push({ e: 'jump', id: b.id }); } b.alt = false;
      if (this.air[b.id]! <= 0) { b.x = clampX(b.x + b.ix * d); b.y = clampY(b.y + b.iy * d); }
      b.vx = (b.x - x) * 20; b.vy = (b.y - y) * 20;
    }
    const snap = this.bodies.map((b) => ({ id: b.id, x: b.x, y: b.y, f: b.f })), push: Record<Pid, [number, number]> = {};
    for (const b of this.bodies) {
      if (!b.act) continue; b.act = false; if (b.cd > 0 || this.air[b.id]! > 0) continue;
      const me = snap.find((s) => s.id === b.id)!, t = this.nearest(snap.filter((s) => s.id !== b.id && this.air[s.id]! <= 0 && dist(s, me) <= C.pushRange), (s) => dist(s, me)); b.cd = ticks(C.pushCdMs);
      if (!t) { this.events.push({ e: 'swing', id: b.id }); continue; }
      const l = dist(t, me), ux = l > 1e-6 ? (t.x - me.x) / l : Math.cos(me.f), uy = l > 1e-6 ? (t.y - me.y) / l : Math.sin(me.f), p = (push[t.id] ??= [0, 0]); p[0] += ux * C.push; p[1] += uy * C.push; this.events.push({ e: 'bump', id: b.id, to: t.id, steal: false });
    }
    for (const b of this.bodies) { const p = push[b.id]; if (!p) continue; const l = Math.hypot(...p), k = l > C.push ? C.push / l : 1; b.x = clampX(b.x + p[0] * k); b.y = clampY(b.y + p[1] * k); }
  }
  /** st: 32 đang nhảy */
  view(id: Pid | null): MgView {
    const show = this.stage === 'freeze';
    return { k: 'photo', ...this.head(), p: this.bodies.map((b) => ({ id: b.id, x: r1(b.x), y: r1(b.y), vx: show ? 0 : r1(b.vx), vy: show ? 0 : r1(b.vy), f: r1(b.f), st: this.air[b.id]! > 0 ? 32 : 0, cd: b.cd / ticks(C.pushCdMs), cd2: b.cd2 / ticks(C.jumpCdMs) })), card: (id && this.cards[id]) || null, cards: show ? { ...this.cards } : null, delta: show ? { ...this.delta } : null, score: { ...this.score } };
  }
  scores() { return { ...this.score }; }
}
