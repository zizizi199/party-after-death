import { describe, expect, it } from 'vitest';
import { BOARD, cleanSocial, distance, exits, type ItemId, ITEM_IDS, ITEMS, Match, newPlayer, pathTo, Rng, RULES, type Step, travel, Trip, WARPS } from '../src/index.ts';

const N = ['An', 'Bình', 'Chi', 'Dũng'];
type P = Partial<{ pos: number; dir: 1 | -1; coins: number; cups: number; items: ItemId[]; fixed: number }>;
/** Cúp đặt ở `cup` (mặc định tít xa) để không xen vào ví dụ */
function mk(ps: P[], cup = 18, seed = 5) { const l = ps.map((p, i) => Object.assign(newPlayer(N[i]!, N[i]!, i), p)), t = new Trip(l, new Rng(seed)); t.cup = cup; return t; }
const of = <T extends Step['t']>(s: Step[], t: T) => s.filter((k): k is Extract<Step, { t: T }> => k.t === t);
/** Đi đúng n bước */
const go = (t: Trip, i: number, n: number) => { const p = t.players[i]!; p.fixed = n; t.roll(p); return t.take(); };

describe('bàn cờ khép kín', () => {
  it('32 ô, đi chiều nào cũng tới được mọi ô, không có đích', () => {
    const n: Record<string, number> = {}; for (const c of BOARD) n[c.type] = (n[c.type] ?? 0) + 1;
    expect(BOARD.length).toBe(32); expect(n).toEqual({ start: 1, coin: 10, item: 5, bank: 2, burn: 3, toll: 2, shop: 2, turn: 2, warp: 2, event: 3 });
    for (const d of [1, -1] as const) for (let a = 0; a < 32; a++) { expect(exits(a, d).length).toBeGreaterThan(0); for (let b = 0; b < 32; b++) expect(travel(a, b, d)).toBeLessThan(33); }
  });
  it('đi ngược là đi đúng các cạnh đó theo chiều ngược lại', () => { BOARD.forEach((c, i) => { for (const n of c.next) expect(exits(n, -1)).toContain(i); }); expect(exits(7, -1)).toEqual([6, 2]); });
  it('đường tới cúp dài đúng số bước', () => { for (let a = 0; a < 32; a += 3) for (let b = 0; b < 32; b += 5) expect(pathTo(a, b, 1).length - 1).toBe(travel(a, b, 1)); });
});

