import { BOARD, routes } from './board.ts';
import { Bot } from './bots.ts';
import { EVENTS, ITEM_IDS, ITEMS, RULES, TIME } from './constants.ts';
import { line } from './mc.ts';
import type { Roles } from './minigames/base.ts';
import { GROUP, PAUSE, PLAYERS, SIDES, TEAM_SET } from './minigames/config.ts';
import { KINDS, matchRounds, MINIGAMES, type Minigame, schedule, teamNight } from './minigames/index.ts';
import { assignRoles, newRoleBook, type RoleBook } from './roles.ts';
import { type BoardState, type PlayerState, resolveRound } from './resolve.ts';
import { Rng } from './rng.ts';
import { type Command, type EventId, type FinalView, type Input, type ItemId, type MatchView, MG_CMDS, type MgEvent, type MgKind, type MgView, type Mode, type Mood, type Pending, type Phase, type Pid, type Plan, type PlayerInfo, type RankRow, type Step, type Title } from './types.ts';

const emptyPlan = (): Plan => ({ move: null, item: null, target: null, cell: null, locked: false });

/** Chia thưởng theo thứ hạng. Đồng hạng: cộng thưởng các vị trí liên quan, chia đều, làm tròn xuống, bỏ thưởng phụ. */
export function rankRewards(scores: Record<Pid, number>, ids: Pid[], rng: Rng): RankRow[] {
  const table = RULES.rewards[ids.length]!, sorted = [...ids].sort((a, b) => scores[b]! - scores[a]!);
  return sorted.map((id) => {
    const same = sorted.filter((k) => scores[k] === scores[id]), first = sorted.indexOf(same[0]!);
    const tied = same.length > 1, souls = Math.floor(same.reduce((s, _, i) => s + table[first + i]!, 0) / same.length);
    const lastSpot = first + same.length === ids.length;
    return {
      id, rank: first + 1, tied, score: scores[id]!, souls,
      ticket: !tied && lastSpot && ids.length > 1,
      pick: !tied && first === 0 && ids.length === 4 ? rng.shuffle(ITEM_IDS).slice(0, 2) : null,
    };
  });
}

/**
 * Một trận đấu trọn vẹn, không phụ thuộc mạng hay đồ họa.
 * Máy chủ Colyseus và chế độ chơi với bot trong trình duyệt cùng chạy lớp này.
 */
export class Match {
  rng: Rng; phase: Phase = 'mgIntro'; t = 0; dur = 0; round = 1; rev = 0;
  players: PlayerState[]; rounds: number; duel = false;
  event: EventId | null = null; nextEvent: EventId | null = null; rain: number[] = []; nextRain: number[] = [];
  mg: Minigame | null = null; mgKind: MgKind | null = null; mgIds: Pid[] = [];
  rank: RankRow[] | null = null; script: Step[] | null = null; final: FinalView | null = null;
  mc: { text: string; mood: Mood } | null = null;
  pending: Record<Pid, Pending> = {}; claims: Record<Pid, MatchView['players'][number]['claim']> = {}; ready = new Set<Pid>();
  state: BoardState;
  roles: Roles = {}; private book: RoleBook;
  private plan5: MgKind[]; private usedEvents: EventId[] = [];
  private seq: Record<Pid, number> = {}; private bots = new Map<Pid, Bot>(); private banked: Record<Pid, number> = {};
  private mgEvents: MgEvent[] = [];

