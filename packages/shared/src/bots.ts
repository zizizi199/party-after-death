import { BOARD, distance, routes, slide } from './board.ts';
import { ITEMS, RULES } from './constants.ts';
import type { Match } from './match.ts';
import { BrakeGame, cellOf, cellPos, CFG, ChickenGame, FeastGame, feastSeat, FerryGame, PhotoGame, RainGame, OddGame, NoodlesGame, HideGame, TaxiGame, PearlGame, HotpotGame, inPot, PalanquinGame, PortraitGame, KitchenGame, ShuttleGame, SealGame, sealCells, GrandpaGame, FanGame, AuctionGame } from './minigames/index.ts';
import type { PlayerState } from './resolve.ts';
import type { Rng } from './rng.ts';
import type { ClaimId, ItemId, Pid } from './types.ts';

/** Bot tập luyện: chơi vừa phải, thỉnh thoảng hứa lèo. Chỉ dùng thông tin người chơi thật cũng thấy. */
export class Bot {
  private wait = 0; private did = 0; private off = { x: 0, y: 0 };
  private skill: number;
  constructor(readonly id: Pid, private rng: Rng) { this.skill = rng.range(0.55, 0.95); }
  newGame() { this.wait = this.rng.range(0.6, 2.2); this.did = 0; this.cell = -1; }

  think(m: Match, dt: number) {
    const me = m.player(this.id)!;
    this.wait -= dt;
    if (m.phase === 'mg') { this.play(m); return; }
    if (this.wait > 0) return;
    this.wait = this.rng.range(0.6, 1.4);
    if (m.phase === 'mgIntro') m.input(this.id, { t: 'ready' });
    else if (m.phase === 'reward') {
      const r = m.rank?.find((k) => k.id === this.id);
      if (r?.pick) m.input(this.id, { t: 'pick', item: r.pick[0]!, drop: 0 }); else m.input(this.id, { t: 'ready' });
    } else if (m.phase === 'plan') this.plan(m, me);
    else if (m.phase === 'choice') {
      const q = m.pending[this.id];
      if (q?.kind === 'swap') m.input(this.id, { t: 'swap', drop: null });
      if (q?.kind === 'shop') {
        const o = q.offers.filter((k) => k.price <= me.souls - 2)[0];
        m.input(this.id, { t: 'buy', item: o && me.items.length < RULES.maxItems && this.rng.chance(0.75) ? o.item : null });
      }
    }
  }

  private value(m: Match, p: PlayerState, cell: number, ext: boolean): number {
    const t = BOARD[cell]!.type, left = m.rounds - m.round;
    let v = 0;
    if (t === 'bank') v = Math.floor(p.souls / 5) * (left <= 1 ? 7 : 5.5) + 0.5;
    else if (t === 'soul') v = 3; else if (t === 'item') v = 2.5; else if (t === 'shop') v = p.souls >= 4 ? 2 : 0.3; else if (t === 'event') v = 1;
    else if (t === 'burn') v = ext ? 0.5 : p.hp <= 3 ? -7 : -2;
    else if (t === 'toll') v = ext ? 0.5 : -Math.min(4, p.souls);
    else if (t === 'trap') { const tr = m.state.traps.find((k) => k.cell === cell)!; v = !tr.on ? 2 : ext ? 1 : -3 - (p.hp <= 3 ? 5 : 0); }
    if (m.rain.includes(cell)) v += 3;
    return v;
  }

