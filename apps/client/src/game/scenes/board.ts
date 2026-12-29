import { BOARD, exits, ITEMS, type MatchView, pathTo, type Pid, RULES, SEATS, type Step, STEP_TIME, travel } from '@pad/shared';
import { sfx } from '../../audio.ts';
import { icon } from '../../icons.ts';
import { announce, app, live, speak, timeLeft } from '../../store.ts';
import type { Actor } from '../actor.ts';
import type { Look } from '../ground.ts';
import { hex, type Stage } from '../stage.ts';
import { U } from '../units.ts';

const S = 0.8, CAR = U * 0.84, KING: [number, number] = [0, 0.75], TAU = Math.PI * 2;
const SPOT: [number, number][][] = [[[0, 0.12]], [[-0.46, 0.1], [0.46, 0.1]], [[-0.5, -0.15], [0.5, -0.15], [0, 0.5]], [[-0.52, -0.25], [0.52, -0.25], [-0.42, 0.5], [0.46, 0.5]]];
/** Mở trận: cả hội xếp hàng trước bàn Diêm Vương, theo ghế */
const LINE: [number, number][] = [[-1.95, 1.6], [-0.65, 1.95], [0.7, 1.95], [2.0, 1.6]];
/** Chỗ ngồi trên xe: tài xế, rồi khách */
const SIT: [number, number][] = [[-14, -52], [-116, -74]];
/** Nhà cửa, cây, đèn dựng đứng trên bản đồ: hình, chỗ đứng, cỡ */
const DECO: [string, number, number, number][] = [['nha.bank.0', -11.7, -6.8, 1.25], ['nha.bank.0', 14.9, -1.5, 1.25], ['nha.burn.0', -7.9, -9.0, 1.05], ['nha.burn.0', 13.9, 3.2, 1.05], ['nha.burn.0', -9.4, 7.9, 0.95], ['nha.toll.0', 4.4, -9.6, 1.15], ['nha.toll.0', 8.7, 6.8, 1.05], ['nha-tiem.0.0', -4.6, -9.6, 0.95], ['nha-tiem.0.0', 6.4, 0.1, 0.8], ['nha.warp.0', 9.8, -5.7, 1.05], ['nha.warp.0', -3.3, 2.5, 0.95], ['nha-cong.0.0', -14.4, 0.4, 1.05],
  ['nha.cay.0', -10.5, -7.5, 0.95], ['nha.cay.0', -13, -6.2, 0.8], ['nha.cay.0', 15.9, -0.6, 0.85], ['nha.cay.0', -6.2, 2.6, 1.05], ['nha.cay.0', 11.2, 0.05, 0.85], ['nha.cay.0', -14.9, 1.6, 0.8], ['nha.cay.0', 12.8, 3.8, 0.75], ['nha.cay.0', -8, 8.3, 0.7],
  ['nha.den.0', -2.1, 0.5, 0.95], ['nha.den.0', 2.1, 0.5, 0.95], ['nha.den.0', -6.5, -9.3, 0.9], ['nha.den.0', 5.6, -9.4, 0.9], ['nha.den.0', 10.6, -5.1, 0.85], ['nha.den.0', 7.8, 7.2, 0.85], ['nha.den.0', -13.2, 0, 0.9], ['nha.den.0', 13.5, -1.6, 0.85]];
const POSTS = BOARD.flatMap((c) => (c.next[1] === undefined ? [] : [[c, BOARD[c.next[1]]!] as const])).flatMap(([a, b]) => { const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy); return [0.28, 0.5, 0.72].flatMap((t) => [-1, 1].map((s) => [a.x + dx * t - (dy / l) * s * 0.72, a.y + dy * t + (dx / l) * s * 0.72] as const)); });
const FLAMES = [[-15.8, -2.6], [16.2, -4], [16, 4.8], [-15.4, 6.6], [10.4, 9], [-5.6, -1.2], [3.6, -0.6], [2.4, 5.2], [-12.6, -9.4], [0.2, -8.4], [-1.5, 9.8]] as const, WAVES = Array.from({ length: 18 }, (_, i) => [((i * 7.7) % 36) - 18, ((i * 5.3) % 23) - 11.5, (i * 0.37) % 1] as const);
type Opt = { up?: number; sx?: number; sy?: number; rot?: number; a?: number; tint?: [number, number, number]; dz?: number; z?: number; flash?: number };
type StepOf<T extends Step['t']> = Extract<Step, { t: T }>;

/** Bàn cờ Chợ Đêm 3D: lia bản đồ, đổ xúc xắc, chọn đường, diễn lại từng bước của lượt. */
export class BoardScene {
  private cell: Record<Pid, number> = {}; private slot: Record<Pid, [number, number]> = {}; private bounce = Array<number>(BOARD.length).fill(0); private bv = Array<number>(BOARD.length).fill(0);
  private si = -1; private script: Step[] | null = null; private mood: 'calm' | 'laugh' | 'angry' | 'sly' = 'calm'; private talkT = 0; private motor = 0; private late: { t: number; f: () => void }[] = [];
  private car: { who: Pid[]; x: number; y: number; dir: number; from: Record<Pid, [number, number]>; t: number; moving: boolean } | null = null; private popped = 0;
  private fly: { f: string; a: [number, number]; b: [number, number]; t: number; d: number; s: number; h: number; end?: () => void }[] = []; private jumps: { id: Pid; a: [number, number]; to: number; t: number; d: number; why: string }[] = [];
  private bananas: { cell: number; owner: Pid }[] = []; private cup = { cell: -1, up: 0, s: 1, held: '' as Pid | '' }; private pot = 0; private focus: { x: number; y: number; d: number } | null = null; private rolled: Record<Pid, { n: number; t: number }> = {}; private dice: { st: StepOf<'dice'>; t: number } | null = null; private hint = -1; private lined = false;
  constructor(private s: Stage) {}
  reset() { this.cell = {}; this.si = -1; this.script = null; this.car = null; this.rolled = {}; this.jumps = []; this.dice = null; }