describe('đi và cúp', () => {
  it('tới ngã rẽ thì dừng chờ chọn đường, chọn xong đi nốt số bước', () => {
    const t = mk([{ pos: 0 }]), a = go(t, 0, 4); expect(t.fork).toEqual({ cells: [3, 7], left: 2 }); expect(of(a, 'move')[0]!.path).toEqual([0, 1, 2]);
    t.walk(7); expect(t.fork).toBeNull(); expect(t.players[0]!.pos).toBe(8);
  });
  it('đi ngang chỗ cúp mà đủ tiền thì mua, cúp mọc chỗ khác, đi tiếp cho hết bước', () => {
    const t = mk([{ pos: 10, coins: 30 }], 12), s = go(t, 0, 4), p = t.players[0]!; expect(p.cups).toBe(1); expect(of(s, 'cup')[0]!.cell).toBe(12); expect(t.cup).not.toBe(12); expect(p.pos).toBe(14); expect(of(s, 'cupnew')).toHaveLength(1);
  });
  it('thiếu tiền thì không mua được, cúp ở nguyên', () => { const t = mk([{ pos: 10, coins: RULES.cupPrice - 1 }], 12), s = go(t, 0, 3); expect(t.players[0]!.cups).toBe(0); expect(t.cup).toBe(12); expect(of(s, 'cupno')[0]!.need).toBe(1); });
  it('mua cúp thứ ba là thắng ngay, dừng tại chỗ', () => { const t = mk([{ pos: 10, coins: 30, cups: 2 }], 12), s = go(t, 0, 5); expect(t.winner).toBe('An'); expect(t.players[0]!.pos).toBe(12); expect(of(s, 'land')).toHaveLength(0); });
  it('cúp mới không sát ai, không ở chỗ cũ, không đè cổng, tiệm, cửa, vòng xoay', () => {
    for (let s = 1; s < 400; s++) { const r = new Rng(s), t = mk([0, 1, 2, 3].map(() => ({ pos: r.int(0, 31), dir: r.chance(0.7) ? 1 : -1 })), r.int(0, 31), s), old = t.cup, c = t.spot(); expect(c).not.toBe(old); expect(['start', 'shop', 'warp', 'turn']).not.toContain(BOARD[c]!.type); for (const p of t.players) expect(distance(p.pos, c)).toBeGreaterThanOrEqual(2); }
  });
  it('đi ngang ngân hàng gửi 2 xu, dừng đúng ô thì rút sạch két', () => { const t = mk([{ pos: 16, coins: 10 }, { pos: 16, coins: 0 }], 25); t.pot = 5; go(t, 0, 2); expect(t.pot).toBe(7); const s = go(t, 1, 1); expect(t.pot).toBe(0); expect(of(s, 'land')[0]!.fx).toEqual([{ id: 'Bình', coins: 7 }]); });
  it('qua cổng được 5 xu', () => { const t = mk([{ pos: 31, coins: 0 }]); go(t, 0, 2); expect(t.players[0]!.coins).toBeGreaterThanOrEqual(5 + RULES.coinCell[0]); });
  it('Vòng Xoay đổi chiều, Cửa Âm sang cửa kia', () => { const t = mk([{ pos: 10, dir: -1 }, { pos: 12 }], 24); t.players[0]!.pos = 8; go(t, 0, 1); expect(t.players[0]).toMatchObject({ pos: 7, dir: 1 }); go(t, 1, 1); expect(t.players[1]!.pos).toBe(WARPS[1]); });
  it('Lò Thiêu cháy đồ trước, túi rỗng mới mất xu', () => { const t = mk([{ pos: 3, items: ['dep'], coins: 9 }, { pos: 3, coins: 9 }]); go(t, 0, 1); go(t, 1, 1); expect(t.players[0]).toMatchObject({ coins: 9, items: [] }); expect(t.players[1]!.coins).toBe(3); });
});