  private plan(m: Match, me: PlayerState) {
    const opts = [...routes(me.pos, me.dice).keys()];
    if (this.did === 0) {
      this.did = 1;
      const best = Math.max(...opts.map((o) => this.value(m, me, o, false))), bank = opts.some((o) => BOARD[o]!.type === 'bank');
      const claim: ClaimId | null = bank && this.rng.chance(0.7) ? 'bank' : best > 2 && this.rng.chance(0.4) ? 'item' : this.rng.chance(0.4) ? 'trust' : this.rng.chance(0.3) ? 'solo' : null;
      if (claim) m.input(this.id, { t: 'claim', claim });
      this.wait = this.rng.range(1.5, 4);
      return;
    }
    if (me.plan.locked) return;
    let move: { kind: 'drive'; to: number } | { kind: 'ride'; on: Pid }, best = -99, to = opts[0]!, ext = false;
    for (const o of opts) for (const e of me.items.includes('ext') ? [false, true] : [false]) { const v = this.value(m, me, o, e) - (e ? 1 : 0) + this.rng.range(0, 0.8); if (v > best) { best = v; to = o; ext = e; } }
    // Có bình cứu hỏa và một lối ra chỗ chết: thỉnh thoảng lừa khách
    const evil = opts.filter((o) => ['burn', 'toll'].includes(BOARD[o]!.type) || m.state.traps.some((t) => t.cell === o && t.on));
    if (me.items.includes('ext') && evil.length && this.rng.chance(0.45)) { to = this.rng.pick(evil); ext = true; best = 9; }
    move = { kind: 'drive', to };
    const canRide = m.event === 'taxi' || (m.event !== 'noride' && me.tickets > 0);
    if (canRide && best < 9) {
      let rb = best + (m.event === 'taxi' ? 0 : 0.8), on: Pid | null = null;
      for (const p of m.players) if (p !== me) {
        const os = [...routes(p.pos, p.dice).keys()].map((o) => this.value(m, me, o, false)), c = m.claims[p.id];
        // Đoán tài xế sẽ chọn gì: phần lớn chọn tốt cho mình, lời hứa làm tăng lòng tin
        const v = Math.max(...os) * (c === 'bank' || c === 'item' ? 0.85 : c === 'solo' ? 0.3 : 0.6) + (os.reduce((a, b) => a + b, 0) / os.length) * 0.25 + this.rng.range(-0.6, 0.8);
        if (v > rb) { rb = v; on = p.id; }
      }
      if (on) { move = { kind: 'ride', on }; ext = false; }
    }
    const plan = { t: 'plan' as const, move, item: null as ItemId | null, target: null as Pid | null, cell: null as number | null, locked: true };
    const foes = m.players.filter((p) => p !== me), lead = [...foes].sort((a, b) => b.points * 5 + b.souls - a.points * 5 - a.souls)[0]!, rich = [...foes].sort((a, b) => b.souls - a.souls)[0]!;
    if (ext) plan.item = 'ext';
    else if (me.items.length && this.rng.chance(0.75)) {
      const it = this.rng.pick(me.items);
      if (it === 'magnet') { if (rich.souls >= 2) { plan.item = it; plan.target = rich.id; } }
      else if (it === 'phao') {
        const s = BOARD.map((_, c) => foes.filter((p) => distance(p.pos, c) <= RULES.phaoRange).length), b = Math.max(...s);
        if (b > 0) { plan.item = it; plan.cell = s.indexOf(b); }
      } else if (it === 'banana') {
        const v = foes.find((p) => [...routes(p.pos, p.dice).values()].some((r) => this.value(m, p, slide(r, 2).at(-1)!, false) < 0));
        if (v) { plan.item = it; plan.target = v.id; }
      } else if (ITEMS[it].aim === 'player') { plan.item = it; plan.target = this.rng.chance(0.6) ? lead.id : this.rng.pick(foes).id; }
      else if (it === 'shield') plan.item = it;
    }
    m.input(this.id, plan);
  }

