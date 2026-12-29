import type { CellType } from './types.ts';

export interface Cell { type: CellType; x: number; y: number; next: number[] }
const c = (type: CellType, x: number, y: number, ...next: number[]): Cell => ({ type, x, y, next: next.map((n) => n - 1) });

/**
 * Chợ Đêm Âm Phủ, 32 ô: kéo dài từ bản 20 ô của mục 05 theo yêu cầu 29/12/2026, giữ nguyên thứ tự 9 ô đầu và tỉ lệ các loại ô. Chỉ số mảng = số ô − 1.
 * `next[0]` là đường chính, `next[1]` là lối tắt một chiều (03→08, 07→10, 10→15, 16→20, 22→27).
 * x sang phải, y về phía người xem.
 */
export const BOARD: Cell[] = [
  /* 01 */ c('start', -12.4, 0.8, 2),
  /* 02 */ c('soul', -11.0, -1.5, 3),
  /* 03 */ c('item', -8.8, -2.8, 4, 8),
  /* 04 */ c('bank', -9.7, -5.2, 5),
  /* 05 */ c('burn', -7.6, -7.0, 6),
  /* 06 */ c('shop', -5.0, -7.6, 7),
  /* 07 */ c('soul', -2.7, -6.4, 8, 10),
  /* 08 */ c('trap', -3.2, -3.7, 9),
  /* 09 */ c('soul', -0.7, -3.1, 10),
  /* 10 */ c('item', 1.7, -4.2, 11, 15),
  /* 11 */ c('event', 1.9, -6.7, 12),
  /* 12 */ c('bank', 4.3, -7.8, 13),
  /* 13 */ c('soul', 6.9, -7.2, 14),
  /* 14 */ c('toll', 7.6, -4.8, 15),
  /* 15 */ c('soul', 6.0, -2.8, 16),
  /* 16 */ c('trap', 8.4, -1.8, 17, 20),
  /* 17 */ c('item', 10.9, -2.6, 18),
  /* 18 */ c('bank', 12.7, -0.7, 19),
  /* 19 */ c('burn', 12.0, 1.7, 20),
  /* 20 */ c('soul', 9.7, 2.7, 21),
  /* 21 */ c('shop', 7.2, 2.3, 22),
  /* 22 */ c('item', 5.0, 3.6, 23, 27),
  /* 23 */ c('toll', 6.2, 5.9, 24),
  /* 24 */ c('soul', 4.2, 7.6, 25),
  /* 25 */ c('bank', 1.6, 7.9, 26),
  /* 26 */ c('event', -0.7, 6.6, 27),
  /* 27 */ c('trap', -0.7, 4.0, 28),
  /* 28 */ c('soul', -3.2, 3.9, 29),
  /* 29 */ c('item', -5.2, 5.5, 30),
  /* 30 */ c('burn', -7.7, 6.0, 31),
  /* 31 */ c('bank', -9.6, 4.3, 32),
  /* 32 */ c('event', -11.7, 3.1, 1),
];

/** Mọi ô đích khi đi đủ `steps` bước, kèm đường đi. Đường chính đứng đầu. */
export function routes(from: number, steps: number): Map<number, number[]> {
  let front: number[][] = [[from]];
  for (let i = 0; i < steps; i++) front = front.flatMap((p) => BOARD[p[p.length - 1]!]!.next.map((n) => [...p, n]));
  const out = new Map<number, number[]>();
  for (const p of front) { const to = p[p.length - 1]!; if (!out.has(to)) out.set(to, p); }
  return out;
}
export const defaultRoute = (from: number, steps: number) => slide([from], steps);
/** Nối thêm n bước theo đường chính. */
export function slide(path: number[], n: number): number[] {
  const p = [...path];
  for (let i = 0; i < n; i++) p.push(BOARD[p[p.length - 1]!]!.next[0]!);
  return p;
}

const DIST: number[][] = (() => {
  const adj = BOARD.map(() => new Set<number>());
  BOARD.forEach((k, i) => k.next.forEach((n) => { adj[i]!.add(n); adj[n]!.add(i); }));
  return BOARD.map((_, s) => {
    const d = BOARD.map(() => 99); d[s] = 0;
    const q = [s];
    for (const u of q) for (const v of adj[u]!) if (d[v] === 99) { d[v] = d[u]! + 1; q.push(v); }
    return d;
  });
})();
/** Số cạnh giữa hai ô, không kể chiều đường (dùng cho tầm nổ của pháo). */
export const distance = (a: number, b: number) => DIST[a]![b]!;
