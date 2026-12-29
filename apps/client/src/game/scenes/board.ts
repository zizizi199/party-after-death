import { BOARD, distance, ITEMS, type MatchView, type Pid, type Ride, RULES, routes, SEATS, type Step } from '@pad/shared';
import { sfx } from '../../audio.ts';
import { icon } from '../../icons.ts';
import { announce, app, live, speak, timeLeft } from '../../store.ts';
import type { Actor } from '../actor.ts';
import type { Stage } from '../stage.ts';
import { U } from '../units.ts';

const S = 0.8; // cỡ nhân vật trên bàn cờ
const SPOT: [number, number][][] = [[[0, 0.12]], [[-0.46, 0.1], [0.46, 0.1]], [[-0.5, -0.12], [0.5, -0.12], [0, 0.42]], [[-0.5, -0.2], [0.5, -0.2], [-0.42, 0.42], [0.46, 0.42]]];
const EDGE = 0.36, CAR = U * 0.84, KING = { x: 0, y: 0.87 };
/** Chỗ ngồi trên xe: tài xế, rồi khách chồng dần lên nóc */
const SIT: [number, number][] = [[-14, -52], [-116, -74], [-88, -214], [-64, -346]];

interface Car { ride: Ride; x: number; y: number; dir: number; on: boolean; from: Record<Pid, [number, number]>; spin: number; bob: number; dead: boolean }
/** Bàn cờ Chợ Đêm: chọn đường, diễn lại từng bước của lượt. */
export class BoardScene {
  private cell: Record<Pid, number> = {}; private traps: { cell: number; on: boolean }[] = []; private bounce = Array<number>(BOARD.length).fill(0); private bv = Array<number>(BOARD.length).fill(0);
  private cars: Car[] = []; private si = -1; private script: Step[] | null = null; private mood = 'calm'; private talkT = 0; private motor = 0; private rainOn: number[] = []; private slot: Record<Pid, [number, number]> = {}; private fly: { f: string; a: [number, number, number]; b: [number, number, number]; t: number; d: number; s: number; spin: number; end?: () => void }[] = []; private marks: { f: string; id: Pid; t: number }[] = []; private focus: { x: number; y: number; h: number } | null = null; private late: { t: number; f: () => void }[] = [];
  constructor(private s: Stage) {}
  reset() { this.cell = {}; this.cars = []; this.si = -1; this.script = null; }

  enter(v: MatchView, was: string) {
    const s = this.s;
    if (v.phase === 'plan') {
      this.cars = []; this.script = null; this.si = -1; this.focus = null; this.traps = v.traps.map((t) => ({ cell: t.cell, on: t.on })); this.rainOn = v.event === 'rain' ? v.rain : [];
      live.stats = Object.fromEntries(v.players.map((p) => [p.id, [p.pos, p.hp, p.souls, p.points, p.tickets]])); for (const p of v.players) this.cell[p.id] = p.pos;
      for (const a of s.actors.values()) { a.hop = 1.8; a.vhop = 0; } sfx.dice(); if (v.mc) this.talk(v.mc.text, v.mc.mood); if (v.event) announce(v.event);
      this.arrange(true);
    }
    if (v.phase === 'resolve') { this.script = v.script; this.si = -1; app.set({ aim: null }); if (was !== 'plan') { const f = v.script?.[0]?.s; for (const p of v.players) this.cell[p.id] = f?.[p.id]?.[0] ?? p.pos; this.traps = v.traps.map((t) => ({ cell: t.cell, on: t.on })); this.arrange(true); } if (!Object.keys(live.stats).length && v.script?.[0]) live.stats = { ...v.script[0].s }; }
    if (v.phase === 'choice') { this.cars = []; this.script = null; this.focus = null; live.stats = Object.fromEntries(v.players.map((p) => [p.id, [p.pos, p.hp, p.souls, p.points, p.tickets]])); for (const p of v.players) this.cell[p.id] = p.pos; this.traps = v.traps.map((t) => ({ cell: t.cell, on: t.on })); this.arrange(true); }
  }
  private talk(text: string, mood: 'calm' | 'laugh' | 'angry' | 'sly') { this.mood = mood; this.talkT = 2.6; speak(text, mood); if (mood === 'laugh') sfx.laugh(); else sfx.gavel(); }
  private riding(id: Pid) { return this.cars.some((c) => c.on && !c.dead && (c.ride.driver === id || c.ride.riders.includes(id))); }
  /** Xếp chỗ cho những người đứng chung ô */
  private arrange(snap = false) {
    const by: Record<number, Pid[]> = {}, all = [...this.s.actors.keys()].sort((a, b) => Number(a === this.s.me) - Number(b === this.s.me)); // mình đứng sau cùng nên luôn ở phía trước
    for (const id of all) if (!this.riding(id)) (by[this.cell[id] ?? 0] ??= []).push(id);
    for (const [c, ids] of Object.entries(by)) ids.forEach((id, i) => { const p = SPOT[Math.min(4, ids.length) - 1]![i]!, k = BOARD[+c]!; this.slot[id] = [k.x + p[0], k.y + p[1]]; if (snap) { const a = this.s.actors.get(id)!; [a.x, a.y] = this.slot[id]!; } });
  }
  private at(id: Pid): [number, number] { const a = this.s.actors.get(id); return a ? [a.x, a.y] : [0, 0]; }
  private head(id: Pid): [number, number] { const [x, y] = this.at(id); return [x, this.s.toY(y) - 1.45]; }
  private kick(c: number, v = 3) { this.bv[c]! += v; }

