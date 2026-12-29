import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { assignRoles, durationMs, PLAYERS, HideGame, hideEscapes, newRoleBook, NoodlesGame, OddGame, pickScore, SIDES, TaxiGame, BOARD, brakeScore, BrakeGame, cellOf, cellPos, ChickenGame, chickenScore, coffinScore, FeastGame, feastScore, FerryGame, ferryScore, GROUP, KINDS, MG, Old, PhotoGame, photoScore, RainGame, schedule, Match, rankRewards, matchRounds, Rng } from '../src/index.ts';

const N = ['An', 'Bình', 'Chi', 'Dũng'];

describe('thưởng', () => {
  const r = (s: number[]) => rankRewards(Object.fromEntries(s.map((v, i) => [N[i]!, v])), N.slice(0, s.length), new Rng(1));
  it('4 người 8/6/4/2, nhất chọn món', () => { const k = r([9, 7, 5, 1]); expect(k.map((x) => x.coins)).toEqual([8, 6, 4, 2]); expect(k[0]!.pick).toHaveLength(2); });
  it('đồng hạng chia đều, làm tròn xuống, bỏ thưởng phụ', () => { const k = r([5, 5, 5, 1]); expect(k.map((x) => x.coins)).toEqual([6, 6, 6, 2]); expect(k[0]!.pick).toBeNull(); expect(r([3, 1, 1]).map((x) => x.coins)).toEqual([7, 4, 4]); });
});

describe('chấm điểm khớp cases.json của gói thiết kế', () => {
  const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8')) as [string, never[], unknown][];
  const fn: Record<string, (...a: never[]) => unknown> = { ferry: ferryScore, brake: brakeScore, feast: feastScore, coffin: coffinScore, chicken: chickenScore, photo: photoScore, odd: pickScore as never, noodles: pickScore as never, hide: hideEscapes as never,
    taxi: ((a: (number | null)[], b: (number | null)[]) => { const g = new TaxiGame(['a', 'b', 'c', 'd'], new Rng(1)); [a, b].forEach((q, i) => Object.assign(g.cars[i]!, { stop: q[0], done: q[1], x: q[2], s: q[3] })); const k = g.rankKeys(); return Math.sign(k.a! - k.c!); }) as never,
    rewards: ((g: number[][]) => { const s: Record<string, number> = {}; g.forEach((k, i) => k.forEach((p) => { s[p] = -i; })); const ids = g.flat().sort().map(String), r = rankRewards(s, ids, new Rng(1)); return ids.map((i) => r.find((k) => k.id === i)!.coins); }) as never };
  const used = cases.filter(([n]) => n in fn);
  it.each(used)('%s %j', (n, args, want) => { expect(fn[n]!(...args)).toEqual(want); });
  it('đủ ví dụ của 10 trò và bảng thưởng', () => expect(used.length).toBe(34));
});

