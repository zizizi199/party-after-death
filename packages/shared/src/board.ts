import type { CellType } from './types.ts';

export interface Cell { type: CellType; x: number; y: number; next: number[] }
const c = (type: CellType, x: number, y: number, ...next: number[]): Cell => ({ type, x, y, next: next.map((n) => n - 1) });

/**
 * Chợ Đêm Âm Phủ, 32 ô khép kín, không có đích (luật cúp, 29/12/2026). Chỉ số mảng = số ô − 1.
 * `next[0]` là đường chính, `next[1]` là cầu gỗ nối tắt (03–08, 07–10, 10–15, 16–20, 22–27). Ai đang đi ngược chiều thì đi các cạnh này theo hướng ngược lại.
 * x sang phải, y về phía người xem.
 */
export const BOARD: Cell[] = [
  /* 01 */ c('start', -12.4, 0.8, 2),
  /* 02 */ c('coin', -11.0, -1.5, 3),
  /* 03 */ c('item', -8.8, -2.8, 4, 8),
  /* 04 */ c('bank', -9.7, -5.2, 5),
  /* 05 */ c('burn', -7.6, -7.0, 6),
  /* 06 */ c('shop', -5.0, -7.6, 7),
  /* 07 */ c('coin', -2.7, -6.4, 8, 10),
  /* 08 */ c('turn', -3.2, -3.7, 9),
  /* 09 */ c('coin', -0.7, -3.1, 10),
  /* 10 */ c('item', 1.7, -4.2, 11, 15),
  /* 11 */ c('event', 1.9, -6.7, 12),
  /* 12 */ c('toll', 4.3, -7.8, 13),
  /* 13 */ c('coin', 6.9, -7.2, 14),
  /* 14 */ c('warp', 7.6, -4.8, 15),
  /* 15 */ c('coin', 6.0, -2.8, 16),
  /* 16 */ c('turn', 8.4, -1.8, 17, 20),
  /* 17 */ c('item', 10.9, -2.6, 18),
  /* 18 */ c('bank', 12.7, -0.7, 19),
  /* 19 */ c('burn', 12.0, 1.7, 20),
  /* 20 */ c('coin', 9.7, 2.7, 21),
  /* 21 */ c('shop', 7.2, 2.3, 22),
  /* 22 */ c('item', 5.0, 3.6, 23, 27),
  /* 23 */ c('toll', 6.2, 5.9, 24),
  /* 24 */ c('coin', 4.2, 7.6, 25),
  /* 25 */ c('event', 1.6, 7.9, 26),
  /* 26 */ c('coin', -0.7, 6.6, 27),
  /* 27 */ c('warp', -0.7, 4.0, 28),
  /* 28 */ c('coin', -3.2, 3.9, 29),
  /* 29 */ c('item', -5.2, 5.5, 30),
  /* 30 */ c('burn', -7.7, 6.0, 31),
  /* 31 */ c('coin', -9.6, 4.3, 32),
  /* 32 */ c('event', -11.7, 3.1, 1),
];
export type Dir = 1 | -1;
const PREV: number[][] = BOARD.map(() => []);
for (const k of [0, 1]) BOARD.forEach((b, i) => { const n = b.next[k]; if (n !== undefined) PREV[n]!.push(i); });
/** Các ô đi tiếp được từ một ô theo chiều đang đi; ô đầu là đường chính. */
export const exits = (cell: number, dir: Dir) => (dir > 0 ? BOARD[cell]!.next : PREV[cell]!);
/** Hai Cửa Âm nối với nhau */
export const WARPS = BOARD.flatMap((b, i) => (b.type === 'warp' ? [i] : []));

const bfs = (from: number, near: (i: number) => number[]) => { const d = BOARD.map(() => 99); d[from] = 0; const q = [from]; for (const u of q) for (const v of near(u)) if (d[v] === 99) { d[v] = d[u]! + 1; q.push(v); } return d; };
const WAY = ([1, -1] as Dir[]).map((dir) => BOARD.map((_, s) => bfs(s, (i) => exits(i, dir)))), DIST = BOARD.map((_, s) => bfs(s, (i) => [...exits(i, 1), ...exits(i, -1)]));
/** Số bước ít nhất để đi tới, theo đúng chiều đang đi */
export const travel = (from: number, to: number, dir: Dir) => WAY[dir > 0 ? 0 : 1]![from]![to]!;
/** Số cạnh giữa hai ô, không kể chiều */
export const distance = (a: number, b: number) => DIST[a]![b]!;
/** Ô nằm trên đường ngắn nhất tới `to`, kể cả ô đang đứng */
export function pathTo(from: number, to: number, dir: Dir): number[] {
  const p = [from]; while (p[p.length - 1] !== to && p.length < 40) p.push([...exits(p[p.length - 1]!, dir)].sort((a, b) => travel(a, to, dir) - travel(b, to, dir))[0]!); return p;
}
