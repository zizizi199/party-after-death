import { type KitchenGame, type PalanquinGame, type PortraitGame, type SealGame, type ShuttleGame, type AuctionGame, type FanGame, type GrandpaGame, type HotpotGame, type PearlGame, type BrakeGame, type ChickenGame, type FeastGame, type FerryGame, type HideGame, type NoodlesGame, type OddGame, type Roles, type TaxiGame, type MatchView, type MgKind, type Minigame, MINIGAMES, type Mission, type PhotoGame, type Pid, type RainGame, Rng, SEATS, TICK_MS } from '@pad/shared';
import { Smoother } from '../net/smooth.ts';
import { live } from '../store.ts';
import type { Stage } from './stage.ts';

/** Điều khiển diễn viên trong đoạn minh hoạ. [0] là nhân vật của người đang xem. */
interface Ctl<G extends Minigame> {
  g: G; ids: Pid[]; t: number;
  /** Trò một đấu ba: vai đơn, ba người còn lại, và người đang xem có phải vai đơn không */
  king: Pid; crew: Pid[]; solo: boolean;
  /** Làm một lần khi tới giây `at` */
  at(at: number, f: () => void): void;
  /** Đi tới điểm trên sân, mỗi nhịp gọi một lần */
  go(i: number, x: number, y: number): void;
  /** Sáng nút tương ứng trên bảng luật */
  press(k: string): void;
}
interface Cam { x: number; y: number; h: number; w: number }
interface Script<G extends Minigame> {
  /** Độ dài một lượt chiếu, giây bắt đầu của 3 bước, khoảng [bắt đầu, dừng] mà trò chơi chạy (ngoài khoảng đó thì đứng hình) */
  len: number; steps: [number, number, number]; run?: [number, number];
  cam: Cam | ((t: number) => Cam);
  /** Chia vai cho trò chia phe. `solo` là người đang xem sắp làm vai đơn */
  roles?(ids: Pid[], solo: boolean): Roles;
  /** Đoạn cần nhìn kỹ thì chiếu chậm: [từ, đến, tốc độ] */
  slow?: [number, number, number];
  /** Nhìn bằng mắt ai, khi hai vai thấy hai cảnh khác nhau */
  eye?(g: G, t: number): Pid;
  init(c: Ctl<G>): void; play(c: Ctl<G>): void;
}
const n = (ms: number) => Math.round(ms / TICK_MS), pick = (v: number) => ({ t: 'choose', v }), E = { t: 'act' }, SPACE = { t: 'dash' };
const place = (g: { bodies: { x: number; y: number }[] }, p: [number, number][]) => p.forEach(([x, y], i) => { const b = g.bodies[i]; if (b) { b.x = x; b.y = y; } });

/** Hai đấu hai: người đang xem với đúng bạn cùng đội, đúng thứ tự vai */
const two = (ids: Pid[], first: boolean): Roles => ({ teams: [first ? [ids[0]!, ids[1]!] : [ids[1]!, ids[0]!], [ids[2]!, ids[3]!]] });
/** Người đang xem làm đúng vai sắp chơi */
const one = (ids: Pid[], solo: boolean): Roles => ({ solo: ids[solo ? 0 : 1]! });
/**
 * Kịch bản minh hoạ của từng trò. Luật và hình đều là của trò thật, chỉ có người chơi là diễn theo kịch bản,
 * nên sửa luật thì đoạn minh hoạ tự đúng theo. Trò mới bắt buộc phải có kịch bản ở đây (kiểm tra kiểu sẽ báo thiếu).
 */
