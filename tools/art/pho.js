// Phố đêm chạy vô tận cho màn đợi tải và chuyển màn: mép trái nối liền mép phải.
import { C, ell, grain, seeded } from './ink.js';
import { kit } from './arena.js';
import { lantern, npc } from './props.js';

export const PHO = { w: 18, h: 10, ppu: 92 };
export function paintStreet(cv) {
  const { w, h } = PHO, K = kit(cv, PHO), { g, fill, line, poly, cloud, farRoof, stall, gate } = K;
  const base = g.getTransform(), sprite = (x, y, s, f, o = 10) => { g.save(); g.translate(x, y); g.scale(s, s); f.draw(g, o); g.restore(); };
  for (const off of [-w, 0, w]) {
    g.setTransform(base); g.translate(off, 0); const rnd = seeded(5), rr = (a, b) => a + rnd() * (b - a);
    g.fillStyle = '#6A35A0'; g.fillRect(-w / 2, -h / 2, w + 0.02, h);
    fill(ell(5.2, -3.2, 1.5, 1.45), '#FFDCA6'); fill(ell(4.95, -3.4, 1.18, 1.12), '#FFE9C4');
    cloud(-6.4, -3.7, 1.5, '#8445B4'); cloud(-1.2, -2.9, 1.2, '#7B3FAC'); cloud(6.3, -2.6, 1.3, '#9A58C4'); cloud(1.6, -4.1, 1.1, '#8445B4');
    for (const [x, s] of [[-7.6, 1.2], [-3.2, 0.9], [1.4, 1.25], [7.2, 1]]) fill([[x - 1.0 * s, 0.4], [x - 0.6 * s, -1.3 * s], [x - 0.2 * s, -2.1 * s], [x + 0.1 * s, -1.6 * s], [x + 0.4 * s, -2.5 * s, 1], [x + 0.7 * s, -1.2 * s], [x + 1.2 * s, 0.4]], '#4E2885', 0.3);
    for (const [x, y, s] of [[-5.4, -0.7, 1.5], [-1.0, -0.5, 1.2], [3.6, -0.8, 1.6], [8.3, -0.55, 1.25]]) { farRoof(x, y, s, '#43216F'); farRoof(x, y - 0.55 * s, s * 0.62, '#43216F'); for (let i = -1; i <= 1; i++) fill(ell(x + i * 0.38 * s, y + 0.42 * s, 0.1 * s, 0.16 * s), '#F2914E'); }
    // quầy hàng hai màu bạt xen kẽ, một cổng chợ
    stall(-7.4, 1.72, 1.35, '#E07A4C', '#BF5A44'); stall(-3.9, 1.72, 1.25, '#F0B173', '#D98C58'); gate(0, 1.76, 1.3); stall(3.9, 1.72, 1.3, '#E07A4C', '#BF5A44'); stall(7.3, 1.72, 1.2, '#F0B173', '#D98C58');
    [[-5.6, 1], [-2.2, 3], [2.05, 0], [5.6, 2]].forEach(([x, v]) => sprite(x, 1.82, 0.0072, npc(v % 3, 0)));
    // vỉa hè và mặt đường
    g.fillStyle = '#2A1539'; g.fillRect(-w / 2, 1.67, w + 0.02, 0.56); g.fillStyle = '#8C5EA0'; g.fillRect(-w / 2, 1.72, w + 0.02, 0.46); g.fillStyle = '#6C4384'; g.fillRect(-w / 2, 1.95, w + 0.02, 0.23); for (let i = 0; i < 18; i++) line([[-w / 2 + i + 0.3, 1.74], [-w / 2 + i + 0.34, 2.16]], 0.05, '#2A1539', 0.7, 0.4);
    g.fillStyle = '#B07CB8'; g.fillRect(-w / 2, 2.23, w + 0.02, 3); g.fillStyle = '#C08FC6'; g.fillRect(-w / 2, 2.23, w + 0.02, 0.2);
    for (let i = 0; i < 6; i++) { const x = -w / 2 + 1.5 + i * 3; poly([[x - 0.75, 3.62], [x + 0.75, 3.62], [x + 0.62, 3.86], [x - 0.88, 3.86]], '#F3D9B4', 0.05); }
    for (let i = 0; i < 34; i++) { const x = rr(-w / 2, w / 2), y = rr(2.6, 4.9), l = rr(0.12, 0.4); line([[x - l, y], [x, y + rr(-0.05, 0.05)], [x + l, y]], rr(0.04, 0.08), i % 3 ? '#94679E' : '#CFA3D2'); }
    // dây đèn
    g.strokeStyle = C.ink; g.lineWidth = 0.05; for (const [a, b] of [[-9, -4.5], [-4.5, 0], [0, 4.5], [4.5, 9]]) { g.beginPath(); g.moveTo(a, -2.35); g.quadraticCurveTo((a + b) / 2, -1.35, b, -2.35); g.stroke(); }
    for (let i = 0; i < 8; i++) { const x = -7.9 + i * 2.25, u = ((x + 9) % 4.5) / 4.5, y = -2.35 + 2 * u * (1 - u); sprite(x, y + 0.02, 0.0062, lantern(i % 2), 9); }
  }
  g.setTransform(1, 0, 0, 1, 0, 0); grain(g, cv.width, cv.height, 0.045);
}
