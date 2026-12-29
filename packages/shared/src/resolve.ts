import { BOARD, defaultRoute, distance, routes, slide } from './board.ts';
import { CELLS, ITEM_IDS, ITEMS, RULES } from './constants.ts';
import { line } from './mc.ts';
import type { Rng } from './rng.ts';
import type { Effect, EventId, ItemId, Pending, Pid, Plan, Ride, Stats, StatMap, Step, StepBody } from './types.ts';

export interface PlayerState {
  id: Pid; name: string; seat: number; bot: boolean; online: boolean;
  pos: number; souls: number; points: number; hp: number; tickets: number; items: ItemId[];
  dice: number; plan: Plan; mgWins: number; stats: Stats;
  /** Miễn sát thương tới hết vòng này. */
  immuneUntil: number;
}
export interface Trap { cell: number; on: boolean; owner: Pid | null }
export interface BoardState {
  round: number; event: EventId | null; rain: number[]; traps: Trap[];
  players: PlayerState[]; harm: Record<Pid, Record<Pid, number>>; highlights: { round: number; text: string }[];
}
export interface Resolution { steps: Step[]; pending: Record<Pid, Pending> }

export const stopAt = (path: number[]) => path[path.length - 1]!;
export const deathLoss = (souls: number) => Math.floor(souls * RULES.deathDrop);

/** Đích của kế hoạch tự lái; đích sai thì về tuyến mặc định. */
export function planPath(p: PlayerState): number[] {
  const m = p.plan.move;
  return (m?.kind === 'drive' && routes(p.pos, p.dice).get(m.to)) || defaultRoute(p.pos, p.dice);
}

/** Lần theo chuỗi đi ké. `dead` là những người vừa bị hạ trước lúc khởi hành. */
export function followChain(id: Pid, rideOf: Record<Pid, Pid | null>, dead: Set<Pid>): { kind: 'driver'; id: Pid } | { kind: 'loop' } | { kind: 'broken'; id: Pid } {
  const seen = new Set<Pid>();
  let cur = id;
  for (;;) {
    if (dead.has(cur)) return { kind: 'broken', id: cur };
    if (seen.has(cur)) return { kind: 'loop' };
    seen.add(cur);
    const nx = rideOf[cur];
    if (!nx) return { kind: 'driver', id: cur };
    cur = nx;
  }
}

/**
 * Giải quyết một lượt bàn cờ theo đúng 7 bước của mục 06, sửa thẳng `st` và trả về kịch bản để client diễn lại.
 */
