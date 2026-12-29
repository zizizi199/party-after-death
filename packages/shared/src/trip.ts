import { BOARD, type Dir, distance, exits, travel, WARPS } from './board.ts';
import { ITEM_IDS, ITEMS, RULES } from './constants.ts';
import { line, type LineKey } from './mc.ts';
import type { Rng } from './rng.ts';
import type { Effect, ItemId, Pending, Pid, Stats, StatMap, Step, StepBody } from './types.ts';

export interface PlayerState {
  id: Pid; name: string; seat: number; bot: boolean; online: boolean;
  pos: number; dir: Dir; coins: number; cups: number; items: ItemId[]; points: number; mgWins: number; stats: Stats;
  /** Bước cộng thêm và số tự chọn của lượt này; bước bị trừ ở lượt tới; người bị kéo theo */
  plus: number; fixed: number; slow: number; tow: Pid | null;
}
export const newPlayer = (id: Pid, name: string, seat: number, bot = false): PlayerState => ({
  id, name, seat, bot, online: true, pos: 0, dir: 1, coins: RULES.startCoins, cups: 0, items: [], points: 0, mgWins: 0, plus: 0, fixed: 0, slow: 0, tow: null,
  stats: { hits: 0, suffered: 0, stolen: 0, depHits: 0, lost: 0, steps: 0 },
});

/** Nhặt ngẫu nhiên theo tỉ lệ `w` */
export function rollItem(rng: Rng): ItemId { let r = rng.range(0, ITEM_IDS.reduce((s, k) => s + ITEMS[k].w, 0)); for (const k of ITEM_IDS) { r -= ITEMS[k].w; if (r < 0) return k; } return 'plus'; }

/**
 * Bàn cờ khép kín: tiền, cúp, vật phẩm, đường đi. Mỗi thao tác sửa thẳng trạng thái và ghi lại từng bước để client diễn lại.
 * Lớp `Match` lo thứ tự lượt và thời gian.
 */
export class Trip {
  cup = -1; pot: number = RULES.bankStart; bananas: { cell: number; owner: Pid }[] = []; round = 1;
  harm: Record<Pid, Record<Pid, number>>; highlights: { round: number; text: string }[] = [];
  pending: Record<Pid, Pending> = {};
  /** Đang đứng ở ngã rẽ: các ô chọn được và số bước còn lại */
  fork: { cells: number[]; left: number } | null = null;
  winner: Pid | null = null;
  private steps: Step[] = []; private left = 0; private walker: PlayerState | null = null; private said = 0;

  constructor(readonly players: PlayerState[], private rng: Rng) {
    this.harm = Object.fromEntries(players.map((a) => [a.id, Object.fromEntries(players.map((b) => [b.id, 0]))]));
    this.cup = this.spot();
  }
  by(id: Pid) { return this.players.find((p) => p.id === id)!; }
  /** Lấy phần vừa diễn ra */
  take() { const s = this.steps; this.steps = []; this.said = 0; return s; }
  private snap = (): StatMap => Object.fromEntries(this.players.map((p) => [p.id, [p.pos, p.coins, p.cups, p.items.length, p.dir]]));
  private push(dur: number, b: StepBody) { this.steps.push({ ...b, dur, s: this.snap() } as Step); }
  private say(k: LineKey, a = '', p = 1) { if (this.said || !this.rng.chance(p)) return; this.said = 1; this.push(2, { t: 'say', ...line(this.rng, k, a) }); }
  private note(text: string) { this.highlights.push({ round: this.round, text }); }
  private lose(p: PlayerState, n: number) { const v = Math.min(p.coins, n); p.coins -= v; p.stats.lost += v; return v; }

