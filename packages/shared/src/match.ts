import { Bot } from './bots.ts';
import { ITEM_IDS, RULES, TIME } from './constants.ts';
import { line } from './mc.ts';
import type { Roles } from './minigames/base.ts';
import { GROUP, PAUSE, PLAYERS, SIDES, TEAM_SET } from './minigames/config.ts';
import { KINDS, matchRounds, MINIGAMES, type Minigame, schedule, teamNight } from './minigames/index.ts';
import { assignRoles, newRoleBook, type RoleBook } from './roles.ts';
import { newPlayer, type PlayerState, Trip } from './trip.ts';
import { Rng } from './rng.ts';
import { type Command, type FinalView, type Input, type ItemId, type MatchView, MG_CMDS, type MgEvent, type MgKind, type MgView, type Mode, type Mood, type Phase, type Pid, type PlayerInfo, type RankRow, type Step, type Title } from './types.ts';

/** Chia thưởng theo thứ hạng. Đồng hạng: cộng thưởng các vị trí liên quan, chia đều, làm tròn xuống, bỏ thưởng phụ. */
export function rankRewards(scores: Record<Pid, number>, ids: Pid[], rng: Rng): RankRow[] {
  const table = RULES.rewards[ids.length]!, sorted = [...ids].sort((a, b) => scores[b]! - scores[a]!);
  return sorted.map((id) => {
    const same = sorted.filter((k) => scores[k] === scores[id]), first = sorted.indexOf(same[0]!);
    const tied = same.length > 1, coins = Math.floor(same.reduce((s, _, i) => s + table[first + i]!, 0) / same.length);
    return {
      id, rank: first + 1, tied, score: scores[id]!, coins,
      pick: !tied && first === 0 && ids.length === 4 ? rng.shuffle(ITEM_IDS).slice(0, 2) : null,
    };
  });
}

/**
 * Một trận đấu trọn vẹn, không phụ thuộc mạng hay đồ họa.
 * Máy chủ Colyseus và chế độ chơi với bot trong trình duyệt cùng chạy lớp này.
 */
export class Match {
  rng: Rng; phase: Phase = 'mgIntro'; t = 0; dur = 0; round = 1; rev = 0; step = 0;
  players: PlayerState[]; rounds: number;
  mg: Minigame | null = null; mgKind: MgKind | null = null; mgIds: Pid[] = [];
  rank: RankRow[] | null = null; script: Step[] | null = null; final: FinalView | null = null;
  mc: { text: string; mood: Mood } | null = null; ready = new Set<Pid>();
  /** Bàn cờ. Thứ tự lượt có sau khi đổ xúc xắc giành lượt */
  trip: Trip; order: Pid[] = []; rolls: Record<Pid, number[]> = {}; used: ItemId | null = null; private at = 0;
  /** Diễn xong đoạn này thì về lại lượt để đổ xúc xắc (vừa dùng đồ) */
  private back = false;
  roles: Roles = {}; private book: RoleBook;
  private deck: MgKind[]; private pool: MgKind[]; private played: MgKind[] = [];
  private seq: Record<Pid, number> = {}; private bots = new Map<Pid, Bot>();
  private mgEvents: MgEvent[] = [];

  constructor(infos: PlayerInfo[], readonly opts: { seed: number; mode?: Mode; rounds?: number; id?: string; kinds?: MgKind[]; night?: boolean; book?: RoleBook }) {
    this.rng = new Rng(opts.seed);
    const n = infos.length, fits = (l: MgKind[]) => l.filter((k) => n >= PLAYERS[k][0] && n <= PLAYERS[k][1]), pool = fits(opts.kinds ?? KINDS); this.pool = pool.length ? pool : fits(KINDS);
    this.book = opts.book ?? newRoleBook(); this.rounds = this.mode === 'quick' ? 0 : opts.rounds ?? 5; const first = this.rounds || matchRounds(n, RULES.deckFirst);
    this.deck = opts.night && n === 4 ? teamNight(first, (this.book.night = this.book.night === undefined ? this.rng.chance(0.5) : !this.book.night), this.rng, this.book.seen) : schedule(first, this.pool, this.rng, this.book.seen);
    this.players = [...infos].sort((a, b) => a.seat - b.seat).map((i) => newPlayer(i.id, i.name, i.seat, !!i.bot));
    for (const p of this.players) if (p.bot) this.bots.set(p.id, new Bot(p.id, new Rng(this.rng.int(1, 2 ** 31 - 1))));
    this.trip = new Trip(this.players, this.rng);
    if (this.mode === 'quick') { this.mc = line(this.rng, 'welcome'); this.go('tour', TIME.tour); this.wake(); } else this.startIntro(this.players.map((p) => p.id));
  }