  // ---------- đặt hình ----------
  /** Hình dựng đứng tại một điểm trên bản đồ */
  private stand(f: string, x: number, y: number, size: number, o: Opt = {}) { const [X, Y, k, z] = this.s.P(x, y); this.s.batch.push({ z: o.z ?? z + (o.dz ?? 0), f, x: X, y: Y - (o.up ?? 0) * k, s: U * size * k, sx: o.sx, sy: o.sy, rot: o.rot, a: o.a, tint: o.tint, flash: o.flash }); }
  /** Hình nằm bẹp trên mặt đất; tranh gốc đã nén dọc 0,62 nên nắn lại theo góc nhìn */
  private flat(f: string, x: number, y: number, size: number, o: Opt = {}) { const [X, Y, k, z] = this.s.P(x, y); this.s.batch.push({ z: (o.z ?? -60) + z * 0.01, f, x: X, y: Y - (o.up ?? 0) * k, s: U * size * k, sx: o.sx, sy: (o.sy ?? 1) * (Math.sin(this.s.ground.look.pitch) / 0.62), rot: 0, a: o.a, tint: o.tint }); }
  private at(id: Pid): [number, number] { const a = this.s.actors.get(id); return a ? [a.x, a.y] : [0, 0]; }
  private pop(text: string, ic: string, id: Pid, kind: 'good' | 'bad' | 'info', delay = 0, row = 0) { this.s.pop(text, ic, () => { const [x, y] = this.at(id), [X, Y, k] = this.s.P(x, y); return [X, Y - (1.55 + row * 0.55) * k]; }, 0, kind, delay); }
  private kick(c: number, v = 3) { this.bv[c]! += v; }
  private after(t: number, f: () => void) { this.late.push({ t, f }); }
  private act(id: Pid, anim: string, t: number) { const a = this.s.actors.get(id); if (a) { a.play(anim); a.sweat = t; } }
  private talk(text: string, mood: typeof this.mood) { this.mood = mood; this.talkT = 2.6; speak(text, mood); if (mood === 'laugh') sfx.laugh(); else sfx.gavel(); }

  enter(v: MatchView, was: string) {
    const s = this.s, open = v.phase === 'tour' || v.phase === 'order', fresh = v.phase !== 'resolve' || !['turn', 'fork', 'resolve'].includes(was); this.hint = -1; if (this.lined && !open) for (const a of s.actors.values()) { a.hop = 0.01; a.vhop = 8; } this.lined = open;
    if (fresh || !this.script) {
      live.stats = Object.fromEntries(v.players.map((p) => [p.id, [p.pos, p.coins, p.cups, p.itemCount, p.dir]])); for (const p of v.players) this.cell[p.id] = p.pos;
      this.bananas = v.bananas; this.pot = v.pot; this.cup = { cell: v.cup, up: 0, s: 1, held: '' };
    }
    if (v.phase !== 'resolve') { this.script = null; this.si = -1; this.car = null; this.jumps = []; this.dice = null; this.focus = null; this.arrange(['tour', 'order'].includes(v.phase) || !['resolve', 'turn', 'fork', 'choice', 'order'].includes(was)); }
    if (v.phase === 'resolve') { this.script = v.script; this.si = -1; this.popped = 0; app.set({ aim: null }); const f = v.script?.[0]?.s; if (!['turn', 'fork', 'resolve'].includes(was) && f) { live.stats = { ...f }; for (const id in f) this.cell[id] = f[id]![0]; this.arrange(true); } }
    if (v.phase === 'tour' && v.mc) this.talk(v.mc.text, v.mc.mood);
    if (v.phase === 'tour') { s.ground.look = { x: -12.4, y: 0.5, d: 11, pitch: 0.55, yaw: -0.5 }; sfx.call(); }
    if (v.phase === 'turn' && v.turn === s.me && !v.used) announce(`tt${v.step}`, 'xx6', 'Tới lượt bạn!', 'Dùng đồ nếu muốn, rồi đổ xúc xắc');
  }
  private riding(id: Pid) { return !!this.car?.who.includes(id); }
  /** Xếp chỗ cho những người đứng chung ô */
  private arrange(snap = false) {
    if (this.lined) { for (const a of this.s.actors.values()) { this.slot[a.id] = LINE[a.seat]!; if (snap) [a.x, a.y] = LINE[a.seat]!; } return; }
    const by: Record<number, Pid[]> = {}, all = [...this.s.actors.keys()].sort((a, b) => Number(a === this.s.me) - Number(b === this.s.me)); // mình đứng sau cùng nên luôn ở phía trước
    for (const id of all) if (!this.riding(id)) (by[this.cell[id] ?? 0] ??= []).push(id);
    for (const [c, ids] of Object.entries(by)) ids.forEach((id, i) => { const p = SPOT[Math.min(4, ids.length) - 1]![i]!, k = BOARD[+c]!; this.slot[id] = [k.x + p[0], k.y + p[1]]; if (snap) { const a = this.s.actors.get(id)!; [a.x, a.y] = this.slot[id]!; } });
  }

  play(v: MatchView, dt: number) {
    const s = this.s; s.charScale = S; s.showRing = v.phase === 'turn' || v.phase === 'fork' || v.phase === 'order'; this.talkT -= dt; if (this.talkT < 0) this.mood = v.phase === 'turn' ? 'sly' : 'calm';
    for (const l of this.late) l.t -= dt; const due = this.late.filter((l) => l.t <= 0); this.late = this.late.filter((l) => l.t > 0); for (const l of due) l.f();
    if (v.phase === 'resolve' && this.script) this.run(v, dt);
    this.world(v, dt); for (const a of s.actors.values()) this.person(a, v, dt); this.leap(dt);
    this.drive(); this.projectiles(dt); this.cupArt(v); if (this.dice) this.diceArt(dt); if (v.phase === 'order') this.order(v, dt); if (v.phase === 'turn' || v.phase === 'fork') this.choose(v);
    this.camera(v, dt);
  }