  play(v: MatchView, dt: number) {
    const s = this.s; s.charScale = S; s.showRing = v.phase === 'plan'; this.talkT -= dt; if (this.talkT < 0) this.mood = v.phase === 'plan' ? 'sly' : 'calm';
    for (const l of this.late) l.t -= dt; const due = this.late.filter((l) => l.t <= 0); this.late = this.late.filter((l) => l.t > 0); for (const l of due) l.f();
    if (v.phase === 'resolve' && this.script) this.run(v, dt);
    this.cells(v, dt); s.king(KING.x, KING.y, 0.86, this.mood, this.talkT > 0);
    for (const a of s.actors.values()) this.person(a, v, dt);
    this.drive(dt); this.projectiles(dt); if (v.phase === 'plan') this.plan(v);
    this.camera(v);
  }

  // ---------- nền ----------
  private cells(v: MatchView, dt: number) {
    const s = this.s;
    BOARD.forEach((c, i) => {
      for (let k = 0; k < 2; k++) { const h = dt / 2; this.bv[i]! += (-this.bounce[i]! * 260 - this.bv[i]! * 15) * h; this.bounce[i]! += this.bv[i]! * h; } const b = Math.max(-0.2, Math.min(0.2, this.bounce[i]!));
      const t = c.type === 'trap' && !this.traps.find((q) => q.cell === i)?.on ? 'trapoff' : c.type; s.batch.push({ z: -60 + c.y * 0.1, f: `o.${t}.0`, x: c.x, y: s.toY(c.y) - 0.07 + b, s: U * 1.03, sy: 1 - b });
      if (this.rainOn.includes(i) && v.phase !== 'choice') for (let j = 0; j < 3; j++) { const u = (s.time * 0.9 + j * 0.33 + i * 0.17) % 1; s.batch.push({ z: c.y + 0.9, f: `fx.coin.${Math.floor(s.time * 10 + j) % 4}`, x: c.x + (j - 1) * 0.42, y: s.toY(c.y) - 2.2 * (1 - u) - 0.1, s: U * 0.55, a: Math.min(1, u * 5) * Math.min(1, (1 - u) * 6) }); }
    });
    for (const [x, y] of [[-15.2, 2.4], [15.6, 0.4], [9.9, 1.4], [-14.9, 6.6], [12.2, 6.4], [-6.2, -0.9], [3.9, 0.2], [2.6, 4.4]]) s.batch.push({ z: -61, f: `fx.flame.${Math.floor(s.time * 9 + x! * 3) % 6}`, x: x!, y: y! + Math.sin(s.time * 1.7 + x!) * 0.12, s: U * 0.72 });
  }
  private person(a: Actor, v: MatchView, dt: number) {
    if (this.riding(a.id)) { a.hide = true; return; } a.hide = false; if (a.rot && !this.script) a.rot = 0;
    const p = this.slot[a.id]; if (p && a.dir2 !== 9) { a.x += (p[0] - a.x) * Math.min(1, dt * 10); a.y += (p[1] - a.y) * Math.min(1, dt * 10); }
    const q = v.players.find((k) => k.id === a.id); a.say = v.phase === 'plan' && q?.claim ? { bank: 'Tao ra Ngân Hàng, leo lên!', item: 'Tao đi kiếm đồ, đi cùng không?', trust: 'Uy tín, tao không lừa đâu.', solo: 'Đừng đi ké tao, có bẫy đấy!' }[q.claim] : '';
    if (a.stunT > 0) { a.stunT -= dt; a.play(a.stunT > 0.7 ? 'hurt' : 'dizzy'); } else if (a.tossT > 0) { a.tossT -= dt; a.play('toss'); } else if (a.sweat > 0) { a.sweat -= dt; } else a.play(v.phase === 'plan' && q?.ready ? 'clap' : 'idle');
  }
  /** Giữ một nét mặt trong một lúc */
  private act(id: Pid, anim: string, t: number) { const a = this.s.actors.get(id); if (a) { a.play(anim); a.sweat = t; } }

