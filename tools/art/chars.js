// Boo, Mochi, Bones, Devil. Gốc toạ độ ở giữa hai chân, y âm là lên. Tất cả nhìn 3/4 sang phải.
import { C, ell, Fig } from './ink.js';

const lerp = (a, b, t) => a + (b - a) * t;
/** Biến dạng cả thân: co giãn quanh chân, nghiêng theo chiều cao, nhún lên xuống. */
export const bend = (o) => (x, y) => {
  const h = Math.max(0, -y) / 200, X = x * (o.sx ?? 1), Y = y * (o.sy ?? 1);
  const lx = (o.lean ?? 0) * 90 * Math.pow(h, 1.25), a = o.rot ?? 0;
  const px = X + lx, py = Y - (o.up ?? 0), cy = -100;
  return [px * Math.cos(a) - (py - cy) * Math.sin(a) + (o.dx ?? 0), cy + px * Math.sin(a) + (py - cy) * Math.cos(a)];
};

// ---------- mặt ----------
function eyeOpen(f, x, y, rx, ry, px, py, pr = 6.5, lid = 0) {
  const e = f.dot(ell(x, y, rx, ry), '#FFF6DC', 7);
  f.inside(e, ell(x + px * rx * 0.62, y + py * ry * 0.62, pr, pr * 1.08), C.ink);
  if (lid) { const w = rx + 6, l = lid > 0; f.inside(e, [[x - w, y - ry - 9, 1], [x + w, y - ry - 9, 1], [x + w, y - ry * (l ? 0.05 : 0.75), 1], [x - w, y - ry * (l ? 0.8 : 0.0), 1]], C.ink); f.line([[x - rx - 5, y - ry * (l ? 1.0 : 0.2)], [x, y - ry * 0.55], [x + rx + 5, y - ry * (l ? 0.15 : 1.0)]], 11, 0.5, 0.5); }
}
/** Mắt cười nhắm tít: nét cọ cong có đuôi xơ như ảnh mẫu. */
const eyeArc = (f, x, y, w, t = 0) => { f.line([[x - w, y + 6 + t], [x - w * 0.35, y - 5], [x + w * 0.4, y - 4], [x + w, y + 7 - t]], 10, 0.55, 0.45); f.line([[x - w - 1, y - 2 + t], [x - w * 0.5, y - 3]], 5, 0.4, 0.3); };
const eyeSqueeze = (f, x, y, w, s) => { f.line([[x - w * s, y - 11], [x + w * s, y + 1]], 10, 0.6, 0.6); f.line([[x + w * s, y], [x - w * s, y + 12]], 10, 0.6, 0.6); };
const eyeSpiral = (f, x, y, r, a) => { f.dot(ell(x, y, r, r * 1.05), '#FFF6DC', 7); const p = []; for (let i = 0; i <= 16; i++) { const t = i / 16, g = a + t * 11; p.push([x + Math.cos(g) * r * 0.78 * t, y + Math.sin(g) * r * 0.78 * t]); } f.line(p, 5, 0.6, 0.6); };
const eyeSad = (f, x, y, w) => { f.line([[x - w, y - 2], [x - w * 0.3, y + 6], [x + w * 0.4, y + 6], [x + w, y - 1]], 9, 0.5, 0.5); };
const blush = (f, x, y, c = '#FF8C90', d = '#F0606C', s = 1) => { const p = f.dot(ell(x, y, 13 * s, 6.5 * s, -0.12), d); f.inside(p, ell(x - 1, y - 2, 13 * s, 6.5 * s, -0.12), c); };
const brow = (f, x, y, w, t) => f.line([[x - w, y + t], [x, y - 3], [x + w, y - t]], 9, 0.5, 0.35);

