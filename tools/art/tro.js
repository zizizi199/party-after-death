// Đồ dùng riêng của từng minigame: thuyền, món cúng, quan tài rơi, vũng nước, máy ảnh, thẻ nhiệm vụ.
import { C, curve, ell, Fig, stroke } from './ink.js';
import { CHARS } from './chars.js';
import { ANIM } from './frames.js';
import { chicken } from './props.js';
import { xeSau, xeTruoc } from './xe.js';
const TAU = Math.PI * 2, rot = (p, a, x = 0, y = 0) => p.map((q) => [x + q[0] * Math.cos(a) - q[1] * Math.sin(a), y + q[0] * Math.sin(a) + q[1] * Math.cos(a), ...q.slice(2)]);

// ---------- thuyền: 0 vàng (1 chỗ), 1 bạc (1–2 chỗ), 2 gỗ (chở cả hội) ----------
const TH = [[130, ['#FFC22A', '#D8851A', '#FFE98F'], '#F74431'], [175, ['#C9D3EC', '#8493BE', '#F4F7FF'], '#5B8CFF'], [250, ['#C27A48', '#87492F', '#E8A874'], '#65EDBE']];
export function thuyenSau(i) {
  const [w, [W, S, H]] = TH[i], f = new Fig();
  f.part([[-w, -58], [-w - 26, -96, 1], [-w + 14, -78], [0, -66], [w - 14, -78], [w + 26, -96, 1], [w, -58], [w * 0.6, -34], [-w * 0.6, -34]], { fill: W, shade: S, hi: H, sh: [5, 8] });
  f.dot([[-w + 14, -62], [0, -56], [w - 14, -62], [w * 0.62, -38], [-w * 0.62, -38]], i === 2 ? '#5A2F24' : '#4A2C3A', 6);
  return f;
}
export function thuyenTruoc(i) {
  const [w, [W, S, H], ac] = TH[i], f = new Fig();
  f.part([[-w - 24, -92, 1], [-w + 8, -60], [-w * 0.45, -42], [0, -38], [w * 0.45, -42], [w - 8, -60], [w + 24, -92, 1], [w + 6, -30], [w * 0.68, 10], [0, 22], [-w * 0.68, 10], [-w - 6, -30]], { fill: W, shade: S, hi: H, sh: [8, 15], k: 0.28 });
  f.line([[-w + 6, -36], [-w * 0.45, -16], [0, -11], [w * 0.45, -16], [w - 6, -36]], 6, 0.3, 0.3, S);
  if (i === 2) for (const x of [-150, -60, 40, 140]) f.line([[x, -4], [x + 40, -1]], 5, 0.3, 0.3, S);
  // biển đầu mũi
  f.part(ell(0, -10, 27, 25), { fill: '#FFF0DA', shade: '#E3C3B0', sh: [3, 5], line: 7 });
  f.part([[-w - 34, -96], [-w - 20, -116], [-w - 6, -100], [-w - 14, -84], [-w - 28, -82]], { fill: ac, shade: C.dark, sh: [3, 5], line: 6 }); f.part([[w + 34, -96], [w + 20, -116], [w + 6, -100], [w + 14, -84], [w + 28, -82]], { fill: ac, shade: C.dark, sh: [3, 5], line: 6 });
  return f;
}