  constructor(infos: PlayerInfo[], readonly opts: { seed: number; mode?: Mode; rounds?: number; id?: string; kinds?: MgKind[]; night?: boolean; book?: RoleBook }) {
    this.rng = new Rng(opts.seed);
    this.rounds = opts.rounds ?? matchRounds(infos.length, RULES.rounds);
    const fits = (l: MgKind[]) => l.filter((k) => infos.length >= PLAYERS[k][0] && infos.length <= PLAYERS[k][1]), pool = fits(opts.kinds ?? KINDS);
    this.book = opts.book ?? newRoleBook(); this.plan5 = opts.night && infos.length === 4 ? teamNight(this.rounds, (this.book.night = this.book.night === undefined ? this.rng.chance(0.5) : !this.book.night), this.rng, this.book.seen) : schedule(this.rounds, pool.length ? pool : fits(KINDS), this.rng, this.book.seen);
    if (this.rounds > 1) this.book.seen = [...this.plan5];
    this.players = [...infos].sort((a, b) => a.seat - b.seat).map((i) => ({
      id: i.id, name: i.name, seat: i.seat, bot: !!i.bot, online: true, pos: 0, souls: 0, points: 0, hp: RULES.maxHp,
      tickets: RULES.startTickets, items: [], dice: 0, plan: emptyPlan(), mgWins: 0, immuneUntil: 0,
      stats: { hits: 0, carried: 0, betrayals: 0, deaths: 0, depHits: 0, selfTrap: 0, suffered: 0, stolen: 0, rides: 0 },
    }));
    for (const p of this.players) if (p.bot) this.bots.set(p.id, new Bot(p.id, new Rng(this.rng.int(1, 2 ** 31 - 1))));
    this.state = {
      round: 1, event: null, rain: [], players: this.players, highlights: [],
      traps: BOARD.flatMap((c, cell) => (c.type === 'trap' ? [{ cell, on: true, owner: null }] : [])),
      harm: Object.fromEntries(this.players.map((a) => [a.id, Object.fromEntries(this.players.map((b) => [b.id, 0]))])),
    };
    this.startIntro(this.players.map((p) => p.id));
  }

  get mode(): Mode { return this.opts.mode ?? 'quick'; }
  get id() { return this.opts.id ?? 'local'; }
  get over() { return this.phase === 'end'; }
  player(id: Pid) { return this.players.find((p) => p.id === id); }
  setOnline(id: Pid, on: boolean) { const p = this.player(id); if (p && p.online !== on) { p.online = on; this.mg?.setOnline(id, on); this.touch(); } }
  /** Người đang có mặt mà cả phòng phải đợi. */
  private waiting(ids = this.players.map((p) => p.id)) { return this.players.filter((p) => ids.includes(p.id) && p.online); }
  private touch() { this.rev++; }
  private go(phase: Phase, dur: number) { this.phase = phase; this.dur = dur; this.t = 0; this.ready.clear(); this.touch(); }

