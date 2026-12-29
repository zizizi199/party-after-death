// Gà vàng, hiệu ứng, biểu tượng, đồ trang trí.
import { C, ell, Fig, stroke } from './ink.js';
import { bend } from './chars.js';

const Y = '#FFC72E', YS = '#F0A020', YH = '#FFE07A', OR = '#FF7A1E', ORS = '#DB5514', RD = '#F23A32', RDS = '#C4232B';

/** Gà vàng nhìn 3/4 sang phải, bám theo con gà trong ảnh mẫu. w: cánh đập -1..1, l: pha chân, mad: nổi điên */
export function chicken(o) {
  const f = new Fig(bend(o)), w = o.w ?? 0, l = o.l ?? 0, face = o.face ?? 'panic', run = o.run ?? 0;
  const leg = (x, ph, back) => {
    const a = Math.sin(ph) * run, kx = x + a * 26, ky = -14 - Math.max(0, Math.cos(ph)) * run * 22, r = a < -0.3 ? -0.9 : a > 0.3 ? -0.35 : 0;
    const T = (p) => p.map(([X, Y0, c]) => { const s = Math.sin(r), k = Math.cos(r); return [kx + X * k - Y0 * s, ky + X * s + Y0 * k, ...(c ? [c] : [])]; });
    f.part([[x - 6, -46], [x + 7, -46], [kx + 5, ky + 2], [kx - 6, ky + 2]], { fill: back ? ORS : OR, shade: ORS, sh: [2, 0], line: 7, k: 0.2 });
    f.part(T([[-8, -4], [4, -7], [16, -4], [26, 0], [25, 7], [14, 6], [17, 13], [9, 16], [1, 9], [-7, 14], [-14, 10], [-9, 3]]), { fill: back ? ORS : OR, shade: ORS, sh: [1, 4], line: 7 });
  };
  leg(16, l + Math.PI, true);
  // cánh xa
  const fw = (p) => p.map(([X, Y0, c]) => { const a = -0.25 - w * 0.65, s = Math.sin(a), k = Math.cos(a); return [48 + X * k - Y0 * s, -78 + X * s + Y0 * k, ...(c ? [c] : [])]; });
  f.part(fw([[-8, -12], [20, -20], [50, -30], [64, -22], [58, -9], [46, -5, 1], [54, 0], [48, 11], [32, 12, 1], [34, 20], [22, 25], [-6, 16]]), { fill: Y, shade: YS, hi: YH, sh: [2, 7] });
  // đuôi
  f.part([[-38, -66], [-62, -88], [-80, -84], [-74, -72, 1], [-86, -66], [-78, -54], [-66, -55, 1], [-66, -44], [-40, -42]], { fill: YS, shade: '#D98412', sh: [2, 5] });
  // mào
  const cb = f.part([[2, -140], [-14, -146], [-22, -158], [-10, -168], [2, -163, 1], [0, -180], [14, -192], [28, -180], [30, -170, 1], [40, -184], [54, -178], [58, -158], [50, -136], [26, -134]], { fill: RD, shade: RDS, sh: [4, 7] });
  f.inside(cb, ell(12, -180, 5, 7), '#FF6A55');
  const b = f.part([[-50, -58], [-34, -84], [-8, -104], [6, -130], [28, -146], [52, -142], [64, -120], [62, -94], [58, -64], [44, -40], [14, -28], [-20, -30], [-42, -42]], { fill: Y, shade: YS, hi: YH, sh: [8, 14] });
  void b;
  for (const p of [[[4, -108], [12, -104], [17, -107]], [[6, -98], [14, -95], [20, -99]], [[-8, -52], [0, -46], [8, -50]], [[16, -44], [24, -40], [31, -45]]]) f.line(p, 6, 0.3, 0.2, '#C9701A');
  leg(-6, l, false);
  // yếm
  f.part([[42, -92], [32, -84], [32, -70], [44, -66], [52, -74, 1], [58, -64], [68, -68], [68, -84], [58, -94]], { fill: RD, shade: RDS, sh: [3, 5], out: false, line: 8 });
  // mắt
  const ex = 34, ey = -122;
  f.dot(ell(66, -124, 13, 15), '#FFF6DC', 8); f.dot(ell(ex, ey, 20, 21), '#FFF6DC', 8);
  if (face === 'mad') {
    f.dot(ell(ex + 5, ey + 2, 6, 7), '#D3142A'); f.dot(ell(69, -121, 5, 6), '#D3142A');
    f.line([[ex - 22, ey - 20], [ex, ey - 15], [ex + 20, ey - 3]], 13, 0.5, 0.5); f.line([[54, -128], [66, -139], [80, -144]], 12, 0.5, 0.5);
  } else if (face === 'calm') { f.dot(ell(ex + 6, ey, 7, 8), C.ink); f.dot(ell(69, -124, 5, 6), C.ink); f.dot([[ex - 23, ey - 23, 1], [ex + 23, ey - 23, 1], [ex + 22, ey - 5, 1], [ex - 22, ey - 5, 1]], YS, 0); f.line([[ex - 20, ey - 5], [ex, ey - 6], [ex + 20, ey - 5]], 7, 0.7, 0.7); }
  else { f.dot(ell(ex + 6, ey + 1, 5, 6), C.ink); f.dot(ell(71, -122, 4, 5), C.ink); }
  // mỏ
  const op = o.beak ?? 1;
  f.part([[48, -112], [62, -122], [84, -122], [98, -113], [92, -106, 1], [84, -100], [88, -90 + op * 6], [80, -84 + op * 10], [62, -84 + op * 7], [50, -96]], { fill: '#FFAE22', shade: '#E07C12', hi: '#FFD35C', sh: [3, 6], out: true, line: 8 });
  if (op > 0.2) { const m = f.dot([[62, -103], [74, -112], [92, -108, 1], [82, -102], [80, -90 + op * 6], [70, -90 + op * 5]], C.ink); f.inside(m, ell(72, -90 + op * 5, 8, 7), RDS); } else f.line([[58, -101], [76, -103], [94, -110]], 6, 0.3, 0.4);
  // cánh gần
  const nw = (p) => p.map(([X, Y0, c]) => { const a = -0.3 - w * -0.42 * -1 + 0.02, s = Math.sin(a), k = Math.cos(a); return [6 + X * k - Y0 * s, -76 + X * s + Y0 * k, ...(c ? [c] : [])]; });
  f.part(nw([[4, -20], [-24, -46], [-46, -76], [-60, -74], [-62, -58], [-52, -40, 1], [-74, -46], [-86, -34], [-74, -18], [-62, -14, 1], [-76, -8], [-74, 6], [-54, 10], [-44, 9, 1], [-44, 18], [-24, 22], [0, 12]]), { fill: Y, shade: YS, hi: YH, sh: [3, 8] });
  f.items.push({ kind: 'part', path: (() => { const p = new Path2D(), q = f.tf(8, -78); p.arc(q[0], q[1], 16, 0, 7); return p; })(), fill: Y, line: 0, out: false, extra: [], sh: null });
  f.line(nw([[-50, -22], [-38, -16], [-30, -12]]), 6, 0.3, 0.3, '#C9701A');
  return f;
}