  // ---------- chọn đường ----------
  private options(v: MatchView) { const me = v.players.find((p) => p.id === this.s.me); return me ? routes(me.pos, me.dice) : new Map<number, number[]>(); }
  private plan(v: MatchView) {
    const s = this.s, me = v.players.find((p) => p.id === s.me), you = v.you, aim = app.get().aim; if (!me || !you) return;
    const opts = this.options(v), sel = you.plan.move, pulse = 1 + Math.sin(s.time * 6) * 0.04;
    if (!aim) for (const [c] of opts) { const k = BOARD[c]!, bad = ['burn', 'toll'].includes(k.type) || this.traps.some((t) => t.cell === c && t.on), on = sel?.kind === 'drive' && sel.to === c; s.batch.push({ z: -45, f: 'chon.0.0', x: k.x, y: s.toY(k.y) - 0.07, s: U * 1.06 * (on ? 1.06 : pulse), tint: on ? [1, 0.82, 0.25] : bad ? [1, 0.45, 0.4] : [1, 1, 1], rot: 0 }); s.batch.push({ z: 30, f: 'you.0.0', x: k.x, y: s.toY(k.y) - 0.85 - Math.abs(Math.sin(s.time * 4.5 + c)) * 0.18, s: U * (on ? 1.5 : 1.15), tint: on ? [1, 0.82, 0.25] : bad ? [1, 0.45, 0.4] : [0.55, 1, 0.82] }); }
    if (sel?.kind === 'drive') { const p = opts.get(sel.to) ?? []; for (let i = 0; i + 1 < p.length; i++) { const a = BOARD[p[i]!]!, b = BOARD[p[i + 1]!]!; for (const u of [0.3, 0.5, 0.7]) s.batch.push({ z: -44, f: 'cham.0.0', x: a.x + (b.x - a.x) * u, y: s.toY(a.y + (b.y - a.y) * u), s: U * (0.8 + 0.25 * Math.max(0, Math.sin(s.time * 7 - (i + u) * 2))), tint: [1, 0.86, 0.35] }); } }
    if (sel?.kind === 'ride') { const [x, y] = this.head(sel.on); s.batch.push({ z: 41, f: 'do.ve.0', x, y: y - 0.5 - Math.abs(Math.sin(s.time * 5)) * 0.14, s: U * 1.0 }); }
    if (aim && ITEMS[aim].aim === 'player') for (const p of v.players) if (p.id !== s.me) { const [x, y] = this.head(p.id); s.batch.push({ z: 42, f: 'you.0.0', x, y: y - 0.25 - Math.abs(Math.sin(s.time * 6)) * 0.2, s: U * 1.6, tint: [1, 0.4, 0.35] }); }
    if (aim && ITEMS[aim].aim === 'cell') BOARD.forEach((k) => s.batch.push({ z: -45, f: 'chon.0.0', x: k.x, y: s.toY(k.y) - 0.07, s: U * pulse, tint: [1, 0.45, 0.4], a: 0.8 }));
    const it = you.plan.item; if (it && you.plan.target) { const [x, y] = this.head(you.plan.target); s.batch.push({ z: 43, f: `do.${it}.0`, x: x + 0.45, y: y - 0.35, s: U * 0.9, rot: Math.sin(s.time * 6) * 0.2 }); }
    if (it === 'phao' && you.plan.cell !== null) BOARD.forEach((k, i) => { if (distance(i, you.plan.cell!) <= RULES.phaoRange) s.batch.push({ z: -44.5, f: 'chon.0.0', x: k.x, y: s.toY(k.y) - 0.07, s: U * 1.1, tint: [1, 0.3, 0.25] }); if (i === you.plan.cell) s.batch.push({ z: 43, f: 'do.phao.0', x: k.x, y: s.toY(k.y) - 0.7, s: U, rot: Math.sin(s.time * 8) * 0.2 }); });
  }
  /** Chạm vào bàn cờ (toạ độ sân) */
  tap(x: number, y: number) {
    const v = app.get().view, you = v?.you, ss = app.get().session; if (!v || !you || !ss || you.plan.locked) return;
    const s = this.s, aim = app.get().aim, near = <T,>(l: T[], f: (t: T) => [number, number], r: number) => { let b: T | null = null, d = r; for (const t of l) { const [p, q] = f(t), e = Math.hypot(p - x, (q - y) * 1.15); if (e < d) { d = e; b = t; } } return b; };
    const who = () => near(v.players.filter((p) => p.id !== s.me).map((p) => p.id), (id) => { const [p, q] = this.at(id); return [p, s.toY(q) - 0.65]; }, 0.75), cell = (l: number[], r: number) => near(l, (c) => [BOARD[c]!.x, s.toY(BOARD[c]!.y)], r);
    if (aim) { if (ITEMS[aim].aim === 'player') { const t = who(); if (t) { ss.send({ t: 'plan', item: aim, target: t }); app.set({ aim: null }); sfx.click(); } } else { const c = cell(BOARD.map((_, i) => i), 1.1); if (c !== null) { ss.send({ t: 'plan', item: aim, cell: c }); app.set({ aim: null }); sfx.click(); } } return; }
    const c = cell([...this.options(v).keys()], 1.0), t = c === null || Object.values(this.cell).filter((k) => k === c).length === 0 ? null : who();
    if (c !== null && !t) { ss.send({ t: 'plan', move: { kind: 'drive', to: c } }); sfx.click(); return; }
    const p = who(); if (p && v.event !== 'noride') { ss.send({ t: 'plan', move: { kind: 'ride', on: p } }); sfx.click(); }
  }

