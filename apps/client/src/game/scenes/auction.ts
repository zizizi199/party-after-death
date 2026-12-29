import type { AuctionView, MgEvent } from '@pad/shared';
import { sfx } from '../../audio.ts';
import { app, live } from '../../store.ts';
import type { Stage } from '../stage.ts';
import { U } from '../units.ts';

const AT: [number, number][] = [[-4.4, 3.45], [2.6, 3.35], [4.35, 3.85], [6.1, 3.35]], BY = 2.35, KS = 1.3;
/** Đấu Giá Kiếp Sau. */
export class AuctionScene {
  private key = ''; private gone = 0;
  constructor(private s: Stage) {}
  reset() { this.key = ''; this.gone = 0; }
  play(m: AuctionView, ev: MgEvent[], dt: number, on: boolean) {
    const s = this.s, show = m.stage === 'reveal', t = m.dur - m.left, ids = [m.king, ...m.crew], v = m.values[m.round]!, port = s.aspect < 1, at = (i: number): [number, number] => (port ? ([[-2.9, 3.45], [1.3, 3.35], [2.75, 4.35], [4.1, 3.35]] as [number, number][])[i]! : AT[i]!);
    const key = JSON.stringify([m.pid, m.bids, m.wallet, m.solo, m.team, on]); if (key !== this.key) { this.key = key; app.set({ mgv: m }); } live.dur = m.dur; live.stage = m.stage; live.holder = null;
    for (const e of ev) { if (e.e === 'round') { sfx.call(); this.gone = 0; } if (e.e === 'reveal') { sfx.gavel(); this.gone = 0; const sum = m.crew.reduce((a, i) => a + (m.bids[i] ?? 0), 0), mine = m.king === s.me ? 1 : -1; s.pop(m.won === 0 ? 'Bằng giá, chia đôi!' : m.won! > 0 ? 'Đại gia lấy!' : 'Ma nghèo lấy!', '', 0, -0.9, m.won === 0 ? 'info' : m.won === mine ? 'good' : 'bad', 0.55); void sum; for (const [i, id] of ids.entries()) if (m.bids[id]) s.fx.coins(at(i)[0], (at(i)[1] - s.cy) / s.k, Math.min(6, m.bids[id]!)); } }
    this.gone += dt; if (show && this.gone > 0.5 && this.gone - dt <= 0.5) sfx.coin();
    s.king(0, (0.75 - s.cy) / s.k, 0.92, show ? (m.won ? 'laugh' : 'sly') : 'calm', !show);
    s.batch.push({ z: 5, f: 'buc.0.0', x: 0, y: BY, s: U * 1.15 }); const tx = !show || t < 0.6 || !m.won ? 0 : (m.won > 0 ? at(0)[0] : at(2)[0]) * Math.min(1, (t - 0.6) / 0.35), hop = show && t > 0.6 ? Math.sin(Math.min(1, (t - 0.6) / 0.35) * Math.PI) * 0.9 : 0;
    s.batch.push({ z: 34, f: `lot.${v - 1}.0`, x: tx, y: BY - 0.92 - Math.abs(Math.sin(s.time * 2.6)) * 0.12 - hop, s: U * 1.18 * (show ? 1 : 1 + 0.1 * Math.max(0, 1 - t * 3)) }); if (!show || t < 0.6) s.mark('gia', `${v} điểm`, 0, BY - 0.42, 'far yes');
    ids.forEach((id, i) => {
      const [x, y] = at(i), k = i ? 1 : KS, won = show && t > 0.6 && m.won ? (m.won > 0) === (i === 0) : null, bid = m.bids[id]; s.put(id, x, y, won === null ? (bid ? 'clap' : 'idle') : won ? 'win' : 'cry', { s: k, dir: x > 0 ? -1 : 1 });
      if (!i) s.batch.push({ z: y + 0.01, f: 'mucao.0.0', x, y: y - 1.5 * k - (won ? Math.max(0, Math.sin((s.actors.get(id)!.t * 11 * Math.PI) / 4)) * 0.3 : 0), s: U * 1.2 });
      const X = x + (x > 0 ? -0.72 : 1.1), Y = y - 0.55 * k; s.batch.push({ z: y + 0.05, f: 'banggia.0.0', x: X, y: Y, s: U * (i ? 0.92 : 1.15), rot: Math.sin(s.time * 3 + i) * 0.05 }); s.mark(`g${i}`, bid === undefined ? '?' : String(bid), X, Y - 76 * U * (i ? 0.92 : 1.15), `price${i ? '' : ' big'}`);
      s.mark(`v${i}`, `Ví ${m.wallet[id]}`, x, y + 0.25 + s.u(s.small ? 27 : 35), id === s.me ? 'far yes' : 'far'); if (id === s.me && on && !show) s.batch.push({ z: 40, f: 'you.0.0', x, y: y - (i ? 1.9 : 3.2) - Math.abs(Math.sin(s.time * 5)) * 0.1, s: U * 1.2, tint: [0.4, 0.93, 0.75] });
    });
    if (show || m.king !== s.me) { const sum = m.crew.reduce((a, i) => a + (m.bids[i] ?? 0), 0); s.mark('tong', `Cả ba: ${sum}`, at(2)[0], (port ? 1.35 : 1.55), show && m.won! < 0 ? 'shout' : 'far'); if (show) s.mark('dg', `Đại gia: ${m.bids[m.king] ?? 0}`, at(0)[0], port ? 0.45 : 0.6, m.won! > 0 ? 'shout' : 'far'); }
    Object.assign(s.aim, { x: port ? 0.5 : 0.4, y: port ? 0.2 : s.small ? 1.75 : 0.95, h: Math.max(s.small ? 11.6 : 10.8, 9.8 / s.aspect), free: true });
  }
}
