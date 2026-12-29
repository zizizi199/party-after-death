// Khai báo mọi khung hình cần xuất. Tên khung: <nhân vật>.<động tác>.<số>
import { CHARS } from './chars.js';
import { C, ell, Fig } from './ink.js';
import { vua } from './vua.js';
import { xeSau, xeTruoc } from './xe.js';
import { cell, CELL_TYPES, GAME_ICONS, ITEM_ART, } from './do.js';
import { caHoi, hom, mayAnh, MON, O_CB, thuyenSau, thuyenTruoc, TRO_ICONS, VUNG } from './tro.js';
import { banPho, batThem, bien, chaiOt, coc, cotDen, cuaSau, cuaTruoc, dau, khach, kinh, maGia, muVua, rau, tram, TRON, vach } from './doi1.js';
import { banBoi, bangGia, banh, bong, buc, cau, co, day, dua, gheCu, gio, hang, khan, khien, lot, mam, muCao, mui, muNgu, ngay, ngoc, nuoc, quatLa, quay, rauBac, tay, thanh, toBat } from './doi2.js';
import { bang, cauGa, cauLong, coDau, conDau, cum, dacDiem, dauChan, don, ghim, khe, khoi, khungAnh, kieu, mo, mon4, muBep, nghiPham, noiPho, oCho, oDau, oDuKien, oHong, rao, thungRac, van } from './doi3.js';
import { cayMa, cocCau, cuaAm, cup, denDung, loThieu, nganHang, RAW4, tramThu } from './doi4.js';
import { chicken, FX, ICONS, lantern, npc } from './props.js';

const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
const feet = (p, k = 1) => ({ ff: [-8 + sin(p) * 30 * k, -Math.max(0, cos(p)) * 20 * k], fb: [12 - sin(p) * 30 * k, -Math.max(0, -cos(p)) * 20 * k] });
/** Động tác dùng chung cho cả bốn nhân vật: n khung, hàm trả tư thế theo p = 0..2π, i = số khung */
export const ANIM = {
  idle: [8, (p) => ({ face: 'idle', ph: p, sy: 1 + sin(p) * 0.03, sx: 1 - sin(p) * 0.022, front: [-54, -38 + sin(p) * 4], back: [58, -42 + sin(p) * 4] })],
  blink: [1, () => ({ face: 'blink', front: [-54, -38], back: [58, -42] })],
  run: [8, (p) => ({ face: 'go', ph: p * 1, tr: 1, lean: 0.32 + sin(p * 2) * 0.03, up: Math.abs(cos(p)) * 9, sy: 1 + cos(p * 2) * 0.045, sx: 1 - cos(p * 2) * 0.035, tilt: sin(p) * 0.03, front: [-52 - cos(p) * 24, -52 - sin(p) * 14], back: [66 + cos(p) * 20, -62 + sin(p) * 16], ...feet(p) })],
  hold: [8, (p) => ({ face: 'laugh', ph: p, sy: 1 + sin(p) * 0.045, sx: 1 - sin(p) * 0.035, tilt: sin(p) * 0.03, front: [-80, -160 + sin(p) * 4], back: [90, -156 - sin(p) * 4] })],
  carry: [8, (p) => ({ face: 'panic', ph: p, tr: 0.9, lean: 0.2, up: Math.abs(cos(p)) * 8, sy: 1 + cos(p * 2) * 0.05, sx: 1 - cos(p * 2) * 0.04, front: [-82, -158 + sin(p) * 8], back: [92, -152 - sin(p) * 8], ...feet(p) })],
  dash: [3, (p, i) => ({ face: 'grit', ph: i, tr: 1.5, lean: 0.62, sx: [1.0, 1.13, 1.06][i], sy: [0.94, 0.86, 0.92][i], up: 6, front: [-92, -70], back: [44, -96], ff: [-46, -20], fb: [40, -12] })],
  bump: [3, (p, i) => ({ face: 'grit', ph: i, tr: 1, lean: [0.35, 0.6, 0.5][i], sx: [0.95, 1.12, 1.05][i], sy: [1.04, 0.9, 0.95][i], front: [[40, 104, 96][i], [-60, -58, -58][i]], back: [96, -110], ff: [-34, -4], fb: [34, 0] })],
  hurt: [2, (p, i) => ({ face: 'ouch', ph: i * 2, tr: -0.8, lean: -0.5 - i * 0.1, up: 14, sx: 0.92, sy: 1.08, front: [-72, -118], back: [84, -112], ff: [20, -22], fb: [42, -34], tilt: -0.1 })],
  dizzy: [6, (p) => ({ face: 'dizzy', ft: p * 1.5, ph: p, sy: 0.95, sx: 1.04, lean: sin(p) * 0.16, tilt: cos(p) * 0.13, front: [-60, -36], back: [64, -38] })],
  toss: [3, (p, i) => ({ face: 'laugh', ph: i, lean: [-0.25, 0.4, 0.3][i], sy: [1.06, 0.94, 0.98][i], sx: [0.95, 1.06, 1.02][i], front: [[-70, 74, 78][i], [-170, -66, -52][i]], back: [[60, 108, 104][i], [-176, -112, -84][i]], ff: [-26, 0], fb: [30, 0] })],
  win: [8, (p) => { const j = Math.max(0, sin(p)), q = sin(p) < -0.4 ? 0.88 : 1 + j * 0.05; return { face: 'laugh', ph: p, up: j * 40, sy: q, sx: 2 - q > 1.05 ? 1.08 : 1, front: [-76, -148 - j * 18], back: [90, -148 - j * 18], ff: [-16, 0], fb: [18, -j * 10], tilt: sin(p) * 0.06 }; }],
  clap: [4, (p) => ({ face: 'laugh', ph: p, sy: 1 + sin(p) * 0.04, front: [6 + sin(p) * 16, -56], back: [40 - sin(p) * 14, -58] })],
  drive: [4, (p) => ({ face: 'go', ph: p, lean: 0.1 + sin(p) * 0.02, sy: 1 + sin(p) * 0.025, front: [70, -66 + sin(p) * 3], back: [96, -72 + sin(p) * 3] })],
  scare: [4, (p) => ({ face: 'panic', ph: p, lean: 0.06, sy: 1.03 + sin(p) * 0.03, front: [-70, -128 + sin(p) * 8], back: [88, -124 - sin(p) * 8] })],
  cry: [6, (p) => ({ face: 'cry', ft: 0.5 + sin(p) * 0.5, ph: p, sy: 0.95 + sin(p * 2) * 0.03, sx: 1.03, tilt: sin(p) * 0.05, front: [-50, -32], back: [56, -34] })],
};
export const FRAMES = [];
const add = (name, fig, s, out) => FRAMES.push({ name, fig, s, out });
for (const [id, fn] of Object.entries(CHARS)) for (const [a, [n, pose]] of Object.entries(ANIM)) for (let i = 0; i < n; i++) add(`${id}.${a}.${i}`, () => fn(pose((i / n) * TAU, i)), 0.76);