  get mode(): Mode { return this.opts.mode ?? 'quick'; }
  get id() { return this.opts.id ?? 'local'; }
  get over() { return this.phase === 'end'; }
  player(id: Pid) { return this.players.find((p) => p.id === id); }
  setOnline(id: Pid, on: boolean) { const p = this.player(id); if (p && p.online !== on) { p.online = on; this.mg?.setOnline(id, on); if (!on && this.turn === id && ['turn', 'fork', 'choice'].includes(this.phase)) this.dur = Math.min(this.dur, this.t + TIME.away); this.touch(); } }
  /** Người đang có mặt mà cả phòng phải đợi. */
  private waiting(ids = this.players.map((p) => p.id)) { return this.players.filter((p) => ids.includes(p.id) && p.online); }
  private touch() { this.rev++; }
  private go(phase: Phase, dur: number) { this.phase = phase; this.dur = dur; this.t = 0; this.step++; this.ready.clear(); this.touch(); }
  private wake() { for (const b of this.bots.values()) b.newGame(); }
  /** Người đang tới lượt */
  get turn(): Pid | null { return this.order.length && ['turn', 'resolve', 'fork', 'choice'].includes(this.phase) ? this.order[this.at] ?? null : null; }

  /** Trò của vòng này. Trận bàn cờ không giới hạn vòng: chơi hết sạch trò mới quay lại từ đầu. */
  private kindOf(round: number): MgKind {
    while (this.deck.length < round) {
      const n = this.deck.length % this.pool.length, done = n ? this.deck.slice(-n) : [], rest = this.rng.shuffle(this.pool.filter((k) => !done.includes(k))), last = this.deck[this.deck.length - 1];
      this.deck.push(rest.find((k) => k !== last && (!last || GROUP[k] !== GROUP[last])) ?? rest.find((k) => k !== last) ?? rest[0]!);
    }
    return this.deck[round - 1]!;
  }
  // ---------- chuyển giai đoạn ----------
  private startIntro(ids: Pid[]) {
    this.mgIds = ids; this.rank = null; this.script = null;
    this.mgKind = this.kindOf(this.round); this.played.push(this.mgKind); if (this.rounds !== 1) this.book.seen = [...this.played];
    this.mg = null; this.roles = assignRoles(this.mgKind, ids, this.book, this.rng);
    this.mc = line(this.rng, 'mg');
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
    this.rank = rankRewards(keys, this.mgIds, this.rng).map((r) => ({ ...r, score: scores[r.id]! }));
    for (const r of this.rank) {
      const p = this.player(r.id)!; if (SIDES[this.mgKind!] || this.mode === 'minigame') r.pick = null; // trò chia phe không có thưởng phụ
      if (r.rank === 1) p.mgWins++;
      if (this.mode === 'minigame') p.points += r.coins; else p.coins += r.coins;
    }
    // Trò cuối của chế độ Chỉ Minigame: vào thẳng bục trao giải
    if (this.mode === 'minigame' && this.round >= this.rounds) { this.settle(); return; }
    this.go('reward', this.rank.some((r) => r.pick) ? TIME.rewardPick : TIME.reward);
  }
  private endReward() {
    // Hết giờ mà chưa chọn thì lấy món đầu nếu túi còn chỗ
    for (const r of this.rank ?? []) if (r.pick) { const p = this.player(r.id)!; if (p.items.length < RULES.maxItems) p.items.push(r.pick[0]!); r.pick = null; }
    this.nextRound();
  }
  private nextRound() {
    if (this.round >= (this.rounds || RULES.maxRounds)) { this.settle(); return; }
    this.round++;
    if (this.mode === 'minigame') this.startIntro(this.players.map((p) => p.id)); else this.startLap();
  }

