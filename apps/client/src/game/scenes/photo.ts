import { type MgEvent, type PhotoView, SEATS } from '@pad/shared';
import { sfx } from '../../audio.ts';
import { icon } from '../../icons.ts';
import { app, live } from '../../store.ts';
import type { Stage } from '../stage.ts';
import { U, wx, wy } from '../units.ts';

/** Ảnh Thờ Tập Thể. */
export class PhotoScene {
  private key = ''; private flash = 0; private snap = 0; private sec = 9;
  constructor(private s: Stage) {}
  reset() { this.key = ''; this.flash = this.snap = 0; }
  private props() { const s = this.s; s.chicken.draw(wx(650), wy(350), 0, `ga.calm.${Math.floor(s.time * 7) % 6}`, -1); s.batch.push({ z: 9, f: 'mayanh.0.0', x: 0, y: s.toY(4.35) + 0.55, s: U * 1.05 }); }
  play(m: PhotoView, ev: MgEvent[], dt: number, on: boolean) {
    const s = this.s, at = (id: string) => s.actors.get(id);
    const key = JSON.stringify([m.pid, m.card, m.score, on]); if (key !== this.key) { this.key = key; app.set({ mgv: m }); }
    live.dur = m.dur; live.stage = m.stage;
    for (const e of ev) {
      if (e.e === 'bump') s.bumpFx(e.id, e.to, false); else if (e.e === 'swing') { const a = at(e.id); if (a) { a.lungeT = 0.2; sfx.whiff(); } }
      else if (e.e === 'jump') { const a = at(e.id); if (a) { a.kick(7); sfx.jump(); s.fx.dust(a.x, a.y, 0.6); } }
      else if (e.e === 'go') sfx.go();
      else if (e.e === 'reveal') { sfx.shutter(); this.flash = 1; this.snap = 2; for (const b of m.p) { const d = m.delta?.[b.id] ?? 0, c = m.cards?.[b.id]; s.pop(`+${d}`, c ? icon(`the-${c}`) : '', wx(b.x), s.toY(wy(b.y)) - 1.9 - (b.st & 32 ? 0.7 : 0), d === 3 ? 'good' : d ? 'info' : 'bad', 0.15); } }
    }
    const c = Math.ceil(m.left); if (m.stage === 'pose' && c !== this.sec && c <= 3) sfx.tick(); this.sec = c;
    this.props();
    for (const b of m.p) { const a = at(b.id); if (!a) continue; if (m.stage === 'freeze') { a.x = wx(b.x); a.y = wy(b.y); a.stunT = 0; a.play((m.delta?.[b.id] ?? 0) === 3 ? 'win' : m.delta?.[b.id] ? 'clap' : 'cry'); } else s.move(a, b, dt); const up = b.st & 32 ? 1 : 0; a.lift += (up - a.lift) * Math.min(1, dt * 16); if (up && a.stunT <= 0 && m.stage !== 'freeze') a.play('win'); }
    // vùng mục tiêu chỉ hiện trên máy mình
    if (m.card && m.stage === 'pose') { const z = m.card === 'center' ? [480, 320, 105] : m.card === 'chicken' ? [650, 350, 100] : null; if (z) s.batch.push({ z: -42, f: 'chon.0.0', x: wx(z[0]!), y: s.toY(wy(z[1]!)), s: (U * (z[2]! / 76)) / (118 * U), tint: [0.4, 0.93, 0.75], a: 0.7 + 0.3 * Math.sin(s.time * 6) }); if (m.card === 'left') s.batch.push({ z: -42, f: 'fx.pull.0', x: wx(280), y: s.toY(wy(320)), s: U * 1.3, rot: Math.PI, tint: [0.4, 1.2, 0.9], a: 0.6 + 0.3 * Math.sin(s.time * 6) }); }
    const me = m.p.find((b) => b.id === s.me); if (me) { live.cd = me.cd; live.cd2 = me.cd2; } live.near = false; live.holder = null;
    if (m.stage === 'freeze') Object.assign(s.aim, { x: 0, y: 0.35, h: Math.max(6.6, 9.4 / s.aspect), speed: 9 }); else s.follow(0, 0);
    this.flash = Math.max(0, this.flash - dt * 2.2); s.white = this.flash;
    if (this.snap > 0 && --this.snap === 0 && !s.demo) s.capture = (cv) => this.save(cv, m.round);
  }
  /** Cắt khung ảnh từ cảnh (không có chữ, không có tên) rồi đóng viền giấy kem. */
  private save(cv: HTMLCanvasElement, round: number) {
    const s = this.s, r = cv.width / s.W, [x0, y0] = s.px(wx(160) - 0.2, s.toY(wy(100)) - 1.9), [x1, y1] = s.px(wx(800) + 0.2, s.toY(wy(540)) + 0.25), sw = (x1 - x0) * r, sh = (y1 - y0) * r;
    const o = document.createElement('canvas'), W = 900, H = Math.round((W * sh) / sw), P = 34; o.width = W + P * 2; o.height = H + P * 2 + 62; const g = o.getContext('2d')!;
    g.fillStyle = '#FFF0DA'; g.fillRect(0, 0, o.width, o.height); g.drawImage(cv, x0 * r, y0 * r, sw, sh, P, P, W, H); g.strokeStyle = '#1C1124'; g.lineWidth = 7; g.strokeRect(P, P, W, H); g.lineWidth = 8; g.strokeRect(4, 4, o.width - 8, o.height - 8);
    g.fillStyle = '#1C1124'; g.font = "900 34px Grandstander, 'Baloo 2', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`Hội Bạn Âm Phủ · Ảnh ${round + 1}`, o.width / 2, H + P * 2 + 22);
    try { app.set((a) => ({ photos: [...a.photos, o.toDataURL('image/jpeg', 0.88)].slice(-3) })); } catch { /* hỏng xuất ảnh thì vẫn có kết quả bình thường */ }
  }
}
void SEATS;