function mouth(f, kind, x, y, s = 1, fang = 0) {
  const T = '#FF5260', D = '#D93A50';
  if (kind === 'O') { const m = f.dot([[x + 6 * s, y - 24 * s], [x + 24 * s, y - 8 * s], [x + 18 * s, y + 18 * s], [x - 2 * s, y + 25 * s], [x - 19 * s, y + 16 * s], [x - 15 * s, y - 8 * s]], C.ink, 3); f.inside(m, ell(x - 1 * s, y + 13 * s, 14 * s, 16 * s, 0.1), D); f.inside(m, ell(x - 2 * s, y + 18 * s, 15 * s, 15 * s, 0.1), T); }
  else if (kind === 'laugh') {
    const m = f.dot([[x - 36 * s, y - 12 * s, 1], [x - 4 * s, y - 10 * s], [x + 36 * s, y - 24 * s, 1], [x + 36 * s, y + 4 * s], [x + 18 * s, y + 27 * s], [x - 10 * s, y + 20 * s], [x - 28 * s, y + 4 * s]], C.ink, 4);
    f.inside(m, ell(x + 10 * s, y + 18 * s, 24 * s, 19 * s, -0.15), D); f.inside(m, ell(x + 9 * s, y + 22 * s, 23 * s, 18 * s, -0.15), T);
    if (fang) for (const [a, b] of [[-24, -13], [18, -18]]) f.dot([[x + a * s, y + b * s, 1], [x + (a + 15) * s, y + (b - 2) * s, 1], [x + (a + 9) * s, y + (b + 14) * s, 1]], '#FFF6DC');
  } else if (kind === 'grin') { f.line([[x - 22 * s, y - 6 * s], [x - 6 * s, y + 5 * s], [x + 10 * s, y + 4 * s], [x + 24 * s, y - 9 * s]], 8, 0.4, 0.3); if (fang) f.dot([[x + 8 * s, y + 3 * s, 1], [x + 18 * s, y - 2 * s, 1], [x + 15 * s, y + 11 * s, 1]], '#FFF6DC', 5); }
  else if (kind === 'grit') { const m = f.dot([[x - 26 * s, y - 8 * s], [x + 24 * s, y - 14 * s], [x + 28 * s, y + 4 * s], [x - 22 * s, y + 13 * s]], '#FFF6DC', 8); m.k = 0.2; f.line([[x - 24 * s, y + 3 * s], [x + 26 * s, y - 5 * s]], 4, 0.8, 0.8); for (const k of [-10, 3, 15]) f.line([[x + k * s, y - 10 * s], [x + (k + 1) * s, y + 8 * s]], 4, 0.8, 0.8); }
  else if (kind === 'wavy') f.line([[x - 24 * s, y + 4], [x - 12 * s, y - 5], [x, y + 5], [x + 12 * s, y - 5], [x + 24 * s, y + 3]], 8, 0.5, 0.5);
  else if (kind === 'cry') { const m = f.dot([[x - 28 * s, y + 16 * s], [x - 20 * s, y - 6 * s], [x + 4 * s, y - 15 * s], [x + 26 * s, y - 8 * s], [x + 32 * s, y + 13 * s, 1], [x + 14 * s, y + 7 * s], [x - 8 * s, y + 9 * s]], C.ink, 5); f.inside(m, ell(x + 2 * s, y + 12 * s, 19 * s, 13 * s), T); }
  else if (kind === 'small') f.line([[x - 11 * s, y - 2], [x, y + 4], [x + 11 * s, y - 3]], 7, 0.4, 0.4);
}
/** Cặp mắt + miệng theo cảm xúc, dùng chung cho Boo, Mochi, Devil. */
function face(f, e, g, t = 0) {
  const { a, b, m } = g; // mắt gần, mắt xa, miệng
  const [ax, ay, ar] = a, [bx, by, br] = b;
  const open = (px, py, pr, lid) => { eyeOpen(f, ax, ay, ar, ar * 1.03, px, py, pr, lid); eyeOpen(f, bx, by, br, br * 1.2, px - 0.25, py, pr, lid ? -lid : 0); };
  if (e === 'idle') { open(0.55, 0.05, 7.5); mouth(f, 'small', m[0], m[1] - 6, g.ms, g.fang); }
  if (e === 'blink') { f.line([[ax - ar, ay], [ax, ay + 6], [ax + ar, ay]], 8, 0.4, 0.4); f.line([[bx - br, by], [bx, by + 6], [bx + br, by]], 8, 0.4, 0.4); mouth(f, 'small', m[0], m[1] - 6, g.ms); }
  if (e === 'go') { open(0.75, 0.1, 7.5); brow(f, ax - 2, ay - ar - 7, 15, -5); brow(f, bx + 2, by - br * 1.2 - 5, 10, 5); mouth(f, 'grin', m[0], m[1], g.ms, g.fang); }
  if (e === 'panic') { open(0.6, 0.15, 5.5); mouth(f, 'O', m[0], m[1] + 3, g.ms); }
  if (e === 'grit') { open(0.8, 0.0, 6, 1); mouth(f, 'grit', m[0], m[1], g.ms); }
  if (e === 'laugh') { if (g.fang) { eyeSqueeze(f, ax, ay, 16, 1); eyeSqueeze(f, bx, by, 13, -1); } else { eyeArc(f, ax, ay, ar * 1.05, 3); eyeArc(f, bx, by - 2, br * 1.05, -5); } mouth(f, 'laugh', m[0], m[1] + 2, g.ms, g.fang); }
  if (e === 'ouch') { eyeSqueeze(f, ax, ay, 15, 1); eyeSqueeze(f, bx, by, 12, -1); mouth(f, 'wavy', m[0], m[1], g.ms); }
  if (e === 'dizzy') { eyeSpiral(f, ax, ay, ar * 0.95, t); eyeSpiral(f, bx, by, br, -t); mouth(f, 'wavy', m[0], m[1], g.ms); }
  if (e === 'cry') { eyeSad(f, ax, ay, ar * 0.95); eyeSad(f, bx, by, br * 0.95); mouth(f, 'cry', m[0], m[1], g.ms); for (const [x, y, s] of [[ax - 4, ay + 12, 1], [bx + 5, by + 10, 0.85]]) { const p = f.dot([[x - 6 * s, y - 2], [x + 6 * s, y - 2], [x + 10 * s, y + 24], [x + 7 * s, y + 46 + t * 5], [x - 5 * s, y + 46 + t * 5], [x - 9 * s, y + 22]], '#BDEBFF', 5); f.inside(p, ell(x - 3, y + 22, 3, 18), '#FFFFFF'); } }
}