// ---------- mâm cỗ ----------
const dia = (f, c = '#FFF0DA') => { f.part(ell(0, 0, 92, 48), { fill: c, shade: '#D9B59A', sh: [0, 11], line: 0 }); f.dot(ell(0, -5, 70, 33), '#F3DCC0', 0); f.dot(ell(0, -7, 66, 30), '#FFF8EA', 0); };
export const MON = [
  () => { const f = new Fig(); dia(f, '#FFD98A'); const g = { fill: '#E8913A', shade: '#B9602A', hi: '#FFBE6B', line: 8 }; f.part([[-44, -14], [-58, -44], [-34, -76], [6, -86], [42, -70], [58, -40], [42, -14], [0, -4]], { ...g, sh: [9, 13] }); f.part([[-40, -28], [-64, -26], [-74, -38], [-60, -50], [-36, -50]], { ...g, sh: [3, 6] }); f.part([[36, -26], [62, -24], [84, -44], [92, -40], [90, -54], [80, -56], [58, -46], [38, -48]], { ...g, sh: [3, 5] }); f.dot(ell(88, -47, 9, 8), '#FFF6DC', 6); f.line([[-20, -66], [0, -72], [20, -66]], 6, 0.3, 0.3, '#FFDFA6'); f.dot(ell(-52, -6, 13, 8), '#7FD14A', 5); f.dot(ell(50, -4, 13, 8), '#F74431', 5); return f; },
  () => { const f = new Fig(); dia(f); f.part([[-50, -20, 1], [-50, -66, 1], [0, -90, 1], [50, -66, 1], [50, -20, 1], [0, 3, 1]], { fill: '#4FA64A', shade: '#2F7038', sh: [0, 0], line: 8, k: 0.06 }); f.dot([[-46, -65, 1], [0, -87, 1], [46, -65, 1], [0, -43, 1]], '#7FD06A', 0, 0.05); f.dot([[0, -42, 1], [47, -64, 1], [47, -21, 1], [0, 0, 1]], '#2F7038', 0, 0.02); for (const p of [[[-25, -76], [24, -54], [24, -10]], [[24, -76], [-24, -54], [-24, -10]], [[-49, -43], [0, -20], [49, -43]]]) f.items.push({ kind: 'line', path: stroke(p, 9, 1, 1), fill: '#FFE6B4' }); return f; },
  () => { const f = new Fig(); dia(f); for (const [a, x, y] of [[-0.5, -22, -16], [-0.1, -4, -20], [0.32, 18, -18]]) f.part(rot([[-10, -64], [2, -66], [18, -40], [20, -10], [6, 10], [-8, 4], [0, -18], [-4, -44]], a, x, y), { fill: '#FFD63A', shade: '#EFA41C', hi: '#FFF09A', sh: [4, 6], line: 7 }); f.dot(ell(0, -84, 12, 9), '#8E5A2A', 6); return f; },
  () => { const f = new Fig(); f.part([[-74, -46], [74, -46], [62, -4], [30, 16], [-30, 16], [-62, -4]], { fill: '#6B4A85', shade: '#432358', hi: '#9B6BB8', sh: [10, 12], line: 0 }); f.part(ell(0, -48, 78, 25), { fill: '#8E5FA8', shade: '#6B4A85', sh: [0, 5], line: 7 }); f.dot(ell(0, -47, 63, 17), '#7BE04A', 6); for (const [x, y, r] of [[-30, -52, 8], [24, -44, 10], [4, -56, 6]]) f.dot(ell(x, y, r, r * 0.8), '#C5FF8F', 4); f.part([[-20, -62], [-17, -82], [0, -90], [17, -82], [20, -62], [12, -52], [-12, -52]], { fill: '#FFF0DA', shade: '#D9B59A', sh: [4, 6], line: 7 }); f.dot(ell(-7, -71, 5, 6), C.ink); f.dot(ell(8, -71, 5, 6), C.ink); return f; },
];