  // ---------- diễn lại kịch bản ----------
  private run(v: MatchView, dt: number) {
    const el = v.phaseDur - timeLeft(), sc = this.script!; let acc = 0, i = 0; while (i < sc.length && el >= acc + sc[i]!.dur) { acc += sc[i]!.dur; i++; }
    while (this.si < Math.min(i, sc.length - 1)) { const old = sc[this.si]; if (old) this.finish(old); this.si++; const st = sc[this.si]!; if (this.si >= i) this.begin(st, v); else { this.skip(st); } }
    const st = sc[this.si], t = el - acc; if (i >= sc.length) { this.focus = null; if (this.si >= 0) this.finish(sc[sc.length - 1]!); return; }
    if (st?.t === 'move' && this.si === i) this.moving(st.rides, t, dt);
  }
  private finish(st: Step) { live.stats = { ...live.stats, ...st.s }; for (const id in st.s) if (!this.riding(id) && st.t !== 'item') this.cell[id] = st.s[id]![0]; this.arrange(); }
  /** Quay lại trang giữa chừng: bỏ qua hoạt cảnh đã trôi qua, chỉ cập nhật kết quả */
  private skip(st: Step) { if (st.t === 'move') { this.cars = []; for (const r of st.rides) for (const id of [r.driver, ...r.riders]) this.cell[id] = r.path[r.path.length - 1]!; } if (st.t === 'land') { this.setTrap(st); this.cars = this.cars.filter((c) => c.ride.driver !== st.driver); } this.finish(st); }
  private setTrap(st: Step) { if (st.t === 'land' && st.trap) { const t = this.traps.find((k) => k.cell === st.cell); if (t) t.on = st.trap === 'set'; } }
  private after(t: number, f: () => void) { this.late.push({ t, f }); }
  private stat(st: Step, d = 0) { this.after(d, () => { live.stats = { ...live.stats, ...st.s }; }); }
  private fx(st: Extract<Step, { fx: unknown }>, at: (id: Pid) => [number, number], delay = 0) {
    const n: Record<Pid, number> = {}, s = this.s;
    for (const f of st.fx) { const [x, y] = at(f.id), go = (text: string, ic: string, k: 'good' | 'bad' | 'info') => { const j = n[f.id] = (n[f.id] ?? 0) + 1; s.pop(text, ic, x, y - (j - 1) * 0.52, k, delay + (j - 1) * 0.16); }, sg = (v: number) => (v > 0 ? `+${v}` : `−${-v}`);
      if (f.blocked) go('Chặn!', icon(st.t === 'land' ? 'ext' : 'shield'), 'info'); if (f.points) go(`+${f.points}`, icon('diem'), 'good'); if (f.hp) go(sg(f.hp), icon('tim'), f.hp > 0 ? 'good' : 'bad'); else if (f.hp === 0 && !f.note) go('Miễn thương', '', 'info'); if (f.souls) go(sg(f.souls), icon('hon'), f.souls > 0 ? 'good' : 'bad'); if (f.tickets) go(sg(f.tickets), icon('ve'), 'good'); if (f.note) go(f.note, '', 'info'); }
  }
  private throw(f: string, a: [number, number], b: [number, number], d: number, end?: () => void, h = 1.6, sc = 1) { this.fly.push({ f, a: [a[0], a[1], h], b: [b[0], b[1], 0], t: 0, d, s: sc, spin: 14, end }); }

