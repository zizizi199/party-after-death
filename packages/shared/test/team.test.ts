import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AuctionGame, auctionSplit, FanGame, fanGuard, fanSaved, GrandpaGame, grandpaCatch, HotpotGame, KINDS, Match, PearlGame, pearlEnd, rankRewards, Rng, SIDES, TEAM_SET, KitchenGame, kitchenScore, lineup, newRoleBook, PalanquinGame, palanquinScore, PortraitGame, portraitScore, sameHints, SealGame, sealMerge, sealWin, ShuttleGame, shuttleHit, teamNight } from '../src/index.ts';

const ids = ['a', 'b', 'c', 'd'], solo = { solo: 'a' }, run = (g: { tick(d: number): void }, s: number) => { for (let i = 0; i < Math.round(s * 20); i++) g.tick(0.05); };
const pay = (keys: number[]) => { const r = rankRewards(Object.fromEntries(ids.map((x, i) => [x, keys[i]!])), ids, new Rng(1)); return ids.map((x) => r.find((k) => k.id === x)!.coins); };
const fn: Record<string, (...a: never[]) => unknown> = {
  pearl: pearlEnd as never, grandpa: grandpaCatch as never, auction: auctionSplit as never, fan: ((p: number[], f: number[], t: (number | null)[]) => fanSaved(p, fanGuard(f, t))) as never,
  palanquin: palanquinScore as never, portrait: portraitScore as never, kitchen: kitchenScore as never, shuttle: shuttleHit as never, seal: sealMerge as never, sealWin: sealWin as never,
  // Vai đơn / đội một là ghế đầu trong bảng của gói thiết kế
  rewards: ((mode: string, r: number) => pay(mode === 'pairs' ? [r, r, 0, 0] : [r, 0, 0, 0])) as never,
};
describe('chấm điểm bộ 11–20 khớp cases.json', () => { const cases = (JSON.parse(readFileSync(new URL('./cases-11-20.json', import.meta.url), 'utf8')) as [string, never[], unknown][]).filter(([n]) => n in fn); it.each(cases)('%s %j', (n, args, want) => { expect(fn[n]!(...args)).toEqual(want); }); });

