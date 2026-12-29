// Mặt đất của bàn cờ 3D: nhìn thẳng từ trên xuống, chưa nén. Phần game trải lên mặt phẳng 3D, xếp chồng viền để thành độ dày.
// Nhà cửa, cổng, đèn là hình dựng đứng riêng (doi4.js). Toạ độ ô lấy từ packages/shared/src/board.ts.
import { kit } from './arena.js';
import { C, curve, ell, grain, stroke } from './ink.js';

export const BAN = { w: 37, h: 25, ppu: 72, tile: 14 };
const isle = (x, y, rx, ry) => curve(ell(x, y, rx, ry, 0, 12));
/** Đảo nhỏ dưới chân nhà và quảng trường của Diêm Vương */
const LANDS = [[0, 0.55, 2.9, 1.9], [-11.6, -6.6, 1.9, 1.35], [-7.9, -8.9, 1.6, 1.0], [-4.6, -9.5, 2.1, 1.0], [4.4, -9.6, 1.6, 0.95], [9.7, -5.6, 1.5, 1.1], [14.7, -1.3, 1.6, 1.4], [13.7, 3.3, 1.5, 1.15], [6.4, 0.1, 1.5, 0.95], [8.5, 6.8, 1.4, 1.0], [-3.2, 2.7, 0.95, 0.65], [-8.9, 7.8, 1.5, 1.0], [-14.4, 0.4, 1.4, 1.5], [-6.2, 2.6, 1.1, 0.7], [11.2, 0.0, 0.9, 0.6]];
const shapes = (cells) => { const cuts = []; cells.forEach((c, i) => { if (c.next[1] !== undefined) cuts.push([c, cells[c.next[1]]]); }); return { main: curve(cells.map((c) => [c.x, c.y]), true, 0.3), cuts, lands: LANDS.map((a) => isle(...a)) }; };
const st = (g, p, wd, c) => { g.strokeStyle = c; g.lineWidth = wd; g.stroke(p); };
const seg = (a, b) => { const p = new Path2D(); p.moveTo(a.x, a.y); p.lineTo(b.x, b.y); return p; };

