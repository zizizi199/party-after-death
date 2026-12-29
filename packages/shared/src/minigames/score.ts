import { CFG, type Mission } from './config.ts';

/** Hàm chấm điểm thuần, cùng kết quả với score.mjs trong gói thiết kế (đối chiếu bằng test/cases.json). */
const mod4 = (v: number) => ((v % 4) + 4) % 4;
type Pick = number | null;

export const ferryScore = (picks: Pick[]) => { const b = CFG.ferry.byPlayers[picks.length]!; return picks.map((k) => (k !== null && picks.filter((x) => x === k).length <= b[k]![0] ? b[k]![1] : 0)); };
/** ms phanh sau khi máy chủ kẹp bù trễ, hoặc null nếu không hợp lệ */
export function brakeTime(elapsed: number | null, received: number): number | null {
  const c = CFG.brake;
  if (elapsed === null || received < 0 || received >= c.windowMs + c.graceMs) return null;
  const t = Math.max(0, received - c.graceMs, Math.min(elapsed, received));
  return t < c.windowMs ? t : null;
}
export function brakeScore(round: number, elapsed: number | null, received: number) { const t = brakeTime(elapsed, received); if (t === null) return 0; const s = t + 5 * CFG.brake.slide[round]!; return s <= 5 * CFG.brake.edge ? s : 0; }
export const feastSeat = (n: number, i: number, round: number) => mod4(CFG.feast.seats[n]![i]! + round);
/** Món mà mỗi người nhận. null = mất kết nối cả pha. */
export function feastDish(round: number, dishes: number[], steps: Pick[]): Pick[] { const S = steps.reduce<number>((a, b) => a + (b ?? 0), 0); return steps.map((s, i) => (s === null ? null : dishes[mod4(feastSeat(steps.length, i, round) - S)]!)); }
export const feastScore = (round: number, dishes: number[], steps: Pick[]) => feastDish(round, dishes, steps).map((d) => (d === null ? 0 : CFG.feast.values[d]!));
export const coffinScore = (active: number, hits: number) => active - CFG.coffin.penalty * hits;
export const chickenScore = (ticks: number) => ticks;
export const pickScore = (correct: number, answers: Pick[]) => answers.map((a) => Number(a === correct));
export const hideEscapes = (picks: Pick[], look: readonly number[]) => picks.filter((p) => p !== null && !look.includes(p)).length;
export type PhotoRow = [number, number, boolean, Mission];
export function photoScore(rows: PhotoRow[]) {
  const c = CFG.photo, [x0, y0, x1, y1] = c.rect, near = (a: readonly [number, number], b: readonly [number, number], r: number) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 <= r * r;
  const inside = (p: PhotoRow) => p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1, xy = (p: PhotoRow) => [p[0], p[1]] as const;
  return rows.map((p, i) => {
    if (!inside(p)) return 0;
    const ok: Record<Mission, boolean> = { center: near(xy(p), c.center, c.centerRadius), chicken: near(xy(p), c.chicken, c.nearRadius), left: p[0] <= c.sideThreshold, jump: p[2], together: rows.some((q, j) => i !== j && inside(q) && near(xy(p), xy(q), c.nearRadius)) };
    return ok[p[3]] ? 3 : 1;
  });
}

// ---------- bộ chơi theo đội, khớp rules.mjs của gói 11–20 ----------
const total = (a: readonly number[]) => a.reduce((s, x) => s + x, 0);
export function pearlEnd(owner: number, first: Pick[], second: Pick[], guess: number) { for (const t of [first, second]) owner = t[owner] ?? owner; return [owner, Number(owner === guess)]; }
export const grandpaCatch = (bank: number, prog: number, caught: boolean) => (caught ? [Math.max(0, bank - 1), 0] : [bank, prog]);
export const fanValid = (p: number[]) => p.length === 3 && ['003', '012'].includes([...p].sort().join(''));
/** Số người đỡ ở từng quầy; bước quá một quầy hoặc không chọn thì đứng yên */
export function fanGuard(from: number[], to: Pick[]) { const g = [0, 0, 0]; from.forEach((s, i) => { const t = to[i]; g[t === null || t === undefined || Math.abs(t - s) > 1 ? s : t]!++; }); return g; }
export const fanSaved = (power: number[], guard: number[]) => total(guard.map((n, i) => Math.min(n, power[i]!)));
/** Trả về [vai đơn, đội], đơn vị nửa điểm */
export function auctionSplit(value: number, solo: number, team: number[]) { const b = total(team); return solo === b ? [value, value] : solo > b ? [2 * value, 0] : [0, 2 * value]; }
export const palanquinScore = (target: readonly number[], actual: readonly number[], tiltMs: number) => (tiltMs >= CFG.palanquin.tiltMs ? 0 : [0, 1, 3][target.filter((x, i) => x === actual[i]).length]!);
/** Bao nhiêu nghi phạm khớp mọi manh mối đã gửi */
export const sameHints = (rows: number[][], key: number, hints: number[]) => rows.filter((r) => hints.every((h) => r[h] === rows[key]![h])).length;
export const portraitScore = (rows: number[][], key: number, hints: number[], pick: number) => (key !== pick ? 0 : hints.length <= 2 && sameHints(rows, key, hints) === 1 ? 3 : 2);
export const kitchenScore = (steps: number, wrong: number, trash: number, served: boolean) => (steps === 3 && served ? 3 + Number(!wrong && !trash) : 0);
/** Ai trong hai người [làn, nhịp hết hồi, số lần đã chạm] đỡ được cầu */
export function shuttleHit(lane: number, men: number[][], tick: number, only: number | null = null, first = 0): number | null { const ok = [0, 1].filter((i) => (only === null || only === i) && men[i]![0] === lane && men[i]![1]! <= tick); ok.sort((i, j) => men[i]![2]! - men[j]![2]! || (i === first ? -1 : 1)); return ok[0] ?? null; }
type Corner = readonly [number, number] | null;
/** Các ô của con dấu; thiếu góc hoặc quá 3x3 thì rỗng */
export function sealCells(p: Corner[]): Set<number> { const s = new Set<number>(), [a, b] = p; if (!a || !b || Math.abs(a[0] - b[0]) > 2 || Math.abs(a[1] - b[1]) > 2) return s; for (let x = Math.min(a[0], b[0]); x <= Math.max(a[0], b[0]); x++) for (let y = Math.min(a[1], b[1]); y <= Math.max(a[1], b[1]); y++) s.add(5 * y + x); return s; }
export const sealArea = (p: Corner[]) => sealCells(p).size;
export function sealMerge(board: string, pa: Corner[], pb: Corner[]) { const a = sealCells(pa), b = sealCells(pb); return [...board].map((old, i) => (a.has(i) && b.has(i) ? (a.size === b.size ? old : a.size < b.size ? 'A' : 'B') : a.has(i) ? 'A' : b.has(i) ? 'B' : old)).join(''); }
/** 1 đội A thắng, -1 đội B thắng, 0 hòa */
export function sealWin(board: string) { const c = (k: string) => [...board].filter((v) => v === k).length; return Math.sign(c('A') - c('B')) || ({ A: 1, B: -1 } as Record<string, number>)[board[12]!] || 0; }