describe('trò một đấu ba', () => {
  it('Ai Nuốt Ngọc: chỉ tay người giữ có hiệu lực, soi trừ lượt ngay, thầy bói không nhận được chủ ngọc', () => {
    const g = new PearlGame(ids, new Rng(1), solo).start() as PearlGame; g.path = [0]; run(g, 1); expect(g.view('b')).toMatchObject({ owner: 0, scans: -1 }); expect(g.view('a')).toMatchObject({ owner: -1, to: null, path: null, scans: 2 });
    g.input('b', { t: 'choose', v: 1 }); g.input('c', { t: 'choose', v: 2 }); g.input('d', { t: 'choose', v: 1 }); g.input('a', { t: 'scan', v: 1 }); g.input('a', { t: 'scan', v: 0 }); expect([g.scans, g.scan]).toEqual([1, 1]); expect(g.view('a')).toMatchObject({ scanYes: null, arrows: [] }); run(g, 2);
    expect(g.owner).toBe(1); expect(g.view('a')).toMatchObject({ scanYes: true, owner: -1, arrows: [[1, 2, 1]] }); g.input('a', { t: 'scan', v: 2 }); expect(g.scans).toBe(1); g.input('c', { t: 'choose', v: 0 }); run(g, 2); g.input('a', { t: 'choose', v: 2 }); run(g, 2); expect(g.view('a')).toMatchObject({ path: [0, 1, 0], right: 0 });
    g.right = 3; expect(g.rankKeys()).toEqual({ a: 1, b: 0, c: 0, d: 0 }); g.right = 2; expect(g.rankKeys().b).toBe(1);
  });
  it('Lẩu Ma Biết Chạy: kẹp, cứu bằng cú lướt, hai người cùng lao chỉ tính một lần, đang kẹp lúc hết giờ không tính', () => {
    const mk = () => { const g = new HotpotGame(ids, new Rng(1), solo).start() as HotpotGame; g.bodies.slice(1).forEach((b, i) => Object.assign(b, [{ x: 500, y: 320 }, { x: 640, y: 320, f: Math.PI }, { x: 480, y: 480, f: -Math.PI / 2 }][i])); return g; };
    const g = mk(); g.input('a', { t: 'act' }); run(g, 0.55); expect(g.held).toBe('b'); g.input('c', { t: 'dash' }); g.input('d', { t: 'dash' }); run(g, 0.25); expect(g.held).toBeNull(); expect(g.saves.c! + g.saves.d!).toBe(1); expect(g.eaten).toBe(0); expect(g.shield.b!).toBeGreaterThan(20); expect(g.stick.cd).toBeGreaterThan(15);
    const h = mk(); h.input('a', { t: 'act' }); run(h, 0.5 + 1.25); expect(h.eaten).toBe(1); expect(h.dead.b).toBeGreaterThan(0); run(h, 1.6); expect(h.dead.b).toBe(0); expect(h.shield.b).toBeGreaterThan(0);
    const z = mk(); z.n = 890; z.input('a', { t: 'act' }); run(z, 0.6); expect(z.done).toBe(true); expect(z.eaten).toBe(0);
    const s = mk(); s.input('b', { t: 'mv', x: 1, y: 0 }); for (let i = 0; i < 60; i++) { s.input('b', { t: 'mv', x: 1, y: 0 }); s.tick(0.05); } expect(Math.hypot(s.bodies[1]!.x - 480, s.bodies[1]!.y - 320)).toBeLessThanOrEqual(270.01);
  });
  it('Đừng Đánh Thức Cụ: nhả kịp thì giữ nguyên, bị bắt chỉ mất một lần, mất tín hiệu thì tự rụt tay, cụ không thấy thanh tích dở', () => {
    const g = new GrandpaGame(ids, new Rng(1), solo).start() as GrandpaGame, hold = (i: string, v: number) => g.input(i, { t: 'hold', v }); g.bank.b = 4; g.prog.b = 1950; g.bank.c = 4; g.prog.c = 1000;
    g.input('a', { t: 'act' }); g.tick(0.05); expect([g.eye, g.wakes]).toEqual(['warn', 5]); expect(g.view('a')).toMatchObject({ prog: null }); expect(g.view('b')).not.toMatchObject({ prog: null });
    for (let i = 0; i < 30; i++) { hold('c', 1); g.tick(0.05); } expect([g.bank.b, g.prog.b]).toEqual([4, 1950]); expect([g.bank.c, g.prog.c, g.caught]).toEqual([3, 0, 1]); expect(g.stun.c).toBeGreaterThan(0); run(g, 3); hold('b', 1); g.tick(0.05); expect(g.bank.b).toBe(5); run(g, 1); expect(g.prog.b).toBeLessThan(400);
    Object.assign(g.bank, { b: 12, c: 10, d: 12 }); expect(g.rankKeys()).toEqual({ a: 0, b: 1, c: 1, d: 1 }); g.bank.d = 11; expect(g.rankKeys().a).toBe(1);
    for (let i = 0; i < 9; i++) { g.eye = 'sleep'; g.cd = 0; g.input('a', { t: 'act' }); g.tick(0.05); } expect(g.wakes).toBe(0);
  });
  it('Quạt Bay Chợ Ma: chỉ nhận mẫu gió hợp lệ, không nhảy hai quầy, chỉ lộ quầy mạnh nhất', () => {
    const g = new FanGame(ids, new Rng(1), solo).start() as FanGame; g.input('a', { t: 'set', l: [1, 1, 1] }); expect(g.power).toBeNull(); g.input('a', { t: 'set', l: [2, 0, 1] }); expect(g.view('b')).toMatchObject({ power: null, strong: -1 }); run(g, 1.6); g.input('a', { t: 'set', l: [0, 0, 3] }); expect(g.power).toEqual([2, 0, 1]);
    expect(g.view('b')).toMatchObject({ power: null, strong: 0 }); g.input('d', { t: 'choose', v: 0 }); g.input('c', { t: 'choose', v: 0 }); expect(g.view('a')).toMatchObject({ plan: null }); expect(g.view('b')).toMatchObject({ plan: [null, 0, null] }); run(g, 1.5); expect(g.pos).toEqual([0, 0, 2]); expect(g.saved).toBe(3);
    g.saved = 21; expect(g.rankKeys().b).toBe(1); g.saved = 20; expect(g.rankKeys().a).toBe(1);
  });
  it('Đấu Giá Kiếp Sau: không đặt quá ví, xu đặt là mất, tổng điểm luôn 15, hòa thì cả bốn đồng hạng', () => {
    const g = new AuctionGame(ids, new Rng(1), solo).start() as AuctionGame; g.values = [5, 1, 2, 3, 4]; g.input('b', { t: 'choose', v: 7 }); expect(g.bid.b).toBeUndefined(); g.input('a', { t: 'choose', v: 6 }); g.input('b', { t: 'choose', v: 1 }); g.input('c', { t: 'choose', v: 3 }); g.input('d', { t: 'choose', v: 2 });
    expect(g.view('a')).toMatchObject({ bids: { a: 6 } }); expect(g.view('b')).toMatchObject({ bids: { b: 1, c: 3, d: 2 } }); run(g, 6.5); expect(g.wallet).toEqual({ a: 12, b: 5, c: 3, d: 4 }); expect(g.scores()).toEqual({ a: 2.5, b: 2.5, c: 2.5, d: 2.5 }); run(g, 33.5); expect(g.half.solo + g.half.team).toBe(30); expect(pay([1, 1, 1, 1])).toEqual([5, 5, 5, 5]);
  });
});
describe('mất mạng trong bộ chơi theo đội', () => {
  const mk = (mode: 'quick' | 'minigame') => { const m = new Match(ids.map((id, seat) => ({ id, name: id, seat })), { seed: 3, mode, rounds: 1, kinds: ['fan'] }); while (m.phase !== 'mg') m.tick(0.05); return m; };
  it('dừng sau 2 giây, đủ người thì đếm 2 giây rồi chạy tiếp đúng chỗ', () => { const m = mk('minigame'); run(m, 1); m.setOnline('b', false); run(m, 1.9); expect(m.view('a').pause).toBeNull(); run(m, 0.3); const n = m.mg!.total; expect(m.view('a').pause).toMatchObject({ who: ['b'], resume: false }); run(m, 5); expect(m.mg!.total).toBe(n); m.setOnline('b', true); run(m, 1); expect(m.view('a').pause).toMatchObject({ resume: true }); run(m, 1.5); expect(m.view('a').pause).toBeNull(); expect(m.mg!.total).toBeGreaterThan(n); });
  it('quá 12 giây thì hủy trò, không ai được thưởng', () => { const m = mk('quick'), was = m.players.map((p) => p.coins); m.setOnline('b', false); run(m, 14.5); expect(m.phase).toBe('turn'); expect(m.round).toBe(2); expect(m.players.map((p) => p.coins)).toEqual(was); });
  it.each(TEAM_SET)('%s: bot chơi hết trò, thắng thua chia đúng tổng 20', (k) => { for (let s = 1; s < 6; s++) { const m = new Match(ids.map((id, seat) => ({ id, name: id, seat, bot: true })), { seed: s, mode: 'minigame', rounds: 1, kinds: [k] }); let i = 0; while (!m.over && i++ < 4000) m.tick(0.05); expect(m.over).toBe(true); expect(m.players.reduce((a, p) => a + p.points, 0)).toBe(20); expect(SIDES[k]).toBeDefined(); } });
  it('đủ trò', () => expect(KINDS.length).toBe(20));
});

