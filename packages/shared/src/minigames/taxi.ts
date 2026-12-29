import type { MgView, Pid } from '../types.ts';
import type { Rng } from '../rng.ts';
import { Minigame, type MgInput, r1, type Roles, ticks } from './base.ts';
import { CFG, TICK_MS } from './config.ts';

const C = CFG.taxi, S = TICK_MS / 1000;
export interface Car { team: Pid[]; x: number; s: number; v: number; stop: number; stun: number; hit: Set<number>; dir: number; ped: number; dirAt: number; pedAt: number; done: number | null }
/** Grab Âm Phủ: hai người một xe, một người lái, một người ga phanh. */
export class TaxiGame extends Minigame {
  cars: Car[]; private gone: Record<Pid, number> = {};
  constructor(ids: Pid[], rng: Rng, roles: Roles = {}) {
    super('taxi', ids, rng, roles);
    this.cars = (roles.teams ?? [ids.slice(0, 2), ids.slice(2)]).map((team) => ({ team, x: 240, s: 0, v: 0, stop: 0, stun: 0, hit: new Set(), dir: 0, ped: 0, dirAt: -99, pedAt: -99, done: null }));
  }
  /** Đổi vai sau khi trả khách thứ nhất và thứ hai */
  swapped(c: Car) { return (Math.min(c.stop, 5) >> 1) % 2 === 1; }
  driver(c: Car) { return c.team[this.swapped(c) ? 1 : 0]!; }
  pedal(c: Car) { return c.team[this.swapped(c) ? 0 : 1]!; }
  input(id: Pid, m: MgInput) {
    const c = this.cars.find((k) => k.team.includes(id)); if (!c || ![-1, 0, 1].includes(m.v as number)) return;
    if (m.t === 'steer' && this.driver(c) === id) { c.dir = m.v as number; c.dirAt = this.total; } if (m.t === 'pedal' && this.pedal(c) === id) { c.ped = m.v as number; c.pedAt = this.total; }
  }
  /** Trợ lái khi một người mất mạng quá 2 giây; bot cũng dùng, có thêm né cọc */
  assist(c: Car, dodge = false, speed = 215): [number, number] {
    const [ts, lane] = C.stations[Math.min(c.stop, 5)]!; let tx: number = C.lanes[lane]!; const left = ts - c.s;
    if (dodge) { const h = C.hazards.find(([hs], i) => !c.hit.has(i) && hs > c.s - 60 && hs - c.s < 330); if (h && left > 230) { const hx = C.lanes[h[1]]!; if (Math.abs(tx - hx) < 90) tx = hx >= 240 ? hx - 160 : hx + 160; } }
    const dir = Math.abs(tx - c.x) <= 12 ? 0 : Math.sign(tx - c.x), cruise = dodge ? speed : 140;
    return [dir, left < (dodge ? 150 : 180) ? (c.v > 50 ? -1 : c.v < 30 ? 1 : 0) : c.v < cruise ? 1 : 0];
  }
  protected override step() {
    for (const id of this.ids) this.gone[id] = this.off.has(id) ? (this.gone[id] ?? 0) + 1 : 0;
    this.cars.forEach((c, i) => {
      if (c.done !== null) return; const now = this.total, late = C.assistMs / TICK_MS, d = this.driver(c), p = this.pedal(c), ev = (w: 'on' | 'off' | 'crash' | 'miss' | 'swap' | 'done') => this.events.push({ e: 'car', v: i, w });
      if ((now - c.dirAt) * TICK_MS > C.inputMs) c.dir = 0; if ((now - c.pedAt) * TICK_MS > C.inputMs) c.ped = 0;
      const [ad, ap] = this.assist(c), away = this.gone[d]! >= late && this.gone[p]! >= late;
      if (this.gone[d]! >= late) c.dir = ad; if (this.gone[p]! >= late) c.ped = ap; if (away) { c.v = 0; return; }
      if (c.stun > 0) { c.stun--; c.dir = c.ped = 0; return; }
      c.x = Math.max(40, Math.min(440, c.x + c.dir * C.steerSpeed * S));
      c.v = Math.max(0, Math.min(C.maxSpeed, c.v + (c.ped > 0 ? C.accel : c.ped < 0 ? -C.brake : -C.coast) * S)); c.s += c.v * S;
      const h = C.hazards.findIndex(([hs, l], j) => !c.hit.has(j) && Math.hypot(c.s - hs, c.x - C.lanes[l]!) <= C.hazardRadius);
      if (h >= 0) { c.hit.add(h); c.v = 0; c.stun = ticks(C.stunMs); ev('crash'); return; }
      const [ts, lane] = C.stations[c.stop]!;
      if (Math.abs(c.s - ts) <= C.stopRadius && Math.abs(c.x - C.lanes[lane]!) <= C.stopHalfWidth && c.v <= C.stopSpeed) { c.stop++; ev(c.stop % 2 ? 'on' : 'off'); if (c.stop === 6) { c.done = now; c.v = 0; ev('done'); } else if (c.stop % 2 === 0) { c.dir = c.ped = 0; c.dirAt = c.pedAt = -99; ev('swap'); } }
      else if (c.s > ts + C.stopRadius) { c.s = ts - 120; c.v = 0; c.stun = ticks(C.stunMs); ev('miss'); }
    });
    if (this.cars.every((c) => c.done !== null)) this.done = true;
  }
  view(id: Pid | null): MgView {
    const mine = Math.max(0, this.cars.findIndex((c) => id && c.team.includes(id))), c = this.cars[mine]!;
    return { k: 'taxi', ...this.head(), mine, car: { x: r1(c.x), s: r1(c.s), v: r1(c.v), stun: c.stun > 0, dir: c.dir, ped: c.ped, hit: [...c.hit], driver: this.driver(c), pedal: this.pedal(c) }, teams: this.cars.map((k) => ({ team: k.team, stop: k.stop, done: k.done !== null })), score: this.scores() };
  }
  scores() { return Object.fromEntries(this.cars.flatMap((c) => c.team.map((i) => [i, c.stop]))); }
  override rankKeys() { const key = (c: Car) => { if (c.done !== null) return 6e9 - c.done; const [s, l] = C.stations[c.stop]!; return c.stop * 1e9 - Math.round((c.x - C.lanes[l]!) ** 2 + (c.s - s) ** 2); }; return Object.fromEntries(this.cars.flatMap((c) => c.team.map((i) => [i, key(c)]))); }
}
