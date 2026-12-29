import type { Roles } from './minigames/base.ts';
import { SIDES } from './minigames/config.ts';
import type { Rng } from './rng.ts';
import type { MgKind, Pid } from './types.ts';

/** Sổ chia vai, giữ qua nhiều trận trong cùng phòng để ai cũng được làm vai đơn và đi với mọi người. */
export interface RoleBook { solo: Record<Pid, number>; last: Pid | null; pairs: number[]; /** Đêm hội đồng đội vừa rồi có mở màn bằng trò một đấu ba không */ night?: boolean; /** Các trò đã chơi ở trận trước, trận sau ưu tiên trò khác */ seen?: MgKind[] }
export const newRoleBook = (): RoleBook => ({ solo: {}, last: null, pairs: [] });

export function assignRoles(kind: MgKind, ids: Pid[], book: RoleBook, rng: Rng): Roles {
  const side = SIDES[kind]; if (!side) return {};
  if (side === 'solo') {
    // Người ít lần nhất; tránh người vừa làm trận trước; còn hòa thì bốc thăm
    const least = Math.min(...ids.map((i) => book.solo[i] ?? 0)); let pool = ids.filter((i) => (book.solo[i] ?? 0) === least); if (pool.length > 1) pool = pool.filter((i) => i !== book.last);
    const solo = rng.pick(pool); book.solo[solo] = (book.solo[solo] ?? 0) + 1; book.last = solo; return { solo };
  }
  // Ba cách chia bốn người thành hai cặp, dùng hết mới lặp lại
  if (!book.pairs.length) book.pairs = rng.shuffle([1, 2, 3]); const mate = ids[book.pairs.pop()!]!, a = rng.shuffle([ids[0]!, mate]), b = rng.shuffle(ids.filter((i) => i !== ids[0] && i !== mate));
  return { teams: rng.shuffle([a, b]) };
}