// ---------- quan tài rơi: hòm nằm vừa ô 132x132 ----------
const HM = [['#E8483C', '#A8262F', '#FF8566'], ['#3FBF9B', '#1F7F6A', '#8FF0CF'], ['#FFC22A', '#D0821A', '#FFE98F']];
export function hom(i, open) {
  const [W, S, H] = HM[i], f = new Fig(), T = [[-70, -140, 1], [40, -146, 1], [108, -112, 1], [70, -62, 1], [-60, -58, 1], [-112, -98, 1]], dn = 62;
  f.part([[-112, -98, 1], [-60, -58, 1], [70, -62, 1], [108, -112, 1], [108, -112 + dn, 1], [70, -62 + dn, 1], [-60, -58 + dn, 1], [-112, -98 + dn, 1]], { fill: S, line: 0, k: 0 }); f.dot([[-59, -55, 1], [69, -59, 1], [69, 0, 1], [-59, 3, 1]], W, 0, 0); f.line([[-60, -58], [-60, 2]], 6, 1, 1); f.line([[70, -62], [70, 0]], 6, 1, 1);
  if (open) { f.part(T, { fill: W, line: 7, k: 0 }); f.dot(T.map((q) => [q[0] * 0.84, (q[1] + 102) * 0.8 - 102, 1]), '#2A1539', 6, 0); f.part(rot(T, -0.75, -50, -150).map((q) => [q[0] * 0.95, q[1] - 6, 1]), { fill: W, shade: S, hi: H, sh: [8, 8], line: 7, k: 0 }); return f; }
  f.part(T, { fill: W, shade: S, hi: H, sh: [0, 0], line: 7, k: 0.02 }); f.dot(T.map((q) => [q[0] * 0.84, (q[1] + 102) * 0.78 - 102, 1]), W, 5, 0);
  f.dot(ell(-22, -103, 30, 22), '#FFF0DA', 6); f.dot(ell(-31, -105, 6, 7), C.ink); f.dot(ell(-12, -105, 6, 7), C.ink); f.line([[-32, -91], [-26, -94], [-18, -90], [-11, -93]], 4, 0.9, 0.9); f.dot(ell(44, -104, 17, 13), '#FFF0DA', 5); f.dot([[39, -108, 1], [49, -108, 1], [49, -100, 1], [39, -100, 1]], S, 0, 0);
  return f;
}
export function mayAnh() {
  const f = new Fig(); for (const [a, b] of [[-14, -62], [14, 58], [0, 4]]) f.part([[a - 7, -118], [a + 7, -118], [b + 7, 4], [b - 7, 4]], { fill: '#A5653B', shade: '#74402A', sh: [4, 0], line: 6, k: 0.02 });
  f.part([[-62, -206], [62, -206], [66, -118], [-66, -118]], { fill: '#6B4A63', shade: '#45304A', hi: '#8E6470', sh: [8, 10], line: 7, k: 0.08 }); f.part([[-78, -212], [-40, -240], [40, -240], [78, -212], [84, -150], [64, -160], [60, -196], [-60, -196], [-64, -160], [-84, -150]], { fill: '#432358', shade: '#2A1539', sh: [6, 8], line: 7 });
  f.part(ell(0, -160, 36, 36), { fill: C.gold, shade: '#E08A1A', hi: '#FFE995', sh: [4, 6], line: 7 }); f.dot(ell(0, -160, 23), '#2A1539', 6); f.dot(ell(-8, -168, 7, 6), '#FFFFFF'); f.part([[56, -232], [76, -262], [120, -262], [108, -228], [84, -218]], { fill: '#B58FB0', shade: '#7D5C80', sh: [4, 6], line: 7, k: 0.15 }); return f;
}
/** Ô cảnh báo: vuông 132 theo phối cảnh sàn */
export const O_CB = {
  vien: (g) => { const w = 115, h = 71; g.fillStyle = 'rgba(255,117,30,.28)'; g.fillRect(-w, -h, w * 2, h * 2); for (const [c, l] of [[C.ink, 15], ['#FF751E', 8]]) { g.strokeStyle = c; g.lineWidth = l; g.lineJoin = 'round'; g.strokeRect(-w + 5, -h + 5, w * 2 - 10, h * 2 - 10); } },
  bong: (g) => { const w = 115, h = 71; g.save(); g.beginPath(); g.roundRect(-w, -h, w * 2, h * 2, 14); g.clip(); g.fillStyle = 'rgba(28,17,36,.62)'; g.fillRect(-w, -h, w * 2, h * 2); g.strokeStyle = 'rgba(133,68,163,.8)'; g.lineWidth = 12; for (let i = -8; i < 12; i++) { g.beginPath(); g.moveTo(i * 34 - 90, h + 6); g.lineTo(i * 34 + 60, -h - 6); g.stroke(); } g.restore(); },
};
export const VUNG = {
  nuoc: () => { const f = new Fig(); const p = f.dot([[-90, 2], [-60, -22], [-10, -16], [30, -30], [84, -12], [92, 10], [50, 24], [4, 18], [-46, 28]], '#8FB4F2', 7); f.inside(p, [[-50, -8], [-10, -10], [20, -16], [50, -8], [10, -2], [-30, 0]], '#D7E8FF'); return f; },
  dau: () => { const f = new Fig(); const p = f.dot([[-88, 4], [-70, -18], [-26, -12], [6, -30], [50, -16], [92, -2], [78, 18], [36, 14], [6, 28], [-44, 16]], '#2A1539', 7); f.inside(p, [[-46, -4], [-18, -4], [8, -18], [26, -10], [0, 0]], '#8E5FD0'); f.inside(p, [[30, 2], [52, -4], [66, 4], [46, 8]], '#4FB09B'); return f; },
};