describe('minigame', () => {
  const run = (g: { tick(d: number): void }, s: number) => { for (let i = 0; i < Math.round(s * 20); i++) g.tick(0.05); };
  const ids = ['a', 'b', 'c', 'd'];
  it.each(KINDS)('%s: bot chơi đúng thời lượng, mọi số hữu hạn', (k) => { for (const n of [2, 3, 4]) { if (n < PLAYERS[k][0]) continue; const m = new Match(ids.slice(0, n).map((id, seat) => ({ id, name: id, seat, bot: true })), { seed: 7 * n, mode: 'minigame', rounds: 1, kinds: [k] }); let t = 0; while (m.phase !== 'mg') m.tick(0.05); while (m.phase === 'mg') { m.tick(0.05); t++; } const d = durationMs(k) / 1000; expect(t * 0.05).toBeLessThan(d + 0.11); if (k !== 'taxi') expect(t * 0.05).toBeGreaterThan(d - 0.11); for (const r of m.rank ?? []) expect(Number.isFinite(r.score)).toBe(true); } });

  it('Tranh Đò: đổi ý được tới hạn, gói sau hạn bị từ chối, không lộ lựa chọn', () => {
    const g = new FerryGame(ids, new Rng(1)); g.start(); g.input('a', { t: 'choose', v: 0 }); g.input('b', { t: 'choose', v: 0 }); g.input('b', { t: 'choose', v: 1 }); g.input('c', { t: 'choose', v: 1 }); g.input('d', { t: 'choose', v: 2 });
    expect(JSON.stringify(g.view('d'))).toContain('"mine":2'); expect(g.view('d')).toMatchObject({ reveal: null, delta: null }); run(g, 5); expect(g.stage).toBe('reveal'); g.input('a', { t: 'choose', v: 2 }); expect(ids.map((i) => g.delta[i])).toEqual([5, 3, 3, 1]); expect(g.accepts('0.pick')).toBe(false);
  });
  it('Phanh Gấp: kẹp bù trễ 120 ms, chỉ tính lần đầu, nhận trễ đầu pha công bố', () => {
    const g = new BrakeGame(['a', 'b'], new Rng(1)); g.start(); g.input('a', { t: 'brake', v: 10 }); expect(g.at).toEqual({}); run(g, 1.5); run(g, 4.2); g.input('a', { t: 'brake', v: 3000 }); expect(g.at.a).toBe(4080); g.input('a', { t: 'brake', v: 4100 }); expect(g.at.a).toBe(4080);
    run(g, 0.8); expect(g.stage).toBe('reveal'); expect(g.accepts('0.run')).toBe(true); g.input('b', { t: 'brake', v: 4990 }); expect(g.at.b).toBe(4990); run(g, 0.2); expect(g.accepts('0.run')).toBe(false); expect(g.delta).toEqual({ a: 4580, b: 0 });
  });
  it('Mâm Cỗ: đổi lựa chọn thay thế bước cũ; rớt mạng cả pha thì 0 điểm', () => { const g = new FeastGame(ids, new Rng(1)); g.start(); g.dishes = [0, 1, 2, 3]; g.setOnline('d', false); g.input('a', { t: 'choose', v: -1 }); g.input('a', { t: 'choose', v: 1 }); run(g, 5); expect(g.steps.a).toBe(1); expect(ids.map((i) => g.delta[i])).toEqual([-3, 5, 3, 0]); });

  it('Mưa Quan Tài: đứng yên cả trận vẫn cộng đúng, hai vùng một nhịp chỉ phạt một lần', () => {
    const g = new RainGame(['a'], new Rng(1)); g.start(); const b = g.bodies[0]!, p = cellPos(0); Object.assign(b, p); g.warn = [{ c: 0, from: 0, at: 1 }, { c: 0, from: 0, at: 1 }]; g.tick(0.05); expect(g.hits.a).toBe(1); expect(g.active.a).toBe(0); run(g, 1.15); expect(g.dead.a).toBe(1); g.tick(0.05); expect(g.dead.a).toBe(0); expect(g.shield.a).toBeGreaterThan(0); expect(g.active.a).toBe(1);
  });
  it('Mưa Quan Tài: mỗi đợt có quan tài nhắm vào chỗ người đứng, chia đều, vẫn chừa đường thoát', () => {
    const g = new RainGame(ids, new Rng(5)); g.start(); ids.forEach((_, i) => Object.assign(g.bodies[i]!, cellPos([0, 5, 18, 23][i]!))); let waves = 0;
    for (let t = 0; t < 880; t++) { const seen = new Set(g.warn); const alive = g.bodies.filter((b) => g.dead[b.id]! <= 0 && g.shield[b.id]! <= 0).map((b) => cellOf(b.x, b.y)); g.tick(0.05); const fresh = g.warn.filter((w) => !seen.has(w)); if (!fresh.length) continue; waves++; expect(new Set(fresh.map((w) => w.c)).size).toBe(fresh.length); if (alive.length) expect(fresh.some((w) => alive.includes(w.c))).toBe(true); }
    expect(waves).toBeGreaterThan(12); const a = Object.values(g.aims); expect(Math.max(...a) - Math.min(...a)).toBeLessThanOrEqual(3);
  });
  it('Mưa Quan Tài: luôn còn hai ô trống liền nhau, không ai kẹt trong khối', () => { for (let s = 1; s < 25; s++) { const m = new Match(ids.map((id, seat) => ({ id, name: id, seat, bot: true })), { seed: s, mode: 'minigame', rounds: 1, kinds: ['coffin'] }); while (m.phase !== 'end' && m.phase !== 'reward') { m.tick(0.05); const g = m.mg as RainGame | null; if (!g || m.phase !== 'mg') continue; const bad = new Set([...g.warn.map((w) => w.c), ...g.solid.map((k) => k.c)]); let ok = false; for (let c = 0; c < 24; c++) if (!bad.has(c) && ((c % 6 < 5 && !bad.has(c + 1)) || (c < 18 && !bad.has(c + 6)))) ok = true; expect(ok).toBe(true); for (const b of g.bodies) if (g.dead[b.id]! <= 0) for (const k of g.solid) { const q = cellPos(k.c); expect(Math.abs(b.x - q.x) < 87.9 && Math.abs(b.y - q.y) < 87.9).toBe(false); } } } });
  it('Mưa Quan Tài: húc xa 110, người miễn nhiễm không bị húc', () => { const g = new RainGame(['a', 'b'], new Rng(1)); g.start(); g.n = 1; Object.assign(g.bodies[0]!, { x: 400, y: 300 }); Object.assign(g.bodies[1]!, { x: 460, y: 300 }); g.input('a', { t: 'act' }); g.tick(0.05); expect(Math.round(g.bodies[1]!.x)).toBe(570); expect(g.bodies[0]!.cd).toBe(44); Object.assign(g.bodies[1]!, { x: 460 }); g.bodies[0]!.cd = 0; g.shield.b = 9; g.input('a', { t: 'act' }); g.tick(0.05); expect(g.bodies[1]!.x).toBe(460); });

  const chick = (n = 2) => { const g = new ChickenGame(ids.slice(0, n), new Rng(3)); g.start(); return g; };
  it('Cướp Gà: hai người húc cùng lúc, người gần hơn được; chủ mới được bảo vệ 700 ms', () => { const g = chick(3); g.c.by = 'a'; Object.assign(g.bodies[0]!, { x: 480, y: 320 }); Object.assign(g.bodies[1]!, { x: 400, y: 320 }); Object.assign(g.bodies[2]!, { x: 550, y: 320 }); g.input('b', { t: 'act' }); g.input('c', { t: 'act' }); g.tick(0.05); expect(g.c.by).toBe('c'); g.bodies[1]!.cd = 0; g.bodies[1]!.x = 520; g.input('b', { t: 'act' }); g.tick(0.05); expect(g.c.by).toBe('c'); run(g, 0.7); g.bodies[1]!.cd = 0; g.input('b', { t: 'act' }); g.tick(0.05); expect(g.c.by).toBe('b'); });
  it('Cướp Gà: ném và húc cùng nhịp thì ném thắng; đang bay không nhặt được', () => { const g = chick(); g.c.by = 'a'; Object.assign(g.bodies[0]!, { x: 300, y: 320, f: 0 }); Object.assign(g.bodies[1]!, { x: 350, y: 320 }); g.input('a', { t: 'act' }); g.input('b', { t: 'act' }); g.tick(0.05); expect(g.c.by).toBeNull(); run(g, 0.05); g.input('b', { t: 'act' }); g.tick(0.05); expect(g.c.by).toBeNull(); run(g, 0.5); expect(Math.round(g.c.x)).toBe(540); });
  it('Cướp Gà: người giữ rớt mạng thì rơi gà, tổng điểm không quá 900', () => { const g = chick(); g.c.by = 'a'; g.setOnline('a', false); g.tick(0.05); expect(g.c.by).toBeNull(); g.c.by = 'b'; run(g, 50); expect(g.done).toBe(true); expect(g.hold.a! + g.hold.b!).toBeLessThanOrEqual(900); });
  it('Cướp Gà: lướt đúng 96, người ôm gà không lướt được, chạy 192', () => { const g = chick(); const b = g.bodies[0]!; Object.assign(b, { x: 200, y: 320, f: 0 }); g.input('a', { t: 'dash' }); run(g, 0.15); expect(Math.round(b.x)).toBe(296); g.c.by = 'a'; b.cd2 = 0; g.input('a', { t: 'dash' }); g.input('a', { t: 'mv', x: 1, y: 0 }); g.tick(0.05); expect(b.x).toBeCloseTo(296 + 9.6, 1); });
  it('Lệnh di chuyển hết hạn sau 250 ms, số không hữu hạn bị bỏ', () => { const g = chick(), b = g.bodies[0]!; g.input('a', { t: 'mv', x: 1, y: 0 }); run(g, 0.6); const x = b.x; run(g, 0.5); expect(b.x).toBe(x); g.input('a', { t: 'mv', x: NaN, y: 1 }); g.tick(0.05); expect(b.y).toBe(320); });

  it('Ảnh Thờ: thẻ không trùng, có thẻ vị trí, không lặp thẻ hai lượt liền, chỉ mình thấy thẻ mình', () => { for (let s = 1; s < 40; s++) { const g = new PhotoGame(ids.slice(0, 2 + (s % 3)), new Rng(s)); g.start(); let last: Record<string, string> = {}; for (let r = 0; r < 3; r++) { const c = { ...g.cards }; expect(new Set(Object.values(c)).size).toBe(g.ids.length); expect(Object.values(c).some((k) => ['center', 'chicken', 'left'].includes(k))).toBe(true); for (const i of g.ids) expect(c[i]).not.toBe(last[i]); expect(g.view('b')).toMatchObject({ card: c.b, cards: null }); last = c; run(g, 10); } } });
  it('Xếp lịch 5 vòng: 5 trò khác nhau, ít nhất ba nhóm, không lặp nhóm liền nhau', () => { for (let s = 1; s < 200; s++) { const k = schedule(5, KINDS, new Rng(s)); expect(new Set(k).size).toBe(5); const g = k.map((x) => GROUP[x]); expect(new Set(g).size).toBeGreaterThanOrEqual(3); expect(g.some((x, i) => i > 0 && x === g[i - 1])).toBe(false); } });

  it('Ma Giả: 1.000 đề luôn có đúng một con khác; cửa đóng thì không gửi hình; chỉ nhận lần bấm đầu', () => {
    for (let s = 0; s < 170; s++) { const g = new OddGame(ids, new Rng(s)).start() as OddGame; for (let r = 0; r < 6; r++) { expect(g.looks.filter((l) => l >= 0)).toEqual([g.order[r]]); expect(g.looks).toHaveLength([3, 3, 4, 4, 6, 6][r]!); run(g, 5); } expect(new Set(g.order).size).toBe(6); expect(g.done).toBe(true); }
    const g = new OddGame(ids, new Rng(3)).start() as OddGame; run(g, 3.25); const v = g.view('a'); expect(v).toMatchObject({ open: false, looks: null, answer: -1 }); expect(JSON.stringify(v)).not.toContain('order');
    g.input('a', { t: 'choose', v: g.odd }); g.input('a', { t: 'choose', v: (g.odd + 1) % 3 }); g.input('b', { t: 'choose', v: 7 }); run(g, 0.5); expect(g.score).toMatchObject({ a: 1, b: 0 });
  });
  it('Ai Chưa Trả Tiền: đúng một người quên trả, khách về hết trước khi hỏi, câu hỏi không lộ trong lúc xem', () => {
    for (let s = 0; s < 200; s++) { const g = new NoodlesGame(ids, new Rng(s)).start() as NoodlesGame; for (let r = 0; r < 5; r++) {
      expect(g.guests(3300).filter((x) => !(x.st & 4)).map((x) => x.g)).toEqual([g.unpaid]); expect(g.extra).not.toBe(g.chili); expect(g.guests(4999)).toEqual([]); expect(g.view('a')).toMatchObject({ ask: null, cards: [], answer: -1 }); expect(new Set(g.cards)).toEqual(new Set(g.come));
      run(g, 5); expect(g.view('a')).toMatchObject({ ask: g.ask, answer: -1 }); g.input('a', { t: 'choose', v: g.answer }); g.input('b', { t: 'choose', v: g.cards.find((c) => c !== g.answer)! }); run(g, 4); } expect(g.score).toMatchObject({ a: 5, b: 0, c: 0 }); expect(g.done).toBe(true); }
  });
  it('Trốn Diêm Vương: ngưỡng 7/15, soi tối đa hai chỗ, không đổi chỗ sau khi rung, không lộ chỗ trốn', () => {
    const g = new HideGame(ids, new Rng(2), { solo: 'a' }).start() as HideGame; g.input('b', { t: 'choose', v: 5 }); g.input('c', { t: 'choose', v: 5 }); g.input('d', { t: 'choose', v: 2 }); g.input('a', { t: 'choose', v: 1 }); expect(g.view('b')).toMatchObject({ mine: 5, reveal: null }); expect(g.view('a')).toMatchObject({ mine: -1, noisy: [], reveal: null, set: ['b', 'c', 'd'] });
    run(g, 4); expect(g.view('a')).toMatchObject({ noisy: [5] }); g.input('b', { t: 'choose', v: 0 }); g.input('a', { t: 'set', l: [1, 2, 3] }); expect(g.look).toEqual([]); g.input('b', { t: 'set', l: [5] }); expect(g.look).toEqual([]); g.input('a', { t: 'set', l: [5, 3] }); expect(g.view('b')).toMatchObject({ look: [] }); run(g, 3); expect(g.free).toBe(1);
    g.free = 6; expect(g.rankKeys()).toEqual({ a: 1, b: 0, c: 0, d: 0 }); g.free = 7; expect(g.rankKeys()).toEqual({ a: 0, b: 1, c: 1, d: 1 });
    expect(rankRewards({ a: 1, b: 0, c: 0, d: 0 }, ids, new Rng(1)).map((r) => r.coins)).toEqual([8, 4, 4, 4]); expect(rankRewards({ a: 0, b: 1, c: 1, d: 1 }, ids, new Rng(1)).map((r) => r.coins)).toEqual([6, 6, 6, 2]);
  });
  it('Grab Âm Phủ: v 60 đón được, 61 thì chưa, đổi vai sau trạm 2 và 4, lệnh vai cũ bị bỏ, va cọc chỉ phạt một lần', () => {
    const mk = () => new TaxiGame(ids, new Rng(1), { teams: [['a', 'b'], ['c', 'd']] }).start() as TaxiGame;
    const g = mk(), c = g.cars[0]!; Object.assign(c, { x: 80, s: 520, v: 65 }); g.tick(0.05); expect([c.v, c.stop]).toEqual([61, 0]); g.tick(0.05); expect(c.stop).toBe(1);
    expect(g.driver(c)).toBe('a'); c.stop = 1; Object.assign(c, { x: 400, s: 1390, v: 30 }); g.tick(0.05); expect(c.stop).toBe(2); expect(g.driver(c)).toBe('b'); g.input('a', { t: 'steer', v: 1 }); expect(c.dir).toBe(0); g.input('b', { t: 'steer', v: -1 }); expect(c.dir).toBe(-1);
    Object.assign(c, { x: 400, s: 1690, v: 300, hit: new Set([0]) }); g.tick(0.05); g.tick(0.05); expect([c.v, c.hit.has(1)]).toEqual([0, true]); const st = c.stun; run(g, 1); expect(st).toBe(15); expect(c.stun).toBe(0);
    const h = mk(), k = h.cars[0]!; Object.assign(k, { x: 400, s: 688, v: 300 }); h.tick(0.05); expect([k.s, k.v]).toEqual([480, 0]);
    const z = mk(); z.setOnline('a', false); z.setOnline('b', false); z.input('c', { t: 'pedal', v: 1 }); run(z, 5); expect(z.cars[0]!.s).toBe(0); expect(z.cars[1]!.s).toBe(0);
  });
  it('trò chia phe: ai cũng được làm vai đơn, ba cách ghép cặp dùng hết mới lặp, trận bàn cờ tối đa một trò', () => {
    const b = newRoleBook(), rng = new Rng(5), solo = Array.from({ length: 8 }, () => assignRoles('hide', ids, b, rng).solo!); expect(new Set(solo.slice(0, 4)).size).toBe(4); expect(new Set(solo.slice(4)).size).toBe(4); expect(solo.some((x, i) => i && x === solo[i - 1])).toBe(false);
    const mate = Array.from({ length: 6 }, () => assignRoles('taxi', ids, b, rng).teams!.find((t) => t.includes('a'))!.find((x) => x !== 'a')!); expect(new Set(mate.slice(0, 3)).size).toBe(3); expect(new Set(mate.slice(3)).size).toBe(3);
    for (let s = 1; s < 200; s++) expect(schedule(5, KINDS, new Rng(s)).filter((k) => SIDES[k]).length).toBeLessThanOrEqual(1);
  });

  it('hai trò cũ tạm ngoài vòng bốc thăm vẫn chạy đúng luật', () => {
    const g = new Old.ColorGame(['a'], new Rng(2)); for (let i = 0; i < 31 * 40 && !g.done; i++) { if (g.stage === 'show') Object.assign(g.bodies[0]!, Old.tilePos(g.grid.indexOf(g.call))); g.tick(1 / 40); } expect(g.score.a).toBe(6);
    const c = new Old.CoffinGame(['a', 'b'], new Rng(2)); c.input('a', { t: 'coffin', i: 0 }); c.input('b', { t: 'coffin', i: 0 }); run(c, 2); expect(c.caught).toEqual([0]);
  });
});