  /** Chỗ mọc cúp: không sát ai, không quá xa ai, không gần chỗ cũ, không đè lên cổng, tiệm, cửa hay vỏ chuối */
  spot(): number {
    const far = (i: number) => Math.min(...this.players.map((p) => Math.min(travel(p.pos, i, p.dir), distance(p.pos, i) + 1))), all = BOARD.flatMap((c, i) => (['start', 'shop', 'warp', 'turn'].includes(c.type) || i === this.cup || this.bananas.some((b) => b.cell === i) ? [] : [i]));
    for (let gap = RULES.cupGap; gap > 0; gap--) {
      const ok = all.filter((i) => far(i) >= gap && (this.cup < 0 || distance(i, this.cup) >= gap)); if (!ok.length) continue;
      // Trong các chỗ hợp lệ, bỏ một nửa thiên vị nhất (người gần nhất và người xa nhất chênh nhau nhiều)
      const lean = (i: number) => { const d = this.players.map((p) => travel(p.pos, i, p.dir)); return Math.max(...d) - Math.min(...d); };
      return this.rng.pick([...ok].sort((a, b) => lean(a) - lean(b)).slice(0, Math.max(3, Math.ceil(ok.length / 2))));
    }
    return this.rng.pick(all);
  }
  private moveCup() { const from = this.cup; this.cup = this.spot(); this.push(3, { t: 'cupnew', cell: this.cup, from }); }
  /** Ai tới chỗ cúp, bằng cách nào cũng được, đủ tiền là mua */
  private tryCup(p: PlayerState) {
    if (this.winner || p.pos !== this.cup) return;
    if (p.coins < RULES.cupPrice) { this.push(1.7, { t: 'cupno', id: p.id, cell: this.cup, need: RULES.cupPrice - p.coins }); this.say('poor', p.name, 0.6); return; }
    p.coins -= RULES.cupPrice; p.cups++; this.push(2.8, { t: 'cup', id: p.id, cell: this.cup, n: p.cups }); this.note(`${p.name} mua cúp thứ ${p.cups}`);
    if (p.cups >= RULES.cupsToWin) { this.winner = p.id; return; }
    this.say(p.cups === RULES.cupsToWin - 1 ? 'last' : 'cup', p.name, p.cups === RULES.cupsToWin - 1 ? 1 : 0.5); this.moveCup();
  }
  private bag(p: PlayerState, it: ItemId, fx: Effect[]) {
    if (p.items.length < RULES.maxItems) { p.items.push(it); fx.push({ id: p.id, got: it }); } else { this.pending[p.id] = { kind: 'swap', item: it }; fx.push({ id: p.id, note: 'Túi đầy' }); }
  }
  private turnBack(p: PlayerState) { p.dir = p.dir > 0 ? -1 : 1; }

  // ---------- vật phẩm ----------
  /** Kiểm tra trước khi dùng; dùng sai mục tiêu thì từ chối, không mất đồ */
  canUse(p: PlayerState, it: ItemId, target?: unknown, cell?: unknown, n?: unknown) {
    if (!p.items.includes(it)) return false; const aim = ITEMS[it].aim, t = this.players.find((k) => k.id === target);
    if (aim === 'auto') return false; if (aim === 'other' && (!t || t === p)) return false; if (aim === 'any' && !t) return false;
    if (it === 'pick' && !t!.items.length) return false; if (it === 'magnet' && !t!.coins) return false;
    if (aim === 'num') return Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 12;
    if (aim === 'cell') return Number.isInteger(cell) && !!BOARD[cell as number] && cell !== this.cup && BOARD[cell as number]!.type !== 'start' && !this.bananas.some((b) => b.cell === cell);
    return true;
  }
  use(p: PlayerState, it: ItemId, target?: Pid, cell?: number, n?: number) {
    p.items.splice(p.items.indexOf(it), 1); const t = target ? this.by(target) : null, fx: Effect[] = [], act = (dur: number) => this.push(dur, { t: 'item', by: p.id, item: it, target: t?.id ?? null, cell: cell ?? null, fx });
    if (t && t !== p) {
      if (t.items.includes('shield')) { t.items.splice(t.items.indexOf('shield'), 1); fx.push({ id: t.id, blocked: true }); act(1.7); this.note(`Khiên của ${t.name} chặn ${ITEMS[it].name} của ${p.name}`); return; }
      this.harm[p.id]![t.id]!++; p.stats.hits++; t.stats.suffered++;
    }
    switch (it) {
      case 'plus': p.plus += RULES.plusSteps; fx.push({ id: p.id, note: `+${RULES.plusSteps} bước` }); act(1.1); break;
      case 'cheat': p.fixed = n!; fx.push({ id: p.id, note: `Đi đúng ${n} bước` }); act(1.1); break;
      case 'minus': t!.slow += RULES.minusSteps; fx.push({ id: t!.id, note: `−${RULES.minusSteps} bước lượt tới` }); act(1.6); break;
      case 'magnet': { const v = Math.min(t!.coins, RULES.magnetMax); t!.coins -= v; p.coins += v; p.stats.stolen += v; fx.push({ id: t!.id, coins: -v }, { id: p.id, coins: v }); act(1.8); break; }
      case 'pick': { const got = this.rng.pick(t!.items); t!.items.splice(t!.items.indexOf(got), 1); p.items.push(got); p.stats.stolen += 2; fx.push({ id: t!.id, lost: got }, { id: p.id, got }); act(1.8); break; }
      case 'reverse': this.turnBack(t!); fx.push({ id: t!.id, note: 'Quay đầu!' }); act(1.6); break;
      case 'tow': p.tow = t!.id; { const from = t!.pos; t!.pos = p.pos; t!.dir = p.dir; fx.push({ id: t!.id, note: 'Bị kéo theo!' }); act(1.7); if (from !== p.pos) this.tryCup(t!); } break;
      case 'banana': this.bananas.push({ cell: cell!, owner: p.id }); act(1.3); break;
      case 'dep': {
        p.stats.depHits++; const v = this.lose(t!, RULES.depCoins); this.pot += v; fx.push({ id: t!.id, coins: -v }); act(1.5);
        const path = [t!.pos], back: Dir = t!.dir > 0 ? -1 : 1; for (let i = 0; i < RULES.depBack; i++) path.push(exits(path[path.length - 1]!, back)[0]!); t!.pos = path[path.length - 1]!; this.push(1.1, { t: 'move', who: [t!.id], path, pops: [], left: 0, back: true }); this.tryCup(t!); break;
      }
      case 'swap': { act(0.9); [p.pos, t!.pos] = [t!.pos, p.pos]; this.push(1.6, { t: 'jump', to: { [p.id]: p.pos, [t!.id]: t!.pos }, why: 'swap' }); this.tryCup(p); this.tryCup(t!); break; }
      case 'mix': {
        act(1); const was = this.players.map((k) => k.pos); let now = was; for (let i = 0; i < 20 && now.every((c, j) => c === was[j]); i++) now = this.rng.shuffle(was);
        this.players.forEach((k, i) => { k.pos = now[i]!; }); this.push(2, { t: 'jump', to: Object.fromEntries(this.players.map((k) => [k.id, k.pos])), why: 'mix' }); this.say('mix'); for (const k of this.players) this.tryCup(k); break;
      }
      case 'movecup': act(1); this.moveCup(); this.note(`${p.name} dời cúp đi chỗ khác`); break;
    }
    if (t && t !== p) this.say('mean', p.name, 0.22);
  }