const teams = { teams: [['a', 'b'], ['c', 'd']] };
describe('trò hai đấu hai', () => {
  it('Kiệu Cưới: hai đầu chốt ở hai thời điểm, lệch 450 ms chưa lật, 500 ms thì lật và bỏ cả cổng', () => {
    const g = new PalanquinGame(ids, new Rng(1), teams).start() as PalanquinGame; g.gates[0] = [1, 3]; g.gates[1] = [2, 2]; expect(g.view('a')).toMatchObject({ target: null }); run(g, 0.6); expect(g.view('a')).toMatchObject({ target: [1, 3], mine: 0 }); expect(g.view('c')).toMatchObject({ target: [1, 3], mine: 1 });
    g.input('a', { t: 'steer', v: -1 }); g.tick(0.05); g.input('a', { t: 'steer', v: 0 }); g.input('b', { t: 'steer', v: 1 }); g.tick(0.05); g.input('b', { t: 'steer', v: 0 }); run(g, 2.4); expect(g.cars[0]!.at).toEqual([1, 3]); // đã qua đầu trước lúc 3,0 s
    g.input('a', { t: 'steer', v: 1 }); g.tick(0.05); g.input('a', { t: 'steer', v: 0 }); run(g, 0.8); expect(g.cars.map((c) => c.pts)).toEqual([3, 0]); expect(g.cars[0]!.perfect).toBe(1);
    const h = (n: number) => { const q = new PalanquinGame(ids, new Rng(1), teams).start() as PalanquinGame; q.gates[0] = [0, 2]; run(q, 1); q.cars[0]!.at = [0, 3]; for (let i = 0; i < n; i++) q.tick(0.05); return q; }; const ok = h(9); ok.cars[0]!.at = [0, 2]; run(ok, 2.5); expect([ok.cars[0]!.pts, ok.cars[0]!.flips]).toEqual([3, 0]); const bad = h(10); expect(bad.cars[0]!.flip).toBe(true); run(bad, 2.4); expect(bad.cars[0]).toMatchObject({ pts: 0, flips: 1, at: [2, 2] });
  });
  it('Truy Nã: đề luôn có lời giải bằng ba manh mối, hai con mồi khác đúng một chỗ, mỗi người chỉ thấy phần của mình', () => {
    for (let i = 0; i < 400; i++) { const r = lineup(new Rng(i)), d = (k: number) => r[k]!.filter((v, j) => v !== r[0]![j]).length; expect(new Set(r.map(String)).size).toBe(6); expect([d(1), d(2)]).toEqual([1, 1]); expect([[1, 2, 3], [0, 2, 3], [0, 1, 3], [0, 1, 2]].some((h) => sameHints(r, 0, h) === 1)).toBe(true); }
    const g = new PortraitGame(ids, new Rng(4), teams).start() as PortraitGame; expect(g.view('a')).toMatchObject({ rows: null, witness: 'a', target: g.rows[0] }); expect(g.view('b')).toMatchObject({ target: null }); g.input('a', { t: 'scan', v: 0 }); expect(g.squads[0]!.hints).toEqual([]); run(g, 2);
    g.input('b', { t: 'scan', v: 2 }); expect(g.view('a')).toMatchObject({ ask: 2 }); for (const v of [2, 2, 0, 1, 3]) g.input('a', { t: 'scan', v }); expect(g.squads[0]!.hints).toEqual([2, 0, 1]); expect(g.view('d')).toMatchObject({ hints: [], pick: -1 }); run(g, 3);
    const key = g.squads[0]!.order.indexOf(0); g.input('a', { t: 'choose', v: key }); expect(g.squads[0]!.pick).toBe(-1); g.input('b', { t: 'choose', v: key }); g.input('b', { t: 'choose', v: (key + 1) % 6 }); run(g, 2); expect(g.squads[0]).toMatchObject({ pick: key, pts: 2 }); run(g, 1); expect(g.witness(g.squads[0]!)).toBe('b');
  });
  it('Bếp: băng chuyền đầy thì không mất món cũ, nhận sai bị khựng, giao một lần, đổi vai ở hiệp hai', () => {
    const g = new KitchenGame(ids, new Rng(2), teams).start() as KitchenGame, t = (i: string, k: string, v?: number) => { g.input(i, { t: k, v }); g.tick(0.05); }; t('a', 'choose', 1); expect(g.crews[0]!.queue).toEqual([]); run(g, 3); g.recipes[0] = [0, 1, 2]; expect(g.view('a')).toMatchObject({ recipe: null, need: 0 }); expect(g.view('b')).toMatchObject({ recipe: [0, 1, 2] });
    t('a', 'choose', 0); t('a', 'choose', 3); expect(g.crews[0]!.queue).toEqual([0]); run(g, 0.4); t('a', 'choose', 3); run(g, 0.4); t('a', 'choose', 1); expect(g.crews[0]!.queue).toEqual([0, 3]); t('b', 'act'); t('b', 'brake'); expect(g.crews[0]).toMatchObject({ step: 1, trash: 1, queue: [] });
    t('a', 'choose', 1); t('b', 'act'); run(g, 0.4); t('a', 'choose', 2); t('b', 'act'); t('b', 'dash'); t('b', 'dash'); expect(g.crews[0]).toMatchObject({ step: 3, pts: 3, done: 1, served: true }); run(g, 5); expect(g.crews[0]).toMatchObject({ step: 0, served: false }); const w = g.recipe[1]!; t('a', 'choose', w); t('b', 'act'); expect(g.crews[0]).toMatchObject({ step: 0, wrong: 1 }); expect(g.crews[0]!.stun).toBeGreaterThan(10);
    while (g.round === 0) g.tick(0.05); expect([g.seller(g.crews[0]!), g.crews[0]!.queue.length]).toEqual(['b', 0]);
  });
  it('Đá Cầu: đỡ đúng ô, nghỉ sau khi chạm, chuyền chỉ bạn mình đỡ được và đập nhanh hơn', () => {
    const g = new ShuttleGame(ids, new Rng(3), teams).start() as ShuttleGame, to = g.ball!.to, [x, y] = g.p.filter((q) => q.team === to) as [typeof g.p[0], typeof g.p[0]], foe = g.p.filter((q) => q.team !== to); expect(g.ball).toMatchObject({ lane: 2, kind: 'serve' });
    x.lane = 2; y.lane = 4; g.input(x.id, { t: 'hold', v: 1 }); g.input(y.id, { t: 'choose', v: 0 }); run(g, 1.6); expect(g.ball).toMatchObject({ kind: 'pass', lane: 4, to, only: 1 }); expect(x.pass).toBe(false); expect(x.ready).toBeGreaterThan(g.total + 20); expect(g.view(foe[0]!.id)).toMatchObject({ men: expect.arrayContaining([expect.objectContaining({ id: y.id, aim: -1, pass: false })]) });
    run(g, 0.85); expect(g.ball).toMatchObject({ kind: 'smash', lane: 0, to: 1 - to }); expect(g.ball!.at - g.ball!.t0).toBe(21); run(g, 1.1); expect(g.points[to]).toBe(1); expect(g.ball).toBeNull(); run(g, 1.5); expect(g.ball).toMatchObject({ kind: 'serve', to: 1 - to }); expect(g.p.map((q) => q.lane)).toEqual([1, 3, 1, 3]);
    const q = g.p.find((k) => k.team === g.ball!.to)!, mate = g.p.find((k) => k.team === q.team && k !== q)!; q.lane = 2; q.pass = true; mate.lane = 4; run(g, 1.55); expect(g.ball!.kind).toBe('pass'); mate.lane = 3; q.lane = 4; q.ready = 0; const before = g.points[1 - q.team]!; run(g, 0.9); expect(g.points[1 - q.team]).toBe(before + 1);
  });
  it('Đóng Dấu: không lộ ghim cho đội kia, ghim xóa sau mỗi lượt', () => {
    const g = new SealGame(ids, new Rng(1), teams).start() as SealGame, p = (i: string, x: number, y: number) => g.input(i, { t: 'choose', v: y * 5 + x }); p('a', 0, 0); p('b', 2, 2); p('c', 1, 1); p('d', 2, 2); expect(g.view('b')).toMatchObject({ pins: [0, 12], rival: null }); expect(g.view('c')).toMatchObject({ pins: [6, 12], rival: null }); run(g, 5.5); expect(g.board).toBe('AAA..ABB..ABB............'); expect(g.view('a')).toMatchObject({ rival: [6, 12], areas: [9, 4] }); expect(g.scores()).toEqual({ a: 5, b: 5, c: 4, d: 4 }); run(g, 1.5); expect(g.view('a')).toMatchObject({ pins: [-1, -1] });
  });
  it('Đêm hội đồng đội: năm trò không trùng, xen kẽ, chơi lại thì đảo chế độ mở màn', () => {
    for (let s = 0; s < 40; s++) { const l = teamNight(5, s % 2 === 0, new Rng(s)); expect(new Set(l).size).toBe(5); l.forEach((k, i) => expect(SIDES[k]).toBe((i % 2 === 0) === (s % 2 === 0) ? 'solo' : 'pairs')); }
    const book = newRoleBook(), first = () => { const m = new Match(ids.map((id, seat) => ({ id, name: id, seat, bot: true })), { seed: 5, mode: 'minigame', rounds: 5, night: true, book }); while (m.phase !== 'mgIntro') m.tick(0.05); return SIDES[m.view('a').mg!]; }; expect(first()).not.toBe(first());
  });
});