  // ---------- bàn cờ ----------
  private startOrder() { this.mc = line(this.rng, 'order'); this.go('order', TIME.order); this.wake(); }
  private rollOrder(p: PlayerState) {
    if (this.rolls[p.id] || this.order.length) return false; this.rolls[p.id] = [this.rng.int(1, 6)];
    if (this.players.every((k) => this.rolls[k.id])) this.decide(); return true;
  }
  /** Ai cũng đổ rồi: hòa thì những người hòa đổ thêm tới khi phân được trên dưới */
  private decide() {
    const cmp = (a: PlayerState, b: PlayerState) => { const x = this.rolls[a.id]!, y = this.rolls[b.id]!; for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (y[i] ?? 0) - (x[i] ?? 0); return 0; };
    for (;;) { const tie = this.players.filter((a) => this.players.some((b) => a !== b && cmp(a, b) === 0)); if (!tie.length) break; for (const p of tie) this.rolls[p.id]!.push(this.rng.int(1, 6)); }
    this.order = [...this.players].sort(cmp).map((p) => p.id); this.dur = this.t + TIME.orderShow + (Math.max(...this.players.map((p) => this.rolls[p.id]!.length)) - 1) * 0.8; this.touch();
  }
  private startLap() { this.trip.round = this.round; this.mg = null; this.mgKind = null; this.rank = null; this.at = 0; this.startTurn(); }
  private startTurn(again = false) {
    if (!again) this.used = null; this.back = false; this.script = null; const p = this.player(this.order[this.at]!)!;
    this.go('turn', p.online ? TIME.turn : again ? 0.6 : TIME.away); this.wake();
  }
  /** Diễn lại những gì vừa xảy ra, xong mới tới bước kế */
  private playback(back = false) { this.script = this.trip.take(); this.back = back; this.go('resolve', this.script.reduce((s, k) => s + k.dur, 0) + TIME.resolveTail); }
  private endResolve() {
    const id = this.order[this.at]!, t = this.trip;
    if (t.winner) { this.finish(t.winner); return; }
    if (this.back) { this.startTurn(true); return; }
    this.script = null; const on = this.player(id)!.online;
    if (t.fork) { this.go('fork', on ? TIME.fork : TIME.away); this.wake(); } else if (t.pending[id]) { this.go('choice', on ? TIME.choice : TIME.away); this.wake(); } else this.endTurn();
  }
  private endTurn() { this.trip.pending = {}; this.script = null; if (++this.at < this.order.length) this.startTurn(); else this.startIntro(this.players.map((p) => p.id)); }