describe('vật phẩm', () => {
  const use = (t: Trip, i: number, it: ItemId, target?: string, cell?: number, n?: number) => { const p = t.players[i]!; p.items.push(it); expect(t.canUse(p, it, target, cell, n)).toBe(true); t.use(p, it, target, cell, n); return t.take(); };
  it('hoán đổi vị trí; đổi trúng chỗ cúp mà đủ tiền thì mua luôn', () => { const t = mk([{ pos: 3, coins: 30 }, { pos: 20 }], 20); use(t, 0, 'swap', 'Bình'); expect(t.players.map((p) => p.pos)).toEqual([20, 3]); expect(t.players[0]!.cups).toBe(1); });
  it('cộng bước, trừ bước: chỉ tính một lượt, luôn đi ít nhất một bước', () => {
    const t = mk([{ pos: 0 }, { pos: 0 }]); use(t, 0, 'plus'); const a = of(go(t, 0, 2), 'dice')[0]!; expect(a).toMatchObject({ dice: 2, plus: 3, total: 5 }); expect(t.players[0]!.plus).toBe(0);
    use(t, 1, 'minus', 'An'); t.fork = null; t.players[0]!.pos = 10; const b = of(go(t, 0, 2), 'dice')[0]!; expect(b).toMatchObject({ minus: 3, total: 1 }); expect(t.players[0]!.slow).toBe(0);
  });
  it('đi bằng đúng một viên xúc xắc, ra đủ từ 1 đến 6', () => { const seen = new Set<number>(); for (let s = 1; s < 80; s++) { const t = mk([{ pos: 10 }], 24, s); t.roll(t.players[0]!); const d = of(t.take(), 'dice')[0]!; expect(d.total).toBe(d.dice); seen.add(d.dice); } expect([...seen].sort()).toEqual([1, 2, 3, 4, 5, 6]); });
  it('ăn cắp tiền tối đa 6, trộm một món', () => { const t = mk([{ coins: 1 }, { coins: 20, items: ['mix'] }]); use(t, 0, 'magnet', 'Bình'); expect(t.players.map((p) => p.coins)).toEqual([7, 14]); use(t, 0, 'pick', 'Bình'); expect(t.players[0]!.items).toEqual(['mix']); expect(t.players[1]!.items).toEqual([]); });
  it('dép ném lùi 3 ô và rơi 4 xu vào két', () => { const t = mk([{}, { pos: 13, coins: 9 }]), pot = t.pot; use(t, 0, 'dep', 'Bình'); expect(t.players[1]).toMatchObject({ pos: 10, coins: 5 }); expect(t.pot).toBe(pot + 4); });
  it('khiên tự chặn món đầu tiên rồi vỡ', () => { const t = mk([{}, { coins: 9, items: ['shield'] }]), s = use(t, 0, 'magnet', 'Bình'); expect(of(s, 'item')[0]!.fx).toEqual([{ id: 'Bình', blocked: true }]); expect(t.players[1]).toMatchObject({ coins: 9, items: [] }); use(t, 0, 'magnet', 'Bình'); expect(t.players[1]!.coins).toBe(3); });
  it('vỏ chuối: người đặt đi qua bình thường, người khác trượt, đứng lại và rơi 5 xu cho chủ', () => { const t = mk([{ pos: 10, coins: 0 }, { pos: 10, coins: 9 }], 24); use(t, 0, 'banana', undefined, 11); go(t, 0, 3); expect(t.players[0]!.pos).not.toBe(11); const c = t.players[0]!.coins, s = go(t, 1, 6); expect(t.players[1]).toMatchObject({ pos: 11, coins: 4 }); expect(t.players[0]!.coins).toBe(c + 5); expect(of(s, 'trip')).toHaveLength(1); expect(t.bananas).toEqual([]); });
  it('dây kéo: người bị lôi đi cùng tới đích', () => { const t = mk([{ pos: 10 }, { pos: 28 }], 24); use(t, 0, 'tow', 'Bình'); expect(t.players[1]!.pos).toBe(10); const s = go(t, 0, 2); expect(of(s, 'move')[0]!.who).toEqual(['An', 'Bình']); expect(t.players[1]!.pos).toBe(t.players[0]!.pos); expect(t.players[0]!.tow).toBeNull(); });
  it('quay xe, dời cúp, xáo chỗ', () => { const t = mk([{ pos: 1 }, { pos: 9 }, { pos: 14 }], 24); use(t, 0, 'reverse', 'An'); expect(t.players[0]!.dir).toBe(-1); use(t, 0, 'movecup'); expect(t.cup).not.toBe(24); use(t, 0, 'mix'); expect(t.players.map((p) => p.pos).sort((a, b) => a - b)).toEqual([1, 9, 14]); expect(t.players.map((p) => p.pos)).not.toEqual([1, 9, 14]); });
  it('dùng sai mục tiêu thì bị từ chối, không mất đồ', () => {
    const t = mk([{ items: [...ITEM_IDS] }, { coins: 0 }]), p = t.players[0]!, no = (it: ItemId, ...a: unknown[]) => expect(t.canUse(p, it, ...(a as [unknown])), it).toBe(false);
    no('swap', 'An'); no('swap'); no('swap', 'ai đó'); no('magnet', 'Bình'); no('pick', 'Bình'); no('cheat', undefined, undefined, 7); no('cheat', undefined, undefined, 1.5); no('banana', undefined, t.cup); no('banana', undefined, 0); no('banana', undefined, 99); no('shield'); expect(p.items).toHaveLength(ITEM_IDS.length);
  });
  it('món nào cũng có tên, lời tả và giá', () => { for (const k of ITEM_IDS) { expect(ITEMS[k].name.length).toBeGreaterThan(3); expect(ITEMS[k].desc.length).toBeLessThan(90); expect(ITEMS[k].price).toBeGreaterThan(0); } });
});

