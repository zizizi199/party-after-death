// Bộ cọ mực: mọi hình trong game đi qua đây để nét, bóng và vân giấy giống nhau.
export const C = {
  ink: '#1C1124', dark: '#432358', bg: '#8544A3', orange: '#FF751E', gold: '#FFC537', red: '#F74431', mint: '#65EDBE', cream: '#FFF0DA',
};
export const OUT = 13, IN = 8; // bề rộng viền ngoài / viền trong (đơn vị hình)

export function seeded(s) { return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Đường cong qua các điểm [x, y, góc?]. Góc = 1 thì giữ nhọn. */
export function curve(pts, closed = true, k = 0.34) {
  const p = new Path2D(), n = pts.length;
  const at = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  const tan = (i) => { const q = at(i); if (q[2]) return [0, 0]; const a = at(i - 1), b = at(i + 1), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i), b = at(i + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) * k, u = tan(i), v = tan(i + 1);
    p.bezierCurveTo(a[0] + u[0] * l, a[1] + u[1] * l, b[0] - v[0] * l, b[1] - v[1] * l, b[0], b[1]);
  }
  if (closed) p.closePath();
  return p;
}
export const ell = (cx, cy, rx, ry = rx, rot = 0, n = 10) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, x = Math.cos(a) * rx, y = Math.sin(a) * ry, c = Math.cos(rot), s = Math.sin(rot); return [cx + x * c - y * s, cy + x * s + y * c]; });

/** Nét mực thuôn hai đầu, to ở giữa. */
export function stroke(pts, w = 7, t0 = 0.15, t1 = 0.1) {
  const s = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let j = 0; j < 10; j++) { const t = j / 10, a = t * t, b = a * t; s.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * a + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * b))); }
  }
  s.push(pts[pts.length - 1]);
  const L = [], R = [], n = s.length - 1;
  s.forEach((q, i) => {
    const a = s[Math.max(0, i - 1)], b = s[Math.min(n, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, u = i / n;
    const h = (w / 2) * (u < 0.5 ? t0 + (1 - t0) * Math.sin(Math.min(1, u / 0.45) * Math.PI / 2) : t1 + (1 - t1) * Math.sin(Math.min(1, (1 - u) / 0.45) * Math.PI / 2));
    L.push([q[0] - (dy / l) * h, q[1] + (dx / l) * h]); R.unshift([q[0] + (dy / l) * h, q[1] - (dx / l) * h]);
  });
  const p = new Path2D(); [...L, ...R].forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]))); p.closePath();
  return p;
}
const shift = (p, x, y) => { const q = new Path2D(); q.addPath(p, new DOMMatrix([1, 0, 0, 1, x, y])); return q; };

/** Một hình gồm nhiều mảnh. Viền ngoài vẽ trước cho cả hình nên luôn dày hơn viền trong. */
export class Fig {
  constructor(tf = (x, y) => [x, y]) { this.tf = tf; this.items = []; }
  pts(p) { return p.map((q) => { const r = this.tf(q[0], q[1]); return q[2] ? [r[0], r[1], 1] : r; }); }
  /** o: fill, shade, hi, sh:[dx,dy] độ lệch bóng, out:false = không góp vào viền ngoài, line = bề rộng viền trong (0 = không viền) */
  part(p, o) { const path = curve(this.pts(p), true, o.k); this.items.push({ kind: 'part', path, sh: [9, 12], hh: [3, 4], line: IN, out: true, ...o, extra: [] }); return this.items[this.items.length - 1]; }
  /** Mảng màu nằm gọn trong mảnh vừa vẽ */
  inside(it, p, fill, k) { it.extra.push([curve(this.pts(p), true, k), fill]); }
  line(p, w = 6, t0, t1, color = C.ink) { this.items.push({ kind: 'line', path: stroke(this.pts(p), w, t0, t1), fill: color }); }
  dot(p, fill, line = 0, k) { this.items.push({ kind: 'part', path: curve(this.pts(p), true, k), fill, line, out: false, sh: null, hh: null, extra: [] }); return this.items[this.items.length - 1]; }
  draw(c, out = OUT) {
    c.lineJoin = c.lineCap = 'round'; c.strokeStyle = c.fillStyle = C.ink;
    for (const i of this.items) if (i.kind === 'part' && i.out) {
      c.lineWidth = out * 2; c.stroke(i.path);
      c.lineWidth = out * 2 - 3; c.stroke(shift(i.path, 1.5, 3)); // nét dày hơn ở phía dưới
    }
    for (const i of this.items) {
      if (i.kind === 'line') { c.fillStyle = i.fill; c.fill(i.path); continue; }
      if (i.line) { c.strokeStyle = C.ink; c.lineWidth = i.line; c.stroke(i.path); }
      c.save(); c.clip(i.path);
      c.fillStyle = i.shade ?? i.fill; c.fill(i.path);
      if (i.shade) {
        const lit = shift(i.path, -i.sh[0], -i.sh[1]);
        c.fillStyle = i.fill; c.fill(lit);
        if (i.hi) { c.save(); c.clip(lit); c.fillStyle = i.hi; c.fill(i.path); c.fillStyle = i.fill; c.fill(shift(i.path, i.hh[0], i.hh[1])); c.restore(); c.save(); c.clip(shift(i.path, i.hh[0], i.hh[1])); c.fillStyle = i.shade; const o = new Path2D(); o.rect(-3000, -3000, 6000, 6000); o.addPath(lit); c.fill(o, 'evenodd'); c.restore(); }
      }
      for (const [p, f] of i.extra) { c.fillStyle = f; c.fill(p); }
      c.restore();
    }
  }
}

let grainTile;
/** Vân giấy rất nhẹ, chỉ bám trên phần đã tô. */
export function grain(c, w, h, a = 0.055) {
  if (!grainTile) {
    grainTile = document.createElement('canvas'); grainTile.width = grainTile.height = 256;
    const g = grainTile.getContext('2d'), d = g.createImageData(256, 256), r = seeded(7);
    for (let i = 0; i < d.data.length; i += 4) { const v = r() < 0.5 ? 0 : 255; d.data[i] = v; d.data[i + 1] = v * 0.9; d.data[i + 2] = v; d.data[i + 3] = r() * 255; }
    g.putImageData(d, 0, 0);
  }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = a; c.fillStyle = c.createPattern(grainTile, 'repeat'); c.fillRect(0, 0, w, h); c.restore();
}