  // ---------- đi ----------
  roll(p: PlayerState) {
    const a = this.rng.int(1, 6), b = this.rng.int(1, 6), gian = p.fixed > 0, d: [number, number] = gian ? [Math.min(6, Math.ceil(p.fixed / 2)), p.fixed - Math.min(6, Math.ceil(p.fixed / 2))] : [a, b], total = Math.max(1, d[0] + d[1] + p.plus - p.slow);
    this.push(p.plus || p.slow ? 2.3 : 1.7, { t: 'dice', by: p.id, dice: d, plus: p.plus, minus: p.slow, total, gian });
    this.left = total; this.walker = p; p.plus = p.fixed = p.slow = 0; this.walk();
  }
  /** Đi tới khi hết bước hoặc gặp ngã rẽ (đặt `fork`). `way` là ô đã chọn ở ngã rẽ vừa rồi. */
  walk(way?: number) {
    const p = this.walker!, tow = p.tow ? this.by(p.tow) : null, who = tow ? [p.id, tow.id] : [p.id]; let path = [p.pos], pops: { i: number; coins: number }[] = [], tripped = false; this.fork = null;
    const flush = () => { if (path.length > 1) this.push(0.2 + (path.length - 1) * STEP_TIME, { t: 'move', who, path, pops, left: this.left }); path = [p.pos]; pops = []; };
    while (this.left > 0 && !this.winner) {
      const out = exits(p.pos, p.dir); let to = out[0]!;
      if (out.length > 1) { if (way === undefined || !out.includes(way)) { flush(); this.fork = { cells: [...out], left: this.left }; return; } to = way; way = undefined; }
      p.pos = to; if (tow) tow.pos = to; path.push(to); this.left--; p.stats.steps++;
      const b = this.bananas.find((k) => k.cell === to && k.owner !== p.id);
      if (b) { flush(); this.bananas = this.bananas.filter((k) => k !== b); const v = this.lose(p, RULES.bananaCoins), o = this.by(b.owner); o.coins += v; o.stats.stolen += v; o.stats.hits++; p.stats.suffered++; this.harm[o.id]![p.id]!++; this.push(2, { t: 'trip', id: p.id, cell: to, owner: o.id, coins: v }); this.say('trip', p.name, 0.5); this.note(`${p.name} trượt vỏ chuối của ${o.name}`); this.left = 0; tripped = true; }
      if (to === this.cup) { flush(); this.tryCup(p); if (tow) this.tryCup(tow); }
      if (this.left > 0 && !this.winner) {
        const ty = BOARD[to]!.type; if (ty === 'bank') { const v = this.lose(p, RULES.bankPass); this.pot += v; if (v) pops.push({ i: path.length - 1, coins: -v }); }
        if (ty === 'start') { p.coins += RULES.startPass; pops.push({ i: path.length - 1, coins: RULES.startPass }); }
      }
    }
    flush(); this.left = 0; p.tow = null; if (!tripped && !this.winner) this.land(p); if (tow) tow.dir = p.dir; this.walker = null;
  }
  private land(p: PlayerState) {
    const cell = p.pos, type = BOARD[cell]!.type, fx: Effect[] = []; let text: string | undefined, turned: Pid[] | undefined, after: (() => void) | null = null, mood: [LineKey, number] | null = null;
    const gain = (k: PlayerState, v: number) => { if (v) { k.coins += v; fx.push({ id: k.id, coins: v }); } }, pay = (k: PlayerState, v: number) => { const x = this.lose(k, v); fx.push(x ? { id: k.id, coins: -x } : { id: k.id, note: 'Hết sạch xu' }); return x; };
    switch (type) {
      case 'start': gain(p, RULES.startPass); break;
      case 'coin': gain(p, this.rng.int(...RULES.coinCell)); break;
      case 'toll': this.pot += pay(p, this.rng.int(...RULES.tollCell)); mood = ['bad', 0.3]; break;
      case 'burn': if (p.items.length) { const it = this.rng.pick(p.items); p.items.splice(p.items.indexOf(it), 1); fx.push({ id: p.id, lost: it }); text = `Cháy mất ${ITEMS[it].name}`; } else pay(p, RULES.burnCoins); mood = ['bad', 0.4]; break;
      case 'item': this.bag(p, rollItem(this.rng), fx); break;
      case 'shop': { const l = this.rng.shuffle(ITEM_IDS).slice(0, RULES.shopOffers).map((item) => ({ item, price: ITEMS[item].price })); if (l.some((o) => o.price <= p.coins)) this.pending[p.id] = { kind: 'shop', offers: l.sort((a, b) => a.price - b.price) }; else fx.push({ id: p.id, note: 'Không đủ xu mua gì' }); break; }
      case 'bank': { const v = this.pot; this.pot = 0; gain(p, v); if (v) { text = `Rút sạch két: ${v} xu`; if (v >= 12) { mood = ['bank', 1]; this.note(`${p.name} rút sạch két ${v} xu`); } } else fx.push({ id: p.id, note: 'Két rỗng' }); break; }
      case 'turn': this.turnBack(p); turned = [p.id]; text = `${p.name} quay đầu`; break;
      case 'warp': { const to = WARPS.find((w) => w !== cell)!; after = () => { p.pos = to; this.push(1.6, { t: 'jump', to: { [p.id]: to }, why: 'warp' }); this.tryCup(p); }; break; }
      case 'event': {
        const o = this.players.filter((k) => k !== p); const e = this.rng.int(0, 7);
        if (e === 0) { gain(p, 8); text = 'Quẻ đại cát: nhặt được ví'; } else if (e === 1) { this.pot += pay(p, 5); text = 'Quẻ xui: đánh rơi ví'; } else if (e === 2) { this.bag(p, rollItem(this.rng), fx); text = 'Quẻ lộc: thầy bói tặng đồ'; }
        else if (e === 3) { let v = 0; for (const k of o) { const x = Math.min(k.coins, 2); k.coins -= x; v += x; if (x) fx.push({ id: k.id, coins: -x }); } gain(p, v); text = 'Quẻ sinh nhật: mỗi đứa mừng 2 xu'; }
        else if (e === 4) { for (const k of o) { const x = this.lose(p, 2); if (x) { k.coins += x; fx.push({ id: k.id, coins: x }, { id: p.id, coins: -x }); } } text = 'Quẻ hào phóng: khao mỗi đứa 2 xu'; }
        else if (e === 5) { turned = this.players.map((k) => { this.turnBack(k); return k.id; }); text = 'Quẻ gió đổi chiều: cả hội quay đầu'; }
        else if (e === 6 && o.length) { const k = this.rng.pick(o); text = `Quẻ nhập nhầm xác: đổi chỗ với ${k.name}`; after = () => { [p.pos, k.pos] = [k.pos, p.pos]; this.push(1.6, { t: 'jump', to: { [p.id]: p.pos, [k.id]: k.pos }, why: 'swap' }); this.tryCup(p); this.tryCup(k); }; }
        else { text = 'Quẻ bí ẩn: cúp mọc chân chạy mất'; after = () => this.moveCup(); }
      }
    }
    this.push(type === 'event' ? 2.5 : 1.5, { t: 'land', id: p.id, cell, type, fx, text, turned });
    if (mood) this.say(mood[0], p.name, mood[1]); after?.();
  }
}
/** Giây đi một ô */
export const STEP_TIME = 0.34;