  /** Quyết đấu cũng không lặp trò: lấy một trò ai cũng tự chơi mà trận này chưa gặp */
  private duelKind(n: number): MgKind { if (this.opts.kinds?.length === 1) return this.opts.kinds[0]!; const left = KINDS.filter((k) => !SIDES[k] && !this.plan5.includes(k) && n >= PLAYERS[k][0]), fast = left.filter((k) => ['move', 'time'].includes(GROUP[k])); return fast.length ? this.rng.pick(fast) : left.length ? this.rng.pick(left) : 'chicken'; }
  // ---------- chuyển giai đoạn ----------
  private startIntro(ids: Pid[]) {
    this.mgIds = ids; this.rank = null; this.script = null; this.claims = {};
    this.mgKind = this.duel ? this.duelKind(ids.length) : this.plan5[this.round - 1]!;
    this.mg = null; this.roles = assignRoles(this.mgKind, ids, this.book, this.rng);
    this.mc = line(this.rng, this.duel ? 'duel' : this.round === 1 ? 'welcome' : 'mg');
    this.go('mgIntro', TIME.mgIntro);
  }
  /** Dựng sẵn trò rồi đếm ngược 3 giây để ai cũng thấy chỗ đứng của mình. */
  private startCount() {
    this.mg = new MINIGAMES[this.mgKind!](this.mgIds, this.rng, this.roles).start(); this.mg.events.length = 0;
    for (const p of this.players) if (!p.online) this.mg.setOnline(p.id, false);
    this.go('count', TIME.count);
  }
  private startMg() {
    for (const b of this.bots.values()) b.newGame();
    this.pauseInfo = null; this.lost = this.pauseUsed = 0; this.go('mg', this.mg!.dur);
  }
  private endMg() {
    const scores = this.mg!.scores(), keys = this.mg!.rankKeys();
    if (this.duel) {
      const best = Math.max(...this.mgIds.map((i) => keys[i]!)), top = this.mgIds.filter((i) => keys[i] === best);
      // Quyết đấu mà vẫn hòa (thường là cả bọn đứng im) thì bốc thăm, không kéo dài mãi
      this.rank = this.keepRank; this.finish(this.rng.pick(top)); return;
    }
    this.rank = rankRewards(keys, this.mgIds, this.rng).map((r) => ({ ...r, score: scores[r.id]! }));
    for (const r of this.rank) {
      const p = this.player(r.id)!; if (SIDES[this.mgKind!]) { r.ticket = false; r.pick = null; } // trò chia phe không có thưởng phụ
      if (r.rank === 1) p.mgWins++;
      if (this.mode === 'minigame') { p.points += r.souls; r.ticket = false; r.pick = null; }
      else { p.souls += r.souls; if (r.ticket) p.tickets++; }
    }
    // Trò cuối của chế độ Chỉ Minigame: vào thẳng bục trao giải
    if (this.mode === 'minigame' && this.round >= this.rounds) { this.settle(); return; }
    this.go('reward', this.rank.some((r) => r.pick) ? TIME.rewardPick : TIME.reward);
  }
  private endReward() {
    // Hết giờ mà chưa chọn thì lấy món đầu nếu túi còn chỗ
    for (const r of this.rank ?? []) if (r.pick) { const p = this.player(r.id)!; if (p.items.length < RULES.maxItems) p.items.push(r.pick[0]!); r.pick = null; }
    if (this.mode === 'minigame') { this.nextRound(); return; }
    for (const p of this.players) { p.dice = this.rng.int(1, RULES.dice); p.plan = emptyPlan(); }
    this.claims = {}; this.mc = line(this.rng, 'plan');
    this.go('plan', this.round === 1 ? TIME.planFirst : TIME.plan);
    for (const b of this.bots.values()) b.newGame();
  }
  private startResolve() {
    Object.assign(this.state, { round: this.round, event: this.event, rain: this.rain });
    const before = this.players.map((p) => p.points);
    const r = resolveRound(this.state, this.rng);
    this.players.forEach((p, i) => { this.banked[p.id] = (this.banked[p.id] ?? 0) + p.points - before[i]!; });
    this.pending = r.pending; this.script = r.steps;
    // 7. Chốt vòng: báo trước sự kiện của vòng 3, 5…
    this.nextEvent = null; this.nextRain = [];
    if (this.round < this.rounds && this.round % 2 === 0) {
      this.nextEvent = this.rng.pick((Object.keys(EVENTS) as EventId[]).filter((e) => !this.usedEvents.includes(e)));
      if (this.usedEvents.push(this.nextEvent) >= 3) this.usedEvents = [];
      if (this.nextEvent === 'rain') this.nextRain = this.rng.shuffle(BOARD.flatMap((c, i) => (c.type === 'start' ? [] : [i]))).slice(0, RULES.rainCells);
      const last = r.steps[r.steps.length - 1];
      r.steps.push({ t: 'event', event: this.nextEvent, cells: this.nextRain, dur: 2.4, s: last ? last.s : {} });
    }
    this.go('resolve', r.steps.reduce((s, k) => s + k.dur, 0) + TIME.resolveTail);
  }
  private endResolve() {
    if (Object.keys(this.pending).length) { this.script = null; this.go('choice', TIME.choice); } else this.nextRound();
  }
  private nextRound() {
    this.pending = {};
    if (this.round >= this.rounds) { this.settle(); return; }
    this.round++; this.event = this.nextEvent; this.rain = this.nextRain; this.nextEvent = null; this.nextRain = [];
    this.startIntro(this.players.map((p) => p.id));
  }