const SCRIPTS: { [K in MgKind]: Script<never> } = {
  ferry: {
    len: 11.2, steps: [0, 3.5, 5.7], run: [0, 10.4], cam: { x: 0, y: 1.55, h: 7.4, w: 14.8 },
    init: ({ g }: Ctl<FerryGame>) => { g.n = n(1500); },
    play: ({ g, ids, at, press }: Ctl<FerryGame>) => {
      at(1.1, () => { g.input(ids[0]!, pick(0)); press('pick0'); }); at(1.6, () => { g.input(ids[1]!, pick(1)); g.input(ids[2]!, pick(1)); g.input(ids[3]!, pick(2)); });
      at(5.6, () => { g.n = n(2000); }); at(6.6, () => { g.input(ids[0]!, pick(0)); press('pick0'); }); at(7, () => { g.input(ids[1]!, pick(0)); g.input(ids[2]!, pick(1)); g.input(ids[3]!, pick(2)); });
    },
  } satisfies Script<FerryGame> as Script<never>,
  brake: {
    len: 11, steps: [0, 4.3, 7.4], run: [0, 9.9], cam: (t) => ({ x: -3.6 + Math.min(1, Math.max(0, (t - 1.8) / 4)) * 6.6, y: 1.75, h: 7, w: 12.4 }), init: () => {},
    play: ({ g, ids, at, press }: Ctl<BrakeGame>) => {
      const stop = (i: number) => () => g.input(ids[i]!, { t: 'brake', v: Math.floor(g.phaseMs) });
      at(1.5 + 3.4, stop(1)); at(1.5 + 4.2, stop(2)); at(1.5 + 4.46, () => { stop(0)(); press('act'); });
    },
  } satisfies Script<BrakeGame> as Script<never>,
  feast: {
    len: 9.4, steps: [0, 4.2, 6.2], run: [0, 7], cam: { x: 0, y: 1.2, h: 9, w: 11.5 },
    // Trước mặt mình là canh nguyền, con gà ở bên phải: xoay phải một nấc là được gà
    init: ({ g }: Ctl<FeastGame>) => { g.dishes = [3, 1, 2, 0]; g.n = n(800); },
    play: ({ g, ids, at, press }: Ctl<FeastGame>) => { at(1.5, () => { g.input(ids[0]!, pick(1)); press('pick2'); }); at(2.2, () => { g.input(ids[1]!, pick(1)); g.input(ids[2]!, pick(0)); g.input(ids[3]!, pick(-1)); }); },
  } satisfies Script<FeastGame> as Script<never>,
  coffin: {
    len: 13, steps: [0, 4.4, 8], cam: { x: 0, y: 0.95, h: 7.4, w: 13.4 },
    init: ({ g }: Ctl<RainGame>) => { (g as unknown as { spawnWave(): void }).spawnWave = () => {}; place(g, [[240, 240], [720, 250], [430, 480], [820, 500]]); },
    play: ({ g, ids, t, at, go, press }: Ctl<RainGame>) => {
      const fall = (c: number, ms: number) => () => { g.warn.push({ c, from: g.n, at: g.n + n(ms) }); g.events.push({ e: 'warn' }); };
      at(0.6, fall(7, 2000)); if (t > 1.5 && t < 3.4) go(0, 400, 200); at(1.5, () => press('move'));
      at(4.5, fall(10, 1900));
      at(8, fall(15, 2300)); if (t > 7.4 && t < 9.4) go(0, 372, 402); if (t > 7 && t < 8.6) go(2, 462, 402); at(7.6, () => press('move')); at(9.5, () => { g.input(ids[0]!, E); press('act'); });
      if (t > 11.2) go(0, 330, 300);
    },
  } satisfies Script<RainGame> as Script<never>,
  chicken: {
    len: 13.4, steps: [0, 3.9, 8], cam: { x: 0, y: 0.75, h: 7.8, w: 13.4 },
    init: ({ g }: Ctl<ChickenGame>) => { place(g, [[290, 390], [740, 230], [780, 500], [190, 170]]); },
    play: ({ g, ids, t, at, go, press }: Ctl<ChickenGame>) => {
      const b = g.bodies, near = (i: number, j: number) => go(i, b[j]!.x + (b[i]!.x > b[j]!.x ? 62 : -62), b[j]!.y + 8);
      at(0.6, () => press('move')); if (t > 0.6 && t < 1.6) go(0, 440, 330); at(1.75, () => { g.input(ids[0]!, E); press('act'); }); if (t > 2.1 && t < 3.6) go(0, 330, 340);
      if (t > 3 && t < 4.55) near(1, 0); at(4.6, () => g.input(ids[1]!, E)); if (t > 4.9 && t < 6.2) go(1, 560, 300);
      if (t > 5.6 && t < 6.9) near(0, 1); at(5.7, () => press('move')); at(6.95, () => { g.input(ids[0]!, E); press('act'); }); if (t > 7.4 && t < 8.1) go(0, 560, 300);
      if (t > 5 && t < 7.5) go(2, 700, 470);
      at(8.2, () => { g.n = g.total = n(30000); }); if (g.c.wind > 0) g.c.dir = t < 10 ? 2 : 0; // giật sang trái rồi sang phải
    },
  } satisfies Script<ChickenGame> as Script<never>,
  photo: {
    len: 12.2, steps: [0, 3.2, 8.4], run: [1.2, 9.7], cam: { x: 0, y: 0.95, h: 8.2, w: 12.6 },
    init: ({ g, ids }: Ctl<PhotoGame>) => { const m: Mission[] = ['center', 'chicken', 'left', 'jump']; g.cards = Object.fromEntries(ids.map((id, i) => [id, m[i]!])); place(g, [[220, 420], [800, 200], [600, 180], [300, 160]]); },
    play: ({ g, ids, t, at, go, press }: Ctl<PhotoGame>) => {
      at(3.25, () => { g.n = n(1300); press('move'); }); if (t > 3.2 && t < 5.2) go(2, 492, 326); if (t > 3.6 && t < 5.9) go(0, 408, 326);
      if (t > 3.4 && t < 6) go(1, 690, 400); if (t > 3.4 && t < 5) go(3, 330, 200);
      at(6.1, () => { g.input(ids[0]!, E); press('act'); }); if (t > 6.7 && t < 7.8) go(0, 480, 330); if (t > 7.4 && t < 8.4) go(2, 540, 210); at(7.95, () => g.input(ids[3]!, SPACE));
    },
  } satisfies Script<PhotoGame> as Script<never>,
  odd: {
    len: 9.8, steps: [0, 1.4, 5.4], run: [0, 9.1], cam: { x: 0, y: 1.3, h: 8, w: 13.6 },
    init: ({ g }: Ctl<OddGame>) => { g.order = [0, 4, 2, 3, 1, 5]; g.odd = 2; },
    play: ({ g, ids, at, press }: Ctl<OddGame>) => { at(2, () => { g.input(ids[0]!, pick(2)); press('pick'); }); at(2.6, () => { g.input(ids[1]!, pick(0)); g.input(ids[2]!, pick(2)); }); at(5.06, () => { g.odd = 0; g.n = n(1100); }); at(7.1, () => { g.input(ids[0]!, pick(0)); press('pick'); }); },
  } satisfies Script<OddGame> as Script<never>,
  noodles: {
    len: 9.8, steps: [0, 5, 6.6], run: [0, 8.3], cam: { x: 0, y: 1.6, h: 7, w: 12.6 },
    init: ({ g }: Ctl<NoodlesGame>) => { g.asks[0] = 'unpaid'; g.come = [0, 1, 2]; g.go = [1, 2, 0]; g.seat = [1, 2, 3]; g.cards = [2, 0, 1]; g.unpaid = 1; g.extra = 0; g.chili = 2; },
    play: ({ g, ids, at, press }: Ctl<NoodlesGame>) => { at(5.06, () => { g.n = n(600); }); at(6.7, () => { g.input(ids[0]!, pick(1)); press('pick'); }); },
  } satisfies Script<NoodlesGame> as Script<never>,
  hide: {
    len: 10.4, steps: [0, 4, 6.9], run: [0, 8.9], cam: { x: 0, y: 1.15, h: 9, w: 16.6 }, roles: (ids) => ({ solo: ids[1]! }),
    init: () => {},
    play: ({ g, ids, at, press }: Ctl<HideGame>) => { at(1.2, () => { g.input(ids[0]!, pick(2)); press('pick'); }); at(1.9, () => g.input(ids[2]!, pick(5))); at(2.5, () => g.input(ids[3]!, pick(5))); at(5.4, () => g.input(ids[1]!, { t: 'set', l: [5, 3] })); },
  } satisfies Script<HideGame> as Script<never>,
  taxi: {
    len: 8.9, steps: [0, 1.7, 6], cam: { x: -0.4, y: 1.35, h: 8.4, w: 13 }, roles: two,
    init: ({ g }: Ctl<TaxiGame>) => { g.cars[0]!.s = 120; },
    play: ({ g, ids, press }: Ctl<TaxiGame>) => { const c = g.cars[0]!, [d, p] = g.assist(c, true, 270); g.input(g.driver(c), { t: 'steer', v: d }); g.input(g.pedal(c), { t: 'pedal', v: p }); const me = g.driver(c) === ids[0]; press(me ? (d ? 'steer' : '') : p > 0 ? 'gas' : p < 0 ? 'brake' : ''); },
  } satisfies Script<TaxiGame> as Script<never>,
  pearl: {
    len: 9.3, steps: [0, 1, 5], run: [0, 7.95], cam: { x: 0, y: 1.35, h: 8, w: 12.6 }, roles: one, slow: [1, 4.9, 0.72],
    init: ({ g }: Ctl<PearlGame>) => { g.path = [0]; },
    play: ({ g, king, crew, solo, at, press }: Ctl<PearlGame>) => { const c = (i: number, v: number) => () => g.input(crew[i]!, pick(v)), me = () => { if (!solo) press('pick'); }; at(1.5, () => { c(0, 1)(); me(); }); at(1.8, c(1, 2)); at(2.1, c(2, 1)); at(3.4, c(1, 2)); at(3.6, () => { c(0, 1)(); me(); }); at(3.9, c(2, 0)); at(5.8, () => { g.input(king, pick(2)); if (solo) press('pick'); }); },
  } satisfies Script<PearlGame> as Script<never>,
  hotpot: {
    len: 8.9, steps: [0, 1.5, 4.7], run: [0, 8.6], cam: { x: 0.5, y: 0.6, h: 8.6, w: 15 }, roles: one, slow: [5, 6.4, 0.55],
    init: ({ g, crew, king }: Ctl<HotpotGame>) => { const P: Record<string, [number, number]> = { [king]: [480, 320], [crew[0]!]: [270, 330], [crew[1]!]: [520, 470], [crew[2]!]: [650, 250] }; for (const b of g.bodies) [b.x, b.y] = P[b.id]!; },
    play: ({ g, ids, king, crew, solo, t, at, go, press }: Ctl<HotpotGame>) => {
      const k = ids.indexOf(king), c = crew.map((i) => ids.indexOf(i)), b = g.bodies; if (t > 0.3 && t < 1.3) go(k, 640, 250); at(0.4, () => press('move')); at(1.4, () => { g.input(king, E); if (solo) press('act'); });
      if (t > 0.3 && t < 3) go(c[0]!, 300, 230); if (t > 3.2 && t < 4.6) { go(k, 520, 440); go(c[0]!, 290, 380); } at(4.65, () => { g.input(king, E); if (solo) press('act'); }); if (t > 5.3 && t < 5.75) go(c[0]!, b[c[1]!]!.x, b[c[1]!]!.y); at(5.75, () => { g.input(crew[0]!, SPACE); if (!solo) press('dash'); }); if (t > 6.4 && t < 7.8) { go(c[1]!, 660, 330); go(c[0]!, 380, 260); }
    },
  } satisfies Script<HotpotGame> as Script<never>,
  grandpa: {
    len: 7.4, steps: [0, 3, 3.4], run: [0, 7.1], cam: { x: 0, y: 1.6, h: 10, w: 11.6 }, roles: one, slow: [2.95, 4.35, 0.36],
    init: ({ g, crew }: Ctl<GrandpaGame>) => { for (const i of crew) { g.bank[i] = 2; g.prog[i] = 900; } },
    play: ({ g, king, crew, solo, t, at, press }: Ctl<GrandpaGame>) => { const till = [3.15, 3.2, 3.8]; crew.forEach((id, i) => { const v = (t > 0.6 + i * 0.25 && t < till[i]!) || t > 5.1 + i * 0.3 ? 1 : 0; g.input(id, { t: 'hold', v }); if (!i && !solo && v) press('act'); }); at(3, () => { g.input(king, E); if (solo) press('act'); }); },
  } satisfies Script<GrandpaGame> as Script<never>,
  fan: {
    len: 4.7, steps: [0, 1.6, 2.2], run: [0, 3.95], cam: { x: 0, y: 0.9, h: 8.8, w: 14.2 }, roles: one, slow: [0.5, 4, 0.5], init: () => {},
    play: ({ g, king, crew, solo, at, press }: Ctl<FanGame>) => { const tap = (l: number[]) => () => { g.input(king, { t: 'set', l }); if (solo) press('pick'); }; at(0.5, tap([0, 3, 0])); at(1, tap([1, 2, 0])); at(2.2, () => { g.input(crew[0]!, pick(1)); if (!solo) press('pick'); }); },
  } satisfies Script<FanGame> as Script<never>,
  auction: {
    len: 6, steps: [0, 1, 4], run: [0, 5.45], cam: { x: 0.6, y: 1.35, h: 9, w: 14 }, roles: one, slow: [3.9, 5.5, 0.5],
    init: ({ g }: Ctl<AuctionGame>) => { g.values = [5, 3, 1, 4, 2]; g.n = n(2500); },
    play: ({ g, king, crew, solo, at, press }: Ctl<AuctionGame>) => { const p = (id: string, v: number, me: boolean) => () => { g.input(id, pick(v)); if (me) press('pick'); }; at(1, p(crew[0]!, 1, !solo)); at(1.3, p(king, 3, solo)); at(1.7, p(crew[0]!, 2, !solo)); at(1.9, p(king, 6, solo)); at(2.3, p(crew[1]!, 3, false)); at(2.9, p(crew[2]!, 2, false)); },
  } satisfies Script<AuctionGame> as Script<never>,
  palanquin: {
    len: 9.4, steps: [0, 1.4, 5.2], run: [0, 9.1], cam: { x: 0, y: 0.7, h: 10.4, w: 12.6 }, roles: two, slow: [2.6, 4, 0.6],
    init: ({ g }: Ctl<PalanquinGame>) => { g.gates[0] = [1, 3]; g.gates[1] = [4, 2]; },
    play: ({ g, ids, solo, t, press }: Ctl<PalanquinGame>) => {
      const c = g.cars[0]!, me = solo ? 0 : 1; let to: [number, number] = [2, 2]; if (t > 1.2) to[0] = 1; if (t > 1.9) to[1] = 3; if (t > 5.2) to = [4, c.at[1] === 1 ? 1 : 1]; if (t > 7) to = [2, 2];
      c.team.forEach((id, i) => { const d = Math.sign(to[i as 0 | 1] - c.at[i as 0 | 1]); g.input(id, { t: 'steer', v: d }); if (i === me && d && id === ids[0]) press(d < 0 ? 'left' : 'right'); }); g.cars[1]!.team.forEach((id) => g.input(id, { t: 'steer', v: 0 }));
    },
  } satisfies Script<PalanquinGame> as Script<never>,
  portrait: {
    len: 9.2, steps: [0, 2, 5], run: [0, 7.9], cam: { x: 0, y: 1.55, h: 7.8, w: 13 }, roles: two, eye: (g, t) => (t < 5 ? g.witness(g.squads[0]!) : g.catcher(g.squads[0]!)), slow: [2, 5, 0.8],
    init: ({ g }: Ctl<PortraitGame>) => { g.rows = [[1, 1, 0, 2], [1, 0, 0, 2], [1, 1, 0, 1], [2, 1, 1, 0], [0, 2, 0, 2], [0, 0, 2, 1]]; for (const s of g.squads) s.order = [1, 4, 0, 3, 5, 2]; },
    play: ({ g, solo, at, press }: Ctl<PortraitGame>) => { const s = g.squads[0]!, [w, c] = [g.witness(s), g.catcher(s)], h = (v: number) => () => { g.input(w, { t: 'scan', v }); if (solo) press('hint'); }; at(2.5, h(1)); at(3.2, () => { g.input(c, { t: 'scan', v: 3 }); if (!solo) press('hint'); }); at(3.9, h(3)); at(4.5, h(0)); at(5.8, () => { g.input(c, pick(2)); if (!solo) press('pick'); }); },
  } satisfies Script<PortraitGame> as Script<never>,
  kitchen: {
    len: 8.2, steps: [0, 2.6, 5.4], run: [0, 7.2], cam: { x: 0, y: 1.3, h: 8, w: 14.4 }, roles: two, eye: (g) => g.chef(g.crews[0]!), slow: [0, 6, 0.62],
    init: ({ g }: Ctl<KitchenGame>) => { g.n = n(2700); g.recipes[0] = [0, 1, 2]; },
    play: ({ g, solo, at, press }: Ctl<KitchenGame>) => { const c = g.crews[0]!, S = g.seller(c), C = g.chef(c), s = (v: number) => () => { g.input(S, pick(v)); if (solo) press('pick'); }, k = (t: 'act' | 'brake' | 'dash') => () => { g.input(C, { t, v: 0 }); if (!solo) press(t); }; at(0.6, s(0)); at(1.2, s(3)); at(1.8, k('act')); at(2.5, k('brake')); at(2.9, s(1)); at(3.4, s(2)); at(3.8, k('act')); at(4.3, k('act')); at(4.9, k('dash')); },
  } satisfies Script<KitchenGame> as Script<never>,
  shuttle: {
    len: 9.2, steps: [0, 1.4, 3.2], run: [0, 8.7], cam: { x: 0, y: 1.2, h: 9, w: 12.4 }, roles: two,
    init: ({ g }: Ctl<ShuttleGame>) => { (g as unknown as { serve: number }).serve = 0; g.ball!.to = 0; },
    play: ({ g, ids, t, at, press }: Ctl<ShuttleGame>) => {
      const q = (id: string) => g.p.find((k) => k.id === id)!, to = (id: string, l: number) => { const d = Math.sign(l - q(id).lane); g.input(id, { t: 'steer', v: d }); if (d && id === ids[0]) press('move'); }, [a, b, c, d] = ids as [string, string, string, string]; q(a).lane = t < 0.1 ? 1 : q(a).lane; if (t < 0.1) q(b).lane = 3;
      to(a, t > 0.5 && t < 2.4 ? 2 : 1); to(b, t > 2.6 && t < 5 ? 2 : t >= 5 ? 4 : 3); to(c, t > 1.9 && t < 3.6 ? 0 : 1); to(d, 3);
      at(0.9, () => { g.input(a, pick(0)); press('pick'); }); at(1.8, () => g.input(c, pick(2))); at(3.4, () => { g.input(b, { t: 'hold', v: 1 }); g.input(a, pick(4)); press('pick'); });
    },
  } satisfies Script<ShuttleGame> as Script<never>,
  seal: {
    len: 9.6, steps: [0, 2.6, 5.3], run: [0, 8.2], cam: { x: 0, y: 0.95, h: 8.4, w: 14.4 }, roles: two, slow: [5.4, 7.2, 0.6], init: ({ g }: Ctl<SealGame>) => { g.n = n(100); },
    play: ({ g, ids, at, press }: Ctl<SealGame>) => { const p = (i: number, x: number, y: number) => () => { g.input(ids[i]!, pick(y * 5 + x)); if (!i) press('pick'); }; at(0.8, p(0, 0, 1)); at(1.5, p(1, 2, 3)); at(2.7, p(0, 4, 0)); at(3.8, p(0, 1, 1)); at(4.4, p(0, 0, 1)); at(3, p(2, 2, 2)); at(3.4, p(3, 3, 2)); },
  } satisfies Script<SealGame> as Script<never>,
};

