// Bản đồ Chợ Đêm Âm Phủ: đường đá chạy trên sông, các lối tắt là cầu gỗ đỏ. Toạ độ ô lấy từ packages/shared/src/board.ts.
import { kit } from './arena.js';
import { C, curve, ell, grain } from './ink.js';

export const BAN = { w: 34, h: 17.4, ppu: 88, cy: 1.3, k: 0.62 };
const INK2 = '#2A1539';

export function paintBoard(cv, cells) {
  const { w, h, cy, k } = BAN, { g, rr, fill, line, poly, fig, cloud, farRoof, stall, gate } = kit(cv, BAN, 5), Y = (y) => y * k + cy;
  // trời
  g.fillStyle = '#6A35A0'; g.fillRect(-w / 2, -h / 2, w, h);
  const M = [10.4, -7.0]; fill(ell(...M, 1.35, 1.3), '#FFDCA6'); { g.save(); g.clip(curve(ell(...M, 1.35, 1.3))); fill(ell(M[0] - 0.3, M[1] - 0.2, 1.35, 1.3), '#FFE9C4'); g.restore(); }
  for (const [x, y, q, c] of [[-13.6, -6.9, 1.7, '#8445B4'], [-6.4, -7.5, 1.5, '#8445B4'], [0.8, -7.0, 1.4, '#8445B4'], [6.6, -7.6, 1.1, '#8445B4'], [14.4, -6.5, 1.5, '#8D4CBC'], [11.6, -6.2, 0.9, '#9A58C4']]) cloud(x, y, q, c);
  for (const [x, y, s] of [[-15, -5.55, 1.3], [-11.6, -5.4, 1], [-0.6, -5.35, 0.95], [2.3, -5.45, 1.15], [8.9, -5.35, 0.95], [12.2, -5.45, 1.15], [15.6, -5.4, 1.1]]) { farRoof(x, y, s, '#43216F'); farRoof(x, y - 0.55 * s, s * 0.62, '#43216F'); for (let i = -1; i <= 1; i++) fill(ell(x + i * 0.38 * s, y + 0.42 * s, 0.1 * s, 0.16 * s), '#F2914E'); }
  g.fillStyle = 'rgba(106,53,160,.26)'; g.fillRect(-w / 2, -h / 2, w, h / 2 - 4.7);
  // sông
  g.fillStyle = '#4F2A93'; g.fillRect(-w / 2, -4.7, w, h);
  for (let i = 0; i < 380; i++) { const x = rr(-16.9, 16.9), y = rr(-4.45, 8.6), l = rr(0.25, 0.95); line([[x - l, y], [x, y - 0.03], [x + l, y + rr(-0.02, 0.02)]], rr(0.045, 0.09), i % 3 ? '#6538AB' : '#40207C'); }
  for (const [x, y] of [[-14.6, -2.6], [15.0, -3.2], [14.9, 4.0], [-14.8, 5.6], [10.2, 0.6], [-5.8, -2.0], [9.8, 6.6], [-6.4, 1.2]]) for (let i = 0; i < 5; i++) { const l = 0.32 - i * 0.045; line([[x - l, y + i * 0.17], [x + l, y + i * 0.17 + rr(-0.03, 0.03)]], 0.085, i % 2 ? '#E0773F' : '#F5A052'); }
  for (const [x, y, s] of [[-15.4, 3.6, 1.1], [-14.2, 4.2, 0.8], [15.3, 1.9, 1], [12.8, 5.6, 1], [-12.2, 7.4, 0.9], [3.6, 0.9, 0.7], [3.4, 2.4, 0.8], [-5.2, 0.3, 0.8], [8.6, 7.5, 1], [-3.4, 7.3, 0.9], [4.2, -2.2, 0.75], [1.0, 7.6, 0.8]]) { fill(ell(x, y + 0.05, 0.42 * s, 0.17 * s), INK2); poly([[x, y], ...Array.from({ length: 13 }, (_, i) => { const a = -0.5 + (i / 12) * 5.6; return [x + Math.cos(a) * 0.38 * s, y + Math.sin(a) * 0.145 * s]; })], '#5FA98F', 0.03); }

  // đường: nét rộng trong không gian mặt đất rồi nén dọc
  const N = cells.length, main = curve(cells.map((c) => [c.x, c.y]), true, 0.3), cuts = [];
  cells.forEach((c, i) => { if (c.next[1] !== undefined) cuts.push([i, c.next[1]]); });
  const ground = (dy, fn) => { g.save(); g.translate(0, cy + dy); g.scale(1, k); g.lineJoin = g.lineCap = 'round'; fn(); g.restore(); };
  const st = (p, wd, c) => { g.strokeStyle = c; g.lineWidth = wd; g.stroke(p); };
  const isle = (x, y, rx, ry) => curve(ell(x, y, rx, ry, 0, 12));
  const plaza = isle(0, 0.55, 2.7, 1.3), lands = [[-11.4, -6.2, 1.9, 1.15], [-7.9, -8.6, 1.7, 0.95], [-4.6, -9.0, 2.3, 0.95], [4.6, -9.2, 2.2, 1.0], [9.8, -5.6, 1.5, 1.05], [14.3, -1.4, 1.6, 1.25], [13.4, 3.2, 1.6, 1.15], [6.1, 0.25, 1.4, 0.85], [8.4, 6.5, 1.5, 1.05], [2.5, 5.75, 1.25, 0.6], [-8.6, 7.9, 1.7, 1.0], [-10.0, 2.0, 1.7, 1.0], [-14.0, 0.5, 1.6, 1.5]].map((a) => isle(...a));
  // lối tắt: cầu gỗ đỏ
  for (const [a, b] of cuts) {
    const A = cells[a], B = cells[b], dx = B.x - A.x, dy = B.y - A.y, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, p = new Path2D(); p.moveTo(A.x, A.y); p.lineTo(B.x, B.y);
    ground(0.42, () => { g.lineCap = 'butt'; st(p, 1.6, 'rgba(28,17,36,.4)'); });
    ground(0.2, () => { st(p, 1.52, C.ink); }); ground(0.16, () => { st(p, 1.4, '#74323A'); });
    ground(0, () => {
      st(p, 1.52, C.ink); st(p, 1.38, '#D9794F');
      const n = Math.round(l / 0.36); g.lineCap = 'butt';
      for (let i = 1; i < n; i++) { const t = i / n, x = A.x + dx * t, y = A.y + dy * t; g.strokeStyle = i % 2 ? '#A5513F' : '#B85F44'; g.lineWidth = 0.055; g.beginPath(); g.moveTo(x + nx * 0.68, y + ny * 0.68); g.lineTo(x - nx * 0.68, y - ny * 0.68); g.stroke(); }
      // mũi tên một chiều
      for (const t of [0.36, 0.5, 0.64]) { const x = A.x + dx * t, y = A.y + dy * t, ux = dx / l, uy = dy / l, c = new Path2D(); c.moveTo(x - ux * 0.18 + nx * 0.34, y - uy * 0.18 + ny * 0.34); c.lineTo(x + ux * 0.2, y + uy * 0.2); c.lineTo(x - ux * 0.18 - nx * 0.34, y - uy * 0.18 - ny * 0.34); g.lineCap = 'round'; g.strokeStyle = C.ink; g.lineWidth = 0.27; g.stroke(c); g.strokeStyle = '#FFE48A'; g.lineWidth = 0.14; g.stroke(c); }
    });
    const m = Math.max(3, Math.round(l / 1.15));
    for (const s of [-1, 1]) for (let i = 1; i < m; i++) { const t = i / m; fig(A.x + dx * t + nx * s * 0.8, Y(A.y + dy * t + ny * s * 0.8) + 0.05, 0.0062, (f) => { f.part([[-11, -46], [11, -46], [12, 6], [-12, 6]], { fill: '#C2543B', shade: '#8E3237', sh: [6, 0], line: 5, k: 0.05 }); f.part(ell(0, -54, 15, 14), { fill: '#FFC537', shade: '#E08A1A', sh: [4, 5], line: 5 }); }, 8); }
  }
  // nền đá
  const all = (dy, wd, c, grow) => ground(dy, () => { for (const p of [...lands, plaza]) { g.fillStyle = c; g.fill(p); st(p, grow, c); } st(main, wd, c); });
  all(0.62, 2.3, 'rgba(28,17,36,.4)', 0.5); all(0.42, 2.14, C.ink, 0.4); all(0.36, 2.0, '#6B4179', 0.26);
  all(0, 2.14, C.ink, 0.4); all(0, 2.0, '#94679E', 0.26); all(-0.03, 1.9, '#C39AC4', 0.16); all(0, 1.62, '#A67BAE', -0);
  ground(0, () => { for (const p of [...lands, plaza]) { g.fillStyle = '#A67BAE'; g.fill(p); } });
  // mạch đá trên đường
  ground(0, () => { g.save(); const len = 74; for (let i = 0; i < N; i++) { const a = cells[i], b = cells[(i + 1) % N], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy); void len; for (const t of [0.36, 0.5, 0.64]) { const x = a.x + dx * t, y = a.y + dy * t, nx = -dy / l, ny = dx / l; g.strokeStyle = '#8A5F98'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(x + nx * 0.72, y + ny * 0.72); g.lineTo(x - nx * 0.72, y - ny * 0.72); g.stroke(); } const x = a.x + dx * 0.5, y = a.y + dy * 0.5, ux = dx / l, uy = dy / l, c = new Path2D(); c.moveTo(x - ux * 0.1 - uy * 0.2, y - uy * 0.1 + ux * 0.2); c.lineTo(x + ux * 0.13, y + uy * 0.13); c.lineTo(x - ux * 0.1 + uy * 0.2, y - uy * 0.1 - ux * 0.2); g.strokeStyle = '#6B4179'; g.lineWidth = 0.13; g.stroke(c); } g.restore(); });
  for (let i = 0; i < 26; i++) { const [x0, y0, a, b] = [[0, 0.8, 2.4, 1.2], [-11.4, -6.2, 1.5, 0.8], [14.3, -1.4, 1.3, 0.9], [4.6, -9.2, 1.8, 0.7]][i % 4], t = rr(0, 6.28), q = rr(0.2, 1), x = x0 + Math.cos(t) * a * q, y = Y(y0 + Math.sin(t) * b * q), l = rr(0.1, 0.24); line([[x - l, y], [x, y + rr(-0.04, 0.04)], [x + l, y]], 0.045, i % 2 ? '#8A5F98' : '#BB92BF'); }
  // thảm trước bàn Diêm Vương
  ground(0, () => { const p = new Path2D(); p.rect(-1.45, 0.3, 2.9, 1.15); st(p, 0.18, C.ink); g.fillStyle = '#A63C3A'; g.fill(p); const q = new Path2D(); q.rect(-1.3, 0.45, 2.6, 0.85); st(q, 0.07, '#FFC537'); });

  // công trình, vẽ từ xa tới gần
  const B = [];
  const at = (y, fn) => B.push([y, fn]);
  const bank = (x, y, s) => at(y, () => fig(x, Y(y), 0.0098 * s, (f) => {
    f.part([[-92, 0, 1], [-92, -96, 1], [92, -96, 1], [92, 0, 1]], { fill: '#C2745A', shade: '#8E4146', hi: '#E09A78', sh: [16, 0], line: 6, k: 0.02 });
    f.part([[-104, -92, 1], [104, -92, 1], [104, -112, 1], [-104, -112, 1]], { fill: '#FFC537', shade: '#E08A1A', sh: [0, 7], line: 6, k: 0.02 });
    f.part([[-90, -112], [-86, -160], [-50, -202], [0, -216], [50, -202], [86, -160], [90, -112]], { fill: '#FFC537', shade: '#E08A1A', hi: '#FFE995', sh: [14, 12], hh: [5, 6], line: 6 });
    for (const x0 of [-44, 0, 44]) f.line([[x0 * 0.25, -212], [x0 * 1.05, -166], [x0 * 1.3, -114]], 5, 0.4, 0.8, '#C97A12');
    f.part([[-9, -214], [9, -214], [5, -244], [0, -256, 1], [-5, -244]], { fill: '#F74431', shade: '#B9222B', sh: [3, 4], line: 6 });
    f.part([[-36, 0, 1], [-36, -48], [0, -76], [36, -48], [36, 0, 1]], { fill: '#3A1B57', line: 7, sh: null }); f.dot([[-22, 0, 1], [-22, -42], [0, -60], [22, -42], [22, 0, 1]], '#FFB24A', 0);
    for (const x0 of [-64, 64]) { f.dot([[x0 - 13, -30], [x0 - 13, -62], [x0 + 13, -62], [x0 + 13, -30]], '#FFD98A', 6, 0.1); f.line([[x0, -62], [x0, -30]], 5, 1, 1); }
    f.part(ell(0, -132, 25, 25), { fill: '#FFF0DA', shade: '#E3C3B0', sh: [3, 5], line: 6 }); f.dot([[-7, -139, 1], [7, -139, 1], [7, -125, 1], [-7, -125, 1]], C.ink, 0, 0);
  }, 9));
  const furnace = (x, y, s) => at(y, () => fig(x, Y(y), 0.0098 * s, (f) => {
    f.part([[26, -90], [30, -196], [66, -196], [70, -90]], { fill: '#8E6470', shade: '#6B4179', sh: [10, 0], line: 6, k: 0.05 }); f.part([[24, -188], [72, -188], [72, -208], [24, -208]], { fill: '#B58FB0', shade: '#83588F', sh: [5, 6], line: 6, k: 0.08 });
    f.part([[-86, 0], [-92, -70], [-60, -124], [0, -140], [60, -124], [92, -70], [86, 0]], { fill: '#A5513F', shade: '#74323A', hi: '#CF7A5C', sh: [14, 12], line: 6 });
    for (const [a, b, c] of [[-74, -40, -44], [40, 74, -52], [-52, -20, -104], [16, 50, -108]]) f.line([[a, c], [b, c]], 5, 0.7, 0.7, '#74323A');
    f.part([[-46, 0, 1], [-46, -50], [0, -84], [46, -50], [46, 0, 1]], { fill: '#2A1539', line: 7, sh: null }); f.dot([[-34, 0, 1], [-30, -30], [-16, -24], [-6, -62, 1], [6, -34], [18, -50, 1], [34, 0, 1]], '#FF751E', 0); f.dot([[-18, 0, 1], [-12, -20], [0, -38, 1], [10, -16], [16, 0, 1]], '#FFD75A', 0);
  }, 9));
  const booth = (x, y, s) => at(y, () => fig(x, Y(y), 0.0098 * s, (f) => {
    f.part([[-44, 0, 1], [-44, -96, 1], [44, -96, 1], [44, 0, 1]], { fill: '#E9566A', shade: '#A02C48', sh: [12, 0], line: 6, k: 0.02 }); f.dot([[-30, -82], [30, -82], [30, -42], [-30, -42]], '#FFD98A', 6, 0.08);
    f.dot([[-14, -42, 1], [-14, -60], [0, -72], [14, -60], [14, -42, 1]], '#9FEBCB', 5); f.dot(ell(-5, -58, 2.6, 4), C.ink); f.dot(ell(6, -58, 2.6, 4), C.ink);
    f.part([[-62, -92, 1], [-40, -122, 1], [40, -122, 1], [62, -92, 1]], { fill: '#FFF0DA', shade: '#E3C3B0', sh: [0, 8], line: 6, k: 0.05 }); for (const a of [-34, -2, 30]) f.dot([[a - 9, -121, 1], [a + 5, -121, 1], [a + 9, -93, 1], [a - 9, -93, 1]], '#F74431', 0, 0);
  }, 9));
  bank(-11.9, -6.0, 0.95); bank(4.6, -9.2, 0.95); bank(14.7, -1.2, 0.95); bank(2.5, 5.85, 0.46); bank(-10.2, 2.3, 0.62);
  furnace(-8.1, -8.5, 0.8); furnace(13.8, 3.4, 0.8); furnace(-8.8, 8.2, 0.78); booth(10.1, -5.5, 0.85); booth(8.7, 6.7, 0.85);
  const shop = (x, y, s) => at(y, () => { stall(x, Y(y), s, '#FFB36B', '#D9794F'); fig(x, Y(y) - 1.98 * s, 0.0085 * s, (f) => { f.part([[-58, -26], [58, -26], [58, 18], [-58, 18]], { fill: '#A63C3A', shade: '#7B2632', sh: [4, 6], line: 6, k: 0.1 }); f.part(ell(0, -4, 17), { fill: '#FFC537', shade: '#E08A1A', sh: [2, 4], line: 5, out: false }); f.dot([[-5, -9, 1], [5, -9, 1], [5, 1, 1], [-5, 1, 1]], C.ink, 0, 0); }, 8); });
  shop(-4.6, -8.9, 0.92); shop(6.0, 0.35, 0.68);
  at(0.3, () => gate(-14.2, Y(0.35), 0.78));
  B.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]());
  grain(g, cv.width, cv.height, 0.05);
}