// ---------- thẻ nhiệm vụ & nút ----------
const I = (fn) => () => { const f = new Fig(); fn(f); return f; };
const khung = (f) => { f.part([[-42, -32, 1], [42, -32, 1], [42, 32, 1], [-42, 32, 1]], { fill: '#8FA8FF', shade: '#6F86E0', sh: [0, 14], line: 0, k: 0.04 }); f.dot([[-36, -26, 1], [36, -26, 1], [36, 26, 1], [-36, 26, 1]], '#AFC1FF', 0, 0); };
const maNho = (f, x, y, s = 1, c = '#FFF7EF') => { f.part([[-13, 0], [-15, -16], [-10, -30], [0, -36], [10, -30], [15, -16], [13, 0], [6, -4], [0, 1], [-6, -4]].map((q) => [x + q[0] * s, y + q[1] * s]), { fill: c, shade: '#DCC2E4', sh: [3, 4], line: 6, out: false }); f.dot(ell(x - 4 * s, y - 20 * s, 2.6 * s, 3.4 * s), C.ink); f.dot(ell(x + 5 * s, y - 20 * s, 2.6 * s, 3.4 * s), C.ink); };
const mt = (f, p, c = ['#F74431', '#B9222B', '#FF8566']) => f.part(p, { fill: c[0], shade: c[1], hi: c[2], sh: [3, 5], line: 0, k: 0.06 });
export const TRO_ICONS = {
  'the-center': I((f) => { khung(f); maNho(f, 0, 22); for (const k of [-1, 1]) f.dot([[k * 34, -8, 1], [k * 20, 2, 1], [k * 34, 12, 1]], '#F74431', 5, 0.05); }),
  'the-chicken': I((f) => { khung(f); maNho(f, -16, 22); const g = chicken({ face: 'panic', w: 0.7, sx: 0.24, sy: 0.24, dx: 16 }); for (const i of g.items) { i.out = false; if (i.line) i.line *= 0.5; f.items.push(i); } }),
  'the-left': I((f) => { khung(f); maNho(f, -20, 22); f.dot([[28, -6, 1], [6, -6, 1], [6, -16, 1], [-10, 1, 1], [6, 18, 1], [6, 8, 1], [28, 8, 1]], '#F74431', 5, 0.05); }),
  'the-jump': I((f) => { khung(f); maNho(f, -8, 8); f.dot(ell(-8, 21, 13, 4), '#432358'); f.dot([[24, 22, 1], [24, 0, 1], [15, 0, 1], [28, -18, 1], [41, 0, 1], [32, 0, 1], [32, 22, 1]], '#F74431', 5, 0.05); }),
  'the-together': I((f) => { khung(f); maNho(f, -13, 22); maNho(f, 13, 22, 1, '#E7B3EA'); }),
  'xoay-trai': I((f) => mt(f, [[36, 24, 1], [36, 2], [22, -14], [-4, -16], [-4, -34, 1], [-42, -4, 1], [-4, 26, 1], [-4, 8], [12, 8], [16, 24, 1]], ['#FF8A3D', '#C9531C', '#FFC08A'])),
  'xoay-phai': I((f) => mt(f, [[-36, 24, 1], [-36, 2], [-22, -14], [4, -16], [4, -34, 1], [42, -4, 1], [4, 26, 1], [4, 8], [-12, 8], [-16, 24, 1]], ['#A56BE0', '#6B3AA8', '#D3AEFF'])),
  'dung-yen': I((f) => { f.part(ell(0, 0, 34), { fill: '#FFF0DA', shade: '#E3C3B0', sh: [4, 6], line: 0 }); f.dot([[-20, -8, 1], [20, -8, 1], [20, 8, 1], [-20, 8, 1]], C.ink, 0, 0.05); }),
  phanh: I((f) => { const o = (r) => Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TAU + TAU / 16; return [Math.cos(a) * r, Math.sin(a) * r, 1]; }); f.part(o(40), { fill: '#F74431', shade: '#B9222B', hi: '#FF8566', sh: [4, 6], line: 0, k: 0 }); f.dot(o(31), '#F74431', 5, 0); f.dot([[-15, 20], [-16, -4], [-18, -18], [-11, -22], [-8, -8], [-7, -26], [0, -27], [2, -9], [6, -24], [12, -22], [11, -4], [18, -10], [22, -4], [12, 14], [8, 22]], '#FFF0DA', 6); }),
  nhay: I((f) => { mt(f, [[-14, 34, 1], [-14, 6, 1], [-30, 6, 1], [0, -38, 1], [30, 6, 1], [14, 6, 1], [14, 34, 1]], ['#65EDBE', '#2BBE94', '#C9FFE8']); }),
  may: I((f) => { f.part([[-40, -18], [-20, -20], [-12, -32], [12, -32], [20, -20], [40, -18], [40, 28], [-40, 28]], { fill: '#6B4A63', shade: '#45304A', hi: '#8E6470', sh: [4, 7], line: 0, k: 0.1 }); f.dot(ell(0, 4, 19), C.gold, 6); f.dot(ell(0, 4, 11), '#2A1539', 5); f.dot(ell(-4, 0, 3.5), '#fff'); }),
};

/** Cả hội trên một chiếc xe, dùng cho màn loading và chuyển màn. i: 0..3 */
export function caHoi(g, i) {
  const p = (i / 4) * TAU, put = (f, x, y, s, o) => { g.save(); g.translate(x, y); g.scale(s, s); f.draw(g, o); g.restore(); }, b = Math.abs(Math.sin(p)) * 5;
  put(xeSau('yellow'), 0, -b, 1);
  put(CHARS.mochi(ANIM.clap[1](p, i)), -112, -74 - b * 1.3, 0.9); put(CHARS.bones(ANIM.scare[1](p, i)), -84, -214 - b * 1.8, 0.86); put(CHARS.devil(ANIM.win[1](p * 0.0 + 1.2 + Math.sin(p) * 0.3, i)), -60, -346 - b * 2.3, 0.82);
  put(CHARS.boo(ANIM.drive[1](p, i)), -14, -52 - b, 0.9); put(xeTruoc('yellow', i % 3), 0, -b * 0.6, 1);
}
void curve;