describe('trận đấu', () => {
  const bots = (n: number) => N.slice(0, n).map((x, i) => ({ id: x, name: x, seat: i, bot: true }));
  const play = (m: Match) => { let i = 0; while (!m.over && i++ < 40 * 60 * 90) m.tick(1 / 40); return m; };
  it.each([2, 3, 4])('%i bot chơi trọn trận: người thắng luôn đủ ba cúp, hạng 2–4 xếp theo cúp rồi xu', (n) => {
    for (let s = 1; s <= 25; s++) {
      const m = play(new Match(bots(n), { seed: s * 77 })), o = m.final!.order; expect(m.over).toBe(true); expect(o[0]!.cups).toBe(3); for (const x of o.slice(1)) expect(x.cups).toBeLessThan(3);
      for (let i = 2; i < o.length; i++) { const a = o[i - 1]!, b = o[i]!; expect(a.cups > b.cups || (a.cups === b.cups && a.coins >= b.coins)).toBe(true); }
      for (const p of m.players) { expect(p.coins).toBeGreaterThanOrEqual(0); expect(p.items.length).toBeLessThanOrEqual(3); expect(BOARD[p.pos]).toBeDefined(); }
    }
  });
  it('xếp lịch 10 trò đầu: không lặp, bốn trò chia phe không đứng cạnh nhau; ít người thì ít trò hơn', () => {
    expect([2, 3, 4].map((n) => matchRounds(n, 10))).toEqual([8, 9, 10]);
    for (let s = 1; s < 150; s++) for (const n of [2, 3, 4]) { const pool = KINDS.filter((k) => n >= PLAYERS[k][0] && n <= PLAYERS[k][1]), r = [0, 0, 8, 9, 10][n]!, k = schedule(r, pool, new Rng(s)); expect(new Set(k).size).toBe(r); if (n < 4) continue; const side = k.map((x) => !!SIDES[x]); expect(side.filter(Boolean).length).toBe(4); expect(side.some((x, i) => i && x && side[i - 1])).toBe(false); expect(k.filter((x) => SIDES[x] === 'solo').length).toBe(2); }
  });
  it('trận kéo dài bao nhiêu vòng cũng hết sạch trò mới lặp lại, và không trò nào hai vòng liền', () => {
    for (const n of [2, 3, 4]) for (let s = 1; s < 30; s++) { const m = new Match(bots(n), { seed: s }) as unknown as { kindOf(r: number): string; pool: string[] }, k = Array.from({ length: 40 }, (_, i) => m.kindOf(i + 1)), z = m.pool.length; for (let i = 0; i + z <= 40; i += z) expect(new Set(k.slice(i, i + z)).size).toBe(z); expect(k.some((x, i) => i > 0 && x === k[i - 1])).toBe(false); }
  });
  it('trận sau trong cùng phòng ưu tiên trò chưa chơi', () => {
    // Tám trò tự chơi, mười vòng đầu xếp sáu; mười hai trò chia phe, xếp bốn: chỉ lặp phần không thể tránh
    for (const len of [4, 7, 10, 14]) for (let s = 1; s < 30; s++) { const book = newRoleBook(), first = new Match(bots(4), { seed: s }) as unknown as { kindOf(r: number): (typeof KINDS)[number] }; const seen = Array.from({ length: len }, (_, i) => first.kindOf(i + 1)); book.seen = [...seen]; const deck = (new Match(bots(4), { seed: s + 99, book }) as unknown as { deck: (typeof KINDS)[number][] }).deck.slice(0, 10), again = deck.filter((k) => seen.includes(k)); expect(again.filter((k) => !SIDES[k]).length).toBe(Math.max(0, seen.filter((k) => !SIDES[k]).length - 2)); if (len <= 10) expect(again.some((k) => SIDES[k])).toBe(false); }
    const book = newRoleBook(), m = play(new Match(bots(4), { seed: 3, book })); expect(book.seen!.length).toBe(m.round - 1); // người thắng mua cúp cuối trước minigame của vòng đó
  });
  it('món đang bán và túi đồ của người khác không lộ', () => { const m = new Match(bots(3), { seed: 4 }); m.players[0]!.items = ['swap', 'dep']; const v = m.view('Bình'); expect(v.players[0]!.itemCount).toBe(2); expect(JSON.stringify(v.players)).not.toContain('swap'); expect(m.view('An').you!.items).toEqual(['swap', 'dep']); });
  it('bỏ lệnh cũ, trùng, sai giai đoạn', () => {
    const m = new Match(bots(2).map((b) => ({ ...b, bot: false })), { seed: 4, id: 'x', mode: 'minigame', rounds: 2 }), c = { m: 'x', r: 1, p: 'mgIntro' as const, s: 1, i: { t: 'ready' as const } };
    expect(m.command('An', { ...c, m: 'y' })).toBe(false); expect(m.command('An', { ...c, p: 'turn' })).toBe(false); expect(m.command('An', c)).toBe(true); expect(m.command('An', c)).toBe(false); while (m.phase !== 'mg') m.tick(0.05); const f = { m: 'x', r: 1, p: 'mg' as const, i: { t: 'mv' as const, x: 1, y: 0 } }; expect(m.command('Bình', { ...f, s: 5, f: '9.sai' })).toBe(false); expect(m.command('Bình', { ...f, s: 6, f: m.mg!.phaseId })).toBe(true); expect(m.command('Bình', null as never)).toBe(false);
  });
  it('đọc luật 60 giây, chỉ qua sớm khi cả hội sẵn sàng; người rớt mạng không bắt cả hội đợi', () => {
    const mk = () => new Match(bots(4).map((b) => ({ ...b, bot: false })), { seed: 4, mode: 'minigame', rounds: 2 }), wait = (m: Match, s: number) => { for (let i = 0; i < s * 20; i++) m.tick(0.05); };
    const a = mk(); wait(a, 59); expect(a.phase).toBe('mgIntro'); wait(a, 1.2); expect(a.phase).toBe('count');
    const b = mk(); for (const n of N.slice(0, 3)) b.input(n, { t: 'ready' }); wait(b, 5); expect(b.phase).toBe('mgIntro'); b.input('Dũng', { t: 'ready' }); wait(b, 0.5); expect(b.phase).toBe('count');
    const c = mk(); for (const n of N) c.input(n, { t: 'ready' }); wait(c, 1.6); expect(c.phase).toBe('count');
    const d = mk(); for (const n of N.slice(0, 3)) d.input(n, { t: 'ready' }); wait(d, 2); d.setOnline('Dũng', false); wait(d, 0.5); expect(d.phase).toBe('count');
  });
  it('trò nào cũng có mục tiêu, ba bước và ghi chú', () => { for (const k of KINDS) { const m = MG[k]; expect(m.steps).toHaveLength(3); for (const t of [m.goal, ...m.steps, m.note]) { expect(t.length).toBeGreaterThan(10); expect(t.length).toBeLessThan(125); } } });
  it('bản mẫu Cướp Gà: một trò rồi vào bục trao giải', () => { for (let s = 1; s < 10; s++) { const m = play(new Match(bots(4), { seed: s, mode: 'minigame', rounds: 1, kinds: ['chicken'] })); expect(m.phase).toBe('end'); expect(m.view('An').rank).toHaveLength(4); } });
  it('cả phòng bỏ máy: xúc xắc tự đổ, trận vẫn kết thúc', () => { const m = new Match(bots(3).map((b) => ({ ...b, bot: false })), { seed: 9, kinds: ['chicken'] }); let i = 0; while (!m.over && i++ < 10 * 60 * 60 * 3) m.tick(0.1); expect(m.over).toBe(true); });
  it('chế độ chỉ minigame: hòa thì đồng hạng', () => { const m = play(new Match(bots(3).map((b) => ({ ...b, bot: false })), { seed: 9, mode: 'minigame', rounds: 1, kinds: ['chicken'] })); expect(m.view('An').rank!.map((r) => r.rank)).toEqual([1, 1, 1]); });
});