  // ---------- cảnh ----------
  private world(v: MatchView, dt: number) {
    const s = this.s, t = s.time;
    for (const [x, y, u] of WAVES) { const p = (t * 0.12 + u) % 1; this.flat('nha-song.0.0', x + p * 1.6, y, 1, { z: -64, a: Math.sin(p * Math.PI) * 0.9 }); }
    BOARD.forEach((c, i) => {
      for (let k = 0; k < 2; k++) { const h = dt / 2; this.bv[i]! += (-this.bounce[i]! * 260 - this.bv[i]! * 15) * h; this.bounce[i]! += this.bv[i]! * h; } const b = Math.max(-0.2, Math.min(0.2, this.bounce[i]!));
      this.flat(`o.${c.type}.0`, c.x, c.y, 1.03, { up: 0.07 - b, sy: 1 - b }); if (c.type === 'warp') this.stand(`fx.flame.${Math.floor(t * 9 + i) % 6}`, c.x + Math.cos(t * 2 + i) * 0.75, c.y + Math.sin(t * 2 + i) * 0.7, 0.42, { up: 0.1 });
    });
    for (const [f, x, y, k] of DECO) this.stand(f, x, y, k, { sy: 1 + Math.sin(t * 1.6 + x * 3) * 0.006, rot: f === 'nha.cay.0' ? Math.sin(t * 0.9 + x) * 0.025 : 0 }); for (const [x, y] of POSTS) this.stand('nha.coc.0', x, y, 0.72);
    for (const [x, y] of FLAMES) this.stand(`fx.flame.${Math.floor(t * 9 + x * 3) % 6}`, x, y, 0.72, { up: 0.15 + Math.sin(t * 1.7 + x) * 0.12 });
    for (const [x, y] of [[-9.4, 7.9], [-7.9, -9], [13.9, 3.2]] as const) for (let j = 0; j < 2; j++) { const u = (t * 0.5 + j * 0.5 + x) % 1, q = u < 0 ? u + 1 : u; this.stand(`fx.dust.${Math.min(4, Math.floor(q * 5))}`, x + 0.36 + Math.sin(q * 4 + j) * 0.15, y - 0.01, 0.5, { up: 1.55 + q * 1.1, a: 0.55 * (1 - q) }); }
    for (const b of this.bananas) { const k = BOARD[b.cell]!, own = s.actors.get(b.owner); this.flat('chon.0.0', k.x, k.y, 1.02, { z: -52, up: 0.07, tint: own ? hex(SEATS[own.seat]!.color) : undefined, a: 0.9 }); this.stand('do.banana.0', k.x, k.y + 0.55, 0.72, { up: 0.3, rot: Math.sin(t * 2 + b.cell) * 0.08 }); }
    { const [X, Y, k, z] = s.P(...KING), f = this.mood === 'laugh' ? 10 : this.mood === 'angry' ? 9 : this.talkT > 0 ? 8 : 2.5; s.batch.push({ z, f: `vua.${this.mood}.${Math.floor(t * f) % 4}`, x: X, y: Y, s: U * 0.95 * k }); }
    BOARD.forEach((c, i) => { if (c.type === 'bank') { const [X, Y, k] = s.P(...([i === 3 ? -11.7 : 14.9, i === 3 ? -6.8 : -1.5] as [number, number])); if (s.H / 10 * k > 22) s.mark(`pot${i}`, `Két ${this.pot} xu`, X, Y - 2.95 * k, 'far'); } });
    void v;
  }
  /** Cúp trên bản đồ: lơ lửng, lật qua lật lại như tấm bìa. `held`: đang bay về tay ai */
  private cupArt(v: MatchView) {
    const s = this.s, c = this.cup; if (c.cell < 0) return; const t = s.time, k = BOARD[c.cell]!; const big = app.get().map || (v.phase === 'tour' && s.ground.look.d > 22) ? 1.8 : 1; let x = k.x, y = k.y - 0.12, up = 0.42 + c.up + Math.sin(t * 2.4) * 0.09; const sx = Math.cos(t * 1.5), w = Math.abs(sx) < 0.18 ? 0.18 * Math.sign(sx || 1) : sx;
    if (c.held) { [x, y] = this.at(c.held); up = 1.75; } else { this.flat('chon.0.0', k.x, k.y, 1.12 + Math.sin(t * 4) * 0.04, { z: -53, up: 0.07, tint: [1, 0.85, 0.3], a: c.up > 1 ? 0.5 : 1 }); this.flat('shadow.0.0', k.x, k.y, 0.9 * Math.max(0.3, 1 - c.up * 0.12), { z: -51, up: 0.07 }); }
    this.stand('cup.0.0', x, y, 0.62 * c.s * big, { up, sx: w, dz: c.held ? 6 : big > 1 ? 4 : 0 }); for (let j = 0; j < 3; j++) { const u = (t * 0.7 + j / 3) % 1; this.stand('fx.star.0', x + Math.sin(j * 2.1 + Math.floor(t * 0.7 + j / 3)) * 0.65, y + 0.02, 0.5 * Math.sin(u * Math.PI), { up: up + 0.2 + u * 0.9, rot: u * 3, dz: c.held ? 6 : 0.1 }); }
    const [X, Y, q] = s.P(x, y); if (!c.held && c.up < 0.1 && (app.get().map || v.phase === 'tour' || (v.phase === 'turn' && v.turn === s.me))) s.mark('cup', app.get().map || v.phase === 'tour' ? `Cúp ở đây: ${RULES.cupPrice} xu` : `${RULES.cupPrice} xu`, X, Y - (up + 1.05 * big) * q, 'price');
  }
  private person(a: Actor, v: MatchView, dt: number) {
    if (this.riding(a.id)) { a.hide = true; return; } a.hide = false; if (this.jumps.some((j) => j.id === a.id)) return; a.rot = 0; a.lift = 0; a.size = 1;
    const p = this.slot[a.id]; if (p) { const q = Math.min(1, dt * 10); a.x += (p[0] - a.x) * q; a.y += (p[1] - a.y) * q; }
    if (a.stunT > 0) { a.stunT -= dt; a.play(a.stunT > 0.7 ? 'hurt' : 'dizzy'); } else if (a.tossT > 0) { a.tossT -= dt; a.play('toss'); } else if (a.sweat > 0) a.sweat -= dt; else a.play('idle');
    if (v.turn === a.id && v.phase !== 'resolve') { const [X, Y, k] = this.s.P(a.x, a.y); if (a.id !== this.s.me) this.s.batch.push({ z: 60, f: 'you.0.0', x: X, y: Y - (1.7 + Math.abs(Math.sin(this.s.time * 4.5)) * 0.18) * k, s: U * 1.5 * k, tint: hex(SEATS[a.seat]!.color) }); }
  }
  /** Mũi tên chỉ chiều đi: mấy ô trước mặt sáng dần */
  private trail(cells: number[], tint: [number, number, number]) {
    const s = this.s; for (let i = 0; i + 1 < cells.length; i++) { const a = BOARD[cells[i]!]!, b = BOARD[cells[i + 1]!]!; for (const u of [0.34, 0.5, 0.66]) this.flat('cham.0.0', a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, 0.85 + 0.35 * Math.max(0, Math.sin(s.time * 7 - (i + u) * 2.2)), { z: -50, up: 0.03, tint }); }
  }