// ---------- tay ----------
/** Tay ngắn mập, bàn tay tròn hai nếp ngón. `patch` che đường nối ở vai. */
function arm(f, s, h, col, shade, o = {}) {
  const dx = h[0] - s[0], dy = h[1] - s[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, w = o.w ?? 15, r = o.r ?? 19, bw = o.bow ?? 0;
  const mx = (s[0] + h[0]) / 2 + nx * bw, my = (s[1] + h[1]) / 2 + ny * bw, ux = dx / l, uy = dy / l;
  f.part([[s[0] + nx * w, s[1] + ny * w], [mx + nx * w * 0.92, my + ny * w * 0.92], [h[0] + nx * r - ux * 5, h[1] + ny * r - uy * 5], [h[0] + ux * r * 0.75 + nx * r * 0.75, h[1] + uy * r * 0.75 + ny * r * 0.75], [h[0] + ux * r * 1.05, h[1] + uy * r * 1.05], [h[0] + ux * r * 0.75 - nx * r * 0.75, h[1] + uy * r * 0.75 - ny * r * 0.75], [h[0] - nx * r - ux * 5, h[1] - ny * r - uy * 5], [mx - nx * w * 0.92, my - ny * w * 0.92], [s[0] - nx * w, s[1] - ny * w], [s[0] - ux * w, s[1] - uy * w]], { fill: col, shade, sh: [3, 6] });
  for (const k of [-0.3, 0.35]) f.line([[h[0] + ux * r * 0.98 + nx * r * k, h[1] + uy * r * 0.98 + ny * r * k], [h[0] + ux * r * 0.35 + nx * r * (k * 1.25), h[1] + uy * r * 0.35 + ny * r * (k * 1.25)]], 5.5, 0.9, 0.05);
  if (o.patch !== false) f.items.push({ kind: 'part', path: (() => { const p = new Path2D(), q = f.tf(s[0] - ux * w * 0.35, s[1] - uy * w * 0.35); p.arc(q[0], q[1], w * 1.12, 0, 7); return p; })(), fill: col, line: 0, out: false, extra: [], sh: null });
}

/** Vạt thân ma bay phất phơ. ph: pha sóng, tr: độ kéo về sau khi chạy. */
function hem(ph, tr, w0 = 44) {
  const s = (k, a = 7) => Math.sin(ph + k) * a, back = -tr * 46;
  return [
    [w0, -62], [w0 + 3 + back * 0.15, -34], [w0 - 4 + back * 0.35, -12 + s(0, 4)],
    [w0 - 20 + back * 0.5, -3 + s(0.6, 4)], [w0 - 34 + back * 0.6, -15 + s(1.1, 3)],
    [w0 - 50 + back * 0.75, 0 + s(1.8, 4)], [w0 - 66 + back * 0.85, -13 + s(2.4, 3)],
    [w0 - 84 + back, -2 + s(3, 5)], [-w0 - 14 + back * 1.35, -10 + s(3.4, 8), 1],
    [-w0 - 6 + back * 0.9, -26 + s(3.8, 3)], [-w0 + 2 + back * 0.3, -48],
  ];
}

// ---------- từng nhân vật ----------
export function boo(o) {
  const f = new Fig(bend(o)), W = '#FFF7EF', S = '#DCC2E4', t = o.tilt ?? 0;
  const H = (p) => p.map((q) => { const c = Math.cos(t), s = Math.sin(t), x = q[0], y = q[1] + 90; return [x * c - y * s, x * s + y * c - 90, ...q.slice(2)]; });
  if (o.back) arm(f, [36, -72], o.back, W, S, { patch: false });
  const b = f.part([[-34, -92], ...hem(o.ph ?? 0, o.tr ?? 0).reverse(), [40, -92]], { fill: W, shade: S, sh: [10, 13] });
  f.inside(b, [[-60, -86], [60, -86], [52, -70], [6, -62], [-40, -70]], S);
  // đầu
  f.part(H([[-58, -122], [-46, -164], [0, -184], [48, -168], [68, -128], [62, -92], [34, -70], [-6, -66], [-44, -82]]), { fill: W, shade: S, sh: [5, 9], line: 0 });
  f.dot(H([[-46, -150], [0, -168], [52, -156], [66, -128], [48, -146], [2, -156], [-36, -140], [-50, -112]]), S);
  blush(f, ...H([[-26, -100]])[0]); blush(f, ...H([[62, -96]])[0], undefined, undefined, 0.7);
  const [a, bb, m] = H([[4, -124], [50, -120], [30, -90]]);
  face(f, o.face, { a: [...a, 23], b: [...bb, 15.5], m, ms: 0.86 }, o.ft);
  // mũ bảo hiểm
  const hat = f.part(H([[-62, -84], [-76, -100], [-80, -140], [-60, -184], [-16, -210], [34, -206], [70, -176], [80, -138], [76, -122, 1], [66, -144], [40, -164], [4, -168], [-28, -152], [-42, -124], [-46, -96]]), { fill: '#FFBE1E', shade: '#EE9A12', hi: '#FFD867', sh: [5, 8] });
  f.inside(hat, H([[0, -214, 1], [34, -212, 1], [44, -186], [50, -156, 1], [18, -160, 1], [14, -186]]), '#FFF3DC');
  f.line(H([[-1, -209], [14, -188], [18, -166]]), 5, 0.6, 0.6, '#C76A10'); f.line(H([[35, -207], [46, -186], [50, -160]]), 5, 0.6, 0.6, '#C76A10');
  f.part(H([[-54, -86], [-60, -96], [-54, -128], [-36, -158], [4, -178], [46, -172], [74, -148], [84, -120], [80, -113], [73, -119], [64, -140], [40, -159], [4, -164], [-26, -148], [-39, -122], [-42, -94]]), { fill: '#FFE38A', line: 7, sh: null });
  f.dot(H(ell(-58, -160, 5, 9, 0.6)), '#8E6470', 5); f.dot(H(ell(-66, -118, 6, 9)), '#8E6470', 5);
  if (o.front) arm(f, [-34, -72], o.front, W, S);
  return f;
}

export function mochi(o) {
  const f = new Fig(bend(o)), W = '#C75CCB', S = '#9C36B4', HI = '#DE86E0', t = o.tilt ?? 0;
  const H = (p) => p.map((q) => { const c = Math.cos(t), s = Math.sin(t), x = q[0], y = q[1] + 80; return [x * c - y * s, x * s + y * c - 80, ...q.slice(2)]; });
  if (o.back) arm(f, [44, -62], o.back, W, S, { patch: false });
  // đuôi cuộn sau lưng
  const w = Math.sin(o.ph ?? 0) * 6, tr = o.tr ?? 0;
  f.part([[-30, -40], [-60 - tr * 8, -56 + w], [-94 - tr * 16, -48 + w], [-104 - tr * 18, -22 + w], [-88 - tr * 14, -4 + w, 1], [-86 - tr * 14, -22 + w], [-68 - tr * 8, -26 + w], [-50, -8], [-20, -4]], { fill: W, shade: S, hi: HI, sh: [4, 9] });
  const top = H([[-68, -96], [-60, -146], [-18, -178], [34, -176], [70, -142], [78, -94]]);
  const s = (k) => Math.sin((o.ph ?? 0) + k) * 3;
  const b = f.part([...top, [72, -46], [54 - tr * 6, -12 + s(0)], [26 - tr * 8, 0 + s(1)], [2 - tr * 10, -8 + s(2)], [-24 - tr * 12, 1 + s(3)], [-54 - tr * 8, -14 + s(4)], [-68, -48]], { fill: W, shade: S, hi: HI, sh: [9, 15], hh: [4, 6] });
  f.inside(b, H([[-34, -158], [-14, -169], [2, -170], [-10, -162], [-28, -148]]), '#EDA6EC');
  blush(f, ...H([[-30, -86]])[0], '#FF8F8F', '#E94B62', 1.1); blush(f, ...H([[72, -90]])[0], '#FF8F8F', '#E94B62', 0.6);
  const [a, bb, m] = H([[2, -112], [52, -110], [30, -72]]);
  face(f, o.face, { a: [...a, 22], b: [...bb, 15], m, ms: 1 }, o.ft);
  if (o.front) arm(f, [-38, -56], o.front, W, S);
  return f;
}

function skullFace(f, e, H, t) {
  const sock = (cx, cy, rx, ry, r) => f.dot(H(ell(cx, cy, rx, ry, r)), C.ink);
  const nose = () => f.dot(H([[30, -108], [38, -103], [42, -94, 1], [34, -97], [26, -92, 1], [27, -101]]), C.ink);
  const teeth = (x0, x1, y, h) => { for (let x = x0; x < x1; x += 11) f.line(H([[x, y - h], [x + 0.6, y + h]]), 4, 0.8, 0.8); };
  if (e === 'laugh') {
    const [a, b] = H([[2, -126], [54, -126]]); eyeArc(f, a[0], a[1], 21, 2); eyeArc(f, b[0], b[1], 15, -2);
    const [m] = H([[30, -74]]); const q = f.dot([[m[0] - 34, m[1] - 12, 1], [m[0], m[1] - 7], [m[0] + 34, m[1] - 16, 1], [m[0] + 28, m[1] + 10], [m[0] + 4, m[1] + 19], [m[0] - 24, m[1] + 9]], C.ink, 4);
    f.inside(q, [[m[0] - 40, m[1] - 22, 1], [m[0] + 40, m[1] - 26, 1], [m[0] + 34, m[1] - 5], [m[0], m[1] + 3], [m[0] - 32, m[1] - 2]], '#FFF1D2'); for (const k of [-14, 1, 16]) f.line([[m[0] + k, m[1] - 12], [m[0] + k, m[1] + 2]], 4, 0.8, 0.5);
  } else if (e === 'dizzy') { const [a, b] = H([[0, -124], [54, -122]]); eyeSpiral(f, ...a, 23, t); eyeSpiral(f, ...b, 17, -t); mouth(f, 'wavy', ...H([[30, -76]])[0], 1); }
  else if (e === 'ouch') { const [a, b, m] = H([[2, -124], [54, -122], [30, -76]]); eyeSqueeze(f, ...a, 17, 1); eyeSqueeze(f, ...b, 14, -1); mouth(f, 'grit', ...m, 0.95); }
  else if (e === 'grit') { f.dot(H([[-26, -142, 1], [18, -126], [22, -108], [2, -98], [-20, -108]]), C.ink); f.dot(H([[42, -126], [76, -140, 1], [72, -110], [56, -102], [42, -110]]), C.ink); sock2(); mouth(f, 'grit', ...H([[32, -74]])[0], 1); }
  else if (e === 'panic' || e === 'cry') {
    const up = e === 'cry' ? 1 : 0;
    f.dot(H([[-20, -98], [-24, -122], [-8, -146], [14, -146], [24, -126], [20, -112], [0, -96]]), C.ink); f.dot(H([[46, -140], [64, -140], [78, -118], [78, -104], [58, -108], [44, -122]]), C.ink);
    const m = f.dot(H([[2, -76], [14, -92], [24, -86], [40, -96], [60, -96], [70, -80], [66, -64], [48, -66], [34, -56], [24, -38 + up * 4], [6, -42], [0, -58]]), C.ink); f.inside(m, H(ell(20, -44, 14, 12)), '#6B2340');
    if (up) for (const x of [-10, 66]) { const [q] = H([[x, -96]]); const p = f.dot([[q[0] - 6, q[1]], [q[0] + 6, q[1]], [q[0] + 9, q[1] + 26], [q[0] + 6, q[1] + 48 + t * 5], [q[0] - 6, q[1] + 48 + t * 5], [q[0] - 9, q[1] + 24]], '#BDEBFF', 5); f.inside(p, ell(q[0] - 3, q[1] + 22, 3, 16), '#fff'); }
  } else {
    if (e === 'blink') { f.line(H([[-20, -122], [2, -114], [22, -122]]), 9, 0.4, 0.4); f.line(H([[42, -122], [56, -115], [72, -122]]), 9, 0.4, 0.4); }
    else { sock(0, -124, 21, 24, 0.12); sock(56, -122, 15, 20, -0.15); const d = e === 'go' ? 9 : 5; f.dot(H(ell(4 + d * 0.8, -126, 6, 7)), '#FFF1D2'); f.dot(H(ell(56 + d * 0.5, -124, 5, 6)), '#FFF1D2'); }
    // răng hô
    f.line(H([[-2, -80], [14, -72], [36, -72], [60, -80]]), 7, 0.4, 0.4);
    f.part(H([[20, -75, 1], [44, -75, 1], [43, -57], [32, -54], [21, -57]]), { fill: '#FFF6DC', shade: '#E8C79A', sh: [2, 3], line: 6, out: false, k: 0.2 }); f.line(H([[32, -73], [32, -57]]), 4, 0.8, 0.6);
    if (e === 'go') { f.line(H([[-22, -152], [2, -148], [20, -140]]), 9, 0.4, 0.4); f.line(H([[46, -140], [60, -148], [76, -150]]), 9, 0.4, 0.4); }
  }
  function sock2() { f.dot(H(ell(6, -114, 5, 6)), '#FFF1D2'); f.dot(H(ell(60, -116, 4.5, 5.5)), '#FFF1D2'); }
  nose(); void teeth;
}
export function bones(o) {
  const f = new Fig(bend(o)), W = '#FFE6B4', S = '#E7B98F', HI = '#FFF5DA', t = o.tilt ?? 0;
  const H = (p) => p.map((q) => { const c = Math.cos(t), s = Math.sin(t), x = q[0], y = q[1] + 70; return [x * c - y * s, x * s + y * c - 70, ...q.slice(2)]; });
  const bone = (a, b, w = 7, k = 1) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, nx = -uy, ny = ux, e = w * 1.55 * k, P = (q, u, n) => [q[0] + ux * u + nx * n, q[1] + uy * u + ny * n]; f.part([P(a, 0, w * 0.2), P(a, -e, e * 0.7), P(a, e * 0.2, e * 1.05), P(a, e * 1.4, w * 0.75), P(b, -e * 1.4, w * 0.75), P(b, -e * 0.2, e * 1.05), P(b, e, e * 0.7), P(b, 0, 0), P(b, e, -e * 0.7), P(b, -e * 0.2, -e * 1.05), P(b, -e * 1.4, -w * 0.75), P(a, e * 1.4, -w * 0.75), P(a, e * 0.2, -e * 1.05), P(a, -e, -e * 0.7)], { fill: W, shade: S, sh: [2, 4], line: 7 }); };
  const hand = (h, dir) => { f.part(ell(h[0], h[1], 16, 15), { fill: W, shade: S, sh: [3, 5], line: 7 }); for (const k of [-5, 5]) f.line([[h[0] + dir * 15, h[1] + k], [h[0] + dir * 3, h[1] + k * 1.2]], 5, 0.9, 0.1); };
  const foot = (p) => f.part([[p[0] - 12, p[1] - 9], [p[0] + 4, p[1] - 13], [p[0] + 22, p[1] - 8], [p[0] + 25, p[1]], [p[0], p[1] + 2], [p[0] - 13, p[1]]], { fill: W, shade: S, sh: [2, 4], line: 7 });
  const [fb, ff] = [o.fb ?? [18, -2], o.ff ?? [-16, 0]];
  if (o.back) { bone([26, -54], [lerp(26, o.back[0], 0.82), lerp(-54, o.back[1], 0.82)], 6.5, 0.8); hand(o.back, 1); }
  bone([10, -30], [fb[0], fb[1] - 13], 7, 0.75); foot(fb);
  // sườn và chậu
  f.part([[-20, -36], [0, -40], [22, -36], [20, -24], [4, -19], [-14, -23]], { fill: W, shade: S, sh: [3, 5], line: 7 });
  f.part([[-7, -64], [9, -64], [9, -32], [-7, -32]], { fill: S, line: 6, k: 0.2 });
  for (const [y, w] of [[-60, 27], [-46, 23]]) f.part([[-w, y - 6], [0, y - 9], [w, y - 6], [w + 4, y + 1], [w - 4, y + 6], [0, y + 3], [-w + 4, y + 6], [-w - 4, y + 1]], { fill: W, shade: S, sh: [2, 4], line: 7 });
  bone([-10, -28], [ff[0], ff[1] - 13], 7, 0.75); foot(ff);
  // sọ
  const sk = f.part(H([[-72, -106], [-66, -152], [-26, -184], [30, -186], [74, -156], [86, -114], [80, -94], [76, -66], [52, -46], [16, -40], [-6, -50], [-18, -64], [-46, -68], [-66, -82]]), { fill: W, shade: S, hi: HI, sh: [7, 11] });
  f.inside(sk, H([[-80, -100], [-50, -92], [-24, -78], [-10, -60], [-20, -50], [-90, -60]]), S);
  f.line(H([[-10, -170], [-16, -160]]), 4, 0.3, 0.3, '#D89C72'); f.line(H([[-22, -166], [-26, -158]]), 4, 0.3, 0.3, '#D89C72'); f.line(H([[-44, -104], [-38, -92], [-34, -100]]), 5, 0.3, 0.3);
  skullFace(f, o.face, H, o.ft ?? 0);
  if (o.front) { bone([-26, -56], [lerp(-26, o.front[0], 0.82), lerp(-56, o.front[1], 0.82)], 6.5, 0.8); hand(o.front, -1); }
  return f;
}

