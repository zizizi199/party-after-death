// Diêm Vương: MC kiêm trọng tài, ngồi sau bàn xử án giữa chợ. Gốc toạ độ ở chân bàn.
import { C, ell, Fig } from './ink.js';

const SK = '#F0936B', SKS = '#CC6250', SKH = '#FFB48C', RB = '#7B3FA6', RBS = '#532679', BK = '#2C1A3B', BKH = '#4A3060', GD = '#FFC537', GDS = '#E08A1A', WD = '#C2543B', WDS = '#8E3237';

/** mood: calm | laugh | angry | sly; i: 0..3 */
export function vua(mood, i) {
  const a = (i / 4) * Math.PI * 2, s = Math.sin(a), talk = i % 2, bob = mood === 'laugh' ? Math.abs(s) * 10 : s * 3, sq = mood === 'laugh' ? 1 + s * 0.035 : 1 + s * 0.012;
  const f = new Fig((x, y) => (y > -78 ? [x, y] : [x * (2 - sq), -78 + (y + 78) * sq - bob]));
  const tilt = mood === 'sly' ? 0.07 : mood === 'laugh' ? s * 0.05 : 0;
  const H = (p) => p.map((q) => { const c = Math.cos(tilt), n = Math.sin(tilt), x = q[0], y = q[1] + 110; return [x * c - y * n, x * n + y * c - 110, ...q.slice(2)]; });
  // áo
  const b = f.part([[-118, -70], [-126, -112], [-96, -146], [-40, -158], [40, -158], [96, -146], [126, -112], [118, -70]], { fill: RB, shade: RBS, hi: '#A263CC', sh: [10, 14] });
  f.inside(b, [[-46, -166, 1], [46, -166, 1], [22, -60, 1], [-22, -60, 1]], GD); f.inside(b, [[-30, -166, 1], [30, -166, 1], [10, -60, 1], [-10, -60, 1]], '#A63C3A');
  // tai + mặt
  for (const k of [-1, 1]) f.part(H(ell(k * 84, -206, 17, 23)), { fill: SK, shade: SKS, sh: [3, 6], line: 7 });
  f.part(H([[-82, -190], [-84, -238], [-54, -272], [0, -280], [54, -272], [84, -238], [82, -190], [48, -152], [0, -144], [-48, -152]]), { fill: SK, shade: SKS, hi: SKH, sh: [7, 9] });
  // mắt
  const E = (x, k) => {
    if (mood === 'laugh') { f.line(H([[x - 20, -210], [x - 6, -225], [x + 8, -225], [x + 20, -210]]), 11, 0.5, 0.5); return; }
    const ry = mood === 'sly' ? 12 : 17, [c] = H([[x, -214]]), e = f.dot(ell(c[0], c[1], 18, ry), '#FFF6DC', 7);
    const px = mood === 'sly' ? 7 : mood === 'angry' ? -k * 4 : s * 3; f.inside(e, ell(c[0] + px, c[1] + 1, 7, 8), C.ink);
    if (mood === 'sly') f.inside(e, [[c[0] - 26, c[1] - 22, 1], [c[0] + 26, c[1] - 22, 1], [c[0] + 26, c[1] - 3, 1], [c[0] - 26, c[1] - 3, 1]], SKS);
  };
  E(-32, -1); E(32, 1);
  const up = mood === 'sly' ? 12 : 0, an = mood === 'angry';
  f.part(H(an ? [[-60, -248], [-34, -240], [-8, -222], [-12, -232], [-34, -256], [-58, -260]] : [[-62, -232], [-46, -246], [-18, -244], [-12, -236], [-32, -234], [-52, -228]]), { fill: BK, line: 0, out: false });
  f.part(H(an ? [[60, -248], [34, -240], [8, -222], [12, -232], [34, -256], [58, -260]] : [[62, -232 - up], [46, -246 - up], [18, -244 - up], [12, -236 - up], [32, -234 - up], [52, -228 - up]]), { fill: BK, line: 0, out: false });
  // râu
  const w = s * 4;
  const br = f.part(H([[-76, -196], [-62, -182], [-30, -186], [0, -180], [30, -186], [62, -182], [76, -196], [82, -158], [64, -118], [38, -94 + w], [16, -100], [0, -76 + w], [-16, -100], [-38, -94 - w], [-64, -118], [-82, -158]]), { fill: BK, shade: '#1E1029', hi: BKH, sh: [6, 9] }); void br;
  // miệng
  const [m] = H([[0, -160]]), mo = mood === 'laugh' ? 24 : an ? 13 + talk * 7 : 5 + talk * 11;
  if (mood === 'sly' && !talk) f.line([[m[0] - 24, m[1] - 2], [m[0] - 4, m[1] + 6], [m[0] + 26, m[1] - 10]], 9, 0.4, 0.4, '#FF8C74');
  else { const t = f.dot([[m[0] - 32, m[1] - 9, 1], [m[0], m[1] - 6], [m[0] + 32, m[1] - 9, 1], [m[0] + 22, m[1] + mo * 0.7], [m[0], m[1] + mo], [m[0] - 22, m[1] + mo * 0.7]], '#5A1428', 6); f.inside(t, [[m[0] - 34, m[1] - 16, 1], [m[0] + 34, m[1] - 16, 1], [m[0] + 30, m[1] - 1], [m[0], m[1] + 2], [m[0] - 30, m[1] - 1]], '#FFF6DC'); f.inside(t, ell(m[0], m[1] + mo, 17, 9), '#FF5260'); }
  // ria mép
  for (const k of [-1, 1]) f.part(H([[k * 3, -182], [k * 26, -188], [k * 52, -178], [k * 78, -184 - w], [k * 92, -204, 1], [k * 76, -168], [k * 48, -162], [k * 20, -168]]), { fill: BK, shade: '#1E1029', hi: BKH, sh: [3, 5], line: 6 });
  f.part(H([[-17, -196], [-9, -210], [9, -210], [17, -196], [8, -183], [-8, -183]]), { fill: '#F47A5C', shade: SKS, hi: SKH, sh: [3, 5], line: 6, out: false });
  // mũ
  f.part(H([[-76, -254], [-70, -302], [70, -302], [76, -254], [40, -266], [0, -270], [-40, -266]]), { fill: BK, shade: '#1E1029', hi: BKH, sh: [6, 8], k: 0.18 });
  f.part(H([[-82, -246], [-44, -262], [0, -266], [44, -262], [82, -246], [80, -264], [42, -280], [0, -284], [-42, -280], [-80, -264]]), { fill: GD, shade: GDS, hi: '#FFE995', sh: [3, 6], line: 7 });
  f.part(H(ell(0, -276, 14, 16)), { fill: '#F74431', shade: '#B9222B', hi: '#FF8A6C', sh: [3, 5], line: 6 });
  f.part(H([[-104, -306, 1], [104, -306, 1], [118, -326, 1], [-118, -326, 1]]), { fill: GD, shade: GDS, sh: [0, 9], line: 7, k: 0.05 });
  for (const x of [-92, -72, 72, 92]) for (let j = 0; j < 3; j++) f.part(H(ell(x + s * j * 1.5, -294 + j * 15, 6.5, 7)), { fill: j % 2 ? '#F74431' : C.mint, line: 5, sh: null });
  // tay phải cầm búa
  const hit = an ? [0, -34, -50, -16][i] : mood === 'laugh' ? -8 - s * 8 : 0;
  const hx = 104, hy = -92 + hit;
  f.part([[hx + 2, hy - 8], [hx + 12, hy - 10], [hx + 46, hy - 60], [hx + 37, hy - 66]], { fill: '#C98A4B', shade: '#95592F', sh: [3, 3], line: 6, k: 0.1 });
  f.part([[hx + 14, hy - 78], [hx + 34, hy - 98], [hx + 72, hy - 68], [hx + 54, hy - 46]], { fill: WD, shade: WDS, hi: '#EE8157', sh: [5, 7], line: 7, k: 0.14 });
  f.part([[hx - 26, hy + 14], [hx - 22, hy - 10], [hx - 2, hy - 22], [hx + 20, hy - 14], [hx + 22, hy + 6], [hx + 4, hy + 20]], { fill: SK, shade: SKS, hi: SKH, sh: [4, 6], line: 7 }); f.line([[hx + 18, hy - 6], [hx + 4, hy - 6]], 5, 0.9, 0.2);
  // bàn
  f.part([[-150, -84, 1], [150, -84, 1], [140, 0, 1], [-140, 0, 1]], { fill: WD, shade: WDS, sh: [0, 0], k: 0.04 });
  f.part([[-162, -98, 1], [162, -98, 1], [158, -76, 1], [-158, -76, 1]], { fill: '#E8784C', shade: '#A9402F', sh: [0, 9], line: 7, k: 0.05 });
  const pl = f.dot([[-46, -66], [46, -66], [46, -14], [-46, -14]], GD, 7, 0.1); f.inside(pl, [[-50, -22], [50, -22], [50, -4], [-50, -4]], GDS, 0.1);
  f.dot(ell(0, -40, 15, 15), '#A63C3A', 0); f.dot([[-5, -45, 1], [5, -45, 1], [5, -35, 1], [-5, -35, 1]], GD, 0, 0);
  for (const x of [-98, 98]) f.dot(ell(x, -40, 16, 18), '#8E3237', 6);
  // tay trái đặt lên bàn
  f.part([[-122, -92], [-116, -112], [-94, -118], [-76, -106], [-76, -90], [-96, -84]], { fill: SK, shade: SKS, hi: SKH, sh: [4, 6], line: 7 }); for (const x of [-104, -92]) f.line([[x, -88], [x + 1, -100]], 5, 0.9, 0.2);
  return f;
}