  // ---------- minigame ----------
  private play(m: Match) {
    const g = m.mg!;
    if (g instanceof ChickenGame) this.chicken(g); else if (g instanceof RainGame) this.rain(g); else if (g instanceof PhotoGame) this.photo(g);
    else if (g instanceof FerryGame) this.once(g, () => { const w = g.boats.map(([cap, v]) => v * Math.pow(cap / g.ids.length, 0.9) + 0.25); g.input(this.id, { t: 'choose', v: this.weighted(w) }); });
    else if (g instanceof FeastGame) this.once(g, () => { const mine = feastSeat(g.ids.length, g.ids.indexOf(this.id), g.round), val = [-1, 0, 1].map((s) => CFG.feast.values[g.dishes[(mine - s + 8) % 4]!]! + this.rng.range(0, 3)); g.input(this.id, { t: 'choose', v: val.indexOf(Math.max(...val)) - 1 }); });
    else if (g instanceof OddGame) this.answer(g, 'show', 0.55 + this.skill * 0.4, g.odd, Array.from({ length: g.count }, (_, i) => i));
    else if (g instanceof NoodlesGame) this.answer(g, 'pick', 0.35 + this.skill * 0.5, g.answer, g.cards);
    else if (g instanceof HideGame) this.hide(g); else if (g instanceof TaxiGame) this.taxi(g);
    else if (g instanceof PearlGame) this.pearl(g); else if (g instanceof HotpotGame) this.hotpot(g); else if (g instanceof GrandpaGame) this.grandpa(g); else if (g instanceof FanGame) this.fan(g); else if (g instanceof AuctionGame) this.auction(g);
    else if (g instanceof PalanquinGame) this.palanquin(g); else if (g instanceof PortraitGame) this.portrait(g); else if (g instanceof KitchenGame) this.kitchen(g); else if (g instanceof ShuttleGame) this.shuttle(g); else if (g instanceof SealGame) this.seal(g);
    else if (g instanceof BrakeGame) { if (g.stage === 'brief') { this.goal = 5000 - 5 * g.slide - this.rng.range(20, 900) * (1.25 - this.skill) + this.rng.range(0, 110); this.did = 0; } else if (g.stage === 'run' && !this.did && g.phaseMs >= this.goal) { this.did = 1; g.input(this.id, { t: 'brake', v: Math.min(4999, Math.round(g.phaseMs)) }); } }
  }
  /** Trò quan sát: nghĩ một lúc rồi trả lời, đúng với xác suất `p` */
  private answer(g: { stage: string; phaseId: string; input(id: Pid, m: { t: string; v?: number }): void }, stage: string, p: number, right: number, all: number[]) {
    if (g.stage !== stage) return; if (this.key !== g.phaseId) { this.key = g.phaseId; this.wait = this.rng.range(0.7, 2.3); this.did = 0; }
    if (this.wait <= 0 && !this.did) { this.did = 1; g.input(this.id, { t: 'choose', v: this.rng.chance(p) ? right : this.rng.pick(all.filter((i) => i !== right)) }); }
  }
  private hide(g: HideGame) {
    if (this.key !== g.phaseId) { this.key = g.phaseId; this.wait = this.rng.range(0.6, 1.9); this.did = 0; } if (this.wait > 0 || this.did) return; this.did = 1;
    if (g.stage === 'hide' && this.id !== g.king) g.input(this.id, { t: 'choose', v: this.rng.int(0, 5) });
    if (g.stage === 'hunt' && this.id === g.king) { const rest = this.rng.shuffle([0, 1, 2, 3, 4, 5].filter((s) => !g.noisy.includes(s))); g.input(this.id, { t: 'set', l: [...(this.rng.chance(0.9) ? g.noisy : []), ...rest].slice(0, 2) }); }
  }
  private taxi(g: TaxiGame) {
    const c = g.cars.find((k) => k.team.includes(this.id)); if (!c || c.done !== null) return; if (!this.did) this.did = 1 + this.rng.range(150, 235); // tốc độ quen chân của riêng bot này
    const [d, p] = g.assist(c, this.skill > 0.6 || c.stop > 1, this.did);
    g.input(this.id, g.driver(c) === this.id ? { t: 'steer', v: d } : { t: 'pedal', v: p });
  }
  /** Mỗi pha nghĩ một lần sau `a`..`b` giây */
  private think1(id: string, a: number, b: number) { if (this.key !== id) { this.key = id; this.wait = this.rng.range(a, b); this.did = 0; } if (this.wait > 0 || this.did) return false; this.did = 1; return true; }
  private pearl(g: PearlGame) {
    if (!this.think1(g.phaseId, 0.4, 1.5)) return; const i = g.ghosts.indexOf(this.id);
    if (i >= 0) { if (g.stage.startsWith('pass')) { const free = [0, 1, 2].filter((v) => !g.to.includes(v)); g.input(this.id, { t: 'choose', v: this.rng.chance(this.skill) && free.length ? this.rng.pick(free) : this.rng.int(0, 2) }); } return; }
    if (g.stage === 'pass1' && g.scans > 0 && this.rng.chance(0.45)) g.input(this.id, { t: 'scan', v: this.rng.int(0, 2) });
    if (g.stage === 'inspect') { // xác suất ngọc ở từng bụng, tính từ mũi tên và lần soi
      let p = [1, 1, 1]; g.arrows.forEach((a, n) => { const q = [0, 0, 0]; a.forEach((t, k) => { q[t]! += p[k]!; }); p = q; if (n === 0 && g.scanYes !== null) p = p.map((x, k) => ((k === g.scan) === g.scanYes ? x : 0)); });
      const m = Math.max(...p), best = [0, 1, 2].filter((k) => p[k] === m); g.input(this.id, { t: 'choose', v: this.rng.chance(this.skill) ? this.rng.pick(best) : this.rng.int(0, 2) });
    }
  }
  private hotpot(g: HotpotGame) {
    const b = g.bodies.find((k) => k.id === this.id)!, k = g.stick, tick = this.jitter(); if (g.dead[this.id]! > 0) return;
    if (b === k) { const t = g.bodies.filter((o) => o !== k && g.dead[o.id]! <= 0 && g.shield[o.id]! <= 0).sort((p, q) => Math.hypot(p.x - k.x, p.y - k.y) - Math.hypot(q.x - k.x, q.y - k.y))[0]; if (!t || k.cd > 12) { this.go(g, (480 - b.x) / 60, (320 - b.y) / 60); return; } const [px, py] = inPot(t.x + t.vx * 0.3, t.y + t.vy * 0.3), dx = px - b.x, dy = py - b.y; /* đón đầu: đũa sập chậm gần nửa giây */ this.go(g, dx / 30 + this.off.x * 0.2, dy / 30 + this.off.y * 0.2); const [ex, ey] = inPot(t.x + t.vx * 0.45, t.y + t.vy * 0.45); if (Math.hypot(ex - b.x, ey - b.y) < 62 && this.rng.chance(0.2 + this.skill * 0.3)) g.input(this.id, { t: 'act' }); return; }
    const dx = b.x - k.x, dy = b.y - k.y, d = Math.hypot(dx, dy) + 1;
    if (g.held && g.held !== this.id) { this.go(g, -dx / d, -dy / d); if (tick && d < 205 && b.cd2 <= 0 && this.rng.chance(this.skill * 0.11)) g.input(this.id, { t: 'dash' }); return; }
    // người thật không đổi hướng từng khung hình: chỉ tính lại mỗi nhịp phản xạ
    if (tick || Math.hypot(b.x - 480, b.y - 320) > 262) { const cx = (480 - b.x) / 270, cy = (320 - b.y) / 270, near = d < 190 ? 190 / d : 0.15, side = this.skill > 0.75 ? 0.7 : -0.7; this.run = [(dx / d) * near + cx * 0.9 - (dy / d) * side * near + this.off.x, (dy / d) * near + cy * 0.9 + (dx / d) * side * near + this.off.y]; }
    this.go(g, ...this.run);
  }
  private grandpa(g: GrandpaGame) {
    if (this.id === g.king) { if (this.wait > 0) return; this.wait = 0.15; const out = g.kids.filter((i) => g.hand[i] && g.stun[i]! <= 0).length, late = g.n * 0.05 > 40 - g.wakes * 4.2; if (g.eye === 'sleep' && g.cd <= 0 && out >= (late ? 1 : 2) && this.rng.chance(late ? 0.5 : 0.09)) g.input(this.id, { t: 'act' }); return; }
    if (g.eye === 'warn' && !this.goal) this.slow = this.rng.range(0.2, 0.36) + (this.rng.chance(0.55 - this.skill * 0.25) ? 0.28 : 0);
    // giữ tay lấy bánh, thỉnh thoảng nghỉ; nghe hắng giọng thì rụt tay sau một khoảng phản xạ
    if (g.eye === 'sleep') { this.goal = 0; if (this.wait <= 0) { this.did = this.rng.chance(0.93) ? 1 : 0; this.wait = this.rng.range(0.5, 1.4); } } else { this.goal += 0.05; if (this.goal > this.slow) this.did = 0; }
    g.input(this.id, { t: 'hold', v: this.did ? 1 : 0 });
  }
  private fan(g: FanGame) {
    const i = g.crew.indexOf(this.id); if (!this.think1(g.phaseId, 0.2, i < 0 ? 1.1 : 0.5 + i * 0.35)) return;
    if (i < 0) { if (g.stage !== 'aim') return; const n = [0, 1, 2].map((s) => g.pos.filter((p) => p === s).length), weak = n.indexOf(Math.min(...n)), a = this.rng.chance(0.3) ? weak : this.rng.int(0, 2), l = [0, 0, 0]; if (this.rng.chance(0.45)) l[a] = 3; else { l[a] = 2; l[this.rng.pick([0, 1, 2].filter((s) => s !== a))] = 1; } g.input(this.id, { t: 'set', l }); return; }
    if (g.stage !== 'brace' || !this.rng.chance(0.7 + this.skill * 0.3)) return;
    // tính cách đứng tốt nhất cho cả ba, coi như bạn đã chọn sẽ giữ nguyên và bạn chưa chọn sẽ phối hợp
    let best = -1, to = g.pos[i]!; const s = g.strong;
    for (let c = 0; c < 27; c++) { const t = [c % 3, Math.floor(c / 3) % 3, Math.floor(c / 9)]; if (t.some((v, k) => Math.abs(v - g.pos[k]!) > 1 || (g.plan[k] !== null && k !== i && g.plan[k] !== v))) continue; const n = [0, 1, 2].map((k) => t.filter((v) => v === k).length); let v = n[s]! / 3 + 0.12 * n[1]!; for (const o of [0, 1, 2]) if (o !== s) v += (Math.min(2, n[s]!) + Math.min(1, n[o]!)) / 3; if (v > best + 1e-9) { best = v; to = t[i]!; } }
    g.input(this.id, { t: 'choose', v: to });
  }
  private palanquin(g: PalanquinGame) {
    const c = g.cars.find((k) => k.team.includes(this.id))!, i = c.team.indexOf(this.id) as 0 | 1, gate = g.shown; if (gate < 0) { g.input(this.id, { t: 'steer', v: 0 }); return; }
    if (this.key !== `g${gate}`) { this.key = `g${gate}`; this.wait = this.rng.range(0.25, 1.25 - this.skill * 0.6); this.goal = this.rng.chance(0.6 + this.skill * 0.28) ? g.gates[gate]![i] : this.rng.int(0, 4); } if (this.wait > 0) { g.input(this.id, { t: 'steer', v: 0 }); return; }
    // đầu trước đã chốt mà mình đang kéo lệch thì chờ bạn, khỏi lật
    const d = Math.sign(this.goal - c.at[i]), far = Math.abs(c.at[i] + d - c.at[1 - i]!) > 2 && Math.abs(c.at[i] - c.at[1 - i]!) >= 2; g.input(this.id, { t: 'steer', v: far ? 0 : d });
  }
  private portrait(g: PortraitGame) {
    const s = g.squads.find((q) => q.team.includes(this.id))!, w = g.witness(s) === this.id;
    if (g.stage === 'hint') {
      if (this.key !== g.phaseId) { this.key = g.phaseId; this.wait = this.rng.range(0.4, 0.9); this.did = 0; } if (this.wait > 0) return; this.wait = this.rng.range(0.55, 1.1);
      if (w) { const rest = [0, 1, 2, 3].filter((a) => !s.hints.includes(a)); if (s.hints.length < 2 || s.ask >= 0 || (this.rng.chance(0.25) && s.hints.length < 3)) g.input(this.id, { t: 'scan', v: s.ask >= 0 ? s.ask : this.rng.pick(rest) }); return; }
      // xin đặc điểm chia nhóm còn lại nhỏ nhất
      const left = g.rows.filter((r) => s.hints.every((h) => r[h] === g.rows[0]![h])), split = (a: number) => [0, 1, 2].reduce((t, v) => t + left.filter((r) => r[a] === v).length ** 2, 0); if (s.hints.length && left.length > 1 && s.ask < 0 && this.rng.chance(this.skill)) g.input(this.id, { t: 'scan', v: [0, 1, 2, 3].filter((a) => !s.hints.includes(a)).sort((a, b) => split(a) - split(b))[0]! }); return;
    }
    if (g.stage !== 'catch' || w || !this.think1(g.phaseId, 0.5, 1.5)) return; const ok = [0, 1, 2, 3, 4, 5].filter((k) => s.hints.every((h) => g.rows[s.order[k]!]![h] === g.rows[0]![h])); g.input(this.id, { t: 'choose', v: this.rng.chance(0.75 + this.skill * 0.2) ? this.rng.pick(ok) : this.rng.int(0, 5) });
  }
  private kitchen(g: KitchenGame) {
    const c = g.crews.find((k) => k.team.includes(this.id))!; if (g.order < 0 || g.stage !== 'cook' || c.served) return; const id = `${g.round}.${g.order}`; if (this.key !== id) { this.key = id; this.wait = this.rng.range(0.4, 0.8); return; } if (this.wait > 0) return;
    const r = g.recipe, slow = 1.9 - this.skill * 0.7;
    if (g.seller(c) === this.id) { const next = r[c.step]; if (next === undefined || c.queue.includes(next)) return; g.input(this.id, { t: 'choose', v: this.rng.chance(0.72 + this.skill * 0.18) ? next : this.rng.int(0, 3) }); this.wait = this.rng.range(0.4, 0.7) * slow; return; }
    if (c.step === 3) { g.input(this.id, { t: 'dash' }); this.wait = 0.4; return; } if (!c.queue.length) return; const good = c.queue[0] === r[c.step]; if (this.did !== c.queue.length * 10 + c.step) { this.did = c.queue.length * 10 + c.step; this.wait = this.rng.range(0.3, 0.6) * slow; return; } this.did = 0;
    g.input(this.id, { t: good || this.rng.chance(0.12 * (1.3 - this.skill)) ? 'act' : 'brake' }); this.wait = 0.2;
  }
  private shuttle(g: ShuttleGame) {
    const q = g.p.find((k) => k.id === this.id)!, mate = g.p.find((k) => k.team === q.team && k !== q)!, b = g.ball; if (!b) { g.input(this.id, { t: 'steer', v: 0 }); return; } const foe = g.p.filter((k) => k.team !== q.team);
    if (this.key !== `b${b.n}`) { this.key = `b${b.n}`; this.wait = this.rng.range(0.25, 0.85) * (1.5 - this.skill); this.goal = q.lane; this.did = 0; }
    if (this.wait > 0) { g.input(this.id, { t: 'steer', v: 0 }); return; }
    if (!this.did) {
      this.did = 1; const away = (l: number) => Math.min(...foe.map((f) => Math.abs(f.lane - l) + (f.ready > b.at + 20 ? 2 : 0))), best = [0, 1, 2, 3, 4].sort((x, y) => away(y) - away(x)); g.input(this.id, { t: 'choose', v: this.rng.chance(0.35 + this.skill * 0.4) ? best[0]! : this.rng.int(0, 4) });
      if (b.to !== q.team) this.goal = this.rng.pick(q.lane <= mate.lane ? [0, 1, 1] : [3, 3, 4]);
      else if (b.only !== null) this.goal = g.p.filter((k) => k.team === b.to)[b.only] === q ? b.lane : q.lane;
      else { const cost = (k: typeof q) => Math.abs(k.lane - b.lane) + (k.ready > b.at ? 50 : 0) + k.touch * 0.4; const go = cost(q) < cost(mate) || (cost(q) === cost(mate) && q.id < mate.id); this.goal = go ? b.lane : Math.max(0, Math.min(4, 4 - b.lane)); if (go && mate.ready <= b.at) g.input(this.id, { t: 'hold', v: this.rng.chance(0.4) ? 1 : 0 }); }
      if (this.rng.chance(0.3 * (1.4 - this.skill))) this.goal = this.rng.int(0, 4);
    }
    g.input(this.id, { t: 'steer', v: Math.sign(this.goal - q.lane) });
  }
  private seal(g: SealGame) {
    if (g.stage !== 'plan') return; if (this.key !== g.phaseId) { this.key = g.phaseId; this.wait = this.rng.range(0.6, 2.2); this.did = 0; } if (this.wait > 0 || this.did >= 2) return; this.did++; this.wait = this.rng.range(1.2, 2.4);
    const k = g.teams.findIndex((t) => t.includes(this.id)), mate = g.pin[g.teams[k]!.find((i) => i !== this.id)!], me = 'AB'[k]!; let best = -1, to = 12;
    for (let i = 0; i < 25; i++) { const p: [number, number] = [i % 5, Math.floor(i / 5)], cells = mate ? sealCells([p, mate]) : new Set([i]); let v = this.rng.range(0, 2.2); for (const c of cells) v += g.board[c] === me ? 0.1 : g.board[c] === '.' ? 1 : 1.35; if (mate) v -= Math.max(0, cells.size - 6) * 0.5; else v += 2.2 - (Math.abs(p[0] - 2) + Math.abs(p[1] - 2)) * 0.6; if (mate && !cells.size) v -= 9; if (v > best) { best = v; to = i; } }
    if (this.did === 1 || !mate || !sealCells([g.pin[this.id] ?? null, mate]).size) g.input(this.id, { t: 'choose', v: to });
  }
  private auction(g: AuctionGame) {
    if (g.stage !== 'bid' || !this.think1(g.phaseId, 0.8, 4.5)) return; const left = g.values.slice(g.round), v = left[0]!, w = g.wallet[this.id]!, share = (v / left.reduce((a, b) => a + b, 0)) * this.rng.range(0.55, 1.55);
    g.input(this.id, { t: 'choose', v: left.length === 1 ? w : Math.min(w, Math.round(w * share)) });
  }
  private run: [number, number] = [0, 0]; private slow = 0.3; private goal = 0; private key = '';
  private weighted(w: number[]) { let x = this.rng.next() * w.reduce((a, b) => a + b, 0), i = 0; while (i < w.length - 1 && (x -= w[i]!) > 0) i++; return i; }
  /** Suy nghĩ một lúc rồi chọn, đôi khi đổi ý */
  private once(g: { phaseId: string; stage: string }, f: () => void) { if (g.stage !== 'pick') return; if (this.key !== g.phaseId) { this.key = g.phaseId; this.wait = this.rng.range(0.8, 3); this.did = 0; } if (this.wait <= 0 && this.did < 2) { this.did += this.rng.chance(0.75) ? 2 : 1; this.wait = 1; f(); } }
  private go(g: { input(id: Pid, m: { t: string; x: number; y: number }): void }, x: number, y: number) { const l = Math.hypot(x, y) || 1; g.input(this.id, { t: 'mv', x: l > 1 ? x / l : x, y: l > 1 ? y / l : y }); }
  private jitter() { if (this.wait > 0) return false; this.wait = this.rng.range(0.2, 0.5); const e = 1.3 * (1 - this.skill); this.off = { x: this.rng.range(-e, e), y: this.rng.range(-e, e) }; return true; }