  // ---------- giành lượt ----------
  private order(v: MatchView, dt: number) {
    const s = this.s; for (const p of v.players) {
      const r = v.rolls[p.id] ?? [], q = (this.rolled[p.id] ??= { n: 0, t: 0 }), [x, y] = this.at(p.id), [X, Y, k] = s.P(x, y);
      if (r.length > q.n) { q.t += dt; if (q.t > 0.75) { q.n++; q.t = 0; sfx.gavel(); this.act(p.id, 'win', 0.7); } }
      const spin = r.length > q.n, n = spin ? 1 + (Math.floor(s.time * 18 + p.seat * 3) % 6) : r[q.n - 1] ?? 1 + (Math.floor(s.time * 3 + p.seat) % 6), idle = !r.length;
      s.batch.push({ z: 58, f: `do.xx${n}.0`, x: X, y: Y - (1.95 + (spin ? Math.sin((q.t / 0.75) * Math.PI) * 1.1 : idle ? Math.sin(s.time * 3 + p.seat) * 0.06 : 0)) * k, s: U * 0.78 * k, rot: spin ? q.t * 17 : 0, a: idle ? 0.55 : 1 });
      const at = v.order.indexOf(p.id); if (at >= 0 && Object.values(this.rolled).every((z, i) => z.n >= (v.rolls[v.players[i]?.id ?? '']?.length ?? 0))) s.mark(`od${p.id}`, `Đi thứ ${at + 1}`, X, Y - 2.75 * k, at ? 'far' : 'far yes');
    }
  }
  // ---------- lượt của mình ----------
  private choose(v: MatchView) {
    const s = this.s, me = v.players.find((p) => p.id === v.turn); if (!me) return; const mine = v.turn === s.me, aim = mine ? app.get().aim : null, pulse = 1 + Math.sin(s.time * 6) * 0.04, tint = hex(SEATS[me.seat]!.color);
    if (v.fork) {
      for (const c of v.fork.cells) { const k = BOARD[c]!, on = this.hint === c; this.trail([me.pos, c], tint); this.flat('chon.0.0', k.x, k.y, 1.1 * pulse, { z: -52, up: 0.07, tint: on ? [1, 0.82, 0.25] : [0.55, 1, 0.82] }); this.stand('you.0.0', k.x, k.y, 1.7, { z: 60, up: 1.05 + Math.abs(Math.sin(s.time * 4.5 + c)) * 0.2, tint: [0.55, 1, 0.82] }); if (mine) { const [X, Y, q] = s.P(k.x, k.y), d = 1 + travel(c, v.cup, me.dir); s.mark(`way${c}`, `Tới cúp ${d} bước`, X, Y - 1.75 * q, d <= v.fork.left ? 'far yes' : 'far'); } }
      return;
    }
    const ahead = [me.pos]; for (let i = 0; i < 4; i++) ahead.push(exits(ahead[ahead.length - 1]!, me.dir)[0]!); this.trail(ahead, tint);
    if (!aim) return; const def = ITEMS[aim];
    if (def.aim === 'other' || def.aim === 'any') for (const p of v.players) if (p.id !== s.me || def.aim === 'any') { const [x, y] = this.at(p.id), [X, Y, k] = s.P(x, y); s.batch.push({ z: 61, f: 'you.0.0', x: X, y: Y - (1.55 + Math.abs(Math.sin(s.time * 6)) * 0.2) * k, s: U * 1.8 * k, tint: [1, 0.4, 0.35] }); }
    if (def.aim === 'cell') BOARD.forEach((k, i) => { if (i !== v.cup && k.type !== 'start' && !v.bananas.some((b) => b.cell === i)) this.flat('chon.0.0', k.x, k.y, pulse, { z: -52, up: 0.07, tint: [1, 0.45, 0.4], a: 0.85 }); });
  }
  /** Chạm vào bàn cờ, toạ độ của lớp sprite */
  tap(X: number, Y: number) {
    const v = app.get().view, ss = app.get().session, s = this.s; if (!v || !ss || v.turn !== s.me) return; const aim = app.get().aim, near = <T,>(l: T[], f: (t: T) => readonly [number, number, number], r: number) => { let b: T | null = null, d = r; for (const t of l) { const [p, q, k] = f(t), e = Math.hypot(p - X, q - Y) / k; if (e < d) { d = e; b = t; } } return b; };
    const cell = (l: number[]) => near(l, (c) => { const [p, q, k] = s.P(BOARD[c]!.x, BOARD[c]!.y); return [p, q, k]; }, 1.15);
    if (v.fork) { const c = cell(v.fork.cells); if (c !== null) { sfx.click(); ss.send({ t: 'way', cell: c }); } return; }
    if (!aim || v.phase !== 'turn') return; const def = ITEMS[aim];
    if (def.aim === 'cell') { const c = cell(BOARD.map((_, i) => i)); if (c !== null) { ss.send({ t: 'use', item: aim, cell: c }); app.set({ aim: null }); sfx.click(); } }
    else { const t = near(v.players.filter((p) => p.id !== s.me || def.aim === 'any').map((p) => p.id), (id) => { const [x, y] = this.at(id), [p, q, k] = s.P(x, y); return [p, q - 0.7 * k, k]; }, 0.85); if (t) { ss.send({ t: 'use', item: aim, target: t }); app.set({ aim: null }); sfx.click(); } }
  }
  /** Rê chuột vào nút chọn đường thì ô tương ứng sáng lên */
  look(c: number) { this.hint = c; }

