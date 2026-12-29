import { botReactions, type Input, Match, newRoleBook, Rng, SEATS, type Social, type SetupId, SETUPS } from '@pad/shared';
import type { MgFrame, Session, SessionHooks } from './session.ts';
import { Smoother } from './smooth.ts';

const TICK = 1 / 60;
/** Trận đấu với bot chạy hẳn trong trình duyệt, cùng bộ luật với máy chủ. */
export class LocalSession implements Session {
  readonly kind = 'local'; me = 'me';
  private match!: Match; private acc = 0; private rev = -1; private dead = false; private no = 0; private clock = 0; private seen = ''; private sm = new Smoother('me'); private book = newRoleBook();
  constructor(private name: string, private seat: number, private setup: SetupId, private hooks: SessionHooks) { this.start(); }
  private start() {
    const q = Number(new URLSearchParams(location.search).get('seed'));
    this.match = new Match(SEATS.map((s, seat) => (seat === this.seat ? { id: 'me', name: this.name, seat } : { id: s.id, name: s.name, seat, bot: true })), { ...SETUPS[this.setup], book: this.book, seed: q || (Date.now() ^ (Math.random() * 1e9)) >>> 0, id: `local-${++this.no}` });
    this.rev = -1; this.seen = ''; this.sm.reset(); this.sync();
  }
  private sync() {
    const m = this.match; if (m.rev === this.rev) return; this.rev = m.rev; this.hooks.view(m.view(this.me));
    if (m.phase === 'resolve' && m.script && m.step !== this.step) { this.step = m.step; for (const r of botReactions(m.script, m.players, this.rng)) this.later(r.id, r.s, r.t); }
  }
  private step = -1; private rng = new Rng(Date.now() % 1e9);
  private later(id: string, s: Social, t: number) { const m = this.match; setTimeout(() => { if (!this.dead && this.match === m) this.hooks.social?.(id, s); }, t * 1000); }
  /** Một con bot hùa theo */
  social(s: Social) { const bots = this.match.players.filter((p) => p.bot); if (s.k !== 'chat' && this.rng.chance(0.55)) this.later(this.rng.pick(bots).id, s.k === 'hop' ? s : { k: 'emote', v: this.rng.pick(['cuoi', 'votay', 'so'] as const) }, this.rng.range(0.4, 1.1)); else if (s.k === 'chat') this.later(this.rng.pick(bots).id, { k: 'chat', v: this.rng.pick(['Ừ ừ, biết rồi!', 'Mơ đi!', 'Haha!', 'Nói ít thôi, chơi đi.', 'Chuẩn luôn!']) }, this.rng.range(0.9, 1.8)); }
  /** Dùng cho bộ kiểm tra: nhảy nhanh tới giai đoạn cần xem. */
  get engine() { return this.match; }
  send(i: Input) { this.sm.input(i); this.match.input(this.me, i); this.sync(); }
  frame(_: number, dt: number): MgFrame | null {
    if (this.dead) return null;
    this.acc = Math.min(this.acc + dt, 0.12);
    while (this.acc >= TICK) {
      this.match.tick(TICK); this.acc -= TICK; this.clock += TICK * 1000;
      const m = this.match, v = m.mgView(this.me); if (!v) { this.seen = ''; continue; }
      const key = `${m.id}/${m.round}/${m.phase}/${m.mg!.total}/${v.pid}`; if (key === this.seen) continue;
      if (!this.seen) this.sm.reset(); this.seen = key; this.sm.push(this.clock, v, m.drainMgEvents());
    }
    this.sync();
    return this.seen ? this.sm.frame(this.clock + this.acc * 1000, 55, dt) : null;
  }
  again() { this.start(); }
  leave() { this.dead = true; }
}