const puff = (f, x, y, r, a = 0) => f.part(ell(x, y, r, r * 0.92, a, 8), { fill: '#FFF1D6', shade: '#E3C3B0', sh: [r * 0.12, r * 0.22], line: 0 });
const at0 = () => new Fig();
/** Hiệu ứng, mỗi mục là danh sách khung hình. */
export const FX = {
  dust: [0, 1, 2, 3, 4].map((i) => () => {
    const f = at0(), k = [0.7, 1, 1.05, 0.8, 0.45][i], s = [0, 6, 12, 17, 21][i];
    for (const [x, y, r] of [[-26 - s, -14, 20], [2, -20 - s * 0.6, 26], [28 + s, -12, 18]]) puff(f, x, y - s * 0.4, r * k);
    for (const [x, y, r] of [[-26 - s, -14, 20], [2, -20 - s * 0.6, 26], [28 + s, -12, 18]]) f.line([[x - r * k * 0.4, y - s * 0.4 + r * k * 0.35], [x, y - s * 0.4 + r * k * 0.5], [x + r * k * 0.4, y - s * 0.4 + r * k * 0.25]], 5 * k, 0.3, 0.2);
    return f;
  }),
  hit: [0, 1, 2, 3].map((i) => () => {
    const f = at0(), R = [52, 78, 88, 92][i], r = [26, 34, 52, 76][i], p = [];
    for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2 + 0.1, q = k % 2 ? r : R * (0.82 + 0.22 * Math.sin(k * 5.1)); p.push([Math.cos(a) * q, Math.sin(a) * q * 0.9, 1]); }
    if (i < 3) { f.part(p, { fill: '#FFF6DC', k: 0, line: 0 }); f.dot(p.map(([x, y]) => [x * 0.62, y * 0.62, 1]), '#FFC537', 0, 0); f.dot(p.map(([x, y]) => [x * 0.34, y * 0.34, 1]), '#FF751E', 0, 0); }
    else for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; f.part([[Math.cos(a) * 66, Math.sin(a) * 60, 1], [Math.cos(a + 0.09) * 84, Math.sin(a + 0.09) * 76, 1], [Math.cos(a) * 96, Math.sin(a) * 86, 1], [Math.cos(a - 0.09) * 84, Math.sin(a - 0.09) * 76, 1]], { fill: '#FFF6DC', k: 0.1, line: 0 }); }
    return f;
  }),
  speed: [0, 1, 2].map((i) => () => { const f = at0(); for (const [y, l, o] of [[-70, 90, 0], [-42, 120, 14], [-14, 74, -8]]) { const L = l * [0.7, 1, 0.55][i], x = -o - i * 14; f.part([[x, y - 4], [x - L * 0.5, y - 5], [x - L, y, 1], [x - L * 0.5, y + 4], [x, y + 4]], { fill: '#FFF0DA', line: 0 }); } return f; }),
  sweat: [0, 1].map((i) => () => { const f = at0(), k = i * 8; for (const [x, y, a] of [[26 + k, -16 - k, -0.7], [34 + k * 1.2, 8, -0.1], [8 + k * 0.4, -36 - k, -1.25]]) { const c = Math.cos(a), s = Math.sin(a), T = (p) => p.map(([X, Y0, q]) => [x + X * c - Y0 * s, y + X * s + Y0 * c, ...(q ? [q] : [])]); const d = f.part(T([[-16, 0, 1], [2, -7], [13, -5], [16, 2], [9, 8], [0, 5]]), { fill: '#FFFDF8', shade: '#CFE6F5', sh: [1, 4], line: 0 }); void d; } return f; }),
  star: [0].map(() => () => { const f = at0(), p = []; for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, r = k % 2 ? 11 : 24; p.push([Math.cos(a) * r, Math.sin(a) * r]); } f.part(p, { fill: '#FFD34A', shade: '#EE9A12', sh: [3, 5], line: 0, k: 0.16 }); return f; }),
  feather: [0].map(() => () => { const f = at0(); f.part([[0, 34, 1], [-7, 16], [-18, 2], [-17, -10, 1], [-22, -20], [-12, -36], [6, -44, 1], [18, -28], [19, -12], [12, -8, 1], [16, 4], [7, 18]], { fill: '#FFD84E', shade: '#F0A020', hi: '#FFF0A8', sh: [5, 6], line: 0 }); f.line([[0, 32], [-3, 8], [2, -26]], 4, 0.7, 0.2, '#D9820F'); return f; }),
  flame: [0, 1, 2, 3, 4, 5].map((i) => () => {
    const f = at0(), a = (i / 6) * Math.PI * 2, s = Math.sin(a) * 7, c = Math.cos(a) * 4;
    const o = f.part([[-24, -26], [-20 + s * 0.3, -48], [-6 + s, -66 - c], [2 + s * 1.5, -92 - c, 1], [16 + s, -66], [18, -56 + c], [26, -40], [24, -16], [4, -3], [-16, -8]], { fill: '#4FE0AC', shade: '#2BBE94', hi: '#8FF7D0', sh: [4, 6], line: 0 });
    f.inside(o, [[-12, -20], [-8, -36], [2 + s * 0.6, -54], [12, -34], [14, -18], [2, -10]], '#C9FFE8'); return f;
  }),
  coin: [1, 0.72, 0.3, 0.72].map((k, i) => () => {
    const f = at0(), th = 9, m = i === 3 ? -1 : 1;
    f.part(ell(th * 0.5 * m, 2, 34 * k + 4, 36), { fill: '#C97A12', line: 0 }); const d = f.part(ell(-th * 0.4 * m, 0, 34 * k + 1, 35), { fill: '#FFC22A', shade: '#EC9A14', hi: '#FFE48A', sh: [3, 5], hh: [3, 4], line: 6 }); void d;
    if (k > 0.5) { const x = -th * 0.4 * m, q = 10 * k; f.dot([[x - q, -10, 1], [x + q, -10, 1], [x + q, 10, 1], [x - q, 10, 1]], C.ink, 0, 0); f.dot([[x - q + 4 * k, -6, 1], [x + q, -6, 1], [x + q, 10, 1], [x - q + 4 * k, 10, 1]], '#7A3B8E', 0, 0); }
    return f;
  }),
  pull: [0].map(() => () => { const f = at0(); f.part([[-52, -16, 1], [6, -16, 1], [6, -38, 1], [60, 0, 1], [6, 38, 1], [6, 16, 1], [-52, 16, 1]], { fill: '#F74431', shade: '#B9222B', hi: '#FF8566', sh: [4, 8], line: 0, k: 0.06 }); return f; }),
  fire: [0, 1, 2, 3, 4, 5].map((i) => () => { const f = at0(), a = (i / 6) * Math.PI * 2, s = Math.sin(a) * 8, c = Math.cos(a) * 5; const o = f.part([[-34, -14], [-30 + s * 0.3, -40], [-22 + s * 0.5, -58 + c, 1], [-12 + s * 0.4, -44], [0 + s, -92 - c, 1], [14 + s * 0.6, -50], [24 + s * 0.4, -66 + c, 1], [32, -38], [32, -12], [0, 0]], { fill: '#FF751E', shade: '#E2452A', hi: '#FFA24A', sh: [4, 6], line: 0 }); f.inside(o, [[-18, -8], [-14, -26], [-4 + s * 0.4, -52, 1], [8, -28], [18, -10], [0, 2]], '#FFD75A'); return f; }),
  splash: [0, 1, 2, 3].map((i) => () => { const f = at0(), k = [0.6, 1, 1.15, 1.2][i], y = [0, -26, -34, -20][i]; for (const [x, h, w] of [[-44, 40, 15], [-18, 70, 17], [14, 78, 18], [42, 44, 15]]) { const X = x * k, H = h * [0.7, 1, 0.8, 0.4][i]; f.part([[X - w * 0.7, y * 0.3], [X - w * 0.5 + x * 0.1, y - H * 0.6], [X + x * 0.3, y - H, 1], [X + w * 0.6 + x * 0.1, y - H * 0.5], [X + w * 0.7, y * 0.3]], { fill: '#8E6BE0', shade: '#5B3AB0', hi: '#C9B4FF', sh: [3, 6], line: 0 }); } if (i < 3) f.part(ell(0, 2, 58 * k, 17 * k), { fill: '#6F4CC8', shade: '#4F2A93', sh: [2, 5], line: 0 }); return f; }),
  hoi: [0].map(() => () => { const f = at0(); f.part([[-22, -58], [-14, -78], [6, -84], [24, -72], [24, -52], [10, -38], [8, -26], [-8, -26], [-8, -42], [6, -56], [6, -64], [-4, -64], [-8, -56]], { fill: '#FFF0DA', shade: '#E3C3B0', sh: [3, 5], line: 0 }); f.part(ell(0, -8, 10, 9), { fill: '#FFF0DA', shade: '#E3C3B0', sh: [2, 4], line: 0 }); return f; }),
  steam: [0, 1, 2].map((i) => () => { const f = at0(), k = [0.8, 1, 0.7][i]; for (const [x, y, r] of [[0, 0, 24], [-20, -8, 17], [18, -12, 15]]) puff(f, x * (1 + i * 0.25), y - i * 5, r * k); return f; }),
};

