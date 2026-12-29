// Vật phẩm, ô bàn cờ, ký hiệu, quan tài.
import { C, ell, Fig } from './ink.js';
const I = (fn) => () => { const f = new Fig(); fn(f); return f; };
const CR = '#FFF0DA', CRS = '#E3C3B0';
const star = (r1, r2, n = 5, x = 0, y = 0) => Array.from({ length: n * 2 }, (_, k) => { const a = (k / (n * 2)) * Math.PI * 2 - Math.PI / 2, r = k % 2 ? r2 : r1; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
const rot = (p, a, x = 0, y = 0) => p.map((q) => [x + q[0] * Math.cos(a) - q[1] * Math.sin(a), y + q[0] * Math.sin(a) + q[1] * Math.cos(a), ...q.slice(2)]);
const flame = (f, c, o = {}) => { const s = o.s ?? 1, y = o.y ?? 0; const p = f.part([[-24, 14], [-20, -10], [-6, -24], [2, -46, 1], [16, -24], [18, -14], [26, 2], [22, 24], [2, 34], [-16, 28]].map((q) => [q[0] * s, q[1] * s + y, ...q.slice(2)]), { fill: c[0], shade: c[1], hi: c[2], sh: [4, 6], line: o.line ?? 0, out: o.out ?? true }); f.inside(p, [[-11, 18], [-7, 0], [3, -12], [12, 6], [12, 20], [2, 28]].map((q) => [q[0] * s, q[1] * s + y]), c[3]); };
const MINT = ['#4FE0AC', '#2BBE94', '#8FF7D0', '#C9FFE8'], FIRE = ['#FF751E', '#E2452A', '#FFA24A', '#FFD75A'];
const coin = (f, r = 34, o = {}) => { f.part(ell(3, 3, r + 2, r + 2), { fill: '#C97A12', line: o.line ?? 0, out: o.out ?? true }); f.dot(ell(-1, 0, r, r), '#FFC22A', 6); f.dot(ell(-1, 0, r * 0.74, r * 0.74), '#F2A91C', 0); const q = r * 0.27; f.dot([[-q - 1, -q, 1], [q - 1, -q, 1], [q - 1, q, 1], [-q - 1, q, 1]], C.ink, 0, 0); };
const ticket = (f, c, a = -0.2) => { const p = [[-38, -22, 1], [38, -22, 1], [38, -8], [29, 0], [38, 8], [38, 22, 1], [-38, 22, 1], [-38, 8], [-29, 0], [-38, -8]]; f.part(rot(p, a), { fill: c[0], shade: c[1], hi: c[2], sh: [3, 6], line: 0, k: 0.12 }); for (const y of [-14, -4, 6, 15]) f.dot(rot([[15, y - 3, 1], [18, y - 3, 1], [18, y + 3, 1], [15, y + 3, 1]], a), C.ink, 0, 0); };
const heart = (s = 1, x = 0, y = 0) => [[0, 30, 1], [-28, 4], [-32, -14], [-18, -27], [0, -13, 1], [18, -27], [32, -14], [28, 4]].map((q) => [q[0] * s + x, q[1] * s + y, ...q.slice(2)]);

export const ITEM_ART = {
  dep: I((f) => { const T = (p) => rot(p, 0.6); f.part(T([[-20, -34], [0, -44], [20, -32], [22, -4], [15, 16], [17, 34], [0, 46], [-17, 35], [-14, 14], [-22, -6]]), { fill: '#FF7FA6', shade: '#D94A7E', hi: '#FFB3C9', sh: [4, 7], line: 0 }); f.dot(T([[-13, -30], [0, -37], [13, -28], [14, -4], [8, 14], [10, 32], [0, 38], [-10, 32], [-7, 14], [-14, -5]]), '#FFD0DE', 0); f.part(T([[0, -24], [5, -18], [20, 2], [15, 10], [1, -8], [-14, 10], [-20, 3], [-5, -18]]), { fill: '#5B8CFF', shade: '#3560D0', sh: [2, 4], line: 6, out: false }); }),
  phao: I((f) => { const T = (p) => rot(p, 0.35); f.part(T([[-17, -20], [17, -20], [17, 38], [-17, 38]]), { fill: '#F74431', shade: '#B9222B', hi: '#FF8566', sh: [5, 6], line: 0, k: 0.14 }); f.dot(T([[-18, -6, 1], [18, -6, 1], [18, 4, 1], [-18, 4, 1]]), C.gold, 5, 0); f.dot(T([[-18, 18, 1], [18, 18, 1], [18, 28, 1], [-18, 28, 1]]), C.gold, 5, 0); f.line(T([[0, -20], [4, -30], [-4, -36], [6, -42]]), 7, 0.8, 0.8); const [e] = T([[8, -46]]); f.part(star(15, 6, 6, e[0], e[1]).map((q) => [...q, 1]), { fill: '#FFE48A', line: 0, k: 0 }); }),
  magnet: I((f) => { const T = (p) => rot(p, 0.5); f.part(T([[-34, -30, 1], [-14, -30, 1], [-14, 4], [0, 16], [14, 4], [14, -30, 1], [34, -30, 1], [34, 8], [20, 32], [0, 38], [-20, 32], [-34, 8]]), { fill: '#F74431', shade: '#B9222B', hi: '#FF8566', sh: [4, 8], line: 0, k: 0.28 }); for (const x of [-34, 14]) f.dot(T([[x, -32, 1], [x + 20, -32, 1], [x + 20, -16, 1], [x, -16, 1]]), '#F4EDF7', 6, 0); }),
  banana: I((f) => { f.part([[-6, -38], [6, -38], [12, -16], [40, 0], [46, 16, 1], [22, 14], [10, 8], [12, 30], [2, 40, 1], [-8, 24], [-10, 8], [-26, 16], [-46, 18, 1], [-36, -2], [-14, -16]], { fill: '#FFD63A', shade: '#EFA41C', hi: '#FFF09A', sh: [4, 7], line: 0 }); f.dot([[-7, -43], [7, -43], [7, -33], [-7, -33]], '#8E5A2A', 5, 0.2); f.line([[2, -28], [4, -10], [20, 2]], 4, 0.4, 0.2, '#C97A12'); f.line([[-4, -28], [-8, -10], [-24, 4]], 4, 0.4, 0.2, '#C97A12'); }),
  shield: I((f) => { f.part([[0, -40, 1], [18, -30], [36, -28, 1], [35, 4], [20, 28], [0, 42, 1], [-20, 28], [-35, 4], [-36, -28, 1], [-18, -30]], { fill: C.mint, shade: '#2BBE94', hi: '#C9FFE8', sh: [5, 8], line: 0, k: 0.26 }); f.dot([[0, -26], [22, -18], [22, 2], [12, 18], [0, 28], [-12, 18], [-22, 2], [-22, -18]], '#FFF7EF', 5, 0.24); f.dot(ell(-7, -2, 4, 6), C.ink); f.dot(ell(8, -2, 4, 6), C.ink); f.line([[-5, 11], [1, 15], [7, 11]], 5, 0.5, 0.5); }),
  ext: I((f) => { f.part([[-18, -16], [-10, -24], [12, -24], [20, -16], [20, 38], [-18, 38]], { fill: '#F74431', shade: '#B9222B', hi: '#FF8566', sh: [6, 7], line: 0, k: 0.16 }); f.dot([[-19, 4, 1], [21, 4, 1], [21, 22, 1], [-19, 22, 1]], CR, 5, 0); f.part([[-7, -36], [9, -36], [9, -23], [-7, -23]], { fill: '#6B4A63', shade: '#45304A', sh: [2, 3], line: 6, k: 0.1 }); f.part([[-4, -44], [28, -48], [28, -39], [-4, -35]], { fill: '#B58FB0', line: 6, k: 0.1 }); f.part([[-8, -34], [-26, -30], [-34, -10], [-32, 14], [-24, 14], [-25, -8], [-18, -22], [-6, -26]], { fill: '#45304A', line: 5, sh: null }); }),
};
const W = (f) => { f.part(ell(0, 0, 37), { fill: '#6B4A63', shade: '#45304A', sh: [4, 7], line: 0 }); f.dot(ell(0, 0, 25), '#FFC537', 6); f.dot(ell(0, 0, 9), '#6B4A63', 5); for (let k = 0; k < 3; k++) { const a = k * 2.094 - 1.57; f.line([[Math.cos(a) * 9, Math.sin(a) * 9], [Math.cos(a) * 26, Math.sin(a) * 26]], 9, 1, 1); } };
export const GAME_ICONS = {
  ...ITEM_ART,
  hon: I((f) => flame(f, MINT, { y: 6 })), xu: I((f) => coin(f)),
  diem: I((f) => { ticket(f, [C.gold, '#E58F14', '#FFE995']); f.dot(rot(heart(0.42), -0.2, -11, 3), '#F74431', 5); }),
  ve: I((f) => { ticket(f, [C.mint, '#2BBE94', '#C9FFE8']); f.dot(rot(ell(0, 0, 10), 0, -11, 3), '#6B4A63', 5); f.dot(rot(ell(0, 0, 3.5), 0, -11, 3), CR); }),
  tim: I((f) => { f.part(heart(1.1), { fill: '#FF5265', shade: '#C42A45', hi: '#FF9AA0', sh: [4, 7], line: 0, k: 0.3 }); }),
  volang: I(W),
  khoa: I((f) => { f.part([[-20, -4], [-20, -26], [0, -42], [20, -26], [20, -4], [10, -4], [10, -22], [0, -30], [-10, -22], [-10, -4]], { fill: '#B58FB0', shade: '#7D5C80', sh: [2, 4], line: 0 }); f.part([[-30, -8], [30, -8], [30, 34], [-30, 34]], { fill: C.gold, shade: '#E08A1A', hi: '#FFE995', sh: [4, 7], line: 7, k: 0.12 }); f.dot(ell(0, 9, 6), C.ink); f.line([[0, 9], [0, 22]], 6, 1, 0.8); }),
  noi: I((f) => { f.part([[-38, -10], [-24, -32], [8, -34], [36, -20], [36, 6], [12, 20], [-6, 19], [-24, 34, 1], [-22, 15], [-36, 6]], { fill: CR, shade: CRS, sh: [4, 7], line: 0 }); for (const x of [-18, 0, 18]) f.dot(ell(x, -7, 5), C.ink); }),
  luat: I((f) => { f.part([[-30, -36], [30, -36], [30, 36], [-30, 36]], { fill: CR, shade: CRS, sh: [4, 6], line: 0, k: 0.1 }); for (const y of [-20, -6, 8]) f.line([[-18, y], [18, y]], 6, 0.8, 0.8, '#A5513F'); f.line([[-18, 22], [4, 22]], 6, 0.8, 0.8, '#A5513F'); }),
  noride: I((f) => { ticket(f, ['#C9A9CF', '#9B78A6', '#E3CDE8']); for (const s of [-1, 1]) f.part(rot([[-40, -7, 1], [40, -7, 1], [40, 7, 1], [-40, 7, 1]], s * 0.8), { fill: '#F74431', shade: '#B9222B', sh: [1, 4], line: 6, k: 0.1 }); }),
  taxi: I((f) => { ticket(f, [C.gold, '#E58F14', '#FFE995']); f.dot(rot(star(15, 6.5), 0, -10, 2), '#F74431', 5, 0.14); }),
  rain: I((f) => { f.part([[-38, -4], [-32, -24], [-12, -30], [4, -40], [24, -30], [38, -14], [30, 2], [-26, 4]], { fill: '#B98DBC', shade: '#83588F', hi: '#D9B6D8', sh: [4, 7], line: 0 }); for (const [x, y] of [[-20, 18], [4, 28], [24, 14]]) { f.part(ell(x, y, 10, 10), { fill: C.gold, shade: '#E08A1A', sh: [2, 3], line: 0 }); f.dot([[x - 3, y - 3, 1], [x + 3, y - 3, 1], [x + 3, y + 3, 1], [x - 3, y + 3, 1]], C.ink, 0, 0); } }),
  ran: I((f) => { f.part([[-34, 30], [-38, 16], [-22, 8], [4, 14], [14, 6], [4, -4], [-14, -8], [-20, -22], [-6, -36], [16, -36], [30, -24], [24, -12], [8, -18], [0, -14], [16, -6], [30, 6], [24, 26], [2, 32], [-16, 26]], { fill: '#7FD14A', shade: '#4C9A2C', hi: '#BDF08A', sh: [3, 6], line: 0 }); f.dot(ell(12, -28, 4, 5), C.ink); f.line([[30, -22], [42, -18]], 5, 0.9, 0.5, '#F74431'); }),
  so: I((f) => { f.part([[-32, -10], [-24, -32], [0, -40], [24, -32], [32, -10], [24, 8], [22, 24], [-22, 24], [-24, 8]], { fill: '#FFE6B4', shade: '#E7B98F', hi: '#FFF5DA', sh: [5, 8], line: 0 }); f.dot(ell(-13, -8, 9, 11), C.ink); f.dot(ell(13, -8, 9, 11), C.ink); f.dot([[0, 2], [5, 10, 1], [-5, 10, 1]], C.ink); for (const x of [-9, 0, 9]) f.line([[x, 14], [x, 25]], 5, 0.9, 0.9); }),
  he: I((f) => { for (const x of [-32, 32]) f.part(ell(x, -10, 14, 16), { fill: '#FF751E', shade: '#D14E16', sh: [3, 5], line: 0 }); f.part(ell(0, 0, 32, 34), { fill: '#FFF7EF', shade: '#DCC2E4', sh: [5, 7], line: 7 }); for (const x of [-12, 12]) { f.dot(ell(x, -9, 7, 10), '#5B8CFF'); f.dot(ell(x, -8, 3.5, 5), C.ink); } f.dot(ell(0, 4, 9, 8), '#F74431', 5); f.line([[-17, 14], [0, 24], [17, 14]], 8, 0.5, 0.5, '#C42A2C'); }),
  xe: I((f) => { f.part([[-40, -20], [-30, -34], [18, -34], [36, -18], [30, -14], [-34, -14]], { fill: C.gold, shade: '#E58F14', sh: [2, 5], line: 0, k: 0.2 }); f.part([[-38, -6], [6, -6], [12, -16], [30, -12], [40, 6], [38, 20], [-36, 20]], { fill: '#FF751E', shade: '#D14E16', hi: '#FFA766', sh: [4, 7], line: 7, k: 0.18 }); f.dot(ell(30, 2, 6), '#FFE48A', 5); for (const x of [-20, 24]) { f.part(ell(x, 22, 12), { fill: '#6B4A63', line: 6, sh: null }); f.dot(ell(x, 22, 4), CR); } }),
};
for (let n = 1; n <= 6; n++) GAME_ICONS['xx' + n] = I((f) => { f.part([[-34, -34], [34, -34], [34, 34], [-34, 34]], { fill: CR, shade: CRS, hi: '#fff', sh: [5, 8], line: 0, k: 0.12 }); const P = { 1: [[0, 0]], 2: [[-15, -15], [13, 11]], 3: [[-16, -16], [-1, -2], [14, 12]], 4: [[-15, -15], [13, -15], [-15, 11], [13, 11]], 5: [[-16, -16], [14, -16], [-1, -2], [-16, 12], [14, 12]], 6: [[-15, -17], [13, -17], [-15, -2], [13, -2], [-15, 13], [13, 13]] }[n]; for (const [x, y] of P) f.dot(ell(x, y, n === 1 ? 11 : 7), n === 1 ? '#F74431' : C.ink); });

// ---------- ký hiệu của Đứng Đúng Màu: đúng thứ tự SYMBOLS trong constants.ts ----------
export const SYM = [
  (f, o) => f.part(star(40, 18).map((q) => q), { fill: '#FFF3C4', shade: '#E8C25A', sh: [3, 6], k: 0.12, ...o }),
  (f, o) => f.part(heart(1.2), { fill: '#FFD7DC', shade: '#E88B9A', sh: [3, 6], k: 0.3, ...o }),
  (f, o) => f.part([[12, -40, 1], [-18, -30], [-34, 0], [-18, 30], [14, 38, 1], [-4, 20], [-10, 0], [-4, -22]], { fill: '#F0F3FF', shade: '#B4C0F0', sh: [3, 6], ...o }),
  (f, o) => flame(f, ['#FFE48A', '#F2B33A', '#FFF6CC', '#FF751E'], { s: 1.05, y: 6, line: o.line, out: o.out }),
  (f, o) => { const T = (p) => rot(p, -0.6); f.part(T([[-26, -8], [-40, -18], [-46, -4], [-38, 0], [-46, 6], [-38, 18], [-26, 8], [26, 8], [38, 18], [46, 6], [38, 0], [46, -4], [40, -18], [26, -8]]), { fill: '#FFFFFF', shade: '#D9B98F', sh: [3, 5], ...o }); },
  (f, o) => { f.part([[-40, -18, 1], [-20, -2], [4, -22], [30, -14], [42, 2], [28, 16], [4, 24], [-20, 6], [-40, 22, 1], [-34, 2]], { fill: '#E2F6FF', shade: '#9ED4EE', sh: [3, 6], ...o }); f.dot(ell(26, -2, 4.5), C.ink); },
  (f, o) => { f.part([[-12, 2], [12, 2], [15, 34], [-15, 34]], { fill: '#FFF3DC', shade: '#DDBFA0', sh: [3, 3], ...o, k: 0.14 }); const c = f.part([[-40, 4], [-30, -24], [0, -40], [30, -24], [40, 4], [0, 10]], { fill: '#FFC9EE', shade: '#D478B8', sh: [3, 7], ...o }); for (const [x, y, r] of [[-14, -16, 7], [12, -22, 6], [18, -4, 5]]) f.inside(c, ell(x, y, r), '#FFFFFF'); },
  (f, o) => { f.part([[-13, -8], [13, -8], [13, 36], [-13, 36]], { fill: '#FFFFFF', shade: '#BFE8D8', sh: [4, 4], ...o, k: 0.1 }); flame(f, FIRE, { s: 0.55, y: -28, line: o.line, out: o.out }); },
  (f, o) => { const e = f.part([[-44, 0, 1], [-22, -22], [0, -27], [22, -22], [44, 0, 1], [22, 22], [0, 27], [-22, 22]], { fill: '#FFFFFF', shade: '#D2C2EE', sh: [2, 5], ...o }); f.inside(e, ell(0, 0, 16), '#7A3BD0'); f.inside(e, ell(0, 0, 8), C.ink); },
];
export const SYM_ICONS = Object.fromEntries(SYM.map((s, i) => ['kh' + i, I((f) => s(f, { line: 0 }))]));

/** Gạch hình thoi của sàn 3x3. Nửa đường chéo a theo ngang; nén dọc 0,62. */
export function tile(i, color, shade) {
  const f = new Fig(), a = 262, b = a * 0.62, h = 46, sq = (p, s = 1) => p.map((q) => [q[0] * s, q[1] * s * 0.7 - 4, ...q.slice(2)]);
  f.part([[-a, 0, 1], [0, -b, 1], [a, 0, 1], [a, h, 1], [0, b + h, 1], [-a, h, 1]], { fill: shade, line: 0, k: 0 });
  f.part([[-a, 0, 1], [0, -b, 1], [a, 0, 1], [0, b, 1]], { fill: color, line: 8, k: 0 });
  const t = f.dot([[-a + 34, 0, 1], [0, -b + 21, 1], [a - 34, 0, 1], [0, b - 21, 1]], color, 0, 0); f.inside(t, [[-a + 34, 0, 1], [0, -b + 21, 1], [a - 34, 0, 1], [0, -b + 40, 1]], 'rgba(255,255,255,.28)', 0);
  const g = new Fig((x, y) => [x * 3, y * 3 * 0.74 - 4]); SYM[i](g, { line: 8, out: false }); void sq;
  for (const it of g.items) { if (it.kind === 'part') { it.out = false; if (!it.line) it.line = 8; } f.items.push(it); }
  return f;
}

// ---------- ô bàn cờ ----------
const CELL = {
  start: ['#FFF0DA', '#D9B59A', (f) => { f.part([[-34, 30], [-34, -8], [-18, -32], [0, -38], [18, -32], [34, -8], [34, 30], [18, 30], [18, -4], [0, -20], [-18, -4], [-18, 30]], { fill: C.gold, shade: '#E08A1A', sh: [3, 6], line: 7, out: false }); f.dot(ell(0, 14, 11, 17), C.mint, 0); }],
  soul: ['#A6E3C6', '#5FA98F', (f) => flame(f, MINT, { s: 1.12, y: 4, line: 8, out: false })],
  burn: ['#FF7A52', '#B83A30', (f) => flame(f, ['#FFC537', '#FF8A1E', '#FFE995', '#FFF6CC'], { s: 1.2, y: 4, line: 8, out: false })],
  toll: ['#E9566A', '#A02C48', (f) => { f.part([[-46, -14, 1], [46, -14, 1], [46, 8, 1], [-46, 8, 1]], { fill: CR, shade: CRS, sh: [0, 6], line: 8, out: false, k: 0 }); for (const x of [-34, -4, 26]) f.dot([[x, -13, 1], [x + 14, -13, 1], [x + 4, 7, 1], [x - 10, 7, 1]], '#F74431', 0, 0); for (const x of [-34, 34]) f.part([[x - 6, 8, 1], [x + 6, 8, 1], [x + 6, 32, 1], [x - 6, 32, 1]], { fill: '#6B4A63', line: 6, out: false, sh: null, k: 0 }); }],
  item: ['#E6C2EA', '#A873B4', (f) => { f.part([[-32, -8], [32, -8], [32, 34], [-32, 34]], { fill: '#FF5A38', shade: '#C42A2C', hi: '#FF9470', sh: [4, 6], line: 8, out: false, k: 0.08 }); f.dot([[-7, -8, 1], [7, -8, 1], [7, 34, 1], [-7, 34, 1]], C.gold, 4, 0); f.part([[0, -10], [-24, -14], [-28, -32], [-10, -30], [0, -16], [10, -30], [28, -32], [24, -14]], { fill: C.gold, shade: '#E08A1A', sh: [2, 4], line: 7, out: false }); }],
  shop: ['#FFB36B', '#C46A34', (f) => { f.part([[-26, 34], [-38, 10], [-26, -14], [-12, -20], [12, -20], [26, -14], [38, 10], [26, 34]], { fill: '#A5653B', shade: '#74402A', hi: '#D08D58', sh: [5, 8], line: 8, out: false }); f.part([[-14, -20], [-20, -38], [0, -32], [20, -38], [14, -20]], { fill: '#A5653B', shade: '#74402A', sh: [2, 4], line: 7, out: false }); f.dot(ell(0, 10, 15), C.gold, 6); f.dot([[-4, 6, 1], [4, 6, 1], [4, 14, 1], [-4, 14, 1]], C.ink, 0, 0); }],
  bank: ['#FFD35C', '#C98420', (f) => coin(f, 36, { line: 8, out: false })],
  event: ['#8FA8FF', '#4A5FC4', (f) => { for (const [x, y, a] of [[-13, -8, -0.35], [13, -8, 0.35], [-5, -10, -0.1], [6, -10, 0.12]]) { f.part(rot([[-4.5, -36, 1], [4.5, -36, 1], [4.5, 10, 1], [-4.5, 10, 1]], a, x, y), { fill: '#FFE6B4', shade: '#D9A36F', sh: [2, 0], line: 6, out: false, k: 0 }); f.dot(rot([[-4.5, -36, 1], [4.5, -36, 1], [4.5, -25, 1], [-4.5, -25, 1]], a, x, y), '#F74431', 0, 0); } f.part([[-24, -8], [0, -3], [24, -8], [22, 34], [0, 39], [-22, 34]], { fill: '#A5653B', shade: '#74402A', hi: '#D08D58', sh: [6, 3], line: 8, out: false, k: 0.12 }); f.part([[-23, 6], [0, 11], [23, 6], [23, 19], [0, 24], [-23, 19]], { fill: C.gold, shade: '#E08A1A', sh: [4, 3], line: 5, out: false, k: 0.12 }); }],
  trap: ['#7B4A8E', '#432358', (f) => { f.part([[-46, 14], [-40, -12], [0, -26], [40, -12], [46, 14], [0, 28]], { fill: '#B9222B', line: 8, out: false, sh: null }); for (let i = 0; i < 6; i++) { const x = -34 + i * 13.6; f.dot([[x - 7, -13 - (i === 2 || i === 3 ? 8 : 2), 1], [x + 7, -13 - (i === 2 || i === 3 ? 8 : 2), 1], [x, 4, 1]], '#FFF6DC', 5, 0); f.dot([[x - 7, 18 + (i === 2 || i === 3 ? 6 : 0), 1], [x + 7, 18 + (i === 2 || i === 3 ? 6 : 0), 1], [x, 2, 1]], '#FFF6DC', 5, 0); } }],
  trapoff: ['#A894B0', '#6B5876', (f) => { f.part([[-44, 6], [0, -8], [44, 6], [40, 18], [0, 24], [-40, 18]], { fill: '#7D6A88', shade: '#55455F', sh: [2, 5], line: 8, out: false }); for (const x of [-26, -9, 9, 26]) f.dot([[x - 6, 6, 1], [x + 6, 6, 1], [x, 16, 1]], '#D8CBDD', 4, 0); }],
};
export const CELL_TYPES = Object.keys(CELL);
export function cell(t) {
  const [top, side, icon] = CELL[t], f = new Fig(), R = 100, r = R * 0.62;
  f.part([...ell(0, 0, R, r, 0, 24).filter((q) => q[1] <= 1), ...ell(0, 20, R, r, 0, 24).filter((q) => q[1] >= 19)].sort((a, b) => Math.atan2(a[1] - 10, a[0]) - Math.atan2(b[1] - 10, b[0])), { fill: side, line: 0 });
  f.part(ell(0, 0, R, r, 0, 24), { fill: top, line: 7, out: false });
  f.items.push(...(() => { const g = new Fig(); g.part(ell(0, 0, R - 15, r - 10, 0, 24), { fill: top, line: 0, out: false }); return g.items; })());
  const rim = f.dot(ell(0, 0, R - 9, r - 6, 0, 24), 'rgba(255,255,255,.38)', 0); f.inside(rim, ell(0, 5, R - 9, r - 6, 0, 24), top);
  const g = new Fig((x, y) => [x * 1.12, y * 1.12 * 0.84 - 5]); icon(g); f.items.push(...g.items);
  return f;
}

// ---------- quan tài ----------
const CO = [['#E8483C', '#A8262F', '#FF8566'], ['#3FBF9B', '#1F7F6A', '#8FF0CF'], ['#FFC22A', '#D0821A', '#FFE98F']];
/** st: 0 đóng, 1 mở (trống trong), 2 nắp bật */
export function coffin(i, st) {
  const f = new Fig(), [W0, S, H] = CO[i], body = [[-62, 0, 1], [-98, -186, 1], [-58, -268, 1], [58, -268, 1], [98, -186, 1], [62, 0, 1]], sc = (p, k, cy = -140) => p.map((q) => [q[0] * k, (q[1] - cy) * k + cy, 1]);
  if (st) f.part(body.map((q) => [q[0] * 0.95 - (st === 2 ? 150 : 128), q[1] * 0.98 + 6, 1]).map((q) => (st === 2 ? rot([[q[0] + 130, q[1] + 60]], -0.35, -150, -50)[0].concat(1) : q)), { fill: W0, shade: S, hi: H, sh: [12, 8], line: 7, k: 0.04 });
  f.part(body, { fill: W0, shade: S, hi: H, sh: [12, 12], line: 0, k: 0.04 });
  if (st) { f.dot(sc(body, 0.84), '#2A1539', 7, 0.04); const inn = f.dot(sc(body, 0.8), '#3A1E4E', 0, 0.04); f.inside(inn, [[-120, -120], [0, -90], [120, -120], [120, 40], [-120, 40]], '#2A1539'); }
  else {
    f.dot(sc(body, 0.84), W0, 6, 0.04);
    const g = f.dot([[0, -232], [34, -214], [38, -176], [22, -152], [-22, -152], [-38, -176], [-34, -214]], '#FFF0DA', 7); void g;
    f.dot(ell(-14, -186, 9, 12), C.ink); f.dot(ell(14, -186, 9, 12), C.ink); f.line([[-14, -164], [-5, -169], [5, -163], [14, -168]], 6, 0.8, 0.8);
    f.dot(ell(0, -88, 34), '#FFF0DA', 6); f.dot(ell(0, -88, 24), S, 0); f.dot([[-9, -97, 1], [9, -97, 1], [9, -79, 1], [-9, -79, 1]], '#FFF0DA', 0, 0);
  }
  return f;
}