  // ---------- kết thúc ----------
  /** Trận bàn cờ: chủ của ba cúp thắng, những người còn lại xếp theo cúp, xu, số trò thắng */
  private cmp = (a: PlayerState, b: PlayerState) => (this.mode === 'minigame' ? b.points - a.points || b.mgWins - a.mgWins : b.cups - a.cups || b.coins - a.coins || b.mgWins - a.mgWins);
  private settle() { this.finish([...this.players].sort(this.cmp)[0]!.id); }
  private finish(winner: Pid) {
    const order = [...this.players].sort((a, b) => (a.id === winner ? -1 : b.id === winner ? 1 : this.cmp(a, b)));
    const w = order[0]!, st = this.trip;
    const top = (f: (p: PlayerState) => number, min = 1) => { const m = [...this.players].sort((a, b) => f(b) - f(a))[0]!; return f(m) >= min ? m : null; };
    const titles: Title[] = [];
    const add = (p: PlayerState | null, icon: string, name: string, detail: (p: PlayerState) => string) => { if (p) titles.push({ icon, name, id: p.id, detail: detail(p) }); };
    add(top((p) => p.stats.stolen, 5), 'magnet', 'Đạo chích', (p) => `Lấy của bạn bè ${p.stats.stolen} xu`);
    add(top((p) => p.stats.hits, 2), 'snake', 'Kẻ phá làng', (p) => `Chơi xấu ${p.stats.hits} lần`);
    add(top((p) => p.stats.depHits), 'dep', 'Chúa tể ném dép', (p) => `Ném trúng ${p.stats.depHits} lần`);
    add(top((p) => p.stats.suffered, 2), 'skull', 'Nạn nhân', (p) => `Bị chơi xấu ${p.stats.suffered} lần`);
    add(top((p) => p.stats.lost, 10), 'clown', 'Nghiệp quật', (p) => `Rơi rớt ${p.stats.lost} xu dọc đường`);
    add(top((p) => p.stats.steps, 20), 'car', 'Dân phượt', (p) => `Đi ${p.stats.steps} bước quanh chợ`);
    let nemesis: FinalView['nemesis'] = null;
    for (let i = 0; i < this.players.length; i++) for (let j = i + 1; j < this.players.length; j++) {
      const a = this.players[i]!.id, b = this.players[j]!.id, n = st.harm[a]![b]! + st.harm[b]![a]!;
      if (n >= 2 && n > (nemesis?.n ?? 0)) nemesis = { a, b, n };
    }
    this.final = {
      order: order.map((p) => ({ id: p.id, points: p.points, cups: p.cups, coins: p.coins, mgWins: p.mgWins })),
      titles, harm: st.harm, nemesis, highlights: st.highlights.slice(-6),
    };
    this.mc = line(this.rng, 'end', w.name);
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
    if ((this.phase === 'mgIntro' || this.phase === 'tour') && this.dur - this.t > 0.4) this.maybeSkip();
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
    this.pauseInfo = null; this.rank = null;
    this.nextRound(); this.mc = { text: 'Thiếu người, trò vừa rồi hủy. Chơi tiếp nào.', mood: 'calm' }; this.touch();
  }
  private advance() {
    switch (this.phase) {
      case 'mgIntro': this.startCount(); break;
      case 'count': this.startMg(); break;
      case 'reward': this.endReward(); break;
      case 'tour': this.startOrder(); break;
      case 'order': if (this.order.length) this.startLap(); else for (const p of this.players) this.rollOrder(p); break;
      case 'turn': this.trip.roll(this.player(this.turn!)!); this.playback(); break;
      case 'resolve': this.endResolve(); break;
      case 'fork': this.trip.walk(this.trip.fork!.cells[0]); this.playback(); break;
      case 'choice': this.endTurn(); break;
    }
  }
  /** Mọi người có mặt đã xong thì đi tiếp ngay, không bắt ai chờ. */
  private maybeSkip() {
    const all = (ids: Pid[], ok: (p: PlayerState) => boolean) => { const w = this.waiting(ids); return w.length > 0 && w.every(ok); };
    const every = this.players.map((p) => p.id);
    const done =
      this.phase === 'mgIntro' ? this.t > 1 && all(this.mgIds, (p) => this.ready.has(p.id)) :
      this.phase === 'reward' ? all(every, (p) => this.ready.has(p.id) && !this.rank!.find((r) => r.id === p.id)?.pick) :
      this.phase === 'tour' ? this.t > 2 && all(every, (p) => this.ready.has(p.id)) :
      this.phase === 'choice' ? !this.trip.pending[this.turn!] : false;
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
    const give = (it: ItemId, drop?: unknown) => {
      if (p.items.length < RULES.maxItems) { p.items.push(it); return true; }
      if (!Number.isInteger(drop) || !p.items[drop as number]) return false;
      p.items[drop as number] = it; return true;
    };
    if (this.phase === 'mgIntro' || this.phase === 'tour' || (this.phase === 'reward' && i.t === 'ready')) { if (i.t !== 'ready' || this.ready.has(p.id)) return false; this.ready.add(p.id); return true; }
    if (this.phase === 'reward' && i.t === 'pick') {
      const r = this.rank?.find((k) => k.id === p.id);
      if (!r?.pick?.includes(i.item) || !give(i.item, i.drop)) return false;
      r.pick = null; this.ready.add(p.id); return true;
    }
    if (this.phase === 'order') return i.t === 'roll' && this.rollOrder(p);
    if (this.turn !== p.id) return false; const t = this.trip;
    if (this.phase === 'turn') {
      if (i.t === 'roll') { t.roll(p); this.playback(); return true; }
      if (i.t !== 'use' || this.used || !t.canUse(p, i.item, i.target, i.cell, i.n)) return false;
      this.used = i.item; t.use(p, i.item, i.target, i.cell, i.n); this.playback(true); return true;
    }
    if (this.phase === 'fork') { if (i.t !== 'way' || !t.fork!.cells.includes(i.cell)) return false; t.walk(i.cell); this.playback(); return true; }
    if (this.phase === 'choice') {
      const q = t.pending[p.id];
      if (!q) return false;
      if (q.kind === 'shop' && i.t === 'buy') {
        if (i.item !== null) {
          const o = q.offers.find((k) => k.item === i.item);
          if (!o || p.coins < o.price || !give(o.item, i.drop)) return false;
          p.coins -= o.price;
        }
      } else if (q.kind === 'swap' && i.t === 'swap') { if (i.drop !== null && !give(q.item, i.drop)) return false; } else return false;
      delete t.pending[p.id];
      return true;
    }
    return false;
  }