/** Khán giả ma bạc hà. v: 0 thường, 1 nón lá, 2 bé. */
export function npc(v, i) {
  const a = (i / 4) * Math.PI * 2, up = Math.max(0, Math.sin(a)) * 16, sq = Math.sin(a) < -0.3 ? 0.9 : 1, f = new Fig((x, y) => [x / sq, y * sq - up]), M = '#9FEBCB', S = '#63C9A6', w = Math.sin(a) * 5;
  const hand = (s) => f.part([[s * 30, -58], [s * 46, -84 - w * 2], [s * 58, -88 - w * 2], [s * 62, -76 - w * 2], [s * 50, -56], [s * 36, -40]], { fill: M, shade: S, sh: [3, 6], line: 5 });
  hand(-1); hand(1);
  f.part([[-36, -70], [-26, -108], [2, -120], [30, -106], [38, -68], [42, -22], [30, -4 + w * 0.5], [14, -12], [0, -2 - w * 0.5], [-16, -12], [-30, -3 + w * 0.5], [-42, -22]], { fill: M, shade: S, hi: '#CFFFE9', sh: [6, 10], line: 5 });
  f.dot(ell(-8, -82, 5, 8), C.ink); f.dot(ell(16, -82, 5, 8), C.ink);
  if (v === 2) f.dot(ell(4, -60, 7, 9), C.ink); else { const m = f.dot([[-10, -66, 1], [4, -62], [18, -67, 1], [13, -52], [4, -48], [-5, -52]], C.ink); f.inside(m, ell(4, -48, 8, 6), '#FF5260'); }
  if (v === 1) { f.part([[-62, -96, 1], [-30, -116], [2, -146, 1], [36, -116], [66, -94, 1], [30, -86], [2, -84], [-30, -87]], { fill: '#FFCB86', shade: '#E09A5C', sh: [4, 7], line: 5, k: 0.2 }); f.line([[2, -142], [-14, -112], [-22, -92]], 4, 0.3, 0.3, '#C97F48'); f.line([[2, -142], [20, -112], [30, -92]], 4, 0.3, 0.3, '#C97F48'); }
  return f;
}
export function lantern(big) {
  const f = new Fig(), R = big ? 1 : 1;
  f.part([[-3, -4], [3, -4], [3, 14], [-3, 14]], { fill: C.ink, line: 0, k: 0.1 });
  f.part([[-14, 10], [14, 10], [14, 20], [-14, 20]], { fill: C.gold, shade: '#E08A1A', sh: [2, 4], line: 6, k: 0.1 });
  f.part([[-7, 82], [7, 82], [10, 118], [-10, 118]], { fill: C.orange, shade: '#C94A1C', sh: [2, 3], line: 6, k: 0.1 });
  const b = f.part([[-26, 20], [26, 20], [46, 48], [26, 76], [-26, 76], [-46, 48]], { fill: '#FF5B2C', shade: '#D8382A', hi: '#FF8A4A', sh: [6, 7], line: 6 });
  f.inside(b, [[-16, 34], [12, 34], [14, 58], [-14, 60]], '#FFC04A'); f.inside(b, [[-10, 39], [6, 39], [7, 52], [-8, 53]], '#FFE59A');
  f.line([[-14, 21], [-24, 48], [-14, 75]], 4, 0.5, 0.5, '#B32B27'); f.line([[14, 21], [24, 48], [14, 75]], 4, 0.5, 0.5, '#B32B27');
  f.part([[-15, 75], [15, 75], [14, 85], [-14, 85]], { fill: C.gold, shade: '#E08A1A', sh: [2, 4], line: 6, k: 0.1 }); void R;
  return f;
}