describe('lượt chơi', () => {
  const men = (n = 4) => N.slice(0, n).map((x, i) => ({ id: x, name: x, seat: i })), until = (m: Match, p: string, max = 9999) => { let i = 0; while (m.phase !== p && i++ < max) m.tick(0.05); expect(m.phase).toBe(p); };
  it('xem bản đồ rồi cả hội đổ xúc xắc, hòa thì đổ thêm, thứ tự giữ cả trận', () => {
    for (let s = 1; s < 60; s++) { const m = new Match(men(), { seed: s }); expect(m.phase).toBe('tour'); until(m, 'order'); for (const n of N) m.input(n, { t: 'roll' }); expect(m.input('An', { t: 'roll' })).toBe(false); const r = m.order.map((i) => m.rolls[i]!); for (let i = 1; i < 4; i++) { const a = r[i - 1]!, b = r[i]!, k = a.findIndex((v, j) => v !== b[j]); expect(k).toBeGreaterThanOrEqual(0); expect(a[k]!).toBeGreaterThan(b[k] ?? 0); } }
  });
  it('lần lượt từng người đi, hết lượt cả hội thì vào minigame', () => {
    const m = new Match(men(3), { seed: 8 }), seen: string[] = []; until(m, 'turn'); let last = -1; while (m.phase !== 'mgIntro') { if (m.phase === 'turn' && m.step !== last) { last = m.step; seen.push(m.turn!); const other = m.order.find((i) => i !== m.turn)!; expect(m.input(other, { t: 'roll' })).toBe(false); expect(m.input(m.turn!, { t: 'roll' })).toBe(true); } m.tick(0.05); } expect(seen).toEqual(m.order);
  });
  it('trước khi đổ được dùng một món, dùng xong vẫn tới lượt mình', () => {
    const m = new Match(men(2), { seed: 8 }); until(m, 'turn'); const id = m.turn!, p = m.player(id)!; p.items = ['plus', 'plus']; expect(m.input(id, { t: 'use', item: 'swap' })).toBe(false); expect(m.input(id, { t: 'use', item: 'plus' })).toBe(true); expect(m.phase).toBe('resolve'); until(m, 'turn'); expect(m.turn).toBe(id); expect(m.used).toBe('plus'); expect(m.input(id, { t: 'use', item: 'plus' })).toBe(false); expect(m.input(id, { t: 'roll' })).toBe(true); expect(m.script![0]).toMatchObject({ t: 'dice', plus: 3 });
  });
  it('hết giờ thì tự đổ; người rớt mạng không bắt cả hội đợi 20 giây', () => { const m = new Match(men(2), { seed: 8 }); until(m, 'turn'); const s = m.step; for (let i = 0; i < 19 * 20; i++) m.tick(0.05); expect(m.step).toBe(s); m.tick(1.1); expect(m.phase).toBe('resolve'); const k = new Match(men(2), { seed: 8 }); until(k, 'turn'); k.setOnline(k.turn!, false); for (let i = 0; i < 60; i++) k.tick(0.05); expect(k.phase).not.toBe('turn'); });
});

describe('quậy trên bàn cờ', () => {
  it('chỉ nhận đúng kiểu, chat bỏ ký tự lạ và cắt dài', () => { expect(cleanSocial({ k: 'hop' })).toEqual({ k: 'hop' }); expect(cleanSocial({ k: 'emote', v: 'toString' })).toBeNull(); expect(cleanSocial({ k: 'chat', v: '  <b>chào\u0000   nhé</b> ' })).toEqual({ k: 'chat', v: 'bchào nhé/b' }); expect(cleanSocial({ k: 'chat', v: '   ' })).toBeNull(); expect((cleanSocial({ k: 'chat', v: 'a'.repeat(200) }) as { v: string }).v).toHaveLength(60); expect(cleanSocial(null)).toBeNull(); expect(cleanSocial({ k: 'x' })).toBeNull(); });
});