  // ---------- kết thúc ----------
  private bonus: Record<Pid, number> = {}; private keepRank: RankRow[] | null = null;
  private cmp = (a: PlayerState, b: PlayerState) => b.points - a.points || b.mgWins - a.mgWins || b.souls - a.souls;
  private settle() {
    if (this.mode === 'quick') for (const p of this.players) { const k = Math.floor(p.souls / RULES.leftoverPerPoint); this.bonus[p.id] = k; p.points += k; p.souls -= k * RULES.leftoverPerPoint; }
    const s = [...this.players].sort(this.cmp), top = s.filter((p) => this.cmp(p, s[0]!) === 0);
    if (this.mode === 'quick' && top.length > 1 && top.some((p) => p.online)) { this.duel = true; this.keepRank = this.rank; this.startIntro(top.map((p) => p.id)); return; }
    this.finish(s[0]!.id);
  }
  private finish(winner: Pid) {
    const order = [...this.players].sort((a, b) => (a.id === winner ? -1 : b.id === winner ? 1 : this.cmp(a, b)));
    const [w, second] = order, st = this.state;
    const top = (f: (p: PlayerState) => number, min = 1) => { const m = [...this.players].sort((a, b) => f(b) - f(a))[0]!; return f(m) >= min ? m : null; };
    const titles: Title[] = [];
    const add = (p: PlayerState | null, icon: string, name: string, detail: (p: PlayerState) => string) => { if (p) titles.push({ icon, name, id: p.id, detail: detail(p) }); };
    add(top((p) => p.stats.betrayals), 'snake', 'Kẻ phản bội', (p) => `Lừa khách ${p.stats.betrayals} lần`);
    add(top((p) => p.stats.carried, 2), 'car', 'Tài xế bất đắc dĩ', (p) => `Chở ${p.stats.carried} hành khách`);
    add(top((p) => p.stats.depHits), 'dep', 'Chúa tể ném dép', (p) => `Ném trúng ${p.stats.depHits} lần`);
    add(top((p) => p.stats.suffered, 2), 'skull', 'Nạn nhân', (p) => `Bị chơi xấu ${p.stats.suffered} lần${p.stats.deaths ? `, gục ${p.stats.deaths} lần` : ''}`);
    add(top((p) => p.stats.selfTrap), 'clown', 'Báo thủ', (p) => `Tự lái vào chỗ chết ${p.stats.selfTrap} lần`);
    add(top((p) => p.stats.rides, 3), 'ticket', 'Ký sinh trùng', (p) => `Đi ké ${p.stats.rides} lần`);
    let nemesis: FinalView['nemesis'] = null;
    for (let i = 0; i < this.players.length; i++) for (let j = i + 1; j < this.players.length; j++) {
      const a = this.players[i]!.id, b = this.players[j]!.id, n = st.harm[a]![b]! + st.harm[b]![a]!;
      if (n >= 2 && n > (nemesis?.n ?? 0)) nemesis = { a, b, n };
    }
    const by = this.duel ? 'duel' : !second || w!.points !== second.points ? 'points' : w!.mgWins !== second.mgWins ? 'mgWins' : 'souls';
    this.final = {
      order: order.map((p) => ({ id: p.id, points: p.points, banked: p.points - (this.bonus[p.id] ?? 0), bonus: this.bonus[p.id] ?? 0, souls: p.souls, mgWins: p.mgWins })),
      titles, harm: st.harm, nemesis, highlights: st.highlights.slice(-6), by,
    };
    this.mc = line(this.rng, 'end', w!.name);
    this.mg = null; this.script = null; if (this.mode === 'quick') this.rank = null;
    this.go('end', 0);
  }

