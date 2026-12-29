// Xe tuk-tuk theo ảnh bìa. Hai lớp: sau (mui, thùng) và trước (đầu xe, thành xe, bánh); người ngồi kẹp ở giữa.
import { ell, Fig } from './ink.js';
export const XE = { yellow: ['#FFC02A', '#E0891A', '#FFE38A'], purple: ['#C75CCB', '#8E31A8', '#E795E8'], cream: ['#FFE0A8', '#D9A36F', '#FFF5DA'], red: ['#FF5A38', '#C42A2C', '#FF9470'] };
const wheel = (f, x, y, r, spin) => { f.part(ell(x, y, r, r), { fill: '#6B4A63', shade: '#45304A', sh: [4, 6], line: 7 }); f.dot(ell(x, y, r * 0.52), '#B58FB0', 6); for (let k = 0; k < 3; k++) { const a = spin + (k * Math.PI * 2) / 3; f.line([[x, y], [x + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45]], 4, 0.9, 0.9, '#45304A'); } };
export function xeSau(c) {
  const f = new Fig(), [W, S, H] = XE[c], CN = '#3A2244';
  wheel(f, 96, -26, 24, 1);
  f.part([[-150, -52], [-146, -110], [-120, -124], [60, -112], [74, -40], [-140, -34]], { fill: CN, shade: '#281530', sh: [4, 8], k: 0.12 });
  for (const [a, b] of [[[-140, -112], [-130, -262]], [[64, -108], [112, -256]]]) f.part([[a[0] - 6, a[1]], [a[0] + 6, a[1]], [b[0] + 6, b[1]], [b[0] - 6, b[1]]], { fill: W, shade: S, sh: [3, 0], line: 6, k: 0.05 });
  f.part([[-168, -240, 1], [-150, -276], [-70, -300], [40, -300], [120, -276], [154, -240, 1], [106, -255], [30, -269], [-60, -269], [-130, -253]], { fill: W, shade: S, hi: H, sh: [6, 9] });
  return f;
}
export function xeTruoc(c, i) {
  const f = new Fig(), [W, S, H] = XE[c], sp = (i / 3) * 2.1;
  // thành xe
  f.part([[-164, -96, 1], [-150, -104], [-84, -98], [-78, -58], [22, -52], [30, -30], [-60, -26], [-150, -34]], { fill: W, shade: S, hi: H, sh: [5, 12], k: 0.2 });
  f.part([[-158, -108, 1], [-86, -104, 1], [-80, -92, 1], [-160, -94, 1]], { fill: H, shade: W, sh: [0, 5], line: 6, k: 0.08 });
  // đầu xe
  f.part([[26, -110], [58, -126], [110, -118], [138, -92], [146, -46], [130, -26], [40, -26], [16, -48]], { fill: W, shade: S, hi: H, sh: [8, 13] });
  f.part([[98, -50], [114, -66], [142, -66], [160, -44], [158, -28, 1], [138, -44], [116, -44]], { fill: W, shade: S, hi: H, sh: [3, 6], line: 7 });
  // đèn
  f.part(ell(118, -88, 21, 22), { fill: '#FFF0DA', shade: '#D9B9A8', sh: [5, 6], line: 7 }); f.dot(ell(121, -88, 13, 14), '#FFE48A', 5); f.dot(ell(117, -93, 4, 4), '#FFFFFF');
  f.dot(ell(74, -84, 9, 9), '#FFF0DA', 6); f.line([[40, -58], [56, -54], [80, -54]], 5, 0.3, 0.3, S);
  // tay lái
  f.part([[60, -118], [70, -116], [64, -134], [56, -134]], { fill: '#8E6470', line: 6, k: 0.1 }); f.part([[42, -130], [45, -140], [80, -135], [79, -125]], { fill: '#6B4A63', shade: '#45304A', sh: [1, 4], line: 6, k: 0.15 });
  wheel(f, -112, -26, 27, sp); wheel(f, 128, -22, 23, sp + 1);
  f.part([[-150, -34], [-146, -56], [-112, -68], [-78, -56], [-72, -34], [-86, -42], [-112, -52], [-138, -42]], { fill: H, shade: W, sh: [2, 5], line: 7 });
  return f;
}