/** Biểu tượng giao diện, khung 96x96, tâm (0,0). */
const I = (fn) => () => { const f = new Fig(); fn(f); return f; };
export const ICONS = {
  coin: I((f) => { const g = FX.coin[0](); f.items = g.items; }),
  clock: I((f) => { f.part([[-10, -40], [10, -40], [9, -28], [-9, -28]], { fill: C.orange, line: 7, k: 0.1 }); f.part(ell(0, 4, 32), { fill: C.orange, shade: '#CC4E12', sh: [3, 6], line: 7 }); f.dot(ell(0, 4, 21), '#FFF3DC', 6); f.line([[0, 6], [0, -10]], 7, 1, 1); f.line([[0, 6], [11, 11]], 7, 1, 1); }),
  dash: I((f) => { for (const [y, l] of [[-14, 26], [4, 34], [22, 20]]) f.part([[-14, y - 5], [-14 - l * 0.6, y - 4], [-18 - l, y, 1], [-14 - l * 0.6, y + 4], [-14, y + 5]], { fill: '#FFF0DA', line: 0 }); f.part([[-10, -30], [14, -30], [14, -8], [36, 0], [42, 16], [38, 28], [-10, 28]], { fill: '#FF5A3C', shade: '#C52A2E', hi: '#FF9A6C', sh: [4, 7], line: 0, k: 0.2 }); f.dot([[-12, 20], [42, 18], [42, 32], [-12, 32]], '#FFF3DC', 6, 0.1); f.line([[14, -8], [4, -4]], 5, 0.9, 0.3); f.line([[22, -5], [13, 1]], 5, 0.9, 0.3); }),
  bump: I((f) => { const r = []; for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, q = k % 2 ? 26 : 44; r.push([Math.cos(a) * q, Math.sin(a) * q, 1]); } f.part(r, { fill: C.gold, k: 0, line: 0 }); f.part([[-26, -12], [-14, -22], [6, -24], [22, -16], [27, 2], [20, 18], [0, 22], [-20, 18], [-28, 4]], { fill: '#FFF7EF', shade: '#DCC2E4', sh: [3, 7], line: 7 }); for (const y of [-9, 1, 11]) f.line([[24, y], [8, y - 1]], 5, 0.9, 0.3); f.line([[-10, 4], [0, -2], [8, -12]], 6, 0.4, 0.7); }),
  grab: I((f) => { f.part([[-22, 34], [-30, 8], [-38, -8], [-28, -16], [-18, -4, 1], [-18, -34], [-6, -36], [-3, -10, 1], [0, -40], [12, -39], [12, -9, 1], [18, -32], [29, -28], [26, 6], [20, 34]], { fill: '#FFF7EF', shade: '#DCC2E4', sh: [4, 7], line: 0 }); f.line([[-10, 10], [2, 4], [16, 8]], 5, 0.4, 0.4); }),
  toss: I((f) => { f.part([[-38, 26], [-30, -6], [-6, -22], [-10, -38, 1], [38, -16, 1], [4, 14, 1], [0, -2], [-16, 6], [-22, 28]], { fill: '#65EDBE', shade: '#2BBE94', hi: '#B9FFE3', sh: [3, 7], line: 0, k: 0.22 }); }),
  crown: I((f) => { const p = f.part([[-36, 24], [-40, -16, 1], [-18, 0], [0, -32, 1], [18, 0], [40, -16, 1], [36, 24], [0, 29]], { fill: C.gold, shade: '#E58F14', hi: '#FFE995', sh: [4, 8], line: 0, k: 0.16 }); void p; for (const [x, y] of [[-40, -18], [0, -34], [40, -18]]) f.part(ell(x, y, 7), { fill: C.red, line: 6 }); f.dot(ell(0, 12, 6, 7), C.red, 5); }),
  play: I((f) => { f.part([[-20, -32, 1], [34, 0, 1], [-20, 32, 1]], { fill: '#FFF0DA', shade: '#E3C3B0', sh: [3, 6], line: 0, k: 0.12 }); }),
  again: I((f) => { const p = []; for (let i = 0; i <= 10; i++) { const a = -0.6 + (i / 10) * 4.9; p.push([Math.cos(a) * 32, Math.sin(a) * 32]); } for (let i = 10; i >= 0; i--) { const a = -0.6 + (i / 10) * 4.9; p.push([Math.cos(a) * 18, Math.sin(a) * 18]); } p[0].push(1); p[10].push(1); p[11].push(1); p[21].push(1); f.part(p, { fill: '#FFF0DA', shade: '#E3C3B0', sh: [2, 5], line: 0 }); f.part([[-4, -46, 1], [26, -26, 1], [-6, -6, 1]], { fill: '#FFF0DA', shade: '#E3C3B0', sh: [2, 5], line: 0, k: 0.1 }); }),
  link: I((f) => { for (const s of [-1, 1]) f.part(ell(13 * s, -13 * -s, 24, 15, -0.78).concat(), { fill: '#FFF0DA', shade: '#E3C3B0', sh: [2, 4], line: 7 }); for (const s of [-1, 1]) f.dot(ell(13 * s, 13 * s, 12, 4.5, -0.78), C.ink); }),
  sound: I((f) => { f.part([[-34, -12, 1], [-16, -12, 1], [4, -30, 1], [4, 30, 1], [-16, 12, 1], [-34, 12, 1]], { fill: '#FFF0DA', shade: '#E3C3B0', sh: [3, 5], line: 0, k: 0.1 }); for (const r of [16, 30]) { const p = []; for (let i = 0; i <= 6; i++) { const a = -0.8 + i * 0.267; p.push([8 + Math.cos(a) * r, Math.sin(a) * r]); } f.items.push({ kind: 'line', path: stroke(p, 15, 0.8, 0.8), fill: C.ink }, { kind: 'line', path: stroke(p, 7, 0.7, 0.7), fill: '#FFF0DA' }); } }),
  mute: I((f) => { f.part([[-34, -12, 1], [-16, -12, 1], [4, -30, 1], [4, 30, 1], [-16, 12, 1], [-34, 12, 1]], { fill: '#C9A9CF', shade: '#9B78A6', sh: [3, 5], line: 0, k: 0.1 }); for (const s of [-1, 1]) f.items.push({ kind: 'line', path: stroke([[14, -12 * s], [38, 12 * s]], 17, 0.9, 0.9), fill: C.ink }, { kind: 'line', path: stroke([[14, -12 * s], [38, 12 * s]], 8, 0.9, 0.9), fill: C.red }); }),
  back: I((f) => { f.part([[34, -11, 1], [2, -11, 1], [2, -32, 1], [-38, 0, 1], [2, 32, 1], [2, 11, 1], [34, 11, 1]], { fill: '#FFF0DA', shade: '#E3C3B0', sh: [3, 5], line: 0, k: 0.08 }); }),
  rotate: I((f) => { f.part([[-20, -36], [20, -36], [20, 36], [-20, 36]], { fill: '#432358', shade: '#2B1638', sh: [3, 5], line: 0, k: 0.12 }); f.dot([[-13, -26], [13, -26], [13, 24], [-13, 24]], C.mint, 4, 0.08); }),
  check: I((f) => { f.part([[-36, 0, 1], [-22, -14, 1], [-8, 2, 1], [24, -32, 1], [38, -18, 1], [-8, 30, 1]], { fill: C.mint, shade: '#2BBE94', hi: '#C9FFE8', sh: [3, 6], line: 0, k: 0.06 }); }),
  chicken: I((f) => { const g = chicken({ face: 'panic', w: 0.9, sx: 0.4, sy: 0.4, dx: -4 }); f.items = g.items; f.shift = [0, 38]; }),
};
