import { isBoard, KINDS, type BodyView, type MatchView, type MgEvent, type MgKind, SEATS } from '@pad/shared';
import * as THREE from 'three';
import atlasData from '../assets/atlas.json';
import atlasUrl from '../assets/atlas.webp';
import atlas2Data from '../assets/atlas2.json';
import atlas2Url from '../assets/atlas2.webp';
import { quiet, sfx } from '../audio.ts';
import { app, live } from '../store.ts';
import { BG, type Bg, EDGE } from './bg.ts';
import { Demo } from './demo.ts';
import { Ground, VIEW } from './ground.ts';
import { U, WU, wx, wy } from './units.ts';
import { Actor } from './actor.ts';
import { type Atlas, Batch } from './batch.ts';
import { Fx } from './fx.ts';
import { BoardScene } from './scenes/board.ts';
import { BrakeScene } from './scenes/brake.ts';
import { ChickenScene } from './scenes/chicken.ts';
import { FeastScene } from './scenes/feast.ts';
import { FerryScene } from './scenes/ferry.ts';
import { HideScene } from './scenes/hide.ts';
import { NoodlesScene } from './scenes/noodles.ts';
import { OddScene } from './scenes/odd.ts';
import { PhotoScene } from './scenes/photo.ts';
import { RainScene } from './scenes/rain.ts';
import { TaxiScene } from './scenes/taxi.ts';
import { KitchenScene } from './scenes/kitchen.ts';
import { PalanquinScene } from './scenes/palanquin.ts';
import { PortraitScene } from './scenes/portrait.ts';
import { SealScene } from './scenes/seal.ts';
import { ShuttleScene } from './scenes/shuttle.ts';
import { AuctionScene } from './scenes/auction.ts';
import { FanScene } from './scenes/fan.ts';
import { GrandpaScene } from './scenes/grandpa.ts';
import { HotpotScene } from './scenes/hotpot.ts';
import { PearlScene } from './scenes/pearl.ts';