/** Một đoạn "video" hướng dẫn: trò thật chạy lặp lại trong ô trống của bảng luật. */
export class Demo {
  readonly me: Pid; private ids: Pid[]; private s: Script<never>; private g!: Minigame; private sm!: Smoother; private t = 0; private acc = 0; private clock = 0; private did!: Set<number>; private fake: MatchView | null = null; private src: MatchView | null = null;
  constructor(private stage: Stage, readonly kind: MgKind, seat: number, private solo = false, rival = -1) {
    let order = [0, 1, 2, 3].map((i) => (seat + i) % 4); if (rival >= 0 && rival !== seat) order = [seat, rival, ...order.filter((i) => i !== seat && i !== rival)]; /* vai đơn trong đoạn minh hoạ đúng là người sẽ làm vai đơn */ this.ids = order.map((i) => `minh-hoa-${i}`); this.me = this.ids[0]!; this.s = SCRIPTS[kind]; this.restart();
  }
  private restart() {
    this.t = this.acc = this.clock = 0; this.did = new Set(); this.sm = new Smoother(''); this.g = new MINIGAMES[this.kind](this.ids, new Rng(7), this.s.roles?.(this.ids, this.solo)).start(); this.s.init(this.ctl() as never); this.g.events.length = 0;
    live.demo.step = 0; live.demo.press = ''; this.stage.mg[this.kind].reset(); for (const a of this.stage.actors.values()) { a.reset(); a.play('idle'); } this.push();
  }
  /** Trận giả đủ bốn nhân vật để phần hình vẽ như thường */
  view(v: MatchView): MatchView {
    if (this.src !== v) { this.src = v; const p = v.players[0]!; this.fake = { ...v, mgPlayers: this.ids, players: this.ids.map((id) => { const seat = Number(id.slice(-1)); return { ...p, id, seat, name: id === this.me ? 'Bạn' : SEATS[seat]!.name, ready: false, online: true, claim: null }; }) }; }
    return this.fake!;
  }
  private push() { this.sm.push(this.clock, this.g.view(this.s.eye?.(this.g as never, this.t) ?? this.me), this.g.events.splice(0)); }
  private ctl(): Ctl<Minigame> {
    let k = 0; const g = this.g;
    return {
      g, ids: this.ids, t: this.t, king: g.roles.solo ?? '', crew: this.ids.filter((i) => i !== g.roles.solo), solo: this.solo,
      at: (at, f) => { const i = k++; if (this.t >= at && !this.did.has(i)) { this.did.add(i); f(); } },
      go: (i, x, y) => { const b = (g as unknown as { bodies: { x: number; y: number }[] }).bodies[i]!, dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy); g.input(this.ids[i]!, { t: 'mv', x: d > 7 ? dx / d : 0, y: d > 7 ? dy / d : 0 }); },
      press: (p) => { live.demo.press = p; live.demo.till = performance.now() + (p === 'move' ? 900 : p.startsWith('pick') ? 1500 : p === 'act' || p === 'dash' ? 550 : 160); },
    };
  }
  run(dt: number) {
    const w = this.s.slow; if (w && this.t >= w[0] && this.t < w[1]) dt *= w[2];
    const S = TICK_MS / 1000, [from, to] = this.s.run ?? [0, 99]; this.acc = Math.min(this.acc + dt, 0.25);
    while (this.acc >= S) { this.acc -= S; this.t += S; if (this.t < from || this.t > to) continue; this.clock += TICK_MS; this.s.play(this.ctl() as never); this.g.tick(S); this.push(); }
    if (this.t >= this.s.len) this.restart();
    live.demo.step = this.s.steps.filter((x) => this.t >= x).length - 1;
    const st = this.stage, still = this.t < from || this.t > to, f = this.sm.frame(this.clock + (still ? 0 : this.acc * 1000), 55, dt); for (const a of st.actors.values()) a.hide = false;
    if (f) st.mg[this.kind].play(f.v as never, f.e, dt, true);
    const c = typeof this.s.cam === 'function' ? this.s.cam(this.t) : this.s.cam; Object.assign(st.aim, { x: c.x, y: c.y, h: Math.max(c.h, c.w / st.aspect), speed: 4, free: true }); if (this.t < 0.2) Object.assign(st.view, { x: c.x, y: c.y, h: Math.max(c.h, c.w / st.aspect) });
    // chớp giấy khi quay lại từ đầu, để biết đoạn minh hoạ đang lặp
    st.white = Math.max(st.white, 1 - this.t / 0.3, 1 - (this.s.len - this.t) / 0.2);
  }
}