  // ---------- diễn lại kịch bản ----------
  private run(v: MatchView, dt: number) {
    const el = v.phaseDur - timeLeft(), sc = this.script!; let acc = 0, i = 0; while (i < sc.length && el >= acc + sc[i]!.dur) { acc += sc[i]!.dur; i++; }
    while (this.si < Math.min(i, sc.length - 1)) { const old = sc[this.si]; if (old) this.finish(old); this.si++; const st = sc[this.si]!; if (this.si >= i) this.begin(st, v); else this.skip(st); }
    if (i >= sc.length) { if (this.si >= 0) this.finish(sc[sc.length - 1]!); return; }
    const st = sc[this.si], t = el - acc; if (this.si !== i || !st) return;
    if (st.t === 'move') this.moving(st, t, dt); if (st.t === 'cupnew') { const u = Math.max(0, t - 0.9); if (u > 0 && this.cup.cell !== st.cell) { this.cup = { cell: st.cell, up: 7, s: 1, held: '' }; sfx.fall(); } if (u > 0) { const was = this.cup.up; this.cup.up = Math.max(0, 7 - u * u * 16); if (was > 0 && this.cup.up === 0) { const k = BOARD[st.cell]!; this.kick(st.cell, 9); slam(this.s, k.x, k.y); sfx.gavel(); this.s.shake = 0.25; } } }
  }
  private finish(st: Step) { live.stats = { ...live.stats, ...st.s }; for (const id in st.s) if (!this.riding(id) && !this.jumps.some((j) => j.id === id)) this.cell[id] = st.s[id]![0]; this.arrange(); if (st.t === 'cup') { this.cup.held = ''; this.cup.cell = -1; } if (st.t === 'dice') this.dice = null; }
  /** Quay lại trang giữa chừng: bỏ qua hoạt cảnh đã trôi qua, chỉ cập nhật kết quả */
  private skip(st: Step) { if (st.t === 'cupnew') this.cup = { cell: st.cell, up: 0, s: 1, held: '' }; if (st.t === 'trip') this.bananas = this.bananas.filter((b) => b.cell !== st.cell); if (st.t === 'item' && st.item === 'banana' && st.cell !== null) this.bananas = [...this.bananas, { cell: st.cell, owner: st.by }]; this.car = null; this.finish(st); }
  private stat(st: Step, d = 0) { this.after(d, () => { live.stats = { ...live.stats, ...st.s }; }); }
  private fx(st: StepOf<'item' | 'land'>, delay = 0) {
    const n: Record<Pid, number> = {}; for (const f of st.fx) { const go = (text: string, ic: string, k: 'good' | 'bad' | 'info') => { const j = n[f.id] = (n[f.id] ?? 0) + 1; this.pop(text, ic, f.id, k, delay + (j - 1) * 0.16, j - 1); }, c = f.coins ?? 0;
      if (f.blocked) go('Chặn!', icon('shield'), 'info'); if (c) go(c > 0 ? `+${c}` : `−${-c}`, icon('xu'), c > 0 ? 'good' : 'bad'); if (f.got) go(`+${ITEMS[f.got].name}`, icon(f.got), 'good'); if (f.lost) go(`Mất ${ITEMS[f.lost].name}`, icon(f.lost), 'bad'); if (f.note) go(f.note, '', 'info'); }
  }
  private throw(f: string, a: [number, number], b: [number, number], d: number, end?: () => void, h = 1.6, s = 1) { this.fly.push({ f, a, b, t: 0, d, s, h, end }); }
  private hurt(id: Pid, t = 0.95) { const q = this.s.actors.get(id); if (!q) return; q.stunT = t; q.flash = 1; q.kick(9); const [x, y] = this.at(id); this.s.fx.hit(x, y, 0.7); this.s.shake = Math.max(this.s.shake, 0.2); sfx.bump(false); }
  private near(a: [number, number], b: [number, number]) { const d = Math.hypot(a[0] - b[0], a[1] - b[1]); return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.max(13, d * 1.6 + 8) }; }

  private begin(st: Step, v: MatchView) {
    const s = this.s, name = (id: Pid) => v.players.find((p) => p.id === id)?.name ?? '';
    switch (st.t) {
      case 'dice': { const [x, y] = this.at(st.by); this.focus = { x, y, d: 14.5 }; this.dice = { st, t: 0 }; this.act(st.by, 'toss', 0.35); sfx.dice(); break; }
      case 'item': {
        const by = this.at(st.by), a = s.actors.get(st.by); this.focus = { x: by[0], y: by[1], d: 14 }; const it = st.item, self = !st.target && st.cell === null;
        announce(`it${v.step}`, it, `${name(st.by)} dùng ${ITEMS[it].name}`, st.target && st.target !== st.by ? `Nhắm vào ${name(st.target)}` : ITEMS[it].desc);
        if (self || st.target === st.by) { if (a) { a.play('win'); a.sweat = 0.9; a.kick(6); } sfx.shield(); this.throw(`do.${it}.0`, by, [by[0], by[1] - 0.01], 0.75, () => { if (it === 'reverse') this.act(st.by, 'dizzy', 0.6); this.fx(st); this.stat(st); }, 2.2, 1.3); break; }
        if (a) { a.tossT = 0.35; a.kick(6); } sfx.toss(); const to: [number, number] = st.target ? this.at(st.target) : [BOARD[st.cell!]!.x, BOARD[st.cell!]!.y]; if (a) a.dir = to[0] >= by[0] ? 1 : -1; this.focus = this.near(by, to);
        this.throw(`do.${it}.0`, by, to, 0.55, () => {
          const f = st.fx[0], id = st.target; if (it === 'banana') { this.bananas = [...this.bananas, { cell: st.cell!, owner: st.by }]; this.kick(st.cell!, 6); sfx.poof(); return; }
          if (!id) return; if (f?.blocked) { sfx.shield(); s.actors.get(id)?.kick(5); this.throw('do.shield.0', to, [to[0], to[1] - 0.01], 0.8, undefined, 1.4, 1.4); }
          else if (it === 'magnet') { for (let i = 0; i < Math.min(6, -(f?.coins ?? 0)); i++) this.after(i * 0.07, () => this.throw('do.xu.0', this.at(id), by, 0.42, undefined, 1.2, 0.6)); this.act(id, 'cry', 1.2); sfx.coin(); } else if (it === 'pick') { const l = f?.lost; if (l) this.throw(`do.${l}.0`, to, by, 0.5, undefined, 1.6); this.act(id, 'cry', 1.2); sfx.coin(); }
          else if (it === 'dep') this.hurt(id, 0.7); else if (it === 'reverse' || it === 'minus') this.hurt(id, 0.8); else { this.act(id, 'scare', 1); s.actors.get(id)?.kick(8); }
          this.fx(st); this.stat(st);
        }); break;
      }
      case 'move': {
        this.focus = null; this.popped = 0; const p0 = BOARD[st.path[0]!]!; for (const id of st.who) this.cell[id] = st.path[0]!;
        if (st.back) { const a = s.actors.get(st.who[0]!); if (a) { a.stunT = 9; } break; }
        if (!this.car) { this.car = { who: st.who, x: p0.x, y: p0.y, dir: 1, from: Object.fromEntries(st.who.map((id) => [id, this.at(id)])), t: 0, moving: true }; s.fx.dust(p0.x, p0.y, 1.1); sfx.engine(1.4); } else this.car.moving = true; break;
      }
      case 'jump': {
        if (st.why === 'mix') this.focus = { x: 0, y: 0, d: 0 }; else { const ids = Object.keys(st.to), a = this.at(ids[0]!), b = BOARD[st.to[ids[0]!]!]!; this.focus = this.near(a, [b.x, b.y]); } sfx.fall();
        for (const [id, to] of Object.entries(st.to)) { this.jumps.push({ id, a: this.at(id), to, t: 0, d: st.why === 'mix' ? 1.5 : 1.15, why: st.why }); } break;
      }
      case 'trip': {
        const k = BOARD[st.cell]!; this.focus = { x: k.x, y: k.y, d: 11.5 }; this.park(st.id); this.bananas = this.bananas.filter((b) => b.cell !== st.cell); const a = s.actors.get(st.id); if (a) { a.hop = 1.2; a.vhop = 5; } sfx.fall(); this.hurt(st.id, 1.7); this.throw('do.banana.0', [k.x, k.y], [k.x + 1.6, k.y - 1], 0.7, undefined, 2);
        this.after(0.45, () => { if (st.coins) { this.pop(`−${st.coins}`, icon('xu'), st.id, 'bad'); this.pop(`+${st.coins}`, icon('xu'), st.owner, 'good', 0.4); for (let i = 0; i < st.coins; i++) this.after(i * 0.08, () => this.throw('do.xu.0', [k.x, k.y], this.at(st.owner), 0.6, undefined, 2.2, 0.6)); } this.stat(st, 0.5); }); break;
      }
      case 'cup': {
        const k = BOARD[st.cell]!; this.park(st.id); this.focus = { x: k.x, y: k.y - 0.9, d: 10.5 }; sfx.coin(); for (let i = 0; i < 6; i++) this.after(i * 0.07, () => this.throw('do.xu.0', this.at(st.id), [k.x, k.y - 0.3], 0.35, undefined, 1.2, 0.6)); this.pop(`−${RULES.cupPrice}`, icon('xu'), st.id, 'bad');
        this.after(0.6, () => { this.cup.held = st.id; sfx.win2(); this.act(st.id, 'win', 2.2); s.actors.get(st.id)?.kick(8); const [x, y] = this.at(st.id); s.fx.coins(x, y, 14); s.freeze = 0.12; for (const q of s.actors.values()) if (q.id !== st.id) { q.play('cry'); q.sweat = 1.6; } announce(`cu${v.step}`, 'cup', `${name(st.id)} có cúp!`, st.n >= RULES.cupsToWin ? 'Đủ ba cúp, được sống lại!' : `${st.n}/${RULES.cupsToWin} cúp`); this.stat(st); }); break;
      }
      case 'cupno': { const k = BOARD[st.cell]!; this.park(st.id); this.focus = { x: k.x, y: k.y, d: 10.5 }; this.act(st.id, 'cry', 1.5); sfx.sad(); this.pop(`Thiếu ${st.need} xu`, icon('xu'), st.id, 'bad'); break; }
      case 'cupnew': { const k = BOARD[st.cell]!; this.focus = { x: k.x, y: k.y, d: 15 }; this.after(1.7, () => announce(`cn${v.step}`, 'cup', 'Cúp mới mọc ở đây!', `Mang ${RULES.cupPrice} xu tới mua`)); break; }
      case 'land': {
        const k = BOARD[st.cell]!; this.focus = { x: k.x, y: k.y, d: 11.5 }; this.park(st.id); this.kick(st.cell, 4); sfx.poof(); s.fx.dust(k.x, k.y, 1);
        this.after(0.32, () => {
          const mine = st.fx.find((f) => f.id === st.id), c = mine?.coins ?? 0, bad = c < 0 || !!mine?.lost;
          if (st.type === 'burn') { sfx.burn(); s.shake = 0.25; const a = s.actors.get(st.id); if (a) a.burnt = 2; for (let i = 0; i < 7; i++) s.fx.add('fx.fire', 6, k.x + (i - 3) * 0.32, k.y + (i % 2 ? 0.3 : -0.15), { fps: 12, s: 0.8 + (i % 3) * 0.2, z: i % 2 ? 1 : -0.4, life: 0.95, loop: true }); }
          else if (st.type === 'bank' && c > 0) { sfx.win2(); s.fx.coins(k.x, k.y, Math.min(24, 6 + c)); } else if (bad) sfx.sad(); else if (st.type !== 'shop' && st.type !== 'warp') sfx.coin();
          if (st.turned) for (const id of st.turned) { this.act(id, 'dizzy', 0.9); s.actors.get(id)?.kick(8); this.pop('Quay đầu!', '', id, 'info', 0.1); }
          if (bad) this.act(st.id, 'cry', 1.2); else if (c > 0 || mine?.got) this.act(st.id, 'win', 1);
          if (st.type === 'bank') this.pot = 0; if (st.text && st.type === 'event') announce(`ev${v.step}`, 'o-event', st.text.split(':')[0]!, st.text.split(': ')[1] ?? ''); this.fx(st); this.stat(st);
        }); break;
      }
      case 'say': this.focus = st.mood === 'laugh' ? { x: KING[0], y: KING[1], d: 12 } : this.focus; this.talk(st.text, st.mood); break;
    }
  }
  /** Xuống xe giữa đường (mua cúp, trượt vỏ chuối); đi tiếp thì lên xe lại */
  private park(id: Pid) { const c = this.car; this.car = null; if (!c) return; for (const k of c.who) { const a = this.s.actors.get(k); if (a) { [a.x, a.y] = [c.x, c.y]; if (k === id) a.hop = 0.8; } } this.arrange(); }

  /** Xe chạy theo đường; bị dép ném thì trượt lùi */
  private moving(st: StepOf<'move'>, t: number, dt: number) {
    const s = this.s, n = st.path.length - 1, T = st.back ? 0.2 : STEP_TIME, u = Math.max(0, Math.min(n, (t - (st.back ? 0.1 : 0.12)) / T)), i = Math.min(n - 1, Math.floor(u)), f = u - i, a = BOARD[st.path[i]!]!, b = BOARD[st.path[i + 1]!]!, x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f, cell = st.path[Math.round(u)]!;
    for (const id of st.who) if (this.cell[id] !== cell) { this.cell[id] = cell; if (id === st.who[0] && u > 0) { this.kick(cell, 2.6); if (!st.back) sfx.step(); } }
    if (st.back) { const q = s.actors.get(st.who[0]!); if (q) { q.x = x; q.y = y; this.slot[q.id] = [x, y]; q.rot = Math.sin(t * 24) * 0.25; if (Math.random() < dt * 14) s.fx.dust(x, y, 0.6); if (u >= n) { q.stunT = Math.min(q.stunT, 0.7); q.rot = 0; } } this.focus = { x, y, d: 13 }; return; }
    const c = this.car; if (!c) return; c.x = x; c.y = y; c.t += dt; c.moving = u < n; const da = s.P(a.x, a.y)[0], db = s.P(b.x, b.y)[0]; if (Math.abs(db - da) > 0.2) c.dir = db > da ? 1 : -1;
    this.motor -= dt; if (this.motor < 0 && c.moving) { this.motor = 0.1; sfx.engine(); } if (c.moving && Math.random() < dt * 11) s.fx.dust(x - c.dir * 1.0, y, 0.45, -c.dir);
    while (this.popped < st.pops.length && u >= st.pops[this.popped]!.i - 0.2) { const p = st.pops[this.popped++]!, id = st.who[0]!, o = live.stats[id]; this.pop(p.coins > 0 ? `+${p.coins}` : `−${-p.coins}`, icon('xu'), id, p.coins > 0 ? 'good' : 'bad'); if (p.coins < 0) this.pot -= p.coins; sfx.coin(); if (o) live.stats = { ...live.stats, [id]: [o[0], Math.max(0, o[1] + p.coins), o[2], o[3], o[4]] }; }
    const left = st.left + Math.ceil(n - u), [X, Y, k] = s.P(x, y); if (left > 0) s.mark('left', String(left), X, Y - (st.who.length > 1 ? 2.9 : 2.1) * k, 'price big');
  }
  private drive() {
    const s = this.s, c = this.car; if (!c) return; const early = Math.min(1, c.t / 0.3), seat = s.actors.get(c.who[0]!)?.seat ?? 0, ch = SEATS[seat]!.id, j = c.moving ? Math.abs(Math.sin(s.time * 19 + seat)) * 0.05 : 0, [X, Y0, k, z0] = s.P(c.x, c.y), R = CAR * k, Y = Y0 - (0.02 + j) * k, z = z0 + 0.3, sway = c.moving ? 1 : 0.3;
    this.flat('shadow.0.0', c.x, c.y, 2.1, { z: -49 }); s.batch.push({ z, f: `xe.${ch}sau.0`, x: X, y: Y, s: R, sx: c.dir });
    [...c.who].map((id, i) => [id, i] as const).reverse().forEach(([id, i]) => {
      const a = s.actors.get(id); if (!a) return; const p = SIT[i]!, h = i ? Math.sin(s.time * 7) * 7 * sway : 0, tx = X + (p[0] + h) * R * c.dir, ty = Y + p[1] * R - Math.abs(Math.sin(s.time * 13 + i)) * 0.05 * sway * i * k, [fx, fy] = s.P(...(c.from[id] ?? [c.x, c.y])), x = fx + (tx - fx) * early, yy = fy + (ty - fy) * early - Math.sin(early * Math.PI) * (i ? 1.4 : 0.5) * k;
      a.x = c.x; a.y = c.y; a.play(early < 1 ? 'run' : i ? 'scare' : 'drive'); s.batch.push({ z: early < 1 ? z + 5 : z + (i ? 0.001 : 0.009), f: a.frame(), x, y: yy, s: R * 0.92, sx: c.dir * (1 - a.sq * 0.7), sy: 1 + a.sq, rot: h * 0.006 * c.dir });
    });
    s.batch.push({ z: z + 0.012, f: `xe.${ch}.${c.moving ? Math.floor(s.time * 18) % 3 : 0}`, x: X, y: Y + j * 0.4 * k, s: R, sx: c.dir }); if (c.moving) s.batch.push({ z: z - 0.1, f: `fx.speed.${Math.floor(s.time * 14) % 3}`, x: X - c.dir * 1.35 * k, y: Y - 0.35 * k, s: R * 0.9, sx: c.dir });
  }
  /** Bay sang ô khác: hoán đổi, xáo chỗ, chui Cửa Âm */
  private leap(dt: number) {
    const s = this.s; for (const j of this.jumps) {
      j.t += dt; const a = s.actors.get(j.id), u = Math.min(1, j.t / j.d), b = BOARD[j.to]!; if (!a) continue;
      if (j.why === 'warp') { const g = u < 0.45 ? 1 - u / 0.45 : u < 0.55 ? 0 : (u - 0.55) / 0.45; if (u < 0.5) { a.size = Math.max(0.02, g); a.rot = u * 16; } else { [a.x, a.y] = [b.x, b.y]; a.size = Math.max(0.02, g); a.rot = (1 - u) * 16; } a.play('dizzy'); }
      else { const e = u * u * (3 - 2 * u); a.x = j.a[0] + (b.x - j.a[0]) * e; a.y = j.a[1] + (b.y - j.a[1]) * e; a.lift = Math.sin(u * Math.PI) * (j.why === 'mix' ? 4.5 : 3.4); a.rot = Math.sin(u * Math.PI) * 0.5; a.play('scare'); }
      if (u >= 1) { a.rot = a.lift = 0; a.size = 1; this.cell[j.id] = j.to; a.kick(-9); s.fx.dust(b.x, b.y, 0.9); this.kick(j.to, 5); sfx.land(); }
    }
    if (this.jumps.some((j) => j.t >= j.d)) { this.jumps = this.jumps.filter((j) => j.t < j.d); this.arrange(); }
  }
  /** Hai viên xúc xắc tung lên trên đầu rồi dừng ở số của máy chủ */
  private diceArt(dt: number) {
    const d = this.dice!, s = this.s, { st } = d; d.t += dt; const [x, y] = this.at(st.by), [X, Y, k] = s.P(x, y), R = 0.8, roll = d.t < R && !st.gian, u = Math.min(1, d.t / R), up = 2.15 + (roll ? Math.sin(u * Math.PI) * 1.3 : 0), q = roll ? 1 : 1 + Math.max(0, 0.3 - (d.t - R)) * 0.7;
    if (d.t - dt < R && d.t >= R) { sfx.gavel(); s.shake = 0.12; }
    st.dice.forEach((n, i) => { if (!n) return; s.batch.push({ z: 58, f: `do.xx${roll ? 1 + (Math.floor(s.time * 20 + i * 3) % 6) : n}.0`, x: X + (st.dice[1] ? (i ? 0.52 : -0.52) : 0) * k * q, y: Y - (up + (i && roll ? 0.25 : 0)) * k, s: U * 0.95 * k * q, rot: roll ? d.t * (i ? -15 : 13) : i ? 0.06 : -0.06 }); });
    if (!roll) s.mark('sum', `${st.plus ? `+${st.plus} ` : ''}${st.minus ? `−${st.minus} ` : ''}${st.plus || st.minus ? '= ' : ''}${st.total} bước`, X, Y - 3.35 * k, 'shout');
  }
  private projectiles(dt: number) {
    const s = this.s, end: (() => void)[] = []; for (const p of this.fly) { p.t += dt; const u = Math.min(1, p.t / p.d), [X, Y, k] = s.P(p.a[0] + (p.b[0] - p.a[0]) * u, p.a[1] + (p.b[1] - p.a[1]) * u); s.batch.push({ z: 57, f: p.f, x: X, y: Y - (0.7 + Math.sin(u * Math.PI) * p.h) * k, s: U * p.s * k, rot: Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]) < 0.1 ? Math.sin(u * TAU) * 0.3 : p.t * 14 }); if (u >= 1 && p.end) end.push(p.end); }
    this.fly = this.fly.filter((p) => p.t < p.d); for (const f of end) f();
  }

  // ---------- máy quay ----------
  private camera(v: MatchView, dt: number) {
    const s = this.s, asp = s.aspect, g = s.ground, el = v.phaseDur - timeLeft(), tall = asp < 1, all = { x: 0, y: -0.6, pitch: 1.02, yaw: 0, d: g.fit(tall ? 31 : 34, 20, asp, 1.02) };
    const near = (x: number, y: number, d: number, pitch = 0.8): Look => { const w = tall ? 8.2 : 11; return { x, y, pitch, yaw: -x * 0.016, d: Math.max(d, g.fit(w, 0, asp, pitch) * (d / 13)) }; };
    let to: Look, sp = 3.4;
    if (v.phase === 'tour') {
      const fly = v.phaseDur - 3.2, u = Math.min(1, el / fly), p = u * u * (3 - 2 * u) * 31.5, i = Math.floor(p), f = p - i, a = BOARD[i % 32]!, b = BOARD[(i + 1) % 32]!; // lượn sát mặt đường quanh cả vòng rồi nâng lên thấy trọn bản đồ
      if (el < fly) { to = near((a.x + (b.x - a.x) * f) * 0.86, (a.y + (b.y - a.y) * f) * 0.86, tall ? 15 : 13.5, 0.62); to.yaw = Math.sin(u * TAU) * 0.5; sp = 3; } else { to = all; sp = 2.2; }
    } else if (app.get().map || v.phase === 'order') to = v.phase === 'order' ? near(0, 0.7, 12, 0.66) : all;
    else if (v.phase === 'resolve') {
      const f = this.focus; if (f) to = f.d ? near(f.x, f.y - 0.4, f.d) : all; else if (this.car) to = near(this.car.x, this.car.y, 15.5, 0.74); else { const [x, y] = this.at(v.turn ?? s.me); to = near(x, y, 15); }
    } else {
      const p = v.players.find((q) => q.id === v.turn) ?? v.players[0]!, [x, y] = this.at(p.id), aim = v.turn === s.me ? app.get().aim : null;
      if (aim && ITEMS[aim].aim !== 'self') to = all; else if (v.fork) { const l = v.fork.cells.map((c) => BOARD[c]!), mx = (x + l.reduce((q, c) => q + c.x, 0)) / (l.length + 1), my = (y + l.reduce((q, c) => q + c.y, 0)) / (l.length + 1); to = near(mx, my, 16, 0.86); }
      else { const w = BOARD[exits(exits(p.pos, p.dir)[0]!, p.dir)[0]!]!; to = near(x + (w.x - x) * 0.35, y + (w.y - y) * 0.35, 14.5, 0.76); }
    }
    // chừa chỗ cho bảng điều khiển phía dưới và thanh người chơi phía trên
    const dock = Number(document.body.dataset.dock ?? 0), top = Number(document.body.dataset.top ?? 0), lift = (dock - top) / 2 / s.H, free = 1 - (dock + top) / s.H; if (to === all) to.d /= tall ? 1 : Math.max(0.4, free); else to.d *= Math.max(1, Math.min(1.5, 0.66 / free)); to = { ...to, x: to.x + s.pan.x, y: to.y + s.pan.y + (lift * 2 * to.d * 0.268) / Math.sin(to.pitch) };
    const l = g.look, k = 1 - Math.exp(-dt * sp); l.x += (to.x - l.x) * k; l.y += (to.y - l.y) * k; l.d += (to.d - l.d) * k; l.pitch += (to.pitch - l.pitch) * k; l.yaw += (to.yaw - l.yaw) * k;
  }
  /** Số bước tới cúp theo chiều đang đi, cho thanh trạng thái */
  static way(pos: number, cup: number, dir: 1 | -1) { return pathTo(pos, cup, dir).length - 1; }
}
const slam = (s: Stage, x: number, y: number) => { s.fx.add('fx.hit', 4, x, y, { h: 0.4, z: 2, fps: 12, s: 1.8 }); s.fx.dust(x, y, 1.3); };
