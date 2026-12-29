import { type BrakeView, isBoard, type TaxiView } from '@pad/shared';
import { canPlay, hop } from '../social.ts';
import { app } from '../store.ts';
import { sfx } from '../audio.ts';
import { ref } from './ref.ts';
import type { BrakeScene } from './scenes/brake.ts';
import type { FanScene } from './scenes/fan.ts';
import type { HideScene } from './scenes/hide.ts';
import type { PortraitScene } from './scenes/portrait.ts';
import type { SealScene } from './scenes/seal.ts';
import type { ShuttleScene } from './scenes/shuttle.ts';
import type { PearlScene } from './scenes/pearl.ts';

/** Bàn phím + cần ảo gộp về một hướng. Chỉ gửi khi đổi hướng nên nhẹ mạng. */
const keys = new Set<string>(); export const stick = { x: 0, y: 0 };
let lx = 0, ly = 0, sent = 0;
const DIR: Record<string, [number, number]> = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const playing = () => { const s = app.get(); return s.screen === 'game' && s.view?.phase === 'mg'; };
export const act = (t: 'dash' | 'act') => { if (playing()) app.get().session?.send({ t }); };
/** Phanh: máy mình phản hồi ngay, gửi kèm ms tính từ lúc xe chạy để máy chủ bù trễ. */
export function brakeNow() { const m = app.get().mgv; if (!playing() || m?.k !== 'brake') return; const v = (ref.stage?.mg.brake as BrakeScene | undefined)?.brake(m as BrakeView); if (v !== null && v !== undefined) app.get().session?.send({ t: 'brake', v }); }
/** Nút giữ trên màn hình của Grab Âm Phủ: trục đang giữ (-1, 0, 1) */
export const held = { v: 0 };
let taxiAt = 0, taxiV = 0;
/** Lái: lên/xuống. Ga phanh: phải/trái. Vai nào thì chỉ gửi trục của vai đó. */
function pushTaxi() {
  const m = app.get().mgv as TaxiView | null, me = app.get().session?.me; if (m?.k !== 'taxi') return; const drive = m.car.driver === me, pedal = m.car.pedal === me; if (!drive && !pedal) return;
  let v = held.v; for (const k of keys) v += DIR[k]![drive ? 1 : 0]; v = Math.sign(v); const now = performance.now(); if (v === taxiV && (v === 0 || now - taxiAt < 95)) return;
  taxiAt = now; taxiV = v; app.get().session?.send({ t: drive ? 'steer' : 'pedal', v });
}
/** Kiệu Cưới, Đá Cầu: sang trái, sang phải từng làn; giữ nút thì đi tiếp theo nhịp */
let stepAt = 0, stepV = 0;
function pushStep() { let v = held.v; for (const k of keys) v += DIR[k]![0]; v = Math.sign(v); const now = performance.now(); if (v === stepV && (!v || now - stepAt < 95)) return; if (v && v !== stepV) sfx.step(); stepAt = now; stepV = v; app.get().session?.send({ t: 'steer', v }); }
/** Bếp: đầu bếp nhận, bỏ, giao */
export function cook(t: 'act' | 'brake' | 'dash') { const m = app.get().mgv, ss = app.get().session; if (!playing() || m?.k !== 'kitchen' || !ss || m.chef !== ss.me) return; ss.send(t === 'brake' ? { t, v: 0 } : { t }); }
/** Đừng Đánh Thức Cụ: cháu giữ nút thì nhắc máy chủ mỗi 100 ms, ngừng nhắc là tự rụt tay */
let grabAt = 0, grabV = 0;
function pushGrab() { const m = app.get().mgv, ss = app.get().session; if (m?.k !== 'grandpa' || !ss || m.king === ss.me) return; const v = held.v ? 1 : 0, now = performance.now(); if (v === grabV && (!v || now - grabAt < 95)) return; grabAt = now; grabV = v; ss.send({ t: 'hold', v }); }
/** Một nút duy nhất theo vai: J và Space làm cùng một việc */
export function roleAct(down: boolean) {
  const m = app.get().mgv, me = app.get().session?.me; if (!m || !playing()) return;
  if (m.k === 'hotpot' && down) act(m.king === me ? 'act' : 'dash'); if (m.k === 'grandpa') { if (m.king === me) { if (down) act('act'); } else { held.v = down ? 1 : 0; pushGrab(); } }
}
const ONE = (k?: string | null) => k === 'hotpot' || k === 'grandpa';
/** Đấu giá: nhớ giá vừa bấm trên máy mình để bấm nhanh không bị mất nhịp vì mạng trễ */
const want = { pid: '', v: 0 };
export function bid(f: (now: number, wallet: number) => number) {
  const m = app.get().mgv, ss = app.get().session; if (!playing() || m?.k !== 'auction' || m.stage !== 'bid' || !ss || m.wallet[ss.me] === undefined) return; if (want.pid !== m.pid) { want.pid = m.pid; want.v = m.bids[ss.me] ?? 0; }
  const w = m.wallet[ss.me]!, v = Math.max(0, Math.min(w, f(want.v, w))); if (v === want.v) return; want.v = v; ss.send({ t: 'choose', v });
}
/** Phím số cho các trò chọn */
export function pickNumber(n: number) {
  const m = app.get().mgv, ss = app.get().session; if (!playing() || !m || !ss) return;
  if (m.k === 'ferry' && n < 3) ss.send({ t: 'choose', v: n }); else if (m.k === 'feast' && n < 3) ss.send({ t: 'choose', v: n - 1 });
  else if (m.k === 'odd' && n < m.n) ss.send({ t: 'choose', v: n }); else if (m.k === 'noodles' && m.cards[n] !== undefined) ss.send({ t: 'choose', v: m.cards[n]! }); else if (m.k === 'hide') (ref.stage?.mg.hide as HideScene | undefined)?.choose(n); else if (m.k === 'pearl') (ref.stage?.mg.pearl as PearlScene | undefined)?.choose(n); else if (m.k === 'fan') (ref.stage?.mg.fan as FanScene | undefined)?.choose(n);
  else if (m.k === 'shuttle') (ref.stage?.mg.shuttle as ShuttleScene | undefined)?.choose(n);
  else if (m.k === 'portrait') { if (m.stage === 'hint' && n < 4) { sfx.click(); ss.send({ t: 'scan', v: n }); } else (ref.stage?.mg.portrait as PortraitScene | undefined)?.choose(n); }
  else if (m.k === 'kitchen' && n < 4) { sfx.click(); ss.send({ t: m.seller === ss.me ? 'choose' : 'scan', v: n }); }
}
const STILL = new Set<string>(['auction', 'fan', 'pearl', 'portrait', 'kitchen', 'seal']);
export function pushMove() {
  const mg = app.get().view?.mg; if (playing() && mg === 'taxi') { pushTaxi(); return; } if (playing() && mg === 'grandpa') { pushGrab(); return; } if (playing() && (mg === 'palanquin' || mg === 'shuttle')) { pushStep(); return; } if (mg && STILL.has(mg)) return;
  let x = stick.x, y = stick.y; for (const k of keys) { x += DIR[k]![0]; y += DIR[k]![1]; }
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  if (!playing()) { lx = ly = 0; return; }
  // Máy chủ coi như nhả nút nếu 250 ms không nghe gì, nên đang giữ thì nhắc lại mỗi 100 ms
  const now = performance.now(), hold = x !== 0 || y !== 0; if (Math.abs(x - lx) + Math.abs(y - ly) < 0.06 && !(!hold && (lx || ly)) && !(hold && now - sent > 95)) return;
  sent = now; lx = x; ly = y; app.get().session?.send({ t: 'mv', x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 });
}
export function bindKeys() {
  const typing = (e: Event) => (e.target as HTMLElement)?.tagName === 'INPUT';
  const down = (e: KeyboardEvent) => {
    if (typing(e)) return;
    if (canPlay() && !e.repeat && !e.ctrlKey && !e.metaKey) {
      const v = app.get().view, ss = app.get().session; if (e.code === 'Space') { e.preventDefault(); hop(); return; } if (e.code === 'Enter' && (e.target as HTMLElement)?.tagName !== 'BUTTON') { e.preventDefault(); app.set({ chatOpen: true }); return; }
      if (v && ss && isBoard(v.phase)) { if (e.code === 'KeyM') { app.set({ map: !app.get().map }); return; } if (e.code === 'Escape') app.set({ map: false, aim: null }); if (e.code === 'KeyJ' && (v.phase === 'order' || (v.phase === 'turn' && v.turn === ss.me))) { sfx.click(); ss.send({ t: 'roll' }); return; } }
    }
    if (e.code in DIR && playing() && app.get().view?.mg === 'auction') { const d = DIR[e.code]!; bid((v) => v + (d[0] || -d[1])); e.preventDefault(); return; }
    if (playing() && app.get().view?.mg === 'seal' && e.code in DIR) { const d = DIR[e.code]!; (ref.stage?.mg.seal as SealScene | undefined)?.nudge(d[0], d[1]); e.preventDefault(); return; }
    if (playing() && app.get().view?.mg === 'kitchen') { const t = ({ KeyA: 'act', KeyJ: 'dash', ArrowLeft: 'act', KeyD: 'brake', ArrowRight: 'brake', Space: 'dash' } as const)[e.code as 'KeyA']; if (t) { e.preventDefault(); if (!e.repeat) cook(t); return; } }
    if (playing() && app.get().view?.mg === 'shuttle' && (e.code === 'Space' || e.code === 'KeyJ')) { e.preventDefault(); if (!e.repeat) (ref.stage?.mg.shuttle as ShuttleScene | undefined)?.toggle(); return; }
    if (e.code in DIR) { keys.add(e.code); pushMove(); e.preventDefault(); }
    if (playing() && (e.code === 'Space' || e.code === 'KeyJ')) { e.preventDefault(); if (!e.repeat) { if (app.get().view?.mg === 'brake') brakeNow(); else if (ONE(app.get().view?.mg)) roleAct(true); else act(e.code === 'Space' ? 'dash' : 'act'); } }
    const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].indexOf(e.code); if (n >= 0 && !e.repeat) pickNumber(n);
  };
  const up = (e: KeyboardEvent) => { if ((e.code === 'Space' || e.code === 'KeyJ') && ONE(app.get().view?.mg)) roleAct(false); if (keys.delete(e.code)) pushMove(); };
  const clear = () => { keys.clear(); stick.x = stick.y = 0; held.v = 0; pushMove(); };
  const touch = () => { if (!app.get().touch) app.set({ touch: true }); };
  addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', clear); document.addEventListener('visibilitychange', clear); addEventListener('touchstart', touch, { passive: true });
  // Lúc trận vừa bắt đầu, gửi lại hướng đang giữ
  const un = setInterval(pushMove, 50);
  return () => { removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', clear); document.removeEventListener('visibilitychange', clear); removeEventListener('touchstart', touch); clearInterval(un); };
}
