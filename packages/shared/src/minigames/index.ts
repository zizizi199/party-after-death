import type { MgKind, Pid } from '../types.ts';
import type { Rng } from '../rng.ts';
import type { Minigame, Roles } from './base.ts';
import { PearlGame } from './pearl.ts';
import { HotpotGame } from './hotpot.ts';
import { GrandpaGame } from './grandpa.ts';
import { FanGame } from './fan.ts';
import { AuctionGame } from './auction.ts';
import { BrakeGame } from './brake.ts';
import { ChickenGame } from './chicken.ts';
import { GROUP, SIDES, TEAM_SET, PLAYERS } from './config.ts';
import { FeastGame } from './feast.ts';
import { FerryGame } from './ferry.ts';
import { HideGame } from './hide.ts';
import { NoodlesGame } from './noodles.ts';
import { OddGame } from './odd.ts';
import { PhotoGame } from './photo.ts';
import { RainGame } from './rain.ts';
import { TaxiGame } from './taxi.ts';

import { PalanquinGame } from './palanquin.ts';
import { PortraitGame } from './portrait.ts';
import { KitchenGame } from './kitchen.ts';
import { ShuttleGame } from './shuttle.ts';
import { SealGame } from './seal.ts';

/** Thêm minigame: viết lớp kế thừa `Minigame`, khai báo ở đây, trong CFG/GROUP (config.ts) và MG (constants.ts). */
export const MINIGAMES: Record<MgKind, new (ids: Pid[], rng: Rng, roles?: Roles) => Minigame> = { ferry: FerryGame, brake: BrakeGame, feast: FeastGame, coffin: RainGame, chicken: ChickenGame, photo: PhotoGame, odd: OddGame, noodles: NoodlesGame, hide: HideGame, taxi: TaxiGame, pearl: PearlGame, hotpot: HotpotGame, grandpa: GrandpaGame, fan: FanGame, auction: AuctionGame, palanquin: PalanquinGame, portrait: PortraitGame, kitchen: KitchenGame, shuttle: ShuttleGame, seal: SealGame };
export const KINDS = Object.keys(MINIGAMES) as MgKind[];

/** Đưa các trò chưa chơi ở trận trước lên đầu */
const fresh = (l: MgKind[], seen: MgKind[], rng: Rng) => { const m = rng.shuffle(l); return [...m.filter((k) => !seen.includes(k)), ...m.filter((k) => seen.includes(k))]; };
/** Đêm hội đồng đội: năm trò không trùng, xen kẽ một đấu ba và hai đấu hai. `solo` là chế độ của trò mở màn. */
export function teamNight(n: number, solo: boolean, rng: Rng, seen: MgKind[] = []): MgKind[] { const bag = { solo: fresh(TEAM_SET.filter((k) => SIDES[k] === 'solo'), seen, rng), pairs: fresh(TEAM_SET.filter((k) => SIDES[k] === 'pairs'), seen, rng) }; return Array.from({ length: n }, (_, i) => { const l = bag[(i % 2 === 0) === solo ? 'solo' : 'pairs']; return l[Math.floor(i / 2) % l.length]!; }); }
/** Số trò chia phe trong một trận: trận ngắn tối đa một, trận 10 vòng thì bốn (hai trò một đấu ba, hai trò hai đấu hai) */
export const sideQuota = (n: number) => (n >= 8 ? Math.round(n * 0.4) : 1);
/** Số trò được xếp lịch trước: `want`, hoặc ít hơn khi số người không đủ chừng ấy trò khác nhau */
export const matchRounds = (players: number, want: number) => { const ok = KINDS.filter((k) => players >= PLAYERS[k][0] && players <= PLAYERS[k][1]), side = ok.filter((k) => SIDES[k]).length; return Math.max(1, Math.min(want, ok.length - side + Math.min(side, sideQuota(want)))); };
/**
 * Xếp lịch một trận: không trò nào lặp lại, có đủ vận động + bí mật + canh giờ, không lặp nhóm cơ chế liền nhau nếu còn lựa chọn,
 * không vượt số trò chia phe, ưu tiên trò chưa gặp ở trận trước. Chỉ lặp khi `pool` ít trò hơn số vòng (chế độ một trò).
 */
export function schedule(n: number, pool: MgKind[], rng: Rng, seen: MgKind[] = []): MgKind[] {
  if (n > pool.length) { const s: MgKind[] = []; while (s.length < n) { const bag = rng.shuffle(pool); if (pool.length > 1 && bag[0] === s[s.length - 1]) continue; s.push(...bag); } s.length = n; return s; }
  const own = pool.filter((k) => !SIDES[k]), solo = pool.filter((k) => SIDES[k] === 'solo'), pairs = pool.filter((k) => SIDES[k] === 'pairs'), all = solo.length + pairs.length, q = sideQuota(n);
  let best: MgKind[] = [], bestCost = Infinity;
  for (let i = 0; i < 600 && bestCost > 0; i++) {
    // trận ngắn thì có khi không có trò chia phe nào, như bốc thăm bình thường
    const want = Math.max(n - own.length, Math.min(q, all, n >= 8 ? q : rng.chance(0.6) ? 1 : 0)), a = fresh(solo, seen, rng), b = fresh(pairs, seen, rng), side: MgKind[] = []; let odd = rng.chance(0.5);
    while (side.length < want) { const k = (odd ? a.shift() ?? b.shift() : b.shift() ?? a.shift())!; side.push(k); odd = !odd; }
    const s = rng.shuffle([...fresh(own, seen, rng).slice(0, n - side.length), ...side]), g = s.map((k) => GROUP[k]), cost = g.filter((x, j) => j && x === g[j - 1]).length + (n >= 3 ? 2 * Math.max(0, 3 - new Set(g).size) : 0);
    if (cost < bestCost) { best = s; bestCost = cost; }
  }
  return best;
}
export { type Litter, PalanquinGame } from './palanquin.ts';
export { lineup, PortraitGame } from './portrait.ts';
export { KitchenGame } from './kitchen.ts';
export { type Birdie, ShuttleGame } from './shuttle.ts';
export { SealGame } from './seal.ts';
export { Stepper } from './stepper.ts';
export { BrakeGame, carX } from './brake.ts';
export { ChickenGame } from './chicken.ts';
export { FeastGame } from './feast.ts';
export { FerryGame } from './ferry.ts';
export { PearlGame } from './pearl.ts';
export { GrandpaGame } from './grandpa.ts';
export { FanGame } from './fan.ts';
export { AuctionGame } from './auction.ts';
export { HotpotGame, inPot, potSpot } from './hotpot.ts';
export { HideGame } from './hide.ts';
export { NoodlesGame } from './noodles.ts';
export { OddGame } from './odd.ts';
export { type Car, TaxiGame } from './taxi.ts';
export { PhotoGame } from './photo.ts';
export { cellOf, cellPos, RainGame } from './rain.ts';
export * from './base.ts';
export * from './config.ts';
export * from './score.ts';