  // ---------- nhịp ----------
  tick(dt: number) {
    if (this.over) return;
    this.t += dt;
    for (const b of this.bots.values()) b.think(this, dt);
    if (this.phase === 'mg') {
      if (this.paused(dt)) return;
      this.mg!.tick(dt);
      if (this.mg!.events.length) { this.mgEvents.push(...this.mg!.events); this.mg!.events.length = 0; }
      if (this.mg!.done) this.endMg();
      return;
    }
    // Xét lại mỗi nhịp: có người rớt mạng hoặc cả hội bấm quá sớm thì vẫn đi tiếp đúng lúc
    if (this.phase === 'mgIntro' && this.dur - this.t > 0.4) this.maybeSkip();
    if (this.t < this.dur) return;
    this.advance();
  }
  private pauseInfo: { used: number; resume: number } | null = null; private lost = 0; private pauseUsed = 0;
  /** Bộ chơi theo đội: ai mất mạng quá 2 giây thì dừng cả phòng; đủ người thì đếm 2 giây rồi chạy tiếp; quá hạn thì hủy trò, không thưởng */
  private paused(dt: number) {
    if (!TEAM_SET.includes(this.mgKind!)) return false; const off = this.players.some((p) => this.mgIds.includes(p.id) && !p.online);
    if (!this.pauseInfo) { this.lost = off ? this.lost + dt : 0; if (this.lost * 1000 < PAUSE.afterMs) return false; this.pauseInfo = { used: 0, resume: 0 }; this.touch(); return true; }
    const p = this.pauseInfo, was = Math.ceil(p.resume);
    if (off) { p.resume = 0; this.pauseUsed += dt; if (this.pauseUsed * 1000 >= PAUSE.budgetMs) { this.cancelMg(); return true; } } else { if (!p.resume) p.resume = PAUSE.resumeMs / 1000; p.resume -= dt; if (p.resume <= 0) { this.pauseInfo = null; this.lost = 0; this.touch(); return false; } }
    if (was !== Math.ceil(p.resume)) this.touch(); return true;
  }
  private cancelMg() {
    this.pauseInfo = null; this.rank = null; this.mc = { text: 'Thiếu người, trò này hủy. Không ai được thưởng.', mood: 'calm' };
    if (this.mode === 'minigame') { this.nextRound(); return; } this.endReward(); this.mc = { text: 'Thiếu người, trò vừa rồi hủy. Chơi tiếp trên bàn cờ.', mood: 'calm' }; this.touch();
  }
  private advance() {
    switch (this.phase) {
      case 'mgIntro': this.startCount(); break;
      case 'count': this.startMg(); break;
      case 'reward': this.endReward(); break;
      case 'plan': this.startResolve(); break;
      case 'resolve': this.endResolve(); break;
      case 'choice': this.nextRound(); break;
    }
  }
  /** Mọi người có mặt đã xong thì đi tiếp ngay, không bắt ai chờ. */
  private maybeSkip() {
    const all = (ids: Pid[], ok: (p: PlayerState) => boolean) => { const w = this.waiting(ids); return w.length > 0 && w.every(ok); };
    const every = this.players.map((p) => p.id);
    const done =
      this.phase === 'mgIntro' ? this.t > 1 && all(this.mgIds, (p) => this.ready.has(p.id)) :
      this.phase === 'reward' ? all(every, (p) => this.ready.has(p.id) && !this.rank!.find((r) => r.id === p.id)?.pick) :
      this.phase === 'plan' ? all(every, (p) => p.plan.locked) :
      this.phase === 'choice' ? all(Object.keys(this.pending), () => false) || !this.waiting(Object.keys(this.pending)).length : false;
    if (done) this.dur = Math.min(this.dur, this.t + 0.35);
  }

  // ---------- thao tác ----------
  /** Lệnh từ mạng: bỏ lệnh cũ, trùng, hoặc của giai đoạn khác. */
  command(id: Pid, c: Command) {
    if (!c || typeof c !== 'object' || c.m !== this.id || c.r !== this.round || c.p !== this.phase || !Number.isInteger(c.s) || c.s <= (this.seq[id] ?? 0)) return false;
    this.seq[id] = c.s;
    if (this.phase === 'mg' && (typeof c.f !== 'string' || !this.mg!.accepts(c.f))) return false;
    return this.input(id, c.i);
  }
  /** Khi vào lại phòng, client đếm số thứ tự lại từ đầu. */
  resetSeq(id: Pid) { this.seq[id] = 0; }