const G = 0.66;
for (let i = 0; i < 6; i++) add(`ga.calm.${i}`, () => { const p = (i / 6) * TAU; return chicken({ face: 'calm', beak: 0, w: -0.85, sy: 1 + sin(p) * 0.04, sx: 1 - sin(p) * 0.03 }); }, G);
for (let i = 0; i < 8; i++) add(`ga.run.${i}`, () => { const p = (i / 8) * TAU; return chicken({ run: 1, l: p, w: sin(p * 2) * 0.9, lean: 0.22, up: Math.abs(cos(p)) * 8, sy: 1 + cos(p * 2) * 0.05 }); }, G);
for (let i = 0; i < 6; i++) add(`ga.flap.${i}`, () => { const p = (i / 6) * TAU; return chicken({ run: 0.7, l: p, w: sin(p), beak: 0.7 + sin(p) * 0.4, sy: 1 + cos(p) * 0.05 }); }, G);
for (let i = 0; i < 6; i++) add(`ga.mad.${i}`, () => { const p = (i / 6) * TAU; return chicken({ face: 'mad', run: 1, l: p, w: sin(p), beak: 1.1, lean: 0.15, sy: 1 + cos(p) * 0.08, sx: 1 - cos(p) * 0.05 }); }, G);
for (const [k, fr] of Object.entries(FX)) fr.forEach((fn, i) => add(`fx.${k}.${i}`, fn, 0.9, ['feather', 'steam', 'sweat', 'star'].includes(k) ? 8 : undefined));
for (let v = 0; v < 3; v++) for (let i = 0; i < 4; i++) add(`npc${v}.cheer.${i}`, () => npc(v, i), 0.62, 9);
add('lantern.big.0', () => lantern(1), 0.9, 9);
// Bục trao giải
for (const [i, h] of [[0, 150], [1, 105], [2, 70], [3, 30]]) add(`podium.${i}.0`, () => {
  const f = new Fig(), top = [[-84, -h - 22], [84, -h - 22], [96, -h + 16], [-96, -h + 16]].map((q) => [...q, 1]);
  f.part([[-96, -h + 10, 1], [96, -h + 10, 1], [96, 14, 1], [-96, 14, 1]], { fill: '#A67BAE', shade: '#7A5088', sh: [18, 0], line: 7, k: 0.02 });
  for (let y = -h + 50; y < 0; y += 38) f.line([[-94, y], [94, y]], 5, 0.8, 0.8, '#7A5088');
  f.part(top, { fill: '#D9B6D8', shade: '#B98DBC', sh: [6, 7], line: 7, k: 0.04 });
  return f;
}, 0.9, 10);
for (const m of ['calm', 'laugh', 'angry', 'sly']) for (let i = 0; i < 4; i++) add(`vua.${m}.${i}`, () => vua(m, i), 0.7);
for (const [id, c] of [['boo', 'yellow'], ['mochi', 'purple'], ['bones', 'cream'], ['devil', 'red']]) { add(`xe.${id}sau.0`, () => xeSau(c), 0.7); for (let i = 0; i < 3; i++) add(`xe.${id}.${i}`, () => xeTruoc(c, i), 0.7); }
for (const t of CELL_TYPES) add(`o.${t}.0`, () => cell(t), 0.78, 9);
for (const [k, fn] of Object.entries(ITEM_ART)) add(`do.${k}.0`, fn, 0.9, 9);
for (const k of ['xu', 'cup']) add(`do.${k}.0`, GAME_ICONS[k], 0.8, 9); for (let n = 1; n <= 6; n++) add(`do.xx${n}.0`, GAME_ICONS['xx' + n], 1.5, 8);
add('cup.0.0', cup, 0.95, 13);
for (const [k, fn] of Object.entries({ bank: nganHang, burn: loThieu, toll: tramThu, warp: cuaAm, den: denDung, coc: cocCau, cay: cayMa })) add(`nha.${k}.0`, fn, 0.95, 9);
for (let i = 0; i < 3; i++) { add(`thuyen.${i}sau.0`, () => thuyenSau(i), 0.72, 11); add(`thuyen.${i}.0`, () => thuyenTruoc(i), 0.72, 11); for (let o = 0; o < 2; o++) add(`hom.${i}.${o}`, () => hom(i, o), 0.72, 11); }
MON.forEach((fn, i) => add(`mon.${i}.0`, fn, 0.8, 10));
add('mayanh.0.0', mayAnh, 0.74, 11);
add('vung.nuoc.0', VUNG.nuoc, 0.6, 1); add('vung.dau.0', VUNG.dau, 0.6, 1);
// ---------- tập hình thứ hai (atlas2): các trò thêm sau ----------
export const FRAMES2 = [];
const add2 = (name, fig, s, out) => FRAMES2.push({ name, fig, s, out });
for (let w = -1; w < 6; w++) for (let i = 0; i < 2; i++) add2(`magia.${w + 1}.${i}`, () => maGia(w, i), 0.8, 12);
add2('cua.0.0', cuaSau, 0.8); add2('cua.1.0', cuaTruoc, 0.8, 1);
for (let k = 0; k < 5; k++) for (let i = 0; i < 2; i++) add2(`khach.${k}.${i}`, () => khach(k, i), 0.72, 12);
add2('ban.0.0', banPho, 0.72, 11); add2('bat.0.0', batThem, 0.7, 9); add2('ot.0.0', chaiOt, 0.7, 9); add2('dau.0.0', dau, 0.7, 9);
TRON.forEach((fn, i) => add2(`tron.${i}.0`, fn, 0.82)); add2('rau.0.0', rau, 0.7, 9); add2('kinh.0.0', kinh, 0.8, 11); add2('muvua.0.0', muVua, 0.8, 10);
add2('coc.0.0', coc, 0.8, 11); for (const k of [0, 1]) add2(`bien.${k}.0`, bien(k), 0.75, 11); add2('cotden.0.0', cotDen, 0.8, 10);
add2('khan.0.0', khan, 0.8, 10); for (const i of [0, 1]) add2(`cau.${i}.0`, cau(i), 0.85, 11); add2('banboi.0.0', banBoi, 0.8, 11); add2('ngoc.0.0', ngoc, 0.85, 10); add2('mui.0.0', mui(0), 0.8, 9); add2('mui.1.0', mui(1), 0.62, 9); add2('mui.2.0', mui(2), 0.6, 9);
add2('dua.0.0', dua, 0.9, 10); add2('nuoc.0.0', nuoc, 0.8, 1); add2('bong.0.0', bong, 0.8, 1); add2('tobat.0.0', toBat, 0.85, 12);
add2('mungu.0.0', muNgu, 0.8, 10); add2('raubac.0.0', rauBac, 0.8, 9); for (const i of [0, 1]) add2(`ngay.${i}.0`, ngay(i), 0.8, 9); add2('ghecu.0.0', gheCu, 0.9, 13); for (const i of [0, 1, 2]) add2(`mam.${i}.0`, mam(i), 0.85, 12); add2('banh.0.0', banh, 0.8, 9); add2('tay.0.0', tay, 0.8, 11);
for (const k of [0, 1, 2]) { add2(`quay.${k}.0`, quay(k), 0.85, 12); add2(`hang.${k}.0`, hang(k), 0.8, 10); add2(`gio.${k}.0`, gio(k), 0.75, 8); } for (const k of [0, 1]) add2(`co.${k}.0`, co(k), 0.8, 10); add2('quatla.0.0', quatLa, 0.8, 11); add2('khien.0.0', khien, 0.75, 9);
add2('mucao.0.0', muCao, 0.8, 10); for (let k = 0; k < 5; k++) add2(`lot.${k}.0`, lot(k), 0.95, 11); add2('buc.0.0', buc, 0.85, 12); add2('banggia.0.0', bangGia, 0.8, 10);
add2('kieu.0.0', kieu, 0.9, 12); for (const i of [0, 1]) add2(`codau.${i}.0`, coDau(i), 0.85, 9); add2('don.0.0', don, 0.8, 9); add2('rao.0.0', rao, 0.8, 10);
add2('nghipham.0.0', nghiPham, 0.9, 12); for (let a = 0; a < 4; a++) for (let v = 0; v < 3; v++) add2(`dd${a}.${v}.0`, dacDiem(a, v), 0.9, a === 1 ? 1 : 10); add2('khunganh.0.0', khungAnh, 0.9, 12); add2('cum.0.0', cum, 0.8, 10);
for (let k = 0; k < 4; k++) add2(`tp.${k}.0`, mon4(k), 0.95, 11); add2('bang.0.0', bang, 0.8, 12); add2('noipho.0.0', noiPho, 0.85, 12); add2('thungrac.0.0', thungRac, 0.8, 11); add2('mubep.0.0', muBep, 0.8, 10); add2('khoi.0.0', khoi, 0.8, 9);
add2('caulong.0.0', cauLong, 0.85, 10); add2('cauga.0.0', cauGa, 0.85, 10); for (const k of [0, 1, 2]) add2(`mo.${k}.0`, mo(k), 0.85, 11); add2('ghim.0.0', ghim, 0.8, 9); for (const k of [0, 1]) add2(`condau.${k}.0`, conDau(k), 0.9, 12);
export const RAW2 = { 'tram0': tram(0), 'tram1': tram(1), vach, thanh, day, khe, van, 'ocho': oCho, 'dauchan': dauChan, 'dauA': oDau(0), 'dauB': oDau(1), 'dukien': oDuKien, 'ohong': oHong };
export const RAW = {
  ...Object.fromEntries(Object.entries(RAW4).map(([k, f]) => ['nha-' + k, f])),
  'cb-vien': O_CB.vien, 'cb-bong': O_CB.bong,
  // hình phẳng không viền
  shadow: (g) => { g.fillStyle = 'rgba(28,17,36,.42)'; g.beginPath(); g.ellipse(0, 0, 62, 24, 0, 0, 7); g.fill(); },
  ring: (g) => { g.strokeStyle = C.ink; g.lineWidth = 17; g.beginPath(); g.ellipse(0, 0, 78, 34, 0, 0, 7); g.stroke(); g.strokeStyle = '#FFFFFF'; g.lineWidth = 8; g.stroke(); },
  chon: (g) => { g.lineCap = 'round'; for (const [c, w] of [[C.ink, 20], ['#FFFFFF', 10]]) { g.strokeStyle = c; g.lineWidth = w; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(0, 0, 118, 76, 0, i * 1.571 + 0.28, i * 1.571 + 1.29); g.stroke(); } } },
  cham: (g) => { g.fillStyle = C.ink; g.beginPath(); g.ellipse(0, 0, 20, 14, 0, 0, 7); g.fill(); g.fillStyle = '#FFFFFF'; g.beginPath(); g.ellipse(0, -1, 13, 8.5, 0, 0, 7); g.fill(); },
  you: (g) => { const f = new Fig(); f.part([[-20, -26, 1], [20, -26, 1], [0, 0, 1]], { fill: '#FFFFFF', line: 0, k: 0.12 }); f.draw(g, 7); },
};
export { caHoi };
export const ICON_LIST = { ...ICONS, ...GAME_ICONS, ...TRO_ICONS };
for (const m of ['calm', 'laugh', 'angry', 'sly']) ICON_LIST['vua-' + m] = () => { const f = vua(m, 1); f.big = 1; return f; };
for (const id of Object.keys(CHARS)) for (const [k, e] of [['', 'idle'], ['-vui', 'laugh'], ['-khoc', 'cry']]) ICON_LIST[id + k] = () => { const f = CHARS[id]({ face: e, ft: 0.4, front: [-54, -40], back: [58, -44] }); f.portrait = 1; return f; };
for (let k = 0; k < 5; k++) ICON_LIST['khach-' + k] = () => { const f = khach(k); f.portrait = 1; return f; };
void ell;