export function resolveRound(st: BoardState, rng: Rng): Resolution {
  const steps: Step[] = [], pending: Record<Pid, Pending> = {};
  const by = (id: Pid) => st.players.find((p) => p.id === id)!;
  // Ưu tiên theo ghế, ghế đi đầu đổi sau mỗi vòng
  const n = st.players.length;
  const order = st.players.map((_, i) => st.players[(i + st.round - 1) % n]!);
  const snap = (): StatMap => Object.fromEntries(st.players.map((p) => [p.id, [p.pos, p.hp, p.souls, p.points, p.tickets]]));
  const push = (dur: number, b: StepBody) => { steps.push({ ...b, dur, s: snap() } as Step); };
  const say = (l: { text: string; mood: 'calm' | 'laugh' | 'angry' | 'sly' }) => push(1.9, { t: 'say', ...l });
  const harm = (a: Pid, b: Pid) => { if (a !== b) { st.harm[a]![b]!++; by(b).stats.suffered++; } };
  const note = (text: string) => st.highlights.push({ round: st.round, text });
  const immune = (p: PlayerState) => p.immuneUntil >= st.round;
  const take = (p: PlayerState, k: number) => { const v = Math.min(p.souls, k); p.souls -= v; return v; };
  const hurt = (p: PlayerState, d: number) => { if (immune(p)) return 0; const v = Math.min(p.hp, d); p.hp -= v; return v; };
  const consume = (p: PlayerState, it: ItemId) => { const i = p.items.indexOf(it); if (i >= 0) p.items.splice(i, 1); };
  let said = 0;
  const quip = (l: { text: string; mood: 'calm' | 'laugh' | 'angry' | 'sly' }) => { if (said < 2) { said++; say(l); } };

  const rideOf: Record<Pid, Pid | null> = {};
  for (const p of st.players) {
    const m = p.plan.move;
    rideOf[p.id] = m?.kind === 'ride' && st.event !== 'noride' && m.on !== p.id && st.players.some((k) => k.id === m.on) && (st.event === 'taxi' || p.tickets > 0) ? m.on : null;
  }
  const use = (p: PlayerState) => (p.plan.item && p.items.includes(p.plan.item) ? p.plan.item : null);
  const path: Record<Pid, number[]> = {}, slip: Record<Pid, number> = {};
  for (const p of st.players) { path[p.id] = planPath(p); slip[p.id] = 0; }

  // 1. Phòng thủ
  const shield = new Set<Pid>(), ext = new Set<Pid>();
  for (const p of order) {
    const it = use(p);
    if (it !== 'shield' && it !== 'ext') continue;
    consume(p, it); (it === 'shield' ? shield : ext).add(p.id);
    push(0.8, { t: 'item', by: p.id, item: it, target: null, cell: null, fail: false, fx: [] });
  }

  // 2. Vị trí: vỏ chuối đổi số bước của tài xế
  for (const p of order) {
    if (use(p) !== 'banana') continue;
    const tg = p.plan.target;
    if (!tg || tg === p.id || !st.players.some((k) => k.id === tg)) continue;
    const back = rideOf[tg] !== null;
    if (!back) {
      consume(p, 'banana'); harm(p.id, tg); p.stats.hits++;
      if (!slip[tg]) { slip[tg] = RULES.bananaSteps; path[tg] = slide(path[tg]!, RULES.bananaSteps); }
    }
    push(1.1, { t: 'item', by: p.id, item: 'banana', target: tg, cell: null, fail: back, fx: back ? [{ id: p.id, note: 'Trượt, vỏ chuối trả lại' }] : [] });
  }

  // 3. Tấn công
  const dead = new Set<Pid>();
  const kill = (p: PlayerState) => {
    const lost = deathLoss(p.souls);
    p.souls -= lost; p.pos = 0; p.hp = RULES.maxHp; p.immuneUntil = st.round + 1; p.stats.deaths++;
    push(1.5, { t: 'death', id: p.id, lost });
  };
  for (const p of order) {
    const it = use(p);
    if (it !== 'dep' && it !== 'phao' && it !== 'magnet') continue;
    const fx: Effect[] = [];
    const strike = (t: PlayerState, f: () => Effect) => {
      if (shield.delete(t.id)) { fx.push({ id: t.id, blocked: true }); return false; }
      fx.push(f()); harm(p.id, t.id); p.stats.hits++;
      return true;
    };
    if (it === 'phao') {
      const cell = p.plan.cell;
      if (cell === null || !BOARD[cell]) continue;
      consume(p, it);
      for (const t of order) if (t !== p && !dead.has(t.id) && distance(t.pos, cell) <= RULES.phaoRange) strike(t, () => ({ id: t.id, hp: -hurt(t, RULES.phaoDmg) }));
      push(1.6, { t: 'item', by: p.id, item: it, target: null, cell, fail: !fx.length, fx });
    } else {
      const t = st.players.find((k) => k.id === p.plan.target);
      if (!t || t === p) continue;
      consume(p, it);
      if (it === 'dep') { if (strike(t, () => ({ id: t.id, hp: -hurt(t, RULES.depDmg) }))) p.stats.depHits++; }
      else strike(t, () => { const v = take(t, RULES.magnetMax); p.souls += v; p.stats.stolen += v; fx.push({ id: p.id, souls: v }); return { id: t.id, souls: -v }; });
      push(1.4, { t: 'item', by: p.id, item: it, target: t.id, cell: null, fail: false, fx });
    }
    for (const t of order) if (t.hp <= 0 && !dead.has(t.id)) { dead.add(t.id); kill(t); note(`${p.name} hạ ${t.name} ngay trước giờ khởi hành`); }
  }

  // 4. Đi ké
  const loops: Pid[] = [], broken: Record<Pid, Pid[]> = {}, riders: Record<Pid, Pid[]> = {};
  for (const p of st.players) {
    if (!rideOf[p.id] || dead.has(p.id)) continue;
    const end = followChain(p.id, rideOf, dead);
    if (end.kind === 'broken') { (broken[end.id] ??= []).push(p.id); continue; }
    if (st.event !== 'taxi') p.tickets--;
    p.stats.rides++;
    if (end.kind === 'loop') loops.push(p.id);
    else (riders[end.id] ??= []).push(p.id);
  }
  // Người bám trực tiếp tài xế ngồi trước, rồi tới người bám họ
  const depth = (id: Pid) => { let k = 0, c: Pid | null = id; while (c && rideOf[c] && k < 9) { k++; c = rideOf[c]!; } return k; };
  for (const [d, w] of Object.entries(broken)) { push(1.4, { t: 'broken', who: w, driver: d }); quip(line(rng, 'broken')); }
  if (loops.length) {
    push(2.0, { t: 'loop', who: loops });
    say(line(rng, 'loop')); said++;
    note(`${loops.map((i) => by(i).name).join(', ')} đi ké vòng tròn, không ai cầm lái`);
  }

  // 5. Di chuyển
  const rides: Ride[] = [];
  for (const p of order) if (!rideOf[p.id] && !dead.has(p.id)) rides.push({ driver: p.id, riders: (riders[p.id] ?? []).sort((a, b) => depth(a) - depth(b)), path: path[p.id]!, slip: slip[p.id]! });
  if (rides.length) {
    for (const r of rides) for (const id of [r.driver, ...r.riders]) by(id).pos = stopAt(r.path);
    push(1.0 + Math.max(...rides.map((r) => (r.path.length - 1) * 0.36 + (r.slip ? 0.5 : 0) + (r.riders.length ? 0.5 : 0))), { t: 'move', rides });
    const full = rides.find((r) => r.riders.length >= 3);
    if (full) { quip(line(rng, 'full', by(full.driver).name)); note(`${by(full.driver).name} chở cả hội trên một chiếc xe`); }
  }

  // 6. Ô đích
  const bag = (p: PlayerState, it: ItemId, fx: Effect[]) => {
    if (p.items.length < RULES.maxItems) { p.items.push(it); fx.push({ id: p.id, got: true, note: ITEMS[it].name }); }
    else { pending[p.id] = { kind: 'swap', item: it }; fx.push({ id: p.id, note: 'Túi đầy, chọn món để đổi' }); }
  };
  for (const r of rides) {
    const cell = stopAt(r.path), type = BOARD[cell]!.type, drv = by(r.driver), who = [drv, ...r.riders.map(by)], fx: Effect[] = [];
    const fare = Math.min(RULES.fareMax, r.riders.length);
    drv.souls += fare; drv.stats.carried += r.riders.length;
    const gain = (p: PlayerState, v: number) => { p.souls += v; fx.push({ id: p.id, souls: v }); };
    let betray = false, trap: 'set' | 'hit' | undefined, owner: Pid | null | undefined;
    const bad = (hit: (p: PlayerState) => Effect) => {
      for (const p of who) {
        if (ext.has(p.id)) { fx.push({ id: p.id, blocked: true }); continue; }
        fx.push(hit(p));
        if (p === drv) p.stats.selfTrap++;
        else { harm(drv.id, p.id); if (ext.has(drv.id)) betray = true; }
      }
    };
    if (st.rain.includes(cell)) for (const p of who) gain(p, RULES.rainSouls);
    switch (type) {
      case 'soul': for (const p of who) gain(p, rng.int(2, 4)); break;
      case 'burn': bad((p) => ({ id: p.id, hp: -hurt(p, RULES.burnDmg) })); break;
      case 'toll': bad((p) => ({ id: p.id, souls: -take(p, RULES.tollSouls) })); break;
      case 'trap': {
        const tr = st.traps.find((k) => k.cell === cell)!;
        if (tr.on) {
          trap = 'hit'; owner = tr.owner;
          const own = tr.owner ? by(tr.owner) : null;
          let got = 0;
          bad((p) => { const v = take(p, RULES.trapSouls); if (own && own !== p) { got += v; harm(own.id, p.id); } return { id: p.id, hp: -hurt(p, RULES.trapDmg), souls: -v }; });
          if (own && got) { own.souls += got; own.stats.stolen += got; fx.push({ id: own.id, souls: got }); }
          tr.on = false; tr.owner = null;
        } else { trap = 'set'; tr.on = true; tr.owner = drv.id; owner = drv.id; fx.push({ id: drv.id, note: 'Đã đặt bẫy' }); }
        break;
      }
      case 'item': for (const p of who) bag(p, rng.pick(ITEM_IDS), fx); break;
      case 'shop': for (const p of who) pending[p.id] = { kind: 'shop', offers: rng.shuffle(ITEM_IDS).slice(0, RULES.shopOffers).map((item) => ({ item, price: ITEMS[item].price })) }; break;
      case 'bank': for (const p of who) {
        const k = Math.floor(p.souls / RULES.soulsPerPoint);
        p.points += k; p.souls -= k * RULES.soulsPerPoint;
        fx.push(k ? { id: p.id, points: k, souls: -k * RULES.soulsPerPoint } : { id: p.id, note: `Chưa đủ ${RULES.soulsPerPoint} linh hồn` });
      } break;
      case 'event': for (const p of who) {
        const e = rng.int(0, 5);
        if (e === 0) gain(p, 4);
        else if (e === 1) { p.tickets++; fx.push({ id: p.id, tickets: 1 }); }
        else if (e === 2) { const h = Math.min(3, RULES.maxHp - p.hp); p.hp += h; fx.push({ id: p.id, hp: h, ...(h ? {} : { note: 'Khỏe re' }) }); }
        else if (e === 3) bag(p, rng.pick(ITEM_IDS), fx);
        else if (e === 4) fx.push({ id: p.id, souls: -take(p, 3) });
        else fx.push({ id: p.id, hp: -hurt(p, 2) });
      } break;
      case 'start': break;
    }
    if (betray) drv.stats.betrayals++;
    push(fx.length || fare ? (betray ? 2.6 : 1.7) : 0.7, { t: 'land', cell, type, driver: drv.id, who: who.map((p) => p.id), fx, fare, betray, trap, owner });
    if (betray) { quip(line(rng, 'betray', drv.name)); note(`${drv.name} chở ${r.riders.map((i) => by(i).name).join(', ')} thẳng vào ${CELLS[type].name} rồi bật bình cứu hỏa`); }
    else if (fx.some((f) => f.id === drv.id && !f.blocked) && (type === 'burn' || type === 'toll' || trap === 'hit') && rng.chance(0.5)) quip(line(rng, 'self', drv.name));
    else if (type === 'bank' && fx.some((f) => (f.points ?? 0) >= 2) && rng.chance(0.5)) quip(line(rng, 'bank', by(fx.find((f) => (f.points ?? 0) >= 2)!.id).name));
    for (const p of who) if (p.hp <= 0) { kill(p); delete pending[p.id]; note(`${p.name} gục tại ${type === 'trap' ? 'ô bẫy' : 'ô ' + (cell + 1)}`); quip(line(rng, 'death', p.name)); }
  }
  return { steps, pending };
}
