// Sân Cướp Gà: quảng trường đá giữa sông linh hồn, sau lưng là chợ đêm. Nền phải nhạt hơn nhân vật.
import { C, curve, ell, Fig, grain, seeded, stroke } from './ink.js';

/** Khung nhìn tính bằng đơn vị sân. Phần game đọc lại các số này. */
export const ARENA = { w: 25, h: 11, ppu: 104, cx: 0, cy: 0.85, r: 5.8, k: 0.62 };
const INK2 = '#2A1539';

/** Bộ vẽ cảnh dùng chung cho mọi sân và bàn cờ. */
export function kit(cv, A, seed = 21) {
  const { w, h, ppu: P } = A;
  cv.width = Math.round(w * P); cv.height = Math.round(h * P);
  const g = cv.getContext('2d'); g.setTransform(P, 0, 0, P, (w / 2) * P, (h / 2) * P);
  return { ...tools(g, seed), P };
}
export function tools(g, seed = 21) {
  const rnd = seeded(seed), rr = (a, b) => a + rnd() * (b - a);
  const fill = (pts, c, t) => { g.fillStyle = c; g.fill(curve(pts, true, t)); };
  const line = (pts, wd, c, a = 0.2, b = 0.15) => { g.fillStyle = c; g.fill(stroke(pts, wd, a, b)); };
  const poly = (pts, c, lw = 0, lc = INK2) => { const p = new Path2D(); pts.forEach((q, i) => (i ? p.lineTo(...q) : p.moveTo(...q))); p.closePath(); g.lineJoin = 'round'; if (lw) { g.strokeStyle = lc; g.lineWidth = lw * 2; g.stroke(p); } g.fillStyle = c; g.fill(p); return p; };
  const fig = (x, y, s, fn, out = 9) => { const f = new Fig(); fn(f); g.save(); g.translate(x, y); g.scale(s, s); f.draw(g, out); g.restore(); };

  const cloud = (x, y, s, c) => fill([[x - 2.4 * s, y + 0.05, 1], [x - 1.5 * s, y - 0.32 * s], [x - 0.6 * s, y - 0.3 * s], [x + 0.1 * s, y - 0.62 * s], [x + 1.1 * s, y - 0.34 * s], [x + 1.7 * s, y - 0.3 * s], [x + 2.6 * s, y + 0.05, 1], [x + 1.2 * s, y + 0.16 * s], [x, y + 0.08 * s], [x - 1.2 * s, y + 0.18 * s]], c);
  const farRoof = (x, y, s, c) => { fill([[x - 1.3 * s, y - 0.28 * s, 1], [x - 0.9 * s, y - 0.02], [x - 0.5 * s, y - 0.4 * s], [x, y - 0.55 * s], [x + 0.5 * s, y - 0.4 * s], [x + 0.9 * s, y - 0.02], [x + 1.3 * s, y - 0.28 * s, 1], [x + 0.95 * s, y + 0.14 * s], [x - 0.95 * s, y + 0.14 * s]], c); g.fillStyle = c; g.fillRect(x - 0.7 * s, y, 1.4 * s, 1.6 * s); };
  const stall = (x, y, s, aw, sh) => {
    const post = '#8E4146';
    poly([[x - 1.05 * s, y - 1.35 * s], [x + 1.05 * s, y - 1.35 * s], [x + 1.05 * s, y], [x - 1.05 * s, y]], '#3A1B57', 0.035);
    fill(ell(x - 0.45 * s, y - 0.72 * s, 0.17 * s, 0.24 * s), '#6FCBAA'); fill(ell(x + 0.5 * s, y - 0.68 * s, 0.14 * s, 0.2 * s), '#5DB899');
    for (const [a, b] of [[-0.51, -0.76], [-0.4, -0.76], [0.46, -0.72], [0.55, -0.72]]) fill(ell(x + a * s, y + b * s, 0.02 * s, 0.032 * s), INK2);
    for (const a of [-1.0, 0.92]) poly([[x + a * s, y - 1.4 * s], [x + (a + 0.1) * s, y - 1.4 * s], [x + (a + 0.1) * s, y + 0.02], [x + a * s, y + 0.02]], post, 0.035);
    poly([[x - 1.0 * s, y - 0.44 * s], [x + 1.0 * s, y - 0.44 * s], [x + 1.0 * s, y + 0.03], [x - 1.0 * s, y + 0.03]], '#A5513F', 0.035); poly([[x - 1.08 * s, y - 0.52 * s], [x + 1.08 * s, y - 0.52 * s], [x + 1.08 * s, y - 0.38 * s], [x - 1.08 * s, y - 0.38 * s]], '#C76C45', 0.03);
    for (let i = -2; i <= 2; i++) fill(ell(x + i * 0.3 * s, y - 0.58 * s, 0.11 * s, 0.075 * s), i % 2 ? '#E8A668' : '#D9854F');
    const e = []; const n = 6; for (let i = 0; i <= n; i++) { const u = i / n; e.push([x + (1.32 - 2.64 * u) * s, y - 1.28 * s, 1]); if (i < n) e.push([x + (1.32 - 2.64 * (u + 0.5 / n)) * s, y - 1.13 * s]); }
    const p = curve([[x - 0.86 * s, y - 1.86 * s, 1], [x, y - 1.96 * s], [x + 0.86 * s, y - 1.86 * s, 1], ...e], true, 0.28);
    g.strokeStyle = INK2; g.lineWidth = 0.09; g.lineJoin = 'round'; g.stroke(p); g.fillStyle = aw; g.fill(p); g.save(); g.clip(p);
    for (let i = 0; i < n; i += 2) { const u = i / n, v = (i + 1) / n; g.fillStyle = sh; g.beginPath(); g.moveTo(x + (-0.86 + 1.72 * u) * s, y - 2 * s); g.lineTo(x + (-0.86 + 1.72 * v) * s, y - 2 * s); g.lineTo(x + (-1.32 + 2.64 * v) * s, y - 1.05 * s); g.lineTo(x + (-1.32 + 2.64 * u) * s, y - 1.05 * s); g.fill(); }
    g.restore();
  };
  const gate = (x, y, s) => {
    for (const a of [-1.15, 0.97]) { poly([[x + a * s, y - 2.0 * s], [x + (a + 0.18) * s, y - 2.0 * s], [x + (a + 0.18) * s, y], [x + a * s, y]], '#8E4146', 0.045); }
    poly([[x - 1.35 * s, y - 1.72 * s], [x + 1.35 * s, y - 1.72 * s], [x + 1.35 * s, y - 1.5 * s], [x - 1.35 * s, y - 1.5 * s]], '#A84F49', 0.045);
    const roof = (yy, q) => {
      const p = curve([[x - 1.95 * q, yy - 0.52 * q, 1], [x - 1.62 * q, yy - 0.16 * q], [x - 0.95 * q, yy - 0.42 * q], [x - 0.6 * q, yy - 0.66 * q, 1], [x + 0.6 * q, yy - 0.66 * q, 1], [x + 0.95 * q, yy - 0.42 * q], [x + 1.62 * q, yy - 0.16 * q], [x + 1.95 * q, yy - 0.52 * q, 1], [x + 1.72 * q, yy + 0.06 * q], [x, yy + 0.02 * q], [x - 1.72 * q, yy + 0.06 * q]], true, 0.3);
      g.strokeStyle = INK2; g.lineWidth = 0.11; g.stroke(p); g.fillStyle = '#3C2A6B'; g.fill(p); g.save(); g.clip(p); g.fillStyle = '#A34A48'; g.fillRect(x - 2 * q, yy - 0.13 * q, 4 * q, 0.3 * q); for (let i = -9; i <= 9; i++) line([[x + i * 0.18 * q, yy - 0.7 * q], [x + i * 0.2 * q, yy + 0.1 * q]], 0.035, INK2, 0.8, 0.8); g.restore();
    };
    roof(y - 1.95 * s, s); roof(y - 2.45 * s, s * 0.6);
    poly([[x - 0.42 * s, y - 1.86 * s], [x + 0.42 * s, y - 1.86 * s], [x + 0.42 * s, y - 1.38 * s], [x - 0.42 * s, y - 1.38 * s]], '#FFC537', 0.045); fill(ell(x, y - 1.62 * s, 0.15 * s), '#C97A12'); poly([[x - 0.055 * s, y - 1.675 * s], [x + 0.055 * s, y - 1.675 * s], [x + 0.055 * s, y - 1.565 * s], [x - 0.055 * s, y - 1.565 * s]], '#FFC537');
  };
  return { g, rnd, rr, fill, line, poly, fig, cloud, farRoof, stall, gate };
}