  // ---------- góc nhìn ----------
  /** Trạng thái gửi cho đúng một người: phần chung + bí mật của riêng họ. */
  view(id: Pid | null): MatchView {
    const me = id ? this.player(id) : undefined, t = this.trip;
    return {
      match: this.id, mode: this.mode, rev: this.rev, step: this.step, phase: this.phase, endsIn: Math.max(0, this.dur - this.t), phaseDur: this.dur,
      round: this.round, rounds: this.rounds,
      players: this.players.map((p) => ({
        id: p.id, name: p.name, seat: p.seat, bot: p.bot, online: p.online, pos: p.pos, dir: p.dir, coins: p.coins, cups: p.cups, slow: p.slow, points: p.points,
        itemCount: p.items.length, mgWins: p.mgWins, ready: this.ready.has(p.id),
      })),
      turn: this.turn, order: this.order, used: this.used, rolls: Object.fromEntries(Object.entries(this.rolls).map(([k, v]) => [k, [...v]])), cup: t.cup, pot: t.pot, bananas: t.bananas.map((b) => ({ ...b })),
      fork: this.phase === 'fork' && t.fork ? { cells: [...t.fork.cells], left: t.fork.left } : null,
      you: me ? { id: me.id, items: [...me.items], pick: this.rank?.find((r) => r.id === me.id)?.pick ?? null, pending: this.phase === 'choice' ? t.pending[me.id] ?? null : null } : null,
      mg: this.mgKind, mgPlayers: this.mgIds, solo: this.roles.solo ?? null, teams: this.roles.teams ?? null,
      pause: this.pauseInfo && { who: this.players.filter((p) => !p.online && this.mgIds.includes(p.id)).map((p) => p.id), left: Math.ceil(this.pauseInfo.resume || PAUSE.budgetMs / 1000 - this.pauseUsed), resume: this.pauseInfo.resume > 0 },
      rank: this.rank?.map((r) => ({ ...r, pick: r.id === id ? r.pick : null })) ?? null,
      script: this.script, final: this.final, mc: this.mc,
    };
  }
  mgView(id: Pid | null): MgView | null { return this.phase === 'mg' || this.phase === 'count' ? this.mg!.view(id) : null; }
  drainMgEvents() { const e = this.mgEvents; this.mgEvents = []; return e; }
}