/** Bóng đặc của toàn bộ đường và đảo, màu trắng: game nhuộm màu rồi xếp chồng làm thành đường */
export function paintSide(cv, cells) {
  const { g } = kit(cv, { ...BAN, ppu: BAN.ppu / 2 }), { main, cuts, lands } = shapes(cells); g.lineJoin = g.lineCap = 'round'; g.fillStyle = '#fff';
  for (const p of lands) { g.fill(p); st(g, p, 0.4, '#fff'); } st(g, main, 2.14, '#fff'); g.lineCap = 'butt'; for (const [a, b] of cuts) st(g, seg(a, b), 1.52, '#fff');
}
export function paintBoard(cv, cells) {
  const { g, rr, line, poly, fill } = kit(cv, BAN, 5), { main, cuts, lands } = shapes(cells), N = cells.length; g.lineJoin = g.lineCap = 'round';
  // lá súng trên mặt nước
  for (const [x, y, s] of [[-15.6, 3.8, 1.2], [-14.6, 4.9, 0.8], [15.6, 6.2, 1.1], [12.4, 7.4, 1], [-12.4, 8.6, 0.9], [3.6, 1.4, 0.8], [1.9, 3.0, 0.9], [-5.6, 0.2, 0.9], [11.4, 9.6, 1], [-3.2, 8.6, 1], [4.1, -5.6, 0.8], [0.3, 9.8, 0.8], [-13.6, -3.7, 1], [11.0, -8.4, 1.1], [16.2, -5.8, 1]]) { fill(ell(x, y + 0.04, 0.44 * s, 0.4 * s), '#2A1539'); poly([[x, y], ...Array.from({ length: 13 }, (_, i) => { const a = -0.5 + (i / 12) * 5.6; return [x + Math.cos(a) * 0.38 * s, y + Math.sin(a) * 0.35 * s]; })], '#5FA98F', 0.03); }
  g.lineJoin = g.lineCap = 'round';
  // cầu gỗ đỏ
  for (const [A, B] of cuts) {
    const dx = B.x - A.x, dy = B.y - A.y, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, p = seg(A, B); g.lineCap = 'butt'; st(g, p, 1.52, C.ink); st(g, p, 1.38, '#D9794F');
    const n = Math.round(l / 0.36); for (let i = 1; i < n; i++) { const t = i / n, x = A.x + dx * t, y = A.y + dy * t; g.strokeStyle = i % 2 ? '#A5513F' : '#B85F44'; g.lineWidth = 0.055; g.beginPath(); g.moveTo(x + nx * 0.68, y + ny * 0.68); g.lineTo(x - nx * 0.68, y - ny * 0.68); g.stroke(); }
    for (const s of [-1, 1]) { const q = new Path2D(); q.moveTo(A.x + nx * s * 0.58, A.y + ny * s * 0.58); q.lineTo(B.x + nx * s * 0.58, B.y + ny * s * 0.58); st(g, q, 0.16, C.ink); st(g, q, 0.08, '#FFB36B'); } g.lineCap = 'round';
  }
  // nền đá
  const all = (wd, c, grow) => { for (const p of lands) { g.fillStyle = c; g.fill(p); if (grow) st(g, p, grow, c); } st(g, main, wd, c); };
  all(2.14, C.ink, 0.4); all(2.0, '#94679E', 0.26); all(1.9, '#C39AC4', 0.16); all(1.66, '#A67BAE', 0);
  // đá lát loang lổ, chỉ nằm trong đường và đảo
  { g.save(); const clip = new Path2D(); for (const p of lands) clip.addPath(p); g.lineCap = 'round'; const on = (x, y) => { g.lineWidth = 1.36 * BAN.ppu; const P = BAN.ppu, X = (x + BAN.w / 2) * P, Y = (y + BAN.h / 2) * P; g.lineWidth = 1.36; return g.isPointInStroke(main, X, Y) || g.isPointInPath(clip, X, Y); };
    for (let i = 0; i < 2600; i++) { const x = rr(-16.5, 16.5), y = rr(-10.6, 9), r = rr(0.1, 0.23); if (!on(x, y) || !on(x + r, y) || !on(x - r, y) || !on(x, y + r) || !on(x, y - r)) continue; fill(ell(x, y, r, r * rr(0.66, 0.95), rr(0, 3), 6), ['#9C70A7', '#B188BA', '#9A6CA8', '#AC82B5'][i % 4]); } g.restore(); }
  // mạch đá, không còn mũi tên một chiều vì người chơi có thể đi ngược
  for (let i = 0; i < N; i++) { const a = cells[i], b = cells[(i + 1) % N], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l; for (const t of [0.36, 0.5, 0.64]) { const x = a.x + dx * t, y = a.y + dy * t; g.strokeStyle = '#8A5F98'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(x + nx * 0.72, y + ny * 0.72); g.lineTo(x - nx * 0.72, y - ny * 0.72); g.stroke(); } }
  for (let i = 0; i < 90; i++) { const [x0, y0, a, b] = LANDS[i % LANDS.length], t = rr(0, 6.28), q = rr(0.2, 0.92), x = x0 + Math.cos(t) * a * q, y = y0 + Math.sin(t) * b * q, l = rr(0.1, 0.26); line([[x - l, y], [x, y + rr(-0.05, 0.05)], [x + l, y]], 0.05, i % 2 ? '#8A5F98' : '#BB92BF'); }
  // thảm trước bàn Diêm Vương
  { const p = new Path2D(); p.rect(-1.5, 0.35, 3, 1.5); st(g, p, 0.18, C.ink); g.fillStyle = '#A63C3A'; g.fill(p); const q = new Path2D(); q.rect(-1.33, 0.52, 2.66, 1.16); st(g, q, 0.08, '#FFC537'); }
  grain(g, cv.width, cv.height, 0.05);
}
/** Ô nước lặp lại được theo cả hai chiều */
export function paintWater(cv) {
  const T = BAN.tile, { g, rr } = kit(cv, { w: T, h: T, ppu: 64 }, 9); g.fillStyle = '#4F2A93'; g.fillRect(-T, -T, 2 * T, 2 * T);
  for (let i = 0; i < 150; i++) { const x = rr(-T / 2, T / 2), y = rr(-T / 2, T / 2), l = rr(0.25, 0.9), w = rr(0.05, 0.1), c = i % 3 ? '#6538AB' : '#40207C', m = rr(-0.03, 0.03); for (const dx of [-T, 0, T]) for (const dy of [-T, 0, T]) if (Math.abs(x + dx) < T / 2 + 1 && Math.abs(y + dy) < T / 2 + 1) { g.fillStyle = c; g.fill(stroke([[x + dx - l, y + dy], [x + dx, y + dy - 0.04], [x + dx + l, y + dy + m]], w, 0.2, 0.15)); } }
}