/** kind: 'ga' Cướp Gà | 'mua' Mưa Quan Tài | 'anh' Ảnh Thờ | 'mam' Mâm Cỗ | 'do' Tranh Đò | 'cau' Phanh Gấp */
export function paintArena(cv, kind = 'ga') {
  const { w, h, cy, r: R, k } = ARENA, { g, rr, fill, line, poly, fig, cloud, farRoof, stall, gate } = kit(cv, ARENA);
  // ---- trời ----
  g.fillStyle = '#6A35A0'; g.fillRect(-w / 2, -h / 2, w, h);
  fill(ell(6.6, -4.35, 1.25, 1.2), '#FFDCA6'); { g.save(); g.clip(curve(ell(6.6, -4.35, 1.25, 1.2))); fill(ell(6.35, -4.55, 1.25, 1.2), '#FFE9C4'); g.restore(); }
  cloud(-8.5, -4.5, 1.5, '#8445B4'); cloud(-2.6, -4.7, 1.3, '#8445B4'); cloud(3.4, -4.2, 1.2, '#8445B4'); cloud(9.6, -4.0, 1.25, '#8D4CBC'); cloud(-5.2, -3.9, 1, '#7B3FAC'); cloud(7.6, -3.75, 0.9, '#9A58C4');
  // núi đá và mái xa
  for (const [x, s] of [[-10.9, 1], [-1.2, 0.7], [1.0, 0.95], [4.7, 1.05], [11.4, 1]]) fill([[x - 0.9 * s, -2.4], [x - 0.55 * s, -3.6 * s], [x - 0.2 * s, -4.1 * s - 0.2], [x + 0.1 * s, -3.7 * s], [x + 0.35 * s, -4.4 * s, 1], [x + 0.6 * s, -3.4 * s], [x + 1 * s, -2.4]], '#4E2885', 0.3);
  for (const [x, y, s] of [[-7.4, -3.2, 1.1], [-3.4, -3.15, 0.9], [2.6, -3.2, 1], [8.7, -3.25, 1.2]]) { farRoof(x, y, s, '#43216F'); farRoof(x, y - 0.55 * s, s * 0.62, '#43216F'); for (let i = -1; i <= 1; i++) fill(ell(x + i * 0.38 * s, y + 0.42 * s, 0.1 * s, 0.16 * s), '#F2914E'); }

  // ---- sông ----
  g.fillStyle = '#4F2A93'; g.beginPath(); g.moveTo(-w / 2, -2.35); g.lineTo(w / 2, -2.35); g.lineTo(w / 2, h / 2); g.lineTo(-w / 2, h / 2); g.fill();
  for (let i = 0; i < 150; i++) { const x = rr(-12.4, 12.4), y = rr(-2.0, 5.4), l = rr(0.25, 0.95); if ((x / 6.7) ** 2 + ((y - cy) / 4.4) ** 2 < 1) continue; line([[x - l, y], [x, y - 0.03], [x + l, y + rr(-0.02, 0.02)]], rr(0.045, 0.09), i % 3 ? '#6538AB' : '#40207C'); }
  for (const [x, y] of [[-10.6, -1.0], [-9.7, -0.7], [9.5, -0.9], [10.8, -0.5], [-8.2, -1.5], [8.1, -1.55], [-11.6, 2.6], [11.5, 3.2]]) for (let i = 0; i < 6; i++) { const l = 0.34 - i * 0.04; line([[x - l, y + i * 0.17], [x + l, y + i * 0.17 + rr(-0.03, 0.03)]], 0.085, i % 2 ? '#E0773F' : '#F5A052'); }
  for (const [x, y, s] of [[-9.4, 2.2, 1], [-10.3, 2.6, 0.75], [9.1, 1.6, 0.9], [10.2, 2.0, 1.1], [-8.0, 4.6, 0.9], [8.4, 4.4, 1], [9.3, 4.9, 0.7]]) { fill(ell(x, y + 0.05, 0.42 * s, 0.17 * s), INK2); poly([[x, y], ...Array.from({ length: 13 }, (_, i) => { const a = -0.5 + (i / 12) * 5.6; return [x + Math.cos(a) * 0.38 * s, y + Math.sin(a) * 0.145 * s]; })], '#5FA98F', 0.03); }

  // ---- bờ chợ phía sau ----
  poly([[-12.6, -2.55], [12.6, -2.55], [12.6, -1.95], [-12.6, -1.95]], '#6C4384', 0.045);
  poly([[-12.6, -2.55], [12.6, -2.55], [12.6, -2.38], [-12.6, -2.38]], '#8C5EA0');
  for (let x = -12.4; x < 12.5; x += rr(0.7, 1.15)) line([[x, -2.36], [x + 0.03, -1.98]], 0.045, INK2, 0.7, 0.4);
  stall(-10.6, -2.5, 0.92, '#F0B173', '#D98C58'); stall(-7.9, -2.5, 1.0, '#E07A4C', '#BF5A44'); stall(-5.2, -2.5, 0.86, '#F0B173', '#D98C58');
  stall(5.2, -2.5, 0.88, '#E07A4C', '#BF5A44'); stall(7.9, -2.5, 1.0, '#F0B173', '#D98C58'); stall(10.7, -2.5, 0.92, '#E07A4C', '#BF5A44');
  gate(0, -2.45, 0.98);
  // phủ một lớp tím để phía sau lùi lại
  g.fillStyle = 'rgba(106,53,160,.26)'; g.fillRect(-w / 2, -h / 2, w, h / 2 - 1.95);

  if (kind === 'do') { paintDock(); grain(g, cv.width, cv.height, 0.05); return; }
  if (kind === 'cau') { paintBridge(); grain(g, cv.width, cv.height, 0.05); return; }

  // ---- các sân theo khung 960x640 (1 đơn vị sân = 76 đơn vị trò chơi) ----
  const HX = 480 / 76, HY = 320 / 76;
  /** Chữ nhật bo góc trên mặt đất, nới thêm q */
  const RR = (q, dy = 0, r = 0.9) => { const x = HX + q, y = (HY + q) * k, c = Math.max(0.15, r + q * 0.5), d = c * k; return [[-x + c, cy - y + dy], [0, cy - y + dy], [x - c, cy - y + dy], [x, cy - y + d + dy], [x, cy + dy], [x, cy + y - d + dy], [x - c, cy + y + dy], [0, cy + y + dy], [-x + c, cy + y + dy], [-x, cy + y - d + dy], [-x, cy + dy], [-x, cy - y + d + dy]]; };
  const slab = (top, rim, side) => {
    fill(RR(1.15, 0.95), 'rgba(28,17,36,.45)', 0.2); fill(RR(0.95, 0.68), C.ink, 0.2); fill(RR(0.85, 0.6), side, 0.2);
    g.save(); g.clip(curve(RR(0.85, 0.6), true, 0.2)); const yb = cy + (HY + 0.85) * k; for (let j = 0; j < 2; j++) { for (let i = -13; i < 14; i++) line([[i * 0.6 + j * 0.3, yb + 0.02 + j * 0.28], [i * 0.6 + j * 0.3, yb + 0.3 + j * 0.28]], 0.05, C.ink, 0.8, 0.8); } g.fillStyle = C.ink; g.fillRect(-8, yb + 0.29, 16, 0.045); g.restore();
    fill(RR(0.95), C.ink, 0.2); fill(RR(0.85), '#94679E', 0.2); fill(RR(0.79, -0.05), rim, 0.2); fill(RR(0.34), '#5F3A70', 0.2); fill(RR(0.25), top, 0.2);
  };
  const posts = (list) => { for (const [x, y] of list) fig(x, y, 0.0078, (f) => {
    f.part([[-20, -34], [20, -34], [22, 0], [-22, 0]], { fill: '#A67BAE', shade: '#7A5088', sh: [9, 3], line: 5, k: 0.05 }); f.part([[-26, -44], [26, -44], [26, -32], [-26, -32]], { fill: '#C39AC4', shade: '#94679E', sh: [5, 5], line: 5, k: 0.08 });
    f.part(ell(0, -64, 25, 24), { fill: '#B98DBC', shade: '#83588F', hi: '#D9B6D8', sh: [6, 9], line: 5 }); }, 8); };
  const px = (X) => (X - 480) / 76, py = (Yy) => ((Yy - 320) / 76) * k + cy;
  const cracks = (n, c1, c2) => { for (let i = 0; i < n; i++) { const x = rr(-6, 6), y = cy + rr(-2.4, 2.4), l = rr(0.12, 0.3); line([[x - l, y], [x, y + rr(-0.05, 0.05)], [x + l, y + rr(-0.06, 0.06)]], 0.045, i % 2 ? c1 : c2); } };
  if (kind === 'mua') paintYard();
  if (kind === 'ga') {
    for (const s of [-1, 1]) { const y0 = cy + 0.1; poly([[s * 6, y0 + 0.15], [s * 12.7, y0 - 0.6], [s * 12.7, y0 + 1.5], [s * 6, y0 + 1.6]], '#6B4179', 0.06, C.ink); { const x = s * 9.6; fill([[x - 1.1, y0 + 1.75, 1], [x - 0.9, y0 + 1.2], [x, y0 + 0.85], [x + 0.9, y0 + 1.2], [x + 1.1, y0 + 1.75, 1]], C.ink); fill([[x - 0.96, y0 + 1.75, 1], [x - 0.78, y0 + 1.28], [x, y0 + 0.96], [x + 0.78, y0 + 1.28], [x + 0.96, y0 + 1.75, 1]], '#37196A'); } poly([[s * 6, y0 - 0.95], [s * 12.7, y0 - 1.5], [s * 12.7, y0], [s * 6, y0 + 0.75]], '#A67BAE', 0.06, C.ink); for (let i = 0; i < 6; i++) { const x = s * (7.6 + i * 0.95), t = (Math.abs(x) - 6) / 6.7; line([[x, y0 - 0.93 - 0.55 * t], [x + s * 0.1, y0 + 0.72 - 0.75 * t]], 0.055, '#7C5288', 0.8, 0.8); } }
    slab('#A67BAE', '#C39AC4', '#6B4179');
    g.save(); g.clip(curve(RR(0.25), true, 0.2)); for (let r = 0; r <= 6; r++) { const y = cy - 2.76 + r * 0.92; line([[-7, y], [7, y]], 0.05, '#9168A0', 1, 1); for (let i = -4; i <= 4; i++) line([[i * 1.6 + (r % 2) * 0.8, y], [i * 1.6 + (r % 2) * 0.8, y + 0.92]], 0.05, '#9168A0', 1, 1); }
    for (let i = 0; i < 9; i++) fill(ell(rr(-6, 6), cy + rr(-2.3, 2.3), rr(0.35, 0.6), rr(0.12, 0.2)), i % 2 ? 'rgba(146,104,160,.35)' : 'rgba(195,154,196,.45)'); g.restore(); cracks(20, '#8A5F98', '#BB92BF');
    const D = (q, dy = 0) => ell(0, cy + dy, q, q * k, 0, 24); fill(D(2.0, 0.05), C.ink); fill(D(1.9), '#D9A24A'); fill(D(1.86, -0.03), '#F3C76E'); fill(D(1.55), '#B97F38'); fill(D(1.49, 0.03), '#E6B45C');
    const sq = (q, c) => poly([[-q, cy - q * k], [q, cy - q * k], [q, cy + q * k], [-q, cy + q * k]], c); sq(0.54, C.ink); sq(0.47, '#B97F38'); sq(0.4, '#A67BAE');
    for (const a of [0, 1, 2, 3]) { const t = a * Math.PI / 2, x = Math.cos(t) * 1.03, y = cy + Math.sin(t) * 1.03 * k; for (const d of [-0.15, 0.02, 0.18]) line([[x - 0.16, y + d * k], [x + 0.16, y + d * k - 0.01]], 0.065, '#A66F2E', 0.6, 0.6); line([[x - 0.02, y - 0.2 * k], [x + 0.02, y + 0.28 * k]], 0.055, '#A66F2E', 0.6, 0.6); }
    for (const [X, Yy] of [[240, 140], [720, 140], [720, 500], [240, 500]]) { const x = px(X), y = py(Yy); fill(ell(x, y + 0.09, 0.74, 0.74 * k), C.ink); fill(ell(x, y + 0.07, 0.69, 0.69 * k), '#4C8F80'); fill(ell(x, y, 0.69, 0.69 * k), '#8FD3B4'); fill(ell(x - 0.04, y - 0.03, 0.56, 0.56 * k), '#A6E3C6'); }
    const T = cy - (HY + 0.6) * k + 0.05, Bt = cy + (HY + 0.6) * k + 0.08, X = HX + 0.6; posts([[-5.4, T], [-3.2, T], [-1.1, T], [1.1, T], [3.2, T], [5.4, T], [-X, cy - 1.7], [X, cy - 1.7], [-X, cy + 1.75], [X, cy + 1.75], [-5.4, Bt], [-3.2, Bt], [-1.1, Bt], [1.1, Bt], [3.2, Bt], [5.4, Bt]]);
  }
  if (kind === 'anh') {
    slab('#B48AB8', '#D9B6D8', '#6B4179'); cracks(14, '#9A70A6', '#CBA3CC');
    // phông mây sau lưng
    const by = cy - (HY - 0.05) * k; fig(0, by, 0.0118, (f) => {
      for (const x of [-420, 412]) f.part([[x - 9, -262], [x + 9, -262], [x + 11, 8], [x - 11, 8]], { fill: '#A5513F', shade: '#74323A', sh: [6, 0], line: 5, k: 0.03 });
      const c = f.part([[-404, -240, 1], [404, -240, 1], [404, -14, 1], [-404, -14, 1]], { fill: '#8FA8FF', shade: '#6F86E0', sh: [0, 26], line: 6, k: 0.01 });
      f.inside(c, ell(-250, -170, 46, 46), '#FFE9A8'); for (const [x, y, s, cl] of [[-300, -60, 1.3, '#FFF3E4'], [-120, -110, 0.9, '#FFF3E4'], [60, -50, 1.4, '#FFF3E4'], [230, -130, 1.1, '#FFF3E4'], [350, -50, 1.1, '#FFF3E4'], [-20, -190, 0.7, '#DDE4FF'], [140, -200, 0.6, '#DDE4FF']]) f.inside(c, [[x - 70 * s, y + 20 * s], [x - 58 * s, y - 8 * s], [x - 30 * s, y - 16 * s], [x - 8 * s, y - 38 * s], [x + 24 * s, y - 28 * s], [x + 44 * s, y - 10 * s], [x + 72 * s, y - 2 * s], [x + 70 * s, y + 20 * s]], cl);
      f.part([[-440, -268, 1], [440, -268, 1], [440, -240, 1], [-440, -240, 1]], { fill: '#F74431', shade: '#B9222B', sh: [0, 9], line: 6, k: 0.02 }); for (let i = -8; i <= 8; i++) f.part([[i * 50 - 25, -242, 1], [i * 50 + 25, -242, 1], [i * 50 + 20, -222], [i * 50, -212], [i * 50 - 20, -222]], { fill: i % 2 ? '#FFC537' : '#F74431', shade: i % 2 ? '#E08A1A' : '#B9222B', sh: [2, 5], line: 5 });
    }, 9);
    // khung ảnh vẽ phấn trên sàn
    const c = [[px(160), py(100)], [px(800), py(100)], [px(800), py(540)], [px(160), py(540)]]; for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4], n = 13; for (let j = 0; j < n; j++) { const u = j / n + 0.012, v = (j + 0.62) / n; line([[a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v]], 0.1, '#FFF0DA', 0.9, 0.9); } }
    for (const [x, y] of [[480, 320]]) { line([[px(x) - 0.3, py(y)], [px(x) + 0.3, py(y)]], 0.07, '#FFF0DA', 0.9, 0.9); line([[px(x), py(y) - 0.18], [px(x), py(y) + 0.18]], 0.07, '#FFF0DA', 0.9, 0.9); }
  }
  if (kind === 'mam') {
    slab('#A67BAE', '#C39AC4', '#6B4179'); cracks(16, '#8A5F98', '#BB92BF');
    const D = (rx, dy = 0) => ell(0, cy + 0.15 + dy, rx, rx * k, 0, 28); fill(D(5.0, 0.02), '#7B2632'); fill(D(4.85), '#A63C3A'); fill(D(4.5), '#FFC537'); fill(D(4.4), '#A63C3A');
    // chân bàn + mặt bàn
    fill(D(3.5, 0.62), 'rgba(28,17,36,.45)'); fill(D(3.42, 0.34), C.ink); fill(D(3.3, 0.26), '#74323A'); fill(D(3.42, -0.18), C.ink); fill(D(3.32, -0.18), '#C2653F'); fill(D(3.2, -0.22), '#DB7F4E');
    g.save(); g.clip(curve(D(3.2, -0.22))); for (let i = -6; i <= 6; i++) line([[i * 0.55, cy - 2.4], [i * 0.55 + 0.05, cy + 2.4]], 0.05, '#B85F3C', 0.9, 0.9); g.restore();
    fill(D(2.72, -0.16), C.ink); fill(D(2.62, -0.2), '#E9A93C'); fill(D(2.5, -0.26), '#FFD673'); fill(D(2.32, -0.22), '#C97F2E'); fill(D(2.26, -0.18), '#F0B955'); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; fill(ell(Math.cos(a) * 2.42, cy - 0.09 + Math.sin(a) * 2.42 * k, 0.06, 0.045), '#C97F2E'); }
    fill(D(0.62, -0.18), '#C97F2E'); fill(D(0.55, -0.2), '#FFD673'); poly([[-0.17, cy - 0.16], [0.17, cy - 0.16], [0.17, cy + 0.05], [-0.17, cy + 0.05]], C.ink);
  }
  grain(g, cv.width, cv.height, 0.05);

  function paintDock() {
    // ba chỗ đậu có sóng, bến gỗ phía trước
    for (const [x, w0] of [[-5.1, 1.5], [0, 1.9], [5.1, 2.4]]) { fill(ell(x, cy + 0.55, w0 + 0.5, 0.62), '#432386'); for (let i = 0; i < 6; i++) line([[x - w0 + i * 0.4, cy + 0.5 + rr(-0.35, 0.45)], [x - w0 + 0.9 + i * 0.4, cy + 0.5 + rr(-0.35, 0.45)]], 0.06, '#7A52C4'); }
    const y = 3.0; poly([[-12.7, y + 0.5], [12.7, y + 0.5], [12.7, 5.6], [-12.7, 5.6]], '#74323A', 0.06, C.ink); poly([[-12.7, y], [12.7, y], [12.7, y + 1.75], [-12.7, y + 1.75]], '#D9794F', 0.07, C.ink); poly([[-12.7, y], [12.7, y], [12.7, y + 0.12], [-12.7, y + 0.12]], '#F0A070');
    for (let x = -12.4; x < 12.6; x += 0.82) { line([[x, y + 0.12], [x + (x > 0 ? 0.1 : -0.1), y + 1.72]], 0.06, '#A5513F', 0.9, 0.9); if (rnd2() < 0.4) fill(ell(x + 0.35, y + 0.35 + rnd2() * 1.1, 0.06, 0.05), '#A5513F'); }
    for (const x of [-11.2, -7.7, -2.55, 2.55, 7.7, 11.2]) fig(x, y + 0.28, 0.0088, (f) => { f.part([[-20, -62], [20, -62], [22, 20], [-22, 20]], { fill: '#A5513F', shade: '#74323A', hi: '#CF7A5C', sh: [8, 0], line: 5, k: 0.05 }); f.part(ell(0, -62, 21, 11), { fill: '#E8A06C', shade: '#C2653F', sh: [3, 3], line: 5 }); f.part([[-25, -34], [25, -34], [25, -20], [-25, -20]], { fill: '#FFE6B4', shade: '#D9A36F', sh: [0, 4], line: 5, k: 0.1 }); }, 8);
  }
  function paintBridge() {
    // cầu nhìn ngang, bốn làn. x cầu 0..1000 ứng với -9..6 trên sân
    const L = -12.7, R0 = 6, T = 0.05, Bt = 4.25;
    poly([[L, Bt], [R0 - 0.1, Bt], [R0 - 0.5, Bt + 0.95], [L, Bt + 0.95]], '#6B4179', 0.07, C.ink); for (const x of [-10.2, -5.4, -0.6]) { fill([[x - 1.6, 5.6, 1], [x - 1.4, 5.0], [x, 4.66], [x + 1.4, 5.0], [x + 1.6, 5.6, 1]], C.ink); fill([[x - 1.48, 5.6, 1], [x - 1.28, 5.08], [x, 4.77], [x + 1.28, 5.08], [x + 1.48, 5.6, 1]], '#37196A'); }
    poly([[L, T], [R0, T], [R0, Bt], [L, Bt]], '#A67BAE', 0.07, C.ink); poly([[L, T], [R0, T], [R0, T + 0.13], [L, T + 0.13]], '#C39AC4');
    for (let i = 0; i < 40; i++) { const x = rr(L, R0 - 0.4), y = rr(T + 0.3, Bt - 0.2), l = rr(0.12, 0.3); line([[x - l, y], [x, y + rr(-0.04, 0.04)], [x + l, y]], 0.045, i % 2 ? '#8A5F98' : '#BB92BF'); }
    for (let j = 1; j < 4; j++) { const y = T + (j * (Bt - T)) / 4; for (let x = L; x < R0 - 0.6; x += 0.95) line([[x, y], [x + 0.55, y]], 0.09, '#D9B6D8', 0.9, 0.9); }
    for (let m = 5; m <= 9; m++) { const x = -9 + m * 1.5; line([[x, T + 0.1], [x, Bt - 0.05]], 0.05, '#8A5F98', 1, 1); }
    // vạch cảnh báo mép cầu
    for (let i = 0; i < 9; i++) { const y = T + (i * (Bt - T)) / 9; poly([[R0 - 0.34, y], [R0, y], [R0, y + (Bt - T) / 9], [R0 - 0.34, y + (Bt - T) / 9]], i % 2 ? '#FFF0DA' : '#F74431'); } poly([[R0 - 0.38, T], [R0 - 0.34, T], [R0 - 0.34, Bt], [R0 - 0.38, Bt]], C.ink); poly([[R0 - 0.02, T], [R0 + 0.04, T], [R0 + 0.04, Bt], [R0 - 0.02, Bt]], C.ink);
    for (let x = -12; x < R0; x += 2.4) fig(x, T + 0.06, 0.0072, (f) => { f.part([[-20, -34], [20, -34], [22, 0], [-22, 0]], { fill: '#A67BAE', shade: '#7A5088', sh: [9, 3], line: 5, k: 0.05 }); f.part(ell(0, -50, 24, 22), { fill: '#B98DBC', shade: '#83588F', hi: '#D9B6D8', sh: [6, 9], line: 5 }); }, 8);
    for (const y of [1.2, 2.6, 4.0]) { fill(ell(8.9 + (y - 2.6) * 0.4, y + 0.5, 1.5, 0.32), '#432386'); line([[7.6, y + 0.45], [8.7, y + 0.38], [9.9, y + 0.5]], 0.07, '#7A52C4'); }
  }
  function rnd2() { return rr(0, 1); }
  function paintYard() {
    // bãi cỏ tím, lối đá, bia mộ và cây khô
    poly([[-12.6, -1.96], [12.6, -1.96], [12.6, 5.6], [-12.6, 5.6]], '#5B3A7D');
    for (let i = 0; i < 90; i++) { const x = rr(-12.4, 12.4), y = rr(-1.8, 5.4); for (const d of [-0.07, 0, 0.07]) line([[x + d, y], [x + d * 1.9, y - rr(0.12, 0.22)]], 0.05, i % 3 ? '#6C4A92' : '#4A2C6A', 0.9, 0.1); }
    slab('#A67BAE', '#C39AC4', '#6B4179');
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const x = px(c * 160 + 80), y = py(r * 160 + 80), w0 = 1.0, h0 = 0.6; fill([[x - w0, y - h0 + 0.12], [x - w0 + 0.12, y - h0], [x + w0 - 0.12, y - h0], [x + w0, y - h0 + 0.12], [x + w0, y + h0 - 0.12], [x + w0 - 0.12, y + h0], [x - w0 + 0.12, y + h0], [x - w0, y + h0 - 0.12]], (r + c) % 2 ? '#9C72A8' : '#AE84B5', 0.2); }
    cracks(22, '#8A5F98', '#BB92BF');
    const grave = (x, y, s, c) => fig(x, y, 0.0088 * s, (f) => { f.part([[-44, 0], [-44, -74], [-28, -104], [0, -114], [28, -104], [44, -74], [44, 0]], { fill: c, shade: '#6B4A85', sh: [10, 8], line: 5, k: 0.2 }); f.line([[-22, -66], [22, -66]], 7, 0.7, 0.7, '#6B4A85'); f.line([[-16, -46], [16, -46]], 7, 0.7, 0.7, '#6B4A85'); f.part([[-58, -4], [58, -4], [58, 14], [-58, 14]], { fill: '#8A6399', shade: '#5F3A70', sh: [4, 6], line: 5, k: 0.1 }); }, 8);
    const tree = (x, y, s) => fig(x, y, 0.0105 * s, (f) => { for (const p of [[[4, -120], [40, -168], [84, -186]], [[-2, -150], [-42, -196], [-84, -204]], [[2, -170], [10, -230], [44, -262]], [[-40, -194], [-46, -232], [-70, -256]], [[42, -170], [54, -206], [46, -232]]]) { f.items.push({ kind: 'line', path: stroke(p, 30, 1, 0.45), fill: INK2 }); } f.part([[-26, 0], [-14, -40], [-18, -110], [-12, -180], [10, -184], [14, -110], [16, -40], [30, 0], [8, -8], [-8, -4]], { fill: '#5A3A6E', shade: '#412650', sh: [7, 4], line: 0 }); for (const p of [[[4, -120], [40, -168], [84, -186]], [[-2, -150], [-42, -196], [-84, -204]], [[2, -170], [10, -230], [44, -262]], [[-40, -194], [-46, -232], [-70, -256]], [[42, -170], [54, -206], [46, -232]]]) f.items.push({ kind: 'line', path: stroke(p, 15, 1, 0.2), fill: '#5A3A6E' }); }, 7);
    tree(-9.4, 0.4, 1.15); tree(9.6, 0.2, 1.05); tree(-11.6, 3.4, 1.3); tree(11.7, 3.8, 1.25);
    for (const [x, y, s] of [[-8.6, 0.9, 0.95], [-10.5, 2.1, 1.05], [8.7, 0.7, 0.9], [10.5, 2.0, 1.1], [-9.4, 4.9, 1.1], [9.2, 5.0, 1.1]]) grave(x, y, s, '#A98BB8');
  }
}