  input(id: Pid, i: Input): boolean {
    const p = this.player(id);
    if (!p || !i || typeof i !== 'object') return false;
    if (this.phase === 'mg') { if (this.pauseInfo) return false; if (['mv', 'dash', 'act', 'set', ...MG_CMDS].includes(i.t)) { this.mg!.input(id, i as never); return true; } return false; }
    const ok = this.apply(p, i);
    if (ok) { this.touch(); this.maybeSkip(); }
    return ok;
  }
  private apply(p: PlayerState, i: Input): boolean {
    const other = (x: unknown): x is Pid => typeof x === 'string' && x !== p.id && !!this.player(x);
    const give = (it: ItemId, drop?: unknown) => {
      if (p.items.length < RULES.maxItems) { p.items.push(it); return true; }
      if (!Number.isInteger(drop) || !p.items[drop as number]) return false;
      p.items[drop as number] = it; return true;
    };
    if (this.phase === 'mgIntro' || (this.phase === 'reward' && i.t === 'ready')) { if (i.t !== 'ready' || this.ready.has(p.id)) return false; this.ready.add(p.id); return true; }
    if (this.phase === 'reward' && i.t === 'pick') {
      const r = this.rank?.find((k) => k.id === p.id);
      if (!r?.pick?.includes(i.item) || !give(i.item, i.drop)) return false;
      r.pick = null; this.ready.add(p.id); return true;
    }
    if (this.phase === 'plan') {
      if (i.t === 'claim') { if (i.claim !== null && !['bank', 'item', 'trust', 'solo'].includes(i.claim)) return false; this.claims[p.id] = i.claim; return true; }
      if (i.t !== 'plan') return false;
      const n = { ...p.plan };
      if (n.locked && i.locked !== false) return false;
      if (i.move !== undefined) {
        const m = i.move;
        if (m === null) n.move = null;
        else if (m.kind === 'drive' && routes(p.pos, p.dice).has(m.to)) n.move = { kind: 'drive', to: m.to };
        else if (m.kind === 'ride' && other(m.on) && this.event !== 'noride' && (this.event === 'taxi' || p.tickets > 0)) n.move = { kind: 'ride', on: m.on };
        else return false;
      }
      if (i.item !== undefined) { if (i.item !== null && !p.items.includes(i.item)) return false; if (i.item !== n.item) { n.target = null; n.cell = null; } n.item = i.item; }
      if (i.target !== undefined) { if (i.target !== null && !other(i.target)) return false; n.target = i.target; }
      if (i.cell !== undefined) { if (i.cell !== null && !(Number.isInteger(i.cell) && BOARD[i.cell])) return false; n.cell = i.cell; }
      if (i.locked !== undefined) {
        if (i.locked) {
          if (!n.move) return false;
          const aim = n.item && ITEMS[n.item].aim;
          if ((aim === 'player' && !n.target) || (aim === 'cell' && n.cell === null)) return false;
        }
        n.locked = !!i.locked;
      }
      p.plan = n; return true;
    }
    if (this.phase === 'choice') {
      const q = this.pending[p.id];
      if (!q) return false;
      if (q.kind === 'shop' && i.t === 'buy') {
        if (i.item !== null) {
          const o = q.offers.find((k) => k.item === i.item);
          if (!o || p.souls < o.price || !give(o.item, i.drop)) return false;
          p.souls -= o.price;
        }
      } else if (q.kind === 'swap' && i.t === 'swap') { if (i.drop !== null && !give(q.item, i.drop)) return false; } else return false;
      delete this.pending[p.id];
      return true;
    }
    return false;
  }

  // ---------- góc nhìn ----------
  /** Trạng thái gửi cho đúng một người: phần chung + bí mật của riêng họ. */
  view(id: Pid | null): MatchView {
    const me = id ? this.player(id) : undefined, showDice = this.phase === 'plan' || this.phase === 'resolve';
    return {
      match: this.id, mode: this.mode, rev: this.rev, phase: this.phase, endsIn: Math.max(0, this.dur - this.t), phaseDur: this.dur,
      round: this.round, rounds: this.rounds, duel: this.duel, event: this.event, rain: this.rain,
      traps: this.state.traps.map((t) => ({ ...t })),
      players: this.players.map((p) => ({
        id: p.id, name: p.name, seat: p.seat, bot: p.bot, online: p.online, pos: p.pos, souls: p.souls, points: p.points, hp: p.hp, tickets: p.tickets,
        itemCount: p.items.length, dice: showDice ? p.dice : 0, immune: p.immuneUntil >= this.round, claim: this.claims[p.id] ?? null, mgWins: p.mgWins,
        ready: this.phase === 'plan' ? p.plan.locked : this.phase === 'choice' ? !this.pending[p.id] : this.ready.has(p.id),
      })),
      you: me ? { id: me.id, items: [...me.items], plan: { ...me.plan }, pick: this.rank?.find((r) => r.id === me.id)?.pick ?? null, pending: this.phase === 'choice' ? this.pending[me.id] ?? null : null } : null,
      mg: this.mgKind, mgPlayers: this.mgIds, solo: this.roles.solo ?? null, teams: this.roles.teams ?? null,
      pause: this.pauseInfo && { who: this.players.filter((p) => !p.online && this.mgIds.includes(p.id)).map((p) => p.id), left: Math.ceil(this.pauseInfo.resume || PAUSE.budgetMs / 1000 - this.pauseUsed), resume: this.pauseInfo.resume > 0 },
      rank: this.rank?.map((r) => ({ ...r, pick: r.id === id ? r.pick : null })) ?? null,
      script: this.script, final: this.final, mc: this.mc,
    };
  }
  mgView(id: Pid | null): MgView | null { return this.phase === 'mg' || this.phase === 'count' ? this.mg!.view(id) : null; }
  drainMgEvents() { const e = this.mgEvents; this.mgEvents = []; return e; }
}