THREE.ColorManagement.enabled = false; // tranh đã tô sẵn, giữ nguyên màu gốc
const atlas = atlasData as unknown as Atlas, A = atlas.arena, BAN = atlas.ban;
/** Đơn vị hình vẽ đổi ra đơn vị sân. Nhân vật cao 1,62 đơn vị. */
/** Cảnh của một minigame */
export interface MgScene { reset(): void; play(m: never, ev: MgEvent[], dt: number, live: boolean): void; /** Chạm vào sân, toạ độ màn hình của cảnh */ tap?(x: number, y: number): void }
export const hex = (c: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as [number, number, number];
/** Nền tự có đủ chi tiết, không thêm khán giả và lửa ma đứng yên */
const PLAIN = new Set<string>(['ban', 'odd', 'noodles', 'taxi', 'pearl', 'hotpot', 'grandpa', 'fan', 'auction', 'palanquin', 'portrait', 'kitchen', 'shuttle', 'seal']);
export const PODIUM = [150, 105, 70, 30];

/** Sân khấu: giữ renderer, nhân vật, máy quay. Từng cảnh nằm trong scenes/. */
export class Stage {
  batch!: Batch; fx = new Fx(); actors = new Map<string, Actor>(); time = 0; shake = 0; freeze = 0; phase = ''; match = ''; W = 1; H = 1;
  /** Hệ số chiếu của nền đang dùng */
  cy = A.cy; k = A.k; bgW = A.w; bgH = A.h; charScale = 1;
  view = { x: 0, y: 0.3, h: 10 }; pan = { x: 0, y: 0 };
  /** Cảnh đặt đích máy quay ở đây mỗi khung */
  aim = { x: 0, y: 0.32, h: 10, free: false, speed: 4 };
  /** Bàn cờ 3D */
  ground = new Ground(); private get flat() { return this.bg === 'ban'; }
  tagT = 0; showRing = true; white = 0;
  /** Chụp canvas ngay sau khi vẽ khung này */
  capture: ((c: HTMLCanvasElement) => void) | null = null;
  chicken = new ChickenScene(this); board = new BoardScene(this);
  mg: Record<MgKind, MgScene> = { chicken: this.chicken, ferry: new FerryScene(this), brake: new BrakeScene(this), feast: new FeastScene(this), coffin: new RainScene(this), photo: new PhotoScene(this), odd: new OddScene(this), noodles: new NoodlesScene(this), hide: new HideScene(this), taxi: new TaxiScene(this), pearl: new PearlScene(this), hotpot: new HotpotScene(this), grandpa: new GrandpaScene(this), fan: new FanScene(this), auction: new AuctionScene(this), palanquin: new PalanquinScene(this), portrait: new PortraitScene(this), kitchen: new KitchenScene(this), shuttle: new ShuttleScene(this), seal: new SealScene(this) };
  private r: THREE.WebGLRenderer; private scene = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, -1, 1, -10, 10);
  private bgMesh!: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; private tex: Partial<Record<Bg, THREE.Texture>> = {}; private bg: Bg | '' = ''; private low!: THREE.Mesh;
  private ro: ResizeObserver; private raf = 0; private last = 0; private ready = false; private slow = 0; private ratio = Math.min(2, devicePixelRatio || 1);
  private flashEl = document.createElement('div');
  private marks = new Map<string, { el: HTMLElement; on: boolean }>();
  /** Nhãn chữ đặt theo một điểm trong cảnh; gọi mỗi khung, ngừng gọi là biến mất */
  mark(key: string, text: string, x: number, y: number, cls = '') { let m = this.marks.get(key); if (!m) { const el = document.createElement('div'); this.tagHost.appendChild(el); m = { el, on: true }; this.marks.set(key, m); } m.on = true; if (m.el.textContent !== text) m.el.textContent = text; const c = `mark ${cls}`; if (m.el.className !== c) m.el.className = c; const [a0, b] = this.px(x, y), half = m.el.offsetWidth / 2 + 6, a = a0 > -40 && a0 < this.W + 40 ? Math.max(half, Math.min(this.W - half, a0)) : a0; m.el.style.transform = `translate(${a.toFixed(1)}px, ${b.toFixed(1)}px) translate(-50%, -50%)`; }
  private tags = new Map<string, HTMLElement>(); private says = new Map<string, HTMLElement>();

  constructor(private host: HTMLElement, private tagHost: HTMLElement) {
    this.r = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance' });
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.r.autoClear = false; this.r.setClearColor(0x6a35a0);
    host.appendChild(this.r.domElement); this.flashEl.className = 'flash'; host.appendChild(this.flashEl);
    this.ro = new ResizeObserver(this.resize); this.ro.observe(host); this.resize(); this.bindPointer();
    void this.load();
  }
  private async load() {
    const L = new THREE.TextureLoader();
    const get = async (u: string) => { const t = await L.loadAsync(u); t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; return t; };
    const quad = (o: number, m: THREE.MeshBasicMaterialParameters) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ depthTest: false, depthWrite: false, side: THREE.DoubleSide, ...m })); q.renderOrder = o; this.scene.add(q); return q; };
    this.low = quad(0, { color: new THREE.Color(0x4f2a93) }); this.bgMesh = quad(1, {});
    let done = 0; const step = <T>(p: Promise<T>, w: number) => p.then((t) => { done += w; app.set({ loaded: Math.min(0.98, done) }); return t; });
    const [at, ga] = await Promise.all([step(get(atlasUrl), 0.62), step(get(BG.chicken), 0.14), step(this.ground.load(get, BAN.w, BAN.h, BAN.tile, Math.min(8, this.r.capabilities.getMaxAnisotropy())), 0.16), step(document.fonts.ready, 0.06)]);
    at.anisotropy = 2; this.tex.chicken = ga;
    this.batch = new Batch(atlas, at); this.scene.add(this.batch.mesh);
    this.setBg('chicken'); this.ready = true; app.set({ loaded: 1 });
    const a2 = await get(atlas2Url); this.batch.addPage(atlas2Data as never, a2);
    for (const k of KINDS) if (!this.tex[k]) this.tex[k] = await get(BG[k]);
  }
  hasBg(b: Bg) { return b === 'ban' ? this.ground.ready : !!this.tex[b]; }
  private setBg(b: Bg) {
    if (b === 'ban') { if (this.bg === b || !this.ground.ready) return; this.bg = b; this.cy = 0; this.k = 1; this.bgMesh.visible = this.low.visible = false; this.r.setClearColor(0x6a35a0); this.view = { x: 0, y: 0, h: VIEW }; return; }
    const t = this.tex[b]; if (this.bg === b || !t) return;
    const S = A; if (this.flat) this.view = { x: 0, y: 0.3, h: 10 }; this.bg = b; this.bgMesh.visible = this.low.visible = true; this.cy = S.cy; this.k = S.k; this.bgW = S.w; this.bgH = S.h;
    const first = !this.bgMesh.material.map; this.bgMesh.material.map = t; if (first) this.bgMesh.material.needsUpdate = true;
    const tile = b === 'palanquin' ? 3 : 1; if (tile > 1 && t.wrapT !== THREE.RepeatWrapping) { t.wrapT = THREE.RepeatWrapping; t.repeat.y = tile; t.offset.y = -1; t.needsUpdate = true; } // cầu gỗ nối dài lên xuống cho màn hình dọc
    this.bgMesh.scale.set(S.w, -S.h * tile, 1); (this.low.material as THREE.MeshBasicMaterial).color.set(EDGE[b]?.[1] ?? 0x4f2a93); this.r.setClearColor(EDGE[b]?.[0] ?? 0x6a35a0); this.low.scale.set(90, -40, 1); this.low.position.y = 20 + S.h / 2 - 0.05;
  }
  private resize = () => { this.W = Math.max(1, this.host.clientWidth); this.H = Math.max(1, this.host.clientHeight); this.r.setPixelRatio(this.ratio); this.r.setSize(this.W, this.H); };
  start() { this.last = performance.now(); const loop = (now: number) => { this.raf = requestAnimationFrame(loop); const dt = Math.min(0.1, (now - this.last) / 1000); this.last = now; this.tick(now, dt); }; this.raf = requestAnimationFrame(loop); }
  dispose() { cancelAnimationFrame(this.raf); this.ro.disconnect(); this.r.dispose(); this.r.domElement.remove(); }

  /** Một điểm trên sân ra chỗ vẽ: x, y, tỉ lệ, độ gần để xếp lớp. Ở bàn cờ 3D thì qua máy quay phối cảnh. */
  P = (x: number, y: number): readonly [number, number, number, number] => (this.flat ? this.ground.at(x, y) : [x, this.toY(y), 1, y]);
  toY = (y: number) => y * this.k + this.cy;
  /** Đang chạy phần minh hoạ luật */
  demo: Demo | null = null;
  get me() { return this.demo ? this.demo.me : app.get().session?.me ?? ''; }
  get small() { return this.H < 520 && this.W > this.H; }
  get aspect() { return this.W / this.H; }
  px(x: number, y: number) { const c = this.view, s = this.H / c.h; return [(x - c.x) * s + this.W / 2, (y - c.y) * s + this.H / 2] as const; }

  tick(now: number, dt: number) {
    const s = app.get(), f = s.session?.frame(now, dt) ?? null, real = app.get().view;
    if (real?.phase === 'mgIntro') { if (this.demo?.kind !== real.mg) { const me = s.session?.me ?? '', seat = (id?: string | null) => real.players.find((p) => p.id === id)?.seat ?? -1, team = real.teams?.find((t) => t.includes(me)); this.demo = new Demo(this, real.mg!, Math.max(0, seat(me)), real.solo === me || team?.[0] === me, seat(team ? team.find((i) => i !== me) : real.solo)); } } else if (this.demo) { this.demo = null; app.set({ mgv: null }); }
    const v = this.demo ? this.demo.view(real!) : real; quiet.on = !!this.demo;
    // Máy yếu: khung nào cũng chậm thì tự hạ độ nét
    this.slow = this.slow * 0.97 + (dt > 0.024 ? 0.03 : 0); if (this.slow > 0.7 && this.ratio > 0.9 && this.time > 4) { this.ratio = Math.max(0.9, this.ratio * 0.8); this.slow = 0; this.resize(); }
    if (!this.ready || s.screen === 'home' || s.screen === 'pick') { this.time += dt; return; }
    let k = dt; if (this.freeze > 0) { this.freeze -= dt; k = dt * 0.12; }
    this.time += k; this.tagT -= dt;
    this.sync(v); this.showRing = true; this.aim.free = false; this.aim.speed = 4;
    const p = v?.phase;
    if (!v) this.lobby();
    else if (f && (p === 'mg' || p === 'count') && f.v.k === v.mg) { const m = f.v, show = m.stage === 'reveal' || m.stage === 'freeze' ? m.dur - m.left >= ({ ferry: 1.1, brake: 2.6, feast: 2.05, photo: 0.4, odd: 0.3, noodles: 0.2, hide: 1.1 } as Record<string, number>)[m.k]! : true; for (const id of Object.keys(m.score)) live.score[id] = m.score[id]! - (show ? 0 : ('delta' in m && m.delta?.[id]) || 0); live.left = f.v.left; this.hideOthers(v); this.mg[f.v.k].play(f.v as never, f.e, k, p === 'mg'); }
    else if (isBoard(p)) this.board.play(v, k);
    else if (p === 'reward' || p === 'end') this.podium(v, k);
    else this.demo?.run(k);
    this.fx.step(k); if (!PLAIN.has(this.bg)) this.decor();
    for (const a of this.actors.values()) this.drawActor(a, k, v);
    this.fx.draw(this.batch, U, this.P);
    this.camera(dt); this.batch.flush(); this.r.clear(); if (this.flat) this.r.render(this.ground.scene, this.ground.cam); this.r.render(this.scene, this.cam); if (this.capture) { this.capture(this.r.domElement); this.capture = null; }
    const w = this.white > 0.01 ? String(this.white) : '0'; if (this.flashEl.style.opacity !== w) this.flashEl.style.opacity = w; this.white = 0; this.placeTags(v); quiet.on = false;
  }

  private sync(v: MatchView | null) {
    const list = v ? v.players.map((p) => ({ id: p.id, seat: p.seat })) : (app.get().lobby?.members ?? []).map((m) => ({ id: m.id, seat: m.seat }));
    for (const [id, a] of this.actors) if (!list.some((p) => p.id === id && p.seat === a.seat)) this.actors.delete(id);
    for (const p of list) if (!this.actors.has(p.id)) { const a = new Actor(p.id, p.seat); a.hop = 2.4; this.actors.set(p.id, a); }
    const key = v ? `${v.match}/${v.phase}/${v.step}` : '';
    if (!v) { if (this.phase) for (const a of this.actors.values()) a.reset(); this.phase = ''; this.match = ''; this.setBg('chicken'); return; }
    if (v.match !== this.match) { this.match = v.match; live.score = {}; live.stats = {}; this.board.reset(); }
    const ban = isBoard(v.phase);
    const mg = v.phase === 'mgIntro' || v.phase === 'count' || v.phase === 'mg'; this.setBg(ban ? 'ban' : mg ? v.mg! : 'chicken');
    if (key === this.phase) return;
    const was = this.phase.split('/')[1]; this.phase = key; if (!ban || !app.get().map) this.pan.x = this.pan.y = 0;
    if (!(ban && isBoard(was as never)) && v.phase !== 'mg') for (const a of this.actors.values()) { a.reset(); a.play('idle'); }
    if (v.phase === 'mgIntro') { live.score = {}; live.mad = false; live.holder = null; this.mg[v.mg!].reset(); app.set({ mgv: null }); }
    if (v.phase === 'count') { this.tagT = 6; this.mg[v.mg!].reset(); for (const a of this.actors.values()) { a.hop = 1.6; a.vhop = 4; } }
    if (v.phase === 'mg') { sfx.go(); if (was !== 'count') this.mg[v.mg!].reset(); }
    if (v.phase === 'reward' || v.phase === 'end') {
      if (v.phase === 'end') sfx.win(); else sfx.coin();
      const o = this.order(v); o.forEach((id, i) => { const a = this.actors.get(id); if (!a) return; [a.x, a.y] = this.stand(i, o.length); a.hop = 5 + (3 - i) * 1.2; a.vhop = 0; a.dir = i === 1 ? 1 : a.x > 0 ? -1 : 1; });
    }
    if (ban) this.board.enter(v, was ?? '');
  }
  /** Thứ hạng để xếp bục: hết trận theo điểm, hết trò theo hạng của trò đó */
  private order(v: MatchView) { return v.phase === 'end' ? v.final!.order.map((o) => o.id) : (v.rank ?? []).map((r) => r.id); }
  private stand(i: number, n: number): [number, number] { return [[0, -2.35, 2.35, 4.55][i]! - (n === 4 ? 1.1 : 0), 2.6]; }

  private lobby() {
    for (const a of this.actors.values()) { [a.x, a.y] = ([[-3.3, 1.2], [-1.15, 2.2], [1.15, 2.2], [3.3, 1.2]] as const)[a.seat]!; a.dir = a.x < 0 ? 1 : -1; a.play(app.get().lobby?.members.find((k) => k.id === a.id)?.ready ? 'clap' : 'idle'); }
    // bảng phòng chiếm phần p bên phải, bốn nhân vật nằm gọn trong phần còn lại
    const s = this.aspect, side = s > 1.25, p = side ? Math.min(0.6, (this.small ? 440 : 500) / this.W + 0.03) : 0, h = side ? Math.max(7.4, 8.8 / (s * (1 - p))) : Math.max(7.4, 9.4 / s); Object.assign(this.aim, { h, y: 1.35, x: (h * s * p) / 2 });
  }
  /**
   * Khung minh hoạ luật: canvas thu vào đúng ô trống trên bảng luật (toạ độ màn hình). null là trả về toàn màn hình.
   */
  setFrame(r: { x: number; y: number; w: number; h: number } | null) {
    const key = r ? [r.x, r.y, r.w, r.h].map(Math.round).join() : ''; if (key === this.frameKey) return; this.frameKey = key;
    for (const el of [this.host, this.tagHost]) { el.classList.toggle('tv', !!r); Object.assign(el.style, r ? { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` } : { left: '', top: '', width: '', height: '' }); }
    this.resize();
  }
  private frameKey = '';
  hideOthers(v: MatchView) { for (const a of this.actors.values()) a.hide = !v.mgPlayers.includes(a.id); }
  private podium(v: MatchView, dt: number) {
    const o = this.order(v), end = v.phase === 'end', n = o.length;
    o.forEach((id, i) => {
      const a = this.actors.get(id); if (!a) return; const [x, y] = this.stand(i, n);
      this.batch.push({ z: y - 0.01, f: `podium.${i}.0`, x, y: this.toY(y), s: U });
      const r = v.rank?.find((k) => k.id === id), first = end && v.mode === 'quick' ? i === 0 : r ? r.rank === 1 : i === 0, last = !first && (r && v.mode !== 'quick' ? r.rank + v.rank!.filter((k) => k.rank === r.rank).length > n : i === n - 1);
      a.play(first ? 'win' : last ? 'cry' : i === 1 ? 'clap' : n === 3 ? 'cry' : 'idle');
      if (first) { a.sweat -= dt; if (a.sweat < 0) { a.sweat = 0.5; this.fx.coins(x, y + 0.02, 3); } }
    });
    for (const a of this.actors.values()) a.hide = !o.includes(a.id);
    const a = this.actors.get(o[0]!);
    if (v.mg === 'chicken' && a && a.hop <= 0) { const j = Math.max(0, Math.sin((a.t * 11) / 8 * Math.PI * 2)) * 40 * U; this.chicken.draw(a.x, a.y + 0.02, (PODIUM[0]! + 192) * U + j, `ga.flap.${Math.floor(this.time * 12) % 6}`, a.dir, true); }
    const s = this.aspect, wide = document.body.dataset.side === '1' && s > 1.25; Object.assign(this.aim, { h: Math.max(7.9, 9.6 / s), y: 1.3, x: wide ? 7.9 * s * 0.17 : 0 });
  }

  // ---------- vẽ chung ----------
  /** Đặt một nhân vật đứng yên tại chỗ theo toạ độ màn hình của cảnh, kèm bóng và tên. `sx` là hướng quay mặt. */
  put(id: string, x: number, y: number, anim: string, o: { s?: number; dir?: number; z?: number; up?: number; a?: number; name?: boolean; frame?: string; ring?: boolean; shadow?: boolean } = {}) {
    const a = this.actors.get(id); if (!a) return null; const { s = 1, z = y, up = 0 } = o; a.hide = true; a.tag = o.name !== false; a.x = x; a.y = (y - this.cy) / this.k; a.play(anim);
    if (o.shadow !== false) this.batch.push({ z: z - 0.02, f: 'shadow.0.0', x, y, s: U * s * (1 - Math.min(0.4, up * 0.12)) }); if (o.ring !== false && id === this.me) this.batch.push({ z: z - 0.01, f: 'ring.0.0', x, y, s: U * s * (1 + Math.sin(this.time * 5) * 0.03), tint: hex(SEATS[a.seat]!.color) });
    this.batch.push({ z, f: o.frame ? `${a.char}.${o.frame}` : a.frame(), x, y: y - up, s: U * s, sx: o.dir ?? 1, a: o.a }); return a;
  }
  /** Đổi điểm ảnh ra đơn vị cảnh, để chữ và hình không đè nhau ở màn nhỏ */
  u(px: number) { return (px * this.view.h) / this.H; }
  /** Thanh tiến độ nhỏ, v từ 0 tới 1 */
  bar(x: number, y: number, v: number, s = 1, tint?: [number, number, number]) { this.batch.push({ z: 45, f: 'thanh.0.0', x, y, s: U * s }); if (v > 0) this.batch.push({ z: 45.1, f: 'day.0.0', x: x - 76 * U * s, y, s: U * s, sx: Math.min(1, v), tint }); }
  tint(id: string) { const a = this.actors.get(id); return a ? hex(SEATS[a.seat]!.color) : undefined; }
  /** Chuyển động của một thân trên sân 960x640. `hold` đang ôm gà. */
  move(a: Actor, b: BodyView, dt: number, hold = false) {
    // Bị húc thì vị trí nhảy một đoạn: trượt êm tới đó thay vì dịch chuyển tức thời
    const X = wx(b.x), Y = wy(b.y), far = Math.hypot(X - a.x, Y - a.y), g = far > 0.35 && far < 3 ? 1 - Math.exp(-dt * 20) : 1; a.x += (X - a.x) * g; a.y += (Y - a.y) * g;
    const sp = Math.hypot(b.vx, b.vy) * WU * 1.7, cx = Math.cos(b.f); if (a.stunT > 0) a.stunT -= dt; a.lungeT -= dt;
    if (Math.abs(cx) > 0.18 && a.stunT <= 0) a.dir = cx > 0 ? 1 : -1;
    a.tossT -= dt;
    if (a.stunT > 0) a.play(a.stunT > 0.32 ? 'hurt' : 'dizzy'); else {
      if (a.tossT > 0) a.play('toss'); else if (b.st & 1) a.play('dash'); else if (a.lungeT > 0) a.play('bump');
      else if (sp > 0.9) a.play(hold ? 'carry' : 'run'); else a.play(hold ? 'hold' : 'idle');
    }
    if (b.st & 1) { a.step -= dt; if (a.step < 0) { a.step = 0.06; this.fx.add('fx.speed', 3, a.x - Math.sign(cx || 1) * 0.5, a.y - 0.01, { h: 0.15, sx: a.dir, fps: 18, s: 0.8 }); } }
    else if (sp > 2.5) { a.step -= dt * sp; if (a.step < 0) { a.step = 1.7; this.fx.dust(a.x - Math.cos(b.f) * 0.35, a.y - 0.02, 0.4); sfx.step(); } }
  }
  /** Máy quay bám nhẹ theo mình và điểm đáng chú ý */
  follow(gx: number, gy: number) {
    const me = this.actors.get(this.me), on = me && !me.hide, sm = this.small, fx = on ? me.x * 0.6 + gx * 0.4 : gx, fy = on ? me.y * 0.6 + gy * 0.4 : gy, h = Math.max(sm ? 7.2 : 8.7, 14 / this.aspect);
    let y = 0.45 + fy * this.k * (sm ? 0.4 : 0.14); if (sm) y = Math.max((on ? this.toY(me.y) : 0) - h / 2 + 0.35, Math.min(y, this.toY(gy) + h / 2 - 3.4));
    Object.assign(this.aim, { x: fx * (sm ? 0.42 : 0.16), y, h });
  }
  bumpFx(id: string, to: string, big: boolean) {
    const a = this.actors.get(id), b = this.actors.get(to); if (!a || !b) return;
    this.fx.hit((a.x + b.x) / 2, Math.max(a.y, b.y), 0.75); b.flash = 1; b.kick(9); a.kick(-5); b.stunT = 0.5; a.lungeT = 0.2; if (Math.abs(b.x - a.x) > 0.1) a.dir = b.x > a.x ? 1 : -1; this.fx.dust(b.x, b.y, 0.8);
    this.shake = Math.max(this.shake, big ? 0.24 : 0.13); if (big || to === this.me || id === this.me) this.freeze = 0.07;
    sfx.bump(big);
  }
  private drawActor(a: Actor, dt: number, v: MatchView | null) {
    a.t += dt; a.spring(dt); a.emoT -= dt; if (a.say && (a.sayT -= dt) < 0) a.say = ''; a.flash = Math.max(0, a.flash - dt * 9); a.burnt = Math.max(0, a.burnt - dt);
    a.turn += (a.dir - a.turn) * Math.min(1, dt * 24);
    if (a.anim === 'idle') { a.blink -= dt; if (a.blink < -0.12) a.blink = 1.8 + Math.random() * 3; }
    const pod = v?.phase === 'end' || v?.phase === 'reward', base = pod ? (PODIUM[Math.max(0, this.order(v!).indexOf(a.id))] ?? 0) * U : 0;
    if (a.hop > 0 || a.vhop > 0) { a.vhop -= 26 * dt; a.hop += a.vhop * dt; if (a.hop <= 0) { a.hop = 0; a.vhop = 0; a.kick(-9); if (!a.hide) { this.fx.add('fx.dust', 5, a.x, a.y + 0.03, { h: base, s: 0.8 * a.size }); sfx.land(); } } }
    if (a.hide) return;
    const [x, y, q, d] = this.P(a.x, a.y), S = U * a.size * this.charScale * q, me = a.id === this.me, fl = this.flat ? Math.sin(this.ground.look.pitch) / 0.62 : 1;
    if (!a.drop) this.batch.push({ z: pod ? a.y - 0.005 : -40, f: 'shadow.0.0', x, y: y - base, s: S * (1 - Math.min(0.5, (a.hop + a.lift) * 0.12)), sy: fl });
    if (me && !pod && this.showRing && !a.drop) this.batch.push({ z: -39, f: 'ring.0.0', x, y, s: S * (1 + Math.sin(this.time * 5) * 0.03), sy: fl, tint: hex(SEATS[a.seat]!.color) });
    const st = a.hop > 0 ? Math.min(0.14, -a.vhop * 0.012) : 0, t = 1 - Math.min(1, a.burnt * 1.4) * 0.72;
    this.batch.push({ z: a.drop ? -20 : a.lift > 0.3 ? 56 : d, f: a.frame(), x, y: y - base - (a.hop + a.lift * 0.75 - a.drop) * q, s: S, sx: a.turn * (1 - (a.sq + st) * 0.75), sy: 1 + a.sq + st, rot: a.rot, piv: a.rot ? 90 : 0, flash: a.flash * 0.85, a: a.drop > 1.2 ? Math.max(0, 1 - (a.drop - 1.2) * 1.6) : 1, tint: t < 1 ? [t, t * 0.92, t] : undefined });
    if (a.anim === 'dizzy') for (let j = 0; j < 3; j++) { const g = this.time * 6 + (j * Math.PI * 2) / 3; this.batch.push({ z: d + (Math.sin(g) > 0 ? 0.02 : -0.02), f: 'fx.star.0', x: x + Math.cos(g) * 0.55 * a.size * q, y: y - base + (-1.55 * a.size * this.charScale + Math.sin(g) * 0.16) * q, s: S * 0.72, rot: g }); }
  }
  private decor() {
    const t = this.time, L = (x: number, y: number, s: number, p: number) => this.batch.push({ z: -60, f: 'lantern.big.0', x, y, s: U * s, rot: Math.sin(t * 1.5 + p) * 0.11 });
    for (const [x, y, s] of [[-9.2, -3.55, 0.6], [-6.55, -3.45, 0.55], [-3.7, -3.6, 0.6], [3.75, -3.6, 0.6], [6.55, -3.45, 0.55], [9.25, -3.55, 0.6], [-1.75, -4.1, 0.7], [1.75, -4.1, 0.7]] as const) L(x, y, s, x);
    const p = this.phase.split('/')[1], cheer = p === 'mg' || p === 'end' || p === 'reward' ? 8 : 4;
    ([[-9.3, 0], [-6.6, 1], [-4.35, 2], [-3.75, 0], [3.7, 1], [4.4, 0], [6.6, 2], [9.4, 1]] as const).forEach(([x, k], i) => this.batch.push({ z: -59 + i * 0.01, f: `npc${k}.cheer.${Math.floor(t * cheer + i * 1.7) % 4}`, x, y: -2.12, s: U * 0.62, tint: [0.86, 0.84, 0.95], sx: i % 2 ? 1 : -1 }));
    ([[-8.9, 0.1], [-11.2, 1.0], [8.7, 0.15], [10.9, 0.9], [-7.6, 3.9], [7.7, 3.7], [-10.6, 4.4], [10.7, 4.6]] as const).forEach(([x, y], i) => this.batch.push({ z: -58, f: `fx.flame.${Math.floor(t * 9 + i * 2) % 6}`, x, y: y - 0.5 + Math.sin(t * 1.7 + i) * 0.12, s: U * (i % 3 === 0 ? 0.95 : 0.75) }));
  }
  /** Diêm Vương sau bàn xử án */
  king(x: number, y: number, s: number, mood: string, talk: boolean) { const f = mood === 'laugh' ? 10 : mood === 'angry' ? 9 : talk ? 8 : 2.5; this.batch.push({ z: y, f: `vua.${mood}.${Math.floor(this.time * f) % 4}`, x, y: this.toY(y), s: U * s }); }
  /** Chữ bay lên tại một điểm trên sân */
  pop(text: string, icon: string, x: number | (() => readonly [number, number]), y: number, kind: 'good' | 'bad' | 'info' = 'info', delay = 0) {
    const el = document.createElement('div'); el.className = `pop ${kind}`; el.style.animationDelay = `${delay}s`;
    if (icon) { const i = document.createElement('img'); i.src = icon; i.alt = ''; el.appendChild(i); } if (text) { const b = document.createElement('b'); b.textContent = text; el.appendChild(b); }
    const place = () => { const [a, b] = typeof x === 'number' ? this.px(x, y) : this.px(...x()); el.style.left = `${a}px`; el.style.top = `${b}px`; }; place(); this.tagHost.appendChild(el);
    const t = setInterval(place, 40); setTimeout(() => { clearInterval(t); el.remove(); }, 1500 + delay * 1000);
  }
  private camera(dt: number) {
    if (this.flat) { // máy quay thật nằm ở Ground, lớp sprite đứng yên trước ống kính
      this.shake *= Math.exp(-dt * 9); const q = this.shake; this.ground.aim(this.aspect, this.time, Math.sin(this.time * 71) * q, Math.cos(this.time * 83) * q); const h = VIEW / 2, w = h * this.aspect; Object.assign(this.view, { x: 0, y: 0, h: VIEW }); Object.assign(this.cam, { left: -w, right: w, top: -h, bottom: h }); this.cam.updateProjectionMatrix(); return;
    }
    const c = this.view, a = this.aim, asp = this.aspect; let h = a.h; if (h * asp > this.bgW) h = this.bgW / asp;
    const k = 1 - Math.exp(-dt * a.speed), tx = a.x + this.pan.x, ty = a.y + this.pan.y; c.x += (tx - c.x) * k; c.y += (ty - c.y) * k; c.h += (h - c.h) * k;
    if (asp > 1) { const mx = Math.max(0, (this.bgW - c.h * asp) / 2), my = Math.max(0, (this.bgH - c.h) / 2); c.x = Math.max(-mx, Math.min(mx, c.x)); c.y = Math.max(-my - (this.small ? 1.7 : 0), Math.min(my + (a.free ? 4 : 0), c.y)); }
    this.shake *= Math.exp(-dt * 9); const q = this.shake, ox = Math.sin(this.time * 71) * q, oy = Math.cos(this.time * 83) * q;
    const hh = c.h / 2, hw = hh * asp; this.cam.left = c.x - hw + ox; this.cam.right = c.x + hw + ox; this.cam.top = c.y - hh + oy; this.cam.bottom = c.y + hh + oy; this.cam.updateProjectionMatrix();
  }
  /** Điểm chạm trên màn hình ra toạ độ lớp sprite */
  private world(x: number, y: number): [number, number] { const r = this.host.getBoundingClientRect(), s = this.view.h / this.H; return [(x - r.left - this.W / 2) * s + this.view.x, (y - r.top - this.H / 2) * s + this.view.y]; }
  /** Chạm vào sân: chọn ô, chọn người. Kéo để dời bản đồ khi đang chọn đường. */
  private bindPointer() {
    let id = -1, x0 = 0, y0 = 0, px = 0, py = 0, far = false; const h = this.host;
    h.addEventListener('pointerdown', (e) => { if (!isBoard(app.get().view?.phase) && app.get().view?.phase !== 'mg') return; id = e.pointerId; x0 = e.clientX; y0 = e.clientY; px = this.pan.x; py = this.pan.y; far = false; });
    addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const dx = e.clientX - x0, dy = e.clientY - y0; if (Math.hypot(dx, dy) > 10) far = true; if (far && this.flat) { const [a, b] = this.ground.pick(...this.world(x0, y0)), [c, d] = this.ground.pick(...this.world(e.clientX, e.clientY)); this.pan.x = Math.max(-15, Math.min(15, px + a - c)); this.pan.y = Math.max(-10, Math.min(10, py + b - d)); } });
    addEventListener('pointerup', (e) => { if (e.pointerId !== id) return; id = -1; if (!far) { const [X, Y] = this.world(e.clientX, e.clientY), v = app.get().view; if (this.flat) this.board.tap(X, Y); else if (v?.phase === 'mg') this.mg[v.mg!].tap?.(X, Y); } });
  }
  /** Tên người chơi là chữ HTML đặt theo vị trí nhân vật nên luôn nét. */
  private placeTags(v: MatchView | null) {
    for (const [k, m] of this.marks) if (m.on) m.on = false; else { m.el.remove(); this.marks.delete(k); }
    const names = v ? v.players : app.get().lobby?.members ?? [];
    for (const m of [this.tags, this.says]) for (const [id, el] of m) if (!names.some((n) => n.id === id)) { el.remove(); m.delete(id); }
    const put = (el: HTMLElement, x: number, y: number) => { el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, var(--ty, 0))`; };
    const pod = v?.phase === 'end' || v?.phase === 'reward', tour = v?.phase === 'tour', mg = v?.phase === 'mg' && ['chicken', 'coffin', 'photo'].includes(v.mg!), bare = (v?.phase === 'mg' && v.mg === 'feast') || (!!v && ['mgIntro', 'count', 'mg'].includes(v.phase) && ['brake', 'taxi', 'hide', 'odd', 'noodles'].includes(v.mg!));
    const used: [number, number][] = [];
    for (const n of names) {
      const a = this.actors.get(n.id); if (!a) continue;
      let el = this.tags.get(n.id); if (!el) { el = document.createElement('div'); this.tagHost.appendChild(el); this.tags.set(n.id, el); }
      const me = n.id === this.me, off = bare || tour || (a.hide && !a.tag) || a.hop > 0.35 || a.drop > 0, cls = `tag${me ? ' me' : mg && this.tagT <= 0 ? ' dim' : ''}${off ? ' off' : ''}`;
      if (el.className !== cls) el.className = cls; if (el.textContent !== n.name) el.textContent = n.name; el.style.setProperty('--c', SEATS[n.seat]!.color); a.tag = false;
      const [ax, ay, q] = this.P(a.x, a.y), [x, y] = this.px(ax, ay + (pod ? 0.2 : 0.14) * q); put(el, x, y);
      let s = this.says.get(n.id); if (!s && a.say) { s = document.createElement('div'); this.tagHost.appendChild(s); this.says.set(n.id, s); }
      if (s) { const c = `say${a.say && (!a.hide || this.flat) ? '' : ' off'}`; if (s.className !== c) s.className = c; const line = `${n.name}: ${a.say}`; if (a.say && s.textContent !== line) { s.textContent = line; s.style.setProperty('--c', SEATS[n.seat]!.color); } const [sx, sy] = this.px(ax, ay - (pod ? (PODIUM[Math.max(0, this.order(v!).indexOf(a.id))] ?? 0) * U : 0) - (1.66 * this.charScale * a.size + a.hop) * q); const X = Math.max(104, Math.min(this.W - 104, sx)); let Y = sy; if (a.say && (!a.hide || this.flat)) { for (const [i, j] of used) if (Math.abs(X - i) < 190 && Math.abs(Y - j) < 50) Y = j - 52; used.push([X, Y]); } put(s, X, Y); }
    }
  }
}