  private chicken(g: ChickenGame) {
    const b = g.bodies.find((k) => k.id === this.id); if (!b) return;
    const c = g.c, tick = this.jitter(), dx = c.x - b.x, dy = c.y - b.y, d = Math.hypot(dx, dy) + 1e-3;
    if (c.by === this.id) {
      let ax = (480 - b.x) / 300, ay = (320 - b.y) / 220, near = 999;
      for (const o of g.bodies) if (o !== b) { const ex = b.x - o.x, ey = b.y - o.y, e = Math.hypot(ex, ey) + 1; near = Math.min(near, e); ax += (ex / e) * (190 / e); ay += (ey / e) * (190 / e); }
      this.go(g, ax + this.off.x * 0.5, ay + this.off.y * 0.5); if (tick && near < 80 && c.guard <= 0 && this.rng.chance(0.12)) g.input(this.id, { t: 'act' }); return;
    }
    this.go(g, dx / d + this.off.x * 0.5, dy / d + this.off.y * 0.5);
    if (!tick) return;
    if (d < (c.by ? 84 : 58)) { if (c.guard <= 0 || this.rng.chance(0.25)) g.input(this.id, { t: 'act' }); } else if (d > 110 && d < 300 && this.rng.chance(this.skill * 0.4)) g.input(this.id, { t: 'dash' });
  }
  private rain(g: RainGame) {
    const b = g.bodies.find((k) => k.id === this.id); if (!b || g.dead[this.id]! > 0) { return; }
    const tick = this.jitter(), slow = 1.02 - this.skill * 0.62, bad = new Set([...g.warn.filter((w) => (g.n - w.from) / (w.at - w.from) > slow).map((w) => w.c), ...g.solid.map((s) => s.c)]), here = cellOf(b.x, b.y); if (this.cell < 0) this.cell = here;
    if (tick || bad.has(this.cell)) {
      const free = Array.from({ length: 24 }, (_, c) => c).filter((c) => !bad.has(c)); const cost = (c: number) => { const p = cellPos(c); return Math.hypot(p.x - b.x, p.y - b.y) + (bad.has(here) ? 0 : 60) + Math.hypot(p.x - 480, p.y - 320) * 0.15; };
      if (bad.has(this.cell) || bad.has(here) || this.rng.chance(0.1)) { const o = this.rng.pick(g.bodies); if (!bad.has(here) && o !== b && this.rng.chance(0.6)) this.cell = cellOf(o.x, o.y); else if (!bad.has(here) && this.rng.chance(0.7)) this.cell = this.rng.pick(free); else if (this.rng.chance(this.skill)) this.cell = free.sort((p, q) => cost(p) - cost(q))[this.rng.chance(0.8) ? 0 : 1] ?? here; }
      const foe = g.bodies.find((o) => o !== b && g.dead[o.id]! <= 0 && Math.hypot(o.x - b.x, o.y - b.y) < 96); if (foe && b.cd <= 0 && this.rng.chance(0.6)) g.input(this.id, { t: 'act' });
    }
    const p = cellPos(this.cell), dx = p.x + this.off.x * 24 - b.x, dy = p.y + this.off.y * 24 - b.y, d = Math.hypot(dx, dy); this.go(g, d > 14 ? dx / d : 0, d > 14 ? dy / d : 0);
  }
  private cell = -1;
  private photo(g: PhotoGame) {
    const b = g.bodies.find((k) => k.id === this.id); if (!b || g.stage !== 'pose') { this.did = 0; return; }
    const tick = this.jitter(), card = g.cards[this.id]!, left = (g.stageMs - g.phaseMs) / 1000, o = g.bodies.filter((k) => k !== b).sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0];
    const to = card === 'center' ? [480, 330] : card === 'chicken' ? [600, 380] : card === 'left' ? [300, 330] : card === 'together' && o ? [Math.max(230, Math.min(730, o.x + 60)), Math.max(160, Math.min(480, o.y))] : [430, 420];
    const dx = to[0]! + this.off.x * 190 - b.x, dy = to[1]! + this.off.y * 150 - b.y, d = Math.hypot(dx, dy); this.go(g, d > 16 ? dx / d : 0, d > 16 ? dy / d : 0);
    if (card === 'jump' && left < 0.55 && !this.did) { this.did = 1; if (this.rng.chance(this.skill * 0.85)) g.input(this.id, { t: 'dash' }); }
    if (tick && o && Math.hypot(o.x - b.x, o.y - b.y) < 90 && card !== 'together' && this.rng.chance(left < 1.5 ? 0.75 : 0.2)) g.input(this.id, { t: 'act' });
  }
}