export function devil(o) {
  const f = new Fig(bend(o)), W = '#FB4632', S = '#CF2530', HI = '#FF7A55', t = o.tilt ?? 0;
  const H = (p) => p.map((q) => { const c = Math.cos(t), s = Math.sin(t), x = q[0], y = q[1] + 80; return [x * c - y * s, x * s + y * c - 80, ...q.slice(2)]; });
  const w = Math.sin(o.ph ?? 0) * 7, tr = o.tr ?? 0, [fb, ff] = [o.fb ?? [20, -1], o.ff ?? [-18, 0]];
  // đuôi mũi tên
  const tx = -96 - tr * 14, ty = -72 + w + tr * 12;
  f.part([[-24, -30], [-52, -22], [-76, -28 + w * 0.5], [-88 - tr * 10, -50 + w], [tx + 3, ty], [tx + 13, ty + 2], [-76 - tr * 10, -46 + w], [-64, -36 + w * 0.5], [-48, -36], [-26, -46]], { fill: W, shade: S, sh: [2, 5] });
  f.part([[tx - 18, ty + 6, 1], [tx + 2, ty - 34, 1], [tx + 32, ty - 2, 1], [tx + 12, ty - 4], [tx + 4, ty + 2]], { fill: W, shade: S, sh: [3, 5], k: 0.12 });
  if (o.back) arm(f, [34, -62], o.back, W, S, { patch: false, r: 18 });
  const leg = (x, p) => f.part([[x - 12, -36], [x + 13, -36], [p[0] + 13, p[1] - 14], [p[0] + 24, p[1] - 4], [p[0] + 14, p[1] + 2], [p[0] - 10, p[1] + 2], [p[0] - 13, p[1] - 10]], { fill: W, shade: S, sh: [4, 5] });
  leg(14, fb);
  const b = f.part([[-34, -86], [-44, -54], [-36, -26], [-4, -16], [34, -24], [44, -54], [38, -86]], { fill: W, shade: S, sh: [10, 13] });
  f.inside(b, [[-60, -78], [60, -78], [46, -62], [2, -56], [-38, -62]], S);
  leg(-14, ff);
  // tai, sừng
  f.part(H([[62, -124], [92, -150], [108, -154, 1], [104, -128], [86, -106], [66, -102]]), { fill: W, shade: S, sh: [3, 6] });
  f.part(H([[-46, -170], [-60, -196], [-56, -214, 1], [-34, -204], [-16, -180]]), { fill: W, shade: S, hi: HI, sh: [6, 5] });
  f.part(H([[28, -180], [32, -206], [48, -218, 1], [58, -196], [56, -170]]), { fill: W, shade: S, hi: HI, sh: [6, 5] });
  const hd = f.part(H([[-64, -112], [-56, -156], [-18, -184], [34, -184], [72, -152], [80, -112], [64, -78], [28, -62], [-14, -64], [-50, -80]]), { fill: W, shade: S, hi: HI, sh: [7, 11], hh: [4, 6] }); void hd;
  const ear = f.part(H([[-46, -130], [-84, -138], [-112, -148, 1], [-102, -114], [-78, -94], [-48, -96]]), { fill: W, shade: S, sh: [3, 7] }); void ear;
  f.items.push({ kind: 'part', path: (() => { const p = new Path2D(), q = f.tf(...H([[-46, -112]])[0]); p.ellipse(q[0], q[1], 11, 18, 0, 0, 7); return p; })(), fill: W, line: 0, out: false, extra: [], sh: null });
  f.line(H([[-92, -130], [-76, -122], [-64, -108]]), 7, 0.1, 0.5);
  blush(f, ...H([[-26, -88]])[0], '#FF8A4E', '#F2632F', 1.05); blush(f, ...H([[72, -96]])[0], '#FF8A4E', '#F2632F', 0.65);
  const [a, bb, m] = H([[2, -120], [52, -120], [30, -84]]);
  face(f, o.face, { a: [...a, 21], b: [...bb, 15], m, ms: 0.95, fang: 1 }, o.ft);
  if (o.front) arm(f, [-32, -62], o.front, W, S, { r: 18 });
  return f;
}
export const CHARS = { boo, mochi, bones, devil };