  private begin(st: Step, v: MatchView) {
    const s = this.s, name = (id: Pid) => v.players.find((p) => p.id === id)?.name ?? '';
    switch (st.t) {
      case 'item': {
        const by = this.at(st.by), a = s.actors.get(st.by); if (a) { a.tossT = 0.35; a.kick(6); if (st.target) a.dir = this.at(st.target)[0] >= by[0] ? 1 : -1; } this.focus = { x: by[0], y: s.toY(by[1]) - 0.6, h: 7.4 };
        if (st.item === 'shield' || st.item === 'ext') { this.marks.push({ f: `do.${st.item}.0`, id: st.by, t: 0.75 }); sfx.shield(); if (a) { a.play('win'); a.sweat = 0.6; } break; }
        sfx.toss(); const to: [number, number] = st.target ? this.at(st.target) : [BOARD[st.cell ?? 0]!.x, BOARD[st.cell ?? 0]!.y]; this.focus = { x: (by[0] + to[0]) / 2, y: (s.toY(by[1]) + s.toY(to[1])) / 2 - 0.5, h: Math.max(7.4, Math.abs(by[0] - to[0]) * 0.72 + 4.5) };
        this.throw(`do.${st.item}.0`, by, to, 0.5, () => {
          if (st.item === 'phao') { sfx.boom(); s.shake = 0.5; s.fx.add('fx.hit', 4, to[0], to[1], { h: 0.4, z: 4, fps: 11, s: 2.7 }); for (let i = 0; i < 6; i++) s.fx.add('fx.fire', 6, to[0] + (i - 2.5) * 0.5, to[1] + ((i * 7) % 5) * 0.12 - 0.2, { fps: 13, s: 0.85, z: 1, life: 0.55 }); }
          for (const f of st.fx) { const q = s.actors.get(f.id); if (!q || f.id === st.by) continue; if (f.blocked) { this.marks.push({ f: 'do.shield.0', id: f.id, t: 0.8 }); sfx.shield(); q.kick(5); } else if (st.item === 'magnet') { q.kick(6); for (let i = 0; i < Math.min(4, -(f.souls ?? 0)); i++) this.after(i * 0.08, () => this.throw('do.hon.0', this.at(f.id), by, 0.4, undefined, 1, 0.7)); sfx.coin(); } else { q.stunT = 0.95; q.flash = 1; q.kick(9); const [x, y] = this.at(f.id); s.fx.hit(x, y, 0.7); s.shake = Math.max(s.shake, 0.2); sfx.bump(false); } }
          if (st.item === 'banana' && st.target && !st.fail) this.marks.push({ f: 'do.banana.0', id: st.target, t: 9 });
          this.fx(st, (i) => this.head(i)); this.stat(st);
        }); break;
      }
      case 'broken': { this.focus = null; for (const id of st.who) { this.marks.push({ f: 'fx.hoi.0', id, t: 1.3 }); const [x, y] = this.head(id); s.pop('Hoàn vé', icon('ve'), x, y - 0.7, 'info', 0.3); this.act(id, 'cry', 1.2); } sfx.sad(); break; }
      case 'loop': {
        const [x, y] = this.at(st.who[0]!); this.focus = { x, y: s.toY(y) - 0.6, h: 8.6 }; const a = s.actors.get(st.who[0]!)!; const k = BOARD[this.cell[a.id] ?? 0]!;
        this.cars.push({ ride: { driver: `trong-${a.seat}`, riders: [], path: [], slip: 0 }, x: k.x + 0.9, y: k.y + 0.75, dir: -1, on: true, from: {}, spin: 0, bob: 0, dead: false }); s.fx.dust(k.x + 0.9, k.y + 0.8, 1.2); sfx.sad();
        for (const id of st.who) { this.marks.push({ f: 'fx.hoi.0', id, t: 1.8 }); this.act(id, 'scare', 1.7); if (v.event !== 'taxi') { const [p, q] = this.head(id); s.pop('−1', icon('ve'), p, q - 0.7, 'bad', 0.5); } } this.stat(st, 0.5); this.after(3.4, () => { this.cars = this.cars.filter((c) => !c.ride.driver.startsWith('trong')); }); break;
      }
      case 'move': {
        this.focus = null; this.cars = st.rides.map((r, i) => { const c = BOARD[this.cell[r.driver] ?? 0]!, n = BOARD[r.path[1] ?? r.path[0]!]!; return { ride: r, x: c.x, y: c.y + (i % 2) * 0.12, dir: n.x >= c.x ? 1 : -1, on: true, from: Object.fromEntries([r.driver, ...r.riders].map((id) => [id, this.at(id)])), spin: 0, bob: 0, dead: false }; });
        for (const c of this.cars) { s.fx.dust(c.x, c.y, 1.1); } sfx.engine(1.4); for (const c of this.cars) if (v.event !== 'taxi') for (const id of c.ride.riders) { const [x, y] = this.head(id); s.pop('−1', icon('ve'), x, y, 'info'); } this.stat({ ...st, s: Object.fromEntries(Object.entries(live.stats).map(([k, o]) => [k, [o[0], o[1], o[2], o[3], st.s[k]?.[4] ?? o[4]]])) } as Step, 0.2); break;
      }
      case 'land': {
        const k = BOARD[st.cell]!; this.focus = { x: k.x, y: s.toY(k.y) - 0.7, h: st.betray ? 5.8 : 6.9 }; this.marks = this.marks.filter((m) => !st.who.includes(m.id));
        for (const id of st.who) { this.cell[id] = st.cell; const a = s.actors.get(id); if (a) { [a.x, a.y] = [k.x, k.y]; a.hop = 1.6; a.vhop = 3; } } // Nhiều xe cùng dừng một ô thì cả bọn xuống xe một lượt, khỏi che nhau
        this.cars = this.cars.filter((c) => { if (c.ride.driver !== st.driver && c.ride.path[c.ride.path.length - 1] !== st.cell) return true; for (const id of [c.ride.driver, ...c.ride.riders]) if (!st.who.includes(id)) { this.cell[id] = st.cell; const a = s.actors.get(id); if (a) { [a.x, a.y] = [k.x, k.y]; a.hop = 1.4; } } return false; }); s.fx.dust(k.x, k.y, 1.2); this.arrange(); this.kick(st.cell, 4); sfx.poof();
        const T = 0.42; if (st.fare) this.after(0.2, () => { const [x, y] = this.head(st.driver); s.pop(`+${st.fare} tiền xe`, icon('hon'), x, y - 0.75, 'good'); sfx.coin(); });
        this.after(T, () => {
          const hurt = st.fx.filter((f) => (f.hp ?? 0) < 0 || ((st.type === 'toll' || st.trap === 'hit') && (f.souls ?? 0) < 0)).map((f) => f.id);
          if (st.type === 'burn' && st.fx.some((f) => !f.blocked)) { sfx.burn(); s.shake = 0.25; for (let i = 0; i < 7; i++) s.fx.add('fx.fire', 6, k.x + (i - 3) * 0.32, k.y + (i % 2 ? 0.3 : -0.15), { fps: 12, s: 0.8 + (i % 3) * 0.2, z: i % 2 ? 1 : -0.4, life: 0.95, loop: true }); }
          else if (st.trap === 'hit') { sfx.snap(); s.shake = 0.3; this.kick(st.cell, 9); s.fx.hit(k.x, k.y, 0.5); } else if (st.trap === 'set') { sfx.gavel(); this.kick(st.cell, 5); }
          else if (st.type === 'bank' && st.fx.some((f) => f.points)) { sfx.win2(); s.fx.coins(k.x, k.y, 12); } else if (st.type === 'soul' || st.type === 'item' || st.type === 'event') sfx.coin(); else if (st.type === 'toll') sfx.sad();
          this.setTrap(st); for (const id of hurt) { const a = s.actors.get(id); if (!a) continue; a.flash = 1; a.kick(9); if (st.type === 'burn') { a.burnt = 2; this.act(id, 'scare', 1.5); } else this.act(id, 'cry', 1.5); }
          for (const f of st.fx) if (!hurt.includes(f.id)) { if (f.blocked) { this.marks.push({ f: 'do.ext.0', id: f.id, t: 1 }); this.act(f.id, 'win', 1.6); } else if ((f.points ?? 0) > 0 || (f.souls ?? 0) > 0 || f.got) this.act(f.id, 'win', 1.1); }
          this.fx(st, (i) => this.head(i)); this.stat(st); if (st.betray) { s.freeze = 0.22; this.mood = 'laugh'; this.talkT = 1.5; }
        }); break;
      }
      case 'death': {
        const a = s.actors.get(st.id), [x, y] = this.at(st.id); this.focus = null; sfx.death(); s.pop(`${name(st.id)} gục!`, icon('so'), x, s.toY(y) - 1.7, 'bad'); if (st.lost) s.pop(`−${st.lost}`, icon('hon'), x, s.toY(y) - 1.1, 'bad', 0.2);
        if (a) { a.dir2 = 9; a.stunT = 0; a.burnt = 0; a.play('hurt'); a.sweat = 1.4; const h = BOARD[0]!, t0 = performance.now(), go = () => { const u = Math.min(1, (performance.now() - t0) / 1000), g = s.actors.get(st.id); if (!g || g !== a) return; g.x = x + (h.x - x) * u; g.y = y + (h.y - y) * u; g.lift = Math.sin(u * Math.PI) * 4.4; g.rot = u * 12.57; if (u < 1 && a.dir2 === 9) requestAnimationFrame(go); else { g.lift = 0; g.rot = 0; g.dir2 = 0; g.sweat = 0.6; g.play('dizzy'); g.kick(-9); s.fx.dust(g.x, g.y, 0.9); this.cell[st.id] = 0; this.arrange(); } }; requestAnimationFrame(go); this.stat(st, 0.4); } break;
      }
      case 'event': { this.focus = null; announce(st.event); sfx.call(); if (st.event === 'rain') this.rainOn = st.cells; break; }
      case 'say': this.focus = st.mood === 'laugh' ? { x: KING.x, y: s.toY(KING.y) - 1, h: 7.6 } : null; this.talk(st.text, st.mood); break;
    }
  }
  /** Xe chạy theo đường: khách nhảy lên trước, đoạn vỏ chuối thì quay tít. */
  private moving(rides: Ride[], t: number, dt: number) {
    const s = this.s; this.motor -= dt; if (this.motor < 0 && t < 4) { this.motor = 0.1; sfx.engine(); }
    for (const c of this.cars) {
      const r = c.ride, wait = r.riders.length ? 0.5 : 0.1, u = Math.max(0, (t - wait) / EDGE), n = r.path.length - 1, k = Math.min(n, u), i = Math.min(n - 1, Math.floor(k)), f = k - i; if (n < 1) continue;
      const a = BOARD[r.path[i]!]!, b = BOARD[r.path[i + 1]!]!, ox = c.x; c.x = a.x + (b.x - a.x) * f; c.y = a.y + (b.y - a.y) * f + (this.cars.indexOf(c) - (this.cars.length - 1) / 2) * 0.2; if (Math.abs(b.x - a.x) > 0.25) c.dir = b.x > a.x ? 1 : -1;
      const slip = r.slip > 0 && k > n - r.slip && k < n; c.spin = slip ? (c.spin || 0.01) + dt * 15 : 0; if (slip && Math.random() < dt * 9) s.fx.add('fx.star', 1, c.x, c.y, { h: 1.2, vx: (Math.random() - 0.5) * 4, vh: 3, g: 9, life: 0.6, s: 0.7, z: 2 });
      c.bob = k < n && k > 0 ? 1 : 0; if (k < n && k > 0 && Math.random() < dt * 11) s.fx.dust(c.x - c.dir * 1.1, c.y, 0.45, -c.dir); void ox;
      const cell = r.path[Math.round(k)]!; if (this.cell[r.driver] !== cell && k > 0) { for (const id of [r.driver, ...r.riders]) this.cell[id] = cell; this.kick(cell, 2.6); }
      if (slip && this.marks.some((m) => m.f === 'do.banana.0' && m.id === r.driver)) { this.marks = this.marks.filter((m) => !(m.f === 'do.banana.0' && m.id === r.driver)); sfx.fall(); }
    }
    void rides; this.hopT = t;
  }
  private hopT = 9;
  private drive(dt: number) {
    const s = this.s, st = this.script?.[this.si], early = st?.t === 'move' ? Math.min(1, this.hopT / 0.42) : 1;
    for (const c of this.cars) {
      const empty = c.ride.driver.startsWith('trong'), ids = empty ? [] : [c.ride.driver, ...c.ride.riders], seat = empty ? +c.ride.driver.split('-')[1]! : s.actors.get(c.ride.driver)?.seat ?? 0, ch = SEATS[seat]!.id;
      const j = c.bob ? Math.abs(Math.sin(s.time * 19 + seat)) * 0.05 : 0, face = c.spin ? Math.cos(c.spin) : c.dir, y = s.toY(c.y) - 0.02 - j, z = c.y + 0.3, sway = c.bob ? 1 : 0.3; if (Math.abs(face) < 0.12) continue;
      s.batch.push({ z: -40, f: 'shadow.0.0', x: c.x, y: s.toY(c.y) + 0.04, s: CAR * 2.5 }); s.batch.push({ z, f: `xe.${ch}sau.0`, x: c.x, y, s: CAR, sx: face });
      const put = (id: Pid, i: number) => {
        const a = s.actors.get(id); if (!a) return; const p = SIT[Math.min(3, i)]!, h = i ? Math.sin(s.time * (8 - i) + i) * 7 * sway * i : 0, tx = c.x + (p[0] + h) * CAR * face, ty = y + p[1] * CAR - Math.abs(Math.sin(s.time * 13 + i)) * 0.05 * sway * i, u = early, [fx, fy] = c.from[id] ?? [c.x, c.y], x = fx + (tx - fx) * u, Y = s.toY(fy) + (ty - s.toY(fy)) * u - Math.sin(u * Math.PI) * 1.4 * (i ? 1 : 0.4);
        a.x = c.x; a.y = c.y; a.play(u < 1 ? 'run' : c.spin ? 'scare' : i === 0 ? 'drive' : i === 1 ? 'clap' : i === 2 ? 'scare' : 'win'); s.batch.push({ z: u < 1 ? z + 5 : z + 0.01 + (i ? i * 0.001 : 0.009), f: a.frame(), x, y: Y, s: CAR * 0.92, sx: face * (1 - a.sq * 0.7), sy: 1 + a.sq, rot: i ? h * 0.006 * Math.sign(face) : 0 });
      }; ids.forEach((id, i) => { if (i) put(id, i); }); if (ids[0]) put(ids[0], 0);
      s.batch.push({ z: z + 0.012, f: `xe.${ch}.${c.bob ? Math.floor(s.time * 18) % 3 : 0}`, x: c.x, y: y + j * 0.4, s: CAR, sx: face });
      if (c.bob) s.batch.push({ z: z - 0.1, f: `fx.speed.${Math.floor(s.time * 14) % 3}`, x: c.x - c.dir * 1.35, y: y - 0.35, s: CAR * 0.9, sx: c.dir });
    } void dt;
  }
  private projectiles(dt: number) {
    const s = this.s, end: (() => void)[] = [];
    for (const p of this.fly) { p.t += dt; const u = Math.min(1, p.t / p.d), x = p.a[0] + (p.b[0] - p.a[0]) * u, y = p.a[1] + (p.b[1] - p.a[1]) * u; s.batch.push({ z: 45, f: p.f, x, y: s.toY(y) - 0.6 - Math.sin(u * Math.PI) * p.a[2] * 1.2, s: U * p.s, rot: p.t * p.spin }); if (u >= 1 && p.end) end.push(p.end); }
    this.fly = this.fly.filter((p) => p.t < p.d); for (const f of end) f();
    for (const m of this.marks) { m.t -= dt; const a = s.actors.get(m.id); if (!a) continue; const car = this.cars.find((c) => c.ride.driver === m.id || c.ride.riders.includes(m.id)), up = car ? 2.5 + Math.max(0, car.ride.riders.length - 1) * 1.0 : 1.75; s.batch.push({ z: 44, f: m.f, x: a.x, y: s.toY(a.y) - up + Math.sin(s.time * 6) * 0.06, s: U * 0.95 }); } this.marks = this.marks.filter((m) => m.t > 0);
  }
  private camera(v: MatchView) {
    const s = this.s, asp = s.aspect, sm = s.small, me = s.actors.get(s.me), full = Math.max(14.4, 28.6 / asp);
    if (v.phase === 'resolve') { const f = this.focus; if (f) { const h = f.h * (sm ? 0.92 : 1) * (asp < 1 ? 1.25 : 1); Object.assign(s.aim, { x: f.x, y: f.y + 0.25, h: Math.max(h, asp < 1 ? 8.5 / asp : 0), speed: 5, free: true }); } else Object.assign(s.aim, { x: 0, y: 0.75, h: asp < 1 ? 15 : sm ? 12.4 : full, free: true }); if (asp < 1 && !f && me) s.aim.x = me.x * 0.8; else if (sm && !f && me) s.aim.y = Math.max(-0.4, Math.min(2.4, s.toY(me.y))); return; }
    // lúc chọn: chừa chỗ cho bảng điều khiển phía dưới
    const dock = Number(document.body.dataset.dock ?? 0) / s.H, opts = v.phase === 'plan' ? [...this.options(v).keys()].map((c) => BOARD[c]!) : [], pts = [...opts, ...(me ? [{ x: me.x, y: me.y }] : [])];
    if (!sm && asp > 1.2) { // bàn cờ dài nên không ép thấy trọn: ôm lấy các ô đi được và người mình, rộng vừa đủ để vẫn thấy đường phía trước
      const h = Math.max(11.4 / (1 - dock), 19.5 / asp), w = h * asp, vis = h * (1 - dock), mx = pts.length ? (Math.min(...pts.map((p) => p.x)) + Math.max(...pts.map((p) => p.x))) / 2 : 0, my = pts.length ? pts.reduce((a, p) => a + s.toY(p.y), 0) / pts.length : 0.6, lx = Math.max(0, 15.6 - w / 2), ly = Math.max(0, 7.6 - vis / 2);
      Object.assign(s.aim, { x: Math.max(-lx, Math.min(lx, mx * 1.15)), y: Math.max(-ly, Math.min(ly, my - 0.5)) + (h * dock) / 2, h, free: true }); return; }
    const x0 = Math.min(...pts.map((p) => p.x)), x1 = Math.max(...pts.map((p) => p.x)), y0 = Math.min(...pts.map((p) => s.toY(p.y))) - 1.9, y1 = Math.max(...pts.map((p) => s.toY(p.y))) + 0.8, h = Math.min(asp < 1 ? 29 : 18.5, Math.max((y1 - y0) / (1 - dock - (asp < 1 ? 0.3 : 0.2)), (x1 - x0 + 2.4) / asp, 8.2 / (asp < 1 ? asp * 1.4 : 1)));
    Object.assign(s.aim, { x: (x0 + x1) / 2, y: (y0 + y1) / 2 + (h * dock) / 2 - h * (asp < 1 ? 0.13 : 0.09), h, free: true });
  }
}
